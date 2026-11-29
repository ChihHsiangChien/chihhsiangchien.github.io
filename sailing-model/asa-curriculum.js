/**
 * ASA 101 (Basic Keelboat Sailing) & ASA 103 (Basic Coastal Cruising)
 * Structured Traditional Chinese Curriculum + Certification Quiz Banks + Tactical SVG Diagrams.
 */

export const ASA_COURSES = {
  asa101: {
    code: 'ASA 101',
    title: '基礎龍骨帆船駕駛認證',
    subtitle: 'Basic Keelboat Sailing · 白天平靜水域、無引擎輔助之單桅帆船操控與避碰規則',
    passScore: 80,
    units: [
      {
        id: '101-01',
        code: 'UNIT 01',
        shortLabel: '01 構造',
        title: '船體構造、索具與帆面術語',
        enTitle: 'Hull, Rigging & Sail Anatomy',
        summary:
          '熟悉龍骨帆船各部位英文與中文名稱，是海上聽懂船長口令、安全操作索具的第一步。靜態索具支撐桅桿，動態索具則用來升帆與調整帆角。',
        beginnerTip:
          '記憶口訣：Port（左舷）與 Left 都是 4 個字母，對應左舷紅燈（Red Port Wine）；Halyard 負責「升／降」，Sheet 負責「收／放角度」。',
        keyPoints: [
          '船體方向：Bow（船首）、Stern（船尾）、Port（左舷，紅燈）、Starboard（右舷，綠燈）；Abeam 為正橫方向。',
          '靜態索具（Standing Rigging）：前支索（Forestay）、後支索（Backstay）與左右側支索（Shrouds）。',
          '動態索具（Running Rigging）：升降帆索（Halyards）與調整帆角的繚繩（Sheets）。',
          '三角形帆三邊與三角：前緣 Luff、後緣 Leech、底邊 Foot；頂角 Head、前下角 Tack、後下角 Clew。',
        ],
        terms: [
          ['Bow / Stern', '船首 / 船尾'],
          ['Port / Starboard', '左舷 / 右舷'],
          ['Windward / Leeward', '迎風側 / 背風側'],
          ['Keel / Rudder', '龍骨 / 方向舵'],
          ['Halyard / Sheet', '升帆索 / 繚繩'],
          ['Head · Tack · Clew', '帆頭 · 前下角 · 後下角'],
        ],
        miniCheck: {
          q: '調整前帆開合角度（收緊或放出前帆）的繩索稱為？',
          opts: ['Forestay（前支索）', 'Jib Halyard（前帆升帆索）', 'Jib Sheet（前帆繚繩）'],
          ans: 2,
          why: 'Sheet（繚繩）用來控制帆的收放角度；Halyard 只負責把帆升到桅頂或降下。',
        },
        preset: {
          windFrom: 0,
          heading: 270,
          windSpeed: 12,
          auto: true,
          showLabels: true,
          view: 'hull',
        },
      },
      {
        id: '101-02',
        code: 'UNIT 02',
        shortLabel: '02 航向',
        title: '七大航向分類與禁航區',
        enTitle: 'Points of Sail & The No-Go Zone',
        summary:
          '帆船無法直接迎著正風前進。船首距離真風左右各約 40°–45° 的扇形區域稱為禁航區（No-Go Zone），想往正上風航行必須以 Z 字形搶風（Beating）。',
        beginnerTip:
          '初學常見誤區：看到船慢下來就死拉帆繩！如果船首已經太靠近風（進入禁航區），越收帆越不動，必須先「落風（Bear Away）」離開禁航區建立速度。',
        keyPoints: [
          '禁航區（No-Go Zone / In Irons）：船首過於對正來風，帆面無法產生昇力並拍動（Luffing）。',
          '基本航向由迎風到順風依序為：Close-Hauled（迎風）、Close Reach（近迎風）、Beam Reach（橫風）、Broad Reach（側順風）、Run（正順風）。',
          '受風舷（Tack）：主帆桁位於左舷時為右舷受風（Starboard Tack）；位於右舷時為左舷受風（Port Tack）。',
          '轉向動詞：Heading Up（轉向迎風）需收緊繚繩；Bearing Away（轉向落風）需放鬆繚繩。',
        ],
        terms: [
          ['No-Go Zone', '禁航區 (±45°)'],
          ['Close-Hauled', '迎風搶風'],
          ['Beam Reach', '橫風航行'],
          ['Broad Reach', '側順風'],
          ['Heading Up / Bearing Away', '迎風轉 / 落風轉'],
        ],
        miniCheck: {
          q: '當主帆桁停在你的「左舷」位置時，這艘船屬於哪一舷受風？',
          opts: ['左舷受風（Port Tack）', '右舷受風（Starboard Tack）', '禁航區（In Irons）'],
          ans: 1,
          why: '風從右舷吹來才會把帆桁吹向左舷，因此主帆桁在左舷＝右舷受風（Starboard Tack）。',
        },
        preset: {
          windFrom: 0,
          heading: 315,
          windSpeed: 14,
          auto: true,
          showApparent: true,
          showForces: true,
          showLabels: false,
          view: 'orbit',
        },
      },
      {
        id: '101-03',
        code: 'UNIT 03',
        shortLabel: '03 調帆',
        title: '調帆原則與風向線判讀',
        enTitle: 'Sail Trim & Telltale Reading',
        summary:
          '「猶豫不決時，先放帆（When in doubt, let it out）。」ASA 101 強調透過前帆前緣的雙側風向線（Telltales）與帆緣抖動，讓氣流順暢貼附帆面產生最大推力。',
        beginnerTip:
          '兩條線口訣：「紅跳收、綠垂放」—— 迎風側紅線亂跳表示太鬆，要收帆；背風側綠線下垂代表太緊失速，要放帆！',
        keyPoints: [
          '標準調帆口訣：保持航向時，先放帆直到前緣剛出現抖動（Luff），再微收回直到氣流穩定貼附。',
          '前帆風向線判讀：迎風側（紅）向上亂飄代表放帆過多或轉向過於迎風；背風側（綠）下垂亂飄代表收帆過緊（失速）。',
          '主帆形狀控制：Outhaul 拉緊可展平帆底；Boom Vang（斜拉器）控制放帆時的帆桁上揚與帆頂扭轉。',
          '主帆與前帆之間形成「狹縫效應（Slot Effect）」，能加速氣流流過主帆背風面。',
        ],
        terms: [
          ['Telltales', '風向線'],
          ['Luffing', '帆緣抖動 (過鬆)'],
          ['Stalling', '氣流剝離失速 (過緊)'],
          ['Outhaul / Boom Vang', '帆底拉索 / 斜拉器'],
          ['Apparent Wind', '視風'],
        ],
        miniCheck: {
          q: '若維持航向不變，但看見前帆背風側（外側）風向線下垂亂飄，代表什麼意思？',
          opts: ['收帆過緊（Stalling），應稍微放帆', '放帆過鬆（Luffing），應再拉緊', '船速過快需要減速'],
          ans: 0,
          why: '背風側風向線亂飄代表氣流無法繞過帆面而發生剝離（失速），只要放鬆少許繚繩即可恢復貼附。',
        },
        preset: {
          windFrom: 0,
          heading: 295,
          windSpeed: 12,
          auto: false,
          main: 34,
          jib: 56,
          showApparent: true,
          showForces: true,
          showLabels: false,
          view: 'orbit',
        },
      },
      {
        id: '101-04',
        code: 'UNIT 04',
        shortLabel: '04 換舷',
        title: '迎風換舷、順風換舷與口令',
        enTitle: 'Tacking, Jibing & Crew Commands',
        summary:
          '換舷是改變受風側的關鍵動作。Tack 由船首過風較柔和，Jibe 由船尾過風且必須先收近主帆再控制過帆，防止帆桁高速甩動打傷船員。',
        beginnerTip:
          '安全第一：Jibe 時絕對不能讓大家站在帆桁掃掠區！先收主帆到中心線附近，聽到 "Jibe-ho!" 後立刻低頭看清帆桁位置。',
        keyPoints: [
          '迎風換舷（Tack）口令：舵手喊 "Ready about!" → 船員回覆 "Ready!" → 舵手喊 "Helm’s a-lee!"（或 "Tacking!"）並推舵轉向過風。',
          '順風換舷（Jibe）口令：先收近主帆後喊 "Prepare to jibe!" → 船員確認 "Ready!" → 舵手喊 "Jibe-ho!"，船尾過風後受控放出主帆。',
          '非受控順風換舷（Accidental Jibe）是帆船上最常見的高風險事故，正順風航行時務必看緊來風與帆桁位置。',
        ],
        terms: [
          ['Ready about!', '準備迎風換舷'],
          ['Helm’s a-lee!', '迎風轉舵過風'],
          ['Prepare to jibe!', '準備順風換舷'],
          ['Jibe-ho!', '過風換桁'],
          ['Accidental Jibe', '非受控意外過帆'],
        ],
        miniCheck: {
          q: '哪一種換舷動作是由「船尾」轉過風向線，且必須先收近主帆再換側？',
          opts: ['Tack（迎風換舷）', 'Jibe（順風換舷）', 'Heave-To（頂風漂停）'],
          ans: 1,
          why: 'Jibe（順風換舷）時船尾穿過正順風，若不先收近主帆，帆桁會高速橫掃駕駛艙。',
        },
        preset: {
          windFrom: 0,
          heading: 225,
          windSpeed: 12,
          auto: true,
          showApparent: false,
          showForces: false,
          showLabels: false,
          view: 'top',
        },
      },
      {
        id: '101-05',
        code: 'UNIT 05',
        shortLabel: '05 避碰',
        title: '海上避碰規則（COLREGs）',
        enTitle: 'Navigation Rules & Right of Way',
        summary:
          '海上交通沒有紅綠燈，必須依據國際海上避碰規則判斷直航船（Stand-on Vessel）與讓路船（Give-way Vessel），並始終保持瞭望與安全航速。',
        beginnerTip:
          '快速判斷三步驟：先看是不是「追越」→ 再看兩船是「同舷」還是「異舷」受風（異舷右優先、同舷下風優先）→ 大型商船／漁船一律早早閃遠！',
        interactiveTool: 'colregs',
        keyPoints: [
          '帆船對帆船（異舷受風）：左舷受風船（Port Tack）必須讓路給右舷受風船（Starboard Tack）。',
          '帆船對帆船（同舷受風）：上風船（Windward）必須讓路給下風船（Leeward）。',
          '追越規則（Overtaking）：任何追越他船的船隻（不論動力或帆船），均為讓路船，直到完全超越並遠離為止。',
          '動力船讓帆船例外：帆船仍須避讓失去控制（NUC）、操縱受限（RAM）、吃水受限（CBD）、從事捕魚船，以及狹窄水道中的大型商船。',
        ],
        terms: [
          ['Stand-on / Give-way', '直航船 / 讓路船'],
          ['Starboard over Port', '右舷受風優先'],
          ['Leeward over Windward', '下風船優先'],
          ['Overtaking', '追越船讓路'],
        ],
        miniCheck: {
          q: '兩艘帆船「都在左舷受風」且航向交叉接近時，哪一艘應該讓路？',
          opts: ['較靠近來風方向的上風船', '較遠離來風方向的下風船', '船體較小的船'],
          ans: 0,
          why: '同舷受風時，上風船（Windward）必須讓路給下風船（Leeward），因為下風船被遮風且較難往迎風閃避。',
        },
      },
      {
        id: '101-06',
        code: 'UNIT 06',
        shortLabel: '06 停船繩結',
        title: '安全停船、落水救援與必考繩結',
        enTitle: 'Heaving-To, MOB & Essential Knots',
        summary:
          '遇到突發狀況能平穩停船（Heave-To）及正確救援落水人員（MOB），加上熟練打好 7 大基礎航海繩結，是取得 ASA 101 認證的核心實作能力。',
        beginnerTip:
          '落水救援三大黃金動作：1. 指派專人手指全程盯緊落水者（絕不移開視線）→ 2. 丟出漂浮救生圈 → 3. 從下風側接近並卸帆停船。',
        keyPoints: [
          '頂風漂停（Heaving-To）：迎風換舷時故意不鬆開前帆繚繩（讓前帆反吹 Backwinded），同時將舵推向迎風側並鎖住，船隻會平穩緩慢漂流。',
          '人員落水救援（MOB）：第一時間大喊 "Man overboard!"、指派專人持續目視落水者（Pointer）、拋出漂浮物，並以 Quick-Stop 或 Figure-8 航線從下風側接近並停船。',
          'ASA 101 必考繩結：八字結（Figure-8 止滑）、平結（Square Knot 綁帆布）、稱人結（Bowline 繫前帆繚繩）、雙套結（Clove Hitch）、繞一圈雙半結（Round Turn & Two Half Hitches）、羊角結（Cleat Hitch 繫泊）。',
        ],
        terms: [
          ['Heaving-To', '頂風漂停'],
          ['Figure-8 / Quick-Stop', '8字形 / 快速停船落水救援'],
          ['Bowline', '稱人結 (不滑脫活圈)'],
          ['Cleat Hitch', '羊角結 (繫泊固定)'],
          ['Figure-8 Knot', '八字結 (防止繩頭脫出)'],
        ],
        miniCheck: {
          q: '繫泊碼頭羊角樁（Cleat）時，標準做法需在繞完「8 字形」後最後加上什麼動作防鬆脫？',
          opts: ['打一個死結把繩頭剪短', '加上一個反轉鎖定半結（Locking Half Hitch）', '多繞十圈但不打結'],
          ans: 1,
          why: 'Cleat Hitch 在一圈底座與一次 8 字纏繞後，最後加上一個單向反轉半結鎖定，既牢靠又可在受力後輕鬆解開。',
        },
      },
    ],
  },

  asa103: {
    code: 'ASA 103',
    title: '基礎沿岸巡航認證',
    subtitle: 'Basic Coastal Cruising · 30–45 呎帶輔助動力巡航帆船、海圖導航、夜間燈號與強風應變',
    passScore: 80,
    units: [
      {
        id: '103-01',
        code: 'UNIT 01',
        shortLabel: '01 引擎錨泊',
        title: '輔助引擎系統、螺旋槳效應與錨泊',
        enTitle: 'Auxiliary Diesel, Prop Walk & Anchoring',
        summary:
          '進入沿岸巡航尺度後，船上配有船內柴油引擎、抽水與電瓶系統。進出港靠泊與下錨計算（Scope）是 ASA 103 最重要的安全技能。',
        beginnerTip:
          '千萬別忘記：錨鏈比（Scope）是用「漲潮最高水深＋船首乾舷高度」去乘，不是只算現在水深！下方的計算機可立即驗證。',
        interactiveTool: 'scope',
        keyPoints: [
          '啟動引擎檢查：先開引擎海底冷卻水閥（Raw-water Seacock），發動後立刻確認船尾排氣口有穩定冷卻水排出。',
          '螺旋槳橫推效應（Prop Walk）：多數右旋螺旋槳在打倒車（Reverse）時，會把船尾強烈拉向左舷（Port），可善用此特性輔助狹窄碼頭迴轉。',
          '錨鏈長度比（Anchoring Scope）：一般平靜過夜建議 7:1（最少 5:1，惡劣天氣 10:1）。計算總長＝「（高潮水深＋船首乾舷高度）× 比率」。',
          '下錨三步驟：頂風停船 → 放下錨觸底 → 倒車退後同時順出錨鏈並拉緊確認抓底（Set the anchor）。',
        ],
        terms: [
          ['Raw-water Seacock', '冷卻水海底閥'],
          ['Prop Walk', '螺旋槳倒車橫推效應'],
          ['Scope (7:1)', '錨鏈水深比'],
          ['Freeboard', '船首乾舷高度'],
          ['Shore Power / Inverter', '岸電 / 逆變器'],
        ],
        miniCheck: {
          q: '發動船內柴油引擎後，駕駛必須第一時間去船尾確認什麼？',
          opts: ['排氣口是否有穩定冷卻海水排出', '船尾是否出現大量白色泡沫', '主帆是否自動上升'],
          ans: 0,
          why: '冷卻水未排出代表水閥未開或葉輪損毀，繼續運轉會在短時間內造成引擎過熱故障。',
        },
      },
      {
        id: '103-02',
        code: 'UNIT 02',
        shortLabel: '02 強風縮帆',
        title: '進階調帆、縮帆與強風穩性',
        enTitle: 'Heavy Weather Trim, Reefing & Helm Balance',
        summary:
          '當風力增強導致側傾超過 20°、船首不斷想自動轉向迎風（Weather Helm）時，與其死拉方向舵煞車，不如透過縮帆、調整扭轉與滑軌恢復平衡。',
        beginnerTip:
          '縮帆黃金原則：「當你開始思考該不該縮帆的時候，就是該縮帆的時候了！」提早縮帆反而讓船更直、舵更輕、跑得更快。',
        keyPoints: [
          '迎風舵（Weather Helm）：微幅（約 3°–5°）是正常的，能增加龍骨昇力；但過度迎風舵會大幅增加舵阻，應減小後帆面積或下放主帆滑軌（Traveller）。',
          '平展強風帆形（Depowering）：拉緊後支索彎曲桅桿、拉緊主帆底索與下錨索（Cunningham）、稍微放鬆斜拉器增加帆頂扭轉（Twist）。',
          '縮主帆（Reefing）步驟：轉入近迎風略卸載 → 放鬆主帆繚繩與斜拉器 → 降下主帆升帆索 → 扣上縮帆前孔（Tack）並拉緊縮帆後角（Clew Reef Line）→ 重新拉緊升帆索。',
        ],
        terms: [
          ['Weather Helm', '迎風舵偏好'],
          ['Reefing', '縮帆'],
          ['Traveller', '主帆滑軌'],
          ['Twist / Camber', '帆頂扭轉 / 帆腹深度'],
        ],
        miniCheck: {
          q: '側傾過大（>20°）產生嚴重迎風舵時，下列哪個調整能幫助「減帆力」並讓船回正？',
          opts: ['加深帆腹（增加 Camber）並把滑軌拉往迎風側', '進行縮帆（Reefing）並把滑軌往背風側下放', '升起不對稱球帆'],
          ans: 1,
          why: '縮減主帆面積並下放滑軌／加大扭轉，可有效降低後帆推力中心高度與側傾力矩，讓船速與舵效回升。',
        },
        preset: {
          windFrom: 0,
          heading: 295,
          windSpeed: 22,
          auto: true,
          reef: 0,
          twist: 8,
          camber: 14,
          showForces: true,
          view: 'orbit',
        },
      },
      {
        id: '103-03',
        code: 'UNIT 03',
        shortLabel: '03 海圖潮汐',
        title: '沿岸海圖、IALA-B 浮標與潮汐計算',
        enTitle: 'Coastal Charts, Aids to Navigation & Tides',
        summary:
          '閱讀紙本或電子海圖、辨識美規 IALA-B 浮標系統、進行真航向與羅經航向換算（TVMDC），以及估算任意時刻潮高，是沿岸巡航領航的基石。',
        beginnerTip:
          '三個必背數字與口訣：1) 緯度 1′ ＝ 1 海浬；2) 紅右歸航（Red Right Returning）；3) TVMDC 順推「西加東減」。試用下方互動換算器多練習幾次！',
        interactiveTool: 'tvmdc',
        keyPoints: [
          '距離與速度：海圖上「緯度刻度 1 分（1′）＝ 1 海浬（1 nm）≈ 1.852 km」；1 節（kn）＝ 1 nm/hr。絕不可用經度刻度量測距離。',
          'IALA-B 紅右歸航（Red Right Returning）：從外海進港時，右側為偶數紅色三角錐浮標（Nun），左側為奇數綠色圓柱浮標（Can）。',
          '真／羅經航向換算（TVMDC）：True ± Variation ＝ Magnetic ± Deviation ＝ Compass（口訣：True Virgins Make Dull Company；順推「東減西加」）。',
          '潮汐十二分法（Rule of Twelfths）：兩次高低潮之間約 6 小時，每小時水位變化比例約為 1/12、2/12、3/12、3/12、2/12、1/12。',
        ],
        terms: [
          ['1′ Latitude = 1 nm', '緯度 1 分等於 1 海浬'],
          ['Red Right Returning', '紅右歸航 (IALA-B)'],
          ['TVMDC', '真/磁/羅經航向換算'],
          ['Rule of Twelfths', '潮汐 1-2-3-3-2-1 法則'],
        ],
        miniCheck: {
          q: '某海域真航向 120°，磁差（Variation）為 5° E，自差（Deviation）為 2° W，羅經航向應為？',
          opts: ['117°', '123°', '113°'],
          ans: 0,
          why: '順推「東減西加」：120° − 5°(E) ＝ 115°(Magnetic)；115° + 2°(W) ＝ 117°(Compass)。',
        },
      },
      {
        id: '103-04',
        code: 'UNIT 04',
        shortLabel: '04 燈號霧號',
        title: '夜間航行燈號、聲號與霧中航行',
        enTitle: 'Navigation Lights, Sound & Fog Signals',
        summary:
          '天黑或起霧時無法直接看清船形，必須靠燈號排列判讀他船動態與受航權，並依規定鳴放操縱聲號或霧號。',
        beginnerTip:
          '夜航辨識訣竅：只要看到「上方多一顆白燈＋下方紅或綠」，對方一定是動力船（或開著引擎的帆船）！純帆船只會有左紅／右綠／尾白。',
        interactiveTool: 'lights',
        keyPoints: [
          '基本舷燈與尾燈：左舷紅燈 112.5°、右舷綠燈 112.5°、船尾白燈 135°。純靠風力航行的帆船「不點亮」前向白桅燈（Masthead Light）。',
          '動力航行中（含帆船同時開引擎 Motor-sailing）：必須加亮前向白桅燈（225°），並視為動力船遵守避碰規則。',
          '操縱與警告聲號：1 短聲＝右轉；2 短聲＝左轉；3 短聲＝倒車推進；5 短聲以上＝疑問或危險警告！',
          '能見度不良（霧號）：航行中帆船（及拖帶/失控/漁船）每不超過 2 分鐘鳴放「1 長聲＋2 短聲」（－ • •）；動力船行進中為「1 長聲」。',
        ],
        terms: [
          ['Sidelights (112.5°)', '左紅右綠舷燈'],
          ['Masthead Light (225°)', '動力船前向白桅燈'],
          ['5+ Short Blasts', '危險/疑問警告聲號'],
          ['1 Prolonged + 2 Short', '帆船霧號'],
        ],
        miniCheck: {
          q: '晚上只看到前方有一顆孤立的「白燈」且沒有紅燈或綠燈，最可能的狀況是？',
          opts: ['對方船尾朝向你（你正在從後方追越它），或是一艘錨泊船', '一艘大型貨輪迎面衝過來', '該船正在左轉'],
          ans: 0,
          why: '尾燈（135° 白燈）與錨泊環照白燈都是單一白燈，代表你正從對方後方接近（追越船需讓路）或對方停泊中。',
        },
      },
      {
        id: '103-05',
        code: 'UNIT 05',
        shortLabel: '05 氣象VHF',
        title: '海洋氣象、VHF 無線電與海上安全',
        enTitle: 'Marine Weather, VHF Radio & Safety Gear',
        summary:
          '沿岸航行需隨時監看氣壓趨勢與海陸風變化，並熟悉 VHF 16 頻道緊急呼叫分級與個人安全裝備。',
        beginnerTip:
          'VHF 16 頻道不可用來閒聊！只有發生人命船隻急難（MAYDAY）、非立即危及生命的緊急故障（PAN-PAN）或航行安全廣播（SECURITE）與呼叫建聯才使用 Ch 16。',
        keyPoints: [
          '氣壓計讀數急劇下降（例如 3 小時內下降 4 hPa 以上），通常預告低氣壓鋒面接近與強風壞天氣。',
          '海陸風循環：白天陸地升溫快產生向岸吹的海風（Sea Breeze）；夜間陸地降溫快轉為離岸吹的陸風（Land Breeze）。',
          'VHF 第 16 頻道緊急分級：MAYDAY（人命或船隻立即危險）＞ PAN-PAN（緊急但不立即危及生命，如斷桅/醫療）＞ SECURITE（航行安全氣象通告）。',
          '安全裝備檢查：符合人數的救生衣（PFD）、救生圈、滅火器（B 類油電滅火）、高分貝哨子、反光鏡、日間/夜間信號彈（Flares）與抽水幫浦。',
        ],
        terms: [
          ['VHF Channel 16', '國際遇險與呼叫頻道'],
          ['MAYDAY', '最高級遇險呼叫'],
          ['PAN-PAN', '緊急安全呼叫'],
          ['SECURITE', '航行安全通告'],
          ['Sea / Land Breeze', '海風 / 陸風'],
        ],
        miniCheck: {
          q: '天氣晴朗的午後，海面上吹起從海洋吹向陸地的涼風，這種風稱為什麼？',
          opts: ['陸風（Land Breeze）', '海風（Sea Breeze）', '焚風'],
          ans: 1,
          why: '白天陸地吸熱快、熱空氣上升，使較涼爽的海洋空氣補向陸地，形成「向岸吹的海風（Sea Breeze）」。',
        },
      },
      {
        id: '103-06',
        code: 'UNIT 06',
        shortLabel: '06 防過帆球帆',
        title: '順風巡航防過帆與不對稱球帆',
        enTitle: 'Downwind Cruising, Preventer & Spinnaker',
        summary:
          '長距離順風巡航時，架設防止索（Boom Preventer）可杜絕意外過帆；使用不對稱球帆並掌握內繞／外繞換舷路徑，能大幅提升側順風航速。',
        beginnerTip:
          '記住順風雙守則：1) 沒解開防止索絕不轉舵 Jibe；2) 球帆升帆順序 Tack → Head → Clew，收帆剛好顛倒（先收 Clew 卸風力）！',
        keyPoints: [
          '防止索（Boom Preventer）：由帆桁前端拉一條繩索固定於船首羊角，防止湧浪推擺造成帆桁突然掃過駕駛艙。執行順風換舷前務必先解開！',
          '順風 VMG 策略：走「側順風（Broad Reach）」交替 Jibe 往往比正順風（Dead Run）船速更快、前帆不會被主帆遮風，也更穩定。',
          '不對稱球帆操作：升帆順序為 Tack（固定到船首延伸桿）→ Head（升至桅頂）→ Clew（放出充帆）；內繞貼近前支索前方，外繞則繞過球帆前緣。',
        ],
        terms: [
          ['Boom Preventer', '主帆桁防止索'],
          ['VMG (Velocity Made Good)', '有效目標分速'],
          ['Tack → Head → Clew', '球帆升帆標準順序'],
          ['Inside / Outside Jibe', '球帆內繞 / 外繞換舷'],
        ],
        miniCheck: {
          q: '準備從中艙艙口升起不對稱球帆時，三個帆角的標準操作順序為何？',
          opts: ['Clew → Head → Tack', 'Tack → Head → Clew', 'Head → Clew → Tack'],
          ans: 1,
          why: '先拉 Tack 到船首延伸桿固定位置、再把 Head 升到桅頂，最後才放 Clew 充帆，避免帆布在半空提早吃風失控。',
        },
        preset: {
          windFrom: 0,
          heading: 225,
          windSpeed: 11,
          auto: true,
          spinnaker: true,
          spinRoute: 'inside',
          view: 'top',
        },
      },
    ],
  },
};

export const ASA_QUIZ_BANKS = {
  asa101: [
    {
      id: 'q101-01',
      level: 'ASA 101',
      topic: '船體與索具術語',
      prompt: '在帆船上，用來固定並支撐桅桿左右兩側穩定度的鋼纜稱為下列何者？',
      options: [
        '升帆索（Halyard）',
        '側支索（Shrouds）',
        '主帆繚繩（Mainsheet）',
        '帆底拉索（Outhaul）',
      ],
      answer: 1,
      explanation: 'Shrouds（側支索）與 Forestay / Backstay 同屬靜態索具（Standing Rigging），負責支撐桅桿不傾倒；Halyard 與 Sheet 則屬於可調動的動態索具。',
    },
    {
      id: 'q101-02',
      level: 'ASA 101',
      topic: '帆面幾何構造',
      prompt: '三角形主帆中，連接於桅桿後緣、最前方的邊緣與最底部的邊緣分別稱為什麼？',
      options: [
        'Leech（後緣）與 Foot（底邊）',
        'Luff（前緣）與 Foot（底邊）',
        'Clew（後下角）與 Tack（前下角）',
        'Head（帆頭）與 Leech（後緣）',
      ],
      answer: 1,
      explanation: '帆的三個邊分別是前緣 Luff、後緣 Leech 與底邊 Foot；三個角則是帆頭 Head、前下角 Tack 與後下角 Clew。',
    },
    {
      id: 'q101-03',
      level: 'ASA 101',
      topic: '航向與禁航區',
      prompt: '一般重型龍骨帆船的禁航區（No-Go Zone）大約涵蓋船首對正真風來向左右各幾度的範圍？',
      options: [
        '左右各約 10°–15°',
        '左右各約 40°–45°',
        '左右各約 75°–90°',
        '只有在正 0° 一條線上不能航行',
      ],
      answer: 1,
      explanation: '帆船無法直接迎著正風前進，左右各約 40°–45° 內帆面無法建立穩定翼型昇力（會失速拍動），稱為禁航區。',
      preset: { windFrom: 0, heading: 350, windSpeed: 12, auto: true, view: 'orbit' },
    },
    {
      id: 'q101-04',
      level: 'ASA 101',
      topic: '調帆與風向線',
      diagram: 'telltales-luff',
      prompt: '保持航向不變時，觀察到前帆前緣「迎風側（紅色）」風向線向上劇烈飄動，背風側仍貼附，代表什麼狀態？該如何調整？',
      options: [
        '前帆放得太鬆（Luffing），應稍微收緊前帆繚繩',
        '前帆收得太緊（Stalling），應大幅放出前帆繚繩',
        '船隻已進入正順風，必須立刻執行 Jibe',
        '主帆過於平展，應先放開斜拉器',
      ],
      answer: 0,
      explanation: '迎風側風向線先亂飄（或帆緣開始內凹抖動）表示攻角過小、帆面放得太鬆或轉向過於迎風。若保持原航向，微收前帆繚繩即可恢復雙側平順向後飄動。',
      preset: { windFrom: 0, heading: 295, windSpeed: 12, auto: false, main: 34, jib: 56, view: 'orbit' },
    },
    {
      id: 'q101-05',
      level: 'ASA 101',
      topic: '避碰規則 · 異舷受風',
      diagram: 'colregs-opposite',
      prompt: '如圖所示，真風從上方吹來，藍船 A 為「左舷受風（主帆在右舷）」，綠船 B 為「右舷受風（主帆在左舷）」，兩船航線有碰撞風險時誰必須讓路？',
      options: [
        '綠船 B（右舷受風）必須讓路',
        '藍船 A（左舷受風）必須讓路',
        '較大艘的帆船必須讓路',
        '上風位置的船永遠優先',
      ],
      answer: 1,
      explanation: 'COLREGs 第 12 條：兩艘帆船在不同舷受風時，左舷受風船（Port Tack）為讓路船，必須及早、明確地避讓右舷受風船（Starboard Tack）。',
    },
    {
      id: 'q101-06',
      level: 'ASA 101',
      topic: '避碰規則 · 同舷受風',
      diagram: 'colregs-same',
      prompt: '如圖所示，兩艘帆船皆為「右舷受風（同舷受風）」並有碰撞危險，誰是讓路船（Give-way Vessel）？',
      options: [
        '下風船 B 必須讓路給上風船 A',
        '上風船 A 必須讓路給下風船 B',
        '航速較慢的船必須讓路',
        '兩船同時向左轉向避讓',
      ],
      answer: 1,
      explanation: '兩艘帆船在同舷受風接近時，上風船（Windward Vessel，位於較靠近來風方向）必須讓路給下風船（Leeward Vessel）。',
    },
    {
      id: 'q101-07',
      level: 'ASA 101',
      topic: '追越規則',
      prompt: '一艘航速較快的帆船從正後方（大於正橫後 22.5° 扇區）追越一艘行駛中的動力船，誰必須承擔讓路責任？',
      options: [
        '動力船永遠要讓帆船',
        '追越中的帆船必須讓路給被追越的動力船',
        '左舷靠近的一方讓路',
        '兩船各自鳴放兩短聲後維持原航向',
      ],
      answer: 1,
      explanation: '追越規則（Rule 13）優先於船種優先權！任何追越他船的船隻（即使是帆船追越動力船）均為讓路船，直到完全超越並遠離。',
    },
    {
      id: 'q101-08',
      level: 'ASA 101',
      topic: '帆船與動力船避讓例外',
      prompt: '一般情況下動力船應避讓帆船，但在下列哪一種狀況下「帆船反而必須避讓」？',
      options: [
        '動力船航速比帆船快 5 節以上時',
        '在狹窄水道中會妨礙僅能在水道內安全航行的大型船隻，或對方屬於操縱受限/捕魚/失控船時',
        '動力船從帆船左側接近時',
        '天氣晴朗且風速小於 10 節時',
      ],
      answer: 1,
      explanation: '避碰優先階級中，失控船（NUC）、操縱受限船（RAM）、吃水受限船（CBD）、從事捕魚船與狹窄水道大型商船均優先於航行中的帆船。',
    },
    {
      id: 'q101-09',
      level: 'ASA 101',
      topic: '換舷操縱與安全口令',
      prompt: '執行順風換舷（Jibe）時，為什麼在讓船尾轉過正順風之前必須先「收緊主帆」？',
      options: [
        '為了增加船尾吃水深度',
        '避免主帆桁從極大開角高速橫掃過駕駛艙，造成打傷船員或拉斷索具',
        '為了讓前帆提前自動換舷',
        '否則舵輪會卡住無法轉動',
      ],
      answer: 1,
      explanation: '若不先收近主帆就讓船尾過風，風力會瞬間從背面灌入，使帆桁帶著巨大動能高速甩向對舷（Accidental/Uncontrolled Jibe），非常危險。',
      preset: { windFrom: 0, heading: 225, windSpeed: 12, auto: true, view: 'top' },
    },
    {
      id: 'q101-10',
      level: 'ASA 101',
      topic: '頂風漂停技術',
      prompt: '想要在海上讓帆船進入平穩低速漂流的「頂風漂停（Heaving-To）」狀態，正確的操作是？',
      options: [
        '把兩面帆全部放到最大並正對順風',
        '迎風換舷過風時故意保留前帆在舊側反吹（Backwinded），並將舵推向迎風側固定',
        '同時將主帆與前帆降下但保持高速前進',
        '把舵鎖死在正中央並持續大喊 Jibe-ho',
      ],
      answer: 1,
      explanation: 'Heaving-To 利用反吹的前帆推開船首、主帆推前與迎風舵轉向迎風的兩種力矩相互平衡，讓船安靜地斜向微幅漂流，方便休息、縮帆或等待救援。',
    },
    {
      id: 'q101-11',
      level: 'ASA 101',
      topic: '人員落水救援（MOB）',
      prompt: '發現船員不慎落水時，使用帆船接近並救起落水者的安全標準位置為何？',
      options: [
        '從上風側高速衝向落水者並立即急轉彎',
        '從下風側以極慢速接近，讓落水者位於船身旁並停船（Close-Reach 接近、卸帆停船）',
        '直接在正順風狀態下開倒車接人',
        '先離開該海域 1 海浬後再繞回',
      ],
      answer: 1,
      explanation: '從下風側（船首略轉向近迎風）接近落水者，可精準放帆卸力停船；若從上風側接近，船身易受風吹壓向落水者造成撞擊危險。',
    },
    {
      id: 'q101-12',
      level: 'ASA 101',
      topic: '基礎航海繩結',
      prompt: '下列哪一種繩結最適合用來將前帆繚繩（Jib Sheet）綁在前帆後下角（Clew），因為它既牢固、受力後也不會咬死打不開？',
      options: [
        '平結（Square Knot）',
        '雙套結（Clove Hitch）',
        '稱人結（Bowline）',
        '單結（Overhand Knot）',
      ],
      answer: 2,
      explanation: '稱人結（Bowline）能做出不會滑動的圈套，即使承受巨大帆力後仍可輕易將背圈推開解結，是綁繫前帆繚繩的經典首選。',
    },
  ],

  asa103: [
    {
      id: 'q103-01',
      level: 'ASA 103',
      topic: '錨泊計算（Anchoring Scope）',
      diagram: 'anchor-scope',
      prompt: '你預計在漲潮最高水深 20 英尺的錨地過夜，你的船首導纜孔距離水面乾舷高度（Freeboard）為 4 英尺。若依平靜天候標準 7:1 錨鏈比（Scope），至少應放出多長的錨鏈／錨繩？',
      options: [
        '140 英尺',
        '168 英尺',
        '112 英尺',
        '240 英尺',
      ],
      answer: 1,
      explanation: '錨鏈計算必須使用「高潮水深＋船首乾舷高度」再乘以倍率：(20 + 4) × 7 ＝ 168 英尺。若漏算乾舷或低估漲潮高度，會使有效抓地角度變差導致走錨。',
    },
    {
      id: 'q103-02',
      level: 'ASA 103',
      topic: '螺旋槳效應（Prop Walk）',
      prompt: '一艘配備常見「右旋螺旋槳（順時針正轉）」的巡航帆船，在靜水中原地打「倒車（Reverse）」剛開始啟動時，船尾通常會明顯偏往哪一側？',
      options: [
        '偏往右舷（Starboard）',
        '偏往左舷（Port）',
        '完全筆直後退不會偏移',
        '船尾會立即向下沉並自動轉入順風',
      ],
      answer: 1,
      explanation: '右旋螺旋槳倒車時為逆時針旋轉，下葉片水壓較大產生向左的橫推力（Prop Walk），會將船尾拉向左舷（Port）、船首順勢擺向右舷。',
    },
    {
      id: 'q103-03',
      level: 'ASA 103',
      topic: '輔助柴油引擎檢查',
      prompt: '發動巡航船的船內柴油引擎後，駕駛者應立刻到船尾檢查哪一項現象，以確認引擎冷卻系統正常運作？',
      options: [
        '確認舵輪會自動向左旋轉三圈',
        '確認排氣口有伴隨穩定的冷卻海水噴出',
        '確認主帆升帆索發出高頻震動',
        '確認船頭錨鏈自行下沉',
      ],
      answer: 1,
      explanation: '啟動前須確認海底冷卻水閥（Raw-water Seacock）已開啟；發動後立即觀察排氣口排水，若乾燒無水排出，數十秒內就會損毀葉輪並導致引擎過熱。',
    },
    {
      id: 'q103-04',
      level: 'ASA 103',
      topic: 'IALA-B 浮標導航規則',
      diagram: 'buoy-return',
      prompt: '在採用 IALA-B（美規／台灣適用）的水道中，當你從外海「進港（Returning）」時，應該讓什麼顏色與編號的浮標位於你的「右舷」？',
      options: [
        '奇數、綠色圓柱浮標（Can）',
        '偶數、紅色三角錐浮標（Nun）',
        '黑白相間垂直條紋浮標',
        '任意顏色皆可，只要從中間經過',
      ],
      answer: 1,
      explanation: '牢記口訣「Red Right Returning（紅右歸航）」：從外海進港時，紅色偶數三角錐浮標（Red Nun）應留在船隻右舷（Starboard），綠色奇數浮標在左舷。',
    },
    {
      id: 'q103-05',
      level: 'ASA 103',
      topic: '海圖距離量測',
      prompt: '在標準墨卡托海圖（Mercator Chart）上量測兩座燈塔之間的航海距離（海浬 nm）時，必須使用哪一側的刻度尺？',
      options: [
        '圖幅上方或下方的「經度（Longitude）」刻度',
        '與目標位置同緯度的圖幅左右兩側「緯度（Latitude）」刻度（1′ ＝ 1 nm）',
        '隨意用手機比例尺估算即可',
        '海圖上水深數字的平均值',
      ],
      answer: 1,
      explanation: '地球緯度每 1 分（1′）恆等於 1 海浬（1 nm）；而經度圈向高緯度會收斂，因此墨卡托海圖嚴禁使用上下經度刻度量距，務必使用左右同高度的緯度刻度。',
    },
    {
      id: 'q103-06',
      level: 'ASA 103',
      topic: '羅經航向換算（TVMDC）',
      prompt: '某航段在海圖上的真航向（True）為 090°，當地磁差（Variation）為 10° W，該航向下的船隻自差（Deviation）為 3° E。請問舵手應看磁羅經（Compass）保持幾度航行？',
      options: [
        '077°',
        '097°',
        '103°',
        '083°',
      ],
      answer: 1,
      explanation: '從真航向推算到羅經航向（T→V→M→D→C）遵循「西加東減（Add West, Subtract East）」：Magnetic ＝ 090° + 10°(W) ＝ 100°；Compass ＝ 100° - 3°(E) ＝ 097°。',
    },
    {
      id: 'q103-07',
      level: 'ASA 103',
      topic: '潮汐十二分法（Rule of Twelfths）',
      prompt: '若低潮水深 2 公尺、6 小時後高潮水深 8 公尺（總潮差 6 公尺）。依據潮汐「1-2-3-3-2-1」十二分法估算，在低潮過後第 2 小時結束時，總水深約為多少？',
      options: [
        '3.5 公尺',
        '4.0 公尺',
        '5.0 公尺',
        '6.5 公尺',
      ],
      answer: 0,
      explanation: '總潮差為 8 - 2 ＝ 6 公尺。第 1 小時上升 1/12 (0.5 m)，第 2 小時再上升 2/12 (1.0 m)，兩小時共上升 3/12 × 6 ＝ 1.5 m，加上底水深 2 m ＝ 3.5 公尺。',
    },
    {
      id: 'q103-08',
      level: 'ASA 103',
      topic: '夜間航行燈號判讀',
      diagram: 'night-lights-sail',
      prompt: '夜間航行時，你看見正前方海面同時出現「左紅、右綠」兩盞舷燈，但完全沒有上方白色桅燈，代表對方是什麼船隻且朝哪裡行駛？',
      options: [
        '一艘純靠風力航行的帆船，正朝你的方向迎面駛來',
        '一艘大型動力貨輪正在遠離你而去',
        '一艘下錨停泊中的動力遊艇',
        '一艘正在進行拖帶作業的拖船',
      ],
      answer: 0,
      explanation: '同時看見紅綠雙側舷燈代表對方船首正對著你（迎面駛來）；且上方沒有 225° 白色桅燈，表示這是一艘純靠風力航行的帆船（未開引擎）。',
    },
    {
      id: 'q103-09',
      level: 'ASA 103',
      topic: '聲號與霧號規定',
      prompt: '在能見度極差的大霧中，你聽見附近每隔約兩分鐘傳來「一長聲接兩短聲（－ • •）」的號角聲，且沒有引擎聲，最可能是下列何者？',
      options: [
        '一艘航行中的動力遊艇',
        '一艘在霧中航行的帆船（或操縱受限／漁船等）',
        '一艘錨泊中長度超過 100 公尺的貨輪',
        '港口管理處要求你立刻靠岸',
      ],
      answer: 1,
      explanation: 'COLREGs 第 35 條：行進中的動力船鳴放「1 長聲」；航行中的帆船、失控船、操縱受限船、吃水受限船與從事捕魚船每兩分鐘鳴放「1 長聲＋2 短聲」。',
    },
    {
      id: 'q103-10',
      level: 'ASA 103',
      topic: '強風穩性與減帆應變',
      prompt: '風速突然增強至 24 節，船隻側傾超過 25° 且出現強烈迎風舵（Weather Helm）使航速下降。除了放開滑軌或縮主帆，還有哪項調帆能釋放上部風壓？',
      options: [
        '將主帆收至中心線並死拉緊斜拉器消除扭轉',
        '略為增加主帆帆頂扭轉（Twist）並拉平帆腹（減少 Camber）',
        '立即在迎風航向升起不對稱球帆',
        '把方向舵完全固定在背風側',
      ],
      answer: 1,
      explanation: '強風減力（Depowering）的核心是將帆面拉平（降低 Camber 減小阻力與側傾力）並適度增加帆頂扭轉（Twist），讓高處強風從帆頂順勢洩出。',
      preset: { windFrom: 0, heading: 295, windSpeed: 24, auto: true, reef: 1, twist: 16, camber: 8, showForces: true, view: 'orbit' },
    },
    {
      id: 'q103-11',
      level: 'ASA 103',
      topic: 'VHF 無線電緊急分級',
      prompt: '在海上發生引擎故障無法推進，雖然船體沒有進水、船員也沒有立即生命危險，但你正慢慢漂向礁石區需要拖帶協助，在 VHF 第 16 頻道應使用哪一級呼叫？',
      options: [
        'MAYDAY（遇險呼叫）',
        'PAN-PAN（緊急呼叫）',
        'SECURITE（安全通告）',
        '不用呼叫，只開手電筒即可',
      ],
      answer: 1,
      explanation: 'PAN-PAN 用於「緊急（Urgency）但尚無立即沉沒或生命危險」之狀況（例如失去動力但目前漂流可控、輕傷醫療諮詢）；MAYDAY 則保留給迫切危及生命與船隻的遇險情況。',
    },
    {
      id: 'q103-12',
      level: 'ASA 103',
      topic: '順風防止索與不對稱球帆',
      prompt: '在側順風架設「防止索（Boom Preventer）」保護主帆桁不意外擺回後，若決定要進行順風換舷（Jibe），第一件事必須先做什麼？',
      options: [
        '直接大力轉舵讓船尾過風',
        '先把防止索完全解開並收回安全處，再依序執行受控 Jibe',
        '在防止索仍扣住的情況下同時升起前帆與球帆',
        '加速開引擎直接往後退',
      ],
      answer: 1,
      explanation: '若未先解開防止索就強制 Jibe，主帆桁過風後會被防止索死死拉在舊舷，造成主帆反向充風（Backwinded）進而壓倒船隻甚至折斷帆桁或桅桿。',
      preset: { windFrom: 0, heading: 225, windSpeed: 12, auto: true, spinnaker: true, spinRoute: 'inside', view: 'top' },
    },
  ],
};

/**
 * Render dark-marine inline tactical SVG diagrams for visual quiz questions.
 */
export function renderQuizDiagram(type) {
  switch (type) {
    case 'telltales-luff':
      return `
        <svg viewBox="0 0 320 130" class="quiz-svg" role="img" aria-label="前帆迎風側風向線飄動示意圖">
          <rect width="320" height="130" rx="10" fill="rgba(5,16,27,0.85)"/>
          <text x="16" y="22" fill="#38d6f5" font-size="11" font-family="monospace">WIND ↘</text>
          <path d="M28 32 L58 52" stroke="#38d6f5" stroke-width="2.5" marker-end="url(#qArrowCyan)"/>
          <path d="M90 105 Q150 65 255 45" fill="none" stroke="#edf6fb" stroke-width="4" stroke-linecap="round"/>
          <circle cx="90" cy="105" r="5" fill="#ffb443"/>
          <text x="72" y="122" fill="#8eb0c2" font-size="10">前支索 Luff</text>
          <path d="M138 74 Q146 48 168 42" fill="none" stroke="#ff5e6c" stroke-width="3" stroke-linecap="round"/>
          <text x="150" y="34" fill="#ff5e6c" font-size="11" font-weight="bold">迎風側紅線向上亂飄</text>
          <path d="M145 81 L188 71" fill="none" stroke="#2ee6a6" stroke-width="3" stroke-linecap="round"/>
          <text x="180" y="92" fill="#2ee6a6" font-size="11">背風側綠線平順</text>
          <defs>
            <marker id="qArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 10 5 0 10Z" fill="#38d6f5"/>
            </marker>
          </defs>
        </svg>`;

    case 'colregs-opposite':
      return `
        <svg viewBox="0 0 320 150" class="quiz-svg" role="img" aria-label="異舷受風會船避碰圖">
          <rect width="320" height="150" rx="10" fill="rgba(5,16,27,0.85)"/>
          <text x="160" y="20" text-anchor="middle" fill="#38d6f5" font-size="11">▼ 真風方向 TRUE WIND ▼</text>
          <!-- Boat A: Port Tack heading NE -->
          <g transform="translate(86,100) rotate(35)">
            <path d="M0 -24 Q10 -4 9 20 L-9 20 Q-10 -4 0 -24Z" fill="#4f8cc9" stroke="#edf6fb"/>
            <path d="M0 -6 L16 14" stroke="#ff5e6c" stroke-width="3" stroke-linecap="round"/>
          </g>
          <path d="M105 84 L145 64" stroke="#4f8cc9" stroke-width="1.8" stroke-dasharray="4 3"/>
          <text x="34" y="136" fill="#ff5e6c" font-size="11">船 A：左舷受風 (帆在右)</text>
          <!-- Boat B: Starboard Tack heading NW -->
          <g transform="translate(234,100) rotate(-35)">
            <path d="M0 -24 Q10 -4 9 20 L-9 20 Q-10 -4 0 -24Z" fill="#2ee6a6" stroke="#edf6fb"/>
            <path d="M0 -6 L-16 14" stroke="#2ee6a6" stroke-width="3" stroke-linecap="round"/>
          </g>
          <path d="M215 84 L175 64" stroke="#2ee6a6" stroke-width="1.8" stroke-dasharray="4 3"/>
          <text x="180" y="136" fill="#2ee6a6" font-size="11">船 B：右舷受風 (帆在左)</text>
          <circle cx="160" cy="56" r="5" fill="none" stroke="#ffb443" stroke-width="2"/>
          <text x="160" y="45" text-anchor="middle" fill="#ffb443" font-size="10">會船交會點</text>
        </svg>`;

    case 'colregs-same':
      return `
        <svg viewBox="0 0 320 150" class="quiz-svg" role="img" aria-label="同舷受風上下風船會船圖">
          <rect width="320" height="150" rx="10" fill="rgba(5,16,27,0.85)"/>
          <text x="160" y="20" text-anchor="middle" fill="#38d6f5" font-size="11">▼ 真風從上方吹來 (兩船皆右舷受風) ▼</text>
          <!-- Windward Boat A -->
          <g transform="translate(95,62) rotate(-65)">
            <path d="M0 -20 Q8 -3 7 17 L-7 17 Q-8 -3 0 -20Z" fill="#ffb443" stroke="#edf6fb"/>
            <path d="M0 -5 L-13 12" stroke="#edf6fb" stroke-width="2.5"/>
          </g>
          <text x="22" y="50" fill="#ffb443" font-size="11">船 A (上風)</text>
          <path d="M120 72 L215 100" stroke="#ffb443" stroke-width="1.5" stroke-dasharray="4 3"/>
          <!-- Leeward Boat B -->
          <g transform="translate(105,112) rotate(-80)">
            <path d="M0 -20 Q8 -3 7 17 L-7 17 Q-8 -3 0 -20Z" fill="#2ee6a6" stroke="#edf6fb"/>
            <path d="M0 -5 L-13 12" stroke="#edf6fb" stroke-width="2.5"/>
          </g>
          <text x="22" y="128" fill="#2ee6a6" font-size="11">船 B (下風)</text>
          <path d="M130 112 L225 102" stroke="#2ee6a6" stroke-width="1.5" stroke-dasharray="4 3"/>
          <circle cx="222" cy="102" r="5" fill="none" stroke="#ff5e6c" stroke-width="2"/>
        </svg>`;

    case 'anchor-scope':
      return `
        <svg viewBox="0 0 320 140" class="quiz-svg" role="img" aria-label="錨鏈水深比 Scope 示意圖">
          <rect width="320" height="140" rx="10" fill="rgba(5,16,27,0.85)"/>
          <line x1="15" y1="55" x2="305" y2="55" stroke="#38d6f5" stroke-width="1.5" stroke-dasharray="5 4"/>
          <text x="22" y="48" fill="#38d6f5" font-size="10">高潮水面</text>
          <line x1="15" y1="115" x2="305" y2="115" stroke="#8eb0c2" stroke-width="2"/>
          <text x="22" y="130" fill="#8eb0c2" font-size="10">海床 (水深 20 ft)</text>
          <!-- Boat -->
          <path d="M210 38 L285 38 L278 58 L220 58 Z" fill="#1b4363" stroke="#edf6fb"/>
          <line x1="210" y1="38" x2="210" y2="55" stroke="#ffb443" stroke-width="2"/>
          <text x="218" y="32" fill="#ffb443" font-size="10">乾舷 4 ft</text>
          <!-- Depth arrow -->
          <line x1="200" y1="55" x2="200" y2="115" stroke="#8eb0c2" stroke-width="1.2" stroke-dasharray="3 2"/>
          <text x="150" y="88" fill="#edf6fb" font-size="10">20 ft</text>
          <!-- Anchor & Chain -->
          <path d="M210 38 Q135 95 65 114" fill="none" stroke="#ffb443" stroke-width="2.5"/>
          <circle cx="65" cy="114" r="4.5" fill="#ff5e6c"/>
          <text x="52" y="102" fill="#ff5e6c" font-size="10">⚓ 錨點 (Scope 7:1)</text>
        </svg>`;

    case 'buoy-return':
      return `
        <svg viewBox="0 0 320 135" class="quiz-svg" role="img" aria-label="IALA-B 進港浮標示意圖">
          <rect width="320" height="135" rx="10" fill="rgba(5,16,27,0.85)"/>
          <text x="160" y="20" text-anchor="middle" fill="#8eb0c2" font-size="11">▲ 航向進港方向 (RETURNING) ▲</text>
          <!-- Left Green Can -->
          <rect x="64" y="48" width="24" height="32" rx="3" fill="#2ee6a6"/>
          <text x="76" y="69" text-anchor="middle" fill="#05131f" font-weight="bold" font-size="13">3</text>
          <text x="76" y="98" text-anchor="middle" fill="#2ee6a6" font-size="10">左舷 · 綠奇數</text>
          <!-- Center Boat -->
          <path d="M160 44 Q173 68 171 96 L149 96 Q147 68 160 44Z" fill="#edf6fb"/>
          <text x="160" y="116" text-anchor="middle" fill="#38d6f5" font-size="10.5">本船進港中</text>
          <!-- Right Red Nun -->
          <polygon points="244,44 258,80 230,80" fill="#ff5e6c"/>
          <text x="244" y="74" text-anchor="middle" fill="#fff" font-weight="bold" font-size="12">4</text>
          <text x="244" y="98" text-anchor="middle" fill="#ff5e6c" font-size="10">右舷 · 紅偶數</text>
        </svg>`;

    case 'night-lights-sail':
      return `
        <svg viewBox="0 0 320 120" class="quiz-svg" role="img" aria-label="夜間航行燈號示意圖">
          <rect width="320" height="120" rx="10" fill="#030a12"/>
          <text x="160" y="22" text-anchor="middle" fill="#8eb0c2" font-size="10.5">夜間海面遠方視角（無上方白桅燈）</text>
          <circle cx="144" cy="64" r="9" fill="#2ee6a6" opacity="0.32"/>
          <circle cx="144" cy="64" r="4.5" fill="#2ee6a6"/>
          <text x="112" y="92" fill="#2ee6a6" font-size="10">綠燈(對方右舷)</text>
          <circle cx="176" cy="64" r="9" fill="#ff5e6c" opacity="0.32"/>
          <circle cx="176" cy="64" r="4.5" fill="#ff5e6c"/>
          <text x="166" y="92" fill="#ff5e6c" font-size="10">紅燈(對方左舷)</text>
        </svg>`;

    default:
      return '';
  }
}

/**
 * Render custom annotated beginner SVG illustrations (560x220) for all 12 ASA 101 & 103 units.
 */
export function renderUnitIllustration(unitId) {
  switch (unitId) {
    case '101-01':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="龍骨帆船構造與三角帆部位圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <line x1="15" y1="148" x2="365" y2="148" stroke="#38d6f5" stroke-width="1.4" stroke-dasharray="5 4"/>
          <text x="20" y="142" fill="#38d6f5" font-size="10">水線 Waterline</text>
          <!-- Hull & Keel & Rudder -->
          <path d="M58 134 L318 134 L305 154 L90 154 Z" fill="#173854" stroke="#8eb0c2" stroke-width="1.5"/>
          <path d="M168 154 L208 154 L202 198 L178 198 Z" fill="#c44332" stroke="#edf6fb" stroke-width="1"/>
          <path d="M294 154 L306 154 L302 188 L292 188 Z" fill="#c44332" stroke="#edf6fb" stroke-width="1"/>
          <!-- Mast & Boom & Rigging -->
          <line x1="176" y1="22" x2="176" y2="134" stroke="#edf6fb" stroke-width="3"/>
          <line x1="176" y1="118" x2="294" y2="118" stroke="#ffb443" stroke-width="3"/>
          <line x1="176" y1="24" x2="64" y2="134" stroke="#8eb0c2" stroke-width="1.5" stroke-dasharray="3 2"/>
          <line x1="176" y1="20" x2="316" y2="134" stroke="#8eb0c2" stroke-width="1.3" stroke-dasharray="3 2"/>
          <!-- Mainsail & Jib -->
          <polygon points="178,24 178,116 290,116" fill="rgba(237,246,251,0.18)" stroke="#edf6fb" stroke-width="1.4"/>
          <polygon points="174,26 68,132 162,126" fill="rgba(56,214,245,0.16)" stroke="#38d6f5" stroke-width="1.4"/>
          <!-- Labels -->
          <text x="48" y="128" fill="#edf6fb" font-size="10.5">船首 Bow</text>
          <text x="318" y="130" fill="#edf6fb" font-size="10.5">船尾 Stern</text>
          <text x="186" y="34" fill="#8eb0c2" font-size="10">桅桿 Mast</text>
          <text x="92" y="74" fill="#38d6f5" font-size="10">前支索 Forestay</text>
          <text x="234" y="112" fill="#ffb443" font-size="10">帆桁 Boom</text>
          <text x="150" y="212" fill="#ff5e6c" font-size="10">龍骨 Keel</text>
          <text x="282" y="204" fill="#ff5e6c" font-size="10">方向舵 Rudder</text>
          <!-- Right Inset: Sail Anatomy -->
          <rect x="378" y="16" width="166" height="188" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.3)"/>
          <text x="461" y="34" text-anchor="middle" fill="#38d6f5" font-size="10.5" font-weight="bold">三角帆三邊三角</text>
          <polygon points="418,52 418,166 522,166" fill="rgba(255,180,67,0.16)" stroke="#ffb443" stroke-width="1.8"/>
          <circle cx="418" cy="52" r="4" fill="#38d6f5"/><text x="427" y="55" fill="#38d6f5" font-size="10">Head 帆頭</text>
          <circle cx="418" cy="166" r="4" fill="#2ee6a6"/><text x="386" y="183" fill="#2ee6a6" font-size="10">Tack 前下角</text>
          <circle cx="522" cy="166" r="4" fill="#ff5e6c"/><text x="480" y="183" fill="#ff5e6c" font-size="10">Clew 後下角</text>
          <text x="386" y="114" fill="#edf6fb" font-size="9.5">Luff 前緣</text>
          <text x="470" y="106" fill="#edf6fb" font-size="9.5">Leech 後緣</text>
          <text x="450" y="161" fill="#edf6fb" font-size="9.5">Foot 底邊</text>
        </svg>`;

    case '101-02':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="360度航向玫瑰圖與禁航區">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <text x="200" y="20" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">▼ 真風從正上方吹來 TRUE WIND ▼</text>
          <circle cx="200" cy="122" r="82" fill="none" stroke="rgba(110,195,224,0.28)" stroke-dasharray="3 3"/>
          <!-- No-Go Zone -->
          <path d="M200 122 L142 64 A82 82 0 0 1 258 64 Z" fill="rgba(255,94,108,0.24)" stroke="#ff5e6c"/>
          <text x="200" y="64" text-anchor="middle" fill="#ff5e6c" font-size="10.5" font-weight="bold">禁航區 ±45°</text>
          <text x="200" y="78" text-anchor="middle" fill="#ff5e6c" font-size="9.5">No-Go Zone</text>
          <!-- Boats at points of sail -->
          <g transform="translate(132,76) rotate(-45)"><ellipse rx="6" ry="13" fill="#2ee6a6"/><line x1="0" y1="-2" x2="4" y2="11" stroke="#ffb443" stroke-width="2.5"/></g>
          <text x="64" y="68" fill="#2ee6a6" font-size="10">迎風 45° Close-Hauled</text>
          <g transform="translate(115,122) rotate(-90)"><ellipse rx="6" ry="13" fill="#38d6f5"/><line x1="0" y1="-2" x2="9" y2="9" stroke="#ffb443" stroke-width="2.5"/></g>
          <text x="32" y="126" fill="#38d6f5" font-size="10">橫風 90° Beam</text>
          <g transform="translate(138,176) rotate(-135)"><ellipse rx="6" ry="13" fill="#38d6f5"/><line x1="0" y1="-2" x2="11" y2="4" stroke="#ffb443" stroke-width="2.5"/></g>
          <text x="48" y="196" fill="#38d6f5" font-size="10">側順風 135° Broad</text>
          <g transform="translate(200,196) rotate(180)"><ellipse rx="6" ry="13" fill="#ffb443"/><line x1="0" y1="-2" x2="12" y2="-1" stroke="#fff" stroke-width="2.5"/></g>
          <text x="200" y="216" text-anchor="middle" fill="#ffb443" font-size="10">正順風 180° Run</text>
          <!-- Right Box: Zig-Zag Tacking -->
          <rect x="348" y="24" width="194" height="178" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.28)"/>
          <text x="445" y="44" text-anchor="middle" fill="#edf6fb" font-size="11" font-weight="bold">如何前往正上風目標？</text>
          <circle cx="445" cy="64" r="5" fill="#2ee6a6"/><text x="456" y="68" fill="#2ee6a6" font-size="10">上風目標</text>
          <polyline points="445,180 400,140 485,102 445,70" fill="none" stroke="#ffb443" stroke-width="2.2" stroke-dasharray="5 3"/>
          <text x="366" y="132" fill="#ffb443" font-size="9.5">右舷迎風</text>
          <text x="482" y="106" fill="#ffb443" font-size="9.5">左舷迎風</text>
          <text x="445" y="194" text-anchor="middle" fill="#8eb0c2" font-size="9.5">交替 Tack 走 Z 字路線搶風</text>
        </svg>`;

    case '101-03':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="前帆風向線三種氣流狀態比較圖">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <text x="280" y="22" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">前帆前緣風向線（Telltales）診斷三部曲</text>
          <!-- Panel 1: Luffing -->
          <rect x="16" y="34" width="166" height="170" rx="8" fill="rgba(255,180,67,0.08)" stroke="rgba(255,180,67,0.4)"/>
          <text x="99" y="54" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">① 放帆過多 (Luffing)</text>
          <path d="M40 130 Q90 105 155 100" fill="none" stroke="#edf6fb" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M84 108 Q90 80 112 72" fill="none" stroke="#ff5e6c" stroke-width="2.8"/>
          <path d="M88 114 L126 105" fill="none" stroke="#2ee6a6" stroke-width="2.8"/>
          <text x="99" y="158" text-anchor="middle" fill="#ff5e6c" font-size="10">迎風紅線亂跳／帆緣抖</text>
          <text x="99" y="182" text-anchor="middle" fill="#edf6fb" font-size="10.5" font-weight="bold">解法：稍微收緊帆繩</text>
          <!-- Panel 2: Ideal -->
          <rect x="197" y="34" width="166" height="170" rx="8" fill="rgba(46,230,166,0.08)" stroke="rgba(46,230,166,0.45)"/>
          <text x="280" y="54" text-anchor="middle" fill="#2ee6a6" font-size="11" font-weight="bold">② 最佳氣流 (Ideal)</text>
          <path d="M222 130 Q272 105 336 100" fill="none" stroke="#edf6fb" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M265 108 L305 101" fill="none" stroke="#ff5e6c" stroke-width="2.8"/>
          <path d="M268 114 L308 107" fill="none" stroke="#2ee6a6" stroke-width="2.8"/>
          <text x="280" y="158" text-anchor="middle" fill="#2ee6a6" font-size="10">紅綠兩線平順向後貼附</text>
          <text x="280" y="182" text-anchor="middle" fill="#edf6fb" font-size="10.5" font-weight="bold">速度與推力最佳！</text>
          <!-- Panel 3: Stalling -->
          <rect x="378" y="34" width="166" height="170" rx="8" fill="rgba(255,94,108,0.08)" stroke="rgba(255,94,108,0.4)"/>
          <text x="461" y="54" text-anchor="middle" fill="#ff5e6c" font-size="11" font-weight="bold">③ 收帆過緊 (Stalling)</text>
          <path d="M402 130 Q452 105 516 100" fill="none" stroke="#edf6fb" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M446 108 L484 101" fill="none" stroke="#ff5e6c" stroke-width="2.8"/>
          <path d="M448 114 Q464 136 485 140" fill="none" stroke="#2ee6a6" stroke-width="2.8"/>
          <text x="461" y="158" text-anchor="middle" fill="#ff5e6c" font-size="10">背風綠線下垂亂飄</text>
          <text x="461" y="182" text-anchor="middle" fill="#edf6fb" font-size="10.5" font-weight="bold">解法：稍微放鬆帆繩</text>
        </svg>`;

    case '101-04':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="迎風換舷與順風換舷路徑比較圖">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <text x="280" y="20" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">▼ 來風方向 TRUE WIND ▼</text>
          <!-- Left: Tack -->
          <rect x="16" y="32" width="256" height="174" rx="8" fill="rgba(56,214,245,0.07)" stroke="rgba(56,214,245,0.3)"/>
          <text x="144" y="52" text-anchor="middle" fill="#38d6f5" font-size="11.5" font-weight="bold">TACK 迎風換舷（船首過風）</text>
          <path d="M74 176 Q144 64 214 176" fill="none" stroke="#2ee6a6" stroke-width="2.4" stroke-dasharray="5 3"/>
          <circle cx="144" cy="116" r="4" fill="#ff5e6c"/>
          <text x="144" y="102" text-anchor="middle" fill="#ff5e6c" font-size="9.5">船首穿過禁航區</text>
          <text x="144" y="156" text-anchor="middle" fill="#edf6fb" font-size="10">口令："Ready about!" → "Helm’s a-lee!"</text>
          <text x="144" y="194" text-anchor="middle" fill="#8eb0c2" font-size="9.5">風力自然卸載，操作柔和</text>
          <!-- Right: Jibe -->
          <rect x="288" y="32" width="256" height="174" rx="8" fill="rgba(255,180,67,0.08)" stroke="rgba(255,180,67,0.35)"/>
          <text x="416" y="52" text-anchor="middle" fill="#ffb443" font-size="11.5" font-weight="bold">JIBE 順風換舷（船尾過風）</text>
          <path d="M346 80 Q416 178 486 80" fill="none" stroke="#ffb443" stroke-width="2.4" stroke-dasharray="5 3"/>
          <text x="416" y="88" text-anchor="middle" fill="#ff5e6c" font-size="10" font-weight="bold">① 先收主帆至中心線！</text>
          <text x="416" y="114" text-anchor="middle" fill="#edf6fb" font-size="10">② 船尾過風 "Jibe-ho!"</text>
          <text x="416" y="168" text-anchor="middle" fill="#2ee6a6" font-size="10">③ 換側後再慢慢放出主帆</text>
          <text x="416" y="194" text-anchor="middle" fill="#8eb0c2" font-size="9.5">注意頭部安全，嚴防意外過帆</text>
        </svg>`;

    case '101-05':
      return `
        <svg viewBox="0 0 560 230" role="img" aria-label="海上避碰規則船隻動態幾何圖解">
          <rect width="560" height="230" rx="8" fill="#04101b"/>
          <text x="280" y="18" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">▼ 真風從上方吹來 · COLREGs 船隻位置與帆面判讀 ▼</text>
          <!-- Panel 1: Opposite Tacks -->
          <rect x="14" y="28" width="170" height="152" rx="8" fill="rgba(14,34,52,0.86)" stroke="rgba(56,214,245,0.28)"/>
          <text x="99" y="45" text-anchor="middle" fill="#2ee6a6" font-size="10.5" font-weight="bold">1. 異舷：右舷受風優先</text>
          <!-- Boat A Port Tack (boom right) -->
          <path d="M52 146 Q88 122 126 116" fill="none" stroke="#ff5e6c" stroke-width="1.8" stroke-dasharray="4 3"/>
          <g transform="translate(52,146) rotate(45)"><ellipse rx="6" ry="14" fill="#ff5e6c"/><line x1="0" y1="-2" x2="9" y2="11" stroke="#fff" stroke-width="2.5"/></g>
          <text x="32" y="170" fill="#ff5e6c" font-size="9.5">左舷受風(讓路)</text>
          <!-- Boat B Starboard Tack (boom left) -->
          <path d="M146 146 L94 74" fill="none" stroke="#2ee6a6" stroke-width="2"/>
          <g transform="translate(146,146) rotate(-42)"><ellipse rx="6" ry="14" fill="#2ee6a6"/><line x1="0" y1="-2" x2="-9" y2="11" stroke="#fff" stroke-width="2.5"/></g>
          <text x="114" y="170" fill="#2ee6a6" font-size="9.5">右舷受風(直航)</text>
          <!-- Panel 2: Same Tack -->
          <rect x="195" y="28" width="170" height="152" rx="8" fill="rgba(14,34,52,0.86)" stroke="rgba(56,214,245,0.28)"/>
          <text x="280" y="45" text-anchor="middle" fill="#38d6f5" font-size="10.5" font-weight="bold">2. 同舷：下風船優先</text>
          <!-- Boat A Windward -->
          <path d="M226 84 Q276 74 326 62" fill="none" stroke="#ff5e6c" stroke-width="1.8" stroke-dasharray="4 3"/>
          <g transform="translate(226,84) rotate(80)"><ellipse rx="6" ry="14" fill="#ff5e6c"/><line x1="0" y1="-2" x2="-10" y2="9" stroke="#fff" stroke-width="2.5"/></g>
          <text x="220" y="66" fill="#ff5e6c" font-size="9.5">上風船(讓路)</text>
          <!-- Boat B Leeward -->
          <path d="M234 138 L334 114" fill="none" stroke="#2ee6a6" stroke-width="2"/>
          <g transform="translate(234,138) rotate(78)"><ellipse rx="6" ry="14" fill="#2ee6a6"/><line x1="0" y1="-2" x2="-10" y2="9" stroke="#fff" stroke-width="2.5"/></g>
          <text x="242" y="164" fill="#2ee6a6" font-size="9.5">下風船(直航)</text>
          <!-- Panel 3: Overtaking -->
          <rect x="376" y="28" width="170" height="152" rx="8" fill="rgba(14,34,52,0.86)" stroke="rgba(255,180,67,0.32)"/>
          <text x="461" y="45" text-anchor="middle" fill="#ffb443" font-size="10.5" font-weight="bold">3. 追越：後船必須讓路</text>
          <!-- 135 deg stern overtaking sector -->
          <path d="M474 108 L412 66 A74 74 0 0 0 412 150 Z" fill="rgba(255,180,67,0.16)" stroke="#ffb443" stroke-dasharray="3 2"/>
          <g transform="translate(474,108) rotate(90)"><ellipse rx="6" ry="14" fill="#2ee6a6"/></g>
          <text x="488" y="112" fill="#2ee6a6" font-size="9.5">前船</text>
          <path d="M412 110 Q462 152 518 134" fill="none" stroke="#ff5e6c" stroke-width="1.8" stroke-dasharray="4 3"/>
          <g transform="translate(412,110) rotate(90)"><ellipse rx="5.5" ry="12" fill="#ff5e6c"/></g>
          <text x="386" y="166" fill="#ff5e6c" font-size="9.5">正橫後22.5°內追越＝讓路</text>
          <!-- Bottom Visual Priority Hierarchy -->
          <rect x="14" y="188" width="532" height="32" rx="6" fill="rgba(255,94,108,0.12)" stroke="rgba(255,94,108,0.35)"/>
          <text x="280" y="208" text-anchor="middle" fill="#edf6fb" font-size="10.2">優先階級：失控 NUC ＞ 操縱受限 RAM ＞ 吃水受限 CBD ＞ 捕魚船 ＞ <tspan fill="#38d6f5" font-weight="bold">⛵ 航行帆船</tspan> ＞ 🚤 動力船</text>
        </svg>`;

    case '101-06':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="頂風漂停與人員落水救援及繩結圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Heave-To -->
          <rect x="16" y="18" width="170" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.28)"/>
          <text x="101" y="38" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">頂風漂停 Heave-To</text>
          <g transform="translate(101,105) rotate(-42)">
            <ellipse rx="10" ry="28" fill="#173854" stroke="#edf6fb"/>
            <path d="M0 -24 Q10 -12 8 2" fill="none" stroke="#ff5e6c" stroke-width="2.5"/>
            <path d="M0 -4 L16 20" stroke="#2ee6a6" stroke-width="2.5"/>
            <line x1="0" y1="28" x2="-10" y2="38" stroke="#ffb443" stroke-width="2.5"/>
          </g>
          <text x="101" y="162" text-anchor="middle" fill="#ff5e6c" font-size="9.5">前帆反吹推開船首</text>
          <text x="101" y="178" text-anchor="middle" fill="#ffb443" font-size="9.5">＋迎風舵推向迎風側</text>
          <text x="101" y="194" text-anchor="middle" fill="#2ee6a6" font-size="9.5">＝ 兩力平衡緩慢靜漂</text>
          <!-- Middle: MOB Figure-8 -->
          <rect x="196" y="18" width="174" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,180,67,0.32)"/>
          <text x="283" y="38" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">MOB 8字落水救援</text>
          <text x="283" y="54" text-anchor="middle" fill="#38d6f5" font-size="9.5">▼ 真風 ▼</text>
          <circle cx="240" cy="112" r="5" fill="#ff5e6c"/>
          <text x="224" y="102" fill="#ff5e6c" font-size="9.5">落水者</text>
          <path d="M244 128 L330 128 A26 26 0 1 1 320 82 L245 110" fill="none" stroke="#2ee6a6" stroke-width="2.2" stroke-dasharray="4 3"/>
          <text x="283" y="176" text-anchor="middle" fill="#edf6fb" font-size="9.5">橫風逃離 → Jibe/Tack繞回</text>
          <text x="283" y="192" text-anchor="middle" fill="#2ee6a6" font-size="9.5">從「下風側」近迎風停船接人</text>
          <!-- Right: Knots -->
          <rect x="380" y="18" width="164" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(46,230,166,0.3)"/>
          <text x="462" y="38" text-anchor="middle" fill="#2ee6a6" font-size="11" font-weight="bold">必考三大繩結</text>
          <text x="394" y="68" fill="#ffb443" font-size="10.5" font-weight="bold">● 八字結 Figure-8</text>
          <text x="404" y="84" fill="#8eb0c2" font-size="9.5">繩尾止滑，防滑出滑輪</text>
          <text x="394" y="114" fill="#38d6f5" font-size="10.5" font-weight="bold">● 稱人結 Bowline</text>
          <text x="404" y="130" fill="#8eb0c2" font-size="9.5">綁前帆繚繩，受力不咬死</text>
          <text x="394" y="160" fill="#2ee6a6" font-size="10.5" font-weight="bold">● 羊角結 Cleat Hitch</text>
          <text x="404" y="176" fill="#8eb0c2" font-size="9.5">一底座＋8字＋反轉半結鎖定</text>
        </svg>`;

    case '103-01':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="螺旋槳倒車橫推與7比1錨鏈水深比圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Prop Walk -->
          <rect x="16" y="18" width="212" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.28)"/>
          <text x="122" y="38" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">右旋螺旋槳倒車 Prop Walk</text>
          <path d="M122 58 Q138 92 135 142 L109 142 Q106 92 122 58Z" fill="#173854" stroke="#edf6fb"/>
          <path d="M122 146 L122 174" stroke="#8eb0c2" stroke-width="2" stroke-dasharray="3 2"/>
          <path d="M110 144 Q80 146 64 134" fill="none" stroke="#ff5e6c" stroke-width="3"/>
          <text x="44" y="126" fill="#ff5e6c" font-size="10" font-weight="bold">船尾向左偏</text>
          <path d="M132 72 Q154 70 166 84" fill="none" stroke="#2ee6a6" stroke-width="2.5"/>
          <text x="150" y="64" fill="#2ee6a6" font-size="9.5">船首向右擺</text>
          <text x="122" y="192" text-anchor="middle" fill="#8eb0c2" font-size="9.5">靠泊時可善用左偏拉近左側碼頭</text>
          <!-- Right: Anchor Scope -->
          <rect x="238" y="18" width="306" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,180,67,0.32)"/>
          <text x="391" y="38" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">標準 7:1 錨鏈水深比（Scope）</text>
          <line x1="250" y1="86" x2="532" y2="86" stroke="#38d6f5" stroke-width="1.5" stroke-dasharray="5 3"/>
          <text x="256" y="79" fill="#38d6f5" font-size="9.5">漲潮最高水面</text>
          <line x1="250" y1="158" x2="532" y2="158" stroke="#8eb0c2" stroke-width="2"/>
          <text x="256" y="173" fill="#8eb0c2" font-size="9.5">海床 (Water Depth)</text>
          <path d="M446 66 L516 66 L508 90 L456 90 Z" fill="#173854" stroke="#edf6fb"/>
          <line x1="446" y1="66" x2="446" y2="86" stroke="#2ee6a6" stroke-width="2.2"/>
          <text x="454" y="60" fill="#2ee6a6" font-size="9.5">乾舷 Freeboard</text>
          <path d="M446 66 Q372 138 286 156" fill="none" stroke="#ffb443" stroke-width="2.8"/>
          <circle cx="286" cy="156" r="5" fill="#ff5e6c"/>
          <text x="262" y="144" fill="#ff5e6c" font-size="9.5">⚓ 水平拉力抓牢</text>
          <text x="391" y="192" text-anchor="middle" fill="#edf6fb" font-size="10">總長 ＝（漲潮水深 ＋ 船首乾舷）× 7</text>
        </svg>`;

    case '103-02':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="強風過傾與縮帆平衡比較圖">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Overpowered -->
          <rect x="16" y="18" width="256" height="184" rx="8" fill="rgba(255,94,108,0.08)" stroke="rgba(255,94,108,0.35)"/>
          <text x="144" y="38" text-anchor="middle" fill="#ff5e6c" font-size="11" font-weight="bold">強風未縮帆：側傾 &gt;25°</text>
          <line x1="36" y1="156" x2="252" y2="156" stroke="#38d6f5" stroke-dasharray="4 3"/>
          <g transform="translate(144,156) rotate(30)">
            <path d="M-24 -8 L24 -8 L16 8 L-16 8 Z" fill="#173854" stroke="#edf6fb"/>
            <line x1="0" y1="-8" x2="0" y2="-98" stroke="#edf6fb" stroke-width="2.5"/>
            <polygon points="2,-94 2,-16 42,-16" fill="rgba(255,94,108,0.35)" stroke="#ff5e6c"/>
          </g>
          <text x="144" y="182" text-anchor="middle" fill="#ff5e6c" font-size="10">嚴重迎風舵 (Weather Helm) ＋ 舵阻大增</text>
          <text x="144" y="196" text-anchor="middle" fill="#8eb0c2" font-size="9.5">失速橫漂、船速反而變慢</text>
          <!-- Right: Reefed & Balanced -->
          <rect x="288" y="18" width="256" height="184" rx="8" fill="rgba(46,230,166,0.08)" stroke="rgba(46,230,166,0.4)"/>
          <text x="416" y="38" text-anchor="middle" fill="#2ee6a6" font-size="11" font-weight="bold">縮主帆＋扭轉減力：穩性回復</text>
          <line x1="308" y1="156" x2="524" y2="156" stroke="#38d6f5" stroke-dasharray="4 3"/>
          <g transform="translate(416,156) rotate(13)">
            <path d="M-24 -8 L24 -8 L16 8 L-16 8 Z" fill="#173854" stroke="#edf6fb"/>
            <line x1="0" y1="-8" x2="0" y2="-98" stroke="#edf6fb" stroke-width="2.5"/>
            <polygon points="2,-70 2,-16 38,-16" fill="rgba(46,230,166,0.32)" stroke="#2ee6a6"/>
          </g>
          <text x="416" y="182" text-anchor="middle" fill="#2ee6a6" font-size="10">重心下降、側傾舒適（約 12°–16°）</text>
          <text x="416" y="196" text-anchor="middle" fill="#edf6fb" font-size="9.5">步驟：近迎風減力 → 降升帆索 → 扣縮帆前後角</text>
        </svg>`;

    case '103-03':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="IALA-B紅右歸航與潮汐十二分法圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: IALA-B -->
          <rect x="16" y="18" width="246" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.28)"/>
          <text x="139" y="38" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">IALA-B 紅右歸航（進港中）</text>
          <rect x="58" y="74" width="26" height="36" rx="3" fill="#2ee6a6"/>
          <text x="71" y="97" text-anchor="middle" fill="#05131f" font-weight="bold" font-size="14">3</text>
          <text x="71" y="128" text-anchor="middle" fill="#2ee6a6" font-size="10">左舷 綠奇數 Can</text>
          <path d="M139 66 Q152 92 150 124 L128 124 Q126 92 139 66Z" fill="#edf6fb"/>
          <text x="139" y="144" text-anchor="middle" fill="#38d6f5" font-size="10">▲ 進港 ▲</text>
          <polygon points="207,70 223,110 191,110" fill="#ff5e6c"/>
          <text x="207" y="102" text-anchor="middle" fill="#fff" font-weight="bold" font-size="13">4</text>
          <text x="207" y="128" text-anchor="middle" fill="#ff5e6c" font-size="10">右舷 紅偶數 Nun</text>
          <text x="139" y="188" text-anchor="middle" fill="#8eb0c2" font-size="9.5">離港出海時則剛好相反（左紅右綠）</text>
          <!-- Right: Rule of Twelfths -->
          <rect x="272" y="18" width="272" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,180,67,0.32)"/>
          <text x="408" y="38" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">潮汐十二分法（6 小時潮差比例）</text>
          <g fill="#38d6f5">
            <rect x="296" y="140" width="26" height="24" rx="3"/><text x="309" y="134" text-anchor="middle" font-size="10" fill="#edf6fb">1/12</text>
            <rect x="334" y="116" width="26" height="48" rx="3"/><text x="347" y="110" text-anchor="middle" font-size="10" fill="#edf6fb">2/12</text>
            <rect x="372" y="92" width="26" height="72" rx="3" fill="#ffb443"/><text x="385" y="86" text-anchor="middle" font-size="10" fill="#ffb443">3/12</text>
            <rect x="410" y="92" width="26" height="72" rx="3" fill="#ffb443"/><text x="423" y="86" text-anchor="middle" font-size="10" fill="#ffb443">3/12</text>
            <rect x="448" y="116" width="26" height="48" rx="3"/><text x="461" y="110" text-anchor="middle" font-size="10" fill="#edf6fb">2/12</text>
            <rect x="486" y="140" width="26" height="24" rx="3"/><text x="499" y="134" text-anchor="middle" font-size="10" fill="#edf6fb">1/12</text>
          </g>
          <text x="408" y="180" text-anchor="middle" fill="#8eb0c2" font-size="9.5">1hr　　2hr　　3hr　　4hr　　5hr　　6hr</text>
          <text x="408" y="194" text-anchor="middle" fill="#2ee6a6" font-size="9.5">第 3、4 小時潮流最急、水位升降最快</text>
        </svg>`;

    case '103-04':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="夜間航行燈號照射扇區與聲霧號圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Light Arcs -->
          <rect x="16" y="18" width="256" height="184" rx="8" fill="#030a12" stroke="rgba(56,214,245,0.28)"/>
          <text x="144" y="38" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">航行燈光照射角度（俯視）</text>
          <!-- Arcs centered at 144,116 -->
          <path d="M144 116 L144 50 A66 66 0 0 0 83 142 Z" fill="rgba(255,94,108,0.22)" stroke="#ff5e6c"/>
          <path d="M144 116 L144 50 A66 66 0 0 1 205 142 Z" fill="rgba(46,230,166,0.22)" stroke="#2ee6a6"/>
          <path d="M144 116 L83 142 A66 66 0 0 0 205 142 Z" fill="rgba(255,249,230,0.16)" stroke="#fff9e6"/>
          <ellipse cx="144" cy="116" rx="8" ry="18" fill="#edf6fb"/>
          <text x="58" y="106" fill="#ff5e6c" font-size="10">左紅 112.5°</text>
          <text x="180" y="106" fill="#2ee6a6" font-size="10">右綠 112.5°</text>
          <text x="144" y="195" text-anchor="middle" fill="#fff9e6" font-size="10">尾白 135°（僅開引擎加亮前白桅燈 225°）</text>
          <!-- Right: Sound & Fog Signals -->
          <rect x="284" y="18" width="260" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,180,67,0.32)"/>
          <text x="414" y="38" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">操縱聲號與霧號節奏</text>
          <text x="298" y="68" fill="#38d6f5" font-size="10.5">● 1 短聲：我正在向右轉</text>
          <text x="298" y="90" fill="#38d6f5" font-size="10.5">●● 2 短聲：我正在向左轉</text>
          <text x="298" y="112" fill="#38d6f5" font-size="10.5">●●● 3 短聲：我正在倒車推進</text>
          <text x="298" y="134" fill="#ff5e6c" font-size="10.5" font-weight="bold">●●●●● 5+ 短聲：疑問／危險警告！</text>
          <line x1="298" y1="148" x2="530" y2="148" stroke="rgba(110,195,224,0.2)"/>
          <text x="298" y="168" fill="#2ee6a6" font-size="10.5" font-weight="bold">霧中帆船（每2分）：▬ ● ● (1長2短)</text>
          <text x="298" y="188" fill="#8eb0c2" font-size="10">霧中動力船（每2分）：▬ (1長聲)</text>
        </svg>`;

    case '103-05':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="海陸風循環與VHF16緊急呼叫分級圖解">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Sea vs Land Breeze -->
          <rect x="16" y="18" width="290" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(56,214,245,0.28)"/>
          <text x="161" y="38" text-anchor="middle" fill="#38d6f5" font-size="11" font-weight="bold">日間海風 vs 夜間陸風</text>
          <!-- Day -->
          <rect x="28" y="50" width="128" height="136" rx="6" fill="rgba(255,180,67,0.08)"/>
          <text x="92" y="68" text-anchor="middle" fill="#ffb443" font-size="10.5" font-weight="bold">☀️ 白天：海風</text>
          <rect x="28" y="148" width="60" height="38" fill="#17496b"/>
          <rect x="88" y="140" width="68" height="46" fill="#4f4331"/>
          <text x="122" y="166" text-anchor="middle" fill="#ffb443" font-size="9.5">陸地熱↑</text>
          <path d="M40 132 L116 132" stroke="#38d6f5" stroke-width="2.5"/>
          <text x="76" y="124" text-anchor="middle" fill="#38d6f5" font-size="9.5">海 → 岸吹</text>
          <!-- Night -->
          <rect x="166" y="50" width="128" height="136" rx="6" fill="rgba(56,214,245,0.06)"/>
          <text x="230" y="68" text-anchor="middle" fill="#8eb0c2" font-size="10.5" font-weight="bold">🌙 夜間：陸風</text>
          <rect x="166" y="148" width="60" height="38" fill="#17496b"/>
          <rect x="226" y="140" width="68" height="46" fill="#2d3438"/>
          <text x="196" y="166" text-anchor="middle" fill="#38d6f5" font-size="9.5">海面暖↑</text>
          <path d="M268 132 L192 132" stroke="#8eb0c2" stroke-width="2.5"/>
          <text x="232" y="124" text-anchor="middle" fill="#edf6fb" font-size="9.5">岸 → 海吹</text>
          <!-- Right: VHF Priority -->
          <rect x="316" y="18" width="228" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,94,108,0.32)"/>
          <text x="430" y="38" text-anchor="middle" fill="#edf6fb" font-size="11" font-weight="bold">VHF Ch 16 三級呼叫優先序</text>
          <rect x="330" y="52" width="200" height="40" rx="6" fill="rgba(255,94,108,0.2)" stroke="#ff5e6c"/>
          <text x="340" y="69" fill="#ff5e6c" font-size="11" font-weight="bold">1. MAYDAY ×3（最高遇險）</text>
          <text x="340" y="84" fill="#edf6fb" font-size="9.5">進水、失火、人命迫切危險</text>
          <rect x="330" y="100" width="200" height="40" rx="6" fill="rgba(255,180,67,0.16)" stroke="#ffb443"/>
          <text x="340" y="117" fill="#ffb443" font-size="11" font-weight="bold">2. PAN-PAN ×3（緊急）</text>
          <text x="340" y="132" fill="#edf6fb" font-size="9.5">失動力漂流、醫療求助但未沉沒</text>
          <rect x="330" y="148" width="200" height="40" rx="6" fill="rgba(56,214,245,0.14)" stroke="#38d6f5"/>
          <text x="340" y="165" fill="#38d6f5" font-size="11" font-weight="bold">3. SECURITE ×3（安全）</text>
          <text x="340" y="180" fill="#edf6fb" font-size="9.5">浮標熄滅、航道障礙與強風警告</text>
        </svg>`;

    case '103-06':
      return `
        <svg viewBox="0 0 560 220" role="img" aria-label="主帆桁防止索與不對稱球帆內外繞路徑圖">
          <rect width="560" height="220" rx="8" fill="#04101b"/>
          <!-- Left: Boom Preventer -->
          <rect x="16" y="18" width="246" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(46,230,166,0.3)"/>
          <text x="139" y="38" text-anchor="middle" fill="#2ee6a6" font-size="11" font-weight="bold">順風防過帆：Boom Preventer</text>
          <path d="M139 58 Q156 105 153 166 L125 166 Q122 105 139 58Z" fill="#173854" stroke="#edf6fb"/>
          <line x1="139" y1="100" x2="78" y2="146" stroke="#ffb443" stroke-width="3.5"/>
          <line x1="78" y1="146" x2="136" y2="62" stroke="#2ee6a6" stroke-width="2.4" stroke-dasharray="5 3"/>
          <text x="58" y="100" fill="#2ee6a6" font-size="10">防止索拉到船首羊角</text>
          <text x="139" y="188" text-anchor="middle" fill="#ff5e6c" font-size="9.5">⚠️ 轉向 Jibe 前務必先解開！</text>
          <!-- Right: Spinnaker Hoist & Inside/Outside -->
          <rect x="274" y="18" width="270" height="184" rx="8" fill="rgba(14,34,52,0.85)" stroke="rgba(255,180,67,0.32)"/>
          <text x="409" y="38" text-anchor="middle" fill="#ffb443" font-size="11" font-weight="bold">不對稱球帆：升帆順序與內外繞</text>
          <path d="M409 102 Q390 132 391 174 H427 Q428 132 409 102Z" fill="#173854" stroke="#8eb0c2"/>
          <circle cx="409" cy="102" r="4" fill="#38d6f5"/><text x="418" y="106" fill="#38d6f5" font-size="9">前支索</text>
          <circle cx="409" cy="76" r="4" fill="#ff5e6c"/><text x="418" y="76" fill="#ff5e6c" font-size="9">球帆前緣</text>
          <path d="M336 154 Q409 36 482 154" fill="none" stroke="#ffb443" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="M336 154 C296 18 522 18 482 154" fill="none" stroke="#2ee6a6" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="314" y="168" fill="#ffb443" font-size="9.5">內繞(過前支索前)</text>
          <text x="444" y="168" fill="#2ee6a6" font-size="9.5">外繞(過球帆前)</text>
          <text x="409" y="192" text-anchor="middle" fill="#edf6fb" font-size="9.5">升帆：1.Tack → 2.Head → 3.Clew</text>
        </svg>`;

    default:
      return '';
  }
}

/**
 * 6 interactive COLREGs collision-avoidance scenarios for the animated visual sandbox.
 */
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export const COLREGS_SCENARIOS = [
  {
    id: 'opposite',
    label: '① 異舷會船',
    title: '帆船對帆船：異舷受風（Port vs Starboard）',
    ruleRef: 'COLREGs Rule 12(a)(i)',
    answer: 'A',
    wind: true,
    overlay: null,
    boatA: { type: 'sail', boom: 1, tag: 'A 左舷受風' },
    boatB: { type: 'sail', boom: -1, tag: 'B 右舷受風' },
    summary: '船 A 主帆在右舷＝左舷受風；船 B 主帆在左舷＝右舷受風。左舷受風船（A）必須讓路，向右轉從船 B 船尾後方安全通過！',
    pathA: (t) => {
      if (t < 0.35) {
        const k = t / 0.35;
        return { x: lerp(105, 165, k), y: lerp(182, 134, k), deg: 50 };
      }
      const k = smoothstep((t - 0.35) / 0.65);
      return { x: lerp(165, 315, k), y: lerp(134, 152, k), deg: lerp(50, 96, k) };
    },
    pathB: (t) => ({ x: lerp(375, 175, t), y: lerp(182, 46, t), deg: -50 }),
  },
  {
    id: 'same',
    label: '② 同舷會船',
    title: '帆船對帆船：同舷受風（Windward vs Leeward）',
    ruleRef: 'COLREGs Rule 12(a)(ii)',
    answer: 'A',
    wind: true,
    overlay: null,
    boatA: { type: 'sail', boom: -1, tag: 'A 上風船' },
    boatB: { type: 'sail', boom: -1, tag: 'B 下風船' },
    summary: '兩船都在右舷受風（主帆皆在左舷）。船 A 位於較靠近真風的「上風側」，必須轉向迎風拉開距離，禮讓下風船 B 保持直航！',
    pathA: (t) => {
      if (t < 0.32) {
        const k = t / 0.32;
        return { x: lerp(90, 165, k), y: lerp(72, 88, k), deg: 102 };
      }
      const k = smoothstep((t - 0.32) / 0.68);
      return { x: lerp(165, 385, k), y: lerp(88, 56, k), deg: lerp(102, 74, k) };
    },
    pathB: (t) => ({ x: lerp(105, 395, t), y: lerp(154, 114, t), deg: 82 }),
  },
  {
    id: 'overtake',
    label: '③ 追越規則',
    title: '後船追越前船（帆船追越慢速動力船）',
    ruleRef: 'COLREGs Rule 13',
    answer: 'A',
    wind: false,
    overlay: 'stern-sector',
    boatA: { type: 'sail', boom: -1, tag: 'A 快速追越帆船' },
    boatB: { type: 'power', boom: 0, tag: 'B 前方慢速船' },
    summary: '船 A 從船 B 正橫後 22.5°（135° 尾燈扇區）內接近即屬追越！追越規則優先於船種特權，帆船 A 必須大幅繞開直航船 B。',
    pathA: (t) => {
      const x = lerp(65, 395, t);
      const sway = Math.sin(Math.PI * smoothstep(Math.max(0, (t - 0.1) / 0.85)));
      const y = 112 + sway * 58;
      const deg = 90 + Math.cos(Math.PI * smoothstep(Math.max(0, (t - 0.1) / 0.85))) * (t > 0.1 && t < 0.9 ? 28 : 0);
      return { x, y, deg };
    },
    pathB: (t) => ({ x: lerp(185, 315, t), y: 112, deg: 90 }),
  },
  {
    id: 'power_sail',
    label: '④ 動力讓帆船',
    title: '一般海上交會：動力船 vs 航行中帆船',
    ruleRef: 'COLREGs Rule 18(a)',
    answer: 'A',
    wind: true,
    overlay: null,
    boatA: { type: 'power', boom: 0, tag: 'A 動力快艇' },
    boatB: { type: 'sail', boom: -1, tag: 'B 航行帆船' },
    summary: '在開放水域且非追越狀況下，一般動力船 A 必須及早避讓僅靠風力航行的帆船 B，轉向從帆船 B 船尾後方通過！',
    pathA: (t) => {
      if (t < 0.35) {
        const k = t / 0.35;
        return { x: lerp(110, 172, k), y: lerp(182, 134, k), deg: 42 };
      }
      const k = smoothstep((t - 0.35) / 0.65);
      return { x: lerp(172, 340, k), y: lerp(134, 152, k), deg: lerp(42, 95, k) };
    },
    pathB: (t) => ({ x: lerp(380, 115, t), y: lerp(146, 72, t), deg: -74 }),
  },
  {
    id: 'narrow',
    label: '⑤ 狹窄水道',
    title: '狹窄水道例外：帆船 vs 大型商船',
    ruleRef: 'COLREGs Rule 9(b)',
    answer: 'A',
    wind: true,
    overlay: 'channel',
    boatA: { type: 'sail', boom: 1, tag: 'A 小型帆船' },
    boatB: { type: 'cargo', boom: 0, tag: 'B 大型貨輪' },
    summary: '帆船特權在此有重要例外！長度小於 20 公尺的帆船 A 絕不可妨礙僅能在狹窄水道內安全行駛的大型商船 B，帆船應提前轉向等待通過。',
    pathA: (t) => {
      if (t < 0.32) {
        const k = t / 0.32;
        return { x: lerp(235, 240, k), y: lerp(192, 156, k), deg: 12 };
      }
      const k = smoothstep((t - 0.32) / 0.68);
      return { x: lerp(240, 355, k), y: lerp(156, 178, k), deg: lerp(12, 108, k) };
    },
    pathB: (t) => ({ x: lerp(75, 415, t), y: 108, deg: 90 }),
  },
  {
    id: 'headon_motor',
    label: '⑥ 動力對遇',
    title: '兩艘動力船（或開引擎帆船）正對迎面交會',
    ruleRef: 'COLREGs Rule 14',
    answer: 'both',
    wind: false,
    overlay: null,
    boatA: { type: 'power', boom: 0, tag: 'A 動力船' },
    boatB: { type: 'power', boom: 0, tag: 'B 動力船' },
    summary: '當兩艘動力船（包含開引擎航行的帆船）迎面正對相遇時，雙方都是讓路船！兩船都必須「向右轉向（Alter course to Starboard）」，以左舷對左舷交錯通過。',
    pathA: (t) => {
      const k = smoothstep(t);
      return { x: lerp(85, 385, t), y: 112 + Math.sin(Math.PI * k) * 34, deg: 90 + Math.cos(Math.PI * k) * 20 };
    },
    pathB: (t) => {
      const k = smoothstep(t);
      return { x: lerp(395, 95, t), y: 112 - Math.sin(Math.PI * k) * 34, deg: -90 + Math.cos(Math.PI * k) * 20 };
    },
  },
];
