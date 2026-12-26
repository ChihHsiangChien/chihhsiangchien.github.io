(() => {
  const canvas = document.getElementById('illusionCanvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = document.getElementById('canvasWrap');
  const stageTitle = document.getElementById('stageTitle');
  const stageLead = document.getElementById('stageLead');
  const scienceNote = document.getElementById('scienceNote');

  const META = {
    color: {
      title: '顏色錯覺：方塊顏色一樣喔！',
      lead: '左右兩個中央方塊的色相、彩度與明度完全相同，但周圍背景與圓點會讓大腦產生截然不同的色彩感受。',
      note: '科學原理（同時對比與色彩同化）：視覺系統會根據周圍環境自動校準色彩（色彩恆常性）。試著開啟「同色橋接」或關閉背景／圓點，立刻驗證兩側方塊其實完全同色！'
    },
    troxler: {
      title: 'Troxler 錯覺（周邊淡出效應）',
      lead: '請專心盯著中央綠點約 15 秒不要移動視線，周圍的黃色圓點會彷彿逐漸淡出消失。',
      note: '科學原理（視網膜神經適應）：當視線固定時，周邊靜止不變的刺激會使視網膜與視覺皮層的神經元產生適應而減弱反應，大腦便用周圍背景填補空白；只要稍微眨眼或移動視線，圓點就會立刻重新出現。'
    },
    balls: {
      title: '小球圓周錯覺（簡諧運動）',
      lead: '多顆小球看似沿著圓周旋轉，但其實每一顆球都只在「一條直線」上來回振盪！',
      note: '科學原理（運動整合錯覺）：當多組相位差均勻分布的簡諧運動沿不同直徑排列時，大腦傾向將相鄰小球的連動解讀為整體的圓周滾動。點擊「直線軌道：開」即可看穿每顆球的真實軌跡。'
    },
    spiral: {
      title: '旋轉螺旋錯覺（運動後效）',
      lead: '凝視旋轉螺旋的中心約 20 秒，再將視線移向手背或靜止牆面，會看到物體彷彿反向膨脹或收縮。',
      note: '科學原理（運動後效 / 瀑布錯覺）：長時間觀看單一方向的運動會讓負責偵測該方向的神經元疲乏；移開視線後，負責相反方向的神經元訊號相對較強，使靜止畫面產生反向運動的錯覺。'
    },
    geometry: {
      title: '幾何長度與大小錯覺',
      lead: '試著調整下方或右側的目標線／圓，直到你覺得「兩者一樣大」，再開啟輔助對齊查看誤差！',
      note: '科學原理（深度線索與大小恆常性）：箭頭朝向、透視鐵軌或周圍包圍圓的大小，會觸發大腦對「遠近距離」的無意識判斷，進而扭曲實際的長度與尺寸知覺。'
    },
    grid: {
      title: '閃爍網格與赫爾曼網格錯覺',
      lead: '在白色網格交叉點之間移動視線，周邊的交叉點會不斷閃現灰色或黑色的幻影圓點。',
      note: '科學原理（視網膜側抑制 Lateral Inhibition）：視網膜神經節細胞具有「中心興奮、周邊抑制」的感受野；當交叉點四周被較多亮區包圍時，抑制訊號較強，導致大腦在周邊視野感知到暗點。'
    },
    cafewall: {
      title: '咖啡牆錯覺（Café Wall Illusion）',
      lead: '圖中每一條灰色水平線其實都完全筆直且互相平行，但交錯的黑白磚塊會讓它們看起來嚴重傾斜！',
      note: '科學原理（局部明暗對比與邊緣整合）：當磚塊交錯半格且中間夾著適中亮度的灰線時，神經元對明暗交界處的局部方向偵測會產生微小的傾斜偏差，整排累積起來就變成明顯的斜線錯覺。'
    },
    pinwheel: {
      title: '黑白風扇傾斜錯覺（Pinwheel Tilt Illusion）',
      lead: '所有大圓形與小風扇實際上都嚴格對齊於完全水平與垂直的網格線上，但交錯的黑白極性會讓行列看起來呈波浪傾斜狀！',
      note: '科學原理（咖啡牆錯覺與弗雷澤螺旋變體）：當四等分黑白小風扇放置在黑白大圓的交界處時，相鄰扇形的黑白極性與大圓產生局部亮度融合，使視覺皮層的邊緣方向檢測神經元產生偏差，將筆直的行列解讀為波浪或傾斜狀。'
    },
    bulge: {
      title: 'Excel 格線膨脹錯覺（Bulging Checkerboard）',
      lead: '所有儲存格（B2:N14）的邊界都是絕對筆直的水平與垂直線，但角落的反色小方塊讓中央區域彷彿向外凸起！',
      note: '科學原理（格柵膨脹錯覺）：在棋盤格靠近中心軸的角落放置反色小方塊後，大腦處理局部明暗對比時會將「方塊邊緣」誤判為「格子邊界的微小傾斜」，當這些傾斜感朝中心對稱排列時，整個平面便產生強烈的 3D 球面凸起或凹陷感。'
    },
    stepping: {
      title: '步進方塊錯覺（Stepping Feet）',
      lead: '黃色與藍色方塊其實以「完全相同的等速」向右移動，但背景條紋卻讓它們看起來像一停一走！',
      note: '科學原理（亮度對比調制運動速度）：當黃方塊經過白條紋（低對比）或藍方塊經過黑條紋（低對比）時，大腦對物體邊緣移動的訊號變弱，主觀速度就會變慢；關閉條紋背景即可驗證完全等速。'
    },
    blindspot: {
      title: '視覺盲點實驗（Blind Spot）',
      lead: '遮住左眼，用右眼專注盯著左側「＋」字，距離螢幕約 30–40 公分，拖曳滑桿觀察右側圓點何時消失！',
      note: '科學原理（視神經盤無感光細胞）：視網膜上視神經穿出眼球的位置（視神經盤）沒有視桿與視錐細胞。當目標影像落在此處時，大腦會用周圍背景或延伸線條自動「填補」空白。'
    }
  };

  let activeTab = 'color';
  let rafId = null;
  let lastTs = 0;

  const urlParams = new URLSearchParams(window.location.search);
  const VIDEO_MODE = urlParams.get('video') === '1';
  // 影片模式底部字幕安全區（px），刺激不進這區，避免字幕壓圖
  const VIDEO_SAFE_BOTTOM = Math.max(0, Number(urlParams.get('safe') || 0));

  function resizeCanvas() {
    let cssW;
    let cssH;
    if (VIDEO_MODE) {
      // 保持各錯覺原本長寬比，放大到填滿視窗（扣字幕安全區）
      const aspect = activeTab === 'color' ? 0.54 : 0.78;
      const availW = window.innerWidth;
      const availH = Math.max(200, window.innerHeight - VIDEO_SAFE_BOTTOM);
      cssW = Math.min(availW, availH / aspect);
      cssH = cssW * aspect;
      canvasWrap.style.paddingBottom = `${VIDEO_SAFE_BOTTOM}px`;
    } else {
      const wrapW = Math.max(280, canvasWrap.clientWidth - 16);
      cssW = Math.min(wrapW, 760);
      cssH = activeTab === 'color' ? Math.round(cssW * 0.54) : Math.min(540, Math.round(cssW * 0.78));
      if (activeTab === 'color' && wrapW < 520) {
        cssH = Math.round(cssW * 0.56);
      }
    }
    cssW = Math.round(cssW);
    cssH = Math.round(cssH);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas._cssW = cssW;
    canvas._cssH = cssH;
  }

  /* ================= 1. COLOR ILLUSION ================= */
  const COLOR_DEFAULTS = {
    showBg: true,
    showDots: true,
    showSquare: true,
    showBridge: false,
    dotSize: 10,
    g1: { h: 40, s: 96, l: 60 },
    g2: { h: 270, s: 70, l: 25 },
    g3: { h: 180, s: 70, l: 60 }
  };
  const colorState = JSON.parse(JSON.stringify(COLOR_DEFAULTS));

  const COLOR_PRESETS = {
    classic: { g1: { h: 40, s: 96, l: 60 }, g2: { h: 270, s: 70, l: 25 }, g3: { h: 180, s: 70, l: 60 } },
    redgreen: { g1: { h: 10, s: 85, l: 55 }, g2: { h: 145, s: 70, l: 32 }, g3: { h: 52, s: 78, l: 58 } },
    bw: { g1: { h: 0, s: 0, l: 90 }, g2: { h: 0, s: 0, l: 15 }, g3: { h: 0, s: 0, l: 52 } }
  };

  function hsl(g) {
    return `hsl(${g.h}, ${g.s}%, ${g.l}%)`;
  }

  function renderColorIllusion() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const gap = Math.max(12, w * 0.04);
    const panelSize = Math.min(h - 16, (w - gap * 3) / 2);
    const totalW = panelSize * 2 + gap;
    const startX = (w - totalW) / 2;
    const startY = (h - panelSize) / 2;
    const sqSize = panelSize * 0.56;

    const panels = [
      { x: startX, bg: hsl(colorState.g1), dots: hsl(colorState.g2) },
      { x: startX + panelSize + gap, bg: hsl(colorState.g2), dots: hsl(colorState.g1) }
    ];

    const sqColor = hsl(colorState.g3);

    panels.forEach((p) => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(p.x, startY, panelSize, panelSize, 12);
      ctx.clip();

      if (colorState.showBg) {
        ctx.fillStyle = p.bg;
        ctx.fillRect(p.x, startY, panelSize, panelSize);
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(p.x, startY, panelSize, panelSize);
      }

      if (colorState.showSquare) {
        ctx.fillStyle = sqColor;
        const sx = p.x + (panelSize - sqSize) / 2;
        const sy = startY + (panelSize - sqSize) / 2;
        ctx.fillRect(sx, sy, sqSize, sqSize);
      }

      if (colorState.showDots) {
        const dotR = (colorState.dotSize * (panelSize / 350)) / 2;
        const dotGap = Math.max(3, 5 * (panelSize / 350));
        const step = dotR * 2 + dotGap;
        const cols = Math.floor(panelSize / step);
        const rows = Math.floor(panelSize / step);
        const gridW = cols * step - dotGap;
        const gridH = rows * step - dotGap;
        const ox = p.x + (panelSize - gridW) / 2 + dotR;
        const oy = startY + (panelSize - gridH) / 2 + dotR;

        ctx.fillStyle = p.dots;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.beginPath();
            ctx.arc(ox + c * step, oy + r * step, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x, startY, panelSize, panelSize, 12);
      ctx.stroke();
    });

    if (colorState.showBridge && colorState.showSquare) {
      const bridgeY = startY + panelSize / 2 - sqSize * 0.16;
      const bridgeX = startX + panelSize / 2;
      const bridgeW = panelSize + gap;
      ctx.fillStyle = sqColor;
      ctx.fillRect(bridgeX, bridgeY, bridgeW, sqSize * 0.32);
    }
  }

  function syncColorUI() {
    const setToggle = (id, on, label) => {
      const el = document.getElementById(id);
      el.textContent = `${label}：${on ? '開' : '關'}`;
      el.classList.toggle('is-on', on);
    };
    setToggle('cToggleBg', colorState.showBg, '背景');
    setToggle('cToggleDots', colorState.showDots, '圓點');
    setToggle('cToggleSquare', colorState.showSquare, '方塊');
    setToggle('cToggleBridge', colorState.showBridge, '同色橋接');

    document.getElementById('cDotSize').value = colorState.dotSize;
    document.getElementById('cDotSizeVal').textContent = colorState.dotSize;

    [1, 2, 3].forEach((idx) => {
      const g = colorState[`g${idx}`];
      document.getElementById(`c${idx}H`).value = g.h;
      document.getElementById(`c${idx}HVal`).textContent = g.h;
      document.getElementById(`c${idx}S`).value = g.s;
      document.getElementById(`c${idx}SVal`).textContent = g.s;
      document.getElementById(`c${idx}L`).value = g.l;
      document.getElementById(`c${idx}LVal`).textContent = g.l;
    });
  }

  function bindColorControls() {
    document.getElementById('cToggleBg').addEventListener('click', () => {
      colorState.showBg = !colorState.showBg;
      syncColorUI();
      renderColorIllusion();
    });
    document.getElementById('cToggleDots').addEventListener('click', () => {
      colorState.showDots = !colorState.showDots;
      syncColorUI();
      renderColorIllusion();
    });
    document.getElementById('cToggleSquare').addEventListener('click', () => {
      colorState.showSquare = !colorState.showSquare;
      syncColorUI();
      renderColorIllusion();
    });
    document.getElementById('cToggleBridge').addEventListener('click', () => {
      colorState.showBridge = !colorState.showBridge;
      syncColorUI();
      renderColorIllusion();
    });

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = COLOR_PRESETS[btn.dataset.preset];
        if (!p) return;
        colorState.g1 = { ...p.g1 };
        colorState.g2 = { ...p.g2 };
        colorState.g3 = { ...p.g3 };
        syncColorUI();
        renderColorIllusion();
      });
    });

    document.getElementById('cDotSize').addEventListener('input', (e) => {
      colorState.dotSize = parseInt(e.target.value, 10);
      syncColorUI();
      renderColorIllusion();
    });

    [1, 2, 3].forEach((idx) => {
      ['H', 'S', 'L'].forEach((ch) => {
        document.getElementById(`c${idx}${ch}`).addEventListener('input', (e) => {
          colorState[`g${idx}`][ch.toLowerCase()] = parseInt(e.target.value, 10);
          syncColorUI();
          renderColorIllusion();
        });
      });
    });

    document.getElementById('cReset').addEventListener('click', () => {
      Object.assign(colorState, JSON.parse(JSON.stringify(COLOR_DEFAULTS)));
      syncColorUI();
      renderColorIllusion();
    });
  }

  /* ================= 2. TROXLER EFFECT ================= */
  const TROXLER_DEFAULTS = {
    bg: '#050505',
    grid: '#c21807',
    peri: '#ffd93d',
    fix: '#00d27f',
    speed: 12,
    dotScale: 0.5,
    paused: false,
    angle: Math.PI / 10,
    elapsed: 0
  };
  const troxlerState = { ...TROXLER_DEFAULTS };

  function renderTroxler(dt) {
    if (!troxlerState.paused) {
      troxlerState.angle += (troxlerState.speed * Math.PI / 180) * dt;
      troxlerState.elapsed += dt;
      document.getElementById('tTimer').textContent = troxlerState.elapsed.toFixed(1);
    }

    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = troxlerState.bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const size = Math.min(w, h);
    const spacing = size * 0.12;
    const crossSize = spacing * 0.35;
    const lineWidth = Math.max(1.6, spacing * 0.08);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(troxlerState.angle);
    ctx.strokeStyle = troxlerState.grid;
    ctx.lineWidth = lineWidth;

    const reach = spacing * 3.5;
    ctx.beginPath();
    for (let y = -reach; y <= reach; y += spacing) {
      for (let x = -reach; x <= reach; x += spacing) {
        ctx.moveTo(x - crossSize, y);
        ctx.lineTo(x + crossSize, y);
        ctx.moveTo(x, y - crossSize);
        ctx.lineTo(x, y + crossSize);
      }
    }
    ctx.stroke();
    ctx.restore();

    const dotR = size * 0.035 * troxlerState.dotScale;
    const ring = size * 0.27;
    ctx.fillStyle = troxlerState.peri;
    [
      [cx, cy - ring],
      [cx - ring * 0.92, cy + ring * 0.78],
      [cx + ring * 0.92, cy + ring * 0.78]
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = troxlerState.fix;
    ctx.beginPath();
    ctx.arc(cx, cy, dotR * 1.05, 0, Math.PI * 2);
    ctx.fill();
  }

  function syncTroxlerUI() {
    document.getElementById('tBg').value = troxlerState.bg;
    document.getElementById('tGrid').value = troxlerState.grid;
    document.getElementById('tPeri').value = troxlerState.peri;
    document.getElementById('tFix').value = troxlerState.fix;
    document.getElementById('tSpeed').value = troxlerState.speed;
    document.getElementById('tSpeedVal').textContent = troxlerState.speed.toFixed(1);
    document.getElementById('tDotSize').value = troxlerState.dotScale;
    document.getElementById('tDotSizeVal').textContent = troxlerState.dotScale.toFixed(2);
    document.getElementById('tToggle').textContent = troxlerState.paused ? '繼續' : '暫停';
    document.getElementById('tTimer').textContent = troxlerState.elapsed.toFixed(1);
  }

  function bindTroxlerControls() {
    ['Bg', 'Grid', 'Peri', 'Fix'].forEach((k) => {
      document.getElementById(`t${k}`).addEventListener('input', (e) => {
        troxlerState[k.toLowerCase()] = e.target.value;
      });
    });
    document.getElementById('tSpeed').addEventListener('input', (e) => {
      troxlerState.speed = parseFloat(e.target.value);
      syncTroxlerUI();
    });
    document.getElementById('tDotSize').addEventListener('input', (e) => {
      troxlerState.dotScale = parseFloat(e.target.value);
      syncTroxlerUI();
    });
    document.getElementById('tToggle').addEventListener('click', () => {
      troxlerState.paused = !troxlerState.paused;
      syncTroxlerUI();
    });
    document.getElementById('tTimerReset').addEventListener('click', () => {
      troxlerState.elapsed = 0;
      syncTroxlerUI();
    });
    document.getElementById('tReset').addEventListener('click', () => {
      Object.assign(troxlerState, TROXLER_DEFAULTS);
      syncTroxlerUI();
    });
  }

  /* ================= 3. HARMONIC BALLS ================= */
  const BALLS_DEFAULTS = {
    count: 6,
    speed: 1.0,
    showPaths: false,
    showRim: true,
    paused: false,
    phase: 0
  };
  const ballsState = { ...BALLS_DEFAULTS };

  function renderBalls(dt) {
    if (!ballsState.paused) {
      ballsState.phase = (ballsState.phase + dt * 2.4 * ballsState.speed) % (Math.PI * 2);
    }

    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.42;
    const amp = R - 14;
    const ballR = Math.max(7, Math.min(13, R * 0.065));

    if (ballsState.showRim) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const n = ballsState.count;
    for (let i = 0; i < n; i++) {
      const theta = (i * Math.PI) / n;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      if (ballsState.showPaths) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - amp * cosT, cy - amp * sinT);
        ctx.lineTo(cx + amp * cosT, cy + amp * sinT);
        ctx.stroke();
      }

      const pos = Math.cos(ballsState.phase + theta) * amp;
      const bx = cx + pos * cosT;
      const by = cy + pos * sinT;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, ballR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function syncBallsUI() {
    document.getElementById('bCountVal').textContent = ballsState.count;
    document.getElementById('bSpeed').value = ballsState.speed;
    document.getElementById('bSpeedVal').textContent = ballsState.speed.toFixed(1);
    const pBtn = document.getElementById('bShowPaths');
    pBtn.textContent = `直線軌道：${ballsState.showPaths ? '開' : '關'}`;
    pBtn.classList.toggle('is-on', ballsState.showPaths);
    const rBtn = document.getElementById('bShowRim');
    rBtn.textContent = `外框圓：${ballsState.showRim ? '開' : '關'}`;
    rBtn.classList.toggle('is-on', ballsState.showRim);
    document.getElementById('bToggle').textContent = ballsState.paused ? '繼續' : '暫停';
  }

  function bindBallsControls() {
    document.getElementById('bInc').addEventListener('click', () => {
      if (ballsState.count < 24) {
        ballsState.count++;
        syncBallsUI();
      }
    });
    document.getElementById('bDec').addEventListener('click', () => {
      if (ballsState.count > 1) {
        ballsState.count--;
        syncBallsUI();
      }
    });
    document.getElementById('bSpeed').addEventListener('input', (e) => {
      ballsState.speed = parseFloat(e.target.value);
      syncBallsUI();
    });
    document.getElementById('bShowPaths').addEventListener('click', () => {
      ballsState.showPaths = !ballsState.showPaths;
      syncBallsUI();
    });
    document.getElementById('bShowRim').addEventListener('click', () => {
      ballsState.showRim = !ballsState.showRim;
      syncBallsUI();
    });
    document.getElementById('bToggle').addEventListener('click', () => {
      ballsState.paused = !ballsState.paused;
      syncBallsUI();
    });
    document.getElementById('bReset').addEventListener('click', () => {
      Object.assign(ballsState, BALLS_DEFAULTS);
      syncBallsUI();
    });
  }

  /* ================= 4. ROTATING SPIRAL ================= */
  const SPIRAL_DEFAULTS = {
    speed: 180,
    dir: 1,
    density: 6,
    doubleSpiral: false,
    paused: false,
    angle: 0
  };
  const spiralState = { ...SPIRAL_DEFAULTS };

  function renderSpiral(dt) {
    if (!spiralState.paused) {
      spiralState.angle += (spiralState.speed * Math.PI / 180) * spiralState.dir * dt;
    }

    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) * 0.44;
    const turns = spiralState.density;
    const steps = turns * 48;
    const arms = spiralState.doubleSpiral ? 2 : 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spiralState.angle);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(2.2, maxR * 0.018);
    ctx.lineCap = 'round';

    for (let a = 0; a < arms; a++) {
      const armOffset = (a * Math.PI * 2) / arms;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const theta = t * turns * Math.PI * 2 + armOffset;
        const r = t * maxR;
        const x = r * Math.cos(theta);
        const y = r * Math.sin(theta);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function syncSpiralUI() {
    document.getElementById('sSpeed').value = spiralState.speed;
    document.getElementById('sSpeedVal').textContent = spiralState.speed;
    document.getElementById('sDensity').value = spiralState.density;
    document.getElementById('sDensityVal').textContent = spiralState.density;
    document.getElementById('sReverse').textContent = `方向：${spiralState.dir === 1 ? '順時針' : '逆時針'}`;
    const stBtn = document.getElementById('sStyle');
    stBtn.textContent = `雙螺旋：${spiralState.doubleSpiral ? '開' : '關'}`;
    stBtn.classList.toggle('is-on', spiralState.doubleSpiral);
    document.getElementById('sToggle').textContent = spiralState.paused ? '繼續' : '暫停';
  }

  function bindSpiralControls() {
    document.getElementById('sSpeed').addEventListener('input', (e) => {
      spiralState.speed = parseInt(e.target.value, 10);
      syncSpiralUI();
    });
    document.getElementById('sDensity').addEventListener('input', (e) => {
      spiralState.density = parseInt(e.target.value, 10);
      syncSpiralUI();
    });
    document.getElementById('sReverse').addEventListener('click', () => {
      spiralState.dir *= -1;
      syncSpiralUI();
    });
    document.getElementById('sStyle').addEventListener('click', () => {
      spiralState.doubleSpiral = !spiralState.doubleSpiral;
      syncSpiralUI();
    });
    document.getElementById('sToggle').addEventListener('click', () => {
      spiralState.paused = !spiralState.paused;
      syncSpiralUI();
    });
    document.getElementById('sReset').addEventListener('click', () => {
      Object.assign(spiralState, SPIRAL_DEFAULTS);
      syncSpiralUI();
    });
  }

  /* ================= 5. GEOMETRY ILLUSIONS ================= */
  const geoState = { mode: 'muller', adjust: 100, showContext: true, showGuide: false };

  function renderGeometry() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const scale = geoState.adjust / 100;

    if (geoState.mode === 'muller') {
      const baseLen = Math.min(w * 0.44, 280);
      const adjLen = baseLen * scale;
      const y1 = cy - h * 0.18;
      const y2 = cy + h * 0.18;
      const fin = baseLen * 0.16;

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - baseLen / 2, y1);
      ctx.lineTo(cx + baseLen / 2, y1);
      ctx.moveTo(cx - adjLen / 2, y2);
      ctx.lineTo(cx + adjLen / 2, y2);
      ctx.stroke();

      if (geoState.showContext) {
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Outward fins (looks longer)
        ctx.moveTo(cx - baseLen / 2 - fin, y1 - fin); ctx.lineTo(cx - baseLen / 2, y1); ctx.lineTo(cx - baseLen / 2 - fin, y1 + fin);
        ctx.moveTo(cx + baseLen / 2 + fin, y1 - fin); ctx.lineTo(cx + baseLen / 2, y1); ctx.lineTo(cx + baseLen / 2 + fin, y1 + fin);
        // Inward fins (looks shorter)
        ctx.moveTo(cx - adjLen / 2 + fin, y2 - fin); ctx.lineTo(cx - adjLen / 2, y2); ctx.lineTo(cx - adjLen / 2 + fin, y2 + fin);
        ctx.moveTo(cx + adjLen / 2 - fin, y2 - fin); ctx.lineTo(cx + adjLen / 2, y2); ctx.lineTo(cx + adjLen / 2 - fin, y2 + fin);
        ctx.stroke();
      }

      if (geoState.showGuide) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - baseLen / 2, y1 - 30); ctx.lineTo(cx - baseLen / 2, y2 + 30);
        ctx.moveTo(cx + baseLen / 2, y1 - 30); ctx.lineTo(cx + baseLen / 2, y2 + 30);
        ctx.stroke();
        ctx.restore();
      }
    } else if (geoState.mode === 'ponzo') {
      const topY = cy - h * 0.22;
      const botY = cy + h * 0.22;
      const baseLen = Math.min(w * 0.28, 170);
      const adjLen = baseLen * scale;

      if (geoState.showContext) {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.06, h * 0.1); ctx.lineTo(cx - w * 0.38, h * 0.9);
        ctx.moveTo(cx + w * 0.06, h * 0.1); ctx.lineTo(cx + w * 0.38, h * 0.9);
        for (let i = 1; i <= 7; i++) {
          const ry = h * (0.1 + i * 0.1);
          const rw = w * (0.06 + i * 0.042);
          ctx.moveTo(cx - rw, ry);
          ctx.lineTo(cx + rw, ry);
        }
        ctx.stroke();
      }

      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - baseLen / 2, topY); ctx.lineTo(cx + baseLen / 2, topY);
      ctx.moveTo(cx - adjLen / 2, botY); ctx.lineTo(cx + adjLen / 2, botY);
      ctx.stroke();

      if (geoState.showGuide) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - baseLen / 2, topY - 24); ctx.lineTo(cx - baseLen / 2, botY + 24);
        ctx.moveTo(cx + baseLen / 2, topY - 24); ctx.lineTo(cx + baseLen / 2, botY + 24);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const lx = w * 0.28;
      const rx = w * 0.72;
      const baseR = Math.min(w, h) * 0.06;
      const adjR = baseR * scale;

      if (geoState.showContext) {
        ctx.fillStyle = '#475569';
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          ctx.beginPath();
          ctx.arc(lx + Math.cos(a) * baseR * 2.7, cy + Math.sin(a) * baseR * 2.7, baseR * 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          ctx.beginPath();
          ctx.arc(rx + Math.cos(a) * baseR * 1.85, cy + Math.sin(a) * baseR * 1.85, baseR * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(lx, cy, baseR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx, cy, adjR, 0, Math.PI * 2); ctx.fill();

      if (geoState.showGuide) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rx, cy, baseR, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  function syncGeoUI() {
    document.getElementById('gAdjust').value = geoState.adjust;
    document.getElementById('gAdjustVal').textContent = geoState.adjust;
    const err = geoState.adjust - 100;
    document.getElementById('gError').textContent = `${err > 0 ? '+' : ''}${err}%`;
    const cBtn = document.getElementById('gContext');
    cBtn.textContent = `干擾圖形：${geoState.showContext ? '開' : '關'}`;
    cBtn.classList.toggle('is-on', geoState.showContext);
    const gBtn = document.getElementById('gGuide');
    gBtn.textContent = `輔助對齊：${geoState.showGuide ? '開' : '關'}`;
    gBtn.classList.toggle('is-on', geoState.showGuide);
  }

  function bindGeoControls() {
    document.querySelectorAll('.geo-mode-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.geo-mode-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        geoState.mode = b.dataset.mode;
        geoState.adjust = 100;
        syncGeoUI();
        renderGeometry();
      });
    });
    document.getElementById('gAdjust').addEventListener('input', (e) => {
      geoState.adjust = Number(e.target.value);
      syncGeoUI();
      renderGeometry();
    });
    document.getElementById('gContext').addEventListener('click', () => {
      geoState.showContext = !geoState.showContext;
      syncGeoUI();
      renderGeometry();
    });
    document.getElementById('gGuide').addEventListener('click', () => {
      geoState.showGuide = !geoState.showGuide;
      syncGeoUI();
      renderGeometry();
    });
    document.getElementById('gReset').addEventListener('click', () => {
      geoState.adjust = 100;
      syncGeoUI();
      renderGeometry();
    });
  }

  /* ================= 6. HERMANN / SCINTILLATING GRID ================= */
  const gridState = { scintillating: true, invert: false, spacing: 64, lineW: 10 };

  function renderGrid() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    const bg = gridState.invert ? '#f8fafc' : '#09090b';
    const lineCol = gridState.invert ? '#334155' : '#71717a';
    const dotCol = gridState.invert ? '#09090b' : '#ffffff';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const step = gridState.spacing;
    const lw = gridState.lineW;
    ctx.fillStyle = lineCol;
    for (let x = step / 2; x < w; x += step) ctx.fillRect(x - lw / 2, 0, lw, h);
    for (let y = step / 2; y < h; y += step) ctx.fillRect(0, y - lw / 2, w, lw);

    if (gridState.scintillating) {
      ctx.fillStyle = dotCol;
      for (let x = step / 2; x < w; x += step) {
        for (let y = step / 2; y < h; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, lw * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function syncGridUI() {
    const tBtn = document.getElementById('grType');
    tBtn.textContent = `閃爍圓點：${gridState.scintillating ? '開' : '關'}`;
    tBtn.classList.toggle('is-on', gridState.scintillating);
    const iBtn = document.getElementById('grInvert');
    iBtn.textContent = `反相配色：${gridState.invert ? '開' : '關'}`;
    iBtn.classList.toggle('is-on', gridState.invert);
    document.getElementById('grSpacing').value = gridState.spacing;
    document.getElementById('grSpacingVal').textContent = gridState.spacing;
    document.getElementById('grLine').value = gridState.lineW;
    document.getElementById('grLineVal').textContent = gridState.lineW;
  }

  function bindGridControls() {
    document.getElementById('grType').addEventListener('click', () => { gridState.scintillating = !gridState.scintillating; syncGridUI(); renderGrid(); });
    document.getElementById('grInvert').addEventListener('click', () => { gridState.invert = !gridState.invert; syncGridUI(); renderGrid(); });
    document.getElementById('grSpacing').addEventListener('input', (e) => { gridState.spacing = Number(e.target.value); syncGridUI(); renderGrid(); });
    document.getElementById('grLine').addEventListener('input', (e) => { gridState.lineW = Number(e.target.value); syncGridUI(); renderGrid(); });
    document.getElementById('grReset').addEventListener('click', () => {
      Object.assign(gridState, { scintillating: true, invert: false, spacing: 64, lineW: 10 });
      syncGridUI(); renderGrid();
    });
  }

  /* ================= 7. CAFE WALL ================= */
  const cwState = { offset: 0.5, mortar: 50, showBricks: true };

  function renderCafeWall() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    const rows = 9;
    const rowH = h / rows;
    const tileW = Math.max(36, Math.round(w / 11));

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, w, h);

    if (cwState.showBricks) {
      for (let r = 0; r < rows; r++) {
        const shift = (r % 2 === 1 ? cwState.offset : 0) * tileW;
        for (let c = -2; c < w / tileW + 2; c++) {
          ctx.fillStyle = (c % 2 === 0) ? '#09090b' : '#ffffff';
          ctx.fillRect(c * tileW + shift, r * rowH, tileW, rowH);
        }
      }
    }

    ctx.strokeStyle = `hsl(0, 0%, ${cwState.mortar}%)`;
    ctx.lineWidth = 2.5;
    for (let r = 1; r < rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rowH);
      ctx.lineTo(w, r * rowH);
      ctx.stroke();
    }
  }

  function syncCwUI() {
    document.getElementById('cwOffset').value = cwState.offset;
    document.getElementById('cwOffsetVal').textContent = cwState.offset.toFixed(2);
    document.getElementById('cwMortar').value = cwState.mortar;
    document.getElementById('cwMortarVal').textContent = cwState.mortar;
    const bBtn = document.getElementById('cwBricks');
    bBtn.textContent = `黑白磚塊：${cwState.showBricks ? '開' : '關'}`;
    bBtn.classList.toggle('is-on', cwState.showBricks);
  }

  function bindCwControls() {
    document.getElementById('cwOffset').addEventListener('input', (e) => { cwState.offset = Number(e.target.value); syncCwUI(); renderCafeWall(); });
    document.getElementById('cwMortar').addEventListener('input', (e) => { cwState.mortar = Number(e.target.value); syncCwUI(); renderCafeWall(); });
    document.getElementById('cwBricks').addEventListener('click', () => { cwState.showBricks = !cwState.showBricks; syncCwUI(); renderCafeWall(); });
    document.getElementById('cwReset').addEventListener('click', () => {
      Object.assign(cwState, { offset: 0.5, mortar: 50, showBricks: true });
      syncCwUI(); renderCafeWall();
    });
  }

  /* ================= 7.5 PINWHEEL TILT ================= */
  const PW_DEFAULTS = {
    cols: 12,
    circleRadiusRatio: 0.82,
    pinwheelSizeRatio: 0.26,
    angleOffset: 0,
    bgGray: 128,
    showGrid: false,
    showPinwheels: true,
    showMainCircles: true
  };
  const pwState = { ...PW_DEFAULTS };

  function drawPinwheel(cx, cy, r, invert, extraAngleRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(extraAngleRad + (invert ? Math.PI / 2 : 0));

    for (let i = 0; i < 4; i++) {
      const startAngle = (i * Math.PI) / 2 - Math.PI / 4;
      const endAngle = startAngle + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 1 ? '#000000' : '#ffffff';
      ctx.fill();
    }

    ctx.restore();
  }

  function renderPinwheel() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    const grayColor = `rgb(${pwState.bgGray}, ${pwState.bgGray}, ${pwState.bgGray})`;
    ctx.fillStyle = grayColor;
    ctx.fillRect(0, 0, w, h);

    const padding = 16;
    const availW = w - padding * 2;
    const availH = h - padding * 2;
    const cols = pwState.cols;
    const rawRows = Math.max(4, Math.round(cols * (availH / availW)));
    const evenRows = rawRows % 2 === 0 ? rawRows : rawRows + 1;

    const cellSize = Math.min(availW / cols, availH / evenRows);
    const gridW = cellSize * cols;
    const gridH = cellSize * evenRows;
    const startX = (w - gridW) / 2;
    const startY = (h - gridH) / 2;

    const halfCols = cols / 2;
    const halfRows = evenRows / 2;
    const mainRadius = (cellSize / 2) * pwState.circleRadiusRatio;

    if (pwState.showMainCircles) {
      for (let r = 0; r < evenRows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = startX + (c + 0.5) * cellSize;
          const cy = startY + (r + 0.5) * cellSize;
          const blockX = Math.floor(c / halfCols);
          const blockY = Math.floor(r / halfRows);
          const localC = c % halfCols;
          const localR = r % halfRows;
          const isWhite = (localC + localR + blockX + blockY) % 2 === 1;

          ctx.beginPath();
          ctx.arc(cx, cy, mainRadius, 0, Math.PI * 2);
          ctx.fillStyle = isWhite ? '#ffffff' : '#000000';
          ctx.fill();
        }
      }
    }

    if (pwState.showPinwheels) {
      const pinwheelRadius = (cellSize / 2) * pwState.pinwheelSizeRatio;
      const extraAngleRad = (pwState.angleOffset * Math.PI) / 180;

      for (let r = 0; r < evenRows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const px = startX + (c + 1) * cellSize;
          const py = startY + (r + 1) * cellSize;
          const blockX = Math.floor((c + 0.5) / halfCols);
          const blockY = Math.floor((r + 0.5) / halfRows);
          const invert = (c + r + blockX + blockY) % 2 === 1;

          drawPinwheel(px, py, pinwheelRadius, invert, extraAngleRad);
        }
      }
    }

    if (pwState.showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 1.5;

      for (let r = 0; r < evenRows - 1; r++) {
        const py = startY + (r + 1) * cellSize;
        ctx.beginPath();
        ctx.moveTo(startX, py);
        ctx.lineTo(startX + gridW, py);
        ctx.stroke();
      }

      for (let c = 0; c < cols - 1; c++) {
        const px = startX + (c + 1) * cellSize;
        ctx.beginPath();
        ctx.moveTo(px, startY);
        ctx.lineTo(px, startY + gridH);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function syncPwUI() {
    const gridBtn = document.getElementById('pwGrid');
    gridBtn.textContent = `對齊輔助線：${pwState.showGrid ? '開' : '關'}`;
    gridBtn.classList.toggle('is-on', pwState.showGrid);

    const pwBtn = document.getElementById('pwPinwheels');
    pwBtn.textContent = `風扇小圓：${pwState.showPinwheels ? '開' : '關'}`;
    pwBtn.classList.toggle('is-on', pwState.showPinwheels);

    const cBtn = document.getElementById('pwCircles');
    cBtn.textContent = `背景大圓：${pwState.showMainCircles ? '開' : '關'}`;
    cBtn.classList.toggle('is-on', pwState.showMainCircles);

    document.getElementById('pwAngle').value = pwState.angleOffset;
    document.getElementById('pwAngleVal').textContent = `${pwState.angleOffset}°${pwState.angleOffset === 0 ? ' (標準)' : ''}`;

    const pwPct = Math.round(pwState.pinwheelSizeRatio * 100);
    document.getElementById('pwPinwheelSize').value = pwPct;
    document.getElementById('pwPinwheelSizeVal').textContent = pwPct;

    const cPct = Math.round(pwState.circleRadiusRatio * 100);
    document.getElementById('pwCircleRadius').value = cPct;
    document.getElementById('pwCircleRadiusVal').textContent = cPct;

    document.getElementById('pwCols').value = pwState.cols;
    document.getElementById('pwColsVal').textContent = pwState.cols;

    const grayPct = Math.round((pwState.bgGray / 255) * 100);
    document.getElementById('pwBgGray').value = pwState.bgGray;
    document.getElementById('pwBgGrayVal').textContent = `${pwState.bgGray} (${grayPct}%)`;

    const statusEl = document.getElementById('pwStatus');
    if (pwState.showGrid) {
      statusEl.textContent = '驗證模式：紅線顯示行列完全筆直';
    } else if (!pwState.showPinwheels || !pwState.showMainCircles) {
      statusEl.textContent = '錯覺消失：缺少互動元素';
    } else {
      statusEl.textContent = '錯覺啟動中：行列呈波浪傾斜狀';
    }
  }

  function bindPwControls() {
    document.getElementById('pwGrid').addEventListener('click', () => { pwState.showGrid = !pwState.showGrid; syncPwUI(); renderPinwheel(); });
    document.getElementById('pwPinwheels').addEventListener('click', () => { pwState.showPinwheels = !pwState.showPinwheels; syncPwUI(); renderPinwheel(); });
    document.getElementById('pwCircles').addEventListener('click', () => { pwState.showMainCircles = !pwState.showMainCircles; syncPwUI(); renderPinwheel(); });
    document.getElementById('pwAngle').addEventListener('input', (e) => { pwState.angleOffset = Number(e.target.value); syncPwUI(); renderPinwheel(); });
    document.getElementById('pwPinwheelSize').addEventListener('input', (e) => { pwState.pinwheelSizeRatio = Number(e.target.value) / 100; syncPwUI(); renderPinwheel(); });
    document.getElementById('pwCircleRadius').addEventListener('input', (e) => { pwState.circleRadiusRatio = Number(e.target.value) / 100; syncPwUI(); renderPinwheel(); });
    document.getElementById('pwCols').addEventListener('input', (e) => { pwState.cols = Number(e.target.value); syncPwUI(); renderPinwheel(); });
    document.getElementById('pwBgGray').addEventListener('input', (e) => { pwState.bgGray = Number(e.target.value); syncPwUI(); renderPinwheel(); });
    document.getElementById('pwReset').addEventListener('click', () => {
      Object.assign(pwState, PW_DEFAULTS);
      syncPwUI();
      renderPinwheel();
    });
  }

  /* ================= 7.6 BULGING CHECKERBOARD ================= */
  const BG_DEFAULTS = {
    cols: 13,
    rows: 13,
    bulgeRadius: 5.6,
    dotSizeRatio: 0.24,
    dotMarginRatio: 0.08,
    darkShade: 102,
    invertBulge: false,
    showRuler: false,
    showDots: true,
    showExcelUI: true
  };
  const bgState = { ...BG_DEFAULTS };

  function renderBulge() {
    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const totalCols = bgState.showExcelUI ? bgState.cols + 2 : bgState.cols;
    const totalRows = bgState.showExcelUI ? bgState.rows + 2 : bgState.rows;
    const headerW = bgState.showExcelUI ? 30 : 0;
    const headerH = bgState.showExcelUI ? 22 : 0;

    const padding = 10;
    const availW = w - headerW - padding * 2;
    const availH = h - headerH - padding * 2;

    const cellSize = Math.floor(Math.min(availW / totalCols, availH / totalRows));
    const gridTotalW = cellSize * totalCols;
    const gridTotalH = cellSize * totalRows;

    const originX = Math.floor((w - (gridTotalW + headerW)) / 2);
    const originY = Math.floor((h - (gridTotalH + headerH)) / 2);
    const sheetStartX = originX + headerW;
    const sheetStartY = originY + headerH;

    if (bgState.showExcelUI) {
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(originX, originY, headerW + gridTotalW, headerH);
      ctx.fillRect(originX, originY, headerW, headerH + gridTotalH);

      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(originX + headerW - 5, originY + headerH - 5);
      ctx.lineTo(originX + headerW - 13, originY + headerH - 5);
      ctx.lineTo(originX + headerW - 5, originY + headerH - 13);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#4b5563';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < totalCols; c++) {
        ctx.fillText(String.fromCharCode(65 + c), sheetStartX + (c + 0.5) * cellSize, originY + headerH / 2);
      }
      for (let r = 0; r < totalRows; r++) {
        ctx.fillText(String(r + 1), originX + headerW / 2, sheetStartY + (r + 0.5) * cellSize);
      }
    }

    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= totalCols; c++) {
      const x = sheetStartX + c * cellSize + 0.5;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, sheetStartY + gridTotalH);
    }
    for (let r = 0; r <= totalRows; r++) {
      const y = sheetStartY + r * cellSize + 0.5;
      ctx.moveTo(originX, y);
      ctx.lineTo(sheetStartX + gridTotalW, y);
    }
    ctx.stroke();

    const offset = bgState.showExcelUI ? 1 : 0;
    const darkColor = `rgb(${bgState.darkShade}, ${bgState.darkShade}, ${bgState.darkShade})`;
    const lightColor = '#ffffff';
    const centerIdx = (bgState.cols - 1) / 2;
    const dotSize = cellSize * bgState.dotSizeRatio;
    const dotMargin = cellSize * bgState.dotMarginRatio;

    for (let r = 0; r < bgState.rows; r++) {
      for (let c = 0; c < bgState.cols; c++) {
        const cellX = sheetStartX + (c + offset) * cellSize;
        const cellY = sheetStartY + (r + offset) * cellSize;
        const isDark = (r + c) % 2 === 0;

        ctx.fillStyle = isDark ? darkColor : lightColor;
        ctx.fillRect(cellX + 0.5, cellY + 0.5, cellSize - 1, cellSize - 1);

        const dx = c - centerIdx;
        const dy = r - centerIdx;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (bgState.showDots && dist > 0.1 && dist <= bgState.bulgeRadius) {
          ctx.fillStyle = isDark ? lightColor : darkColor;
          const sign = bgState.invertBulge ? -1 : 1;
          const putLeft = dx * sign < 0 || dx === 0;
          const putRight = dx * sign > 0 || dx === 0;
          const putTop = dy * sign < 0 || dy === 0;
          const putBottom = dy * sign > 0 || dy === 0;

          if (putTop && putLeft) ctx.fillRect(cellX + dotMargin, cellY + dotMargin, dotSize, dotSize);
          if (putTop && putRight) ctx.fillRect(cellX + cellSize - dotMargin - dotSize, cellY + dotMargin, dotSize, dotSize);
          if (putBottom && putLeft) ctx.fillRect(cellX + dotMargin, cellY + cellSize - dotMargin - dotSize, dotSize, dotSize);
          if (putBottom && putRight) ctx.fillRect(cellX + cellSize - dotMargin - dotSize, cellY + cellSize - dotMargin - dotSize, dotSize, dotSize);
        }
      }
    }

    if (bgState.showRuler) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i <= bgState.cols; i++) {
        const posX = sheetStartX + (i + offset) * cellSize;
        ctx.beginPath();
        ctx.moveTo(posX, sheetStartY);
        ctx.lineTo(posX, sheetStartY + gridTotalH);
        ctx.stroke();
      }
      for (let j = 0; j <= bgState.rows; j++) {
        const posY = sheetStartY + (j + offset) * cellSize;
        ctx.beginPath();
        ctx.moveTo(sheetStartX, posY);
        ctx.lineTo(sheetStartX + gridTotalW, posY);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function syncBgUI() {
    const rulerBtn = document.getElementById('bgRuler');
    rulerBtn.textContent = `紅色驗證尺：${bgState.showRuler ? '開' : '關'}`;
    rulerBtn.classList.toggle('is-on', bgState.showRuler);

    const dotsBtn = document.getElementById('bgDots');
    dotsBtn.textContent = `角落小方塊：${bgState.showDots ? '開' : '關'}`;
    dotsBtn.classList.toggle('is-on', bgState.showDots);

    const uiBtn = document.getElementById('bgExcelUI');
    uiBtn.textContent = `Excel 標題格線：${bgState.showExcelUI ? '開' : '關'}`;
    uiBtn.classList.toggle('is-on', bgState.showExcelUI);

    document.getElementById('bgModeOut').classList.toggle('active', !bgState.invertBulge);
    document.getElementById('bgModeIn').classList.toggle('active', bgState.invertBulge);

    document.getElementById('bgRadius').value = bgState.bulgeRadius;
    document.getElementById('bgRadiusVal').textContent = bgState.bulgeRadius.toFixed(1);

    const dotPct = Math.round(bgState.dotSizeRatio * 100);
    document.getElementById('bgDotSize').value = dotPct;
    document.getElementById('bgDotSizeVal').textContent = dotPct;

    const hex = bgState.darkShade.toString(16).padStart(2, '0').repeat(3);
    document.getElementById('bgDarkShade').value = bgState.darkShade;
    document.getElementById('bgDarkShadeVal').textContent = `${bgState.darkShade} (#${hex})`;

    const statusEl = document.getElementById('bgStatus');
    if (bgState.showRuler) {
      statusEl.textContent = '驗證模式：紅線顯示格線筆直無彎曲';
    } else if (!bgState.showDots) {
      statusEl.textContent = '錯覺消失：恢復普通平面棋盤';
    } else if (bgState.invertBulge) {
      statusEl.textContent = '錯覺反轉中：中央格線向內凹陷';
    } else {
      statusEl.textContent = '錯覺啟動中：中央格線向外鼓起';
    }
  }

  function bindBgControls() {
    document.getElementById('bgRuler').addEventListener('click', () => { bgState.showRuler = !bgState.showRuler; syncBgUI(); renderBulge(); });
    document.getElementById('bgDots').addEventListener('click', () => { bgState.showDots = !bgState.showDots; syncBgUI(); renderBulge(); });
    document.getElementById('bgExcelUI').addEventListener('click', () => { bgState.showExcelUI = !bgState.showExcelUI; syncBgUI(); renderBulge(); });
    document.getElementById('bgModeOut').addEventListener('click', () => { bgState.invertBulge = false; syncBgUI(); renderBulge(); });
    document.getElementById('bgModeIn').addEventListener('click', () => { bgState.invertBulge = true; syncBgUI(); renderBulge(); });
    document.getElementById('bgRadius').addEventListener('input', (e) => { bgState.bulgeRadius = Number(e.target.value); syncBgUI(); renderBulge(); });
    document.getElementById('bgDotSize').addEventListener('input', (e) => { bgState.dotSizeRatio = Number(e.target.value) / 100; syncBgUI(); renderBulge(); });
    document.getElementById('bgDarkShade').addEventListener('input', (e) => { bgState.darkShade = Number(e.target.value); syncBgUI(); renderBulge(); });
    document.getElementById('bgReset').addEventListener('click', () => {
      Object.assign(bgState, BG_DEFAULTS);
      syncBgUI();
      renderBulge();
    });
  }

  /* ================= 8. STEPPING FEET ================= */
  const sfState = { speed: 1.0, stripeW: 18, showBg: true, paused: false, x: 40, dir: 1 };

  function renderStepping(dt) {
    const w = canvas._cssW;
    const h = canvas._cssH;
    const boxW = Math.max(46, w * 0.08);
    const boxH = Math.max(24, h * 0.08);

    if (!sfState.paused) {
      sfState.x += sfState.dir * dt * 110 * sfState.speed;
      if (sfState.x + boxW >= w - 16) { sfState.x = w - 16 - boxW; sfState.dir = -1; }
      if (sfState.x <= 16) { sfState.x = 16; sfState.dir = 1; }
    }

    if (sfState.showBg) {
      for (let sx = 0, i = 0; sx < w; sx += sfState.stripeW, i++) {
        ctx.fillStyle = i % 2 === 0 ? '#09090b' : '#ffffff';
        ctx.fillRect(sx, 0, sfState.stripeW, h);
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 0, w, h);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(sfState.x, h * 0.34 - boxH / 2, boxW, boxH);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(sfState.x, h * 0.66 - boxH / 2, boxW, boxH);
  }

  function syncSfUI() {
    document.getElementById('sfSpeed').value = sfState.speed;
    document.getElementById('sfSpeedVal').textContent = sfState.speed.toFixed(1);
    document.getElementById('sfStripe').value = sfState.stripeW;
    document.getElementById('sfStripeVal').textContent = sfState.stripeW;
    const bgBtn = document.getElementById('sfBg');
    bgBtn.textContent = `條紋背景：${sfState.showBg ? '開' : '關'}`;
    bgBtn.classList.toggle('is-on', sfState.showBg);
    document.getElementById('sfToggle').textContent = sfState.paused ? '繼續' : '暫停';
  }

  function bindSfControls() {
    document.getElementById('sfSpeed').addEventListener('input', (e) => { sfState.speed = Number(e.target.value); syncSfUI(); });
    document.getElementById('sfStripe').addEventListener('input', (e) => { sfState.stripeW = Number(e.target.value); syncSfUI(); });
    document.getElementById('sfBg').addEventListener('click', () => { sfState.showBg = !sfState.showBg; syncSfUI(); });
    document.getElementById('sfToggle').addEventListener('click', () => { sfState.paused = !sfState.paused; syncSfUI(); });
  }

  /* ================= 9. BLIND SPOT ================= */
  const bsState = { pos: 68, showLine: false, auto: false, dir: 1 };

  function renderBlindSpot(dt = 0) {
    if (bsState.auto) {
      bsState.pos += bsState.dir * dt * 16;
      if (bsState.pos >= 92) { bsState.pos = 92; bsState.dir = -1; }
      if (bsState.pos <= 22) { bsState.pos = 22; bsState.dir = 1; }
      document.getElementById('bsPos').value = Math.round(bsState.pos);
      document.getElementById('bsPosVal').textContent = Math.round(bsState.pos);
    }

    const w = canvas._cssW;
    const h = canvas._cssH;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    const cy = h / 2;
    const fixX = w * 0.14;
    const dotX = w * (bsState.pos / 100);

    if (bsState.showLine) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.25, cy);
      ctx.lineTo(w * 0.96, cy);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(dotX, cy, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(dotX, cy, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fixation cross
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fixX - 12, cy); ctx.lineTo(fixX + 12, cy);
    ctx.moveTo(fixX, cy - 12); ctx.lineTo(fixX, cy + 12);
    ctx.stroke();
  }

  function bindBsControls() {
    document.getElementById('bsPos').addEventListener('input', (e) => {
      bsState.auto = false;
      document.getElementById('bsAuto').textContent = '自動掃描';
      bsState.pos = Number(e.target.value);
      document.getElementById('bsPosVal').textContent = bsState.pos;
      renderBlindSpot(0);
    });
    document.getElementById('bsLine').addEventListener('click', (e) => {
      bsState.showLine = !bsState.showLine;
      e.currentTarget.textContent = `橫跨線條：${bsState.showLine ? '開' : '關'}`;
      e.currentTarget.classList.toggle('is-on', bsState.showLine);
      if (!bsState.auto) renderBlindSpot(0);
    });
    document.getElementById('bsAuto').addEventListener('click', (e) => {
      bsState.auto = !bsState.auto;
      e.currentTarget.textContent = bsState.auto ? '停止掃描' : '自動掃描';
    });
  }

  /* ================= TAB & LOOP ================= */
  const STATIC_RENDERERS = {
    color: renderColorIllusion,
    geometry: renderGeometry,
    grid: renderGrid,
    cafewall: renderCafeWall,
    pinwheel: renderPinwheel,
    bulge: renderBulge
  };

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (activeTab === 'troxler') {
      renderTroxler(dt);
      rafId = requestAnimationFrame(frame);
    } else if (activeTab === 'balls') {
      renderBalls(dt);
      rafId = requestAnimationFrame(frame);
    } else if (activeTab === 'spiral') {
      renderSpiral(dt);
      rafId = requestAnimationFrame(frame);
    } else if (activeTab === 'stepping') {
      renderStepping(dt);
      rafId = requestAnimationFrame(frame);
    } else if (activeTab === 'blindspot') {
      renderBlindSpot(dt);
      rafId = requestAnimationFrame(frame);
    }
  }

  function switchTab(tab) {
    if (!META[tab]) tab = 'color';
    activeTab = tab;

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;

    document.querySelectorAll('.tab-btn').forEach((b) => {
      const isActive = b.dataset.tab === tab;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.control-group').forEach((g) => {
      g.classList.toggle('active', g.dataset.panel === tab);
    });

    stageTitle.textContent = META[tab].title;
    stageLead.textContent = META[tab].lead;
    scienceNote.textContent = META[tab].note;

    const url = new URL(window.location);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);

    resizeCanvas();
    if (STATIC_RENDERERS[tab]) {
      STATIC_RENDERERS[tab]();
    } else {
      rafId = requestAnimationFrame(frame);
    }
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  window.addEventListener('resize', () => {
    resizeCanvas();
    if (STATIC_RENDERERS[activeTab]) STATIC_RENDERERS[activeTab]();
  });

  bindColorControls();
  bindTroxlerControls();
  bindBallsControls();
  bindSpiralControls();
  bindGeoControls();
  bindGridControls();
  bindCwControls();
  bindPwControls();
  bindBgControls();
  bindSfControls();
  bindBsControls();

  syncColorUI();
  syncTroxlerUI();
  syncBallsUI();
  syncSpiralUI();
  syncGeoUI();
  syncGridUI();
  syncCwUI();
  syncPwUI();
  syncBgUI();
  syncSfUI();

  const initialTab = urlParams.get('tab') || 'color';
  switchTab(initialTab);

  // 影片錄製控制 API：逐格錄製時由外部腳本切換錯覺、預設與開關
  window.__illusionLab = {
    setTab: switchTab,
    tab: () => activeTab,
    click: (id) => { const el = document.getElementById(id); if (el) el.click(); },
    preset: (name) => { const el = document.querySelector(`[data-preset="${name}"]`); if (el) el.click(); },
    mode: (name) => { const el = document.querySelector(`[data-mode="${name}"]`); if (el) el.click(); },
    slider: (id, value) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  // 網址參數預設狀態：?video=1&tab=color&preset=redgreen&click=cToggleBridge
  const presetParam = urlParams.get('preset');
  if (presetParam) window.__illusionLab.preset(presetParam);
  const clickParam = urlParams.get('click');
  if (clickParam) clickParam.split(',').forEach((id) => window.__illusionLab.click(id.trim()));
})();
