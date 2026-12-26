# 影片模式（Video Mode）使用說明

給《海平面實驗室》影片製作用的確定性控制介面：用程式設定海平面、攝影機、標籤、剖面與數據卡，逐格截圖合成影片，不靠螢幕錄影、不模擬滑鼠。

## 進入乾淨畫面

```
index.html?video=1&w=1920&h=1080&safeBottom=90
```

- `video=1`：隱藏控制面板、標題、HUD、載入畫面與 toast；畫面只留地形、指定標籤、指定數據卡與 overlay。指北針與資料來源徽章預設隱藏，可用 `setState({ compass: true, attribution: true })` 開啟（位置在字幕安全區上方）。
- `w` / `h`：固定輸出尺寸（預設 1920×1080），像素比固定 1，截圖尺寸精確。
- `ss`：超取樣倍率（1–3，預設 1）。`ss=2` 時以 3840×2160 後備緩衝渲染，截圖後再縮回 1920×1080，可再壓低山脊邊緣鋸齒；`capture.mjs --scale 2` 會自動帶上。地形著色本身已用 mipmapped 高程貼圖抗閃爍（山區 zoom 抖動修復，2026-12-26），一般渲染不需開 ss，成片逐格可考慮。
- `safeBottom`：底部字幕安全區高度（px，預設 90）。標籤、數據卡、剖面面板、overlay 點都不會進入這個區域。
- 影片模式停用：攝影機慣性（damping）、水位自動演變動畫、水位 lerp、標籤飛行動畫、CSS 動畫與轉場、自由運行的 RAF 迴圈。畫面只在呼叫 API 時重繪，同一狀態重複截圖結果一致。
- 一般模式（無參數）行為不變；`window.__seaLab` API 在一般模式也可用，方便除錯。

## API：`window.__seaLab`

### `ready`（Promise）

資料載入、首格渲染與字型就緒後 resolve，回傳 `getState()`。截圖前務必先 `await __seaLab.ready`，不會截到載入畫面。

### `setDataset(name)` / `setState({ dataset })`

```js
await __seaLab.setDataset('region');  // 'taiwan'（280 m）| 'region'（約 728 m）
await __seaLab.setState({ dataset: 'region', waterLevel: -120 });
__seaLab.setState({ waterLevel: 0 }); // 不帶 dataset：同步、行為與舊版相同
```

- 區域模式範圍 lon 116.4–131.0、lat 16.2–30.8（呂宋北部至吐噶喇海峽，含巴丹群島、八重山、沖繩、東沙島；太平島不在範圍內）。資料檔 3.70 MB，來源 GEBCO 2024 海底＋SRTM 陸地，畫面 attribution 會標示約 728 m 格距。
- 切換資料集需要下載／解碼另一套 DEM，因此是 async，回傳 Promise；不帶 `dataset`、或 `dataset` 與目前相同時，`setState` 維持同步回傳狀態，向後相容。
- 切換後水位、淹水模型、放大倍率、主題、等高線、標籤與 overlay 保留；剖面標記清除（座標屬舊網格）。攝影機預設回到該資料集全景；若先前已 `setCamera`，保留同一經緯度注視點並把距離換算為相同公里數。`setDataset(name, { resetCamera: true })` 可強制全景。
- 區域模式不顯示淹水面積、相連陸地面積與台北盆地狀態（格距太粗），`getState().stats` 對應欄位為 `null`／說明文字。
- timeline 不支援中途切換資料集：先 `await setDataset(...)` 再 `setTimeline`／`seek`；keyframe 寫了不同 `dataset` 會拋錯提醒。

### `setState(state)` → 回傳套用後狀態

即時生效、無 lerp 殘留。所有欄位可選：

```js
__seaLab.setState({
  dataset: 'taiwan',                // 可選；改變資料集時回傳 Promise，須 await
  waterLevel: -120,                 // 公尺，-7000..100
  floodMode: 'connected',           // 'connected' | 'bathtub'
  exaggeration: 10,                 // 垂直放大 1..30
  contours: { on: true, interval: 200, opacity: 0.6 },
  theme: 0,                         // 0..3 或 'hypsometric'|'natural'|'scifi'|'hillshade'
  sunAzimuth: 315,                  // 太陽方位角（度）
  labels: ['yushan', 'taipei_basin'], // 地標 id 陣列 | 'none' | 'all'
  labelOpacity: 1,                  // 數字，或 { 地標id: 透明度 } 做淡入淡出
  dataCard: { title: '末次冰盛期', lines: ['海平面約 −120 m'], position: 'top-left' },
  compass: false, attribution: false,
  waterVisible: true,
  safeBottom: 90,
  controls: false                   // 是否允許滑鼠操作（影片模式預設關）
});
```

- 影片模式預設 `labels: 'none'`。指定少數標籤時會自動避碰（重疊時上移）並夾在畫面內、避開字幕安全區。
- `dataCard: null` 隱藏數據卡；`position` 可為 `top-left`、`top-right`、`bottom-left`、`bottom-right`（底部位置在安全區上方）；另可給 `opacity`。
- 地標 id 見目前資料集 meta 的 `landmarks[].id`：台灣精細見 `data/meta.json`（如 `yushan`、`taipei_basin`、`penghu`、`kaoping_canyon`）；區域見 `data/region_meta.json`（如 `mt_pulag`、`batanes`、`luzon_strait`、`yaeyama`、`kerama_gap`、`okinawa`、`watase_line`、`tokara_strait`、`dongsha`）。

### `setCamera(spec)` / `getCamera()`

```js
__seaLab.setCamera({ lon: 120.9, lat: 23.7, azimuthDeg: 195, elevationDeg: 38, distance: 118 });
```

- `lon` / `lat`：攝影機注視點的經緯度。注視點高度固定在參考面（預設海平面 0 m），**不取地形高程**——取樣地形會讓注視點在運鏡跨山時上下跳，畫面像飛機亂流抖動。需要固定偏移時給 `targetElevMeters`（公尺，隨垂直誇張縮放）或 `targetY`（世界單位）；`getCamera()` 另回傳 `targetY` 與 `cameraY` 供運鏡平滑度量測。
- `azimuthDeg`：**攝影機所在位置**相對注視點的方位角，自正北順時針量（0 = 攝影機在注視點北方、往南看；90 = 在東方、往西看；180 = 在南方、往北看）。與指北針定義一致：方位角 180 時北方在畫面上方。
- `elevationDeg`：攝影機仰角（2..89，90 為正俯視）。
- `distance`：世界單位（台灣精細 1 單位 ≈ 6.67 km；區域 1 單位 ≈ 12.4 km）；也可改給 `distanceKm`，會依目前資料集換算。跨資料集沿用同一鏡頭距離時優先用 `distanceKm`。
- 未給的欄位沿用目前值。`getCamera()` 回傳同一組欄位（含 `distanceKm`）。

### `setProfile(spec)` 

```js
__seaLab.setProfile({ a: { lon: 119.5, lat: 23.5 }, b: { lon: 122.5, lat: 23.5 }, show: true });
__seaLab.setProfile({ show: false }); // 隱藏面板（保留 3D 測線與 A/B 標記）
__seaLab.setProfile(null);            // 清除測線、標記與面板
```

直接以座標產生剖面，不用模擬點擊；回傳 `{ a, b, totalDistanceKm, maxElev, minElev }`。影片模式剖面面板固定在字幕安全區上方，工具列隱藏。

### `setOverlay(overlay)`（生物地理圖層）

```js
__seaLab.setOverlay({
  points: [{ lon: 121.5542, lat: 22.0558, label: '蘭嶼', color: '#ffd166' }],
  lines:  [{ points: [[121.0, 23.0], [122.0, 24.0]], color: '#ff8fa3', width: 3, dash: '10 8', label: '示意界線' }],
  arrows: [{ from: { lon: 121.5, lat: 22.1 }, to: { lon: 121.0, lat: 23.5 }, color: '#7bf1a8', label: '擴散' }],
  opacity: 1
});
__seaLab.setOverlay(null); // 清除
```

回傳 `{ drawn, outOfBounds }`。超出目前 DEM 範圍的點不繪製、列入 `outOfBounds`——不拿假地形充數。台灣精細範圍 lon 116.72–125.16、lat 20.63–27.06；區域範圍 lon 116.4–131.0、lat 16.2–30.8，呂宋、巴丹、沖繩、吐噶喇的點在區域模式可繪製，太平島仍在範圍外。

### `setTimeline(timeline)` / `seek(t)` / `renderFrame(t)`

```js
__seaLab.setTimeline({
  duration: 6,
  keyframes: [
    { t: 0, camera: { lon: 120.9, lat: 23.7, azimuthDeg: 195, elevationDeg: 38, distance: 150 },
      state: { waterLevel: 0, labels: [], labelOpacity: 0 } },
    { t: 6, camera: { lon: 119.8, lat: 24.0, azimuthDeg: 215, elevationDeg: 32, distance: 125 },
      state: { waterLevel: -120, labels: ['taiwan_strait_bridge', 'penghu'], labelOpacity: 1 } }
  ]
});
__seaLab.seek(3.0);        // 跳到 3 秒處（確定性，同一 t 結果一致）
__seaLab.renderFrame(3.0); // 只重繪目前狀態
__seaLab.batch(() => {     // 多個 API 一起套用、最後只渲染一格（截圖工具內部使用）
  __seaLab.setState({ waterLevel: -120 });
  __seaLab.setCamera({ lon: 119.8, lat: 24.0, azimuthDeg: 215, elevationDeg: 32, distance: 100 });
});
```

- 關鍵影格可只寫有變化的欄位（累積繼承）。數值欄位（攝影機、水位、放大倍率、太陽方位、標籤透明度）以 smootherstep（五次，兩端速度與加速度皆為零）插值，方位角走最短路徑，攝影機距離（`distance`／`distanceKm`）在對數空間插值讓 zoom 速度均勻；`ease: 'linear'` 可改線性。離散欄位（淹水模型、主題、數據卡、剖面、overlay）在關鍵影格時刻切換。
- 標籤集合改變時自動交叉淡入淡出。
- 範例見 `scripts/example-timeline.json`（6 秒：全景 → 水位 0 到 −120 → 標籤淡入）。

### `getState()`

回傳目前完整狀態，含 `dataset`、`gridCellMeters`、`bounds`、`waterLevel`、`floodMode`、`exaggeration`、等高線、標籤、攝影機，以及統計 `stats.floodAreaKm2`（淹沒面積）、`stats.exposedKm2`（相連陸地面積）、台北盆地與台灣海峽狀態文字。區域模式前三項統計不顯示（`null`／說明）。寫旁白數字前先用它核對畫面與格距。

## 截圖與逐格輸出：`scripts/capture.mjs`

依賴：Node ≥ 18、`playwright-core`、Chromium（不自動下載瀏覽器）。

```bash
npm install --no-save playwright-core   # 任一資料夾，再以 NODE_PATH 指向
node scripts/capture.mjs --state scripts/example-state.json --out shot.png
node scripts/capture.mjs --timeline scripts/example-timeline.json --fps 30 --outdir frames/
ffmpeg -framerate 30 -i frames/frame_%04d.png -c:v libx264 -pix_fmt yuv420p out.mp4
```

- 內建靜態伺服器（專案根目錄），或 `--url` 指定已啟動的伺服器。
- Chromium 尋找順序：`$CHROME_PATH` → `~/.cache/ms-playwright` → 系統路徑。
- 等待 `__seaLab.ready` 才截；封鎖 Google Fonts 下載，字型固定走系統 sans-serif，逐格字形一致。
- state／timeline JSON 可加 `"dataset": "region"`（或在 `state.dataset`），截圖工具會先 await 切換再套用鏡頭；timeline 的資料集在開始前選定，不中途切換。摘要含 `loadMs` 與 state 套用 `applyMs`，可量測區域資料載入成本。
- timeline 格數 = `round(duration × fps) + 1`（含首尾格）。
- console 有錯誤時 exit code 非 0，並在 JSON 摘要列出。
- 速度注意：無 GPU 的環境以 SwiftShader 軟體渲染，1920×1080 每格約需數秒至十餘秒（地形 fragment shader 較重）；逐格輸出建議在有 GPU 的機器執行，或先以較低 fps 出預覽。實際量測見交付回報。

Three.js 已改為本地檔案 `lib/three.min.js`、`lib/OrbitControls.js`（與 repo 內 `stem/lib/` 相同版本），不再依賴 CDN，離線與截圖環境都可載入。

## 生物地理區域模式（已實作）

原評估結論採方案 2「第二套低解析度區域資料集」，2026-12-26 已實作：

- 範圍 lon 116.4–131.0、lat 16.2–30.8，比原評估的 117–131°E、17.5–29.5°N 略擴，原因是東沙島在 116.73°E、呂宋最高峰普拉格山在 16.58°N、吐噶喇海峽中心約 30°N；不擴就涵蓋不到任務地點。太平島（10.37°N, 114.36°E）仍在範圍外，明說不含。
- 網格 2048×2240、格距約 728 m，資料檔 `data/region_dem_thr.webp` 3.70 MB（原估計 2–4 MB 內）。幾何 704×768（約 108 萬三角形），台灣精細為 768×640（約 98 萬三角形）。
- 來源：GEBCO_2024 Grid 15 角秒海底＋ AWS Terrain Tiles terrarium zoom 9 陸地（SRTM），融合與打包同主資料集，`scripts/build_region_dem.py` 可重建並輸出抽查驗證。兩來源都比輸出格細，以面積平均降採樣，不插值冒充解析度。
- 一般介面與影片 API 都可切換；區域模式不顯示淹水面積統計，畫面標示格距。overlay、標籤、剖面、水位滑桿皆可用。
- −120 m 連通性已在格網上驗證：台灣與福建同屬一陸塊；蘭嶼與呂宋、蘭嶼與台灣、八重山與台灣、沖繩與宮古、奄美與屋久島、惡石島與小寶島皆不相連。吐噶喇與呂宋海峽在冰盛期仍為海洋，第 2、3 集論點成立。
- 資料授權：GEBCO 需標示來源，SRTM 為 NASA/USGS 公開資料，畫面與影片說明欄都要標。
