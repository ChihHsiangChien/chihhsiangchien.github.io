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
    summary: '頂著北風逆風搶上兩個浮標門並抵達北港燈塔。直衝禁航區會失速，需把握約 ±42° 搶風角分段折帆，同時避開航道兩側暗礁。',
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
  VOYAGE_ROUTES.upwind_beat,
  VOYAGE_ROUTES.archipelago,
  VOYAGE_ROUTES.coastal_squall,
  VOYAGE_ROUTES.downwind_spinnaker,
  VOYAGE_ROUTES.double_front_slalom,
  VOYAGE_ROUTES.gale_endurance
];

export function createVoyageSession(routeId) {
  const route = VOYAGE_ROUTES[routeId] || VOYAGE_ROUTES.upwind_beat;
  return {
    routeId: route.id,
    route,
    active: true,
    finished: false,
    x: 0,
    z: 0,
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
    trail: [{ x: 0, z: 0 }],
    lastTrailX: 0,
    lastTrailZ: 0
  };
}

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

  // Check waypoint rounding
  let roundedWp = null;
  let windShiftNow = false;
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
export function buildVoyageWorld(THREE, route) {
  const group = new THREE.Group();
  group.name = 'voyageWorld';
  const markMeshes = [];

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
