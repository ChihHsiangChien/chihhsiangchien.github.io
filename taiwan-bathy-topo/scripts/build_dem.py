#!/usr/bin/env python3
"""
Taiwan & Surrounding Waters DEM Builder v2 (2026-12-24 enhancement)

Grid: 3072x2560 over the original Web-Mercator tile extent
(z8 tiles x211..216, y108..112; lon 116.72..125.16, lat 20.63..27.06),
cell size ~280 m (was 768x640, ~1.1 km).

Sources (actual, verified):
- Land + coast: AWS Terrain Tiles (Tilezen/Mapzen terrarium, zoom 10),
  land elevation from SRTM (NASA/USGS). MOI 20 m DEM was evaluated first
  but TGOS download returned HTTP 403 from this network.
- Bathymetry: GEBCO_2024 Grid (15 arc-second, ~450 m) quadrant GeoTIFF
  gebco_2024_n90.0_s0.0_w90.0_e180.0.tif from CEDA, blended in below
  -5 m. Pass --gebco <path>; without it, terrarium bathymetry (ETOPO1,
  ~1.85 km) is kept and meta.json says so.

Outputs:
- data/taiwan_dem_thr.webp : lossless WebP, elevation + connectivity
  threshold (priority-flood minimax elevation to the ocean) packed as
  12-bit log-quantized codes into RGB (alpha fixed 255 to avoid canvas
  premultiplication corruption).
- data/meta.json : updated grid info, flood-area statistics curve
  (connected vs bathtub, Taiwan + Penghu land), canyon landmarks.
"""
import argparse, concurrent.futures, heapq, io, json, math, os, sys, urllib.request

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
CACHE = os.path.join(ROOT, "scripts", "cache")

# z10 tiles covering the original z8 extent (x211..216, y108..112 at z8)
TX = range(844, 868)
TY = range(432, 452)
GRID_W, GRID_H = 3072, 2560  # mosaic 6144x5120 downsampled by 2 (block mean)

CANYON_LANDMARKS = [
    {"id": "penghu_canyon", "name": "澎湖峽谷", "name_en": "Penghu Canyon",
     "lat": 23.02, "lon": 119.42, "type": "canyon",
     "desc": "澎湖西南外海的海底峽谷，切穿台灣海峽南端陸棚，向西南匯入南海深水區。"},
    {"id": "shoushan_canyon", "name": "壽山峽谷", "name_en": "Shoushan Canyon",
     "lat": 22.64, "lon": 120.12, "type": "canyon",
     "desc": "高雄壽山外海的小型海底峽谷，源頭逼近海岸，是西南峽谷群最北的一條。"},
    {"id": "kaohsiung_canyon", "name": "高雄峽谷", "name_en": "Kaohsiung Canyon",
     "lat": 22.54, "lon": 120.10, "type": "canyon",
     "desc": "高雄港外海的海底峽谷，與壽山峽谷相鄰，切割大陸斜坡。"},
    {"id": "kaoping_canyon", "name": "高屏峽谷", "name_en": "Kaoping Canyon",
     "lat": 22.18, "lon": 120.02, "type": "canyon",
     "desc": "西南海域最大的海底峽谷，源頭正對高屏溪口，承接河流沉積物向西南延伸匯入馬尼拉海溝——陸上河流與海底峽谷相連的典型例子。"},
    {"id": "fangliao_canyon", "name": "枋寮峽谷", "name_en": "Fangliao Canyon",
     "lat": 22.28, "lon": 120.42, "type": "canyon",
     "desc": "屏東枋寮外海的海底峽谷，源頭與枋山溪等河口相接。"},
    {"id": "hongchai_canyon", "name": "紅柴峽谷", "name_en": "Hongchai Canyon",
     "lat": 21.98, "lon": 120.58, "type": "canyon",
     "desc": "恆春半島西南外海的海底峽谷，位於西南峽谷群南端。"},
    {"id": "hualien_canyon", "name": "花蓮峽谷", "name_en": "Hualien Canyon",
     "lat": 23.99, "lon": 121.78, "type": "canyon",
     "desc": "花蓮外海的海底峽谷，源頭與花蓮溪、立霧溪口相連，東部河川短急，沉積物直接沖入深海。"},
    {"id": "chimei_canyon", "name": "奇美峽谷", "name_en": "Chimei Canyon",
     "lat": 23.46, "lon": 121.66, "type": "canyon",
     "desc": "秀姑巒溪口外海的寬闊海底峽谷，寬約 9~15 公里，是東部最寬的峽谷之一。"},
    {"id": "taitung_canyon", "name": "台東峽谷", "name_en": "Taitung Canyon",
     "lat": 22.62, "lon": 121.42, "type": "canyon",
     "desc": "源頭與卑南溪口相連，向東南延伸約 230 公里，是台灣東部最長的海底峽谷。"},
    {"id": "mianhua_canyon", "name": "棉花峽谷", "name_en": "Mianhua Canyon",
     "lat": 25.48, "lon": 122.18, "type": "canyon",
     "desc": "台灣東北外海的海底峽谷，通往沖繩海槽，是東海陸棚沉積物輸送的通道。"},
    {"id": "keelung_valley", "name": "基隆海谷", "name_en": "Keelung Sea Valley",
     "lat": 25.38, "lon": 121.98, "type": "canyon",
     "desc": "基隆東北外海的海底谷地，連接東海陸棚與棉花峽谷系統。"},
    {"id": "hengchun_ridge", "name": "恆春海脊", "name_en": "Hengchun Ridge",
     "lat": 21.72, "lon": 120.88, "type": "ridge",
     "desc": "恆春半島向南延伸的海底山脊，是呂宋島弧與台灣造山帶的連接構造。"},
    {"id": "penghu_channel", "name": "澎湖水道", "name_en": "Penghu Channel",
     "lat": 23.42, "lon": 119.98, "type": "strait",
     "desc": "澎湖與台灣本島之間的深水道，水深明顯深於周邊陸棚，冰河期海平面下降時化為峽谷河流。"},
]


def fetch_terrarium():
    os.makedirs(CACHE, exist_ok=True)

    def fetch(coords):
        x, y = coords
        path = os.path.join(CACHE, f"terrarium_10_{x}_{y}.png")
        if not os.path.exists(path):
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{x}/{y}.png"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                blob = resp.read()
            with open(path, "wb") as f:
                f.write(blob)
        return path

    coords = [(x, y) for y in TY for x in TX]
    print(f"Fetching {len(coords)} terrarium z10 tiles ...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as ex:
        list(ex.map(fetch, coords))

    mosaic = np.zeros((len(TY) * 256, len(TX) * 256), dtype=np.float32)
    for x, y in coords:
        arr = np.asarray(Image.open(os.path.join(CACHE, f"terrarium_10_{x}_{y}.png")).convert("RGB")).astype(np.float32)
        mosaic[(y - 432) * 256:(y - 431) * 256, (x - 844) * 256:(x - 843) * 256] = (
            arr[:, :, 0] * 256.0 + arr[:, :, 1] + arr[:, :, 2] / 256.0 - 32768.0)
    print(f"mosaic {mosaic.shape} range {mosaic.min():.0f}..{mosaic.max():.0f}")
    h, w = mosaic.shape
    elev = mosaic.reshape(h // 2, 2, w // 2, 2).mean(axis=(1, 3)).astype(np.float32)
    return elev


def grid_lonlat():
    """lon/lat of each grid cell centre (Web Mercator tile space)."""
    us = (np.arange(GRID_W) + 0.5) / GRID_W
    vs = (np.arange(GRID_H) + 0.5) / GRID_H
    xtile = 211.0 + us * 6.0
    ytile = 108.0 + vs * 5.0
    lons = xtile / 256.0 * 360.0 - 180.0
    lats = np.degrees(np.arctan(np.sinh(np.pi * (1.0 - 2.0 * ytile / 256.0))))
    return lons, lats


def blend_gebco(elev, gebco_path):
    """Replace bathymetry with GEBCO_2024 (15 arc-second) below -5 m."""
    import tifffile
    print(f"Reading GEBCO quadrant {gebco_path} ...")
    with tifffile.TiffFile(gebco_path) as tif:
        page = tif.pages[0]
        print(f"  shape {page.shape} dtype {page.dtype}")
        # Quadrant covers lon 90..180, lat 0..90 at 15 arc-second.
        # Crop only the rows/cols we need via memmap-style slicing if possible.
        arr = page.asarray(out="memmap")
        gh, gw = arr.shape[-2], arr.shape[-1]
        lons, lats = grid_lonlat()
        # GEBCO cell centres: lon = 90 + (col+0.5)/240, lat = 90 - (row+0.5)/240
        cols = (lons - 90.0) * 240.0 - 0.5
        rows = (90.0 - lats) * 240.0 - 0.5
        r0, r1 = int(max(0, rows.min())) - 2, int(min(gh - 1, rows.max())) + 3
        c0, c1 = int(max(0, cols.min())) - 2, int(min(gw - 1, cols.max())) + 3
        sub = np.asarray(arr[r0:r1, c0:c1], dtype=np.float32)
    print(f"  crop rows {r0}..{r1} cols {c0}..{c1} range {sub.min():.0f}..{sub.max():.0f}")
    from scipy import ndimage
    coords_y, coords_x = np.meshgrid(rows - r0, cols - c0, indexing="ij")
    gebco = ndimage.map_coordinates(sub, [coords_y, coords_x], order=1, mode="nearest")
    # Blend: full GEBCO where terrarium < -10 m, terrarium where > 0 m.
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


def flood_stats(elev, thr):
    """Flooded Taiwan+Penghu land area per sea level, connected vs bathtub."""
    from scipy import ndimage
    lons, lats = grid_lonlat()
    dlon = float(lons[1] - lons[0])
    # cell area per row (km2)
    lat_edges = np.empty(GRID_H + 1)
    lat_edges[1:-1] = (lats[:-1] + lats[1:]) / 2.0
    lat_edges[0] = lats[0] + (lats[0] - lats[1]) / 2.0
    lat_edges[-1] = lats[-1] - (lats[-2] - lats[-1]) / 2.0
    row_h_km = np.abs(np.diff(lat_edges)) * 111.195
    row_w_km = dlon * 111.320 * np.cos(np.radians(lats))
    area = np.repeat((row_h_km * row_w_km)[:, None], GRID_W, axis=1)

    def cell_of(lat, lon):
        x = int(np.argmin(np.abs(lons - lon)))
        y = int(np.argmin(np.abs(lats - lat)))
        return y, x

    land = elev > 0
    lab, ncomp = ndimage.label(land)
    tw = lab[cell_of(23.470, 120.957)]
    mask = lab == tw
    sizes = ndimage.sum_labels(land, lab, index=np.arange(1, ncomp + 1))
    for c in range(1, ncomp + 1):
        if c == tw or sizes[c - 1] < 3:
            continue
        ys, xs = np.nonzero(lab == c)
        if 119.2 <= lons[xs].mean() <= 119.9 and 23.1 <= lats[ys].mean() <= 23.9:
            mask |= lab == c  # Penghu islands
    land_area = float(area[mask].sum())
    em, tm, am = elev[mask], thr[mask], area[mask]
    curve = []
    for lv in range(-130, 101):
        if lv <= 0:
            conn = bath = 0.0
        else:
            conn = float(am[tm <= lv].sum())
            bath = float(am[em <= lv].sum())
        curve.append([lv, round(conn, 1), round(bath, 1)])
    exposed = {}
    for lv in (-130, -120, -100, -50, 0, 10, 50, 100):
        above = elev > lv
        lab2, _ = ndimage.label(above)
        c = lab2[cell_of(23.470, 120.957)]
        exposed[str(lv)] = round(float(area[lab2 == c].sum()), 1)
    return land_area, curve, exposed, cell_of


def pack_webp(elev, thr, path):
    """Pack elevation + threshold as 12-bit log-quantized codes into RGB.

    Alpha is fixed at 255: using alpha as a data channel corrupts values
    through canvas premultiplication when the browser decodes the image.
    Log quantization: ~0.1 m precision in the lowlands (flood-relevant),
    ~8 m at 3000 m, ~15 m in the deep trench.
    """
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--gebco", default=os.environ.get("GEBCO_TIF", ""),
                    help="path to GEBCO_2024 quadrant GeoTIFF (n90 s0 w90 e180)")
    args = ap.parse_args()
    os.makedirs(DATA, exist_ok=True)

    elev = fetch_terrarium()
    used_gebco = False
    if args.gebco and os.path.exists(args.gebco):
        elev = blend_gebco(elev, args.gebco)
        used_gebco = True
    else:
        print("WARNING: no GEBCO file; keeping terrarium bathymetry (ETOPO1).")

    print("priority-flood ...")
    thr = priority_flood(elev)
    land_area, curve, exposed, cell_of = flood_stats(elev, thr)
    print(f"Taiwan+Penghu land area {land_area:.0f} km2; exposed {exposed}")
    for lv in (-120, 0, 1, 3, 5, 10, 50, 66):
        row = curve[lv + 130]
        print(f"  sea {lv:+d} m flooded connected {row[1]:.0f} km2, bathtub {row[2]:.0f} km2")
    for name, lat, lon in [("Taipei", 25.0478, 121.5318), ("Puli", 23.97, 120.97),
                           ("Yushan", 23.470, 120.957)]:
        y, x = cell_of(lat, lon)
        print(f"  {name}: elev {elev[y, x]:.1f} m threshold {thr[y, x]:.1f} m")

    pack_webp(elev, thr, os.path.join(DATA, "taiwan_dem_thr.webp"))

    meta_path = os.path.join(DATA, "meta.json")
    meta = json.load(open(meta_path, encoding="utf-8"))
    meta["width"], meta["height"] = GRID_W, GRID_H
    meta["gridCellMeters"] = 280
    meta["elevationRange"] = {"min": float(elev.min()), "max": float(elev.max())}
    meta["sources"] = [
        "AWS Terrain Tiles / Tilezen terrarium z10 (land: SRTM, NASA/USGS)",
        "GEBCO_2024 Grid 15 arc-second (bathymetry)" if used_gebco
        else "ETOPO1 via terrarium tiles (bathymetry)",
    ]
    meta["floodStats"] = {
        "landAreaKm2": round(land_area, 1),
        "note": "Taiwan + Penghu land only; curve rows [seaLevelM, connectedKm2, bathtubKm2]",
        "curve": curve,
        "exposedConnectedKm2": exposed,
    }
    # merge canyon landmarks (replace by id), fill elevation from grid
    by_id = {lm["id"]: lm for lm in meta.get("landmarks", [])}
    for lm in CANYON_LANDMARKS:
        y, x = cell_of(lm["lat"], lm["lon"])
        lm = dict(lm)
        lm["elevation"] = int(round(float(elev[y, x])))
        by_id[lm["id"]] = lm
        print(f"  landmark {lm['name']} elev {lm['elevation']} m at {lm['lat']},{lm['lon']}")
    meta["landmarks"] = list(by_id.values())
    # correct overstated preset / landmark wording
    for p in meta.get("waterPresets", []):
        if p["id"] == "rise_5m":
            p["desc"] = ("海平面上升 5 公尺時，西部沿海低窪平原與河口感潮帶大範圍淹沒；"
                         "台北盆地地勢低，但海水須經淡水河口進入，連通模型下盆地中心尚未直接淹沒，"
                         "實際風險來自河水倒灌與排水不良。可切換「浴缸模型」對照兩者差異。")
            p["tag"] = "沿海平原淹沒警示"
        if p["id"] == "rise_1m":
            p["desc"] = ("IPCC 氣候推估在本世紀末升溫情境下海平面上升約 1 公尺（量級示意）。"
                         "台灣西南沿海（台南七股、嘉義東石、雲林麥寮等）低窪濕地與感潮帶首當其衝。"
                         "本模型格距約 280 公尺，+1m 範圍僅供示意。")
        if p["id"] == "rise_66m":
            p["desc"] = ("若地球南北極冰原與格陵蘭冰冠完全融化，全球海平面將上升約 66 公尺。"
                         "嘉南平原、屏東平原大部消失，台北盆地經淡水河口與海連通，台灣縮減為中央高山島弧。")
    for lm in meta["landmarks"]:
        if lm["id"] == "taipei_basin":
            lm["desc"] = ("平均海拔僅約 10~20 公尺。海平面上升時海水經淡水河口進入，"
                          "連通模型與浴缸模型的淹沒範圍差異在此最明顯。")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print(f"updated {meta_path}")
    np.save(os.path.join(CACHE, "elev_final.npy"), elev)
    np.save(os.path.join(CACHE, "thr_final.npy"), thr)


if __name__ == "__main__":
    main()
