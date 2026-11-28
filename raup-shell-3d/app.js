(() => {
  'use strict';

  const canvas = document.getElementById('shellCanvas');
  const ctx = canvas.getContext('2d');

  const statusPill = document.getElementById('statusPill');
  const formulaHud = document.getElementById('formulaHud');
  const btnGrow = document.getElementById('btnGrow');
  const btnAutoSpin = document.getElementById('btnAutoSpin');
  const btnStyle = document.getElementById('btnStyle');

  const presetBtns = document.querySelectorAll('.preset-btn');
  const sliderW = document.getElementById('sliderW');
  const sliderD = document.getElementById('sliderD');
  const sliderT = document.getElementById('sliderT');
  const sliderTurns = document.getElementById('sliderTurns');

  const valW = document.getElementById('valW');
  const valD = document.getElementById('valD');
  const valT = document.getElementById('valT');
  const valTurns = document.getElementById('valTurns');
  const presetTitle = document.getElementById('presetTitle');
  const presetDesc = document.getElementById('presetDesc');

  const PRESETS = {
    nautilus: {
      title: '🐚 鸚鵡螺（Nautilus）',
      W: 3.2,
      D: 0.02,
      T: 0.0,
      turns: 2.8,
      flatness: 1.0,
      hue: 32,
      desc: '平面對數螺線（T = 0），螺層緊貼中心軸（D ≈ 0），每轉一圈半徑放大約 3.2 倍，形成高度對稱且抗壓的腔室結構。',
    },
    ammonite: {
      title: '🌀 菊石（Ammonite）',
      W: 2.1,
      D: 0.48,
      T: 0.0,
      turns: 3.4,
      flatness: 0.82,
      hue: 42,
      desc: '同樣位於平面（T = 0），但距軸距離較大（D ≈ 0.48），中央形成明顯開放的臍孔，展現古生代／中生代頭足類經典盤捲。',
    },
    snail: {
      title: '🐌 蝸牛（Snail / Helix）',
      W: 2.0,
      D: 0.25,
      T: 1.25,
      turns: 3.2,
      flatness: 1.0,
      hue: 26,
      desc: '加入軸向平移（T = 1.25）後，平面螺線立刻立體化為圓錐狀螺旋殼，兼顧體積成長與平衡重心。',
    },
    turritella: {
      title: '🗼 塔螺（Turritella）',
      W: 1.35,
      D: 0.35,
      T: 4.2,
      turns: 4.3,
      flatness: 1.0,
      hue: 205,
      desc: '螺層擴張率小（W = 1.35）但沿軸平移極大（T = 4.2），使螺殼拉長成細高尖塔狀，適合鑽入沙泥棲息。',
    },
    clam: {
      title: '🦪 雙殼貝（Clam / Bivalve）',
      W: 120.0,
      D: 0.05,
      T: 0.0,
      turns: 0.32,
      flatness: 0.65,
      hue: 215,
      desc: '驚人的數學統一性！雙殼貝的單片貝殼其實就是「極大擴張率 W ≈ 120、只旋轉約 1/3 圈」的對數螺線！',
    },
    unoccupied: {
      title: '👽 自然界不存在的形態（空白形態空間）',
      W: 1.48,
      D: 0.78,
      T: 2.8,
      turns: 3.3,
      flatness: 1.0,
      hue: 280,
      desc: 'Raup 發現理論空間中大部分區域並未在自然界演化出來——例如此處螺層彼此懸空分離，結構極脆弱且浪費鈣質。',
    },
  };

  let W = 640;
  let H = 480;
  let paramW = 3.2;
  let paramD = 0.02;
  let paramT = 0.0;
  let paramTurns = 2.8;
  let paramFlatness = 1.0;
  let baseHue = 32;

  // Smooth transition targets
  let targetState = null;

  let yaw = 0.55;
  let pitch = 0.48;
  let zoom = 1.0;
  let autoSpin = true;
  let renderMode = 'shaded'; // 'shaded' | 'wireframe'
  let growthFraction = 1.0;
  let growing = false;

  // Pointer orbit & pinch zoom
  const pointers = new Map();
  let lastPinchDist = 0;
  let lastTs = 0;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(300, Math.floor(rect.width));
    H = Math.max(220, Math.floor(rect.height));
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateReadouts() {
    valW.textContent = paramW >= 10 ? paramW.toFixed(1) : paramW.toFixed(2);
    valD.textContent = paramD.toFixed(2);
    valT.textContent = paramT.toFixed(2);
    valTurns.textContent = `${paramTurns.toFixed(2)} 圈`;
    formulaHud.textContent = `W = ${valW.textContent} ｜ D = ${valD.textContent} ｜ T = ${valT.textContent}`;

    // Heuristic check for unoccupied morphospace (disconnected whorls)
    const innerEdge = paramD;
    const isDisconnected = innerEdge > 0.62 || (paramT > 2.2 && paramD > 0.52);
    statusPill.textContent = isDisconnected
      ? '⚠️ 未演化空白形態空間（螺層懸空分離）'
      : '✅ 自然界可演化形態（螺層緊密支撐）';
    statusPill.classList.toggle('unoccupied', isDisconnected);
  }

  function syncSliders() {
    sliderW.value = String(Math.log10(paramW));
    sliderD.value = String(paramD);
    sliderT.value = String(paramT);
    sliderTurns.value = String(paramTurns);
    updateReadouts();
  }

  function selectPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === key));
    presetTitle.textContent = p.title;
    presetDesc.textContent = p.desc;

    targetState = {
      W: p.W,
      D: p.D,
      T: p.T,
      turns: p.turns,
      flatness: p.flatness,
      hue: p.hue,
    };
  }

  function buildShellFaces() {
    const activeTurns = Math.max(0.08, paramTurns * growthFraction);
    const thetaMax = activeTurns * Math.PI * 2;
    const segTheta = Math.max(28, Math.round(activeTurns * 36));
    const segPhi = 20;

    // Generate vertices in 3D space
    const grid = [];
    const maxR = Math.pow(paramW, activeTurns);
    const normScale = 1 / Math.max(0.35, maxR * (1 + paramT * 0.25));

    // Estimate vertical center to keep shell centered in viewport
    const zMinEst = paramT * ((1 + paramD) * 0.5) * normScale;
    const zMaxEst = paramT * ((1 + paramD) * 0.5 * maxR) * normScale;
    const zOffset = (zMinEst + zMaxEst) * 0.5;

    for (let i = 0; i <= segTheta; i++) {
      const theta = (i / segTheta) * thetaMax;
      const rOuter = Math.pow(paramW, theta / (Math.PI * 2));
      const rc = ((1 + paramD) * 0.5) * rOuter;
      const a = ((1 - paramD) * 0.5) * rOuter;
      const zc = paramT * rc;

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const ring = [];
      for (let j = 0; j <= segPhi; j++) {
        const phi = (j / segPhi) * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        const rad = rc + a * cosP;
        const x = rad * cosT * normScale;
        const y = rad * sinT * normScale;
        const z = (zc + a * paramFlatness * sinP) * normScale - zOffset;
        ring.push({ x, y, z, u: i / segTheta, v: j / segPhi });
      }
      grid.push(ring);
    }

    // Rotate 3D points into camera space
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const rotGrid = grid.map((ring) =>
      ring.map((pt) => {
        const x1 = pt.x * cosY - pt.y * sinY;
        const y1 = pt.x * sinY + pt.y * cosY;
        const z1 = pt.z;

        const y2 = y1 * cosP - z1 * sinP;
        const z2 = y1 * sinP + z1 * cosP;

        const persp = 3.2 / Math.max(0.6, 3.2 - y2 * 0.7);
        const viewScale = Math.min(W, H) * 0.34 * zoom;
        return {
          sx: W * 0.5 + x1 * viewScale * persp,
          sy: H * 0.52 - z2 * viewScale * persp,
          rx: x1,
          ry: y2,
          rz: z2,
          u: pt.u,
        };
      })
    );

    // Build quads with surface normal lighting & painter's sort depth
    const faces = [];
    const lightDir = { x: 0.45, y: -0.65, z: 0.61 };

    for (let i = 0; i < segTheta; i++) {
      for (let j = 0; j < segPhi; j++) {
        const p0 = rotGrid[i][j];
        const p1 = rotGrid[i + 1][j];
        const p2 = rotGrid[i + 1][j + 1];
        const p3 = rotGrid[i][j + 1];

        const ux = p1.rx - p0.rx;
        const uy = p1.ry - p0.ry;
        const uz = p1.rz - p0.rz;
        const vx = p3.rx - p0.rx;
        const vy = p3.ry - p0.ry;
        const vz = p3.rz - p0.rz;

        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;

        const diff = Math.max(0.14, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z);
        const rib = (i % 3 === 0) ? 0.92 : 1.0; // Subtle growth ridges
        const depth = (p0.ry + p1.ry + p2.ry + p3.ry) * 0.25;

        faces.push({
          p0, p1, p2, p3,
          depth,
          light: diff * rib,
          u: p0.u,
        });
      }
    }

    faces.sort((a, b) => a.depth - b.depth);
    return faces;
  }

  function render(ts) {
    requestAnimationFrame(render);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    // Smooth preset transition
    if (targetState) {
      const k = Math.min(1, dt * 7);
      paramW += (targetState.W - paramW) * k;
      paramD += (targetState.D - paramD) * k;
      paramT += (targetState.T - paramT) * k;
      paramTurns += (targetState.turns - paramTurns) * k;
      paramFlatness += (targetState.flatness - paramFlatness) * k;
      baseHue += (targetState.hue - baseHue) * k;
      syncSliders();

      if (
        Math.abs(targetState.W - paramW) < 0.01 &&
        Math.abs(targetState.D - paramD) < 0.002 &&
        Math.abs(targetState.T - paramT) < 0.01
      ) {
        paramW = targetState.W;
        paramD = targetState.D;
        paramT = targetState.T;
        paramTurns = targetState.turns;
        paramFlatness = targetState.flatness;
        targetState = null;
        syncSliders();
      }
    }

    if (growing) {
      growthFraction += dt * 0.45;
      if (growthFraction >= 1.0) {
        growthFraction = 1.0;
        growing = false;
        btnGrow.textContent = '🌱 生長動畫';
      }
    }

    if (autoSpin && pointers.size === 0) {
      yaw += dt * 0.45;
    }

    // Clear background
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#030712');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const faces = buildShellFaces();

    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(f.p0.sx, f.p0.sy);
      ctx.lineTo(f.p1.sx, f.p1.sy);
      ctx.lineTo(f.p2.sx, f.p2.sy);
      ctx.lineTo(f.p3.sx, f.p3.sy);
      ctx.closePath();

      if (renderMode === 'wireframe') {
        ctx.strokeStyle = `hsla(${baseHue + f.u * 25}, 85%, 65%, 0.45)`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else {
        const hue = (baseHue + f.u * 18) % 360;
        const lum = Math.round(18 + f.light * 58);
        const col = `hsl(${hue}, 58%, ${lum}%)`;
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = `hsla(${hue}, 40%, ${Math.max(10, lum - 10)}%, 0.45)`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }

  // Events
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resizeCanvas);

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectPreset(btn.dataset.preset));
  });

  function clearPresetHighlight() {
    targetState = null;
    presetBtns.forEach((b) => b.classList.remove('active'));
    presetTitle.textContent = '🔬 自訂參數形態';
    presetDesc.textContent = '透過調整 W、D、T 三個數學參數，自由探索自然界與理論空間中的貝殼幾何形態。';
  }

  sliderW.addEventListener('input', () => {
    clearPresetHighlight();
    paramW = Math.pow(10, Number(sliderW.value));
    paramFlatness = 1.0;
    updateReadouts();
  });

  sliderD.addEventListener('input', () => {
    clearPresetHighlight();
    paramD = Number(sliderD.value);
    updateReadouts();
  });

  sliderT.addEventListener('input', () => {
    clearPresetHighlight();
    paramT = Number(sliderT.value);
    updateReadouts();
  });

  sliderTurns.addEventListener('input', () => {
    targetState = null;
    paramTurns = Number(sliderTurns.value);
    updateReadouts();
  });

  btnGrow.addEventListener('click', () => {
    growthFraction = 0.05;
    growing = true;
    btnGrow.textContent = '🌱 生長中...';
  });

  btnAutoSpin.addEventListener('click', () => {
    autoSpin = !autoSpin;
    btnAutoSpin.classList.toggle('active', autoSpin);
  });

  btnStyle.addEventListener('click', () => {
    renderMode = renderMode === 'shaded' ? 'wireframe' : 'shaded';
    btnStyle.textContent = renderMode === 'shaded' ? '🎨 實體著色' : '🕸️ 網格線框';
  });

  // Pointer orbit & pinch zoom
  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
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
      yaw += dx * 0.01;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * 0.01));
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        zoom = Math.max(0.45, Math.min(2.4, zoom * (dist / lastPinchDist)));
      }
      lastPinchDist = dist;
    }
  });

  function releasePointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.45, Math.min(2.4, zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  }, { passive: false });

  // Init
  resizeCanvas();
  syncSliders();
  requestAnimationFrame(render);
})();
