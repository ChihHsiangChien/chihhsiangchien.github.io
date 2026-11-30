// =============================================================================
// Coastal Passage / Long-Distance Voyage Challenge Engine
// Pure Three.js floating-origin world builder + passage physics & scoring
// World convention: -Z = North (0°), +X = East (90°), +Z = South (180°), -X = West (270°)
// =============================================================================

import { DEG2RAD, clamp, wrap360, wrap180 } from './sailing-physics.js';

export const UNITS_PER_NM = 280;
export const VISUAL_SPEED_SCALE = 0.78;
export const BASE_TIME_SCALE = 1;

export const VOYAGE_ROUTES = {
  beginner_practice: {
    id: 'beginner_practice',
    code: 'ROUTE 00 · 新手',
    title: '新手試航與首次操舵',
    subtitle: 'Beginner Beam-Reach & Tack Practice',
    difficulty: '初心者 · 無暗礁寬闊航道',
    distanceNm: 0.75,
    windFrom: 270,
    windSpeed: 10,
    startHeading: 0,
    parSec: 75,
    skills: ['穩定操舵直航', '寬闊浮標門通過', '首次迎風轉向 Tack'],
    summary: '專為零基礎新手設計的 10 節側風寬闊水域！全程無任何暗礁與淺灘，只需依循大型浮標門練習左右操舵，並可嘗試第一次安全 Tack 換舷進港。',
    waypoints: [
      { id: 'WP1', label: '寬闊練習門一', x: 15, z: -85, radius: 34 },
      { id: 'WP2', label: '轉向練習浮標', x: 75, z: -155, radius: 34 },
      { id: 'FIN', label: '新手安全港門', x: 15, z: -225, radius: 38, isFinish: true }
    ],
    islands: []
  },
  upwind_beat: {
    id: 'upwind_beat',
    code: 'ROUTE 01 · 基礎',
    title: '逆風折帆燈塔線',
    subtitle: 'Upwind Beat & Tack Timing',
    difficulty: '入門 · 逆風搶風航行',
    distanceNm: 1.0,
    windFrom: 0,
    windSpeed: 14,
    startHeading: 42,
    parSec: 90,
    skills: ['逆風搶風 Close-Hauled', '迎風轉向 Tacking', 'VMG 航向取捨'],
    summary: '頂著北風逆風搶上兩個浮標門並抵達北港燈塔。直衝航海禁區會失速，需把握約 ±42° 搶風角分段折帆，同時避開航道兩側暗礁。',
    waypoints: [
      { id: 'WP1', label: '東側導航浮標', x: 95, z: -95, radius: 22 },
      { id: 'WP2', label: '北礁門燈浮標', x: -5, z: -210, radius: 22 },
      { id: 'FIN', label: '北港燈塔終點', x: 0, z: -295, radius: 26, isFinish: true }
    ],
    islands: [
      { name: '西礁淺灘', x: -72, z: -105, r: 28 },
      { name: '東岬岩礁', x: 135, z: -185, r: 30 }
    ]
  },
  archipelago: {
    id: 'archipelago',
    code: 'ROUTE 02 · 進階',
    title: '群島避礁繞標賽',
    subtitle: 'Island Slalom & Apparent Wind',
    difficulty: '進階 · 群島水道操舵',
    distanceNm: 1.45,
    windFrom: 285,
    windSpeed: 16,
    startHeading: 20,
    parSec: 115,
    skills: ['海峽水道操舵', '橫風/側順風換檔', '水深與暗礁警戒'],
    summary: '穿梭於青嶼與月眉暗礁構成的 S 形群島海峽。依海圖航跡精準切過狹窄水道，隨時因應航向變化調整主帆與前帆角度以維持最高航速。',
    waypoints: [
      { id: 'WP1', label: '青嶼西標', x: -75, z: -115, radius: 22 },
      { id: 'WP2', label: '月眉海峽東標', x: 105, z: -230, radius: 22 },
      { id: 'FIN', label: '雙子島避風港', x: 15, z: -365, radius: 26, isFinish: true }
    ],
    islands: [
      { name: '青嶼主島', x: 25, z: -125, r: 38, lighthouse: true },
      { name: '月眉暗礁', x: -45, z: -240, r: 34 },
      { name: '燈塔嶼', x: 125, z: -325, r: 36 }
    ]
  },
  coastal_squall: {
    id: 'coastal_squall',
    code: 'ROUTE 03 · 挑戰',
    title: '颮線與風向突變',
    subtitle: 'Squall Gusts & Cold Front Shift',
    difficulty: '挑戰 · 強陣風與鋒面過境',
    distanceNm: 1.5,
    windFrom: 315,
    windSpeed: 15,
    startHeading: 35,
    parSec: 120,
    skills: ['鋒面風向突變', '颮線陣風釋帆控傾', '長距離航跡修正'],
    summary: '繞過第一座氣象浮標後冷鋒過境，風向將由 NW (315°) 急轉至 NNE (025°)；進入颮線雲帶時陣風驟升至 26 kt，需適時大釋主帆避免過度側傾失舵！',
    waypoints: [
      { id: 'WP1', label: '外海氣象浮標', x: 115, z: -110, radius: 22 },
      { id: 'WP2', label: '鋒面轉向浮標', x: 85, z: -270, radius: 22 },
      { id: 'FIN', label: '南灣港防波堤', x: -55, z: -390, radius: 26, isFinish: true }
    ],
    islands: [
      { name: '黑石礁', x: -20, z: -185, r: 32 },
      { name: '防波堤北礁', x: -115, z: -345, r: 34, lighthouse: true }
    ],
    windShift: {
      afterWp: 1,
      toWindFrom: 25,
      label: '冷鋒過境 · 風向急轉 025° (NNE)'
    },
    squall: {
      x: 90,
      z: -215,
      r: 78,
      gustSpeed: 26,
      gustShift: 18,
      label: '颮線強陣風區 · 注意側傾並適時釋帆'
    }
  },
  downwind_spinnaker: {
    id: 'downwind_spinnaker',
    code: 'ROUTE 04 · 進階',
    title: '順風球帆海峽衝刺',
    subtitle: 'Downwind Jibe & Spinnaker Run',
    difficulty: '進階 · 順風換舷與球帆',
    distanceNm: 1.35,
    windFrom: 185,
    windSpeed: 14,
    startHeading: 335,
    parSec: 100,
    skills: ['側順風之字推進', '實戰 Jibe 換舷', '不對稱球帆加速'],
    summary: '順風穿越海峽水道！正順風 180° 前帆易被主帆遮風，建議走約 135°–145° 側順風「之字形」並搭配實戰 Jibe 與球帆衝刺進港。',
    waypoints: [
      { id: 'WP1', label: '南口導航標', x: -95, z: -115, radius: 24 },
      { id: 'WP2', label: '海峽東轉折標', x: 100, z: -235, radius: 24 },
      { id: 'FIN', label: '北灣遊艇港', x: -10, z: -345, radius: 28, isFinish: true }
    ],
    islands: [
      { name: '中洲沙洲', x: 5, z: -145, r: 30 },
      { name: '東礁淺灘', x: 145, z: -155, r: 28 },
      { name: '西岬岩島', x: -95, z: -270, r: 32, lighthouse: true }
    ]
  },
  double_front_slalom: {
    id: 'double_front_slalom',
    code: 'ROUTE 05 · 挑戰',
    title: '雙重鋒面群島穿礁',
    subtitle: 'Multi-Shift Coastal Navigation',
    difficulty: '挑戰 · 鋒面轉向與狹窄水道',
    distanceNm: 1.75,
    windFrom: 240,
    windSpeed: 17,
    startHeading: 15,
    parSec: 135,
    skills: ['狹窄群島避礁', '鋒面風向劇變應變', '強風調帆控傾'],
    summary: '穿梭於四座礁岩島嶼構成的曲折水道。繞過 WP1 後冷鋒轉北並伴隨海峽颮線，考驗海圖判讀、即時調帆與果斷換舷。',
    waypoints: [
      { id: 'WP1', label: '西南角浮標', x: -85, z: -110, radius: 22 },
      { id: 'WP2', label: '中央水道門', x: 75, z: -215, radius: 22 },
      { id: 'WP3', label: '北礁迴轉標', x: -45, z: -335, radius: 22 },
      { id: 'FIN', label: '東港燈塔終點', x: 75, z: -435, radius: 28, isFinish: true }
    ],
    islands: [
      { name: '南礁', x: 20, z: -115, r: 32 },
      { name: '西門島', x: -110, z: -230, r: 36, lighthouse: true },
      { name: '中礁暗灘', x: 15, z: -285, r: 28 },
      { name: '北角岩嶼', x: 115, z: -340, r: 35 }
    ],
    windShift: {
      afterWp: 1,
      toWindFrom: 350,
      label: '鋒面過境 · 風向急轉 NNW (350°)'
    },
    squall: {
      x: 25,
      z: -255,
      r: 72,
      gustSpeed: 25,
      gustShift: 15,
      label: '海峽颮線陣風帶 · 注意側傾與暗礁'
    }
  },
  gale_endurance: {
    id: 'gale_endurance',
    code: 'ROUTE 06 · MASTER',
    title: '環島耐力與暴風試煉',
    subtitle: 'Heavy Weather Offshore Endurance',
    difficulty: '大師 · 21 kt 強風遠航',
    distanceNm: 2.1,
    windFrom: 45,
    windSpeed: 21,
    startHeading: 350,
    parSec: 155,
    skills: ['21–28 kt 強風操船', '一段／二段縮帆決策', '長距離四標耐力'],
    summary: '頂著東北季風 21 kt 強風與 28 kt 狂風颮線的長距離耐力賽！適時啟用一段或二段縮帆並加大帆頂扭轉，穩住舵效繞過四個外海浮標。',
    waypoints: [
      { id: 'WP1', label: '東外海燈浮標', x: 115, z: -105, radius: 24 },
      { id: 'WP2', label: '東北風場浮標', x: 145, z: -260, radius: 24 },
      { id: 'WP3', label: '西北礁門浮標', x: -40, z: -375, radius: 24 },
      { id: 'FIN', label: '深水避風終點港', x: -120, z: -490, radius: 30, isFinish: true }
    ],
    islands: [
      { name: '東礁群', x: 20, z: -150, r: 34 },
      { name: '北外礁', x: 65, z: -305, r: 38, lighthouse: true },
      { name: '西淺灘', x: -135, z: -290, r: 34 },
      { name: '港門岩', x: -35, z: -460, r: 30 }
    ],
    windShift: {
      afterWp: 2,
      toWindFrom: 15,
      label: '強冷鋒南壓 · 風向轉 NNE (015°)'
    },
    squall: {
      x: 85,
      z: -275,
      r: 85,
      gustSpeed: 28,
      gustShift: -18,
      label: '暴風颮線區 (28 kt) · 建議立即縮帆！'
    }
  }
};

export const VOYAGE_ROUTE_LIST = [
  VOYAGE_ROUTES.beginner_practice,
  VOYAGE_ROUTES.upwind_beat,
  VOYAGE_ROUTES.archipelago,
  VOYAGE_ROUTES.coastal_squall,
  VOYAGE_ROUTES.downwind_spinnaker,
  VOYAGE_ROUTES.double_front_slalom,
  VOYAGE_ROUTES.gale_endurance
];

// Standalone RC Pool Relay route (separate from open-water 遠航挑戰 routes)
export const RC_POOL_ROUTE = {
  id: 'rc_pool_relay',
  code: 'POOL · 接力賽',
  title: '遙控帆船繞標接力賽',
  subtitle: 'RC Pool Relay · 5-Lap CCW Challenge',
  difficulty: '競技 · 方形水池 5 圈計時',
  distanceNm: 1.6,
  windFrom: 345,
  windSpeed: 12,
  startHeading: 310,
  startPos: { x: 38, z: -34 },
  parSec: 110,
  isPoolArena: true,
  poolHalfSize: 70,
  centerBuoyRadius: 9,
  totalLaps: 5,
  maxSingleTurnDeg: 105,
  skills: ['四象限逆時針繞標', '貼壁與中心標避讓', '圓弧控舵防轉向過度'],
  summary: '在標準方形水池中進行 5 圈逆時針 (Q1→Q2→Q3→Q4) 繞標計時賽！固定來自 Q1/Q2 的單向風，觸碰池壁、中央浮標或單次轉向過度 (>90°) 將受罰並退回前一象限安全入口。',
  waypoints: [
    { id: 'Q2', label: 'Q2 西北象限標', x: -36, z: -36, radius: 28, quadrant: 1 },
    { id: 'Q3', label: 'Q3 西南象限標', x: -36, z: 36, radius: 28, quadrant: 2 },
    { id: 'Q4', label: 'Q4 東南象限標', x: 36, z: 36, radius: 28, quadrant: 3 },
    { id: 'Q1', label: 'Q1 起終點門', x: 36, z: -36, radius: 28, quadrant: 0, isFinish: true }
  ],
  islands: []
};

export const POOL_ROUTES = {
  rc_pool_relay: RC_POOL_ROUTE
};

// =============================================================================
// 船長實驗室 A–E (Captain's Labs Presets for Pool & Maneuver Experiments)
// =============================================================================
export const CAPTAIN_LABS = [
  {
    id: 'lab_a',
    code: 'LAB A',
    title: '起跑位選擇（上風 vs 下風）',
    subtitle: 'Windward vs Leeward Start',
    description: '單船對比「上風有利端」與「下風落後端」兩種起跑位置：觀察哪一側能搶先取得乾淨風道並以最短時間繞過 Q2 第一標。',
    routeId: 'rc_pool_relay',
    startPos: { x: 48, z: -20 },
    startHeading: 320,
    windFrom: 345,
    windSpeed: 12,
    autoTrim: true,
    fixedMain: null,
    fixedJib: null,
    sailLocked: false,
    resetMode: 'backed_up',
    rudderBrakeDemo: false,
    roundingGuide: null,
    variants: [
      {
        id: 'windward',
        label: '上風有利端',
        startPos: { x: 48, z: -20 },
        startHeading: 320,
        tip: '實驗 A [上風有利端]：從 Q1 上風側起跑，高度佔優，可順暢切過 Q2 第一標！（再點一次 LAB A 切換「下風端」對比）'
      },
      {
        id: 'leeward',
        label: '下風落後端',
        startPos: { x: 24, z: -48 },
        startHeading: 300,
        tip: '實驗 A [下風落後端]：從貼近中心標的下風側起跑，空間受限且易撞標，體會起跑選位的劣勢！（再點一次 LAB A 切回「上風端」）'
      }
    ],
    tip: '實驗 A [上風有利端]：從 Q1 上風側起跑，高度佔優，可順暢切過 Q2 第一標！（再點一次 LAB A 切換「下風端」對比）'
  },
  {
    id: 'lab_b',
    code: 'LAB B',
    title: '懶人定角 45° 只控舵',
    subtitle: 'Fixed 45° Sail, Steering Only',
    description: '將主帆與前帆固定在 45° 萬用折衷角，關閉自動調帆，專心練習只靠舵柄完成四象限繞標。',
    routeId: 'rc_pool_relay',
    startPos: { x: 38, z: -34 },
    startHeading: 305,
    windFrom: 345,
    windSpeed: 12,
    autoTrim: false,
    fixedMain: 45,
    fixedJib: 45,
    sailLocked: true,
    resetMode: 'backed_up',
    rudderBrakeDemo: false,
    roundingGuide: null,
    tip: '實驗 B：帆角已鎖定在 45°！雙手專注控舵，體會單靠航向變化也能完成整圈繞標。'
  },
  {
    id: 'lab_c',
    code: 'LAB C',
    title: '舵的煞車效應',
    subtitle: 'Rudder Braking Test',
    description: '在高速橫風航行時比較「猛打滿舵」與「小幅修舵」的船速變化，觀察大舵角造成的顯著減速阻力。',
    routeId: 'rc_pool_relay',
    startPos: { x: 42, z: -42 },
    startHeading: 265,
    windFrom: 345,
    windSpeed: 14,
    autoTrim: true,
    fixedMain: null,
    fixedJib: null,
    sailLocked: false,
    resetMode: 'backed_up',
    rudderBrakeDemo: true,
    roundingGuide: null,
    tip: '實驗 C：觀察船速表！連續大角度壓舵會像踩煞車一樣拖慢船速，微調舵角才能保住動能。'
  },
  {
    id: 'lab_d',
    code: 'LAB D',
    title: '直角轉彎 vs 圓弧繞標',
    subtitle: 'Square vs Arc Rounding',
    description: '對比急轉 90° 的直角折線與順暢的大圓弧繞標軌跡，體會圓弧過彎如何兼顧速度並避免轉向過度罰則。',
    routeId: 'rc_pool_relay',
    startPos: { x: 44, z: -18 },
    startHeading: 350,
    windFrom: 345,
    windSpeed: 12,
    autoTrim: true,
    fixedMain: null,
    fixedJib: null,
    sailLocked: false,
    resetMode: 'backed_up',
    rudderBrakeDemo: false,
    roundingGuide: 'arc',
    tip: '實驗 D：提早用大圓弧繞過中央浮標！急轉超過 90° 不只掉速，還會觸發水池過舵罰則。'
  },
  {
    id: 'lab_e',
    code: 'LAB E',
    title: '貼邊復活 vs 退後助跑',
    subtitle: 'Boundary vs Backed-Up Reset',
    description: '刻意靠近池壁或浮標觸發重置，切換比較「退後助跑」與「貼邊復活」兩種重置位置對重新加速的影響。',
    routeId: 'rc_pool_relay',
    startPos: { x: 56, z: -56 },
    startHeading: 315,
    windFrom: 345,
    windSpeed: 12,
    autoTrim: true,
    fixedMain: null,
    fixedJib: null,
    sailLocked: false,
    resetMode: 'backed_up',
    rudderBrakeDemo: false,
    roundingGuide: null,
    variants: [
      {
        id: 'backed_up',
        label: '退後助跑模式',
        startPos: { x: 56, z: -56 },
        startHeading: 315,
        resetMode: 'backed_up',
        tip: '實驗 E [退後助跑]：觸壁後會退回前一象限安全通道，保留充足助跑空間！（再點一次 LAB E 切換「貼邊復活」）'
      },
      {
        id: 'boundary',
        label: '貼邊復活模式',
        startPos: { x: 56, z: -56 },
        startHeading: 315,
        resetMode: 'boundary',
        tip: '實驗 E [貼邊復活]：觸壁後在牆角附近復活，角度受限且容易再次觸壁！（再點一次 LAB E 切回「退後助跑」）'
      }
    ],
    tip: '實驗 E [退後助跑]：觸壁後會退回前一象限安全通道，保留充足助跑空間！（再點一次 LAB E 切換「貼邊復活」）'
  }
];

export const CAPTAIN_LAB_MAP = Object.fromEntries(CAPTAIN_LABS.map((lab) => [lab.id, lab]));

if (typeof window !== 'undefined') {
  window.CAPTAIN_LABS = CAPTAIN_LABS;
  window.CAPTAIN_LAB_MAP = CAPTAIN_LAB_MAP;
  window.RC_POOL_ROUTE = RC_POOL_ROUTE;
  window.POOL_ROUTES = POOL_ROUTES;
}

export function getVoyageRoute(routeId) {
  return VOYAGE_ROUTES[routeId] || POOL_ROUTES[routeId] || null;
}

export function createVoyageSession(routeId, options = {}) {
  const route = VOYAGE_ROUTES[routeId] || POOL_ROUTES[routeId] || VOYAGE_ROUTES.upwind_beat;
  const startX = options.startPos?.x ?? route.startPos?.x ?? 0;
  const startZ = options.startPos?.z ?? route.startPos?.z ?? 0;
  const session = {
    routeId: route.id,
    route,
    labId: options.labId || null,
    active: true,
    finished: false,
    x: startX,
    z: startZ,
    wpIndex: 0,
    elapsedSec: 0,
    distanceUnits: 0,
    timeScale: 1,
    groundings: 0,
    groundingCooldown: 0,
    inSquall: false,
    windShiftTriggered: false,
    peakSpeed: 0,
    peakHeel: 0,
    tacksCount: 0,
    _lastWindSide: 0,
    trail: [{ x: startX, z: startZ }],
    lastTrailX: startX,
    lastTrailZ: startZ
  };
  if (route.isPoolArena) {
    session.rcPool = {
      lap: 1,
      totalLaps: route.totalLaps || 5,
      quadrant: 0,
      penalties: 0,
      resetMode: options.resetMode || 'backed_up',
      lastHeading: options.startHeading ?? route.startHeading ?? 310,
      maneuverTurnAccum: 0,
      lastTurnSign: 0,
      straightTimer: 0,
      penaltyCooldown: 0
    };
  }
  return session;
}

const RC_POOL_SAFE_ENTRIES = {
  backed_up: [
    { x: 40, z: -20, heading: 315, label: 'Q1 安全助跑點' },
    { x: -20, z: -40, heading: 225, label: 'Q2 安全助跑點' },
    { x: -40, z: 20, heading: 135, label: 'Q3 安全助跑點' },
    { x: 20, z: 40, heading: 45, label: 'Q4 安全助跑點' }
  ],
  boundary: [
    { x: 56, z: -56, heading: 300, label: 'Q1 貼邊復活點' },
    { x: -56, z: -56, heading: 210, label: 'Q2 貼邊復活點' },
    { x: -56, z: 56, heading: 120, label: 'Q3 貼邊復活點' },
    { x: 56, z: 56, heading: 30, label: 'Q4 貼邊復活點' }
  ]
};

export function computeVoyageStars(session) {
  if (!session || !session.finished) return 0;
  const par = session.route.parSec;
  if (session.groundings === 0 && session.elapsedSec <= par * 1.15) return 3;
  if (session.groundings <= 1 && session.elapsedSec <= par * 1.65) return 2;
  return 1;
}

export function stepVoyagePhysics(session, state, dt) {
  const route = session.route;
  if (!session.active || session.finished) {
    const wp = route.waypoints[Math.min(session.wpIndex, route.waypoints.length - 1)];
    const dx = wp.x - session.x;
    const dz = wp.z - session.z;
    return {
      dUnits: 0,
      roundedWp: null,
      grounded: null,
      finished: session.finished,
      inSquall: session.inSquall,
      windShiftNow: false,
      targetWindFrom: route.windFrom,
      targetWindSpeed: route.windSpeed,
      distToWpNm: Math.hypot(dx, dz) / UNITS_PER_NM,
      bearingDeg: wrap360(Math.atan2(dx, -dz) * 180 / Math.PI)
    };
  }

  const effectiveDt = clamp(dt, 0, 0.1) * session.timeScale;
  session.elapsedSec += effectiveDt;
  if (session.groundingCooldown > 0) {
    session.groundingCooldown = Math.max(0, session.groundingCooldown - dt);
  }

  // Advance boat in world frame (-Z = North 0°, +X = East 90°)
  const hRad = state.heading * DEG2RAD;
  const fwdX = Math.sin(hRad);
  const fwdZ = -Math.cos(hRad);
  const dUnits = Math.max(0, state.speed) * VISUAL_SPEED_SCALE * effectiveDt;

  session.x += fwdX * dUnits;
  session.z += fwdZ * dUnits;
  session.distanceUnits += dUnits;

  // Record telemetry stats & detect tack/gybe flips
  if (state.speed > session.peakSpeed) session.peakSpeed = state.speed;
  const absHeel = Math.abs(state.heel || 0);
  if (absHeel > session.peakHeel) session.peakHeel = absHeel;

  const relWind = wrap180(state.windFrom - state.heading);
  const side = relWind > 8 ? 1 : relWind < -8 ? -1 : 0;
  if (side !== 0) {
    if (session._lastWindSide !== 0 && side !== session._lastWindSide) {
      session.tacksCount += 1;
    }
    session._lastWindSide = side;
  }

  // Shoal / island grounding detection with pushback + 3s cooldown
  let grounded = null;
  const boatRadius = 7;
  for (let i = 0; i < route.islands.length; i++) {
    const isl = route.islands[i];
    const dx = session.x - isl.x;
    const dz = session.z - isl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = isl.r + boatRadius;
    if (dist < minDist) {
      const safeDist = Math.max(0.001, dist);
      const nx = dx / safeDist;
      const nz = dz / safeDist;
      session.x = isl.x + nx * (minDist + 2.5);
      session.z = isl.z + nz * (minDist + 2.5);
      if (session.groundingCooldown <= 0) {
        session.groundings += 1;
        session.groundingCooldown = 3.0;
        grounded = isl;
      }
    }
  }

  // Append breadcrumb trail point every 9 world units (capped at 180 points)
  if (Math.hypot(session.x - session.lastTrailX, session.z - session.lastTrailZ) >= 9) {
    session.trail.push({ x: session.x, z: session.z });
    session.lastTrailX = session.x;
    session.lastTrailZ = session.z;
    if (session.trail.length > 180) {
      session.trail.splice(1, 1);
    }
  }

  // Check waypoint rounding (and 5-lap RC pool quadrant progression)
  let roundedWp = null;
  let windShiftNow = false;
  let lapCompleted = false;
  let penaltyNotice = null;
  let labFeedback = null;

  if (route.isPoolArena && session.rcPool) {
    const rc = session.rcPool;
    if (rc.penaltyCooldown > 0) {
      rc.penaltyCooldown = Math.max(0, rc.penaltyCooldown - dt);
    }

    // Track single-maneuver turn accumulation for >90° oversteer rule
    const dHeading = wrap180(state.heading - rc.lastHeading);
    rc.lastHeading = state.heading;
    const turnRate = Math.abs(dHeading) / Math.max(effectiveDt, 0.001);
    if (Math.abs(dHeading) > 0.15 && turnRate > 4) {
      const sign = Math.sign(dHeading);
      if (rc.lastTurnSign !== 0 && sign !== rc.lastTurnSign) {
        rc.maneuverTurnAccum = 0;
      }
      rc.lastTurnSign = sign;
      rc.maneuverTurnAccum += Math.abs(dHeading);
      rc.straightTimer = 0;
    } else {
      rc.straightTimer += effectiveDt;
      if (rc.straightTimer >= 0.55) {
        rc.maneuverTurnAccum = 0;
        rc.lastTurnSign = 0;
      }
    }

    // Check pool arena rule violations: wall hit, center buoy hit, or >90° oversteer
    const half = route.poolHalfSize || 70;
    const wallMargin = 5.5;
    const centerBuoyMin = (route.centerBuoyRadius || 9) + 5;
    const maxTurn = route.maxSingleTurnDeg || 105;

    let violation = null;
    if (Math.abs(session.x) >= half - wallMargin || Math.abs(session.z) >= half - wallMargin) {
      violation = { reason: 'wall', label: '觸碰水池邊壁！' };
    } else if (Math.hypot(session.x, session.z) <= centerBuoyMin) {
      violation = { reason: 'center_buoy', label: '碰撞中央圓柱浮標！' };
    } else if (rc.maneuverTurnAccum > maxTurn) {
      violation = { reason: 'oversteer', label: '單次轉向過度 (>90°)！' };
    }

    if (violation && rc.penaltyCooldown <= 0) {
      rc.penalties += 1;
      session.groundings += 1;
      rc.penaltyCooldown = 2.0;
      rc.maneuverTurnAccum = 0;
      rc.lastTurnSign = 0;
      const modeList = RC_POOL_SAFE_ENTRIES[rc.resetMode] || RC_POOL_SAFE_ENTRIES.backed_up;
      const entry = modeList[session.wpIndex % modeList.length];
      session.x = entry.x;
      session.z = entry.z;
      rc.lastHeading = entry.heading;
      penaltyNotice = {
        reason: violation.reason,
        message: `犯規：${violation.label} 已重置至${entry.label}（罰則 +1）`,
        resetX: entry.x,
        resetZ: entry.z,
        resetHeading: entry.heading,
        penalties: rc.penalties
      };
    }

    // Check quadrant waypoint rounding (Q2 -> Q3 -> Q4 -> Q1)
    const targetWp = route.waypoints[session.wpIndex];
    if (targetWp && !penaltyNotice) {
      const dWp = Math.hypot(targetWp.x - session.x, targetWp.z - session.z);
      if (dWp <= targetWp.radius) {
        roundedWp = targetWp;
        rc.quadrant = targetWp.quadrant;
        if (session.labId === 'lab_a' && rc.lap === 1 && session.wpIndex === 0) {
          session.labFirstBuoySec = session.elapsedSec;
          labFeedback = `LAB A 抵達第一標 Q2 耗時 ${session.elapsedSec.toFixed(1)}s（船速 ${state.speed.toFixed(1)} kn）`;
        } else if (session.labId === 'lab_d') {
          labFeedback = `LAB D 過標 ${targetWp.id} 保持船速 ${state.speed.toFixed(1)} kn（單次轉角 ${Math.round(rc.maneuverTurnAccum)}°）`;
        }
        session.wpIndex += 1;
        if (session.wpIndex >= route.waypoints.length) {
          if (rc.lap < rc.totalLaps) {
            rc.lap += 1;
            session.wpIndex = 0;
            lapCompleted = true;
          } else {
            lapCompleted = true;
            session.finished = true;
            session.active = false;
          }
        }
      }
    }
  } else {
    let targetWp = route.waypoints[session.wpIndex];
    if (targetWp) {
      const dWp = Math.hypot(targetWp.x - session.x, targetWp.z - session.z);
      if (dWp <= targetWp.radius) {
        roundedWp = targetWp;
        session.wpIndex += 1;
        if (route.windShift && !session.windShiftTriggered && session.wpIndex >= route.windShift.afterWp) {
          session.windShiftTriggered = true;
          windShiftNow = true;
        }
        if (session.wpIndex >= route.waypoints.length) {
          session.finished = true;
          session.active = false;
        }
      }
    }
  }

  // Dynamic weather: wind shift + squall cell
  let targetWindFrom = session.windShiftTriggered && route.windShift
    ? route.windShift.toWindFrom
    : route.windFrom;
  let targetWindSpeed = route.windSpeed;

  let insideSquall = false;
  if (route.squall) {
    const dSq = Math.hypot(session.x - route.squall.x, session.z - route.squall.z);
    if (dSq <= route.squall.r) {
      insideSquall = true;
      const falloff = 1 - (dSq / route.squall.r) * 0.35;
      targetWindSpeed = route.windSpeed + (route.squall.gustSpeed - route.windSpeed) * falloff;
      targetWindFrom = wrap360(targetWindFrom + (route.squall.gustShift || 0));
    }
  }
  const squallEntered = insideSquall && !session.inSquall;
  session.inSquall = insideSquall;

  const activeWp = route.waypoints[Math.min(session.wpIndex, route.waypoints.length - 1)];
  const bdx = activeWp.x - session.x;
  const bdz = activeWp.z - session.z;

  const result = {
    dUnits,
    roundedWp,
    grounded,
    penaltyNotice,
    labFeedback,
    lapCompleted,
    lapNumber: session.rcPool ? session.rcPool.lap : null,
    totalLaps: session.rcPool ? session.rcPool.totalLaps : null,
    quadrant: session.rcPool ? session.rcPool.quadrant : null,
    finished: session.finished,
    inSquall: insideSquall,
    squallEntered,
    windShiftNow,
    targetWindFrom,
    targetWindSpeed,
    distToWpNm: Math.hypot(bdx, bdz) / UNITS_PER_NM,
    bearingDeg: wrap360(Math.atan2(bdx, -bdz) * 180 / Math.PI)
  };

  if (session.finished) {
    result.summaryStats = {
      elapsedSec: session.elapsedSec,
      distanceNm: session.distanceUnits / UNITS_PER_NM,
      groundings: session.groundings,
      peakSpeed: session.peakSpeed,
      peakHeel: session.peakHeel,
      tacksCount: session.tacksCount,
      stars: computeVoyageStars(session)
    };
  }

  return result;
}

// =============================================================================
// 3D World Builder (Buoys, Islands, Shoals, Lighthouse, Squall Cloud)
// =============================================================================
export function buildVoyageWorld(THREE, routeOrId) {
  const route = typeof routeOrId === 'string'
    ? (VOYAGE_ROUTES[routeOrId] || POOL_ROUTES[routeOrId] || VOYAGE_ROUTES.upwind_beat)
    : routeOrId;
  const group = new THREE.Group();
  group.name = 'voyageWorld';
  const markMeshes = [];

  // RC Pool Arena: square pool walls, quadrant dividers, and central cylindrical buoy
  if (route.isPoolArena) {
    const half = route.poolHalfSize || 70;
    const span = half * 2;
    const wallThick = 1.8;
    const wallHeight = 2.6;
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1d4d6b,
      roughness: 0.45,
      metalness: 0.25
    });
    const wallTrimMat = new THREE.MeshBasicMaterial({
      color: 0x38d6f5,
      transparent: true,
      opacity: 0.72
    });
    const nsWallGeo = new THREE.BoxGeometry(span + wallThick, wallHeight, wallThick);
    const ewWallGeo = new THREE.BoxGeometry(wallThick, wallHeight, span + wallThick);
    const nsTrimGeo = new THREE.BoxGeometry(span + wallThick, 0.22, 0.35);
    const ewTrimGeo = new THREE.BoxGeometry(0.35, 0.22, span + wallThick);

    [
      { x: 0, z: -half, geo: nsWallGeo, trim: nsTrimGeo },
      { x: 0, z: half, geo: nsWallGeo, trim: nsTrimGeo },
      { x: -half, z: 0, geo: ewWallGeo, trim: ewTrimGeo },
      { x: half, z: 0, geo: ewWallGeo, trim: ewTrimGeo }
    ].forEach((w) => {
      const wall = new THREE.Mesh(w.geo, wallMat);
      wall.position.set(w.x, wallHeight * 0.35, w.z);
      const trim = new THREE.Mesh(w.trim, wallTrimMat);
      trim.position.set(w.x, wallHeight * 0.85 + 0.12, w.z);
      group.add(wall, trim);
    });

    // Quadrant divider lines (Q1 / Q2 / Q3 / Q4) on the water surface
    const divMat = new THREE.MeshBasicMaterial({
      color: 0x6ce5ff,
      transparent: true,
      opacity: 0.28
    });
    const xLine = new THREE.Mesh(new THREE.BoxGeometry(span - 2, 0.08, 0.35), divMat);
    xLine.position.y = 0.08;
    const zLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, span - 2), divMat);
    zLine.position.y = 0.08;
    group.add(xLine, zLine);

    // Central cylindrical buoy + hazard halo
    const cR = route.centerBuoyRadius || 9;
    const centerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(cR * 0.75, cR * 0.82, 5.2, 24),
      new THREE.MeshStandardMaterial({ color: 0xff5e6c, roughness: 0.38, metalness: 0.15 })
    );
    centerCyl.position.y = 2.2;
    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(cR * 0.78, cR * 0.78, 0.9, 24),
      new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.4 })
    );
    centerCap.position.y = 4.5;
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(cR + 3.5, cR + 5.0, 42),
      new THREE.MeshBasicMaterial({ color: 0xff5e6c, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.16;

    // Ideal smooth arc rounding guide ring around center buoy (R = 36)
    const arcGuideRing = new THREE.Mesh(
      new THREE.RingGeometry(35.3, 36.2, 64),
      new THREE.MeshBasicMaterial({ color: 0x2ee6a6, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
    );
    arcGuideRing.rotation.x = -Math.PI / 2;
    arcGuideRing.position.y = 0.12;

    // Q1 Start Line bar (from (20, -54) to (54, -20))
    const startLine = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.14, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x2ee6a6, transparent: true, opacity: 0.65 })
    );
    startLine.position.set(37, 0.15, -37);
    startLine.rotation.y = Math.PI / 4;

    group.add(centerCyl, centerCap, centerRing, arcGuideRing, startLine);
  }

  // Navigational buoys & finish marks
  const bodyGeo = new THREE.CylinderGeometry(1.15, 1.55, 2.2, 16);
  const coneGeo = new THREE.ConeGeometry(0.95, 2.1, 16);
  const beaconGeo = new THREE.SphereGeometry(0.55, 12, 10);
  const ringGeo = new THREE.TorusGeometry(4.2, 0.22, 8, 36);
  const finPoleGeo = new THREE.CylinderGeometry(1.4, 2.0, 9.5, 16);
  const finRingGeo = new THREE.TorusGeometry(6.5, 0.3, 8, 42);

  route.waypoints.forEach((wp, idx) => {
    const mark = new THREE.Group();
    mark.position.set(wp.x, 0, wp.z);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: wp.isFinish ? 0x2ee6a6 : 0xffb443,
      roughness: 0.42,
      metalness: 0.18
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: wp.isFinish ? 0x38d6f5 : 0xffdf7a,
      emissive: wp.isFinish ? 0x1990b8 : 0xb36a00,
      emissiveIntensity: 0.8,
      roughness: 0.25
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: wp.isFinish ? 0x2ee6a6 : 0xffb443,
      transparent: true,
      opacity: idx === 0 ? 0.85 : 0.22
    });

    if (wp.isFinish) {
      const base = new THREE.Mesh(finPoleGeo, bodyMat);
      base.position.y = 4.6;
      const crown = new THREE.Mesh(beaconGeo, beaconMat);
      crown.scale.setScalar(1.9);
      crown.position.y = 10.1;
      const ring = new THREE.Mesh(finRingGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.35;
      mark.add(base, crown, ring);
      markMeshes.push({ wp, group: mark, bodyMat, beaconMat, ringMesh: ring, ringMat, baseY: 0 });
    } else {
      const hull = new THREE.Mesh(bodyGeo, bodyMat);
      hull.position.y = 0.8;
      const mast = new THREE.Mesh(coneGeo, bodyMat);
      mast.position.y = 2.85;
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = 4.15;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.28;
      mark.add(hull, mast, beacon, ring);
      markMeshes.push({ wp, group: mark, bodyMat, beaconMat, ringMesh: ring, ringMat, baseY: 0 });
    }

    group.add(mark);
  });

  // Islands & shallow shoal shelves
  route.islands.forEach((isl, idx) => {
    const islGroup = new THREE.Group();
    islGroup.position.set(isl.x, 0, isl.z);

    // Shallow turquoise/sandbar rim showing hazard boundary (r + 5)
    const shoalGeo = new THREE.CylinderGeometry(isl.r + 4, isl.r + 6, 0.55, 28);
    const shoalMat = new THREE.MeshStandardMaterial({
      color: 0x3b8686,
      roughness: 0.7,
      metalness: 0.05,
      transparent: true,
      opacity: 0.62
    });
    const shoal = new THREE.Mesh(shoalGeo, shoalMat);
    shoal.position.y = -0.15;
    islGroup.add(shoal);

    // Sandy beach ring
    const beachGeo = new THREE.CylinderGeometry(isl.r * 0.86, isl.r * 0.98, 1.4, 20);
    const beachMat = new THREE.MeshStandardMaterial({
      color: 0xc2ab7a,
      roughness: 0.9,
      metalness: 0.02
    });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.position.y = 0.45;
    islGroup.add(beach);

    // Rocky / vegetated peak
    const peakHeight = 10 + (idx % 2) * 5;
    const peakGeo = new THREE.ConeGeometry(isl.r * 0.72, peakHeight, 9);
    const peakMat = new THREE.MeshStandardMaterial({
      color: idx % 2 === 0 ? 0x3f5e46 : 0x525861,
      roughness: 0.92,
      flatShading: true
    });
    const peak = new THREE.Mesh(peakGeo, peakMat);
    peak.position.y = 0.8 + peakHeight * 0.5;
    peak.rotation.y = idx * 0.9;
    islGroup.add(peak);

    if (isl.lighthouse) {
      const towerGeo = new THREE.CylinderGeometry(0.9, 1.35, 7.5, 12);
      const towerMat = new THREE.MeshStandardMaterial({ color: 0xeef4fa, roughness: 0.5 });
      const tower = new THREE.Mesh(towerGeo, towerMat);
      tower.position.set(isl.r * 0.18, peakHeight * 0.75 + 2.5, 0);

      const lampGeo = new THREE.SphereGeometry(0.85, 10, 10);
      const lampMat = new THREE.MeshStandardMaterial({
        color: 0xffe484,
        emissive: 0xffa726,
        emissiveIntensity: 1.2
      });
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(isl.r * 0.18, peakHeight * 0.75 + 6.5, 0);
      islGroup.add(tower, lamp);
    }

    group.add(islGroup);
  });

  // Optional visible squall storm cell & boundary ring on the sea
  if (route.squall) {
    const sq = route.squall;
    const sqRingGeo = new THREE.RingGeometry(sq.r - 1.5, sq.r, 48);
    const sqRingMat = new THREE.MeshBasicMaterial({
      color: 0x38d6f5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34
    });
    const sqRing = new THREE.Mesh(sqRingGeo, sqRingMat);
    sqRing.rotation.x = -Math.PI / 2;
    sqRing.position.set(sq.x, 0.18, sq.z);

    const cloudGeo = new THREE.CylinderGeometry(sq.r * 0.78, sq.r * 0.92, 6, 18);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x1e2c3d,
      roughness: 0.95,
      transparent: true,
      opacity: 0.65
    });
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(sq.x, 34, sq.z);

    group.add(sqRing, cloud);
  }

  return { group, markMeshes };
}

export function disposeVoyageWorld(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m && typeof m.dispose === 'function' && m.dispose());
      } else if (typeof obj.material.dispose === 'function') {
        obj.material.dispose();
      }
    }
  });
}

// =============================================================================
// Non-Teleporting Tactical Maneuvers for Live Voyage Mode
// Turns smoothly from exact current heading through dead-upwind (tack) or
// dead-downwind (gybe), or heads up cleanly onto close-hauled (headup).
// =============================================================================
export function computeTacticalManeuver(kind, windFrom, heading, tackSide = 1) {
  const twa = wrap180(windFrom - heading);
  const absTwa = Math.abs(twa);
  const fromSide = absTwa > 1.5 ? Math.sign(twa) : (tackSide || 1);

  if (kind === 'tack') {
    if (absTwa > 98) {
      return { ok: false, reason: '目前偏順風航向，請改用「實戰 Jibe」或先壓舵迎風。' };
    }
    const targetAbs = clamp(absTwa, 44, 54);
    const delta = fromSide * (absTwa + targetAbs);
    const duration = clamp(Math.abs(delta) / 28, 2.4, 5.0);
    return { ok: true, kind: 'tack', from: heading, delta, fromSide, duration };
  }

  if (kind === 'gybe') {
    if (absTwa < 82) {
      return { ok: false, reason: '目前偏迎風航向，請改用「實戰 Tack」或先落風轉向。' };
    }
    const targetAbs = clamp(absTwa, 130, 148);
    const delta = -fromSide * ((180 - absTwa) + (180 - targetAbs));
    const duration = clamp(Math.abs(delta) / 24 + 1.0, 3.0, 5.8);
    return { ok: true, kind: 'gybe', from: heading, delta, fromSide, duration };
  }

  if (kind === 'headup') {
    const targetHeading = wrap360(windFrom - fromSide * 46);
    const delta = wrap180(targetHeading - heading);
    const duration = clamp(Math.abs(delta) / 34, 0.9, 3.5);
    return { ok: true, kind: 'headup', from: heading, delta, fromSide, duration };
  }

  return { ok: false, reason: '未知換舷指令。' };
}

// =============================================================================
// Toggleable Infinite Wrap-Around Sea Reference Marks for General Mode
// Helps players visually judge relative motion, speed, leeway & turns
// =============================================================================

export const PRACTICE_MARK_SPAN = 140;

export const PRACTICE_MARK_SPECS = [
  { kind: 'port', x: -16, z: -26 },
  { kind: 'stbd', x: 18, z: -30 },
  { kind: 'mark', x: 9, z: -54 },
  { kind: 'spar', x: -34, z: -12 },
  { kind: 'spar', x: 36, z: -8 },
  { kind: 'port', x: -24, z: 32 },
  { kind: 'stbd', x: 26, z: 28 },
  { kind: 'mark', x: 12, z: 58 },
  { kind: 'rock', x: -46, z: -38 },
  { kind: 'rock', x: 50, z: 34 },
];

export function wrapRelativeOffset(baseCoord, worldCoord, span = PRACTICE_MARK_SPAN) {
  const half = span * 0.5;
  return ((((baseCoord - worldCoord + half) % span) + span) % span) - half;
}

export function buildPracticeSeaMarks(THREE) {
  const group = new THREE.Group();
  group.name = 'practiceSeaMarks';
  const items = [];

  // Shared lightweight geometries & materials
  const baseRingGeo = new THREE.CylinderGeometry(1.15, 1.35, 0.45, 16);
  const canGeo = new THREE.CylinderGeometry(0.65, 0.72, 1.9, 14);
  const coneGeo = new THREE.ConeGeometry(0.7, 1.9, 14);
  const sparGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.8, 12);
  const stripeGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.9, 12);
  const beaconGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const raceHaloGeo = new THREE.TorusGeometry(2.3, 0.14, 6, 28);
  const rockShoalGeo = new THREE.CylinderGeometry(5.2, 6.2, 0.45, 16);
  const rockPeakGeo = new THREE.ConeGeometry(3.6, 5.4, 7);

  const darkBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.65 });
  const portMat = new THREE.MeshStandardMaterial({ color: 0xff5e6c, roughness: 0.4, metalness: 0.12 });
  const stbdMat = new THREE.MeshStandardMaterial({ color: 0x2ee6a6, roughness: 0.4, metalness: 0.12 });
  const raceMat = new THREE.MeshStandardMaterial({ color: 0xffb443, roughness: 0.38, metalness: 0.15 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf0f7fc, roughness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffea96,
    emissive: 0xffa726,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffb443, transparent: true, opacity: 0.42 });
  const shoalMat = new THREE.MeshStandardMaterial({
    color: 0x3b8686,
    roughness: 0.75,
    transparent: true,
    opacity: 0.58,
  });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x545d63, roughness: 0.92, flatShading: true });

  PRACTICE_MARK_SPECS.forEach((spec, i) => {
    const obj = new THREE.Group();
    obj.position.set(spec.x, 0, spec.z);

    if (spec.kind === 'rock') {
      const shoal = new THREE.Mesh(rockShoalGeo, shoalMat);
      shoal.position.y = -0.05;
      const peak = new THREE.Mesh(rockPeakGeo, rockMat);
      peak.position.y = 2.5;
      peak.rotation.y = i * 1.1;
      const tip = new THREE.Mesh(beaconGeo, lampMat);
      tip.position.y = 5.35;
      obj.add(shoal, peak, tip);
    } else if (spec.kind === 'spar') {
      const base = new THREE.Mesh(baseRingGeo, darkBaseMat);
      base.position.y = 0.18;
      const pole = new THREE.Mesh(sparGeo, portMat);
      pole.position.y = 1.9;
      const stripe = new THREE.Mesh(stripeGeo, whiteMat);
      stripe.position.y = 2.2;
      const cap = new THREE.Mesh(beaconGeo, lampMat);
      cap.position.y = 3.95;
      obj.add(base, pole, stripe, cap);
    } else {
      const mat = spec.kind === 'port' ? portMat : spec.kind === 'stbd' ? stbdMat : raceMat;
      const base = new THREE.Mesh(baseRingGeo, darkBaseMat);
      base.position.y = 0.18;
      const body = new THREE.Mesh(spec.kind === 'stbd' ? coneGeo : canGeo, mat);
      body.position.y = 1.25;
      const tip = new THREE.Mesh(beaconGeo, lampMat);
      tip.position.y = 2.45;
      obj.add(base, body, tip);
      if (spec.kind === 'mark') {
        const halo = new THREE.Mesh(raceHaloGeo, haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.16;
        obj.add(halo);
      }
    }

    group.add(obj);
    items.push({ mesh: obj, baseX: spec.x, baseZ: spec.z, isRock: spec.kind === 'rock', phase: i * 1.17 });
  });

  return { group, items };
}
