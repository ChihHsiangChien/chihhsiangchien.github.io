// =============================================================================
// Graded Sailing Notes & Beginner Visual Guide (9 Interactive Lessons)
// Self-contained module (no circular imports from sailing-physics.js)
// =============================================================================

export const LESSON_LEVELS = [
  { id: 'all', label: '全部 09' },
  { id: 'starter', label: '入門必讀' },
  { id: 'core', label: '核心操船' },
  { id: 'advanced', label: '進階調帆' },
  { id: 'voyage', label: '遠航實戰' },
];

export const SAILING_NOTES = [
  {
    id: 'note-01',
    num: '01',
    level: 'starter',
    levelLabel: '入門必讀 · 船體方向',
    kicker: '01 / ANATOMY & WINDWARD',
    title: '認識船體、左右舷與受風側',
    analogy: '想像坐在船尾往前看：左邊永遠是「左舷（紅）」、右邊永遠是「右舷（綠）」；風先吹到的那一側叫「迎風側」，另一側則是「背風側」。',
    summary:
      '航海不講「你的左手邊」，而是以船體為基準。分清楚迎風側（Windward）與背風側（Leeward），你才知道帆該往哪邊放、人員該坐在哪一側壓舷保持平衡。',
    steps: [
      '確認頂部中央工具列的「構造」標籤已開啟，拖曳旋轉 3D 船體認識主帆、前帆與龍骨。',
      '點擊頂部工具列的「龍骨」視角，觀察水下重鉛球如何像不倒翁一樣抵抗風的傾覆力。',
      '點選下方「迎風 45°」或「側風 90°」，觀察帆永遠會往背風側擺出。',
    ],
    pitfall: '口訣：Port（左舷，4 個字母）＝ Left（左，4 個字母）＝ 紅燈；Starboard 右舷 ＝ 綠燈。',
    goalHint: '切換到「龍骨」視角或開啟「構造」標籤觀察水下龍骨與帆面部位',
    preset: { windFrom: 90, heading: 0, windSpeed: 10, auto: true, showLabels: true, showApparent: false, showForces: false, view: 'orbit' },
  },
  {
    id: 'note-02',
    num: '02',
    level: 'starter',
    levelLabel: '入門必讀 · 推進原理',
    kicker: '02 / POINTS OF SAIL & TRIM',
    title: '航向七區、升力原理與調帆黃金口訣',
    analogy: '迎風航行時，帆就像垂直立在水面上的「飛機機翼」，靠兩側氣壓差產生向前的吸力；只有正順風時才像「撐開的大雨傘」被風推著跑。',
    summary:
      '很多人誤以為帆船只能順風推著走，其實靠機翼升力與水下龍骨阻擋橫移，帆船在迎風 45°～側風 90° 往往最快！調帆只需記住一條鐵則：「迎風收緊、順風放鬆」。',
    steps: [
      '依次點擊下方「45° 迎風」→「90° 側風」→「180° 正順風」，對比藍色航向角 TWA 與自動主帆角度。',
      '留意紅色 3D「帆力」向量如何由側面升力轉成純向前推力（頂部工具列可切換顯示）。',
      '試著切換「手動調帆」，體會口訣：不確定有沒有失速時，「When in doubt, let it out（先放鬆看看）」。',
    ],
    pitfall: '常見誤區：順風時一直死命拉緊主帆，會把帆「憋死（Stall）」反而大幅降速！',
    goalHint: '開啟「帆力」向量，並體驗 135° 側順風或 90° 側風航向的帆角變化',
    preset: { windFrom: 90, heading: 0, windSpeed: 12, auto: true, showApparent: false, showForces: true, view: 'orbit' },
  },
  {
    id: 'note-03',
    num: '03',
    level: 'starter',
    levelLabel: '入門必讀 · 風的秘密',
    kicker: '03 / TRUE VS APPARENT WIND',
    title: '先認真風，再看視風',
    analogy: '就像在微風日騎腳踏車：雖然風是從側面吹來，但騎得越快，你臉上越覺得風是「迎面從斜前方」吹來的——這就是真風與船速風合成的「視風」。',
    summary:
      '真風（True Wind）是海面上固定不變的風；當帆船前進時，船上的人、風標與帆面實際感受到的卻是「視風（Apparent Wind）」。所以調帆永遠是跟著視風角（AWA）調整！',
    steps: [
      '在頂部中央工具列的「向量圖層」確認已開啟琥珀色「視風」與藍色「真風」，比較兩者角度差。',
      '在右側「01 風況與航向」將真風速由 6 kn 拖到 18 kn，觀察車速提高後視風角（AWA）如何往前旋轉。',
      '若從側風切換成加速狀態，注意主帆其實要配合視風稍微再收緊一點。',
    ],
    pitfall: '新手常只盯著氣象預報的真風方向調帆，卻忽略船跑起來後「視風永遠比真風更偏船首」。',
    goalHint: '在「視風」向量開啟下，於側風附近將真風速調升至 16 kn 以上觀察 AWA 前移',
    preset: { windFrom: 90, heading: 0, windSpeed: 10, auto: true, showApparent: true, showForces: false, view: 'orbit' },
  },
  {
    id: 'note-04',
    num: '04',
    level: 'core',
    levelLabel: '核心操船 · 上風策略',
    kicker: '04 / NO-GO ZONE & VMG',
    title: '航海禁區與 Z 字形搶風',
    analogy: '就像爬陡坡不能直直往上衝而要走之字形山路：帆船無法直指來風 ±40° 內的「航海禁區」，必須走約 45° 的 Z 字形折帆（Tacking）靠近上風終點。',
    summary:
      '船首一旦進入正對來風的紅色 ±40° 航海禁區，帆面升力歸零並劇烈拍動（In Irons）。這也是「有效上風速度（VMG）」的重要性：把船頭保持在約 45° 全速前進，上風推進反而比硬擠 35° 快得多！',
    steps: [
      '先點擊下方「45° 迎風」建立 5–7 kn 船速，記住左側儀表的 VMG 數值。',
      '拖曳左側戰術雷達把船首轉向 0° 航海禁區，感受帆面空拍與船速驟降。',
      '點擊下方「↶ Tack 迎風換舷」，觀察 3D 動畫如何帶著慣性俐落切過航海禁區換到另一舷。',
    ],
    pitfall: '切記在航海禁區失速後船舵會無效！執行 Tack 前一定要先確保有足夠初始船速。',
    goalHint: '點擊下方「Tack 迎風換舷」示範一次，或完成切過 0° 航海禁區的轉向動作',
    preset: { windFrom: 45, heading: 0, windSpeed: 14, auto: true, showApparent: true, showForces: true, view: 'orbit' },
  },
  {
    id: 'note-05',
    num: '05',
    level: 'core',
    levelLabel: '核心操船 · 手動調帆',
    kicker: '05 / TELLTALES & TRIM',
    title: '用風向線（Telltales）判讀收放帆',
    analogy: '貼在前帆前緣兩側的紅色／綠色小毛線就像賽車氣流煙霧：兩邊同時乖乖向後飄平時阻力最小；只要某一邊亂翹或下垂，就是在向你求救！',
    summary:
      '「看線不猜角度」是所有龍骨帆船水手的必修課：迎風側風向線亂飄代表帆太鬆（風吹到背面去了）；背風側風向線下垂失速則代表拉得太死、氣流無法繞過帆背。',
    steps: [
      '此情境已切至「手動調帆」，先觀察右側「02 主前帆調整」與前帆過鬆時的晃動。',
      '將「前帆開角」大幅放到 65° 以上，觀察 3D 帆面上的紅色迎風線劇烈上飄。',
      '接著逐步「收回前帆」至約 18°–28° 區間，直到兩側風向線都往後平順飄直且船速飆升！',
    ],
    pitfall: '簡短口訣：「內（迎風）飄向內收，外（背風）垂向外放」；若拿舵手想省力，「飄哪邊就往哪邊微修船頭（Chase the telltale）」也有效！',
    goalHint: '在手動模式下調整主／前帆開角，讓前帆氣流進入「平順貼附（flow）」狀態',
    preset: { windFrom: 65, heading: 0, windSpeed: 12, auto: false, main: 34, jib: 60, showApparent: true, showForces: true, view: 'orbit' },
  },
  {
    id: 'note-06',
    num: '06',
    level: 'core',
    levelLabel: '核心操船 · 換舷安全',
    kicker: '06 / TACK VS JIBE SAFETY',
    title: '迎風換舷（Tack）與順風換舷（Jibe）',
    analogy: 'Tack 是開門迎風轉彎，帆面只是溫柔從一側飄到另一側；Jibe 則是背對強風轉彎，如果不先收短門縫，沉重的帆桁會像彈弓一樣突然暴衝甩過駕駛艙！',
    summary:
      '初學者最常受傷的動作就是「意外順風換舷（Accidental Jibe）」。在 3D 俯視角下，你可以清楚看到「主帆先收接近中心線 → 船尾過風 → 受控放帆」這套能救命的標準 SOP。',
    steps: [
      '已為你切到最佳觀察的「俯視」角度與 135° 側順風航向。',
      '點擊下方「↷ Jibe 順風換舷」，盯緊白色帆桁如何在船尾過風前先被拉回船中央。',
      '想像實船場景：在「Prepare to Jibe! → Jibe Ho!」口令下，所有人必須低頭遠離帆桁掃掠扇區。',
    ],
    pitfall: '危險動作：在沒收主帆的情況下於正順風附近猛轉方向舵，極易引發高速甩桁斷裂或撞傷乘員！',
    goalHint: '點擊下方「↷ Jibe 順風換舷」，在俯視角下完成一次受控換舷流程',
    preset: { windFrom: 135, heading: 0, windSpeed: 12, auto: true, showApparent: false, showForces: false, view: 'top' },
  },
  {
    id: 'note-07',
    num: '07',
    level: 'advanced',
    levelLabel: '進階調帆 · 重風控傾',
    kicker: '07 / REEFING & BALANCE',
    title: '強風縮帆、帆形與龍骨穩性',
    analogy: '帆船不是側躺越斜越快！側傾超過 20° 就像汽車輪胎打滑一樣，船舵必須大角度硬扳才能走直線，產生巨大煞車阻力。這時「主動減小帆面積」反而能跑得更快！',
    summary:
      '面對 20 kt 以上陣風，老練的船長會透過三招「卸壓（Depower）」把船身救回舒適的 12°–18° 側傾：加大帆頂扭轉（Twist）、下放主帆滑軌（Traveller），以及果斷執行縮帆（Reefing）。',
    steps: [
      '目前設定在 22 kn 強風近迎風，先看左側「側傾 HEEL」是否已亮起過斜警告（超過 20°）。',
      '打開右側「04 進階帆形」，將縮主帆切換為「一段縮帆」或「二段縮帆」，見證側傾馬上回到健康範圍。',
      '可再微調「帆頂扭轉」到 16°+ 或把滑軌往背風側移，體驗船身變輕快、舵壓下降的效果。',
    ],
    pitfall: '口訣：「想到該縮帆的時候，就已經該縮帆了！」（When you first think about reefing, reef!）',
    goalHint: '在 22 kn 強風下切換「一段／二段縮帆」或「加大帆頂扭轉」，將側傾穩在 20° 以下',
    preset: { windFrom: 65, heading: 0, windSpeed: 22, auto: true, reef: 0, twist: 8, camber: 14, showForces: true, view: 'orbit' },
  },
  {
    id: 'note-08',
    num: '08',
    level: 'advanced',
    levelLabel: '進階調帆 · 順風加速',
    kicker: '08 / ASYMMETRIC SPINNAKER',
    title: '不對稱球帆與內外繞',
    analogy: '前帆太小不足以在側順風吃風時，從中艙艙口升起輕薄澎湃的球帆就像換上渦輪增壓！順風換舷時，金色帆腳角（Clew）要走前支索內側還是外側，取決於風力大小。',
    summary:
      '不對稱球帆適用於側順風至深側順風（TWA 105°–160°）。「內繞」路徑較短、不易垂海，是 3D 模擬中結構緊湊的常見練習；「外繞」則會先往前飄出一大圈，微風時較不容易捲卡到前支索。',
    steps: [
      '打開右側控制艙的「03 球帆與內外繞」分頁，先看球帆從中艙艙口依 Tack → Head → Clew 升起的姿態。',
      '在右側「換舷路線」切換「內繞」與「外繞」，分別按一次「升帆並示範 Jibe」。',
      '從俯視視角對比金色球體在兩種路線下的空間軌跡差異。',
    ],
    pitfall: '球帆只能在順風側使用！一旦準備大幅轉回迎風（TWA < 90°），務必先將球帆收進艙口再升起前帆。',
    goalHint: '保持球帆升起狀態下，點擊下方或右側面板示範一次「Jibe 球帆換舷」',
    preset: { windFrom: 135, heading: 0, windSpeed: 11, auto: true, spinnaker: true, spinRoute: 'inside', view: 'top' },
  },
  {
    id: 'note-09',
    num: '09',
    level: 'voyage',
    levelLabel: '遠航實戰 · 避讓與導航',
    kicker: '09 / COLREGS & PASSAGE',
    title: '避讓原則與長距離航線規劃',
    analogy: '把大海當成沒有紅綠燈的十字路口：兩艘帆船交會時要看風從哪邊來；跑長距離遠航時，則要像看汽車導航一樣盯緊左下方 GPS 海圖儀與風向變化。',
    summary:
      '海上通行有三大鐵則：「右舷受風船優先（紅燈讓綠燈）」、「同舷時下風船優先」、以及「帆船讓無閃失的受限/作業船舶」。進入遠航挑戰模式後，善用 ← / → 左右鍵微調航向、提早避開綠色淺灘環，遇颮線陣風雲帶記得提前釋帆或縮帆！',
    steps: [
      '在心裡複誦口訣：「右舷受風我是王；同舷我靠上風得讓下風；正後追越我得讓前船」。',
      '下方可直接開啟「ASA 101 避讓沙盒」看 6 種動態交會船位，或按「進入遠航挑戰 ↗」實際駕駛穿越浮標。',
      '在遠航模式中，觀察海圖儀 `BRG`（目標方位）與船首虛線對齊即可穩定前進，可按 2× / 4× 加速航行。',
    ],
    pitfall: '實船與遠航挑戰中，最常擱淺的原因不是忘記轉彎，而是「太晚遠離島嶼周邊的淺綠沙洲環（Shoal）」。',
    goalHint: '點擊下方按鈕進入「ASA 101 避讓沙盒」或開啟「遠航挑戰」體驗實戰導航',
    preset: { windFrom: 45, heading: 0, windSpeed: 14, auto: true, showApparent: true, showForces: false, view: 'orbit' },
    actions: [
      { id: 'colregs', label: '開啟避讓互動沙盒 ↗' },
      { id: 'voyage', label: '啟動遠航挑戰 ↗' },
    ],
  },
];

// =============================================================================
// Bespoke Beginner SVG Diagrams for Each Note (540 × 190)
// =============================================================================
export function renderLessonIllustration(noteId) {
  switch (noteId) {
    case 'note-01':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="船體左右舷、迎風側與背風側圖解">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <!-- Wind arrows from top-right -->
          <g stroke="#38d6f5" stroke-width="2.2" fill="none">
            <line x1="415" y1="22" x2="365" y2="56"/><path d="M365 56l9-1m-9 1l3-9" stroke-linecap="round"/>
            <line x1="455" y1="42" x2="405" y2="76"/><path d="M405 76l9-1m-9 1l3-9" stroke-linecap="round"/>
          </g>
          <text x="430" y="24" fill="#38d6f5" font-size="11" font-weight="700">來風 Windward</text>
          <!-- Hull Top-Down -->
          <path d="M270 30 C302 58 310 112 296 158 L244 158 C230 112 238 58 270 30 Z" fill="#102b40" stroke="#7ec8e3" stroke-width="2"/>
          <path d="M270 30 C244 58 235 112 246 156" fill="none" stroke="#ff5e6c" stroke-width="4" stroke-linecap="round"/>
          <path d="M270 30 C296 58 305 112 294 156" fill="none" stroke="#2ee6a6" stroke-width="4" stroke-linecap="round"/>
          <!-- Boom & Sail swung to Port (Leeward) -->
          <path d="M270 86 Q216 112 204 148" fill="none" stroke="#e9f4fa" stroke-width="4" stroke-linecap="round"/>
          <line x1="270" y1="86" x2="212" y2="146" stroke="#ffb443" stroke-width="2.5"/>
          <circle cx="270" cy="86" r="4.5" fill="#ffb443"/>
          <!-- Labels -->
          <text x="115" y="54" fill="#ff7a85" font-size="12" font-weight="700">左舷 PORT（紅）</text>
          <text x="95" y="72" fill="#8fb0c2" font-size="10.5">在此圖為背風側 Leeward</text>
          <text x="95" y="138" fill="#ffb443" font-size="10.5">主帆永遠擺向背風側</text>
          <text x="328" y="102" fill="#2ee6a6" font-size="12" font-weight="700">右舷 STBD（綠）</text>
          <text x="328" y="120" fill="#8fb0c2" font-size="10.5">此圖為迎風側（壓舷坐這側）</text>
          <text x="270" y="20" text-anchor="middle" fill="#e9f4fa" font-size="11" font-weight="700">船首 BOW ↑</text>
          <text x="270" y="176" text-anchor="middle" fill="#8fb0c2" font-size="10.5">船尾 STERN</text>
        </svg>`;

    case 'note-02':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="航向七區與調帆開角對應圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <text x="155" y="22" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="700">▼ 真風從上方 N (000°) 吹來</text>
          <!-- Points of Sail wheel on left -->
          <g transform="translate(155, 108)">
            <circle r="66" fill="rgba(56,214,245,0.06)" stroke="rgba(110,195,224,0.28)" stroke-width="1.2"/>
            <path d="M0 0 L-42 -51 A66 66 0 0 1 42 -51 Z" fill="rgba(255,94,108,0.24)" stroke="#ff5e6c" stroke-width="1"/>
            <text y="-38" text-anchor="middle" fill="#ff7a85" font-size="9.5" font-weight="700">航海禁區 ±40°</text>
            <text x="68" y="-30" fill="#e9f4fa" font-size="10">45° 迎風 (收緊)</text>
            <text x="74" y="4" fill="#2ee6a6" font-size="10" font-weight="700">90° 側風 (半放)</text>
            <text x="66" y="42" fill="#ffb443" font-size="10">135° 側順風 (大放)</text>
            <text x="0" y="76" text-anchor="middle" fill="#8fb0c2" font-size="10">180° 正順風 (全放)</text>
            <text x="-132" y="4" fill="#8fb0c2" font-size="10">口訣：越迎風收越緊</text>
            <text x="-132" y="20" fill="#8fb0c2" font-size="10">越順風放越開</text>
          </g>
          <!-- Airfoil Lift Box on right -->
          <g transform="translate(360, 26)">
            <rect width="164" height="148" rx="8" fill="#081a2c" stroke="rgba(56,214,245,0.3)"/>
            <text x="82" y="22" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="700">為何能斜逆風前進？</text>
            <path d="M46 116 Q54 68 92 48" fill="none" stroke="#e9f4fa" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="74" y1="80" x2="118" y2="52" stroke="#ff5e6c" stroke-width="2.5"/>
            <path d="M118 52l-8 1m8-1l-3 8" stroke="#ff5e6c" stroke-width="2" fill="none"/>
            <line x1="74" y1="80" x2="74" y2="40" stroke="#2ee6a6" stroke-width="2.5"/>
            <path d="M74 40l-4 7m4-7l4 7" stroke="#2ee6a6" stroke-width="2" fill="none"/>
            <text x="76" y="37" fill="#2ee6a6" font-size="10" font-weight="700">向前推力</text>
            <text x="108" y="70" fill="#ff7a85" font-size="10">帆升力</text>
            <text x="82" y="136" text-anchor="middle" fill="#8fb0c2" font-size="10">水下龍骨擋住橫漂＝往前衝</text>
          </g>
        </svg>`;

    case 'note-03':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="真風與船速風合成視風向量三角形">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <text x="270" y="22" text-anchor="middle" fill="#e9f4fa" font-size="12" font-weight="700">視風（Apparent）＝ 真風（True）＋ 船速逆風（Boat Speed）</text>
          <!-- Vector Triangle -->
          <g transform="translate(80, 40)">
            <!-- Boat heading -->
            <line x1="80" y1="120" x2="80" y2="25" stroke="rgba(233,244,250,0.45)" stroke-dasharray="4 3" stroke-width="1.5"/>
            <text x="80" y="18" text-anchor="middle" fill="#e9f4fa" font-size="10.5">船首航向</text>
            <!-- True Wind from right side -->
            <line x1="80" y1="120" x2="210" y2="120" stroke="#38d6f5" stroke-width="3"/>
            <path d="M210 120l-9-5m9 5l-9 5" stroke="#38d6f5" stroke-width="2.5" fill="none"/>
            <text x="145" y="138" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="700">真風 TWS (側面吹來)</text>
            <!-- Boat speed wind from bow -->
            <line x1="210" y1="120" x2="210" y2="48" stroke="#8fb0c2" stroke-width="2.5" stroke-dasharray="5 3"/>
            <path d="M210 48l-5 8m5-8l5 8" stroke="#8fb0c2" stroke-width="2" fill="none"/>
            <text x="218" y="88" fill="#8fb0c2" font-size="10.5">船速越快 → 此邊越長</text>
            <!-- Resultant Apparent Wind -->
            <line x1="80" y1="120" x2="210" y2="48" stroke="#ffb443" stroke-width="3.2"/>
            <path d="M210 48l-10 1m10-1l-5 9" stroke="#ffb443" stroke-width="2.4" fill="none"/>
            <text x="128" y="70" fill="#ffb443" font-size="11.5" font-weight="700">視風 AWA</text>
            <text x="115" y="86" fill="#ffe2ad" font-size="10">(角度比真風更靠船首！)</text>
          </g>
          <rect x="355" y="54" width="166" height="98" rx="8" fill="#081a2c" stroke="rgba(255,180,67,0.35)"/>
          <text x="438" y="76" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="700">調帆結論</text>
          <text x="369" y="98" fill="#e9f4fa" font-size="10.5">• 帆只感應得到「視風」</text>
          <text x="369" y="116" fill="#e9f4fa" font-size="10.5">• 船加速後視風更迎面</text>
          <text x="369" y="134" fill="#2ee6a6" font-size="10.5">• 主／前帆需略微收緊！</text>
        </svg>`;

    case 'note-04':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="航海禁區與 Z 字形搶風路徑圖解">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <text x="150" y="22" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="700">▼ 真風從正北吹來</text>
          <!-- No-go wedge -->
          <path d="M150 165 L95 45 A130 130 0 0 1 205 45 Z" fill="rgba(255,94,108,0.18)" stroke="#ff5e6c" stroke-dasharray="4 3"/>
          <text x="150" y="76" text-anchor="middle" fill="#ff7a85" font-size="10.5" font-weight="700">航海禁區 ±40°</text>
          <text x="150" y="92" text-anchor="middle" fill="#ff7a85" font-size="9.5">直衝會失速空拍</text>
          <!-- Zigzag Beat Path -->
          <polyline points="150,165 230,115 108,65 150,35" fill="none" stroke="#2ee6a6" stroke-width="2.8"/>
          <circle cx="150" cy="35" r="6" fill="#ffb443"/>
          <text x="162" y="39" fill="#ffb443" font-size="11" font-weight="700">上風目標標</text>
          <circle cx="230" cy="115" r="4" fill="#38d6f5"/>
          <text x="238" y="119" fill="#38d6f5" font-size="10.5" font-weight="700">Tack 迎風換舷點</text>
          <!-- VMG panel -->
          <rect x="330" y="34" width="190" height="126" rx="8" fill="#081a2c" stroke="rgba(46,230,166,0.35)"/>
          <text x="425" y="56" text-anchor="middle" fill="#2ee6a6" font-size="11.5" font-weight="700">VMG 有效上風速度</text>
          <text x="344" y="80" fill="#e9f4fa" font-size="10.5">走 45° 搶風：船速 6.5 kn</text>
          <text x="344" y="96" fill="#2ee6a6" font-size="10.5">→ 往正北推進 4.6 kn (更快)</text>
          <text x="344" y="122" fill="#8fb0c2" font-size="10.5">硬頂 33° 迎風：船速 2.5 kn</text>
          <text x="344" y="138" fill="#ff7a85" font-size="10.5">→ 接近失速只進 2.1 kn (太慢)</text>
        </svg>`;

    case 'note-05':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="前帆風向線三種狀態判讀圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <text x="270" y="22" text-anchor="middle" fill="#e9f4fa" font-size="12" font-weight="700">看懂前帆風向線（Telltales）三種信號</text>
          <!-- Case 1: Too loose -->
          <g transform="translate(18, 36)">
            <rect width="156" height="136" rx="8" fill="#091c2e" stroke="rgba(255,94,108,0.45)"/>
            <text x="78" y="20" text-anchor="middle" fill="#ff7a85" font-size="11" font-weight="700">1. 放太鬆 Luffing</text>
            <path d="M52 38 Q48 76 62 104" fill="none" stroke="#e9f4fa" stroke-width="3"/>
            <path d="M48 64 Q36 52 28 60" fill="none" stroke="#ff5e6c" stroke-width="2.5"/>
            <line x1="56" y1="68" x2="88" y2="70" stroke="#2ee6a6" stroke-width="2.5"/>
            <text x="78" y="112" text-anchor="middle" fill="#ffe2ad" font-size="10">迎風線（紅）亂飄</text>
            <text x="78" y="127" text-anchor="middle" fill="#38d6f5" font-size="10.5" font-weight="700">解法：收緊前帆 / 略落風</text>
          </g>
          <!-- Case 2: Sweet Spot -->
          <g transform="translate(192, 36)">
            <rect width="156" height="136" rx="8" fill="#08242c" stroke="rgba(46,230,166,0.55)"/>
            <text x="78" y="20" text-anchor="middle" fill="#2ee6a6" font-size="11" font-weight="700">2. 最佳貼附 Flow</text>
            <path d="M52 38 Q46 76 62 104" fill="none" stroke="#e9f4fa" stroke-width="3"/>
            <line x1="48" y1="64" x2="88" y2="68" stroke="#ff5e6c" stroke-width="2.5"/>
            <line x1="54" y1="70" x2="92" y2="74" stroke="#2ee6a6" stroke-width="2.5"/>
            <text x="78" y="112" text-anchor="middle" fill="#c2ffea" font-size="10">雙線皆平行向後飄直</text>
            <text x="78" y="127" text-anchor="middle" fill="#2ee6a6" font-size="10.5" font-weight="700">✓ 氣流飽滿、速度最快</text>
          </g>
          <!-- Case 3: Overtrimmed -->
          <g transform="translate(366, 36)">
            <rect width="156" height="136" rx="8" fill="#091c2e" stroke="rgba(255,180,67,0.45)"/>
            <text x="78" y="20" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="700">3. 收太緊 Stalled</text>
            <path d="M52 38 Q46 76 62 104" fill="none" stroke="#e9f4fa" stroke-width="3"/>
            <line x1="48" y1="64" x2="86" y2="66" stroke="#ff5e6c" stroke-width="2.5"/>
            <path d="M54 70 Q64 84 58 96" fill="none" stroke="#2ee6a6" stroke-width="2.5"/>
            <text x="78" y="112" text-anchor="middle" fill="#ffe2ad" font-size="10">背風線（綠）向下垂垮</text>
            <text x="78" y="127" text-anchor="middle" fill="#ffb443" font-size="10.5" font-weight="700">解法：放開前帆 / 略迎風</text>
          </g>
        </svg>`;

    case 'note-06':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="Tack 迎風換舷與 Jibe 順風換舷危險區對比圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <!-- Left: Tack -->
          <g transform="translate(20, 16)">
            <rect width="236" height="158" rx="10" fill="#081b2d" stroke="rgba(56,214,245,0.3)"/>
            <text x="118" y="22" text-anchor="middle" fill="#38d6f5" font-size="11.5" font-weight="700">TACK · 船首過風（柔和）</text>
            <text x="118" y="40" text-anchor="middle" fill="#38d6f5" font-size="10">▼ 來風</text>
            <path d="M62 130 C76 80 160 80 174 130" fill="none" stroke="#2ee6a6" stroke-width="2.6" stroke-dasharray="4 3"/>
            <path d="M174 130l-7-6m7 6l1-9" stroke="#2ee6a6" stroke-width="2" fill="none"/>
            <text x="118" y="144" text-anchor="middle" fill="#8fb0c2" font-size="10">需保持車速切過航海禁區</text>
          </g>
          <!-- Right: Jibe + Boom Sweep Danger -->
          <g transform="translate(284, 16)">
            <rect width="236" height="158" rx="10" fill="#081b2d" stroke="rgba(255,94,108,0.4)"/>
            <text x="118" y="22" text-anchor="middle" fill="#ffb443" font-size="11.5" font-weight="700">JIBE · 船尾過風（注意帆桁）</text>
            <text x="118" y="40" text-anchor="middle" fill="#38d6f5" font-size="10">▼ 順風從後方吹來</text>
            <path d="M118 82 L68 122 A64 64 0 0 0 168 122 Z" fill="rgba(255,94,108,0.22)" stroke="#ff5e6c" stroke-dasharray="3 2"/>
            <line x1="118" y1="82" x2="118" y2="128" stroke="#ffb443" stroke-width="3.5"/>
            <text x="118" y="146" text-anchor="middle" fill="#ff7a85" font-size="10" font-weight="700">1. 先收主帆至中央 2. 過風 3. 受控放帆</text>
          </g>
        </svg>`;

    case 'note-07':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="強風過度側傾與縮帆後恢復平衡對比圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <!-- Left: Over-heeled -->
          <g transform="translate(20, 18)">
            <rect width="236" height="154" rx="10" fill="#081b2d" stroke="rgba(255,94,108,0.45)"/>
            <text x="118" y="22" text-anchor="middle" fill="#ff7a85" font-size="11.5" font-weight="700">未縮帆 · 側傾 &gt; 25°（太斜！）</text>
            <line x1="20" y1="114" x2="216" y2="114" stroke="#38d6f5" stroke-opacity="0.4" stroke-width="2"/>
            <g transform="translate(115, 114) rotate(28)">
              <path d="M-24 0 L24 0 L18 14 L-18 14 Z" fill="#1b3a54" stroke="#e9f4fa"/>
              <line x1="0" y1="0" x2="0" y2="-74" stroke="#ffb443" stroke-width="2.5"/>
              <path d="M0 -72 L24 -10 L0 -10 Z" fill="rgba(255,94,108,0.45)" stroke="#ff7a85"/>
            </g>
            <text x="118" y="142" text-anchor="middle" fill="#8fb0c2" font-size="10">大角壓舵阻力暴增 → 船速變慢</text>
          </g>
          <!-- Right: Reefed & Balanced -->
          <g transform="translate(284, 18)">
            <rect width="236" height="154" rx="10" fill="#08202c" stroke="rgba(46,230,166,0.5)"/>
            <text x="118" y="22" text-anchor="middle" fill="#2ee6a6" font-size="11.5" font-weight="700">縮帆＋扭轉 · 側傾 15°（最快）</text>
            <line x1="20" y1="114" x2="216" y2="114" stroke="#38d6f5" stroke-opacity="0.4" stroke-width="2"/>
            <g transform="translate(115, 114) rotate(14)">
              <path d="M-24 0 L24 0 L18 14 L-18 14 Z" fill="#1b3a54" stroke="#e9f4fa"/>
              <line x1="0" y1="0" x2="0" y2="-74" stroke="#ffb443" stroke-width="2.5"/>
              <path d="M0 -54 L20 -10 L0 -10 Z" fill="rgba(46,230,166,0.5)" stroke="#2ee6a6"/>
            </g>
            <text x="118" y="142" text-anchor="middle" fill="#c2ffea" font-size="10">龍骨穩性佳、舵阻小 → 穩又快</text>
          </g>
        </svg>`;

    case 'note-08':
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="不對稱球帆順風換舷內繞與外繞路徑圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <text x="270" y="22" text-anchor="middle" fill="#e9f4fa" font-size="12" font-weight="700">俯視對比：球帆 Jibe 時金色帆腳角（Clew）的兩條路徑</text>
          <!-- Boat Top-Down -->
          <path d="M270 68 C292 86 296 128 286 164 L254 164 C244 128 248 86 270 68 Z" fill="#123048" stroke="#7ec8e3" stroke-width="2"/>
          <line x1="270" y1="68" x2="270" y2="52" stroke="#ffb443" stroke-width="2.5"/>
          <circle cx="270" cy="52" r="3.5" fill="#ffb443"/>
          <!-- Spinnaker luff curve -->
          <path d="M270 52 Q270 36 270 32" stroke="#38d6f5" stroke-dasharray="3 2"/>
          <!-- Inside Path -->
          <path d="M185 112 Q270 74 355 112" fill="none" stroke="#2ee6a6" stroke-width="2.8" stroke-dasharray="5 3"/>
          <text x="118" y="96" fill="#2ee6a6" font-size="11" font-weight="700">內繞 Inside</text>
          <text x="86" y="112" fill="#8fb0c2" font-size="10">穿過前支索與球帆之間</text>
          <text x="98" y="127" fill="#8fb0c2" font-size="10">路徑短，中強風好掌控</text>
          <!-- Outside Path -->
          <path d="M185 112 Q270 16 355 112" fill="none" stroke="#ffb443" stroke-width="2.8"/>
          <circle cx="185" cy="112" r="5" fill="#ffb443"/>
          <circle cx="355" cy="112" r="5" fill="#2ee6a6"/>
          <text x="366" y="72" fill="#ffb443" font-size="11" font-weight="700">外繞 Outside</text>
          <text x="366" y="88" fill="#8fb0c2" font-size="10">繞過整個球帆最前方</text>
          <text x="366" y="103" fill="#8fb0c2" font-size="10">微風不易纏住前支索</text>
        </svg>`;

    case 'note-09':
    default:
      return `
        <svg viewBox="0 0 540 190" role="img" aria-label="海上避讓原則與遠航海圖儀判讀圖">
          <rect width="540" height="190" rx="10" fill="#04101b"/>
          <!-- Left: COLREGs quick rule -->
          <g transform="translate(18, 18)">
            <rect width="244" height="154" rx="10" fill="#081b2d" stroke="rgba(46,230,166,0.4)"/>
            <text x="122" y="22" text-anchor="middle" fill="#2ee6a6" font-size="11.5" font-weight="700">帆船避讓鐵則：綠讓給紅？不！紅讓綠</text>
            <text x="122" y="40" text-anchor="middle" fill="#38d6f5" font-size="10">▼ 來風從上方吹來</text>
            <path d="M62 104 L88 76 L88 112 Z" fill="#ff5e6c" opacity="0.8"/>
            <text x="74" y="128" text-anchor="middle" fill="#ff7a85" font-size="10" font-weight="700">左舷受風 (讓路船)</text>
            <path d="M182 104 L156 76 L156 112 Z" fill="#2ee6a6" opacity="0.85"/>
            <text x="168" y="128" text-anchor="middle" fill="#2ee6a6" font-size="10" font-weight="700">右舷受風 (直行權)</text>
            <text x="122" y="146" text-anchor="middle" fill="#8fb0c2" font-size="9.5">同舷則「上風讓下風」；帆船皆應避讓商漁大船</text>
          </g>
          <!-- Right: GPS Chartplotter Guide -->
          <g transform="translate(278, 18)">
            <rect width="244" height="154" rx="10" fill="#071a2b" stroke="rgba(56,214,245,0.4)"/>
            <text x="122" y="22" text-anchor="middle" fill="#38d6f5" font-size="11.5" font-weight="700">GPS 海圖儀關鍵圖示</text>
            <circle cx="64" cy="76" r="24" fill="rgba(59,134,134,0.35)" stroke="#ffb443" stroke-width="1"/>
            <circle cx="64" cy="76" r="12" fill="#4a5b51" stroke="#c2ab7a"/>
            <text x="64" y="114" text-anchor="middle" fill="#ffe2ad" font-size="9.5">島嶼 &amp; 外圍淺灘環</text>
            <circle cx="148" cy="56" r="7" fill="none" stroke="#ffb443" stroke-width="1.5"/>
            <circle cx="148" cy="56" r="3.5" fill="#ffb443"/>
            <line x1="120" y1="124" x2="148" y2="56" stroke="#38d6f5" stroke-dasharray="3 2" stroke-width="1.5"/>
            <text x="176" y="60" fill="#ffb443" font-size="10" font-weight="700">目標浮標</text>
            <text x="148" y="96" fill="#38d6f5" font-size="10">BRG = 目標方位</text>
            <text x="148" y="114" fill="#38d6f5" font-size="10">DIST = 剩餘海浬</text>
            <text x="122" y="142" text-anchor="middle" fill="#8fb0c2" font-size="9.5">鍵盤 ← / → 微調航向，虛線對準浮標即佳</text>
          </g>
        </svg>`;
  }
}

// =============================================================================
// Live Interactive Goal Check for HUD Mission Card
// =============================================================================
export function evaluateLessonGoal(noteId, state, derived, ctx = {}) {
  const absTwa = Math.abs(derived?.twa ?? 90);
  const absHeel = Math.abs(derived?.heel ?? 0);

  switch (noteId) {
    case 'note-01':
      if (ctx.hullView) {
        return { done: true, statusText: '✓ 已進入「龍骨視角」，可看到水下壓艙鉛球與舵面。' };
      }
      if (ctx.showLabels && absTwa > 20) {
        return { done: true, statusText: '✓ 已開啟構造標籤！紅/綠部位與迎背風關係清晰可見。' };
      }
      return { done: false, statusText: '嘗試點擊頂部「龍骨」視角，或旋轉 3D 船體對比迎背風側。' };

    case 'note-02':
      if (ctx.showForces && absTwa >= 120) {
        return { done: true, statusText: '✓ 已同時觀察側順風大開帆角與 3D 帆力向量！' };
      }
      if (!ctx.showForces) {
        return { done: false, statusText: '請先在頂部開啟「帆力」，觀察升力與推力箭頭變化。' };
      }
      return { done: false, statusText: '接著點擊下方「135° 側順風」或「180° 正順風」，對比主帆大開角。' };

    case 'note-03':
      if (ctx.showApparent && (state?.windSpeed ?? 0) >= 16) {
        return { done: true, statusText: '✓ 成功！高風速下船速上升，琥珀色視風明顯向船首前轉。' };
      }
      if (!ctx.showApparent) {
        return { done: false, statusText: '請到頂部中央工具列點亮琥珀色「視風」向量圖層。' };
      }
      return { done: false, statusText: `目前真風速 ${state?.windSpeed ?? 0} kn，請到右側調升至 16 kn 以上。` };

    case 'note-04':
      if (ctx.lastManeuverKind === 'tack') {
        return { done: true, statusText: '✓ 漂亮完成 Tack 迎風換舷！已體驗帶速切過航海禁區。' };
      }
      if (absTwa < 40) {
        return { done: false, statusText: '已進入紅色航海禁區失速！點擊下方「↶ Tack 迎風換舷」脫困。' };
      }
      return { done: false, statusText: '試著轉入 0° 航海禁區看船速歸零，再點擊下方「↶ Tack 迎風換舷」。' };

    case 'note-05':
      if (!state?.auto && derived?.jibStatus?.id === 'flow' && (derived?.targetSpeed ?? 0) > 4.5) {
        return { done: true, statusText: '✓ 調帆成功！前帆雙側風向線已向後飄直，船速順暢上升。' };
      }
      if (state?.auto) {
        return { done: false, statusText: '請切回「手動調帆」，用右側前帆滑桿修正風向線。' };
      }
      return { done: false, statusText: `目前前帆開角 ${Math.round(state?.jib ?? 0)}°，慢慢收至約 18°–28° 讓雙線飄直。` };

    case 'note-06':
      if (ctx.lastManeuverKind === 'gybe') {
        return { done: true, statusText: '✓ 完成 Jibe 順風換舷示範！注意主帆先收近再過風的時序。' };
      }
      return { done: false, statusText: '在俯視視角下點擊下方「↷ Jibe 順風換舷」，觀察帆桁受控擺動。' };

    case 'note-07':
      if ((state?.reef ?? 0) >= 1 || ((state?.twist ?? 0) >= 15 && absHeel <= 20)) {
        return { done: true, statusText: `✓ 成功減壓控傾！目前側傾 ${Math.round(absHeel)}°，船身恢復平穩高效。` };
      }
      return { done: false, statusText: `目前側傾 ${Math.round(absHeel)}°（偏斜），請到右側「04 進階帆形」開啟縮帆或加大扭轉。` };

    case 'note-08':
      if (ctx.lastManeuverKind === 'gybe' && (state?.spinnaker || (state?.spinHoist ?? 0) > 0.5)) {
        return { done: true, statusText: '✓ 完成球帆順風換舷！可再切換「內繞／外繞」對比金色軌跡。' };
      }
      return { done: false, statusText: '打開右側「03 球帆與內外繞」點「升帆並示範 Jibe」或按下方 Jibe。' };

    case 'note-09':
    default:
      if (ctx.voyageActive) {
        return { done: true, statusText: '✓ 已進入實戰遠航！沿綠虛線與 BRG 導航避開淺灘。' };
      }
      return { done: false, statusText: '可開右側筆記中的「避讓沙盒」或右上角「遠航挑戰」進行實戰。' };
  }
}
