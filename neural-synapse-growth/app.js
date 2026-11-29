(() => {
  'use strict';

  // --- Stage & Copy Configuration (10 Stages: 1-8 Connection, 9-10 Myelination) ---
  const STAGES = [
    {
      step: 1,
      progress: 0.16,
      myelin: 0,
      pctText: '16%',
      subtitleHtml: '<span class="sub-micro">你的大腦 · 放大 10000 倍</span>',
      captionHtml: '學新東西時，神經元會伸出一條<span class="hl-cyan">新的路</span>',
      holdMs: 3600
    },
    {
      step: 2,
      progress: 0.28,
      myelin: 0,
      pctText: '28%',
      subtitleHtml: '第 <span class="sub-count">2</span> 次練習',
      captionHtml: '每一次刻意練習，都在推動生長錐<span class="hl-cyan">向前探索</span>',
      holdMs: 2400
    },
    {
      step: 3,
      progress: 0.42,
      myelin: 0,
      pctText: '42%',
      subtitleHtml: '第 <span class="sub-count">3</span> 次練習',
      captionHtml: '剛開始覺得卡頓，是因為神經迴路<span class="hl-cyan">還在鋪設</span>',
      holdMs: 2400
    },
    {
      step: 4,
      progress: 0.57,
      myelin: 0,
      pctText: '57%',
      subtitleHtml: '第 <span class="sub-count">4</span> 次練習',
      captionHtml: '絲狀偽足像觸角一樣，感應目標神經元的<span class="hl-cyan">化學訊號</span>',
      holdMs: 2400
    },
    {
      step: 5,
      progress: 0.71,
      myelin: 0,
      pctText: '71%',
      subtitleHtml: '第 <span class="sub-count">5</span> 次練習',
      captionHtml: '重複刺激越穩定，這條新路徑就越<span class="hl-cyan">粗壯清晰</span>',
      holdMs: 2500
    },
    {
      step: 6,
      progress: 0.85,
      myelin: 0,
      pctText: '85%',
      subtitleHtml: '第 <span class="sub-count">6</span> 次練習',
      captionHtml: '最想放棄的時候，往往<span class="hl-coral">只差一點點</span>',
      holdMs: 3200
    },
    {
      step: 7,
      progress: 0.94,
      myelin: 0,
      pctText: '94%',
      subtitleHtml: '第 <span class="sub-count">7</span> 次練習',
      captionHtml: '突觸間隙就在眼前，再堅持一下別讓連接<span class="hl-coral">退縮</span>',
      holdMs: 2600
    },
    {
      step: 8,
      progress: 1.0,
      myelin: 0,
      pctText: '100%',
      subtitleHtml: '第 <span class="sub-gold">8</span> 次 · <span class="sub-gold">連上了</span>',
      captionHtml: '<span class="hl-gold">860 億</span>個神經元，都是這樣連上的',
      holdMs: 6800
    },
    {
      step: 9,
      progress: 1.0,
      myelin: 0.55,
      pctText: '100%',
      subtitleHtml: '第 <span class="sub-gold">9</span> 次 · <span class="sub-gold">髓鞘開始包覆</span>',
      captionHtml: '連上後繼續練習，膠質細胞會替軸突包上<span class="hl-gold">髓鞘</span>絕緣層',
      holdMs: 3600
    },
    {
      step: 10,
      progress: 1.0,
      myelin: 1.0,
      pctText: '100%',
      subtitleHtml: '第 <span class="sub-gold">10</span> 次 · <span class="sub-gold">高速自動化</span>',
      captionHtml: '動作電位在蘭氏結間<span class="hl-gold">跳躍傳導</span>，思考與動作變得直覺快速！',
      holdMs: 5200
    }
  ];

  // --- Scientific Knowledge Card Content ---
  const KNOWLEDGE_TOPICS = {
    soma: {
      title: '細胞體與細胞核',
      sub: 'Soma & Nucleus',
      body: '神經元的代謝與決策中心。細胞核內的基因會製造蛋白質與膜脂質，源源不絕運送至軸突末端，支援新路徑的生長與突觸強化。'
    },
    dendrite: {
      title: '樹突與樹突棘',
      sub: 'Dendrites & Dendritic Spines',
      body: '負責接收來自其他神經元的訊號。分支上的微小球狀「樹突棘」會隨著反覆學習而增多、變大；而睡眠或熟練過程中，微膠細胞會進行「突觸修剪」（用進廢退），清掉多餘岔路，讓大腦把能量集中給主幹迴路。'
    },
    cone: {
      title: '軸突生長錐與絲狀偽足',
      sub: 'Growth Cone & Filopodia',
      body: '軸突前端的「探路先鋒」。細長的絲狀偽足像觸手一樣不斷伸展擺動，偵測周圍的化學引導分子，帶領軸突朝目標神經元前進。'
    },
    synapse: {
      title: '突觸與突觸間隙',
      sub: 'Synapse & Synaptic Cleft',
      body: '兩個神經元交會的微小縫隙（約 20–40 奈米）。當電訊號抵達突觸前末端，會促使囊泡釋放神經傳導物質，跨過間隙與受體結合，完成訊號接力。'
    },
    myelin: {
      title: '髓鞘與蘭氏結',
      sub: 'Myelin Sheath & Nodes of Ranvier',
      body: '反覆練習熟練後，寡突膠質細胞會用富含脂質的髓鞘包覆軸突，使動作電位在節點（蘭氏結）之間「跳躍傳導」，傳遞速度可提升數十倍。'
    }
  };

  // --- Deterministic PRNG & Math Helpers ---
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function mixColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function mixRgba(c1, c2, t, alpha) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }

  const RGB_CYAN = [56, 217, 245];
  const RGB_CYAN_CORE = [165, 243, 252];
  const RGB_GOLD = [251, 191, 36];
  const RGB_GOLD_CORE = [254, 249, 195];

  // --- World Landmarks ---
  const NEURON_A = { x: -210, y: 135, radius: 42 };
  const NEURON_B = { x: 215, y: -205, radius: 40 };
  const NEURON_OLD = { x: -450, y: -18, radius: 34 };
  const TARGET_SITE = { x: 85, y: -88 };

  // --- Offscreen Sprite Baking (Zero shadowBlur in main loop) ---
  function makeOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createRadialSprite(size, stops) {
    const c = makeOffscreen(size, size);
    const g = c.getContext('2d');
    const half = size * 0.5;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function createMacroNeuronSprite(seed, isDeep) {
    const size = isDeep ? 72 : 128;
    const c = makeOffscreen(size, size);
    const g = c.getContext('2d');
    const rng = mulberry32(seed);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const maxReach = size * 0.44;

    const halo = g.createRadialGradient(cx, cy, 1, cx, cy, size * (isDeep ? 0.34 : 0.36));
    halo.addColorStop(0, isDeep ? 'rgba(254, 243, 199, 0.72)' : 'rgba(255, 251, 214, 0.96)');
    halo.addColorStop(0.28, isDeep ? 'rgba(245, 158, 11, 0.38)' : 'rgba(251, 191, 36, 0.58)');
    halo.addColorStop(0.65, isDeep ? 'rgba(217, 119, 6, 0.10)' : 'rgba(245, 158, 11, 0.18)');
    halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, size, size);

    const armCount = isDeep ? 5 : 6 + Math.floor(rng() * 2);
    g.lineCap = 'round';
    g.lineJoin = 'round';

    const outerPaths = new Path2D();
    const innerPaths = new Path2D();

    for (let i = 0; i < armCount; i++) {
      const ang = (i / armCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      const len = maxReach * (0.64 + rng() * 0.34);
      const midAngle = ang + (rng() - 0.5) * 0.28;
      const mx = cx + Math.cos(midAngle) * (len * 0.52);
      const my = cy + Math.sin(midAngle) * (len * 0.52);
      const ex = cx + Math.cos(ang) * len;
      const ey = cy + Math.sin(ang) * len;

      outerPaths.moveTo(cx, cy);
      outerPaths.quadraticCurveTo(mx, my, ex, ey);
      innerPaths.moveTo(cx, cy);
      innerPaths.quadraticCurveTo(mx, my, ex, ey);

      if (!isDeep || rng() < 0.55) {
        const forkSign = rng() < 0.5 ? 1 : -1;
        const forkAng = ang + forkSign * (0.38 + rng() * 0.32);
        const forkLen = len * (0.38 + rng() * 0.22);
        const fx = mx + Math.cos(forkAng) * forkLen;
        const fy = my + Math.sin(forkAng) * forkLen;
        outerPaths.moveTo(mx, my);
        outerPaths.lineTo(fx, fy);
        innerPaths.moveTo(mx, my);
        innerPaths.lineTo(fx, fy);
      }
    }

    g.strokeStyle = isDeep ? 'rgba(251, 191, 36, 0.26)' : 'rgba(251, 191, 36, 0.42)';
    g.lineWidth = isDeep ? 2.1 : 3.2;
    g.stroke(outerPaths);

    g.strokeStyle = isDeep ? 'rgba(254, 240, 138, 0.48)' : 'rgba(254, 249, 195, 0.78)';
    g.lineWidth = isDeep ? 0.9 : 1.3;
    g.stroke(innerPaths);

    g.beginPath();
    g.arc(cx, cy, isDeep ? 4.2 : 6.8, 0, Math.PI * 2);
    g.fillStyle = isDeep ? 'rgba(254, 243, 199, 0.82)' : '#fefce8';
    g.fill();

    return c;
  }

  const SPRITES = {
    sparkCyan: createRadialSprite(64, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.25, 'rgba(165, 243, 252, 0.85)'],
      [0.55, 'rgba(56, 217, 245, 0.32)'],
      [1, 'rgba(56, 217, 245, 0)']
    ]),
    sparkGold: createRadialSprite(64, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.24, 'rgba(254, 249, 195, 0.9)'],
      [0.55, 'rgba(251, 191, 36, 0.35)'],
      [1, 'rgba(251, 191, 36, 0)']
    ]),
    burstGold: createRadialSprite(128, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.28, 'rgba(254, 240, 138, 0.85)'],
      [0.62, 'rgba(251, 191, 36, 0.32)'],
      [1, 'rgba(251, 191, 36, 0)']
    ]),
    somaCyan: createRadialSprite(160, [
      [0, 'rgba(165, 243, 252, 0.65)'],
      [0.45, 'rgba(56, 217, 245, 0.34)'],
      [0.78, 'rgba(56, 217, 245, 0.08)'],
      [1, 'rgba(56, 217, 245, 0)']
    ]),
    somaGold: createRadialSprite(160, [
      [0, 'rgba(254, 249, 195, 0.72)'],
      [0.45, 'rgba(251, 191, 36, 0.38)'],
      [0.78, 'rgba(251, 191, 36, 0.10)'],
      [1, 'rgba(251, 191, 36, 0)']
    ]),
    macroMid: Array.from({ length: 8 }, (_, idx) => createMacroNeuronSprite(5100 + idx * 97, false)),
    macroDeep: Array.from({ length: 4 }, (_, idx) => createMacroNeuronSprite(7300 + idx * 131, true))
  };

  // --- Hero Neuron Geometry & Compiled Path2D ---
  function createSomaContour(cx, cy, baseR, seed, count = 10) {
    const rng = mulberry32(seed);
    const pts = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const jitter = 0.86 + rng() * 0.28;
      pts.push({
        angle,
        baseR: baseR * jitter,
        phase: rng() * Math.PI * 2,
        cx,
        cy
      });
    }
    return pts;
  }

  function buildDendriteBranch(branches, spines, tips, x0, y0, angle, length, width, depth, maxDepth, rng) {
    const steps = 3;
    const pts = [{ x: x0, y: y0 }];
    let cx = x0;
    let cy = y0;
    let curAng = angle;
    const segLen = length / steps;

    for (let i = 1; i <= steps; i++) {
      curAng += (rng() - 0.5) * 0.34;
      cx += Math.cos(curAng) * segLen;
      cy += Math.sin(curAng) * segLen;
      pts.push({ x: cx, y: cy });

      if (depth >= 1 && rng() < (depth === 1 ? 0.55 : 0.78)) {
        const normal = curAng + (rng() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
        const offset = 3 + rng() * 6;
        spines.push({
          x: cx + Math.cos(normal) * offset,
          y: cy + Math.sin(normal) * offset,
          bx: cx,
          by: cy,
          r: 1.5 + rng() * 1.4
        });
      }
    }

    branches.push({ pts, width, depth });

    if (depth < maxDepth) {
      const childCount = depth === 0 ? 2 : (rng() < 0.78 ? 2 : 1);
      for (let c = 0; c < childCount; c++) {
        const spread = (c === 0 ? -1 : 1) * (0.28 + rng() * 0.32);
        const childAngle = curAng + spread + (rng() - 0.5) * 0.14;
        const childLen = length * (0.62 + rng() * 0.2);
        buildDendriteBranch(
          branches,
          spines,
          tips,
          cx,
          cy,
          childAngle,
          childLen,
          Math.max(0.85, width * 0.62),
          depth + 1,
          maxDepth,
          rng
        );
      }
    } else {
      tips.push({ x: cx, y: cy });
    }
  }

  function appendSmoothPolyline(path, pts) {
    path.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) * 0.5;
      const yc = (pts[i].y + pts[i + 1].y) * 0.5;
      path.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    const last = pts[pts.length - 1];
    path.lineTo(last.x, last.y);
  }

  function buildHeroNeuron(cx, cy, radius, angles, seed, extraReceivingPath = null) {
    const rng = mulberry32(seed);
    const soma = createSomaContour(cx, cy, radius, seed + 11, 10);
    const branches = [];
    const spines = [];
    const tips = [];

    for (const ang of angles) {
      const startX = cx + Math.cos(ang) * (radius * 0.8);
      const startY = cy + Math.sin(ang) * (radius * 0.8);
      const len = 82 + rng() * 34;
      buildDendriteBranch(branches, spines, tips, startX, startY, ang, len, 4.4, 0, 2, rng);
    }

    if (extraReceivingPath) {
      branches.push({
        pts: extraReceivingPath,
        width: 4.8,
        depth: 0,
        isReceiving: true
      });
    }

    const trunkPath = new Path2D();
    const midPath = new Path2D();
    const twigPath = new Path2D();

    for (const br of branches) {
      if (br.depth === 0) appendSmoothPolyline(trunkPath, br.pts);
      else if (br.depth === 1) appendSmoothPolyline(midPath, br.pts);
      else appendSmoothPolyline(twigPath, br.pts);
    }

    const spineStalksPath = new Path2D();
    const spineHeadsPath = new Path2D();
    for (const sp of spines) {
      spineStalksPath.moveTo(sp.bx, sp.by);
      spineStalksPath.lineTo(sp.x, sp.y);
      spineHeadsPath.moveTo(sp.x + sp.r, sp.y);
      spineHeadsPath.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    }

    return {
      cx,
      cy,
      radius,
      nucleusOffset: { x: (rng() - 0.5) * 6, y: (rng() - 0.5) * 6, r: radius * 0.35 },
      soma,
      tips,
      trunkPath,
      midPath,
      twigPath,
      spineStalksPath,
      spineHeadsPath
    };
  }

  const heroA = buildHeroNeuron(
    NEURON_A.x,
    NEURON_A.y,
    NEURON_A.radius,
    [-2.42, -1.04, 2.68, 1.15],
    1024
  );

  const receivingPath = [
    { x: NEURON_B.x - 24, y: NEURON_B.y + 22 },
    { x: 162, y: -158 },
    { x: 122, y: -118 },
    { x: TARGET_SITE.x, y: TARGET_SITE.y }
  ];
  const heroB = buildHeroNeuron(
    NEURON_B.x,
    NEURON_B.y,
    NEURON_B.radius,
    [-2.25, -0.78, 0.24, 1.28],
    2048,
    receivingPath
  );

  // Mature Partner Neuron for "熟練舊路 vs. 生疏新路" Compare Mode
  const heroOld = buildHeroNeuron(
    NEURON_OLD.x,
    NEURON_OLD.y,
    NEURON_OLD.radius,
    [-2.5, -1.5, 2.4, 1.4],
    3072
  );

  // --- Growing Axon S-Curve & Mature Old-Pathway Spline ---
  function cubicPoint(p0, c1, c2, p1, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * p0.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * p1.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * c1.y + 3 * mt * t2 * c2.y + t2 * t * p1.y
    };
  }

  function buildUniformSpline(segments, sampleCount = 240) {
    const raw = [];
    const perSeg = 120;
    segments.forEach((seg, idx) => {
      const startI = idx === 0 ? 0 : 1;
      for (let i = startI; i <= perSeg; i++) {
        raw.push(cubicPoint(seg[0], seg[1], seg[2], seg[3], i / perSeg));
      }
    });

    const cumLen = [0];
    for (let i = 1; i < raw.length; i++) {
      cumLen.push(cumLen[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
    }
    const totalLen = cumLen[cumLen.length - 1];

    const uniform = [];
    let rawIdx = 0;
    for (let i = 0; i <= sampleCount; i++) {
      const targetLen = (i / sampleCount) * totalLen;
      while (rawIdx < cumLen.length - 2 && cumLen[rawIdx + 1] < targetLen) {
        rawIdx++;
      }
      const span = Math.max(1e-6, cumLen[rawIdx + 1] - cumLen[rawIdx]);
      const localT = clamp((targetLen - cumLen[rawIdx]) / span, 0, 1);
      uniform.push({
        x: lerp(raw[rawIdx].x, raw[rawIdx + 1].x, localT),
        y: lerp(raw[rawIdx].y, raw[rawIdx + 1].y, localT)
      });
    }
    return { points: uniform, totalLen };
  }

  const axonSpline = buildUniformSpline([
    [
      { x: NEURON_A.x + 34, y: NEURON_A.y - 22 },
      { x: -124, y: 92 },
      { x: -64, y: 58 },
      { x: -24, y: 12 }
    ],
    [
      { x: -24, y: 12 },
      { x: 10, y: -26 },
      { x: 42, y: -62 },
      { x: TARGET_SITE.x, y: TARGET_SITE.y }
    ]
  ], 240);

  const oldAxonSpline = buildUniformSpline([
    [
      { x: NEURON_A.x - 36, y: NEURON_A.y - 16 },
      { x: -305, y: 92 },
      { x: -375, y: 42 },
      { x: NEURON_OLD.x + 32, y: NEURON_OLD.y + 18 }
    ]
  ], 120);

  function sampleSpline(spline, u) {
    const clamped = clamp(u, 0, 1);
    const maxIdx = spline.points.length - 1;
    const fIdx = clamped * maxIdx;
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(maxIdx, i0 + 1);
    const frac = fIdx - i0;
    const p0 = spline.points[i0];
    const p1 = spline.points[i1];
    const x = lerp(p0.x, p1.x, frac);
    const y = lerp(p0.y, p1.y, frac);

    const prev = spline.points[Math.max(0, i0 - 2)];
    const next = spline.points[Math.min(maxIdx, i1 + 2)];
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    return { x, y, angle, fIdx };
  }

  function sampleAxon(u) {
    return sampleSpline(axonSpline, u);
  }

  // Pre-build Myelin Sheath segment Path2D intervals along a spline
  function buildMyelinSegments(spline, count, startU, endU) {
    const span = (endU - startU) / count;
    const gap = span * 0.22; // Nodes of Ranvier gaps
    const segments = [];
    for (let i = 0; i < count; i++) {
      const u0 = startU + i * span + gap * 0.5;
      const u1 = startU + (i + 1) * span - gap * 0.5;
      const midU = (u0 + u1) * 0.5;
      const path = new Path2D();
      const steps = 12;
      for (let s = 0; s <= steps; s++) {
        const pt = sampleSpline(spline, lerp(u0, u1, s / steps));
        if (s === 0) path.moveTo(pt.x, pt.y);
        else path.lineTo(pt.x, pt.y);
      }
      const nodePt = i < count - 1 ? sampleSpline(spline, u1 + gap * 0.5) : null;
      segments.push({ path, midU, u1: u1 + gap * 0.5, nodePt });
    }
    return segments;
  }

  const heroMyelinSegments = buildMyelinSegments(axonSpline, 5, 0.08, 0.92);
  const oldMyelinSegments = buildMyelinSegments(oldAxonSpline, 4, 0.1, 0.9);

  // Indirect Multi-Neuron Detour Chain (3 real relay interneurons with dendrites & synapses)
  const DETOUR_RELAYS = [
    buildHeroNeuron(-58, 224, 17, [-2.4, -0.7, 0.9, 2.3], 4101),
    buildHeroNeuron(118, 188, 17, [-2.1, -0.5, 1.1, 2.6], 4202),
    buildHeroNeuron(226, 18, 17, [-1.9, -0.2, 1.3, 2.8], 4303)
  ];

  const detourSegments = [
    buildUniformSpline([[
      { x: NEURON_A.x + 26, y: NEURON_A.y + 34 },
      { x: -150, y: 196 },
      { x: -108, y: 222 },
      { x: DETOUR_RELAYS[0].cx - 18, y: DETOUR_RELAYS[0].cy - 6 }
    ]], 60),
    buildUniformSpline([[
      { x: DETOUR_RELAYS[0].cx + 16, y: DETOUR_RELAYS[0].cy - 2 },
      { x: 4, y: 226 },
      { x: 64, y: 212 },
      { x: DETOUR_RELAYS[1].cx - 17, y: DETOUR_RELAYS[1].cy + 6 }
    ]], 60),
    buildUniformSpline([[
      { x: DETOUR_RELAYS[1].cx + 14, y: DETOUR_RELAYS[1].cy - 12 },
      { x: 168, y: 142 },
      { x: 204, y: 88 },
      { x: DETOUR_RELAYS[2].cx - 8, y: DETOUR_RELAYS[2].cy + 17 }
    ]], 60),
    buildUniformSpline([[
      { x: DETOUR_RELAYS[2].cx - 2, y: DETOUR_RELAYS[2].cy - 17 },
      { x: 238, y: -56 },
      { x: 236, y: -118 },
      { x: NEURON_B.x + 12, y: NEURON_B.y + 36 }
    ]], 60)
  ];

  const detourPath = new Path2D();
  for (const seg of detourSegments) {
    detourPath.moveTo(seg.points[0].x, seg.points[0].y);
    for (let i = 1; i < seg.points.length; i++) {
      detourPath.lineTo(seg.points[i].x, seg.points[i].y);
    }
  }

  // Exploratory side branches along the growing axon (pruned during sleep & myelination)
  const PRUNING_BRANCHES = [
    { u: 0.25, side: -1, len: 38, spread: 0.65 },
    { u: 0.48, side: 1, len: 46, spread: 0.72 },
    { u: 0.72, side: -1, len: 34, spread: 0.58 }
  ].map((b) => {
    const base = sampleAxon(b.u);
    const ang = base.angle + b.side * b.spread;
    const mx = base.x + Math.cos(ang + b.side * 0.15) * (b.len * 0.52);
    const my = base.y + Math.sin(ang + b.side * 0.15) * (b.len * 0.52);
    const ex = base.x + Math.cos(ang) * b.len;
    const ey = base.y + Math.sin(ang) * b.len;
    return { u: b.u, bx: base.x, by: base.y, mx, my, ex, ey };
  });

  const FILOPODIA = [
    { relAngle: -0.92, baseLen: 21, speed: 2.3, phase: 0.2 },
    { relAngle: -0.54, baseLen: 27, speed: 2.9, phase: 1.4 },
    { relAngle: -0.18, baseLen: 24, speed: 2.5, phase: 2.7 },
    { relAngle: 0.21, baseLen: 26, speed: 3.1, phase: 0.8 },
    { relAngle: 0.56, baseLen: 23, speed: 2.4, phase: 3.6 },
    { relAngle: 0.94, baseLen: 19, speed: 2.7, phase: 4.5 }
  ];

  // --- Large-Scale 2-Layer Macro Neural Network (~324 Neurons) ---
  function generateJitteredLayer(rng, xSpan, ySpan, cellW, cellH, jitterRatio, minSep, heroClearance, maxCount, isDeep) {
    const cols = Math.floor((xSpan * 2) / cellW);
    const rows = Math.floor((ySpan * 2) / cellH);
    const candidates = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -xSpan + (c + 0.5) * cellW + (rng() - 0.5) * cellW * jitterRatio;
        const cy = -ySpan + (r + 0.5) * cellH + (rng() - 0.5) * cellH * jitterRatio;

        if (Math.hypot(cx - NEURON_A.x, cy - NEURON_A.y) < heroClearance) continue;
        if (Math.hypot(cx - NEURON_B.x, cy - NEURON_B.y) < heroClearance) continue;
        if (Math.hypot(cx - TARGET_SITE.x, cy - TARGET_SITE.y) < heroClearance * 0.72) continue;

        candidates.push({ x: cx, y: cy, distCenter: Math.hypot(cx - TARGET_SITE.x, cy - TARGET_SITE.y) });
      }
    }

    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }

    const accepted = [];
    for (const p of candidates) {
      if (accepted.length >= maxCount) break;
      let tooClose = false;
      for (let i = 0; i < accepted.length; i++) {
        if (Math.hypot(p.x - accepted[i].x, p.y - accepted[i].y) < minSep) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const dist = p.distCenter;
      const ring = Math.min(5, Math.floor(dist / 620));
      accepted.push({
        x: p.x,
        y: p.y,
        dist,
        ring,
        spriteIdx: Math.floor(rng() * (isDeep ? SPRITES.macroDeep.length : SPRITES.macroMid.length)),
        size: isDeep ? 90 + rng() * 55 : 138 + rng() * 68,
        phase: rng() * Math.PI * 2
      });
    }
    return accepted;
  }

  function connectLayerEdges(rng, nodes, maxNeighborDist, minLinks, maxLinks, bendAmount) {
    const edges = [];
    const seen = new Set();

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const near = [];
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxNeighborDist * maxNeighborDist) {
          near.push({ j, d2 });
        }
      }
      near.sort((u, v) => u.d2 - v.d2);
      const count = minLinks + (i % (maxLinks - minLinks + 1));
      for (let k = 0; k < Math.min(count, near.length); k++) {
        const j = near[k].j;
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const b = nodes[j];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = (rng() - 0.5) * bendAmount;
        edges.push({
          ax: a.x,
          ay: a.y,
          cx: mx + (-dy / len) * bend,
          cy: my + (dx / len) * bend,
          bx: b.x,
          by: b.y,
          ring: Math.min(a.ring, b.ring),
          phase: rng(),
          speed: 0.24 + rng() * 0.38
        });
      }
    }
    return edges;
  }

  function buildMacroNetwork() {
    const rng = mulberry32(86009);
    const midNodes = generateJitteredLayer(rng, 3900, 2850, 440, 400, 0.72, 230, 225, 142, false);
    const deepNodes = generateJitteredLayer(rng, 4050, 2950, 380, 350, 0.8, 185, 250, 180, true);

    const midEdges = connectLayerEdges(rng, midNodes, 680, 2, 4, 105);
    const deepEdges = connectLayerEdges(rng, deepNodes, 600, 2, 3, 90);

    const bridgeEdges = [];
    const connectHeroToMid = (hero, maxBridges) => {
      const candidates = [];
      for (let i = 0; i < midNodes.length; i++) {
        const n = midNodes[i];
        const d = Math.hypot(n.x - hero.cx, n.y - hero.cy);
        if (d < 680) candidates.push({ n, d });
      }
      candidates.sort((a, b) => a.d - b.d);

      for (let k = 0; k < Math.min(maxBridges, candidates.length); k++) {
        const target = candidates[k].n;
        let bestTip = { x: hero.cx, y: hero.cy };
        let bestD = Infinity;
        for (const tip of hero.tips) {
          const td = Math.hypot(tip.x - target.x, tip.y - target.y);
          if (td < bestD) {
            bestD = td;
            bestTip = tip;
          }
        }
        const mx = (bestTip.x + target.x) * 0.5;
        const my = (bestTip.y + target.y) * 0.5;
        const dx = target.x - bestTip.x;
        const dy = target.y - bestTip.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = (rng() - 0.5) * 65;
        bridgeEdges.push({
          ax: bestTip.x,
          ay: bestTip.y,
          cx: mx + (-dy / len) * bend,
          cy: my + (dx / len) * bend,
          bx: target.x,
          by: target.y,
          ring: 0,
          phase: rng(),
          speed: 0.35 + rng() * 0.35
        });
      }
    };

    connectHeroToMid(heroA, 6);
    connectHeroToMid(heroB, 6);

    const deepRingPaths = Array.from({ length: 6 }, () => new Path2D());
    const midRingPaths = Array.from({ length: 6 }, () => new Path2D());
    const bridgePath = new Path2D();

    for (const e of deepEdges) {
      const p = deepRingPaths[e.ring];
      p.moveTo(e.ax, e.ay);
      p.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
    }
    for (const e of midEdges) {
      const p = midRingPaths[e.ring];
      p.moveTo(e.ax, e.ay);
      p.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
    }
    for (const e of bridgeEdges) {
      bridgePath.moveTo(e.ax, e.ay);
      bridgePath.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
    }

    const pulseSource = [...bridgeEdges];
    for (let i = 0; i < midEdges.length && pulseSource.length < 240; i++) {
      pulseSource.push(midEdges[i]);
    }
    const pulseCount = pulseSource.length;
    const pAx = new Float32Array(pulseCount);
    const pAy = new Float32Array(pulseCount);
    const pCx = new Float32Array(pulseCount);
    const pCy = new Float32Array(pulseCount);
    const pBx = new Float32Array(pulseCount);
    const pBy = new Float32Array(pulseCount);
    const pPhase = new Float32Array(pulseCount);
    const pSpeed = new Float32Array(pulseCount);
    const pRing = new Uint8Array(pulseCount);

    for (let i = 0; i < pulseCount; i++) {
      const e = pulseSource[i];
      pAx[i] = e.ax;
      pAy[i] = e.ay;
      pCx[i] = e.cx;
      pCy[i] = e.cy;
      pBx[i] = e.bx;
      pBy[i] = e.by;
      pPhase[i] = e.phase;
      pSpeed[i] = e.speed;
      pRing[i] = e.ring;
    }

    return {
      midNodes,
      deepNodes,
      deepRingPaths,
      midRingPaths,
      bridgePath,
      totalNeurons: midNodes.length + deepNodes.length + 2,
      totalEdges: midEdges.length + deepEdges.length + bridgeEdges.length + 1,
      pulses: { count: pulseCount, pAx, pAy, pCx, pCy, pBx, pBy, pPhase, pSpeed, pRing }
    };
  }

  const macroNet = buildMacroNetwork();

  // --- Ambient Microscopic Dust ---
  const ambientDust = (() => {
    const rng = mulberry32(9912);
    const count = 44;
    const xs = new Float32Array(count);
    const ys = new Float32Array(count);
    const rs = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      xs[i] = (rng() - 0.5) * 1600;
      ys[i] = (rng() - 0.5) * 1600;
      rs[i] = 1.2 + rng() * 2.2;
      phases[i] = rng() * Math.PI * 2;
    }
    return { count, xs, ys, rs, phases };
  })();

  // --- Web Audio Synthesizer ---
  class BioAudio {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.unlocked = false;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    unlock() {
      if (this.unlocked) return;
      this.ensureContext();
      if (this.ctx) this.unlocked = true;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext();
        this.unlocked = Boolean(this.ctx);
        this.playImpulse(0.2);
      }
      return this.enabled;
    }

    playImpulse(progressRatio) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseFreq = 260 + progressRatio * 240;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.16);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    playDecayTone() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.25);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    playConnectedChord() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [261.63, 329.63, 392.0, 493.88, 587.33];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.055);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.065, now + idx * 0.055 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 1.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 1.55);
      });
    }

    playSleepChord() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [220.0, 277.18, 329.63, 440.0];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.12);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.12 + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 1.8);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 1.85);
      });
    }
  }

  const audio = new BioAudio();

  // --- DOM References ---
  const appShellEl = document.getElementById('appShell');
  const canvas = document.getElementById('neuralCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const headerEl = document.getElementById('storyHeader');
  const footerEl = document.getElementById('storyFooter');
  const stageSubtitleEl = document.getElementById('stageSubtitle');
  const bottomCaptionEl = document.getElementById('bottomCaption');
  const progressPillEl = document.getElementById('progressPill');
  const progressValueEl = document.getElementById('progressValue');
  const breakthroughMarkEl = document.getElementById('breakthroughMark');
  const anatomyOverlayEl = document.getElementById('anatomyOverlay');
  const calloutSomaEl = document.getElementById('calloutSoma');
  const calloutDendriteEl = document.getElementById('calloutDendrite');
  const calloutConeEl = document.getElementById('calloutCone');
  const calloutTargetEl = document.getElementById('calloutTarget');
  const calloutMyelinEl = document.getElementById('calloutMyelin');
  const calloutTargetTitleEl = document.getElementById('calloutTargetTitle');
  const calloutTargetSubEl = document.getElementById('calloutTargetSub');
  const calloutBtns = Array.from(document.querySelectorAll('.anatomy-callout'));

  const knowledgeCardEl = document.getElementById('knowledgeCard');
  const kcTitleEl = document.getElementById('kcTitle');
  const kcSubEl = document.getElementById('kcSub');
  const kcBodyEl = document.getElementById('kcBody');
  const kcCloseBtn = document.getElementById('kcCloseBtn');

  const audioToggleBtn = document.getElementById('audioToggle');
  const moodToggleBtn = document.getElementById('moodToggle');
  const compareToggleBtn = document.getElementById('compareToggle');
  const labelToggleBtn = document.getElementById('labelToggle');
  const presentToggleBtn = document.getElementById('presentToggle');
  const presenterBarEl = document.getElementById('presenterBar');
  const presPrevBtn = document.getElementById('presPrevBtn');
  const presNextBtn = document.getElementById('presNextBtn');
  const presStepLabelEl = document.getElementById('presStepLabel');
  const presExitBtn = document.getElementById('presExitBtn');

  const modeAutoBtn = document.getElementById('modeAutoBtn');
  const modeInteractiveBtn = document.getElementById('modeInteractiveBtn');
  const sleepBtn = document.getElementById('sleepBtn');
  const decayBtn = document.getElementById('decayBtn');
  const practiceBtn = document.getElementById('practiceBtn');
  const resetBtn = document.getElementById('resetBtn');
  const chipBtns = Array.from(document.querySelectorAll('.chip-btn'));
  const stepDotBtns = Array.from(document.querySelectorAll('.step-dot'));

  // --- Background Offscreen Cache ---
  const bgCanvas = makeOffscreen(2, 2);
  const bgCtx = bgCanvas.getContext('2d', { alpha: false });

  // --- Application State ---
  const state = {
    stepIndex: 0,
    mode: 'auto',
    isPaused: false,
    showLabels: false,
    showCompare: false,
    isAnxious: false,
    isPresenting: false,
    activeTopic: null,
    displayProgress: STAGES[0].progress,
    targetProgress: STAGES[0].progress,
    myelinLevel: 0,
    targetMyelin: 0,
    pruningLevel: 0,
    spineStrength: 1.0,
    goldMix: 0,
    networkFade: 0,
    fusionAge: 0,
    isFused: false,
    stepTimerMs: 0,
    lastPracticeTs: performance.now(),
    sleepReplayUntil: 0,
    decayNoticeUntil: 0,
    decayNoticeHtml: '',
    surgePower: 0,
    impulses: [],
    oldImpulses: [],
    oldPulseTimer: 0,
    camX: -162,
    camY: 112,
    camZoom: 1.02,
    isUserCamera: false,
    viewW: window.innerWidth,
    viewH: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 1.75),
    stageCenterY: window.innerHeight * 0.5,
    safeTop: 150,
    safeBottom: window.innerHeight - 170,
    lastPillX: -9999,
    lastPillY: -9999,
    lastDrawMs: 0
  };

  function rebuildBackgroundCache() {
    bgCanvas.width = canvas.width;
    bgCanvas.height = canvas.height;
    const w = bgCanvas.width;
    const h = bgCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.44;
    const rad = Math.max(w, h) * 0.72;
    const grad = bgCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, '#0c2238');
    grad.addColorStop(0.55, '#05101d');
    grad.addColorStop(1, '#02060c');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, w, h);
  }

  function updateViewportMetrics() {
    state.viewW = window.innerWidth;
    state.viewH = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    canvas.width = Math.max(1, Math.round(state.viewW * state.dpr));
    canvas.height = Math.max(1, Math.round(state.viewH * state.dpr));
    rebuildBackgroundCache();

    const headerRect = headerEl.getBoundingClientRect();
    const footerRect = footerEl.getBoundingClientRect();
    state.safeTop = headerRect.bottom + 10;
    state.safeBottom = footerRect.top - 10;
    state.stageCenterY = (state.safeTop + state.safeBottom) * 0.5;
    state.lastPillX = -9999;
  }

  function getBaseScale() {
    const availH = Math.max(240, state.safeBottom - state.safeTop);
    const ref = Math.min(state.viewW, availH * 0.92);
    return clamp(ref / 450, 0.58, 1.48);
  }

  function getCameraGoal() {
    const idx = state.stepIndex;
    if (state.showCompare && idx < 7) {
      // Slightly wider framing to show both Mature Old Path and Growing New Path
      return { x: -215, y: 55, zoom: 0.76 };
    }
    if (idx === 0) {
      return { x: -162, y: 112, zoom: 1.02 };
    }
    if (idx >= 1 && idx <= 6) {
      const u = STAGES[idx].progress;
      const tip = sampleAxon(u);
      const blendToTip = clamp((u - 0.16) / 0.69, 0, 1);
      return {
        x: lerp(-120, tip.x - 10, blendToTip),
        y: lerp(85, tip.y - 12, blendToTip),
        zoom: lerp(1.02, 1.15, blendToTip)
      };
    }
    if (idx === 7) {
      if (state.fusionAge < 0.85) {
        return { x: 48, y: -92, zoom: 1.12 };
      }
      return { x: 10, y: -32, zoom: 0.175 };
    }
    // Steps 9-10: Zoom back in cleanly onto the Hero S-curve to inspect Myelin Sheath & Saltatory Conduction
    return { x: -24, y: -6, zoom: 0.8 };
  }

  function worldToScreen(wx, wy) {
    const totalScale = getBaseScale() * state.camZoom;
    return {
      x: state.viewW * 0.5 + (wx - state.camX) * totalScale,
      y: state.stageCenterY + (wy - state.camY) * totalScale
    };
  }

  // --- Stage Transition & Knowledge Card Helpers ---
  function spawnAxonImpulse(fromStart = true) {
    const speed = state.stepIndex >= 9 ? 2.35 : state.stepIndex >= 8 ? 1.55 : 0.85;
    state.impulses.push({
      u: fromStart ? 0 : 0.05,
      speed,
      maxU: state.targetProgress
    });
    state.surgePower = 1.0;
  }

  function openKnowledgeTopic(topicKey) {
    const data = KNOWLEDGE_TOPICS[topicKey];
    if (!data) return;
    state.activeTopic = topicKey;
    kcTitleEl.textContent = data.title;
    kcSubEl.textContent = data.sub;
    kcBodyEl.textContent = data.body;
    knowledgeCardEl.hidden = false;
    calloutBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.topic === topicKey);
    });
  }

  function closeKnowledgeCard() {
    state.activeTopic = null;
    knowledgeCardEl.hidden = true;
    calloutBtns.forEach((btn) => btn.classList.remove('is-selected'));
  }

  function goToStep(newIndex, options = {}) {
    const { instant = false, emitImpulse = true } = options;
    const clamped = clamp(newIndex, 0, STAGES.length - 1);
    const stage = STAGES[clamped];
    const prevIndex = state.stepIndex;

    clearInputState();
    state.stepIndex = clamped;
    state.targetProgress = stage.progress;
    state.targetMyelin = stage.myelin;
    state.stepTimerMs = 0;
    state.lastPracticeTs = performance.now();
    state.decayNoticeUntil = 0;
    state.isUserCamera = false;

    if (instant || clamped < prevIndex) {
      state.impulses.length = 0;
    }

    if (clamped >= 7) {
      if (!state.isFused) {
        state.isFused = true;
        state.fusionAge = instant ? 2.6 : 0;
        if (!instant) audio.playConnectedChord();
      } else if (clamped >= 8 && emitImpulse && !instant) {
        spawnAxonImpulse(true);
        audio.playImpulse(1.0);
      }
    } else {
      state.isFused = false;
      state.fusionAge = 0;
      if (instant) {
        state.goldMix = 0;
        state.networkFade = 0;
        state.myelinLevel = 0;
      }
      if (emitImpulse && !instant && clamped > 0) {
        spawnAxonImpulse(true);
        audio.playImpulse(stage.progress);
      }
    }

    if (instant) {
      state.displayProgress = stage.progress;
      state.myelinLevel = stage.myelin;
      const goal = getCameraGoal();
      state.camX = goal.x;
      state.camY = goal.y;
      state.camZoom = goal.zoom;
      if (clamped >= 7) {
        state.goldMix = 1;
        state.networkFade = clamped === 7 ? 1 : 0.45;
      }
    }

    syncUI();
  }

  let lastAdvanceTs = 0;
  function advancePractice() {
    const now = performance.now();
    if (now - lastAdvanceTs < 140) return;
    lastAdvanceTs = now;

    if (state.stepIndex >= STAGES.length - 1) {
      goToStep(0, { instant: true, emitImpulse: false });
      return;
    }
    goToStep(state.stepIndex + 1, { instant: false, emitImpulse: true });
  }

  function triggerDecay() {
    const now = performance.now();
    clearInputState();
    state.lastPracticeTs = now;
    state.sleepReplayUntil = 0;
    audio.playDecayTone();

    if (state.stepIndex < 7) {
      const drop = state.stepIndex >= 3 ? 2 : 1;
      const nextStep = Math.max(0, state.stepIndex - drop);
      goToStep(nextStep, { instant: false, emitImpulse: false });
      state.spineStrength = 0.36;
      state.decayNoticeHtml = '中斷練習幾天，未強化的樹突棘與新路開始<span class="hl-coral">修剪退縮</span>……再練習一次救回來！';
      state.decayNoticeUntil = now + 3400;
    } else {
      if (state.stepIndex > 7) {
        goToStep(state.stepIndex - 1, { instant: false, emitImpulse: false });
      }
      state.decayNoticeHtml = '已連上並強化的突觸具有<span class="hl-gold">結構穩定性</span>，不會輕易消失！';
      state.decayNoticeUntil = now + 3400;
    }
    syncUI();
  }

  function triggerSleep() {
    const now = performance.now();
    clearInputState();
    state.lastPracticeTs = now;
    if (state.isAnxious) {
      setAnxiousMode(false);
    }
    state.sleepReplayUntil = now + 2900;
    audio.playSleepChord();

    if (state.stepIndex < 6) {
      goToStep(state.stepIndex + 1, { instant: false, emitImpulse: true });
      state.spineStrength = 1.0;
      state.decayNoticeHtml = '🌙 睡眠時大腦重播主幹，同時<span class="hl-cyan">修剪多餘岔路</span>、穩固樹突棘！';
      state.decayNoticeUntil = now + 3200;
    } else if (state.stepIndex === 7) {
      goToStep(8, { instant: false, emitImpulse: true });
      state.spineStrength = 1.0;
      state.decayNoticeHtml = '🌙 深層睡眠修剪雜訊岔路並強化突觸，促進<span class="hl-gold">髓鞘生成</span>！';
      state.decayNoticeUntil = now + 3200;
    } else {
      spawnAxonImpulse(true);
      state.spineStrength = 1.0;
      state.decayNoticeHtml = '🌙 睡眠慢波整理完成，多餘岔路已修剪、主幹迴路更<span class="hl-gold">穩固清晰</span>！';
      state.decayNoticeUntil = now + 3200;
    }
    syncUI();
  }

  function setAnxiousMode(enabled) {
    state.isAnxious = enabled;
    state.decayNoticeUntil = 0;
    moodToggleBtn.classList.toggle('is-active', enabled);
    moodToggleBtn.setAttribute('aria-pressed', String(enabled));
    if (!enabled) {
      audio.playImpulse(0.45);
    }
    syncUI();
  }

  function syncUI() {
    const stage = STAGES[state.stepIndex];
    const now = performance.now();
    stageSubtitleEl.innerHTML = stage.subtitleHtml;

    if (now < state.decayNoticeUntil && state.decayNoticeHtml) {
      bottomCaptionEl.innerHTML = state.decayNoticeHtml;
    } else if (state.isAnxious && state.stepIndex < 7) {
      bottomCaptionEl.innerHTML = '高壓焦慮（皮質醇干擾）：訊號雜訊增加，生長錐變得<span class="hl-coral">猶豫不穩</span>；試著切換回專注！';
    } else {
      bottomCaptionEl.innerHTML = stage.captionHtml;
    }

    const pctDisplay = Math.round(state.displayProgress * 100);
    progressValueEl.textContent = `${pctDisplay}%`;

    const isConnected = state.stepIndex >= 7;
    progressPillEl.classList.toggle('is-hidden', isConnected);
    progressPillEl.classList.toggle('is-near-target', state.stepIndex >= 5 && !isConnected);
    breakthroughMarkEl.classList.toggle('is-visible', state.stepIndex === 7 && state.fusionAge > 0.35);

    calloutMyelinEl.hidden = !(state.showLabels && state.stepIndex >= 8);
    if (isConnected) {
      calloutTargetTitleEl.textContent = '突觸連結已建立 ⓘ';
      calloutTargetSubEl.textContent = 'Synaptic Connection';
    } else {
      calloutTargetTitleEl.textContent = '突觸後目標位點 ⓘ';
      calloutTargetSubEl.textContent = 'Postsynaptic Target';
    }

    modeAutoBtn.classList.toggle('is-active', state.mode === 'auto');
    modeAutoBtn.setAttribute('aria-pressed', String(state.mode === 'auto'));
    modeInteractiveBtn.classList.toggle('is-active', state.mode === 'interactive');
    modeInteractiveBtn.setAttribute('aria-pressed', String(state.mode === 'interactive'));

    sleepBtn.hidden = state.mode !== 'interactive';
    decayBtn.hidden = state.mode !== 'interactive' || state.stepIndex === 0;

    practiceBtn.classList.remove('is-pulse', 'is-complete');
    if (state.mode === 'interactive') {
      if (state.stepIndex >= STAGES.length - 1) {
        practiceBtn.textContent = '↺ 再修一次新路';
        practiceBtn.classList.add('is-complete');
      } else {
        practiceBtn.textContent = `⚡ 練習一次 (${stage.step}/${STAGES.length})`;
        practiceBtn.classList.add('is-pulse');
      }
    } else {
      if (state.stepIndex >= STAGES.length - 1) {
        practiceBtn.textContent = '↺ 重播';
        practiceBtn.classList.add('is-complete');
      } else {
        practiceBtn.textContent = state.isPaused ? '▶ 繼續' : '⏸ 暫停';
      }
    }

    presStepLabelEl.textContent = `${stage.step} / ${STAGES.length}`;

    chipBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.step) === state.stepIndex);
    });

    stepDotBtns.forEach((dot) => {
      const idx = Number(dot.dataset.step);
      dot.classList.toggle('is-active', idx === state.stepIndex);
      dot.classList.toggle('is-done', idx < state.stepIndex);
    });
  }

  function setPresenterMode(enabled) {
    clearInputState();
    state.isPresenting = enabled;
    appShellEl.classList.toggle('is-presenting', enabled);
    presenterBarEl.hidden = !enabled;
    presentToggleBtn.classList.toggle('is-active', enabled);
    presentToggleBtn.setAttribute('aria-pressed', String(enabled));
    updateViewportMetrics();
    syncUI();
  }

  function setCompareMode(enabled) {
    state.showCompare = enabled;
    state.isUserCamera = false;
    compareToggleBtn.classList.toggle('is-active', enabled);
    compareToggleBtn.setAttribute('aria-pressed', String(enabled));
  }

  function setLabelsMode(enabled) {
    state.showLabels = enabled;
    labelToggleBtn.classList.toggle('is-active', enabled);
    labelToggleBtn.setAttribute('aria-pressed', String(enabled));
    anatomyOverlayEl.hidden = !enabled;
    if (!enabled) closeKnowledgeCard();
    syncUI();
  }

  // --- Interactive Canvas Pan & Zoom + Click Gesture ---
  const dragState = {
    activePointers: new Map(),
    isDragging: false,
    wasDragged: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastPinchDist: 0
  };

  function clearInputState() {
    dragState.activePointers.clear();
    dragState.isDragging = false;
    dragState.wasDragged = false;
    dragState.lastPinchDist = 0;
    canvas.classList.remove('is-dragging');
  }

  function triggerPrimaryCanvasTap() {
    if (state.mode === 'interactive') {
      advancePractice();
    } else if (state.stepIndex >= STAGES.length - 1) {
      goToStep(0, { instant: true, emitImpulse: false });
    } else {
      state.isPaused = !state.isPaused;
      clearInputState();
      syncUI();
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    dragState.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (dragState.activePointers.size === 1) {
      dragState.isDragging = true;
      dragState.wasDragged = false;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
    } else if (dragState.activePointers.size === 2) {
      const pts = Array.from(dragState.activePointers.values());
      dragState.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragState.wasDragged = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragState.activePointers.has(e.pointerId)) return;
    dragState.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (dragState.activePointers.size === 2) {
      const pts = Array.from(dragState.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (dragState.lastPinchDist > 0 && dist > 0) {
        const factor = dist / dragState.lastPinchDist;
        state.camZoom = clamp(state.camZoom * factor, 0.085, 1.75);
        state.isUserCamera = true;
      }
      dragState.lastPinchDist = dist;
      dragState.wasDragged = true;
      return;
    }

    if (dragState.isDragging) {
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;

      if (!dragState.wasDragged && Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 6) {
        dragState.wasDragged = true;
        canvas.classList.add('is-dragging');
      }

      if (dragState.wasDragged) {
        const totalScale = getBaseScale() * state.camZoom;
        state.camX -= dx / totalScale;
        state.camY -= dy / totalScale;
        state.isUserCamera = true;
      }
    }
  });

  function endPointer(e) {
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}
    if (dragState.activePointers.has(e.pointerId)) {
      dragState.activePointers.delete(e.pointerId);
    }
    if (dragState.activePointers.size === 0) {
      const shouldTap = dragState.isDragging && !dragState.wasDragged;
      dragState.isDragging = false;
      dragState.lastPinchDist = 0;
      canvas.classList.remove('is-dragging');
      if (shouldTap) {
        triggerPrimaryCanvasTap();
      }
    } else if (dragState.activePointers.size === 1) {
      const remaining = Array.from(dragState.activePointers.values())[0];
      dragState.lastX = remaining.x;
      dragState.lastY = remaining.y;
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const oldZoom = state.camZoom;
    const newZoom = clamp(oldZoom * factor, 0.085, 1.75);
    if (newZoom !== oldZoom) {
      const base = getBaseScale();
      const wxBefore = state.camX + (e.clientX - state.viewW * 0.5) / (base * oldZoom);
      const wyBefore = state.camY + (e.clientY - state.stageCenterY) / (base * oldZoom);
      state.camZoom = newZoom;
      state.camX = wxBefore - (e.clientX - state.viewW * 0.5) / (base * newZoom);
      state.camY = wyBefore - (e.clientY - state.stageCenterY) / (base * newZoom);
      state.isUserCamera = true;
    }
  }, { passive: false });

  // --- UI Control Handlers ---
  audioToggleBtn.addEventListener('click', () => {
    const on = audio.toggle();
    audioToggleBtn.classList.toggle('is-active', on);
    audioToggleBtn.setAttribute('aria-pressed', String(on));
    audioToggleBtn.querySelector('.btn-glyph').textContent = on ? '🔊' : '🔇';
  });

  moodToggleBtn.addEventListener('click', () => setAnxiousMode(!state.isAnxious));
  compareToggleBtn.addEventListener('click', () => setCompareMode(!state.showCompare));
  labelToggleBtn.addEventListener('click', () => setLabelsMode(!state.showLabels));
  presentToggleBtn.addEventListener('click', () => setPresenterMode(!state.isPresenting));
  presExitBtn.addEventListener('click', () => setPresenterMode(false));

  presPrevBtn.addEventListener('click', () => {
    goToStep(state.stepIndex - 1, { instant: false, emitImpulse: false });
  });
  presNextBtn.addEventListener('click', () => {
    goToStep(state.stepIndex + 1, { instant: false, emitImpulse: true });
  });

  calloutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      openKnowledgeTopic(btn.dataset.topic);
    });
  });

  kcCloseBtn.addEventListener('click', closeKnowledgeCard);

  modeAutoBtn.addEventListener('click', () => {
    clearInputState();
    state.mode = 'auto';
    state.isPaused = false;
    state.stepTimerMs = 0;
    syncUI();
  });

  modeInteractiveBtn.addEventListener('click', () => {
    clearInputState();
    state.mode = 'interactive';
    state.isPaused = false;
    state.lastPracticeTs = performance.now();
    syncUI();
  });

  sleepBtn.addEventListener('click', triggerSleep);
  decayBtn.addEventListener('click', triggerDecay);
  practiceBtn.addEventListener('click', triggerPrimaryCanvasTap);

  resetBtn.addEventListener('click', () => {
    state.isPaused = false;
    goToStep(0, { instant: true, emitImpulse: false });
  });

  chipBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      goToStep(Number(btn.dataset.step), { instant: true, emitImpulse: false });
    });
  });

  stepDotBtns.forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetStep = Number(dot.dataset.step);
      goToStep(targetStep, { instant: false, emitImpulse: targetStep > 0 });
    });
  });

  document.addEventListener('dblclick', (e) => {
    e.preventDefault();
  }, { passive: false });

  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('touchstart', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('touchstart', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape') {
      if (!knowledgeCardEl.hidden) closeKnowledgeCard();
      else if (state.isPresenting) setPresenterMode(false);
    } else if (e.code === 'Space') {
      e.preventDefault();
      triggerPrimaryCanvasTap();
    } else if (e.code === 'ArrowRight') {
      goToStep(state.stepIndex + 1, { instant: false, emitImpulse: true });
    } else if (e.code === 'ArrowLeft') {
      goToStep(state.stepIndex - 1, { instant: false, emitImpulse: false });
    }
  });

  window.addEventListener('blur', clearInputState);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputState();
  });
  window.addEventListener('resize', updateViewportMetrics);
  window.addEventListener('orientationchange', () => {
    setTimeout(updateViewportMetrics, 120);
  });

  // --- Optimized Drawing Routines (Zero shadowBlur) ---
  function drawSmoothClosedSoma(pts, time, scaleFactor) {
    const n = pts.length;
    ctx.beginPath();
    let firstMx = 0;
    let firstMy = 0;
    let prevX = 0;
    let prevY = 0;
    let startX = 0;
    let startY = 0;

    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const wobble = 1 + Math.sin(time * 1.4 + p.phase) * 0.024;
      const r = p.baseR * wobble * scaleFactor;
      const x = p.cx + Math.cos(p.angle) * r;
      const y = p.cy + Math.sin(p.angle) * r;

      if (i === 0) {
        startX = x;
        startY = y;
      } else {
        const mx = (prevX + x) * 0.5;
        const my = (prevY + y) * 0.5;
        if (i === 1) {
          firstMx = mx;
          firstMy = my;
          ctx.moveTo(mx, my);
        } else {
          ctx.quadraticCurveTo(prevX, prevY, mx, my);
        }
      }
      prevX = x;
      prevY = y;
    }
    const lastMx = (prevX + startX) * 0.5;
    const lastMy = (prevY + startY) * 0.5;
    ctx.quadraticCurveTo(prevX, prevY, lastMx, lastMy);
    ctx.quadraticCurveTo(startX, startY, firstMx, firstMy);
    ctx.closePath();
  }

  function drawHeroNeuron(neuron, time, goldT, isTargetNeuron) {
    const mainCol = mixColor(RGB_CYAN, RGB_GOLD, goldT);
    const coreCol = mixColor(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT);
    const somaScale = lerp(1, 0.78, goldT);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.24);
    ctx.lineWidth = 9.5;
    ctx.stroke(neuron.trunkPath);
    ctx.lineWidth = 5.4;
    ctx.stroke(neuron.midPath);

    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 4.6;
    ctx.stroke(neuron.trunkPath);
    ctx.lineWidth = 2.7;
    ctx.stroke(neuron.midPath);
    ctx.lineWidth = 1.65;
    ctx.stroke(neuron.twigPath);

    ctx.strokeStyle = coreCol;
    ctx.lineWidth = 1.85;
    ctx.stroke(neuron.trunkPath);

    if (goldT < 0.9) {
      const spineBoost = isTargetNeuron ? 1 : state.spineStrength;
      const spineAlpha = (1 - goldT * 0.78) * 0.9 * spineBoost;
      ctx.strokeStyle = mixRgba(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT, spineAlpha * 0.65);
      ctx.lineWidth = 1.0 * (0.65 + 0.35 * spineBoost);
      ctx.stroke(neuron.spineStalksPath);

      ctx.fillStyle = mixRgba(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT, spineAlpha);
      ctx.fill(neuron.spineHeadsPath);
    }

    const auraR = neuron.radius * somaScale * 2.15;
    if (goldT < 0.98) {
      ctx.globalAlpha = 1 - goldT;
      ctx.drawImage(SPRITES.somaCyan, neuron.cx - auraR, neuron.cy - auraR, auraR * 2, auraR * 2);
    }
    if (goldT > 0.02) {
      ctx.globalAlpha = goldT;
      ctx.drawImage(SPRITES.somaGold, neuron.cx - auraR, neuron.cy - auraR, auraR * 2, auraR * 2);
    }
    ctx.globalAlpha = 1;

    drawSmoothClosedSoma(neuron.soma, time, somaScale);
    ctx.fillStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.72);
    ctx.fill();
    ctx.lineWidth = isTargetNeuron ? 2.1 : 2.5;
    ctx.strokeStyle = coreCol;
    ctx.stroke();

    const nx = neuron.cx + neuron.nucleusOffset.x;
    const ny = neuron.cy + neuron.nucleusOffset.y;
    const nr = neuron.nucleusOffset.r * somaScale * (1 + Math.sin(time * 1.8) * 0.04);
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fillStyle = mixRgba([186, 248, 255], [255, 251, 214], goldT, 0.9);
    ctx.fill();
  }

  function drawDetourPathway(time) {
    const goldT = state.goldMix;
    const pulseFade = 1 - clamp(goldT * 1.45, 0, 1);
    const baseAlpha = lerp(0.74, 0.58, goldT);

    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Solid multi-synaptic relay axons (cyan before connection, morphing to gold in macro network)
    ctx.strokeStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.18);
    ctx.lineWidth = 6.2;
    ctx.stroke(detourPath);
    ctx.strokeStyle = mixRgba(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT, 0.56);
    ctx.lineWidth = 2.1;
    ctx.stroke(detourPath);

    // Compute which segment & relay the detour signal is currently traversing
    const cycle = (time * 0.22) % 1;
    const segFloat = cycle * 4;
    const activeSeg = Math.min(3, Math.floor(segFloat));
    const segLocal = segFloat - activeSeg;

    // 3 real relay interneurons stay visible at all zoom levels (morphing to gold on zoom-out)
    for (let i = 0; i < DETOUR_RELAYS.length; i++) {
      const r = DETOUR_RELAYS[i];
      const arriving = activeSeg === i && segLocal > 0.76;
      const departing = activeSeg === i + 1 && segLocal < 0.24;
      const flash = pulseFade * (arriving ? (segLocal - 0.76) / 0.24 : departing ? 1 - segLocal / 0.24 : 0);

      ctx.globalAlpha = lerp(0.68 + 0.32 * flash, 0.78, goldT);
      ctx.strokeStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.48);
      ctx.lineWidth = 2.1;
      ctx.stroke(r.trunkPath);
      ctx.lineWidth = 1.25;
      ctx.stroke(r.midPath);
      ctx.lineWidth = 0.85;
      ctx.stroke(r.twigPath);

      const auraR = r.radius * (2.1 + flash * 0.8);
      if (goldT < 0.98) {
        ctx.globalAlpha = (1 - goldT) * lerp(0.75, 0.9, flash);
        ctx.drawImage(SPRITES.somaCyan, r.cx - auraR, r.cy - auraR, auraR * 2, auraR * 2);
      }
      if (goldT > 0.02) {
        ctx.globalAlpha = goldT * 0.85;
        ctx.drawImage(SPRITES.somaGold, r.cx - auraR, r.cy - auraR, auraR * 2, auraR * 2);
      }

      ctx.globalAlpha = lerp(0.78 + 0.22 * flash, 0.88, goldT);
      drawSmoothClosedSoma(r.soma, time, 1);
      ctx.fillStyle = flash > 0.1
        ? `rgba(165, 243, 252, ${(0.65 + 0.3 * flash).toFixed(2)})`
        : mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.62);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = mixRgba(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT, 0.86);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r.cx + r.nucleusOffset.x, r.cy + r.nucleusOffset.y, r.nucleusOffset.r, 0, Math.PI * 2);
      ctx.fillStyle = mixRgba([224, 247, 255], [255, 251, 214], goldT, 0.88);
      ctx.fill();
    }

    // Detour impulse fades out once the direct golden shortcut connects
    if (pulseFade > 0.02) {
      const moveU = clamp((segLocal - 0.12) / 0.76, 0, 1);
      const pos = sampleSpline(detourSegments[activeSeg], moveU);
      ctx.globalAlpha = pulseFade * 0.92;
      ctx.drawImage(SPRITES.sparkCyan, pos.x - 14, pos.y - 14, 28, 28);
    }

    ctx.restore();
  }


  function drawOldHabitPathway(time) {
    if (!state.showCompare || state.networkFade > 0.55) return;
    const alpha = 1 - clamp(state.networkFade * 1.8, 0, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    drawHeroNeuron(heroOld, time, 0.85, true);

    // Mature thick axon
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(oldAxonSpline.points[0].x, oldAxonSpline.points[0].y);
    for (let i = 1; i < oldAxonSpline.points.length; i++) {
      ctx.lineTo(oldAxonSpline.points[i].x, oldAxonSpline.points[i].y);
    }
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Mature Myelin Sheaths
    for (let i = 0; i < oldMyelinSegments.length; i++) {
      const seg = oldMyelinSegments[i];
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.55)';
      ctx.lineWidth = 15;
      ctx.stroke(seg.path);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 11.5;
      ctx.stroke(seg.path);
    }

    // Fast saltatory action potentials
    for (let i = 0; i < state.oldImpulses.length; i++) {
      const pos = sampleSpline(oldAxonSpline, state.oldImpulses[i].u);
      ctx.drawImage(SPRITES.sparkGold, pos.x - 16, pos.y - 16, 32, 32);
    }

    // World comparison labels
    ctx.font = '700 13px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7, 16, 29, 0.88)';
    ctx.fillRect(-430, 52, 164, 26);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-430, 52, 164, 26);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('已熟練的舊路（秒傳）', -348, 69);

    ctx.restore();
  }

  function drawTargetBeacon(time) {
    if (state.goldMix > 0.95) return;
    const fade = 1 - state.goldMix;
    const pulse = (time * 0.75) % 1;

    ctx.beginPath();
    ctx.arc(TARGET_SITE.x, TARGET_SITE.y, 13 + pulse * 20, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(224, 247, 255, ${(1 - pulse) * 0.36 * fade})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(TARGET_SITE.x, TARGET_SITE.y, 13.5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(248, 250, 252, ${0.86 * fade})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(TARGET_SITE.x, TARGET_SITE.y, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.98 * fade})`;
    ctx.fill();
  }

  // --- Micro Synaptic Cleft Inset (Step 7 & Early Step 8) ---
  function drawSynapseInset(time) {
    const showStep7 = state.stepIndex === 6;
    const showStep8 = state.stepIndex >= 7 && state.fusionAge < 2.4 && state.camZoom > 0.55;
    if (!showStep7 && !showStep8) return;

    let alpha = 1;
    if (showStep8 && state.fusionAge > 1.7) {
      alpha = clamp(1 - (state.fusionAge - 1.7) / 0.7, 0, 1);
    }
    if (alpha <= 0.02) return;

    const lx = -14;
    const ly = -168;
    const lr = 56;
    const isConnected = state.stepIndex >= 7;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Leader line to TARGET_SITE
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(lx + lr * 0.7, ly + lr * 0.7);
    ctx.lineTo(TARGET_SITE.x - 10, TARGET_SITE.y - 10);
    ctx.strokeStyle = isConnected ? 'rgba(254, 240, 138, 0.7)' : 'rgba(165, 243, 252, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Circular microscope lens background
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 12, 24, 0.94)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isConnected ? '#fbbf24' : '#38d9f5';
    ctx.stroke();

    ctx.save();
    ctx.clip();

    // Presynaptic terminal (left)
    ctx.beginPath();
    ctx.arc(lx - 42, ly, 30, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.fillStyle = isConnected ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 217, 245, 0.32)';
    ctx.fill();
    ctx.strokeStyle = isConnected ? '#fef08a' : '#67e8f9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Postsynaptic membrane + 3 receptors (right)
    ctx.beginPath();
    ctx.arc(lx + 44, ly, 30, Math.PI * 0.52, Math.PI * 1.48);
    ctx.fillStyle = isConnected ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 217, 245, 0.25)';
    ctx.fill();
    ctx.strokeStyle = isConnected ? '#fef08a' : '#67e8f9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Receptor notches
    const recYs = [ly - 14, ly, ly + 14];
    for (const ry of recYs) {
      ctx.fillStyle = isConnected ? '#fef08a' : 'rgba(165, 243, 252, 0.75)';
      ctx.fillRect(lx + 14, ry - 2.5, 6, 5);
    }

    // Neurotransmitter vesicles crossing the cleft
    if (isConnected) {
      for (let i = 0; i < 6; i++) {
        const phase = (time * 1.4 + i * 0.16) % 1;
        const vx = lerp(lx - 14, lx + 14, phase);
        const vy = ly + Math.sin(i * 2.1 + phase * 3) * 14;
        ctx.beginPath();
        ctx.arc(vx, vy, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      }
    } else {
      // Waiting vesicles docked inside presynaptic terminal
      for (let i = 0; i < 4; i++) {
        const vy = ly - 15 + i * 10 + Math.sin(time * 3 + i) * 1.5;
        ctx.beginPath();
        ctx.arc(lx - 20, vy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#a5f3fc';
        ctx.fill();
      }
    }

    // Lens label
    ctx.font = '700 10px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isConnected ? '#fef08a' : '#bae6fd';
    ctx.fillText(isConnected ? '突觸傳導物質釋放' : '突觸間隙待連結', lx, ly + 40);

    ctx.restore();
    ctx.restore();
  }

  function drawGrowingAxonAndCone(time, goldT) {
    const u = clamp(state.displayProgress, 0.02, 1.0);
    const tip = sampleAxon(u);
    const endIdx = Math.max(1, Math.floor(tip.fIdx));
    const thicknessBoost = 1 + u * 0.45 + goldT * 0.42;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(axonSpline.points[0].x, axonSpline.points[0].y);
    for (let i = 1; i <= endIdx; i++) {
      ctx.lineTo(axonSpline.points[i].x, axonSpline.points[i].y);
    }
    ctx.lineTo(tip.x, tip.y);

    ctx.strokeStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.28);
    ctx.lineWidth = 13.5 * thicknessBoost;
    ctx.stroke();

    ctx.strokeStyle = mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.94);
    ctx.lineWidth = 5.4 * thicknessBoost;
    ctx.stroke();

    ctx.strokeStyle = mixRgba(RGB_CYAN_CORE, [255, 255, 240], goldT, 0.98);
    ctx.lineWidth = 2.3 * thicknessBoost;
    ctx.stroke();

    // Exploratory side branches (visible during learning, pruned cleanly on sleep or myelination)
    const branchKeep = 1 - state.pruningLevel;
    if (branchKeep > 0.02 && u > 0.25) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < PRUNING_BRANCHES.length; i++) {
        const b = PRUNING_BRANCHES[i];
        const growT = clamp((u - b.u) / 0.14, 0, 1) * branchKeep;
        if (growT <= 0.02) continue;

        const curEx = lerp(b.bx, b.ex, growT);
        const curEy = lerp(b.by, b.ey, growT);
        const curMx = lerp(b.bx, b.mx, growT);
        const curMy = lerp(b.by, b.my, growT);

        ctx.beginPath();
        ctx.moveTo(b.bx, b.by);
        ctx.quadraticCurveTo(curMx, curMy, curEx, curEy);
        ctx.strokeStyle = mixRgba(RGB_CYAN, [251, 146, 60], state.pruningLevel, 0.55 * branchKeep);
        ctx.lineWidth = 1.8 * growT;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(curEx, curEy, 2.2 * growT, 0, Math.PI * 2);
        ctx.fillStyle = mixRgba(RGB_CYAN_CORE, [254, 215, 170], state.pruningLevel, 0.78 * branchKeep);
        ctx.fill();
      }
      ctx.restore();
    }

    // Myelin Sheath Segments & Nodes of Ranvier (Steps 9-10)
    if (state.myelinLevel > 0.02) {
      const mAlpha = state.myelinLevel;
      const segsVisible = state.myelinLevel > 0.7 ? heroMyelinSegments.length : 3;
      ctx.save();
      for (let i = 0; i < segsVisible; i++) {
        const seg = heroMyelinSegments[i];
        ctx.globalAlpha = mAlpha * 0.45;
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 18.5;
        ctx.stroke(seg.path);

        ctx.globalAlpha = mAlpha * 0.85;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 13.5;
        ctx.stroke(seg.path);

        // Node of Ranvier bright spark node
        if (seg.nodePt) {
          ctx.globalAlpha = mAlpha;
          ctx.beginPath();
          ctx.arc(seg.nodePt.x, seg.nodePt.y, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Traveling Action Potential Impulses
    if (state.impulses.length > 0) {
      const sprite = goldT > 0.5 ? SPRITES.sparkGold : SPRITES.sparkCyan;
      const sprSize = state.myelinLevel > 0.4 ? 42 : 32;
      const half = sprSize * 0.5;
      for (let i = 0; i < state.impulses.length; i++) {
        const pos = sampleAxon(state.impulses[i].u);
        ctx.drawImage(sprite, pos.x - half, pos.y - half, sprSize, sprSize);
      }
    }

    // Growth Cone & Filopodia
    const coneVisibility = 1 - clamp((goldT - 0.1) * 1.4, 0, 1);
    if (coneVisibility > 0.02) {
      ctx.save();
      ctx.globalAlpha = coneVisibility;
      ctx.translate(tip.x, tip.y);
      ctx.rotate(tip.angle);

      const surge = 1 + state.surgePower * 0.42;
      const idleSeconds = (performance.now() - state.lastPracticeTs) / 1000;
      const isHesitating = state.mode === 'interactive' && state.stepIndex > 0 && state.stepIndex < 7 && idleSeconds > 2.4;
      const anxiousJitter = state.isAnxious ? Math.sin(time * 22) * 2.4 : 0;
      const tremor = (isHesitating ? Math.sin(time * 18) * 1.6 : 0) + anxiousJitter;

      const glowR = 24 * surge;
      ctx.drawImage(SPRITES.sparkCyan, 8 - glowR, -glowR, glowR * 2, glowR * 2);

      ctx.fillStyle = 'rgba(165, 243, 252, 0.52)';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.arc(4, 0, 14 * surge, -0.95, 0.95);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(224, 247, 255, 0.9)';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      const tipCoords = [];
      for (let i = 0; i < FILOPODIA.length; i++) {
        const f = FILOPODIA[i];
        const wave = Math.sin(time * f.speed + f.phase);
        const ang = f.relAngle + wave * 0.08;
        const len = (f.baseLen + wave * 5.2 + tremor) * surge;
        const fx = Math.cos(ang) * len;
        const fy = Math.sin(ang) * len;
        ctx.moveTo(2, 0);
        ctx.lineTo(fx, fy);
        tipCoords.push(fx, fy);
      }
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < tipCoords.length; i += 2) {
        const fx = tipCoords[i];
        const fy = tipCoords[i + 1];
        ctx.moveTo(fx + 2.35, fy);
        ctx.arc(fx, fy, 2.35, 0, Math.PI * 2);
      }
      ctx.moveTo(7.2, 0);
      ctx.arc(2, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Synaptic Fusion Burst Flash (Step 8)
    if (state.isFused && state.fusionAge < 1.35) {
      const burstT = clamp(state.fusionAge / 1.35, 0, 1);
      const radius = 18 + burstT * 125;
      ctx.globalAlpha = Math.pow(1 - burstT, 1.5);
      ctx.drawImage(SPRITES.burstGold, TARGET_SITE.x - radius, TARGET_SITE.y - radius, radius * 2, radius * 2);
      ctx.globalAlpha = 1;
    }
  }

  function computeRingAlphas(netFade, fusionAge) {
    const waveProgress = clamp((fusionAge - 0.55) * 1.45, 0, 6.5);
    const alphas = [0, 0, 0, 0, 0, 0];
    for (let r = 0; r < 6; r++) {
      const local = clamp(waveProgress - r * 0.45, 0, 1);
      alphas[r] = netFade * (0.25 + 0.75 * local);
    }
    return alphas;
  }

  function drawMacroNetwork(time, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    if (state.networkFade <= 0.01) return;

    const netFade = state.networkFade;
    const ringAlphas = computeRingAlphas(netFade, state.fusionAge);

    ctx.lineCap = 'round';

    for (let r = 0; r < 6; r++) {
      const a = ringAlphas[r] * 0.24;
      if (a <= 0.005) continue;
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.0;
      ctx.stroke(macroNet.deepRingPaths[r]);
    }

    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      const n = macroNet.deepNodes[i];
      const pad = n.size * 0.6;
      if (n.x + pad < viewMinX || n.x - pad > viewMaxX || n.y + pad < viewMinY || n.y - pad > viewMaxY) continue;
      const a = ringAlphas[n.ring] * 0.58;
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      const half = n.size * 0.5;
      ctx.drawImage(SPRITES.macroDeep[n.spriteIdx], n.x - half, n.y - half, n.size, n.size);
    }

    for (let r = 0; r < 6; r++) {
      const a = ringAlphas[r] * 0.46;
      if (a <= 0.005) continue;
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.stroke(macroNet.midRingPaths[r]);
    }

    ctx.globalAlpha = ringAlphas[0] * 0.72;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.2;
    ctx.stroke(macroNet.bridgePath);

    for (let i = 0; i < macroNet.midNodes.length; i++) {
      const n = macroNet.midNodes[i];
      const pad = n.size * 0.6;
      if (n.x + pad < viewMinX || n.x - pad > viewMaxX || n.y + pad < viewMinY || n.y - pad > viewMaxY) continue;
      const a = ringAlphas[n.ring];
      if (a <= 0.01) continue;
      const shimmer = 0.88 + 0.12 * Math.sin(time * 2.0 + n.phase);
      ctx.globalAlpha = a * shimmer;
      const half = n.size * 0.5;
      ctx.drawImage(SPRITES.macroMid[n.spriteIdx], n.x - half, n.y - half, n.size, n.size);
    }

    const { count, pAx, pAy, pCx, pCy, pBx, pBy, pPhase, pSpeed, pRing } = macroNet.pulses;
    const pulseSprite = SPRITES.sparkGold;
    for (let i = 0; i < count; i++) {
      const r = pRing[i];
      const a = ringAlphas[r];
      if (a <= 0.05) continue;

      const t = (time * pSpeed[i] + pPhase[i]) % 1;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const tt = 2 * mt * t;
      const t2 = t * t;
      const px = mt2 * pAx[i] + tt * pCx[i] + t2 * pBx[i];
      const py = mt2 * pAy[i] + tt * pCy[i] + t2 * pBy[i];

      if (px < viewMinX - 24 || px > viewMaxX + 24 || py < viewMinY - 24 || py > viewMaxY + 24) continue;
      ctx.globalAlpha = a * 0.92;
      ctx.drawImage(pulseSprite, px - 10, py - 10, 20, 20);
    }

    ctx.globalAlpha = 1;
  }

  function drawAmbientBackdrop(time) {
    const { count, xs, ys, rs, phases } = ambientDust;
    const colorPrefix = state.goldMix > 0.5 ? 'rgba(254, 249, 195,' : 'rgba(165, 243, 252,';
    for (let i = 0; i < count; i++) {
      const a = (0.08 + 0.08 * Math.sin(time * 1.1 + phases[i])).toFixed(3);
      ctx.fillStyle = `${colorPrefix}${a})`;
      ctx.beginPath();
      ctx.arc(xs[i], ys[i], rs[i], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Floating Pill & Scientific Callout Positioning ---
  function updateFloatingOverlays() {
    if (state.stepIndex < 7) {
      const tip = sampleAxon(state.displayProgress);
      const screenTip = worldToScreen(tip.x, tip.y);

      const pillW = progressPillEl.offsetWidth || 124;
      const pillH = progressPillEl.offsetHeight || 36;

      let px = screenTip.x + 28;
      if (px + pillW > state.viewW - 14) {
        px = screenTip.x - pillW - 22;
      }
      px = clamp(px, 14, Math.max(14, state.viewW - pillW - 14));

      const minY = state.safeTop + 6;
      const maxY = Math.max(minY, state.safeBottom - pillH - 6);
      const py = clamp(screenTip.y + 26, minY, maxY);

      if (Math.abs(px - state.lastPillX) > 0.25 || Math.abs(py - state.lastPillY) > 0.25) {
        state.lastPillX = px;
        state.lastPillY = py;
        progressPillEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    }

    if (state.showLabels) {
      const somaPt = worldToScreen(NEURON_A.x, NEURON_A.y - 48);
      const dendPt = worldToScreen(NEURON_A.x - 110, NEURON_A.y - 95);
      const tip = sampleAxon(state.displayProgress);
      const conePt = worldToScreen(tip.x, tip.y - 30);
      const targetPt = worldToScreen(TARGET_SITE.x, TARGET_SITE.y - 26);
      const myelinPt = worldToScreen(-36, 16);

      const positionCallout = (el, pt) => {
        const x = clamp(pt.x, 78, state.viewW - 78);
        const y = clamp(pt.y, state.safeTop + 44, state.safeBottom - 16);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      };

      positionCallout(calloutSomaEl, somaPt);
      positionCallout(calloutDendriteEl, dendPt);
      positionCallout(calloutConeEl, conePt);
      positionCallout(calloutTargetEl, targetPt);
      if (!calloutMyelinEl.hidden) {
        positionCallout(calloutMyelinEl, myelinPt);
      }
    }
  }

  // --- Read-Only Performance & Density Telemetry ---
  window.__neuralStats = {
    totalNeurons: macroNet.totalNeurons,
    totalEdges: macroNet.totalEdges,
    get lastDrawMs() {
      return state.lastDrawMs;
    },
    getVisibleNeuronCount() {
      const totalScale = getBaseScale() * state.camZoom;
      const halfW = (state.viewW * 0.5) / totalScale;
      const topSpan = state.stageCenterY / totalScale;
      const botSpan = (state.viewH - state.stageCenterY) / totalScale;
      const minX = state.camX - halfW;
      const maxX = state.camX + halfW;
      const minY = state.camY - topSpan;
      const maxY = state.camY + botSpan;
      let count = 0;
      const inView = (x, y) => x >= minX && x <= maxX && y >= minY && y <= maxY;
      if (inView(NEURON_A.x, NEURON_A.y)) count++;
      if (inView(NEURON_B.x, NEURON_B.y)) count++;
      if (state.networkFade > 0.1) {
        for (const n of macroNet.midNodes) if (inView(n.x, n.y)) count++;
        for (const n of macroNet.deepNodes) if (inView(n.x, n.y)) count++;
      }
      return count;
    }
  };

  // --- Main Animation Loop ---
  let lastFrameTs = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    const timeSec = now * 0.001;

    if (state.decayNoticeUntil > 0 && now >= state.decayNoticeUntil) {
      state.decayNoticeUntil = 0;
      syncUI();
    }

    if (state.mode === 'auto' && !state.isPaused) {
      state.stepTimerMs += dt * 1000;
      const currentStage = STAGES[state.stepIndex];
      if (state.stepTimerMs >= currentStage.holdMs) {
        if (state.stepIndex < STAGES.length - 1) {
          goToStep(state.stepIndex + 1, { instant: false, emitImpulse: true });
        } else {
          goToStep(0, { instant: true, emitImpulse: false });
        }
      }
    }

    let goalProgress = state.targetProgress;
    if (state.mode === 'interactive' && state.stepIndex > 0 && state.stepIndex < 7) {
      const idleSec = (now - state.lastPracticeTs) / 1000;
      if (idleSec > 2.4) {
        const retract = Math.min(0.026, (idleSec - 2.4) * 0.009);
        goalProgress = Math.max(STAGES[state.stepIndex - 1].progress + 0.02, state.targetProgress - retract);
      }
    }

    const prevDisplayPct = Math.round(state.displayProgress * 100);
    const progressRate = state.isAnxious ? 2.1 : 4.6;
    const anxiousWobble = state.isAnxious && state.stepIndex < 7 ? Math.sin(timeSec * 9.5) * 0.008 : 0;
    state.displayProgress = lerp(state.displayProgress, goalProgress + anxiousWobble, 1 - Math.exp(-dt * progressRate));
    const curDisplayPct = Math.round(state.displayProgress * 100);
    if (curDisplayPct !== prevDisplayPct) {
      progressValueEl.textContent = `${curDisplayPct}%`;
    }

    state.myelinLevel = lerp(state.myelinLevel, state.targetMyelin, 1 - Math.exp(-dt * 3.2));
    state.spineStrength = lerp(state.spineStrength, 1.0, 1 - Math.exp(-dt * 1.1));
    const shouldPrune = state.stepIndex >= 8 || now < state.sleepReplayUntil;
    state.pruningLevel = lerp(state.pruningLevel, shouldPrune ? 1 : 0, 1 - Math.exp(-dt * (shouldPrune ? 2.4 : 3.0)));
    state.surgePower = Math.max(0, state.surgePower - dt * 1.45);

    if (state.isFused) {
      state.fusionAge += dt;
      if (state.stepIndex === 7 && state.fusionAge > 0.35 && !breakthroughMarkEl.classList.contains('is-visible')) {
        breakthroughMarkEl.classList.add('is-visible');
      }
      if (state.fusionAge > 0.4) {
        state.goldMix = lerp(state.goldMix, 1, 1 - Math.exp(-dt * 2.1));
      }
      const targetNetFade = state.stepIndex === 7 ? 1 : 0.42;
      if (state.fusionAge > 0.55) {
        state.networkFade = lerp(state.networkFade, targetNetFade, 1 - Math.exp(-dt * 1.9));
      }

      const fireChance = state.stepIndex >= 9 ? 2.8 : state.stepIndex === 8 ? 2.1 : 1.5;
      if (Math.random() < dt * fireChance && state.impulses.length < 4) {
        const spd = state.stepIndex >= 9 ? 2.35 : state.stepIndex >= 8 ? 1.55 : 0.78;
        state.impulses.push({ u: 0, speed: spd, maxU: 1.0 });
      }
    } else {
      state.goldMix = lerp(state.goldMix, 0, 1 - Math.exp(-dt * 5.0));
      state.networkFade = lerp(state.networkFade, 0, 1 - Math.exp(-dt * 5.0));
    }

    // Old Habit Pathway rapid saltatory impulses
    if (state.showCompare) {
      state.oldPulseTimer += dt;
      if (state.oldPulseTimer >= 0.72) {
        state.oldPulseTimer = 0;
        if (state.oldImpulses.length < 3) {
          state.oldImpulses.push({ u: 0, speed: 2.2 });
        }
      }
      for (let i = state.oldImpulses.length - 1; i >= 0; i--) {
        state.oldImpulses[i].u += state.oldImpulses[i].speed * dt;
        if (state.oldImpulses[i].u >= 1) state.oldImpulses.splice(i, 1);
      }
    }

    for (let i = state.impulses.length - 1; i >= 0; i--) {
      const imp = state.impulses[i];
      imp.u += imp.speed * dt;
      if (imp.u >= imp.maxU) {
        if (!state.isFused) state.surgePower = Math.max(state.surgePower, 0.9);
        state.impulses.splice(i, 1);
      }
    }

    if (!state.isUserCamera) {
      const camGoal = getCameraGoal();
      const camRate = state.isFused ? 2.0 : 3.4;
      const camAlpha = 1 - Math.exp(-dt * camRate);
      state.camX = lerp(state.camX, camGoal.x, camAlpha);
      state.camY = lerp(state.camY, camGoal.y, camAlpha);
      state.camZoom = lerp(state.camZoom, camGoal.zoom, camAlpha);
    }

    const drawStart = performance.now();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bgCanvas, 0, 0);

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    if (state.goldMix > 0.02) {
      ctx.globalAlpha = 0.22 * state.goldMix;
      const gR = Math.max(state.viewW, state.viewH) * 0.55;
      ctx.drawImage(SPRITES.somaGold, state.viewW * 0.5 - gR, state.stageCenterY - gR, gR * 2, gR * 2);
      ctx.globalAlpha = 1;
    }

    // Sleep Consolidation Deep-Indigo Night Overlay + Slow-Wave Ripples
    const isSleeping = now < state.sleepReplayUntil;
    if (isSleeping) {
      const remain = clamp((state.sleepReplayUntil - now) / 2900, 0, 1);
      const sleepAlpha = Math.sin(remain * Math.PI);
      ctx.fillStyle = `rgba(15, 23, 66, ${(0.42 * sleepAlpha).toFixed(3)})`;
      ctx.fillRect(0, 0, state.viewW, state.viewH);

      const waveT = (now * 0.0007) % 1;
      const maxR = Math.min(state.viewW, state.viewH) * 0.48;
      ctx.strokeStyle = `rgba(129, 140, 248, ${(0.32 * sleepAlpha * (1 - waveT)).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.viewW * 0.5, state.stageCenterY, 40 + waveT * maxR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anxiety Cortisol Stress Interference Tint
    if (state.isAnxious && !isSleeping) {
      const pulse = 0.08 + 0.04 * Math.sin(timeSec * 6.5);
      ctx.fillStyle = `rgba(159, 18, 57, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, state.viewW, state.viewH);
    }

    const totalScale = getBaseScale() * state.camZoom;
    const halfWorldW = (state.viewW * 0.5) / totalScale;
    const topWorldSpan = state.stageCenterY / totalScale;
    const botWorldSpan = (state.viewH - state.stageCenterY) / totalScale;
    const viewMinX = state.camX - halfWorldW;
    const viewMaxX = state.camX + halfWorldW;
    const viewMinY = state.camY - topWorldSpan;
    const viewMaxY = state.camY + botWorldSpan;

    ctx.save();
    ctx.translate(state.viewW * 0.5, state.stageCenterY);
    ctx.scale(totalScale, totalScale);
    ctx.translate(-state.camX, -state.camY);

    drawAmbientBackdrop(timeSec);
    drawMacroNetwork(timeSec, viewMinX, viewMaxX, viewMinY, viewMaxY);
    drawDetourPathway(timeSec);
    drawOldHabitPathway(timeSec);
    drawHeroNeuron(heroB, timeSec, state.goldMix, true);
    drawHeroNeuron(heroA, timeSec, state.goldMix, false);
    drawTargetBeacon(timeSec);
    drawGrowingAxonAndCone(timeSec, state.goldMix);
    drawSynapseInset(timeSec);

    ctx.restore();

    state.lastDrawMs = performance.now() - drawStart;

    updateFloatingOverlays();
    requestAnimationFrame(tick);
  }

  // --- URL Parameter Initialization & Bootstrap ---
  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'interactive') {
      state.mode = 'interactive';
    }
    if (params.get('labels') === '1') {
      setLabelsMode(true);
    }
    if (params.get('compare') === '1') {
      setCompareMode(true);
    }
    if (params.get('mood') === 'anxious') {
      setAnxiousMode(true);
    }
    if (params.get('present') === '1') {
      setPresenterMode(true);
    }
    const stepParam = params.get('step');
    if (stepParam !== null && stepParam !== '') {
      const parsed = Number(stepParam);
      if (Number.isFinite(parsed)) {
        goToStep(clamp(Math.round(parsed), 0, STAGES.length - 1), { instant: true, emitImpulse: false });
        return;
      }
    }
    goToStep(0, { instant: true, emitImpulse: false });
  }

  updateViewportMetrics();
  applyUrlParams();
  requestAnimationFrame(tick);
})();
