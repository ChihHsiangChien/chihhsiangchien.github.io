(() => {
  'use strict';

  // --- Continuous Phase Copy Helper (Replaces rigid 10-step script) ---
  function getPhaseInfo(progress, myelin) {
    if (progress < 0.45) {
      return {
        subtitleHtml: '<span class="sub-micro">探索期 · 多數區域尚未連結</span>',
        captionHtml: '點擊任意神經元觸發放電與生長；從任一神經元<span class="hl-cyan">拖曳</span>到另一顆可指定新目標。',
        inspireText: '剛開始覺得陌生很正常，因為這片星圖裡的路都還沒鋪好。'
      };
    }
    if (progress < 0.995) {
      return {
        subtitleHtml: `可塑性延伸 <span class="sub-count">${Math.round(progress * 100)}%</span> · 多點同步試探`,
        captionHtml: '不只主軸突在延伸，周圍神經元也陸續伸出試探分支；<span class="hl-cyan">跨區串聯</span>正在發生。',
        inspireText: '每一次看似微小的重複，都在悄悄改寫大腦的地形。'
      };
    }
    if (myelin < 0.35) {
      return {
        subtitleHtml: '<span class="sub-gold">迴路接通 · 突觸連鎖放電</span>',
        captionHtml: '主迴路與多個區域已建立突觸連結！繼續刺激或點擊<span class="hl-gold">睡眠鞏固</span>可加速髓鞘化。',
        inspireText: '通了！那一刻的豁然開朗，是大腦把星火連成星海的瞬間。'
      };
    }
    return {
      subtitleHtml: `<span class="sub-gold">髓鞘高速化 ${Math.round(myelin * 100)}%</span> · 跳躍傳導`,
      captionHtml: '寡突膠質細胞替活躍軸突裹上<span class="hl-gold">髓鞘絕緣層</span>，訊號傳遞變得高速且穩定！',
      inspireText: '曾經讓你苦惱的難題，如今已成為你大腦裡最閃耀的高速公路。'
    };
  }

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

  // --- Neural Injury Scenarios Metadata ---
  const INJURY_SCENARIOS = {
    none: {
      subtitleHtml: null,
      conscious: { text: '清醒', cls: 'status-ok' },
      autonomic: { text: '自主維持', cls: 'status-ok' },
      recovery: { text: '正常學習', cls: 'status-ok' },
      explain: '選擇上方情境，觀察不同腦區神經元受損後，對「意識」與「生命徵象」造成的差異。'
    },
    focal: {
      subtitleHtml: '<span class="hl-coral">局部腦區損傷</span> · 周圍可塑性繞道代償',
      conscious: { text: '清醒', cls: 'status-ok' },
      autonomic: { text: '自主維持', cls: 'status-ok' },
      recovery: { text: '可繞道代償', cls: 'status-warn' },
      explain: '局部血管阻塞造成少數神經元凋亡（暗紅疤痕區），但周圍健康神經元仍可透過「點擊刺激」或「拖曳牽線」建立繞道突觸，逐步恢復功能。',
      noticeHtml: '局部損傷：暗紅區神經元已凋亡，試著點擊或拖曳<span class="hl-cyan">周圍健康神經元</span>建立繞道新路！'
    },
    vegetative: {
      subtitleHtml: '<span class="hl-coral">大腦皮質廣泛缺氧</span> · 植物人狀態（腦幹存活）',
      conscious: { text: '喪失（皮質壞死）', cls: 'status-crit' },
      autonomic: { text: '自主維持（節律脈動）', cls: 'status-warn' },
      recovery: { text: '極低（不可逆）', cls: 'status-crit' },
      explain: '嚴重缺氧使大腦皮質神經元大量凋亡，失去意識與思考能力；但下方「腦幹自律中樞」仍持續規律放電，維持自主呼吸、心跳與睡眠週期（非腦死）。',
      noticeHtml: '植物人狀態：<span class="hl-coral">大腦皮質</span>無法傳導意識訊號，僅下方<span class="hl-gold">腦幹自律中樞</span>維持心跳與呼吸！'
    },
    braindeath: {
      subtitleHtml: '<span class="hl-coral">全腦與腦幹不可逆受損</span> · 腦死狀態',
      conscious: { text: '完全喪失', cls: 'status-crit' },
      autonomic: { text: '停止（需呼吸器）', cls: 'status-crit' },
      recovery: { text: '無（不可逆）', cls: 'status-crit' },
      explain: '當全腦與腦幹神經元皆因重創或長期缺氧而壞死時，不僅意識永久喪失，連自主呼吸、心跳調節與腦幹反射（如瞳孔對光反射）也完全停止。',
      noticeHtml: '腦死狀態：包含<span class="hl-coral">腦幹</span>在內的全腦神經迴路已停止運作，無法維持自主生命徵象。'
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
    macroMid: [],
    macroDeep: [],
    macroMidTips: [],
    macroDeepTips: []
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

  // Bake Macro Neuron Sprites using the EXACT same buildHeroNeuron geometry & visual style
  function createMacroNeuronSprite(seed, isDeep) {
    const size = isDeep ? 540 : 700;
    const c = makeOffscreen(size, size);
    const g = c.getContext('2d');
    const rng = mulberry32(seed);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const radius = isDeep ? 30 : 40;
    const angles = [
      -2.35 + (rng() - 0.5) * 0.35,
      -0.95 + (rng() - 0.5) * 0.35,
      0.55 + (rng() - 0.5) * 0.35,
      2.25 + (rng() - 0.5) * 0.35
    ];
    const neuron = buildHeroNeuron(cx, cy, radius, angles, seed);

    g.lineCap = 'round';
    g.lineJoin = 'round';

    g.strokeStyle = 'rgba(56, 217, 245, 0.24)';
    g.lineWidth = 9.5;
    g.stroke(neuron.trunkPath);
    g.lineWidth = 5.4;
    g.stroke(neuron.midPath);

    g.strokeStyle = 'rgb(56, 217, 245)';
    g.lineWidth = 4.6;
    g.stroke(neuron.trunkPath);
    g.lineWidth = 2.7;
    g.stroke(neuron.midPath);
    g.lineWidth = 1.65;
    g.stroke(neuron.twigPath);

    g.strokeStyle = 'rgb(165, 243, 252)';
    g.lineWidth = 1.85;
    g.stroke(neuron.trunkPath);

    g.strokeStyle = 'rgba(165, 243, 252, 0.58)';
    g.lineWidth = 1.0;
    g.stroke(neuron.spineStalksPath);
    g.fillStyle = 'rgba(165, 243, 252, 0.9)';
    g.fill(neuron.spineHeadsPath);

    const auraR = radius * 2.15;
    g.drawImage(SPRITES.somaCyan, cx - auraR, cy - auraR, auraR * 2, auraR * 2);

    // Closed organic soma contour
    const pts = neuron.soma;
    const n = pts.length;
    g.beginPath();
    let firstMx = 0, firstMy = 0, prevX = 0, prevY = 0, startX = 0, startY = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const x = p.cx + Math.cos(p.angle) * p.baseR;
      const y = p.cy + Math.sin(p.angle) * p.baseR;
      if (i === 0) {
        startX = x; startY = y;
      } else {
        const mx = (prevX + x) * 0.5;
        const my = (prevY + y) * 0.5;
        if (i === 1) {
          firstMx = mx; firstMy = my;
          g.moveTo(mx, my);
        } else {
          g.quadraticCurveTo(prevX, prevY, mx, my);
        }
      }
      prevX = x; prevY = y;
    }
    g.quadraticCurveTo(prevX, prevY, (prevX + startX) * 0.5, (prevY + startY) * 0.5);
    g.quadraticCurveTo(startX, startY, firstMx, firstMy);
    g.closePath();

    g.fillStyle = 'rgba(56, 217, 245, 0.72)';
    g.fill();
    g.lineWidth = 2.3;
    g.strokeStyle = 'rgb(165, 243, 252)';
    g.stroke();

    const nx = cx + neuron.nucleusOffset.x;
    const ny = cy + neuron.nucleusOffset.y;
    g.beginPath();
    g.arc(nx, ny, neuron.nucleusOffset.r, 0, Math.PI * 2);
    g.fillStyle = 'rgba(186, 248, 255, 0.9)';
    g.fill();

    const normTips = neuron.tips.map((pt) => ({
      dx: (pt.x - cx) / size,
      dy: (pt.y - cy) / size
    }));
    return { canvas: c, tips: normTips };
  }

  const midBaked = Array.from({ length: 8 }, (_, idx) => createMacroNeuronSprite(5100 + idx * 97, false));
  const deepBaked = Array.from({ length: 4 }, (_, idx) => createMacroNeuronSprite(7300 + idx * 131, true));
  SPRITES.macroMid = midBaked.map((b) => b.canvas);
  SPRITES.macroMidTips = midBaked.map((b) => b.tips);
  SPRITES.macroDeep = deepBaked.map((b) => b.canvas);
  SPRITES.macroDeepTips = deepBaked.map((b) => b.tips);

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
        size: isDeep ? 410 + rng() * 80 : 610 + rng() * 95,
        phase: rng() * Math.PI * 2
      });
    }
    return accepted;
  }

  function getMacroNodeTip(node, isDeep, fromX, fromY) {
    const tipPool = isDeep ? SPRITES.macroDeepTips[node.spriteIdx] : SPRITES.macroMidTips[node.spriteIdx];
    let best = { x: node.x, y: node.y };
    let bestD = Infinity;
    for (let i = 0; i < tipPool.length; i++) {
      const tx = node.x + tipPool[i].dx * node.size;
      const ty = node.y + tipPool[i].dy * node.size;
      const d = Math.hypot(tx - fromX, ty - fromY);
      if (d < bestD) {
        bestD = d;
        best = { x: tx, y: ty };
      }
    }
    return best;
  }

  function getSomaHillock(ax, ay, bx, by, somaRadius) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: ax + (dx / len) * somaRadius * 0.85,
      y: ay + (dy / len) * somaRadius * 0.85
    };
  }

  function connectLayerEdges(rng, nodes, maxNeighborDist, minLinks, maxLinks, bendAmount, layerTag) {
    const edges = [];
    const seen = new Set();
    const isDeep = layerTag === 'deep';

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.activation = 0;
      a.edgeIndices = [];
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
        const targetTip = getMacroNodeTip(b, isDeep, a.x, a.y);
        const startPt = { x: a.x, y: a.y };
        const mx = (startPt.x + targetTip.x) * 0.5;
        const my = (startPt.y + targetTip.y) * 0.5;
        const dx = targetTip.x - startPt.x;
        const dy = targetTip.y - startPt.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = (rng() - 0.5) * bendAmount;
        const ring = Math.min(a.ring, b.ring);
        const isBaseline = rng() < 0.14;
        const unlockThreshold = isBaseline
          ? 0
          : clamp(0.08 + ring * 0.08 + rng() * 0.58, 0.08, 0.96);

        edges.push({
          layer: layerTag,
          aIdx: i,
          bIdx: j,
          ax: startPt.x,
          ay: startPt.y,
          cx: mx + (-dy / len) * bend,
          cy: my + (dx / len) * bend,
          bx: targetTip.x,
          by: targetTip.y,
          ring,
          phase: rng(),
          speed: 0.24 + rng() * 0.38,
          isBaseline,
          unlockThreshold,
          growth: isBaseline ? 1 : 0,
          manualBoost: 0
        });
      }
    }

    for (let eIdx = 0; eIdx < edges.length; eIdx++) {
      const e = edges[eIdx];
      nodes[e.aIdx].edgeIndices.push(eIdx);
      nodes[e.bIdx].edgeIndices.push(eIdx);
    }
    return edges;
  }

  function buildMacroNetwork() {
    const rng = mulberry32(86009);
    const midNodes = generateJitteredLayer(rng, 3900, 2850, 440, 400, 0.72, 230, 225, 142, false);
    const deepNodes = generateJitteredLayer(rng, 4050, 2950, 380, 350, 0.8, 185, 250, 180, true);

    const midEdges = connectLayerEdges(rng, midNodes, 680, 2, 4, 105, 'mid');
    const deepEdges = connectLayerEdges(rng, deepNodes, 600, 2, 3, 90, 'deep');

    const bridgeEdges = [];
    const connectHeroToMid = (hero, heroId, maxBridges) => {
      const candidates = [];
      for (let i = 0; i < midNodes.length; i++) {
        const n = midNodes[i];
        const d = Math.hypot(n.x - hero.cx, n.y - hero.cy);
        if (d < 680) candidates.push({ n, i, d });
      }
      candidates.sort((a, b) => a.d - b.d);

      for (let k = 0; k < Math.min(maxBridges, candidates.length); k++) {
        const target = candidates[k].n;
        const targetIdx = candidates[k].i;
        let bestTip = { x: hero.cx, y: hero.cy };
        let bestD = Infinity;
        for (const tip of hero.tips) {
          const td = Math.hypot(tip.x - target.x, tip.y - target.y);
          if (td < bestD) {
            bestD = td;
            bestTip = tip;
          }
        }
        const targetDendTip = getMacroNodeTip(target, false, bestTip.x, bestTip.y);
        const mx = (bestTip.x + targetDendTip.x) * 0.5;
        const my = (bestTip.y + targetDendTip.y) * 0.5;
        const dx = targetDendTip.x - bestTip.x;
        const dy = targetDendTip.y - bestTip.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = (rng() - 0.5) * 65;
        const isBaseline = k === 0 && heroId === 'B';
        bridgeEdges.push({
          layer: 'bridge',
          heroId,
          bIdx: targetIdx,
          ax: bestTip.x,
          ay: bestTip.y,
          cx: mx + (-dy / len) * bend,
          cy: my + (dx / len) * bend,
          bx: targetDendTip.x,
          by: targetDendTip.y,
          ring: 0,
          phase: rng(),
          speed: 0.35 + rng() * 0.35,
          isBaseline,
          unlockThreshold: isBaseline ? 0 : clamp(0.18 + k * 0.12 + rng() * 0.14, 0.18, 0.86),
          growth: isBaseline ? 1 : 0,
          manualBoost: 0
        });
      }
    };

    connectHeroToMid(heroA, 'A', 6);
    connectHeroToMid(heroB, 'B', 6);

    // Designate a small lower-center cluster of midNodes as Brainstem Autonomic Center
    const brainstemCandidates = midNodes
      .map((n, idx) => ({ n, idx, d: Math.hypot(n.x - 40, n.y - 680) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
    let bsSumX = 0;
    let bsSumY = 0;
    for (let i = 0; i < brainstemCandidates.length; i++) {
      const item = brainstemCandidates[i];
      item.n.isBrainstem = true;
      bsSumX += item.n.x;
      bsSumY += item.n.y;
    }
    const bsCenter = brainstemCandidates.length > 0
      ? { x: bsSumX / brainstemCandidates.length, y: bsSumY / brainstemCandidates.length }
      : { x: 40, y: 680 };

    const allEdges = [...deepEdges, ...midEdges, ...bridgeEdges];

    return {
      midNodes,
      deepNodes,
      midEdges,
      deepEdges,
      bridgeEdges,
      allEdges,
      brainstemCenter: bsCenter,
      totalNeurons: midNodes.length + deepNodes.length + 2,
      totalEdges: allEdges.length + 1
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
  const viewMicroBtn = document.getElementById('viewMicroBtn');
  const viewOverviewBtn = document.getElementById('viewOverviewBtn');
  const inspireToggleBtn = document.getElementById('inspireToggle');
  const inspireBannerEl = document.getElementById('inspireBanner');
  const inspireSubEl = document.getElementById('inspireSub');
  const networkConnValueEl = document.getElementById('networkConnValue');
  const panoramaHintEl = document.getElementById('panoramaHint');
  const moodToggleBtn = document.getElementById('moodToggle');
  const compareToggleBtn = document.getElementById('compareToggle');
  const labelToggleBtn = document.getElementById('labelToggle');
  const presentToggleBtn = document.getElementById('presentToggle');
  const presenterBarEl = document.getElementById('presenterBar');
  const presPrevBtn = document.getElementById('presPrevBtn');
  const presNextBtn = document.getElementById('presNextBtn');
  const presStepLabelEl = document.getElementById('presStepLabel');
  const presViewBtn = document.getElementById('presViewBtn');
  const presExitBtn = document.getElementById('presExitBtn');

  const modeAutoBtn = document.getElementById('modeAutoBtn');
  const modeInteractiveBtn = document.getElementById('modeInteractiveBtn');
  const sleepBtn = document.getElementById('sleepBtn');
  const decayBtn = document.getElementById('decayBtn');
  const injuryBtn = document.getElementById('injuryBtn');
  const resetBtn = document.getElementById('resetBtn');
  const injuryPanelEl = document.getElementById('injuryPanel');
  const injuryRestoreBtn = document.getElementById('injuryRestoreBtn');
  const injConsciousValEl = document.getElementById('injConsciousVal');
  const injAutonomicValEl = document.getElementById('injAutonomicVal');
  const injRecoveryValEl = document.getElementById('injRecoveryVal');
  const injuryExplainEl = document.getElementById('injuryExplain');
  const injuryScenarioBtns = document.querySelectorAll('.injury-scenario-btn');
  const plasticityFillEl = document.getElementById('plasticityFill');
  const plasticityPctLabelEl = document.getElementById('plasticityPctLabel');
  const myelinFillEl = document.getElementById('myelinFill');
  const myelinPctLabelEl = document.getElementById('myelinPctLabel');

  // --- Background Offscreen Cache ---
  const bgCanvas = makeOffscreen(2, 2);
  const bgCtx = bgCanvas.getContext('2d', { alpha: false });

  // --- Application State ---
  const state = {
    mode: 'interactive',
    viewMode: 'micro',
    showInspire: false,
    isPaused: false,
    showLabels: false,
    showCompare: false,
    isAnxious: false,
    isPresenting: false,
    injuryMode: 'none',
    showInjuryPanel: false,
    heroADamaged: false,
    heroBDamaged: false,
    autonomicTimer: 0,
    focalCenter: { x: -480, y: -180, r: 470 },
    activeTopic: null,
    displayProgress: 0.16,
    targetProgress: 0.16,
    myelinLevel: 0,
    targetMyelin: 0,
    pruningLevel: 0,
    spineStrength: 1.0,
    goldMix: 0,
    networkFade: 1,
    fusionAge: 0,
    isFused: false,
    lastPracticeTs: performance.now(),
    sleepReplayUntil: 0,
    decayNoticeUntil: 0,
    decayNoticeHtml: '',
    surgePower: 0,
    impulses: [],
    oldImpulses: [],
    oldPulseTimer: 0,
    hoveredNode: null,
    lastFiredNode: null,
    lastFiredTs: 0,
    focusedPathway: null,
    breakthroughUntil: 0,
    wireDrag: { active: false, startNode: null, worldX: 0, worldY: 0, targetNode: null },
    customEdges: [],
    ripples: [],
    macroSparks: [],
    networkConnPct: 14,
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
    if (state.viewMode === 'overview') {
      return { x: 10, y: -32, zoom: 0.175 };
    }
    if (state.showCompare && !state.isFused) {
      return { x: -215, y: 55, zoom: 0.76 };
    }
    if (!state.isFused) {
      const u = clamp(state.targetProgress, 0.16, 0.99);
      const tip = sampleAxon(u);
      const blendToTip = clamp((u - 0.16) / 0.69, 0, 1);
      return {
        x: lerp(-162, tip.x - 10, blendToTip),
        y: lerp(112, tip.y - 12, blendToTip),
        zoom: lerp(1.02, 1.14, blendToTip)
      };
    }
    if (state.targetMyelin < 0.2 && state.fusionAge < 1.8) {
      return { x: 48, y: -92, zoom: 1.08 };
    }
    return { x: -24, y: -6, zoom: 0.78 };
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
    const speed = state.myelinLevel > 0.5 ? 2.35 : state.isFused ? 1.55 : 0.85;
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

  function resetSimulation(instant = true) {
    clearInputState();
    state.targetProgress = 0.16;
    state.targetMyelin = 0;
    state.isFused = false;
    state.fusionAge = 0;
    state.lastPracticeTs = performance.now();
    state.decayNoticeUntil = 0;
    state.impulses.length = 0;
    state.customEdges.length = 0;
    state.lastFiredNode = null;
    state.focusedPathway = null;
    state.breakthroughUntil = 0;
    state.ripples.length = 0;
    state.macroSparks.length = 0;
    state.isUserCamera = false;
    state.injuryMode = 'none';
    state.heroADamaged = false;
    state.heroBDamaged = false;
    state.autonomicTimer = 0;

    for (let i = 0; i < macroNet.midNodes.length; i++) {
      macroNet.midNodes[i].damaged = false;
      macroNet.midNodes[i].activation = 0;
    }
    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      macroNet.deepNodes[i].damaged = false;
      macroNet.deepNodes[i].activation = 0;
    }
    for (let i = 0; i < macroNet.allEdges.length; i++) {
      const e = macroNet.allEdges[i];
      e.manualBoost = 0;
      e.damaged = false;
      if (instant) e.growth = e.isBaseline ? 1 : 0;
    }

    if (instant) {
      state.displayProgress = 0.16;
      state.myelinLevel = 0;
      state.goldMix = 0;
      const goal = getCameraGoal();
      state.camX = goal.x;
      state.camY = goal.y;
      state.camZoom = goal.zoom;
    }
    state.networkFade = 1;
    syncUI();
  }

  function isNodeDamaged(hit) {
    if (!hit) return false;
    if (hit.kind === 'heroA') return state.heroADamaged;
    if (hit.kind === 'heroB') return state.heroBDamaged;
    return Boolean(hit.node && hit.node.damaged);
  }

  function isEdgeDamaged(e) {
    if (!e) return false;
    if (e.damaged) return true;
    if (e.layer === 'mid') {
      return Boolean(macroNet.midNodes[e.aIdx]?.damaged || macroNet.midNodes[e.bIdx]?.damaged);
    }
    if (e.layer === 'deep') {
      return Boolean(macroNet.deepNodes[e.aIdx]?.damaged || macroNet.deepNodes[e.bIdx]?.damaged);
    }
    if (e.layer === 'bridge') {
      const heroDamaged = e.heroId === 'A' ? state.heroADamaged : state.heroBDamaged;
      return Boolean(heroDamaged || macroNet.midNodes[e.bIdx]?.damaged);
    }
    return false;
  }

  function applyInjuryMode(mode) {
    clearInputState();
    state.injuryMode = mode || 'none';
    state.autonomicTimer = 0;
    state.decayNoticeUntil = 0;
    state.sleepReplayUntil = 0;

    // Clear previous damage markers
    state.heroADamaged = false;
    state.heroBDamaged = false;
    for (let i = 0; i < macroNet.midNodes.length; i++) {
      macroNet.midNodes[i].damaged = false;
      macroNet.midNodes[i].activation = 0;
    }
    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      macroNet.deepNodes[i].damaged = false;
      macroNet.deepNodes[i].activation = 0;
    }
    for (let i = 0; i < macroNet.allEdges.length; i++) {
      macroNet.allEdges[i].damaged = false;
    }

    if (mode === 'none') {
      syncUI();
      return;
    }

    state.mode = 'interactive';
    state.isPaused = false;
    state.viewMode = 'overview';
    state.isUserCamera = false;
    state.impulses.length = 0;
    state.macroSparks.length = 0;

    if (mode === 'focal') {
      const { x: fx, y: fy, r: fr } = state.focalCenter;
      const markFocal = (nodes) => {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (n.isBrainstem) continue;
          if (Math.hypot(n.x - fx, n.y - fy) <= fr) {
            n.damaged = true;
          }
        }
      };
      markFocal(macroNet.midNodes);
      markFocal(macroNet.deepNodes);
      // Ensure at least baseline + partial network is visible around the lesion so students can detour
      if (state.targetProgress < 0.52) state.targetProgress = 0.52;
      for (let i = state.customEdges.length - 1; i >= 0; i--) {
        const ce = state.customEdges[i];
        if (isNodeDamaged(ce.startHit) || isNodeDamaged(ce.targetHit)) {
          state.customEdges.splice(i, 1);
        }
      }
      audio.playDecayTone();
    } else if (mode === 'vegetative' || mode === 'braindeath') {
      const killBrainstem = mode === 'braindeath';
      state.heroADamaged = true;
      state.heroBDamaged = true;
      state.targetProgress = 0.16;
      state.targetMyelin = 0;
      state.isFused = false;
      state.customEdges.length = 0;
      state.lastFiredNode = null;
      state.focusedPathway = null;

      for (let i = 0; i < macroNet.midNodes.length; i++) {
        const n = macroNet.midNodes[i];
        n.damaged = killBrainstem ? true : !n.isBrainstem;
      }
      for (let i = 0; i < macroNet.deepNodes.length; i++) {
        macroNet.deepNodes[i].damaged = true;
      }
      audio.playDecayTone();
    }

    for (let i = 0; i < macroNet.allEdges.length; i++) {
      const e = macroNet.allEdges[i];
      if (isEdgeDamaged(e)) {
        e.damaged = true;
        e.manualBoost = 0;
      } else if (mode === 'vegetative' && e.layer === 'mid') {
        // Keep intact brainstem-to-brainstem edges connected so autonomic rhythm can propagate
        const aBs = macroNet.midNodes[e.aIdx]?.isBrainstem;
        const bBs = macroNet.midNodes[e.bIdx]?.isBrainstem;
        if (aBs && bBs) e.manualBoost = 1;
      }
    }

    const goal = getCameraGoal();
    state.camX = goal.x;
    state.camY = goal.y;
    state.camZoom = goal.zoom;
    syncUI();
  }

  function toggleInjuryPanel(forceOpen) {
    state.showInjuryPanel = typeof forceOpen === 'boolean' ? forceOpen : !state.showInjuryPanel;
    syncUI();
  }

  let lastAdvanceTs = 0;
  function stimulateLearning(deltaP = 0.14, deltaM = 0.24) {
    const now = performance.now();
    if (now - lastAdvanceTs < 140) return;
    lastAdvanceTs = now;
    if (state.injuryMode === 'vegetative' || state.injuryMode === 'braindeath') {
      state.decayNoticeHtml = '大腦皮質神經元已廣泛壞死，單純外部刺激無法重建意識迴路。';
      state.decayNoticeUntil = now + 3200;
      syncUI();
      return;
    }
    state.lastPracticeTs = now;
    state.decayNoticeUntil = 0;
    state.isUserCamera = false;

    // Also stimulate 4 distributed healthy neurons across the macro network so the whole brain learns together
    const midLen = macroNet.midNodes.length;
    for (let s = 0, tries = 0; s < 4 && tries < 24 && midLen > 0; tries++) {
      const idx = Math.floor(Math.random() * midLen);
      const n = macroNet.midNodes[idx];
      if (n.damaged) continue;
      s++;
      n.activation = 1.0;
      state.ripples.push({ x: n.x, y: n.y, age: 0, maxAge: 1.0, isGold: state.goldMix > 0.5 });
      for (let k = 0; k < n.edgeIndices.length; k++) {
        const e = macroNet.midEdges[n.edgeIndices[k]];
        if (!isEdgeDamaged(e) && e.growth < 0.99 && e.manualBoost < 1) {
          e.manualBoost = 1;
          break;
        }
      }
    }

    // Advance all user-designated target pathways alongside the main pathway
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      if (!ce.isFused) {
        ce.targetProgress = Math.min(1.0, ce.targetProgress + deltaP);
        state.macroSparks.push({ edge: ce, t: 0, reverse: false, speed: 1.35 });
      } else {
        ce.myelin = Math.min(1.0, ce.myelin + deltaM);
        state.macroSparks.push({ edge: ce, t: 0, reverse: false, speed: 2.1 });
      }
    }

    if (state.targetProgress < 0.995) {
      state.targetProgress = Math.min(1.0, state.targetProgress + deltaP);
      if (state.targetProgress >= 0.995) {
        state.targetProgress = 1.0;
        if (!state.isFused) {
          state.isFused = true;
          state.fusionAge = 0;
          audio.playConnectedChord();
        }
      } else {
        spawnAxonImpulse(true);
        audio.playImpulse(state.targetProgress);
      }
    } else {
      state.targetMyelin = Math.min(1.0, state.targetMyelin + deltaM);
      spawnAxonImpulse(true);
      audio.playImpulse(1.0);
    }
    syncUI();
  }

  function triggerDecay() {
    const now = performance.now();
    clearInputState();
    state.lastPracticeTs = now;
    state.sleepReplayUntil = 0;
    audio.playDecayTone();

    let anyUnfusedRetracted = false;

    if (!state.isFused) {
      state.targetProgress = Math.max(0.16, state.targetProgress - 0.18);
      anyUnfusedRetracted = true;
    } else {
      state.targetMyelin = Math.max(0, state.targetMyelin - 0.22);
    }

    // Apply decay/pruning equally to all user-designated pathways!
    for (let i = state.customEdges.length - 1; i >= 0; i--) {
      const ce = state.customEdges[i];
      if (!ce.isFused) {
        ce.targetProgress -= 0.16;
        anyUnfusedRetracted = true;
        if (ce.targetProgress < 0.10) {
          if (state.focusedPathway === ce) state.focusedPathway = null;
          state.customEdges.splice(i, 1);
        }
      } else {
        ce.myelin = Math.max(0, ce.myelin - 0.22);
      }
    }

    // Retract unestablished manual macro sprouts
    for (let i = 0; i < macroNet.allEdges.length; i++) {
      const e = macroNet.allEdges[i];
      if (e.manualBoost > 0.5 && e.growth < 0.99) {
        e.manualBoost = 0;
      }
    }

    if (anyUnfusedRetracted) {
      state.spineStrength = 0.36;
      state.decayNoticeHtml = '久未刺激，未連結穩固的樹突棘與新路開始<span class="hl-coral">修剪退縮</span>……再次點擊即可救回！';
      state.decayNoticeUntil = now + 3400;
    } else {
      state.decayNoticeHtml = '已接通的突觸具有<span class="hl-gold">結構穩定性</span>，不會輕易消失，僅髓鞘厚度略為下降。';
      state.decayNoticeUntil = now + 3400;
    }
    syncUI();
  }

  function triggerSleep() {
    const now = performance.now();
    clearInputState();
    if (state.injuryMode === 'vegetative' || state.injuryMode === 'braindeath') {
      state.decayNoticeHtml = state.injuryMode === 'vegetative'
        ? '植物人雖保留腦幹睡眠-清醒週期，但皮質神經元已壞死，無法透過睡眠鞏固學習迴路。'
        : '腦幹與全腦已停止運作，無法進行睡眠週期或突觸鞏固。';
      state.decayNoticeUntil = now + 3200;
      syncUI();
      return;
    }
    state.lastPracticeTs = now;
    if (state.isAnxious) {
      setAnxiousMode(false);
    }
    state.sleepReplayUntil = now + 2900;
    audio.playSleepChord();

    let anyUnfused = !state.isFused;

    if (!state.isFused) {
      state.targetProgress = Math.min(1.0, state.targetProgress + 0.12);
      if (state.targetProgress >= 0.995) {
        state.targetProgress = 1.0;
        state.isFused = true;
        state.fusionAge = 0;
        state.breakthroughUntil = now + 2800;
      }
    } else {
      state.targetMyelin = Math.min(1.0, state.targetMyelin + 0.35);
      spawnAxonImpulse(true);
    }

    // Apply sleep consolidation equally to all user-designated pathways!
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      if (!ce.isFused) {
        anyUnfused = true;
        ce.targetProgress = Math.min(1.0, ce.targetProgress + 0.12);
        state.macroSparks.push({ edge: ce, t: 0, reverse: false, speed: 1.3 });
      } else {
        ce.myelin = Math.min(1.0, ce.myelin + 0.35);
        state.macroSparks.push({ edge: ce, t: 0, reverse: false, speed: 1.9 });
      }
    }

    state.spineStrength = 1.0;
    state.decayNoticeHtml = anyUnfused
      ? '睡眠時大腦重播活躍路徑，同時<span class="hl-cyan">修剪多餘岔路</span>、穩固樹突棘！'
      : '深層睡眠修剪雜訊岔路並鞏固突觸，加速<span class="hl-cyan">髓鞘絕緣層</span>包覆！';
    state.decayNoticeUntil = now + 3200;
    syncUI();
  }

  function setAnxiousMode(enabled) {
    state.isAnxious = enabled;
    state.decayNoticeUntil = 0;
    if (moodToggleBtn) {
      moodToggleBtn.classList.toggle('is-active', enabled);
      moodToggleBtn.setAttribute('aria-pressed', String(enabled));
    }
    if (!enabled) {
      audio.playImpulse(0.45);
    }
    syncUI();
  }

  function syncUI() {
    const phase = getPhaseInfo(state.targetProgress, state.targetMyelin);
    const injInfo = INJURY_SCENARIOS[state.injuryMode] || INJURY_SCENARIOS.none;
    const now = performance.now();
    stageSubtitleEl.innerHTML = injInfo.subtitleHtml || phase.subtitleHtml;

    if (now < state.decayNoticeUntil && state.decayNoticeHtml) {
      bottomCaptionEl.innerHTML = state.decayNoticeHtml;
    } else if (state.injuryMode !== 'none' && injInfo.noticeHtml) {
      bottomCaptionEl.innerHTML = injInfo.noticeHtml;
    } else if (state.isAnxious && !state.isFused) {
      bottomCaptionEl.innerHTML = '高壓焦慮（皮質醇干擾）：訊號雜訊增加，生長錐變得<span class="hl-coral">猶豫不穩</span>；試著切換回專注！';
    } else {
      bottomCaptionEl.innerHTML = phase.captionHtml;
    }

    if (injuryBtn) {
      const activeInj = state.showInjuryPanel || state.injuryMode !== 'none';
      injuryBtn.classList.toggle('is-active', activeInj);
      injuryBtn.setAttribute('aria-pressed', String(activeInj));
    }
    if (injuryPanelEl) {
      injuryPanelEl.hidden = !state.showInjuryPanel;
    }
    if (injConsciousValEl) {
      injConsciousValEl.textContent = injInfo.conscious.text;
      injConsciousValEl.className = `inj-stat-val ${injInfo.conscious.cls}`;
    }
    if (injAutonomicValEl) {
      injAutonomicValEl.textContent = injInfo.autonomic.text;
      injAutonomicValEl.className = `inj-stat-val ${injInfo.autonomic.cls}`;
    }
    if (injRecoveryValEl) {
      injRecoveryValEl.textContent = injInfo.recovery.text;
      injRecoveryValEl.className = `inj-stat-val ${injInfo.recovery.cls}`;
    }
    if (injuryExplainEl) {
      injuryExplainEl.textContent = injInfo.explain;
    }
    if (injuryScenarioBtns && injuryScenarioBtns.length) {
      for (let i = 0; i < injuryScenarioBtns.length; i++) {
        const btn = injuryScenarioBtns[i];
        btn.classList.toggle('is-active', btn.dataset.injury === state.injuryMode);
      }
    }

    const pctDisplay = Math.round(state.displayProgress * 100);
    const myelinDisplay = Math.round(state.myelinLevel * 100);

    if (plasticityFillEl) plasticityFillEl.style.width = `${pctDisplay}%`;
    if (plasticityPctLabelEl) plasticityPctLabelEl.textContent = `${pctDisplay}%`;
    if (myelinFillEl) myelinFillEl.style.width = `${myelinDisplay}%`;
    if (myelinPctLabelEl) myelinPctLabelEl.textContent = `${myelinDisplay}%`;

    const isConnected = state.isFused;
    const isOverviewCam = state.viewMode === 'overview' || state.camZoom < 0.42;

    inspireBannerEl.hidden = !state.showInspire;
    if (state.showInspire && inspireSubEl) {
      inspireSubEl.textContent = phase.inspireText;
    }
    inspireToggleBtn.classList.toggle('is-active', state.showInspire);
    inspireToggleBtn.setAttribute('aria-pressed', String(state.showInspire));

    if (viewMicroBtn) {
      viewMicroBtn.classList.toggle('is-active', state.viewMode === 'micro');
      viewMicroBtn.setAttribute('aria-pressed', String(state.viewMode === 'micro'));
    }
    if (viewOverviewBtn) {
      viewOverviewBtn.classList.toggle('is-active', state.viewMode === 'overview');
      viewOverviewBtn.setAttribute('aria-pressed', String(state.viewMode === 'overview'));
    }
    if (presViewBtn) {
      presViewBtn.textContent = state.viewMode === 'overview' ? '切換微觀' : '切換全景';
    }
    if (panoramaHintEl) {
      panoramaHintEl.hidden = !(isOverviewCam && !state.isPresenting);
    }
    if (networkConnValueEl) {
      networkConnValueEl.textContent = `${state.networkConnPct}%`;
    }

    calloutMyelinEl.hidden = !(state.showLabels && state.myelinLevel > 0.15);
    if (isConnected) {
      calloutTargetTitleEl.textContent = '突觸連結已建立 ⓘ';
      calloutTargetSubEl.textContent = 'Synaptic Connection';
    } else {
      calloutTargetTitleEl.textContent = '突觸後目標位點 ⓘ';
      calloutTargetSubEl.textContent = 'Postsynaptic Target';
    }

    if (modeAutoBtn) {
      modeAutoBtn.classList.toggle('is-active', state.mode === 'auto');
      modeAutoBtn.setAttribute('aria-pressed', String(state.mode === 'auto'));
      modeAutoBtn.textContent = state.mode === 'auto'
        ? (state.isPaused ? '▶ 繼續導覽' : '⏸ 自動導覽')
        : '自動導覽';
    }
    if (modeInteractiveBtn) {
      modeInteractiveBtn.classList.toggle('is-active', state.mode === 'interactive');
      modeInteractiveBtn.setAttribute('aria-pressed', String(state.mode === 'interactive'));
    }

    sleepBtn.hidden = false;
    decayBtn.hidden = state.targetProgress <= 0.18 && state.customEdges.length === 0;

    presStepLabelEl.textContent = isConnected
      ? (state.targetMyelin > 0.1 ? `髓鞘 ${Math.round(state.targetMyelin * 100)}%` : '已接通')
      : `${Math.round(state.targetProgress * 100)}%`;
  }

  function setPresenterMode(enabled) {
    clearInputState();
    state.isPresenting = enabled;
    appShellEl.classList.toggle('is-presenting', enabled);
    presenterBarEl.hidden = !enabled;
    if (presentToggleBtn) {
      presentToggleBtn.classList.toggle('is-active', enabled);
      presentToggleBtn.setAttribute('aria-pressed', String(enabled));
    }
    updateViewportMetrics();
    syncUI();
  }

  function setCompareMode(enabled) {
    state.showCompare = enabled;
    state.isUserCamera = false;
    if (compareToggleBtn) {
      compareToggleBtn.classList.toggle('is-active', enabled);
      compareToggleBtn.setAttribute('aria-pressed', String(enabled));
    }
  }

  function setLabelsMode(enabled) {
    state.showLabels = enabled;
    if (labelToggleBtn) {
      labelToggleBtn.classList.toggle('is-active', enabled);
      labelToggleBtn.setAttribute('aria-pressed', String(enabled));
    }
    anatomyOverlayEl.hidden = !enabled;
    if (!enabled) closeKnowledgeCard();
    syncUI();
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'overview' ? 'overview' : 'micro';
    state.isUserCamera = false;
    syncUI();
  }

  function setInspireMode(enabled) {
    state.showInspire = Boolean(enabled);
    syncUI();
  }

  function screenToWorld(sx, sy) {
    const totalScale = getBaseScale() * state.camZoom;
    return {
      x: state.camX + (sx - state.viewW * 0.5) / totalScale,
      y: state.camY + (sy - state.stageCenterY) / totalScale
    };
  }

  function findNodeAtScreen(sx, sy) {
    const w = screenToWorld(sx, sy);
    const totalScale = getBaseScale() * state.camZoom;
    const minWorldHit = 22 / Math.max(0.12, totalScale);

    if (Math.hypot(w.x - NEURON_A.x, w.y - NEURON_A.y) <= Math.max(NEURON_A.radius * 1.15, minWorldHit)) {
      return { kind: 'heroA', x: NEURON_A.x, y: NEURON_A.y, radius: NEURON_A.radius };
    }
    if (Math.hypot(w.x - NEURON_B.x, w.y - NEURON_B.y) <= Math.max(NEURON_B.radius * 1.15, minWorldHit)) {
      return { kind: 'heroB', x: NEURON_B.x, y: NEURON_B.y, radius: NEURON_B.radius };
    }
    if (state.showCompare && Math.hypot(w.x - NEURON_OLD.x, w.y - NEURON_OLD.y) <= Math.max(NEURON_OLD.radius * 1.15, minWorldHit)) {
      return { kind: 'heroOld', x: NEURON_OLD.x, y: NEURON_OLD.y, radius: NEURON_OLD.radius };
    }

    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < macroNet.midNodes.length; i++) {
      const n = macroNet.midNodes[i];
      const hitR = Math.max(n.size * 0.34, minWorldHit);
      const d = Math.hypot(w.x - n.x, w.y - n.y);
      if (d <= hitR && d < bestD) {
        bestD = d;
        best = { kind: 'mid', index: i, node: n, x: n.x, y: n.y, radius: n.size * 0.25 };
      }
    }
    if (best) return best;

    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      const n = macroNet.deepNodes[i];
      const hitR = Math.max(n.size * 0.32, minWorldHit);
      const d = Math.hypot(w.x - n.x, w.y - n.y);
      if (d <= hitR && d < bestD) {
        bestD = d;
        best = { kind: 'deep', index: i, node: n, x: n.x, y: n.y, radius: n.size * 0.22 };
      }
    }
    return best;
  }

  function isSameNodeHit(a, b) {
    if (!a || !b) return false;
    if (a.kind !== b.kind) return false;
    if (a.index !== undefined && b.index !== undefined) return a.index === b.index;
    return true;
  }

  function getTargetDendriteSite(hit, fromX, fromY) {
    if (hit.kind === 'heroB') {
      let best = { x: TARGET_SITE.x, y: TARGET_SITE.y };
      let bestD = Infinity;
      for (const tip of heroB.tips) {
        const d = Math.hypot(tip.x - fromX, tip.y - fromY);
        if (d < bestD) { bestD = d; best = { x: tip.x, y: tip.y }; }
      }
      return best;
    }
    if (hit.kind === 'heroA' || hit.kind === 'heroOld') {
      const hero = hit.kind === 'heroA' ? heroA : heroOld;
      let best = { x: hit.x, y: hit.y };
      let bestD = Infinity;
      for (const tip of hero.tips) {
        const d = Math.hypot(tip.x - fromX, tip.y - fromY);
        if (d < bestD) { bestD = d; best = { x: tip.x, y: tip.y }; }
      }
      return best;
    }
    return getMacroNodeTip(hit.node, hit.kind === 'deep', fromX, fromY);
  }

  function createCustomSynapse(nodeA, nodeB) {
    if (!nodeA || !nodeB || isSameNodeHit(nodeA, nodeB)) return;
    if (isNodeDamaged(nodeA) || isNodeDamaged(nodeB)) {
      state.decayNoticeHtml = '受損凋亡的神經元無法長出軸突生長錐或建立新突觸；請改從<span class="hl-cyan">健康神經元</span>牽線繞道！';
      state.decayNoticeUntil = performance.now() + 3000;
      state.ripples.push({ x: nodeB.x, y: nodeB.y, age: 0, maxAge: 0.7, isDamaged: true });
      syncUI();
      return;
    }
    const existing = state.customEdges.find((ce) =>
      isSameNodeHit(ce.startHit, nodeA) && isSameNodeHit(ce.targetHit, nodeB)
    );
    if (existing) {
      if (!existing.isFused) {
        existing.targetProgress = Math.min(1.0, existing.targetProgress + 0.16);
      } else {
        existing.myelin = Math.min(1.0, existing.myelin + 0.24);
      }
      state.focusedPathway = existing;
      state.macroSparks.push({ edge: existing, t: 0, reverse: false, speed: 1.6 });
      state.ripples.push({ x: existing.bx, y: existing.by, age: 0, maxAge: 1.0, isGold: false });
      audio.playImpulse(existing.targetProgress);
      return;
    }

    const targetTip = getTargetDendriteSite(nodeB, nodeA.x, nodeA.y);
    const startPt = { x: nodeA.x, y: nodeA.y };
    const mx = (startPt.x + targetTip.x) * 0.5;
    const my = (startPt.y + targetTip.y) * 0.5;
    const dx = targetTip.x - startPt.x;
    const dy = targetTip.y - startPt.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = (Math.sin(startPt.x * 0.03 + targetTip.y * 0.03) * 0.22) * Math.min(len, 600);

    // Designate B's dendrite tip as a new target for A: starts at 16% and requires practice to grow & connect!
    const edge = {
      startHit: nodeA,
      targetHit: nodeB,
      ax: startPt.x,
      ay: startPt.y,
      cx: mx + (-dy / len) * bend,
      cy: my + (dx / len) * bend,
      bx: targetTip.x,
      by: targetTip.y,
      progress: 0.16,
      targetProgress: 0.16,
      growth: 0.16,
      myelin: 0,
      isFused: false,
      fusionAge: 0,
      phase: Math.random(),
      speed: 0.55 + Math.random() * 0.35
    };
    state.customEdges.push(edge);
    state.focusedPathway = edge;
    state.ripples.push({ x: targetTip.x, y: targetTip.y, age: 0, maxAge: 1.1, isGold: false });
    if (nodeA.node) nodeA.node.activation = 1.0;
    if (nodeB.node) nodeB.node.activation = 0.75;
    state.macroSparks.push({ edge, t: 0, reverse: false, speed: 1.4 });
    audio.playImpulse(0.24);
    syncUI();
  }

  function nodeHitKey(hit) {
    if (!hit) return '';
    return hit.index !== undefined ? `${hit.kind}:${hit.index}` : hit.kind;
  }

  function emitSparksFromNode(hit, hopsLeft = 2, visited = null) {
    if (!hit) return;
    const seen = visited || new Set([nodeHitKey(hit)]);

    // 1) Propagate unidirectionally through connected user-designated pathways (Axon -> Dendrite)
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      if (!ce.isFused) continue;
      if (!isSameNodeHit(ce.startHit, hit)) continue;

      const destHit = ce.targetHit;
      const destKey = nodeHitKey(destHit);
      if (seen.has(destKey)) continue;
      seen.add(destKey);

      if (state.macroSparks.length < 150) {
        state.macroSparks.push({
          edge: ce,
          t: 0,
          reverse: false,
          speed: 1.6 + ce.myelin * 0.8,
          destHit,
          hopsLeft,
          visited: seen
        });
      }
    }

    // 2) Propagate unidirectionally through connected macro network edges (aIdx Axon -> bIdx Dendrite)
    if (hit.kind === 'mid' || hit.kind === 'deep') {
      const node = hit.node;
      const edges = hit.kind === 'mid' ? macroNet.midEdges : macroNet.deepEdges;
      const nodes = hit.kind === 'mid' ? macroNet.midNodes : macroNet.deepNodes;
      for (let k = 0; k < node.edgeIndices.length; k++) {
        const e = edges[node.edgeIndices[k]];
        if (e.growth < 0.99 || isEdgeDamaged(e)) continue;
        if (e.aIdx !== hit.index) continue;
        const neighborIdx = e.bIdx;
        const neighborNode = nodes[neighborIdx];
        if (!neighborNode || neighborNode.damaged) continue;

        const destHit = {
          kind: hit.kind,
          index: neighborIdx,
          node: neighborNode,
          x: neighborNode.x,
          y: neighborNode.y,
          radius: neighborNode.size * 0.25
        };
        const destKey = nodeHitKey(destHit);
        if (seen.has(destKey)) continue;
        seen.add(destKey);

        if (state.macroSparks.length < 150) {
          state.macroSparks.push({
            edge: e,
            t: 0,
            reverse: false,
            speed: 1.45 + Math.random() * 0.45,
            destHit,
            hopsLeft,
            visited: seen
          });
        }
      }
    } else if (hit.kind === 'heroA' || hit.kind === 'heroB') {
      const heroId = hit.kind === 'heroA' ? 'A' : 'B';
      for (let i = 0; i < macroNet.bridgeEdges.length; i++) {
        const e = macroNet.bridgeEdges[i];
        if (e.heroId !== heroId || e.growth < 0.99 || isEdgeDamaged(e)) continue;
        const neighborNode = macroNet.midNodes[e.bIdx];
        if (!neighborNode || neighborNode.damaged) continue;
        const destHit = {
          kind: 'mid',
          index: e.bIdx,
          node: neighborNode,
          x: neighborNode.x,
          y: neighborNode.y,
          radius: neighborNode.size * 0.25
        };
        const destKey = nodeHitKey(destHit);
        if (seen.has(destKey)) continue;
        seen.add(destKey);
        if (state.macroSparks.length < 150) {
          state.macroSparks.push({
            edge: e,
            t: 0,
            reverse: false,
            speed: 1.55,
            destHit,
            hopsLeft,
            visited: seen
          });
        }
      }
    }
  }

  function stimulateNode(hit) {
    if (!hit) return;
    const now = performance.now();
    if (isNodeDamaged(hit)) {
      state.ripples.push({ x: hit.x, y: hit.y, age: 0, maxAge: 0.85, isDamaged: true });
      state.decayNoticeHtml = state.injuryMode === 'braindeath'
        ? '全腦與腦幹神經元已停止運作，無法產生動作電位。'
        : '此區神經元已因缺氧或重創凋亡，無法傳遞訊號（成熟神經元幾乎無法再生）。';
      state.decayNoticeUntil = now + 3000;
      audio.playDecayTone();
      syncUI();
      return;
    }
    state.ripples.push({ x: hit.x, y: hit.y, age: 0, maxAge: 1.15, isGold: false });

    // Advance outgoing custom target pathways (Axon -> Dendrite) attached to this neuron
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      if (isSameNodeHit(ce.startHit, hit)) {
        state.focusedPathway = ce;
        if (!ce.isFused) {
          ce.targetProgress = Math.min(1.0, ce.targetProgress + 0.16);
          state.macroSparks.push({ edge: ce, t: 0, reverse: false, speed: 1.5 });
        } else {
          ce.myelin = Math.min(1.0, ce.myelin + 0.24);
        }
      }
    }

    // Hebbian co-activation: if another neuron was fired recently, designate a new target pathway!
    if (state.lastFiredNode && !isSameNodeHit(state.lastFiredNode, hit) && (now - state.lastFiredTs) < 3800) {
      createCustomSynapse(state.lastFiredNode, hit);
    }
    state.lastFiredNode = hit;
    state.lastFiredTs = now;

    // Emit propagating action potentials to ALL connected neighbors (including custom links!)
    emitSparksFromNode(hit, 2);

    if (hit.kind === 'heroA' || hit.kind === 'heroB' || hit.kind === 'heroOld') {
      audio.playImpulse(0.5);
      let wired = 0;
      for (let i = 0; i < macroNet.bridgeEdges.length && wired < 2; i++) {
        const e = macroNet.bridgeEdges[i];
        if (e.manualBoost < 1 && e.growth < 0.99) {
          e.manualBoost = 1;
          wired++;
        }
      }
      if (state.mode === 'auto') {
        spawnAxonImpulse(true);
      }
      return;
    }

    const node = hit.node;
    const edges = hit.kind === 'mid' ? macroNet.midEdges : macroNet.deepEdges;
    node.activation = 1.0;

    // Wire up to 3 unlinked outgoing axon edges attached to this neuron
    let newWires = 0;
    for (let k = 0; k < node.edgeIndices.length && newWires < 3; k++) {
      const e = edges[node.edgeIndices[k]];
      if (e.aIdx === hit.index && !isEdgeDamaged(e) && e.growth < 0.99 && e.manualBoost < 1) {
        e.manualBoost = 1;
        newWires++;
      }
    }

    audio.playImpulse(clamp(0.35 + (hit.index % 7) * 0.09, 0.25, 0.95));
  }

  // --- Interactive Canvas Pan & Zoom + Drag-to-Wire Gesture ---
  const dragState = {
    activePointers: new Map(),
    mode: 'pan',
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
    dragState.mode = 'pan';
    dragState.isDragging = false;
    dragState.wasDragged = false;
    dragState.lastPinchDist = 0;
    state.wireDrag.active = false;
    state.wireDrag.startNode = null;
    state.wireDrag.targetNode = null;
    canvas.classList.remove('is-dragging');
  }

  function triggerPrimaryCanvasTap() {
    if (state.mode === 'auto') {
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

      const hit = findNodeAtScreen(e.clientX, e.clientY);
      if (hit) {
        dragState.mode = 'wire';
        state.wireDrag.startNode = hit;
        state.wireDrag.active = false;
        state.wireDrag.targetNode = null;
        const w = screenToWorld(e.clientX, e.clientY);
        state.wireDrag.worldX = w.x;
        state.wireDrag.worldY = w.y;
      } else {
        dragState.mode = 'pan';
      }
    } else if (dragState.activePointers.size === 2) {
      dragState.mode = 'pan';
      state.wireDrag.active = false;
      state.wireDrag.startNode = null;
      const pts = Array.from(dragState.activePointers.values());
      dragState.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragState.wasDragged = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragState.isDragging && dragState.activePointers.size === 0) {
      const hit = findNodeAtScreen(e.clientX, e.clientY);
      state.hoveredNode = hit;
      canvas.classList.toggle('is-hovering-node', Boolean(hit));
    }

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

      if (!dragState.wasDragged && Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 7) {
        dragState.wasDragged = true;
        if (dragState.mode === 'pan') {
          canvas.classList.add('is-dragging');
        } else if (dragState.mode === 'wire') {
          state.wireDrag.active = true;
        }
      }

      if (dragState.wasDragged) {
        if (dragState.mode === 'wire' && state.wireDrag.active) {
          const w = screenToWorld(e.clientX, e.clientY);
          state.wireDrag.worldX = w.x;
          state.wireDrag.worldY = w.y;
          const target = findNodeAtScreen(e.clientX, e.clientY);
          state.wireDrag.targetNode = (target && !isSameNodeHit(target, state.wireDrag.startNode)) ? target : null;
        } else {
          const totalScale = getBaseScale() * state.camZoom;
          state.camX -= dx / totalScale;
          state.camY -= dy / totalScale;
          state.isUserCamera = true;
        }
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
      const wasWiring = dragState.mode === 'wire' && state.wireDrag.active;
      const wireStart = state.wireDrag.startNode;
      const wireTarget = state.wireDrag.targetNode;

      dragState.isDragging = false;
      dragState.lastPinchDist = 0;
      dragState.mode = 'pan';
      state.wireDrag.active = false;
      state.wireDrag.startNode = null;
      state.wireDrag.targetNode = null;
      canvas.classList.remove('is-dragging');

      if (wasWiring) {
        if (wireStart && wireTarget) {
          createCustomSynapse(wireStart, wireTarget);
        }
      } else if (shouldTap) {
        if (wireStart) {
          stimulateNode(wireStart);
        } else {
          const hit = findNodeAtScreen(e.clientX, e.clientY);
          if (hit) stimulateNode(hit);
          else triggerPrimaryCanvasTap();
        }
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
    audioToggleBtn.querySelector('.btn-glyph').textContent = on ? '音效' : '靜音';
  });

  if (viewMicroBtn) viewMicroBtn.addEventListener('click', () => setViewMode('micro'));
  if (viewOverviewBtn) viewOverviewBtn.addEventListener('click', () => setViewMode('overview'));
  if (inspireToggleBtn) inspireToggleBtn.addEventListener('click', () => setInspireMode(!state.showInspire));
  if (presViewBtn) {
    presViewBtn.addEventListener('click', () => {
      setViewMode(state.viewMode === 'overview' ? 'micro' : 'overview');
    });
  }
  if (moodToggleBtn) moodToggleBtn.addEventListener('click', () => setAnxiousMode(!state.isAnxious));
  if (compareToggleBtn) compareToggleBtn.addEventListener('click', () => setCompareMode(!state.showCompare));
  if (labelToggleBtn) labelToggleBtn.addEventListener('click', () => setLabelsMode(!state.showLabels));
  if (presentToggleBtn) presentToggleBtn.addEventListener('click', () => setPresenterMode(!state.isPresenting));
  presExitBtn.addEventListener('click', () => setPresenterMode(false));

  presPrevBtn.addEventListener('click', () => {
    triggerDecay();
  });
  presNextBtn.addEventListener('click', () => {
    stimulateLearning();
  });

  calloutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      openKnowledgeTopic(btn.dataset.topic);
    });
  });

  kcCloseBtn.addEventListener('click', closeKnowledgeCard);

  if (modeAutoBtn) {
    modeAutoBtn.addEventListener('click', () => {
      clearInputState();
      if (state.mode === 'auto') {
        state.isPaused = !state.isPaused;
      } else {
        state.mode = 'auto';
        state.isPaused = false;
      }
      syncUI();
    });
  }

  if (modeInteractiveBtn) {
    modeInteractiveBtn.addEventListener('click', () => {
      clearInputState();
      state.mode = 'interactive';
      state.isPaused = false;
      state.lastPracticeTs = performance.now();
      syncUI();
    });
  }

  sleepBtn.addEventListener('click', triggerSleep);
  decayBtn.addEventListener('click', triggerDecay);

  if (injuryBtn) {
    injuryBtn.addEventListener('click', () => toggleInjuryPanel());
  }
  if (injuryRestoreBtn) {
    injuryRestoreBtn.addEventListener('click', () => {
      applyInjuryMode('none');
      state.showInjuryPanel = false;
      syncUI();
    });
  }
  for (let i = 0; i < injuryScenarioBtns.length; i++) {
    injuryScenarioBtns[i].addEventListener('click', () => {
      const m = injuryScenarioBtns[i].dataset.injury || 'none';
      applyInjuryMode(state.injuryMode === m ? 'none' : m);
    });
  }

  resetBtn.addEventListener('click', () => {
    state.isPaused = false;
    state.showInjuryPanel = false;
    resetSimulation(true);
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
    } else if (e.code === 'KeyV') {
      setViewMode(state.viewMode === 'overview' ? 'micro' : 'overview');
    } else if (e.code === 'ArrowRight') {
      stimulateLearning();
    } else if (e.code === 'ArrowLeft') {
      triggerDecay();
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
    const isDamaged = isTargetNeuron ? state.heroBDamaged : state.heroADamaged;
    const mainCol = isDamaged ? 'rgba(148, 163, 184, 0.35)' : mixColor(RGB_CYAN, RGB_GOLD, goldT);
    const coreCol = isDamaged ? 'rgba(251, 113, 133, 0.35)' : mixColor(RGB_CYAN_CORE, RGB_GOLD_CORE, goldT);
    const somaScale = lerp(1, 0.78, goldT);

    ctx.save();
    if (isDamaged) ctx.globalAlpha = 0.28;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = isDamaged ? 'rgba(251, 113, 133, 0.14)' : mixRgba(RGB_CYAN, RGB_GOLD, goldT, 0.24);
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
    ctx.fillStyle = isDamaged ? 'rgba(251, 113, 133, 0.45)' : mixRgba([186, 248, 255], [255, 251, 214], goldT, 0.9);
    ctx.fill();
    ctx.restore();
  }

  function drawDetourPathway(time) {
    const goldT = 0;
    const pulseFade = 1 - clamp(state.goldMix * 1.45, 0, 1);
    const baseAlpha = lerp(0.74, 0.52, state.goldMix);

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

    // Detour impulse only runs in auto-guided mode (stays still when idle in sandbox)
    if (state.mode === 'auto' && !state.isPaused && pulseFade > 0.02) {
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
    const fp = state.focusedPathway;
    const isFused = fp ? fp.isFused : state.isFused;
    const progress = fp ? fp.targetProgress : state.targetProgress;
    const fusionAge = fp ? fp.fusionAge : state.fusionAge;
    const targetX = fp ? fp.bx : TARGET_SITE.x;
    const targetY = fp ? fp.by : TARGET_SITE.y;

    const showPreCleft = !isFused && progress >= 0.80 && state.camZoom > 0.45;
    const showConnectedCleft = isFused && fusionAge < 2.6 && state.camZoom > 0.45;
    if (!showPreCleft && !showConnectedCleft) return;

    let alpha = 1;
    if (showConnectedCleft && fusionAge > 1.8) {
      alpha = clamp(1 - (fusionAge - 1.8) / 0.8, 0, 1);
    }
    if (alpha <= 0.02) return;

    const lx = targetX - 98;
    const ly = targetY - 80;
    const lr = 56;
    const isConnected = isFused;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Leader line to active target dendrite site
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(lx + lr * 0.7, ly + lr * 0.7);
    ctx.lineTo(targetX - 10, targetY - 10);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Circular microscope lens background
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 12, 24, 0.94)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#38d9f5';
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

    // Myelin Sheath Segments & Nodes of Ranvier (unified luminous ice-cyan insulation)
    if (state.myelinLevel > 0.02) {
      const mAlpha = state.myelinLevel;
      const segsVisible = state.myelinLevel > 0.7 ? heroMyelinSegments.length : 3;
      ctx.save();
      for (let i = 0; i < segsVisible; i++) {
        const seg = heroMyelinSegments[i];
        ctx.globalAlpha = mAlpha * 0.48;
        ctx.strokeStyle = '#e0f7ff';
        ctx.lineWidth = 18.5;
        ctx.stroke(seg.path);

        ctx.globalAlpha = mAlpha * 0.85;
        ctx.strokeStyle = '#67e8f9';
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
      const sprite = SPRITES.sparkCyan;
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
      const isHesitating = state.mode === 'interactive' && state.targetProgress > 0.2 && !state.isFused && idleSeconds > 2.4;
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
      ctx.drawImage(SPRITES.somaCyan, TARGET_SITE.x - radius, TARGET_SITE.y - radius, radius * 2, radius * 2);
      ctx.globalAlpha = 1;
    }
  }

  function drawMacroNetwork(time, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    const zoomAlpha = 1.0;
    const goldT = state.goldMix;

    ctx.save();
    ctx.lineCap = 'round';

    const drawEdgeGroup = (edges, isDeep) => {
      const baseAlpha = (isDeep ? 0.52 : 0.85) * zoomAlpha;
      const baseWidth = isDeep ? 1.8 : 2.5;

      // 1) Unconnected potential gaps (subtle dashed guides)
      ctx.save();
      ctx.setLineDash([5, 11]);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.13 * baseAlpha).toFixed(3)})`;
      ctx.lineWidth = isDeep ? 1.0 : 1.3;
      ctx.beginPath();
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.damaged || e.growth >= 0.05) continue;
        if (Math.max(e.ax, e.bx) < viewMinX - 80 || Math.min(e.ax, e.bx) > viewMaxX + 80 ||
            Math.max(e.ay, e.by) < viewMinY - 80 || Math.min(e.ay, e.by) > viewMaxY + 80) continue;
        ctx.moveTo(e.ax, e.ay);
        ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
      }
      ctx.stroke();

      // 1b) Damaged / severed edges (crimson-ash dashed scars, scaled for overview visibility)
      if (state.injuryMode !== 'none') {
        const scarScale = 1 / Math.max(0.22, state.camZoom);
        ctx.setLineDash([6 * scarScale * 0.45, 7 * scarScale * 0.45]);
        ctx.strokeStyle = `rgba(251, 113, 133, ${(isDeep ? 0.34 : 0.62).toFixed(3)})`;
        ctx.lineWidth = (isDeep ? 1.1 : 1.75) * Math.min(3.5, scarScale * 0.55);
        ctx.beginPath();
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          if (!e.damaged) continue;
          if (Math.max(e.ax, e.bx) < viewMinX - 80 || Math.min(e.ax, e.bx) > viewMaxX + 80 ||
              Math.max(e.ay, e.by) < viewMinY - 80 || Math.min(e.ay, e.by) > viewMaxY + 80) continue;
          ctx.moveTo(e.ax, e.ay);
          ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 2) Connected edges (3-layer luminous tube matching Hero & custom fibers)
      ctx.beginPath();
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.damaged || e.growth < 0.99) continue;
        if (Math.max(e.ax, e.bx) < viewMinX - 80 || Math.min(e.ax, e.bx) > viewMaxX + 80 ||
            Math.max(e.ay, e.by) < viewMinY - 80 || Math.min(e.ay, e.by) > viewMaxY + 80) continue;
        ctx.moveTo(e.ax, e.ay);
        ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
      }
      const mBoost = state.myelinLevel * (isDeep ? 1.2 : 2.2);
      ctx.strokeStyle = `rgba(56, 217, 245, ${((isDeep ? 0.14 : 0.26) * baseAlpha).toFixed(3)})`;
      ctx.lineWidth = (isDeep ? 5.8 : 10.5) + mBoost * 1.8;
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 217, 245, ${((isDeep ? 0.52 : 0.92) * baseAlpha).toFixed(3)})`;
      ctx.lineWidth = (isDeep ? 2.4 : 4.2) + mBoost;
      ctx.stroke();

      ctx.strokeStyle = `rgba(165, 243, 252, ${((isDeep ? 0.62 : 0.96) * baseAlpha).toFixed(3)})`;
      ctx.lineWidth = (isDeep ? 1.0 : 1.75) + mBoost * 0.35;
      ctx.stroke();

      // 2b) Unidirectional synaptic terminal bouton at dendrite end (mid/bridge layers)
      if (!isDeep) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.82 * baseAlpha).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          if (e.damaged || e.growth < 0.99) continue;
          if (e.bx < viewMinX - 80 || e.bx > viewMaxX + 80 || e.by < viewMinY - 80 || e.by > viewMaxY + 80) continue;
          ctx.moveTo(e.bx + 4.2, e.by);
          ctx.arc(e.bx, e.by, 4.2, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // 3) Actively growing sprouts (0.05 <= growth < 0.99, same 3-layer luminous style)
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.damaged || e.growth < 0.05 || e.growth >= 0.99) continue;
        if (Math.max(e.ax, e.bx) < viewMinX - 80 || Math.min(e.ax, e.bx) > viewMaxX + 80 ||
            Math.max(e.ay, e.by) < viewMinY - 80 || Math.min(e.ay, e.by) > viewMaxY + 80) continue;
        const t = e.growth;
        const mt = 1 - t;
        const qx = lerp(e.ax, e.cx, t);
        const qy = lerp(e.ay, e.cy, t);
        const ex = mt * mt * e.ax + 2 * mt * t * e.cx + t * t * e.bx;
        const ey = mt * mt * e.ay + 2 * mt * t * e.cy + t * t * e.by;

        ctx.beginPath();
        ctx.moveTo(e.ax, e.ay);
        ctx.quadraticCurveTo(qx, qy, ex, ey);
        ctx.strokeStyle = `rgba(56, 217, 245, ${((isDeep ? 0.14 : 0.26) * baseAlpha).toFixed(3)})`;
        ctx.lineWidth = isDeep ? 5.8 : 10.5;
        ctx.stroke();

        ctx.strokeStyle = `rgba(56, 217, 245, ${((isDeep ? 0.56 : 0.92) * baseAlpha).toFixed(3)})`;
        ctx.lineWidth = isDeep ? 2.4 : 4.2;
        ctx.stroke();

        ctx.strokeStyle = `rgba(165, 243, 252, ${((isDeep ? 0.65 : 0.96) * baseAlpha).toFixed(3)})`;
        ctx.lineWidth = isDeep ? 1.0 : 1.75;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ex, ey, isDeep ? 2.8 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 247, 255, ${(0.95 * baseAlpha).toFixed(3)})`;
        ctx.fill();
      }
    };

    drawEdgeGroup(macroNet.deepEdges, true);

    // Deep nodes
    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      const n = macroNet.deepNodes[i];
      const pad = n.size * 0.6;
      if (n.x + pad < viewMinX || n.x - pad > viewMaxX || n.y + pad < viewMinY || n.y - pad > viewMaxY) continue;
      const act = n.activation || 0;
      const a = n.damaged ? 0.14 : zoomAlpha * (0.42 + act * 0.5);
      ctx.globalAlpha = clamp(a, 0, 1);
      const half = n.size * 0.5;
      ctx.drawImage(SPRITES.macroDeep[n.spriteIdx], n.x - half, n.y - half, n.size, n.size);
    }
    ctx.globalAlpha = 1;

    drawEdgeGroup(macroNet.midEdges, false);
    drawEdgeGroup(macroNet.bridgeEdges, false);

    // Mid nodes (full 100% brightness & crispness, identical to Hero neurons)
    for (let i = 0; i < macroNet.midNodes.length; i++) {
      const n = macroNet.midNodes[i];
      const pad = n.size * 0.6;
      if (n.x + pad < viewMinX || n.x - pad > viewMaxX || n.y + pad < viewMinY || n.y - pad > viewMaxY) continue;
      const act = n.activation || 0;
      ctx.globalAlpha = n.damaged ? 0.20 : 1.0;
      const half = n.size * 0.5;
      ctx.drawImage(SPRITES.macroMid[n.spriteIdx], n.x - half, n.y - half, n.size, n.size);

      if (n.damaged) {
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(136, 19, 55, 0.35)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
        ctx.lineWidth = 3.6;
        ctx.stroke();
      } else if (act > 0.08) {
        ctx.globalAlpha = act * 0.65 * zoomAlpha;
        const r = n.size * (0.45 + (1 - act) * 0.25);
        const auraSprite = (state.injuryMode === 'vegetative' && n.isBrainstem) ? SPRITES.somaGold : SPRITES.somaCyan;
        ctx.drawImage(auraSprite, n.x - r, n.y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;

    // Focal Stroke lesion boundary & label
    if (state.injuryMode === 'focal') {
      const { x: fx, y: fy, r: fr } = state.focalCenter;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
      ctx.save();
      const grad = ctx.createRadialGradient(fx, fy, fr * 0.15, fx, fy, fr);
      grad.addColorStop(0, 'rgba(159, 18, 57, 0.22)');
      grad.addColorStop(0.75, 'rgba(159, 18, 57, 0.10)');
      grad.addColorStop(1, 'rgba(159, 18, 57, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = `rgba(251, 113, 133, ${(0.45 + pulse * 0.22).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 32px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(254, 205, 211, 0.92)';
      ctx.fillText('局部缺血受損區（細胞凋亡）', fx, fy + fr + 48);
      ctx.restore();
    }

    // Brainstem Autonomic Center callout ring in Vegetative State
    if (state.injuryMode === 'vegetative' && macroNet.brainstemCenter) {
      const bs = macroNet.brainstemCenter;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);
      ctx.save();
      ctx.beginPath();
      ctx.arc(bs.x, bs.y, 260 + pulse * 18, 0, Math.PI * 2);
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = `rgba(251, 191, 36, ${(0.48 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 30px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
      ctx.fillText('腦幹自律中樞（呼吸・心跳）', bs.x, bs.y + 315);
      ctx.restore();
    }

    // Ambient action potentials only run in auto-guided mode (quiet when idle in sandbox)
    if (state.mode === 'auto' && !state.isPaused) {
      const pulseSprite = SPRITES.sparkCyan;
      const allE = macroNet.allEdges;
      for (let i = 0; i < allE.length; i += 2) {
        const e = allE[i];
        if (e.growth < 0.99) continue;
        const t = (time * e.speed + e.phase) % 1;
        const mt = 1 - t;
        const px = mt * mt * e.ax + 2 * mt * t * e.cx + t * t * e.bx;
        const py = mt * mt * e.ay + 2 * mt * t * e.cy + t * t * e.by;
        if (px < viewMinX - 24 || px > viewMaxX + 24 || py < viewMinY - 24 || py > viewMaxY + 24) continue;
        ctx.globalAlpha = zoomAlpha * (e.layer === 'deep' ? 0.55 : 0.88);
        ctx.drawImage(pulseSprite, px - 9, py - 9, 18, 18);
      }
    }

    // Interactive sparks triggered by clicking neurons
    for (let i = 0; i < state.macroSparks.length; i++) {
      const sp = state.macroSparks[i];
      const e = sp.edge;
      const t = sp.reverse ? 1 - sp.t : sp.t;
      if (t > e.growth) continue;
      const mt = 1 - t;
      const px = mt * mt * e.ax + 2 * mt * t * e.cx + t * t * e.bx;
      const py = mt * mt * e.ay + 2 * mt * t * e.cy + t * t * e.by;
      ctx.globalAlpha = 0.96;
      ctx.drawImage(SPRITES.sparkCyan, px - 13, py - 13, 26, 26);
    }
    ctx.globalAlpha = 1;

    // Interactive expanding ripples from clicked neurons
    for (let i = 0; i < state.ripples.length; i++) {
      const rp = state.ripples[i];
      const p = rp.age / rp.maxAge;
      const radius = 24 + p * (rp.isDamaged ? 95 : 210);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = rp.isDamaged
        ? `rgba(251, 113, 133, ${(1 - p) * 0.65})`
        : rp.isGold
          ? `rgba(251, 191, 36, ${(1 - p) * 0.78})`
          : `rgba(56, 217, 245, ${(1 - p) * 0.78})`;
      ctx.lineWidth = 2.6 * (1 - p * 0.5);
      ctx.stroke();
    }

    // User-designated target pathways (unified cyan color matching all cell bodies & fibers)
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      const t = ce.growth;
      const mt = 1 - t;
      const qx = lerp(ce.ax, ce.cx, t);
      const qy = lerp(ce.ay, ce.cy, t);
      const ex = mt * mt * ce.ax + 2 * mt * t * ce.cx + t * t * ce.bx;
      const ey = mt * mt * ce.ay + 2 * mt * t * ce.cy + t * t * ce.by;

      // Target beacon at destination neuron while still growing
      if (!ce.isFused) {
        const pulse = (time * 0.75 + ce.phase) % 1;
        ctx.beginPath();
        ctx.arc(ce.bx, ce.by, 14 + pulse * 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 217, 245, ${(1 - pulse) * 0.52})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ce.bx, ce.by, 12, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(224, 247, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(ce.ax, ce.ay);
      ctx.quadraticCurveTo(qx, qy, ex, ey);
      ctx.strokeStyle = 'rgba(56, 217, 245, 0.28)';
      ctx.lineWidth = 9.5 + ce.myelin * 5.0;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 217, 245, 0.94)';
      ctx.lineWidth = 3.8 + ce.myelin * 2.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(165, 243, 252, 0.98)';
      ctx.lineWidth = 1.6 + ce.myelin * 0.8;
      ctx.stroke();

      if (!ce.isFused) {
        // Beating growth cone at the tip
        const dx = ex - qx;
        const dy = ey - qy;
        const ang = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.drawImage(SPRITES.sparkCyan, -18, -18, 36, 36);
        ctx.strokeStyle = 'rgba(224, 247, 255, 0.9)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let f = -2; f <= 2; f++) {
          const fa = f * 0.34 + Math.sin(time * 4.5 + f) * 0.1;
          const fl = 12 + Math.sin(time * 5.2 + f * 1.3) * 4;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(fa) * fl, Math.sin(fa) * fl);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        // Synaptic terminal bouton & unidirectional arrow at postsynaptic dendrite tip
        const ang = Math.atan2(ce.by - ce.cy, ce.bx - ce.cx);
        const arrowScale = Math.min(2.4, 1 / Math.max(0.32, state.camZoom));
        ctx.save();
        ctx.translate(ce.bx, ce.by);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
        ctx.beginPath();
        ctx.moveTo(2 * arrowScale, 0);
        ctx.lineTo(-10 * arrowScale, -5.5 * arrowScale);
        ctx.lineTo(-7.5 * arrowScale, 0);
        ctx.lineTo(-10 * arrowScale, 5.5 * arrowScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (ce.fusionAge < 0.75) {
          const burstT = clamp(ce.fusionAge / 0.75, 0, 1);
          const r = 10 + burstT * 28;
          ctx.beginPath();
          ctx.arc(ce.bx, ce.by, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(165, 243, 252, ${((1 - burstT) * 0.85).toFixed(3)})`;
          ctx.lineWidth = 2.0 * (1 - burstT * 0.5);
          ctx.stroke();
        }
      }
    }

    // Live drag-to-wire target designation preview (snaps to target dendrite tip!)
    if (state.wireDrag.active && state.wireDrag.startNode) {
      const sn = state.wireDrag.startNode;
      const tipDest = state.wireDrag.targetNode
        ? getTargetDendriteSite(state.wireDrag.targetNode, sn.x, sn.y)
        : { x: state.wireDrag.worldX, y: state.wireDrag.worldY };
      const startPt = { x: sn.x, y: sn.y };
      const tx = tipDest.x;
      const ty = tipDest.y;
      const mx = (startPt.x + tx) * 0.5;
      const my = (startPt.y + ty) * 0.5;
      const dx = tx - startPt.x;
      const dy = ty - startPt.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.sin(startPt.x * 0.03 + ty * 0.03) * 0.2 * Math.min(len, 600);
      const cx = mx + (-dy / len) * bend;
      const cy = my + (dx / len) * bend;

      ctx.beginPath();
      ctx.moveTo(startPt.x, startPt.y);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.strokeStyle = state.wireDrag.targetNode ? 'rgba(165, 243, 252, 0.92)' : 'rgba(56, 217, 245, 0.72)';
      ctx.lineWidth = 3.2 / Math.max(0.22, state.camZoom);
      ctx.stroke();

      const tipR = (state.wireDrag.targetNode ? 22 : 15) / Math.max(0.25, state.camZoom);
      ctx.drawImage(SPRITES.sparkCyan, tx - tipR, ty - tipR, tipR * 2, tipR * 2);

      const dragAng = Math.atan2(ty - cy, tx - cx);
      const arrS = 1 / Math.max(0.28, state.camZoom);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(dragAng);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
      ctx.beginPath();
      ctx.moveTo(4 * arrS, 0);
      ctx.lineTo(-10 * arrS, -6 * arrS);
      ctx.lineTo(-7 * arrS, 0);
      ctx.lineTo(-10 * arrS, 6 * arrS);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hebbian primed neuron ring (click another neuron to wire!)
    if (state.lastFiredNode && (performance.now() - state.lastFiredTs) < 3800) {
      const fn = state.lastFiredNode;
      const pulse = 1 + 0.14 * Math.sin(time * 8);
      ctx.beginPath();
      ctx.arc(fn.x, fn.y, fn.radius * 1.55 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.82)';
      ctx.lineWidth = 2.2 / Math.max(0.22, state.camZoom);
      ctx.stroke();
    }

    // Hover targeting reticle
    if (state.hoveredNode) {
      const hn = state.hoveredNode;
      const pulse = 1 + 0.08 * Math.sin(time * 6);
      ctx.beginPath();
      ctx.arc(hn.x, hn.y, hn.radius * 1.45 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(224, 247, 255, 0.78)';
      ctx.lineWidth = 2.0 / Math.max(0.2, state.camZoom);
      ctx.stroke();
    }

    ctx.restore();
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

  // --- Floating Panorama Hint & Scientific Callout Positioning ---
  function updateFloatingOverlays() {
    const isOverviewCam = state.viewMode === 'overview' || state.camZoom < 0.42;
    if (panoramaHintEl) {
      const showHint = isOverviewCam && !state.isPresenting;
      if (panoramaHintEl.hidden === showHint) panoramaHintEl.hidden = !showHint;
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
      if (!state.isFused) {
        state.targetProgress = Math.min(1.0, state.targetProgress + dt * 0.048);
        if (state.targetProgress >= 0.995) {
          state.targetProgress = 1.0;
          state.isFused = true;
          state.fusionAge = 0;
          audio.playConnectedChord();
          syncUI();
        }
      } else if (state.fusionAge > 2.0) {
        state.targetMyelin = Math.min(1.0, state.targetMyelin + dt * 0.075);
        if (state.targetMyelin >= 0.999 && state.fusionAge > 16.5) {
          resetSimulation(true);
        }
      }
      if (Math.random() < dt * 0.65) {
        syncUI();
      }
    }

    let goalProgress = state.targetProgress;
    if (state.mode === 'interactive' && state.targetProgress > 0.22 && !state.isFused) {
      const idleSec = (now - state.lastPracticeTs) / 1000;
      if (idleSec > 3.2) {
        const retract = Math.min(0.024, (idleSec - 3.2) * 0.008);
        goalProgress = Math.max(0.18, state.targetProgress - retract);
      }
    }

    const prevDisplayPct = Math.round(state.displayProgress * 100);
    const progressRate = state.isAnxious ? 2.1 : 4.6;
    const anxiousWobble = state.isAnxious && !state.isFused ? Math.sin(timeSec * 9.5) * 0.008 : 0;
    state.displayProgress = lerp(state.displayProgress, goalProgress + anxiousWobble, 1 - Math.exp(-dt * progressRate));
    const curDisplayPct = Math.round(state.displayProgress * 100);
    if (curDisplayPct !== prevDisplayPct) {
      if (plasticityFillEl) plasticityFillEl.style.width = `${curDisplayPct}%`;
      if (plasticityPctLabelEl) plasticityPctLabelEl.textContent = `${curDisplayPct}%`;
    }

    state.myelinLevel = lerp(state.myelinLevel, state.targetMyelin, 1 - Math.exp(-dt * 3.2));
    const myelinPct = Math.round(state.myelinLevel * 100);
    if (myelinFillEl) myelinFillEl.style.width = `${myelinPct}%`;
    if (myelinPctLabelEl) myelinPctLabelEl.textContent = `${myelinPct}%`;
    state.spineStrength = lerp(state.spineStrength, 1.0, 1 - Math.exp(-dt * 1.1));
    const shouldPrune = state.myelinLevel > 0.2 || now < state.sleepReplayUntil;
    state.pruningLevel = lerp(state.pruningLevel, shouldPrune ? 1 : 0, 1 - Math.exp(-dt * (shouldPrune ? 2.4 : 3.0)));
    state.surgePower = Math.max(0, state.surgePower - dt * 1.45);

    if (state.isFused) {
      if (state.fusionAge === 0) {
        state.breakthroughUntil = now + 2800;
      }
      state.fusionAge += dt;
      if (state.fusionAge > 0.4) {
        state.goldMix = lerp(state.goldMix, 1, 1 - Math.exp(-dt * 2.1));
      }

      if (state.mode === 'auto' && !state.isPaused) {
        const fireChance = state.myelinLevel > 0.5 ? 2.8 : 1.7;
        if (Math.random() < dt * fireChance && state.impulses.length < 4) {
          const spd = state.myelinLevel > 0.5 ? 2.35 : state.myelinLevel > 0.1 ? 1.55 : 0.9;
          state.impulses.push({ u: 0, speed: spd, maxU: 1.0 });
        }
      }
    } else {
      state.goldMix = lerp(state.goldMix, 0, 1 - Math.exp(-dt * 5.0));
    }
    state.networkFade = 1;

    // Update dynamic macro network synaptogenesis continuously (not only the target neuron!)
    const globalPlasticity = clamp((state.displayProgress - 0.16) / 0.84, 0, 1) * 0.88 + state.myelinLevel * 0.12;
    let connectedCount = (state.isFused && !state.heroADamaged && !state.heroBDamaged) ? 1 : 0;
    const allEdges = macroNet.allEdges;
    for (let i = 0; i < allEdges.length; i++) {
      const e = allEdges[i];
      const unlocked = !e.damaged && (e.isBaseline || e.manualBoost > 0.5 || globalPlasticity >= e.unlockThreshold);
      const targetG = unlocked ? 1 : 0;
      if (Math.abs(e.growth - targetG) > 0.002) {
        const rate = targetG > e.growth ? (e.manualBoost > 0.5 ? 4.2 : 1.8) : 2.6;
        e.growth = lerp(e.growth, targetG, 1 - Math.exp(-dt * rate));
      } else {
        e.growth = targetG;
      }
      if (!e.damaged && e.growth >= 0.99) connectedCount++;
    }

    // Autonomous brainstem heartbeat/breathing rhythm in Vegetative State
    if (state.injuryMode === 'vegetative') {
      state.autonomicTimer += dt;
      if (state.autonomicTimer >= 1.25) {
        state.autonomicTimer = 0;
        for (let i = 0; i < macroNet.midNodes.length; i++) {
          const n = macroNet.midNodes[i];
          if (n.isBrainstem && !n.damaged) {
            n.activation = 1.0;
            state.ripples.push({ x: n.x, y: n.y, age: 0, maxAge: 1.0, isGold: true });
          }
        }
      }
    }
    for (let i = 0; i < state.customEdges.length; i++) {
      const ce = state.customEdges[i];
      if (state.mode === 'auto' && !state.isPaused) {
        if (!ce.isFused) ce.targetProgress = Math.min(1.0, ce.targetProgress + dt * 0.048);
        else ce.myelin = Math.min(1.0, ce.myelin + dt * 0.075);
      }
      ce.growth = ce.isFused ? 1.0 : lerp(ce.growth, ce.targetProgress, 1 - Math.exp(-dt * 4.4));
      if (!ce.isFused && ce.growth >= 0.99) {
        ce.isFused = true;
        ce.growth = 1.0;
        ce.fusionAge = 0;
        state.breakthroughUntil = now + 2800;
        audio.playConnectedChord();
      }
      if (ce.isFused) {
        ce.fusionAge += dt;
        connectedCount++;
      }
    }
    const newConnPct = Math.min(100, Math.round((connectedCount / macroNet.totalEdges) * 100));
    if (newConnPct !== state.networkConnPct) {
      state.networkConnPct = newConnPct;
      if (networkConnValueEl) networkConnValueEl.textContent = `${newConnPct}%`;
    }

    for (let i = 0; i < macroNet.midNodes.length; i++) {
      const n = macroNet.midNodes[i];
      if (n.activation > 0) n.activation = Math.max(0, n.activation - dt * 1.35);
    }
    for (let i = 0; i < macroNet.deepNodes.length; i++) {
      const n = macroNet.deepNodes[i];
      if (n.activation > 0) n.activation = Math.max(0, n.activation - dt * 1.35);
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      state.ripples[i].age += dt;
      if (state.ripples[i].age >= state.ripples[i].maxAge) state.ripples.splice(i, 1);
    }
    for (let i = state.macroSparks.length - 1; i >= 0; i--) {
      const sp = state.macroSparks[i];
      sp.t += sp.speed * dt;
      if (sp.t >= 1) {
        state.macroSparks.splice(i, 1);
        if (sp.destHit) {
          if (sp.destHit.node) {
            sp.destHit.node.activation = 1.0;
          }
          state.ripples.push({ x: sp.destHit.x, y: sp.destHit.y, age: 0, maxAge: 0.9, isGold: false });
          if (sp.hopsLeft > 0) {
            emitSparksFromNode(sp.destHit, sp.hopsLeft - 1, sp.visited);
          }
        }
      }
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

    if (!state.isUserCamera && state.mode === 'auto') {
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
      ctx.globalAlpha = 0.18 * state.goldMix;
      const gR = Math.max(state.viewW, state.viewH) * 0.55;
      ctx.drawImage(SPRITES.somaCyan, state.viewW * 0.5 - gR, state.stageCenterY - gR, gR * 2, gR * 2);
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
    if (state.mode === 'auto') {
      drawDetourPathway(timeSec);
    }
    drawOldHabitPathway(timeSec);
    drawHeroNeuron(heroB, timeSec, 0, true);
    drawHeroNeuron(heroA, timeSec, 0, false);
    if (state.mode === 'auto') {
      drawTargetBeacon(timeSec);
      drawGrowingAxonAndCone(timeSec, 0);
    }
    drawSynapseInset(timeSec);

    ctx.restore();

    state.lastDrawMs = performance.now() - drawStart;

    updateFloatingOverlays();
    requestAnimationFrame(tick);
  }

  // --- URL Parameter Initialization & Bootstrap ---
  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'auto') {
      state.mode = 'auto';
    }
    if (params.get('view') === 'overview') {
      state.viewMode = 'overview';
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
    resetSimulation(true);
  }

  updateViewportMetrics();
  applyUrlParams();
  requestAnimationFrame(tick);
})();
