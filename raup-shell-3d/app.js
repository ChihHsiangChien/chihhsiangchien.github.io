(() => {
  'use strict';

  const canvas = document.getElementById('shellCanvas');
  const ctx = canvas.getContext('2d');

  const statusPill = document.getElementById('statusPill');
  const formulaHud = document.getElementById('formulaHud');
  const btnViewSingle = document.getElementById('btnViewSingle');
  const btnViewCube = document.getElementById('btnViewCube');
  const btnViewOccupied = document.getElementById('btnViewOccupied');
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
      W: 1000000,
      D: 0.03,
      T: 0.0,
      turns: 0.42,
      flatness: 0.65,
      hue: 215,
      desc: '驚人的數學統一性！雙殼貝的單片貝殼其實就是「極大擴張率 W = 1,000,000、D = 0.03、只旋轉約 0.42 圈」的對數螺線，殼頂（Umbo）收斂成尖點而無中空孔洞！',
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
  let autoSpin = false;
  let renderMode = 'shaded'; // 'shaded' | 'wireframe'
  let viewMode = 'single'; // 'single' | 'cube' | 'occupied'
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
    valW.textContent =
      paramW >= 1000
        ? Math.round(paramW).toLocaleString('en-US')
        : paramW >= 10
          ? paramW.toFixed(1)
          : paramW.toFixed(2);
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

  const LIGHT_DIR = { x: 0.45, y: -0.65, z: 0.61 };
  const CUBE_HALF = 1.08;
  const CUBE_SPAN = 0.82;

  function normToCubePos(nx, ny, nz) {
    return {
      x: (nx * 2 - 1) * CUBE_SPAN,
      y: (ny * 2 - 1) * CUBE_SPAN,
      z: (nz * 2 - 1) * CUBE_SPAN,
    };
  }

  function paramsToCubePos(w, d, t) {
    const nx = Math.max(0, Math.min(1, (Math.log10(Math.max(1.05, w)) - 0.1) / 2.4));
    const ny = Math.max(0, Math.min(1, (d - 0.02) / 0.76));
    const nz = Math.max(0, Math.min(1, t / 4.0));
    return normToCubePos(nx, ny, nz);
  }

  // Precompute 4x3x4 miniature shells in (W, D, T) morphospace cube
  const CUBE_SHELLS = [];
  for (let ix = 0; ix < 4; ix++) {
    const nx = ix / 3;
    const w = Math.pow(10, 0.1 + nx * 2.4);
    const turns = w > 60 ? 0.48 : w > 12 ? 1.15 : 2.3;
    const flatness = w > 60 ? 0.68 : 1.0;
    for (let iy = 0; iy < 3; iy++) {
      const ny = iy / 2;
      const d = 0.02 + ny * 0.72;
      for (let iz = 0; iz < 4; iz++) {
        const nz = iz / 3;
        const t = nz * 3.8;
        CUBE_SHELLS.push({
          w,
          d,
          t,
          turns,
          flatness,
          offset: normToCubePos(nx, ny, nz),
          hue: 34,
        });
      }
    }
  }

  // Precompute biological occupation points in morphospace (Raup 1966: most of the cube is empty)
  const OCCUPIED_POINTS = [];
  // 1. Planispiral cephalopods & bivalves (T ≈ 0, low-to-moderate D, wide W)
  for (let iw = 0; iw < 6; iw++) {
    for (let id = 0; id < 4; id++) {
      const w = Math.pow(10, 0.2 + (iw / 5) * 2.2);
      const d = 0.03 + (id / 3) * 0.45;
      if (w > 40 && d > 0.25) continue; // Bivalves cluster at low D
      OCCUPIED_POINTS.push(paramsToCubePos(w, d, 0.08));
    }
  }
  // 2. Helical gastropods (T > 0, low D, moderate W)
  for (let it = 1; it <= 7; it++) {
    for (let id = 0; id < 2; id++) {
      const t = (it / 7) * 3.8;
      const d = 0.05 + id * 0.22;
      const w = 1.35 + (1 - it / 8) * 1.1;
      OCCUPIED_POINTS.push(paramsToCubePos(w, d, t));
    }
  }

  function projectPoint(x, y, z, cosY, sinY, cosP, sinP, viewScale) {
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;
    const y2 = y1 * cosP - z * sinP;
    const z2 = y1 * sinP + z * cosP;
    const persp = 3.2 / Math.max(0.6, 3.2 - y2 * 0.7);
    return {
      sx: W * 0.5 + x1 * viewScale * persp,
      sy: H * 0.52 - z2 * viewScale * persp,
      rx: x1,
      ry: y2,
      rz: z2,
    };
  }

  function appendShellFaces(faces, opts, cosY, sinY, cosP, sinP, viewScale) {
    const { w, d, t, turns, flatness, offset, localScale, segTheta, segPhi, hue } = opts;
    const thetaMax = turns * Math.PI * 2;
    const grid = [];
    const maxR = Math.pow(w, turns);
    const normScale = localScale / Math.max(0.35, maxR * (1 + t * 0.25));

    const zMinEst = t * ((1 + d) * 0.5) * normScale;
    const zMaxEst = t * ((1 + d) * 0.5 * maxR) * normScale;
    const zOffset = (zMinEst + zMaxEst) * 0.5;

    for (let i = 0; i <= segTheta; i++) {
      const theta = (i / segTheta) * thetaMax;
      const rOuter = Math.pow(w, theta / (Math.PI * 2));
      const rc = ((1 + d) * 0.5) * rOuter;
      const a = ((1 - d) * 0.5) * rOuter;
      const zc = t * rc;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const ring = [];
      for (let j = 0; j <= segPhi; j++) {
        const phi = (j / segPhi) * Math.PI * 2;
        const rad = rc + a * Math.cos(phi);
        const px = offset.x + rad * cosT * normScale;
        const py = offset.y + rad * sinT * normScale;
        const pz = offset.z + (zc + a * flatness * Math.sin(phi)) * normScale - zOffset;
        const proj = projectPoint(px, py, pz, cosY, sinY, cosP, sinP, viewScale);
        proj.u = i / segTheta;
        ring.push(proj);
      }
      grid.push(ring);
    }

    for (let i = 0; i < segTheta; i++) {
      for (let j = 0; j < segPhi; j++) {
        const p0 = grid[i][j];
        const p1 = grid[i + 1][j];
        const p2 = grid[i + 1][j + 1];
        const p3 = grid[i][j + 1];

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

        const diff = Math.max(0.14, nx * LIGHT_DIR.x + ny * LIGHT_DIR.y + nz * LIGHT_DIR.z);
        const rib = i % 3 === 0 ? 0.92 : 1.0;
        faces.push({
          p0,
          p1,
          p2,
          p3,
          depth: (p0.ry + p1.ry + p2.ry + p3.ry) * 0.25,
          light: diff * rib,
          u: p0.u,
          hue,
        });
      }
    }
  }

  function buildShellFaces(cosY, sinY, cosP, sinP, viewScale) {
    const activeTurns = Math.max(0.08, paramTurns * growthFraction);
    const segTheta = Math.max(36, Math.round(activeTurns * 40));
    const faces = [];
    appendShellFaces(
      faces,
      {
        w: paramW,
        d: paramD,
        t: paramT,
        turns: activeTurns,
        flatness: paramFlatness,
        offset: { x: 0, y: 0, z: 0 },
        localScale: 1.0,
        segTheta,
        segPhi: 20,
        hue: baseHue,
      },
      cosY,
      sinY,
      cosP,
      sinP,
      viewScale
    );
    faces.sort((a, b) => a.depth - b.depth);
    return faces;
  }

  function drawCubeWireframe(cosY, sinY, cosP, sinP, viewScale) {
    const s = CUBE_HALF;
    const corners = [
      [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
      [-s, -s, s],  [s, -s, s],  [s, s, s],  [-s, s, s],
    ].map(([x, y, z]) => projectPoint(x, y, z, cosY, sinY, cosP, sinP, viewScale));

    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 1.25;
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(corners[a].sx, corners[a].sy);
      ctx.lineTo(corners[b].sx, corners[b].sy);
      ctx.stroke();
    }

    // Axis labels from origin corner (-s, -s, -s)
    const labelW = projectPoint(s * 1.12, -s, -s, cosY, sinY, cosP, sinP, viewScale);
    const labelD = projectPoint(-s, s * 1.12, -s, cosY, sinY, cosP, sinP, viewScale);
    const labelT = projectPoint(-s, -s, s * 1.14, cosY, sinY, cosP, sinP, viewScale);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('W 擴張率', labelW.sx, labelW.sy);
    ctx.fillText('D 距軸距', labelD.sx, labelD.sy);
    ctx.fillText('T 平移率', labelT.sx, labelT.sy);
    ctx.restore();
  }

  function drawCurrentMarker(cosY, sinY, cosP, sinP, viewScale) {
    const pos = paramsToCubePos(paramW, paramD, paramT);
    const p = projectPoint(pos.x, pos.y, pos.z, cosY, sinY, cosP, sinP, viewScale);
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('目前參數', p.sx + 9, p.sy + 4);
    ctx.restore();
  }

  function render(ts) {
    requestAnimationFrame(render);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    // Smooth preset transition
    if (targetState) {
      const k = Math.min(1, dt * 7);
      const logW = Math.log10(paramW) + (Math.log10(targetState.W) - Math.log10(paramW)) * k;
      paramW = Math.pow(10, logW);
      paramD += (targetState.D - paramD) * k;
      paramT += (targetState.T - paramT) * k;
      paramTurns += (targetState.turns - paramTurns) * k;
      paramFlatness += (targetState.flatness - paramFlatness) * k;
      baseHue += (targetState.hue - baseHue) * k;
      syncSliders();

      if (
        Math.abs(Math.log10(targetState.W) - Math.log10(paramW)) < 0.002 &&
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

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    if (viewMode === 'single') {
      const viewScale = Math.min(W, H) * 0.34 * zoom;
      const faces = buildShellFaces(cosY, sinY, cosP, sinP, viewScale);
      drawFaces(faces);
    } else if (viewMode === 'cube') {
      const viewScale = Math.min(W, H) * 0.24 * zoom;
      drawCubeWireframe(cosY, sinY, cosP, sinP, viewScale);
      const faces = [];
      for (const s of CUBE_SHELLS) {
        appendShellFaces(
          faces,
          {
            w: s.w,
            d: s.d,
            t: s.t,
            turns: s.turns,
            flatness: s.flatness,
            offset: s.offset,
            localScale: 0.16,
            segTheta: 10,
            segPhi: 7,
            hue: s.hue,
          },
          cosY,
          sinY,
          cosP,
          sinP,
          viewScale
        );
      }
      faces.sort((a, b) => a.depth - b.depth);
      drawFaces(faces);
      drawCurrentMarker(cosY, sinY, cosP, sinP, viewScale);
    } else {
      const viewScale = Math.min(W, H) * 0.24 * zoom;
      drawCubeWireframe(cosY, sinY, cosP, sinP, viewScale);
      const dots = OCCUPIED_POINTS.map((pt) => projectPoint(pt.x, pt.y, pt.z, cosY, sinY, cosP, sinP, viewScale));
      dots.sort((a, b) => a.ry - b.ry);
      for (const d of dots) {
        const r = Math.max(4, 6.2 * zoom);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(d.sx, d.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      drawCurrentMarker(cosY, sinY, cosP, sinP, viewScale);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - 125, 12, 250, 28, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ALMOST ALL EMPTY｜大部分立方體是空的', W * 0.5, 30);
      ctx.restore();
    }
  }

  function drawFaces(faces) {
    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(f.p0.sx, f.p0.sy);
      ctx.lineTo(f.p1.sx, f.p1.sy);
      ctx.lineTo(f.p2.sx, f.p2.sy);
      ctx.lineTo(f.p3.sx, f.p3.sy);
      ctx.closePath();

      if (renderMode === 'wireframe') {
        ctx.strokeStyle = `hsla(${f.hue + f.u * 25}, 85%, 65%, 0.45)`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else {
        const hue = (f.hue + f.u * 18) % 360;
        const lum = Math.round(18 + f.light * 58);
        ctx.fillStyle = `hsl(${hue}, 58%, ${lum}%)`;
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

  function setViewMode(mode) {
    viewMode = mode;
    btnViewSingle.classList.toggle('active', mode === 'single');
    btnViewCube.classList.toggle('active', mode === 'cube');
    btnViewOccupied.classList.toggle('active', mode === 'occupied');
    btnGrow.disabled = mode !== 'single';
    btnGrow.style.opacity = mode === 'single' ? '1' : '0.45';
  }

  btnViewSingle.addEventListener('click', () => setViewMode('single'));
  btnViewCube.addEventListener('click', () => setViewMode('cube'));
  btnViewOccupied.addEventListener('click', () => setViewMode('occupied'));

  btnGrow.addEventListener('click', () => {
    setViewMode('single');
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
