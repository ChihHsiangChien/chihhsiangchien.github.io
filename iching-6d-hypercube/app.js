(() => {
  'use strict';

  // 影片模式（?video=1）：停用自動旋轉與指標互動、星空改固定種子，
  // 狀態由 window.__yijingLab 同步指定，逐格截圖可重現。
  const VIDEO = document.documentElement.classList.contains('video-mode');
  const QUERY = new URLSearchParams(location.search);

  const canvas = document.getElementById('cubeCanvas');
  const ctx = canvas.getContext('2d');

  const dimBtns = document.querySelectorAll('.dim-btn');
  const dimTitle = document.getElementById('dimTitle');
  const edgeCountTag = document.getElementById('edgeCountTag');
  const btnEvolve = document.getElementById('btnEvolve');
  const btnAutoRotate = document.getElementById('btnAutoRotate');
  const btnShowAxes = document.getElementById('btnShowAxes');

  const hexGraphic = document.getElementById('hexGraphic');
  const hexNameEl = document.getElementById('hexName');
  const hexTrigramsEl = document.getElementById('hexTrigrams');
  const hexBinaryEl = document.getElementById('hexBinary');
  const yaoControlsEl = document.getElementById('yaoControls');
  const videoReadoutEl = document.getElementById('videoReadout');

  const YAO_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  const AXIS_COLORS = ['#fb7185', '#fbbf24', '#4ade80', '#22d3ee', '#a78bfa', '#f472b6'];
  const DIM_DESCRIPTIONS = {
    1: '加入初爻（兩儀） ・ 2¹ = 2',
    2: '加入二爻（四象） ・ 2² = 4',
    3: '加入三爻（八卦） ・ 2³ = 8',
    4: '加入四爻 ・ 2⁴ = 16',
    5: '加入五爻 ・ 2⁵ = 32',
    6: '加入上爻（六十四卦） ・ 2⁶ = 64',
  };

  // Trigrams indexed by 3-bit value (bit0=bottom, bit1=mid, bit2=top)
  const TRIGRAMS = {
    7: { name: '乾', nature: '天' },
    0: { name: '坤', nature: '地' },
    1: { name: '震', nature: '雷' },
    6: { name: '巽', nature: '風' },
    2: { name: '坎', nature: '水' },
    5: { name: '離', nature: '火' },
    4: { name: '艮', nature: '山' },
    3: { name: '兌', nature: '澤' },
  };

  // 64 Hexagrams indexed by [upperTrigram][lowerTrigram] -> { num (King Wen 1..64), name }
  // Trigram order: 乾7, 兌3, 離5, 震1, 巽6, 坎2, 艮4, 坤0
  const HEX_TABLE = {
    '7_7': [1, '乾為天'], '7_3': [10, '天澤履'], '7_5': [13, '天火同人'], '7_1': [25, '天雷無妄'],
    '7_6': [44, '天風姤'], '7_2': [6, '天水訟'], '7_4': [33, '天山遁'], '7_0': [12, '天地否'],
    '3_7': [43, '澤天夬'], '3_3': [58, '兌為澤'], '3_5': [49, '澤火革'], '3_1': [17, '澤雷隨'],
    '3_6': [28, '澤風大過'], '3_2': [47, '澤水困'], '3_4': [31, '澤山咸'], '3_0': [45, '澤地萃'],
    '5_7': [14, '火天大有'], '5_3': [38, '火澤睽'], '5_5': [30, '離為火'], '5_1': [21, '火雷噬嗑'],
    '5_6': [50, '火風鼎'], '5_2': [64, '火水未濟'], '5_4': [56, '火山旅'], '5_0': [35, '火地晉'],
    '1_7': [34, '雷天大壯'], '1_3': [54, '雷澤歸妹'], '1_5': [55, '雷火豐'], '1_1': [51, '震為雷'],
    '1_6': [32, '雷風恆'], '1_2': [40, '雷水解'], '1_4': [62, '雷山小過'], '1_0': [16, '雷地豫'],
    '6_7': [9, '風天小畜'], '6_3': [61, '風澤中孚'], '6_5': [37, '風火家人'], '6_1': [42, '風雷益'],
    '6_6': [57, '巽為風'], '6_2': [59, '風水渙'], '6_4': [53, '風山漸'], '6_0': [20, '風地觀'],
    '2_7': [5, '水天需'], '2_3': [60, '水澤節'], '2_5': [63, '水火既濟'], '2_1': [3, '水雷屯'],
    '2_6': [48, '水風井'], '2_2': [29, '坎為水'], '2_4': [39, '水山蹇'], '2_0': [8, '水地比'],
    '4_7': [26, '山天大畜'], '4_3': [41, '山澤損'], '4_5': [22, '山火賁'], '4_1': [27, '山雷頤'],
    '4_6': [18, '山風蠱'], '4_2': [4, '山水蒙'], '4_4': [52, '艮為山'], '4_0': [23, '山地剝'],
    '0_7': [11, '地天泰'], '0_3': [19, '地澤臨'], '0_5': [36, '地火明夷'], '0_1': [24, '地雷復'],
    '0_6': [46, '地風升'], '0_2': [7, '地水師'], '0_4': [15, '地山謙'], '0_0': [2, '坤為地'],
  };

  let W = 640;
  let H = 480;
  let dim = 4; // 1..6
  let selectedVertex = 15; // bitmask 0..(2^dim - 1)
  let autoRotate = !VIDEO; // 影片模式預設靜止，由 __yijingLab.step 逐格推進
  let showAxes = true;
  let yaw = 0.52;
  let pitch = 0.35;
  let hyperAngle = 0;
  let zoom = VIDEO ? 1.15 : 1.0; // 影片模式畫布較寬，預設略放大填畫面

  let evolving = false;
  let evolveTimer = null;

  // Starfield background（影片模式用固定種子，同一狀態截圖一致）
  let seed = 20261226;
  const rand = VIDEO
    ? () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    : Math.random;
  const stars = Array.from({ length: 70 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.6 + rand() * 1.1,
    a: 0.2 + rand() * 0.5,
  }));

  // Projected screen positions for hit-testing
  let projectedNodes = [];

  const pointers = new Map();
  let lastPinchDist = 0;
  let dragMoved = false;
  let lastTs = 0;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(220, Math.floor(rect.height));
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Basis vectors for 6 dimensions in 3D space (4th, 5th, 6th slowly precess if autoRotate)
  function getBasisVectors() {
    const h4 = hyperAngle * 0.7;
    const h5 = hyperAngle * 0.5;
    const h6 = hyperAngle * 0.35;
    return [
      { x: 1.0, y: 0.0, z: 0.0 },                                           // 初爻 (X)
      { x: 0.0, y: 1.0, z: 0.0 },                                           // 二爻 (Y)
      { x: 0.0, y: 0.0, z: 1.0 },                                           // 三爻 (Z)
      { x: 0.55 * Math.cos(h4), y: 0.28, z: 0.55 * Math.sin(h4) },          // 四爻
      { x: -0.38 * Math.sin(h5), y: 0.42 * Math.cos(h5), z: 0.35 },         // 五爻
      { x: 0.32 * Math.cos(h6), y: -0.36 * Math.sin(h6), z: -0.38 },        // 上爻
    ];
  }

  function projectPoint3D(px, py, pz) {
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    const x1 = px * cosY - pz * sinY;
    const z1 = px * sinY + pz * cosY;
    const y2 = py * cosP - z1 * sinP;
    const z2 = py * sinP + z1 * cosP;

    const persp = 4.2 / Math.max(1.2, 4.2 - z2 * 0.65);
    const scale = (Math.min(W, H) * 0.22 * zoom) / (1 + (dim - 3) * 0.14);
    return {
      sx: W * 0.5 + x1 * scale * persp,
      sy: H * 0.5 - y2 * scale * persp,
      depth: z2,
    };
  }

  // 位序約定（全系列統一）：初爻為二進位最高位。
  // 內部 mask 以 bit0=初爻儲存（幾何與卦表索引），對外數值 value 換算為初爻最高位，
  // 使顯示字串（初→上由左至右）與括號數值一致，例如兌 110 = 6（舊版誤顯示 110 (3)）。
  function maskToValue(mask, d) {
    let v = 0;
    for (let b = 0; b < d; b++) v = (v << 1) | ((mask >> b) & 1);
    return v;
  }
  function valueToMask(value, d) {
    let mask = 0;
    for (let b = 0; b < d; b++) {
      if ((value >> (d - 1 - b)) & 1) mask |= 1 << b;
    }
    return mask;
  }
  function bitsOf(mask, d) {
    const bits = [];
    for (let b = 0; b < d; b++) bits.push((mask >> b) & 1);
    return bits; // [初爻, ..., 上爻]
  }
  function binaryString(mask, d) {
    return bitsOf(mask, d).join(''); // 初→上，左邊為最高位
  }

  function updateHexPanel() {
    const mask = selectedVertex & ((1 << dim) - 1);
    selectedVertex = mask;

    const lower = mask & 7;
    const upper = (mask >> 3) & 7;
    const info = HEX_TABLE[`${upper}_${lower}`];
    const upTri = TRIGRAMS[upper];
    const loTri = TRIGRAMS[lower];

    if (dim === 6 && info) {
      const unicodeHex = String.fromCodePoint(0x4dc0 + info[0] - 1);
      hexNameEl.textContent = `${unicodeHex} 第${info[0]}卦・${info[1]}`;
      hexTrigramsEl.textContent = `上${upTri.name}（${upTri.nature}）下${loTri.name}（${loTri.nature}）`;
    } else if (dim === 3) {
      // 八卦符號依初爻最高位數值：乾7兌6離5震4巽3坎2艮1坤0 -> U+2630..U+2637 順序
      const symbol = String.fromCodePoint(0x2630 + (7 - maskToValue(mask, 3)));
      hexNameEl.textContent = `${symbol} ${loTri.name}卦（${loTri.nature}）`;
      hexTrigramsEl.textContent = '三爻八卦立方體頂點';
    } else {
      hexNameEl.textContent = `${dim} 維頂點 #${maskToValue(mask, dim)}`;
      hexTrigramsEl.textContent = `目前顯示前 ${dim} 爻（其餘高維補 0）`;
    }

    const binStr = binaryString(mask, dim);
    hexBinaryEl.textContent = `二進制 (初→上)：${binStr} (${maskToValue(mask, dim)})`;
    if (videoReadoutEl) {
      videoReadoutEl.innerHTML =
        `<div class="vr-name">${hexNameEl.textContent}</div>` +
        `<div class="vr-sub">${hexTrigramsEl.textContent}｜二進制 (初→上) ${binStr} (${maskToValue(mask, dim)})</div>`;
    }

    // Draw 6-line hexagram graphic (top line at index 5 down to bottom 0)
    hexGraphic.innerHTML = '';
    for (let b = 5; b >= 0; b--) {
      const line = document.createElement('div');
      const isYang = ((mask >> b) & 1) === 1;
      line.className = `hex-line ${isYang ? 'yang' : 'yin'}${b >= dim ? ' dim' : ''}`;
      if (!isYang) {
        line.innerHTML = '<span></span><span></span>';
      }
      hexGraphic.appendChild(line);
    }

    // Build clickable yao flip buttons (top 5 down to 0)
    yaoControlsEl.innerHTML = '';
    for (let b = 5; b >= 0; b--) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'yao-btn';
      btn.disabled = b >= dim;
      const isYang = ((mask >> b) & 1) === 1;
      btn.innerHTML = `
        <span style="color:${AXIS_COLORS[b]}">${YAO_NAMES[b]}（維度 ${b + 1}）</span>
        <span class="yao-state ${isYang ? 'yang' : 'yin'}">${b >= dim ? '未啟用' : isYang ? '━━ 陽 (1)' : '━ ━ 陰 (0)'}</span>
      `;
      btn.addEventListener('click', () => {
        selectedVertex ^= 1 << b;
        updateHexPanel();
      });
      yaoControlsEl.appendChild(btn);
    }
  }

  function setDimension(newDim) {
    dim = newDim;
    selectedVertex = selectedVertex & ((1 << dim) - 1);
    dimBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.dim) === dim));
    dimTitle.textContent = DIM_DESCRIPTIONS[dim];
    const totalEdges = dim * (1 << (dim - 1));
    edgeCountTag.textContent = `${1 << dim} 頂點 ｜ ${totalEdges} 條變爻連線`;
    updateHexPanel();
  }

  function drawMiniGlyph(sx, sy, mask, isSelected, isNeighbor) {
    const gw = dim >= 5 ? 16 : 20;
    const gh = dim >= 5 ? 16 : 20;
    ctx.save();
    ctx.fillStyle = isSelected ? '#1e293b' : '#090f1d';
    ctx.strokeStyle = isSelected ? '#fde047' : isNeighbor ? '#38bdf8' : 'rgba(148,163,184,0.45)';
    ctx.lineWidth = isSelected ? 2.2 : isNeighbor ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(sx - gw / 2 - 3, sy - gh / 2 - 3, gw + 6, gh + 6, 4);
    ctx.fill();
    ctx.stroke();

    const stepY = gh / Math.max(1, dim);
    for (let b = 0; b < dim; b++) {
      const y = sy + gh / 2 - (b + 0.5) * stepY;
      const isYang = ((mask >> b) & 1) === 1;
      ctx.fillStyle = isYang ? '#fbbf24' : '#60a5fa';
      if (isYang) {
        ctx.fillRect(sx - gw / 2, y - 1, gw, Math.max(1.5, stepY * 0.45));
      } else {
        const segW = gw * 0.4;
        const h = Math.max(1.5, stepY * 0.45);
        ctx.fillRect(sx - gw / 2, y - 1, segW, h);
        ctx.fillRect(sx + gw / 2 - segW, y - 1, segW, h);
      }
    }
    ctx.restore();
  }

  function render(ts) {
    requestAnimationFrame(render);
    draw(ts);
  }

  function draw(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (autoRotate && pointers.size === 0) {
      yaw += dt * 0.34;
      if (dim >= 4) hyperAngle += dt * 0.35;
    }

    // Background + stars
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#03060e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffffff';
    for (const st of stars) {
      ctx.globalAlpha = st.a;
      ctx.beginPath();
      ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const basis = getBasisVectors();
    const nVerts = 1 << dim;
    const pts3D = new Array(nVerts);
    projectedNodes = new Array(nVerts);

    for (let v = 0; v < nVerts; v++) {
      let x = 0, y = 0, z = 0;
      for (let b = 0; b < dim; b++) {
        const sign = ((v >> b) & 1) ? 1 : -1;
        x += sign * basis[b].x;
        y += sign * basis[b].y;
        z += sign * basis[b].z;
      }
      pts3D[v] = { x, y, z };
      projectedNodes[v] = { ...projectPoint3D(x, y, z), mask: v };
    }

    // Draw edges (Hamming distance = 1)
    for (let v = 0; v < nVerts; v++) {
      for (let b = 0; b < dim; b++) {
        const u = v ^ (1 << b);
        if (u < v) continue;
        const p1 = projectedNodes[v];
        const p2 = projectedNodes[u];
        const touchesSelected = v === selectedVertex || u === selectedVertex;

        ctx.strokeStyle = touchesSelected ? AXIS_COLORS[b] : 'rgba(203, 213, 225, 0.22)';
        ctx.lineWidth = touchesSelected ? 2.4 : 1.0;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
    }

    // Draw central colored basis axes (matching reference screenshot!)
    if (showAxes) {
      const origin = projectPoint3D(0, 0, 0);
      for (let b = 0; b < dim; b++) {
        const tip = projectPoint3D(basis[b].x * 1.15, basis[b].y * 1.15, basis[b].z * 1.15);
        ctx.strokeStyle = AXIS_COLORS[b];
        ctx.fillStyle = AXIS_COLORS[b];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(origin.sx, origin.sy);
        ctx.lineTo(tip.sx, tip.sy);
        ctx.stroke();

        // Arrowhead
        const ang = Math.atan2(tip.sy - origin.sy, tip.sx - origin.sx);
        ctx.beginPath();
        ctx.moveTo(tip.sx, tip.sy);
        ctx.lineTo(tip.sx - Math.cos(ang - 0.4) * 8, tip.sy - Math.sin(ang - 0.4) * 8);
        ctx.lineTo(tip.sx - Math.cos(ang + 0.4) * 8, tip.sy - Math.sin(ang + 0.4) * 8);
        ctx.closePath();
        ctx.fill();

        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${YAO_NAMES[b]} 陽+`, tip.sx, tip.sy - 10);
      }
    }

    // Sort vertices back-to-front and draw mini hexagram glyphs
    const sorted = [...projectedNodes].sort((a, b) => a.depth - b.depth);
    for (const node of sorted) {
      const isSel = node.mask === selectedVertex;
      const xor = node.mask ^ selectedVertex;
      const isNeighbor = xor !== 0 && (xor & (xor - 1)) === 0;
      drawMiniGlyph(node.sx, node.sy, node.mask, isSel, isNeighbor);
    }
  }

  // Events
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resizeCanvas);

  dimBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (evolveTimer) {
        clearInterval(evolveTimer);
        evolveTimer = null;
        evolving = false;
        btnEvolve.textContent = '🎬 維度演進';
      }
      setDimension(Number(btn.dataset.dim));
    });
  });

  btnEvolve.addEventListener('click', () => {
    if (evolving) {
      clearInterval(evolveTimer);
      evolveTimer = null;
      evolving = false;
      btnEvolve.textContent = '🎬 維度演進';
      return;
    }
    evolving = true;
    btnEvolve.textContent = '⏹️ 停止演進';
    let d = 1;
    setDimension(d);
    evolveTimer = setInterval(() => {
      d++;
      if (d > 6) {
        clearInterval(evolveTimer);
        evolveTimer = null;
        evolving = false;
        btnEvolve.textContent = '🎬 維度演進';
        return;
      }
      setDimension(d);
    }, 1500);
  });

  btnAutoRotate.addEventListener('click', () => {
    autoRotate = !autoRotate;
    btnAutoRotate.classList.toggle('active', autoRotate);
  });

  btnShowAxes.addEventListener('click', () => {
    showAxes = !showAxes;
    btnShowAxes.classList.toggle('active', showAxes);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (VIDEO) return; // 影片模式只接受 __yijingLab 控制
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    dragMoved = false;
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const cur = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, cur);

    if (pointers.size === 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      if (Math.hypot(dx, dy) > 2) dragMoved = true;
      yaw += dx * 0.01;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * 0.01));
    } else if (pointers.size === 2) {
      dragMoved = true;
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        zoom = Math.max(0.5, Math.min(2.2, zoom * (dist / lastPinchDist)));
      }
      lastPinchDist = dist;
    }
  });

  function releasePointer(e) {
    if (pointers.size === 1 && !dragMoved) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      let best = -1;
      let bestD = 26;
      for (const node of projectedNodes) {
        const d = Math.hypot(x - node.sx, y - node.sy);
        if (d < bestD) { bestD = d; best = node.mask; }
      }
      if (best >= 0) {
        selectedVertex = best;
        updateHexPanel();
      }
    }
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  canvas.addEventListener('wheel', (e) => {
    if (VIDEO) return;
    e.preventDefault();
    zoom = Math.max(0.5, Math.min(2.2, zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  }, { passive: false });

  window.addEventListener('beforeunload', () => {
    if (evolveTimer) clearInterval(evolveTimer);
  });

  /* =========================================================================
   * 錄製控制 API：window.__yijingLab（一般模式與影片模式皆可用）
   * 位序：bits 陣列與 binary 字串皆為 [初爻, ..., 上爻]，初爻為最高位，
   * value 為該二進位數值（兌 110 = 6）；vertexMask 為內部 bit0=初爻的儲存值。
   * 所有 setter 同步套用並立即重繪，回傳 getState()；無效輸入 throw。
   * ========================================================================= */
  function stopEvolve() {
    if (evolveTimer) { clearInterval(evolveTimer); evolveTimer = null; }
    evolving = false;
    btnEvolve.textContent = '🎬 維度演進';
  }
  function syncToggleButtons() {
    btnAutoRotate.classList.toggle('active', autoRotate);
    btnShowAxes.classList.toggle('active', showAxes);
  }
  function hexInfo() {
    if (dim !== 6) return null;
    const lower = selectedVertex & 7;
    const upper = (selectedVertex >> 3) & 7;
    const info = HEX_TABLE[`${upper}_${lower}`];
    return info ? { num: info[0], name: info[1] } : null;
  }
  function getState() {
    const mask = selectedVertex & ((1 << dim) - 1);
    return {
      video: VIDEO,
      dim,
      bits: bitsOf(mask, dim),
      binary: binaryString(mask, dim),
      value: maskToValue(mask, dim),
      vertexMask: mask,
      hexagram: hexInfo(),
      yaw, pitch, hyperAngle, zoom,
      autoRotate, showAxes,
    };
  }
  function checkDim(d) {
    if (!Number.isInteger(d) || d < 1 || d > 6) throw new Error('dim 須為 1–6 整數');
    return d;
  }
  function setState(partial) {
    if (!partial || typeof partial !== 'object') throw new Error('setState 需要物件參數');
    stopEvolve();
    if (partial.hexagram !== undefined || partial.gua !== undefined) {
      const num = partial.hexagram !== undefined ? partial.hexagram : partial.gua;
      if (!Number.isInteger(num) || num < 1 || num > 64) throw new Error('gua 須為 1–64 整數');
      let found = null;
      for (const key of Object.keys(HEX_TABLE)) {
        if (HEX_TABLE[key][0] === num) {
          const [upper, lower] = key.split('_').map(Number);
          found = (upper << 3) | lower;
          break;
        }
      }
      dim = 6;
      selectedVertex = found;
    }
    if (partial.dim !== undefined) dim = checkDim(partial.dim);
    if (partial.bits !== undefined) {
      const bits = partial.bits;
      if (!Array.isArray(bits) || bits.length < 1 || bits.length > 6 ||
          bits.some((b) => b !== 0 && b !== 1)) throw new Error('bits 須為 1–6 個 0/1，順序 [初爻..上爻]');
      dim = bits.length;
      selectedVertex = bits.reduce((m, b, i) => m | (b << i), 0);
    }
    if (partial.binary !== undefined) {
      const bin = String(partial.binary);
      if (!/^[01]{1,6}$/.test(bin)) throw new Error('binary 須為 1–6 位 0/1 字串，左邊為初爻（最高位）');
      dim = bin.length;
      selectedVertex = valueToMask(parseInt(bin, 2), dim);
    }
    if (partial.value !== undefined) {
      const max = (1 << dim) - 1;
      if (!Number.isInteger(partial.value) || partial.value < 0 || partial.value > max) {
        throw new Error(`value 須為 0–${max} 整數（初爻為最高位）`);
      }
      selectedVertex = valueToMask(partial.value, dim);
    }
    if (partial.vertexMask !== undefined) {
      const max = (1 << dim) - 1;
      if (!Number.isInteger(partial.vertexMask) || partial.vertexMask < 0 || partial.vertexMask > max) {
        throw new Error(`vertexMask 須為 0–${max} 整數（bit0=初爻）`);
      }
      selectedVertex = partial.vertexMask;
    }
    if (partial.flipYao !== undefined) {
      const pos = partial.flipYao; // 1=初爻 ... 6=上爻
      if (!Number.isInteger(pos) || pos < 1 || pos > dim) throw new Error(`flipYao 須為 1–${dim}（1=初爻）`);
      selectedVertex ^= 1 << (pos - 1);
    }
    for (const k of ['yaw', 'pitch', 'hyperAngle', 'zoom']) {
      if (partial[k] !== undefined) {
        if (!Number.isFinite(partial[k])) throw new Error(`${k} 須為有限數值`);
        if (k === 'yaw') yaw = partial[k];
        else if (k === 'pitch') pitch = Math.max(-1.45, Math.min(1.45, partial[k]));
        else if (k === 'hyperAngle') hyperAngle = partial[k];
        else zoom = Math.max(0.5, Math.min(2.2, partial[k]));
      }
    }
    if (partial.autoRotate !== undefined) autoRotate = Boolean(partial.autoRotate);
    if (partial.showAxes !== undefined) showAxes = Boolean(partial.showAxes);
    setDimension(dim);
    syncToggleButtons();
    draw(performance.now());
    return getState();
  }

  window.__yijingLab = {
    ready: false,
    isVideoMode: () => VIDEO,
    getState,
    setState,
    setDimension: (d) => setState({ dim: d }),
    setValue: (v) => setState({ value: v }),
    setBinary: (bin) => setState({ binary: bin }),
    setBits: (bits) => setState({ bits }),
    setHexagram: (num) => setState({ gua: num }),
    flipYao: (pos) => setState({ flipYao: pos }),
    setView: (view) => setState(view || {}),
    pause: () => setState({ autoRotate: false }),
    resume: () => setState({ autoRotate: true }),
    // 逐格推進旋轉（與自動旋轉同速率），回傳新狀態；影片模式預設靜止靠此驅動
    step: (dtSeconds) => {
      const dt = Number(dtSeconds);
      if (!Number.isFinite(dt) || dt < 0) throw new Error('step 需要非負秒數');
      yaw += dt * 0.34;
      if (dim >= 4) hyperAngle += dt * 0.35;
      draw(performance.now());
      return getState();
    },
  };

  // Init（URL 參數：dim=1..6、value=數值、binary=110、gua=1..64、yaw/pitch/zoom）
  resizeCanvas();
  setDimension(4);
  syncToggleButtons();
  const initState = {};
  if (QUERY.has('dim')) initState.dim = Number(QUERY.get('dim'));
  if (QUERY.has('gua')) initState.gua = Number(QUERY.get('gua'));
  if (QUERY.has('binary')) initState.binary = QUERY.get('binary');
  if (QUERY.has('value')) initState.value = Number(QUERY.get('value'));
  for (const k of ['yaw', 'pitch', 'hyperAngle', 'zoom']) {
    if (QUERY.has(k)) initState[k] = Number(QUERY.get(k));
  }
  if (Object.keys(initState).length) {
    try { setState(initState); } catch (e) { console.warn('URL 參數無效，忽略：', e.message); }
  }
  window.__yijingLab.ready = true;
  requestAnimationFrame(render);
})();
