#!/usr/bin/env python3
"""
Region-mode DEM builder (second, low-resolution dataset, 2026-12-26).

Coverage lon 116.4..131.0, lat 16.2..30.8 — northern Luzon (incl. Mt.
Pulag, Luzon's highest peak at 16.58N), Batanes, Lanyu, Taiwan,
Yaeyama, Miyako, Okinawa, Amami, Tokara Islands and Tokara Strait
(~30N 130E), Dongsha Island (116.73E). Taiping Island (10.37N
114.36E) is outside this extent and is NOT included.

Grid 2048x2240, uniform in longitude and Web-Mercator y, cell size
~728 m. Sources (same fusion recipe as build_dem.py):
- Land + coast: AWS Terrain Tiles terrarium zoom 9 (land: SRTM).
- Bathymetry: GEBCO_2024 Grid 15 arc-second (~450 m native), blended
  in below 0..-5 m. Pass --gebco <quadrant tif path> (required; the
  region dataset is not built from ETOPO1 fallback).

Both sources are area-averaged (box mean over each output cell
footprint), not point-sampled or interpolated up: the ~728 m grid is
coarser than both native sources, so no resolution is faked.

Outputs:
- data/region_dem_thr.webp : lossless WebP, elevation + connectivity
  threshold packed exactly like data/taiwan_dem_thr.webp.
- data/region_meta.json : bounds, sources, region landmarks.
  No floodStats: at ~728 m cells flood-area numbers would mislead,
  so region mode does not display them.
"""
import argparse, concurrent.futures, heapq, io, json, math, os, sys, urllib.request

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
CACHE = os.path.join(ROOT, "scripts", "cache")

WEST, EAST, SOUTH, NORTH = 116.4, 131.0, 16.2, 30.8
GRID_W, GRID_H = 2048, 2240
ZOOM = 9
# terrarium tiles covering the extent (z9: x 421..442, y 210..232)
TX = range(421, 443)
TY = range(210, 233)


def merc_y(lat_deg):
    return math.asinh(math.tan(math.radians(lat_deg)))


def grid_edges():
    """lon edges (GRID_W+1) and lat edges (GRID_H+1, north to south)."""
    lon_edges = np.linspace(WEST, EAST, GRID_W + 1)
    y_n, y_s = merc_y(NORTH), merc_y(SOUTH)
    y_edges = np.linspace(y_n, y_s, GRID_H + 1)
    lat_edges = np.degrees(np.arctan(np.sinh(y_edges)))
    return lon_edges, lat_edges


def grid_centres():
    lon_edges, lat_edges = grid_edges()
    lons = (lon_edges[:-1] + lon_edges[1:]) / 2.0
    # centre in mercator space, converted back to latitude
    y_n, y_s = merc_y(NORTH), merc_y(SOUTH)
    y_c = y_n + (np.arange(GRID_H) + 0.5) / GRID_H * (y_s - y_n)
    lats = np.degrees(np.arctan(np.sinh(y_c)))
    return lons, lats


def box_mean(src, x0, x1, y0, y1):
    """Area-average src over rectangles [y0,y1) x [x0,x1) in pixel coords.

    x0/x1 are 1-D arrays over output columns, y0/y1 over output rows.
    Uses an integral image sampled bilinearly at the rectangle corners.
    """
    integ = np.zeros((src.shape[0] + 1, src.shape[1] + 1), dtype=np.float64)
    integ[1:, 1:] = np.cumsum(np.cumsum(src.astype(np.float64), axis=0), axis=1)

    def sample(ys, xs):
        yy, xx = np.meshgrid(ys, xs, indexing="ij")
        return ndimage.map_coordinates(integ, [yy, xx], order=1, mode="nearest")

    total = sample(y1, x1) - sample(y0, x1) - sample(y1, x0) + sample(y0, x0)
    area = np.outer(y1 - y0, x1 - x0)
    return (total / area).astype(np.float32)


def fetch_terrarium():
    os.makedirs(CACHE, exist_ok=True)

    def fetch(coords):
        x, y = coords
        path = os.path.join(CACHE, f"terrarium_{ZOOM}_{x}_{y}.png")
        if not os.path.exists(path):
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                blob = resp.read()
            with open(path, "wb") as f:
                f.write(blob)
        return path

    coords = [(x, y) for y in TY for x in TX]
    print(f"Fetching {len(coords)} terrarium z{ZOOM} tiles ...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as ex:
        list(ex.map(fetch, coords))

    mosaic = np.zeros((len(TY) * 256, len(TX) * 256), dtype=np.float32)
    for x, y in coords:
        arr = np.asarray(Image.open(
            os.path.join(CACHE, f"terrarium_{ZOOM}_{x}_{y}.png")).convert("RGB")).astype(np.float32)
        mosaic[(y - TY.start) * 256:(y - TY.start + 1) * 256,
               (x - TX.start) * 256:(x - TX.start + 1) * 256] = (
            arr[:, :, 0] * 256.0 + arr[:, :, 1] + arr[:, :, 2] / 256.0 - 32768.0)
    print(f"mosaic {mosaic.shape} range {mosaic.min():.0f}..{mosaic.max():.0f}")

    # global pixel coordinates of grid cell edges
    scale = (2 ** ZOOM) * 256.0
    lon_edges, lat_edges = grid_edges()
    px = (lon_edges + 180.0) / 360.0 * scale - TX.start * 256.0
    py = (1.0 - np.array([merc_y(v) for v in lat_edges]) / math.pi) / 2.0 * scale - TY.start * 256.0
    elev = box_mean(mosaic, px[:-1], px[1:], py[:-1], py[1:])
    print(f"terrarium grid {elev.shape} range {elev.min():.0f}..{elev.max():.0f}")
    return elev


def blend_gebco(elev, gebco_path):
    """Replace bathymetry with GEBCO_2024 (15 arc-second) below -5 m."""
    import tifffile
    print(f"Reading GEBCO quadrant {gebco_path} ...")
    # GEBCO cell centres: lon = 90 + (col+0.5)/240, lat = 90 - (row+0.5)/240
    c0 = int((WEST - 90.0) * 240) - 2
    c1 = int((EAST - 90.0) * 240) + 3
    r0 = int((90.0 - NORTH) * 240) - 2
    r1 = int((90.0 - SOUTH) * 240) + 3
    with tifffile.TiffFile(gebco_path) as tif:
        arr = tif.pages[0].asarray(out="memmap")
        sub = np.asarray(arr[r0:r1, c0:c1], dtype=np.float32)
    print(f"  crop rows {r0}..{r1} cols {c0}..{c1} range {sub.min():.0f}..{sub.max():.0f}")
    lon_edges, lat_edges = grid_edges()
    px = (lon_edges - 90.0) * 240.0 - c0
    py = (90.0 - lat_edges) * 240.0 - r0
    gebco = box_mean(sub, px[:-1], px[1:], py[:-1], py[1:])
    w = np.clip((0.0 - elev) / 10.0, 0.0, 1.0)
    blended = elev * (1.0 - w) + gebco * w
    print(f"  blended range {blended.min():.0f}..{blended.max():.0f}")
    return blended.astype(np.float32)


def priority_flood(elev):
    """threshold[i] = min over paths to ocean of the highest elevation on the path."""
    h, w = elev.shape
    thr = np.full((h, w), np.inf, dtype=np.float32)
    visited = elev <= 0
    thr[visited] = elev[visited]
    heap = [(float(elev[y, x]), y, x) for y, x in zip(*np.nonzero(visited))]
    heapq.heapify(heap)
    while heap:
        t, y, x = heapq.heappop(heap)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                visited[ny, nx] = True
                nt = max(t, float(elev[ny, nx]))
                thr[ny, nx] = nt
                heapq.heappush(heap, (nt, ny, nx))
    return thr


def pack_webp(elev, thr, path):
    """Same 12-bit log-quantized RGB packing as build_dem.py."""
    def enc(v):
        t = np.sign(v) * np.log1p(np.abs(v) / 2.0)
        return np.clip(np.round((t / 8.5 * 0.5 + 0.5) * 4095), 0, 4095).astype(np.uint32)
    e = enc(elev)
    t = enc(np.clip(thr, -7500, 4500))
    r = (e >> 4).astype(np.uint8)
    g = (((e & 15) << 4) | (t >> 8)).astype(np.uint8)
    b = (t & 255).astype(np.uint8)
    rgba = np.dstack([r, g, b, np.full_like(r, 255)])
    Image.fromarray(rgba, "RGBA").save(path, lossless=True, quality=100, method=4)
    print(f"saved {path} ({os.path.getsize(path) / 1e6:.2f} MB)")


# Region landmarks. Coordinates checked against published sources
# (island reference coordinates; Tokara Strait ~30N 130E per J-stage
# Geochem. J. 2023; Watase line between Akusekijima 29.460N 129.602E
# and Kodakarajima 29.224N 129.326E; Kerama Gap sill ~1050 m between
# Okinawa and Miyako; Dongsha Island 20.702N 116.728E; Itbayat
# 20.788N 121.842E; Mt. Pulag 16.584N 120.884E, 2928 m).
# "elev" is filled from the grid unless "known_elev" is given.
REGION_LANDMARKS = [
    {"id": "yushan", "name": "玉山主峰", "name_en": "Yushan (Mt. Jade)",
     "lat": 23.47, "lon": 120.9572, "type": "mountain", "known_elev": 3952,
     "desc": "台灣第一高峰，高達 3,952 公尺。"},
    {"id": "orchid_island", "name": "蘭嶼", "name_en": "Orchid Island (Lanyu)",
     "lat": 22.0558, "lon": 121.5542, "type": "island", "known_elev": 552,
     "desc": "呂宋火山弧北段的火山島，最高峰紅頭山 552 公尺；與菲律賓巴丹群島同屬一個生物地理單元。"},
    {"id": "penghu", "name": "澎湖群島", "name_en": "Penghu Islands",
     "lat": 23.5711, "lon": 119.5793, "type": "island",
     "desc": "玄武岩方山島嶼，周邊為淺海陸棚。"},
    {"id": "taiwan_strait_bridge", "name": "台灣海峽古陸橋", "name_en": "Taiwan Strait Land Bridge",
     "lat": 24.0, "lon": 119.5, "type": "strait",
     "desc": "平均水深僅約 60 公尺。末次冰盛期海平面下降約 120 公尺時，台灣與歐亞大陸相連。"},
    {"id": "dongsha", "name": "東沙島", "name_en": "Dongsha (Pratas) Island",
     "lat": 20.7022, "lon": 116.7275, "type": "island",
     "desc": "南海北部的珊瑚環礁島，最高點不超過海拔 6 公尺；太平島（10.37°N, 114.36°E）不在本資料範圍內。"},
    {"id": "mt_pulag", "name": "普拉格山", "name_en": "Mt. Pulag, Luzon",
     "lat": 16.5836, "lon": 120.8836, "type": "mountain", "known_elev": 2928,
     "desc": "呂宋島最高峰，海拔 2,928 公尺，位於科迪勒拉山脈。"},
    {"id": "luzon_north", "name": "呂宋島北部", "name_en": "Northern Luzon",
     "lat": 18.35, "lon": 121.64, "type": "island",
     "desc": "呂宋島北端海岸。蘭嶼與巴丹群島的生物相與呂宋相近，而非與台灣本島相近。"},
    {"id": "batanes", "name": "巴丹群島", "name_en": "Batanes (Itbayat)",
     "lat": 20.7878, "lon": 121.8415, "type": "island",
     "desc": "菲律賓最北的群島，伊巴雅特島為最北有人島；與蘭嶼之間隔著深逾 2,000 公尺的巴士海峽。"},
    {"id": "luzon_strait", "name": "呂宋海峽（巴士海峽）", "name_en": "Luzon Strait / Bashi Channel",
     "lat": 21.5, "lon": 121.3, "type": "strait",
     "desc": "台灣與呂宋之間的深水道，最深門檻約 2,400 公尺（Qu 2006）；冰盛期海平面下降 120 公尺時仍是海洋，蘭嶼與呂宋從未陸連。"},
    {"id": "yaeyama", "name": "石垣島（八重山）", "name_en": "Ishigaki, Yaeyama",
     "lat": 24.4033, "lon": 124.1936, "type": "island",
     "desc": "八重山群島主島，與台灣之間隔著深逾 500 公尺的與那國海峽，生物相與台灣相近。"},
    {"id": "miyako", "name": "宮古島", "name_en": "Miyako Island",
     "lat": 24.7794, "lon": 125.3189, "type": "island",
     "desc": "宮古群島主島，位於慶良間海峽（蜂須賀線）以南。"},
    {"id": "kerama_gap", "name": "慶良間海峽（蜂須賀線）", "name_en": "Kerama Gap / Hachisuka Line",
     "lat": 25.6, "lon": 126.9, "type": "strait",
     "desc": "沖繩本島與宮古島之間的深水道，寬約 50 公里、門檻深約 1,050 公尺；生物地理上稱蜂須賀線，冰盛期亦未陸連。"},
    {"id": "okinawa", "name": "沖繩本島", "name_en": "Okinawa Island",
     "lat": 26.4794, "lon": 127.9278, "type": "island",
     "desc": "琉球群島最大島，位於慶良間海峽以北、吐噶喇海峽以南的中琉球。"},
    {"id": "okinawa_trough_r", "name": "沖繩海槽", "name_en": "Okinawa Trough",
     "lat": 27.0, "lon": 126.8, "type": "trench",
     "desc": "琉球島弧後方的弧後張裂盆地，最大水深約 2,716 公尺。"},
    {"id": "amami", "name": "奄美大島", "name_en": "Amami Oshima",
     "lat": 28.2833, "lon": 129.3667, "type": "island",
     "desc": "奄美群島主島，位於吐噶喇海峽以南的中琉球北段。"},
    {"id": "watase_line", "name": "渡瀨線（吐噶喇間隙）", "name_en": "Watase Line / Tokara Gap",
     "lat": 29.34, "lon": 129.46, "type": "strait",
     "desc": "傳統上劃在惡石島（29.460°N, 129.602°E）與小寶島（29.224°N, 129.326°E）之間，兩島間海底峽谷深逾 1,000 公尺；近年文獻對此線位置有爭論。"},
    {"id": "tokara_strait", "name": "吐噶喇海峽", "name_en": "Tokara Strait",
     "lat": 29.95, "lon": 130.0, "type": "strait",
     "desc": "奄美大島與種子島之間的水道（約 30°N, 130°E），黑潮由此流出東海；門檻深約 690 公尺，海峽內水深逾 1,000 公尺，冰盛期仍為海洋。"},
    {"id": "yakushima", "name": "屋久島", "name_en": "Yakushima",
     "lat": 30.36, "lon": 130.53, "type": "island",
     "desc": "吐噶喇海峽以北的島嶼，生物相屬舊北界（溫帶），與海峽以南的東洋界不同。"},
    {"id": "ryukyu_trench_r", "name": "琉球海溝", "name_en": "Ryukyu Trench",
     "lat": 25.5, "lon": 128.8, "type": "trench",
     "desc": "菲律賓海板塊隱沒形成的海溝，最大水深約 7,460 公尺，位於琉球島弧東側。"},
]


def cell_of(lons, lats, lat, lon):
    return int(np.argmin(np.abs(lats - lat))), int(np.argmin(np.abs(lons - lon)))


def verify(elev):
    """Spot checks against published values; printed for the report."""
    from scipy import ndimage
    lons, lats = grid_centres()

    def at(lat, lon):
        y, x = cell_of(lons, lats, lat, lon)
        return float(elev[y, x])

    def box_min(lat0, lat1, lon0, lon1):
        ys = np.where((lats >= lat0) & (lats <= lat1))[0]
        xs = np.where((lons >= lon0) & (lons <= lon1))[0]
        sub = elev[np.ix_(ys, xs)]
        i = int(np.argmin(sub))
        return float(sub.min()), float(lats[ys[i // sub.shape[1]]]), float(lons[xs[i % sub.shape[1]]])

    def box_max(lat0, lat1, lon0, lon1):
        ys = np.where((lats >= lat0) & (lats <= lat1))[0]
        xs = np.where((lons >= lon0) & (lons <= lon1))[0]
        return float(elev[np.ix_(ys, xs)].max())

    def transect_min(a, b, n=400):
        # Endpoints are land, so only the deepest sampled cell is
        # meaningful here; it is not a sill-depth estimate.
        vals = [at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
                for t in np.linspace(0, 1, n)]
        return min(vals)

    print("=== verification spot checks (grid ~728 m, area-averaged) ===")
    print(f"Yushan cell {at(23.47, 120.9572):.0f} m, max near {box_max(23.3, 23.65, 120.8, 121.1):.0f} m (true 3952)")
    print(f"Mt Pulag cell {at(16.5836, 120.8836):.0f} m, max near {box_max(16.4, 16.75, 120.7, 121.05):.0f} m (true 2928)")
    print(f"Itbayat cell {at(20.7878, 121.8415):.0f} m, max near {box_max(20.65, 20.9, 121.75, 121.95):.0f} m (island exists if >0)")
    print(f"Dongsha max near {box_max(20.6, 20.85, 116.6, 117.0):.0f} m (atoll, true max ~6 m)")
    print(f"Tokara Strait point 29.95N130E {at(29.95, 130.0):.0f} m; box min {box_min(29.5, 30.5, 129.4, 130.6)} (sill lit. ~690 m, depth >1000 m)")
    print(f"Watase line point {at(29.34, 129.46):.0f} m; Akuseki-Kodakara transect min {transect_min((29.46, 129.60), (29.224, 129.326)):.0f} m (lit. canyon >1000 m deep; 728 m averaging shallows it)")
    print(f"Kerama Gap point {at(25.6, 126.9):.0f} m; box min {box_min(25.2, 26.2, 126.4, 127.4)} (sill lit. ~1050 m)")
    print(f"Kerama transect OkinawaS-MiyakoN min {transect_min((26.08, 127.68), (24.93, 125.28)):.0f} m")
    print(f"Luzon Strait point {at(21.5, 121.3):.0f} m; Lanyu-Itbayat transect min {transect_min((22.06, 121.55), (20.79, 121.84)):.0f} m (sill lit. ~2400 m)")
    print(f"Luzon Strait box min {box_min(20.5, 22.0, 120.8, 122.0)}")
    print(f"Ryukyu Trench region min {box_min(23.0, 29.0, 124.5, 131.0)} (lit. max depth ~7460 m)")
    print(f"Okinawa Trough box min {box_min(25.5, 28.5, 125.0, 127.8)} (lit. max depth 2716 m)")
    print(f"Taiwan Strait point 24N119.5E {at(24.0, 119.5):.0f} m")

    # -120 m connectivity: the ep2/ep3 argument must hold on this grid.
    above = elev > -120.0
    lab, _ = ndimage.label(above)

    def label_at(lat, lon):
        y, x = cell_of(lons, lats, lat, lon)
        return int(lab[y, x])

    tw = label_at(23.47, 120.9572)
    print("=== -120 m connectivity ===")
    print(f"Taiwan-Fujian same landmass: {label_at(25.5, 119.0) == tw and tw != 0}")
    print(f"Lanyu separate from Luzon: {label_at(22.0558, 121.5542) != label_at(18.35, 121.64)}")
    print(f"Lanyu separate from Taiwan: {label_at(22.0558, 121.5542) != tw}")
    print(f"Yaeyama separate from Taiwan: {label_at(24.4033, 124.1936) != tw}")
    print(f"Okinawa separate from Miyako: {label_at(26.4794, 127.9278) != label_at(24.7794, 125.3189)}")
    print(f"Amami separate from Yakushima: {label_at(28.2833, 129.3667) != label_at(30.36, 130.53)}")
    print(f"Akuseki separate from Kodakara: {label_at(29.46, 129.60) != label_at(29.224, 129.326)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--gebco", default=os.environ.get("GEBCO_TIF", ""),
                    help="path to GEBCO_2024 quadrant GeoTIFF (n90 s0 w90 e180) [required]")
    args = ap.parse_args()
    if not args.gebco or not os.path.exists(args.gebco):
        sys.exit("ERROR: --gebco <path> required (region dataset is GEBCO-based, no ETOPO1 fallback)")
    os.makedirs(DATA, exist_ok=True)

    elev = fetch_terrarium()
    elev = blend_gebco(elev, args.gebco)
    verify(elev)

    print("priority-flood ...")
    thr = priority_flood(elev)
    pack_webp(elev, thr, os.path.join(DATA, "region_dem_thr.webp"))

    lons, lats = grid_centres()
    landmarks = []
    for lm in REGION_LANDMARKS:
        lm = dict(lm)
        known = lm.pop("known_elev", None)
        y, x = cell_of(lons, lats, lm["lat"], lm["lon"])
        lm["elevation"] = known if known is not None else int(round(float(elev[y, x])))
        landmarks.append(lm)
        print(f"  landmark {lm['name']} elev {lm['elevation']} m at {lm['lat']},{lm['lon']}")

    # mean cell size at mid latitude
    mid_lat = (SOUTH + NORTH) / 2.0
    dx_m = (EAST - WEST) / GRID_W * 111320.0 * math.cos(math.radians(mid_lat))
    dy_m = (merc_y(NORTH) - merc_y(SOUTH)) / GRID_H * 6378137.0 * math.cos(math.radians(mid_lat))
    meta = {
        "title": "Taiwan Region Bathymetry DEM (Luzon to Tokara)",
        "dataset": "region",
        "sources": [
            "AWS Terrain Tiles / Tilezen terrarium z9 (land: SRTM, NASA/USGS)",
            "GEBCO_2024 Grid 15 arc-second (bathymetry)",
        ],
        "width": GRID_W,
        "height": GRID_H,
        "bounds": {"west": WEST, "east": EAST, "south": SOUTH, "north": NORTH},
        "elevationRange": {"min": float(elev.min()), "max": float(elev.max())},
        "gridCellMeters": int(round((dx_m + dy_m) / 2.0)),
        "note": ("Region mode ~728 m cells: flood-area statistics are not "
                 "shown at this resolution. Taiping Island (10.37N 114.36E) "
                 "is outside this extent."),
        "landmarks": landmarks,
    }
    meta_path = os.path.join(DATA, "region_meta.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print(f"wrote {meta_path} (cell ~{dx_m:.0f} x {dy_m:.0f} m at {mid_lat:.1f}N)")
    np.save(os.path.join(CACHE, "region_elev.npy"), elev)


if __name__ == "__main__":
    main()
