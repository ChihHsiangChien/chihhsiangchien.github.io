# ASA 101 帆船課程互動程式

依 ASA 101 課程逐字稿整理的互動學習站，支援手機觸控（點按、拖曳、滑桿皆可操作），內容隨課程持續新增。

線上位置（上線後）：https://chihhsiangchien.github.io/asa101/
首頁連結：放在首頁「理化」區段，緊接在「3D 帆船航行與調帆模擬器」之後。

## 內容與互動

- 帆船部位圖：手繪 SVG，點按編號熱點或按鈕看部位中英文與說明（主帆、前帆、桅桿、橫桿、前支索、帆骨、Luff/Leech/Foot、Head/Tack/Clew）。
- 風向與航向模擬：拖曳船或拉滑桿改變船頭相對真風角度，即時顯示禁航區（No-go zone，±45°）、Close-hauled／Reach／Run、上風／下風舷與 Head up／Bear away 提示，帆隨航向放出。
- 控帆索具模擬：Halyard／Outhaul／Cunningham／Boom vang／Mainsheet 五條滑桿，帆肚深度（Draft）與橫桿位置即時變化，附強風／弱風建議與傾斜（Heeling）風險。
- 氣流與浮升力：迎角滑桿控制帆剖面氣流動畫，顯示浮升力大小與氣流剝離（Separation）。原理以「背風面氣流加速、壓力低」的正確講法呈現。
- 專有名詞閃卡：術語表翻卡，可依分類篩選、洗牌、切換中英方向。
- 小測驗：選擇題即時回饋與解析，涵蓋已整理課程段落。
- 課程筆記：逐字稿重點整理成可摺疊章節（目前上半天八段）。

## 如何新增下一堂課（資料驅動）

所有內容都在 `index.html` 的 `<script>` 開頭「資料區」，改資料即可，畫面自動產生，不必改版面程式：

1. 新增筆記章節：在 `CHAPTERS` 陣列尾端加一個物件
   `{title:"標題", tags:["術語","Term"], points:["重點一","重點二"]}`。
2. 新增術語：在 `TERMS` 加 `{cat:"分類", zh:"中文", en:"English", note:"一句說明"}`。
   分類沿用既有四類（船體與尺寸／帆與帆具／索具與硬體／空氣動力與操船），新分類會自動出現在閃卡篩選按鈕。
3. 新增題目：在 `QUESTIONS` 加 `{q:"題目", options:["A","B","C","D"], answer:0, why:"解析"}`（answer 是正解索引，從 0 起）。
4. 新增部位熱點：在 `PARTS` 加 `{id, zh, en, x, y, desc}`，x/y 是部位圖 SVG（viewBox 640×540）座標。
5. 圖片：一律用手繪 SVG，或授權乾淨的搜尋圖片（如 Pexels），壓縮到長邊約 1200px 放 `images/`，並在頁尾與本 README 標明來源與授權。課程照片不直接使用。
6. 改完本機開 `index.html` 檢查手機寬度（約 390px）不橫向捲動、按鈕可點，再 commit／push。

## 圖片來源與授權

- `images/hero-sailboats.jpg`：擷取自 Pexels 授權影片「Aerial view of sailboats on open sea」，作者 Julien Goettelmann，來源 https://www.pexels.com/video/aerial-view-of-sailboats-on-open-sea-28800830/ ，Pexels License 可免費使用，已縮放至長邊 1200px。
- 其餘圖示皆為手繪 SVG，無外部依賴，可離線開啟。
- Drive「ASA課程」課程照片未使用於本網站。

## 待確認

- 術語中文譯名以課堂講法為準；若教材 PDF 用字不同（例如橫桿／帆桁），再統一修訂。
- 禁航區以課堂講的真風角 ±45° 呈現；實際船隻角度依船型不同。
