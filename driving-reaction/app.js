(() => {
  const G = 9.8;
  const STATS_KEY = 'drivingReactionCompareV1';

  const cockpitCanvas = document.getElementById('cockpitCanvas');
  const cockpitCtx = cockpitCanvas.getContext('2d');
  const cockpitWrap = document.getElementById('cockpitWrap');

  const topdownCanvas = document.getElementById('topdownCanvas');
  const topdownCtx = topdownCanvas.getContext('2d');
  const topdownWrap = document.getElementById('topdownWrap');

  const curveCanvas = document.getElementById('curveCanvas');
  const curveCtx = curveCanvas.getContext('2d');

  const dualTaskBox = document.getElementById('dualTaskBox');
  const dtPrompt = document.getElementById('dtPrompt');
  const dtOptions = document.getElementById('dtOptions');

  const startBtn = document.getElementById('startBtn');
  const brakeBtn = document.getElementById('brakeBtn');
  const statusBanner = document.getElementById('statusBanner');
  const resultCard = document.getElementById('resultCard');

  const speedSlider = document.getElementById('speedSlider');
  const speedVal = document.getElementById('speedVal');
  const speedMsVal = document.getElementById('speedMsVal');
  const gapSlider = document.getElementById('gapSlider');
  const gapVal = document.getElementById('gapVal');
  const ruleHint = document.getElementById('ruleHint');

  const lastRtEl = document.getElementById('lastRt');
  const avgRtEl = document.getElementById('avgRt');
  const fxToggleBtn = document.getElementById('fxToggleBtn');
  const chartSubLabel = document.getElementById('chartSubLabel');

  const VEHICLE_CFG = {
    car: { brakeLagMs: 0, muFactor: 1.0, lenM: 4.8 },
    truck: { brakeLagMs: 350, muFactor: 0.72, lenM: 8.5 }
  };

  const DRIVER_CFG = {
    alert: { delayMs: 0, label: '清醒' },
    fatigue: { delayMs: 220, label: '疲勞' },
    drunk: { delayMs: 380, label: '酒駕' }
  };

  const state = {
    speedKmh: 80,
    mu: 0.75,
    roadType: 'dry',
    vehicleType: 'car',
    driverState: 'alert',
    leadMode: 'sudden', // 'sudden' | 'stopped'
    distractMode: 'off', // 'off' | 'ambient' | 'dualtask'
    gapMeters: 45,
    fxEnabled: true,
    phase: 'idle', // 'idle' | 'cruising' | 'signal' | 'braking' | 'done'
    signalTime: 0,
    rawReactionMs: 0,
    reactionMs: 0,
    rtHistory: [],
    compareStats: loadStats(),
    waitTimer: null,
    distractTimer: null,
    rafId: null,
    lastTs: 0,
    roadScroll: 0,
    topScroll: 0,
    swayClock: 0,
    brakeAnimProgress: 0,
    reactDist: 0,
    brakeDist: 0,
    totalDist: 0,
    crashed: false,
    noBrakeCrash: false,
    unbrakedDist: 0,
    impactSpeedKmh: 0,
    shakeTime: 0,
    flashAlpha: 0,
    shockRadius: 0,
    fxParticles: [],
    activeDistraction: null,
    particles: Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 14
    }))
  };

  // --- Audio Unlock (iPad / iOS Safari compliance) ---
  let audioCtx = null;
  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
  }
  document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  document.addEventListener('keydown', unlockAudio, { once: true, passive: true });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  function beep(freq, dur = 0.12, type = 'sine', vol = 0.14) {
    try {
      unlockAudio();
      if (!audioCtx || audioCtx.state !== 'running') return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (_) {}
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      focus: { n: 0, sumRt: 0, crashes: 0 },
      dist: { n: 0, sumRt: 0, crashes: 0 }
    };
  }

  function saveStats() {
    localStorage.setItem(STATS_KEY, JSON.stringify(state.compareStats));
  }

  function resizeOne(canvas, wrap, heightPx) {
    const w = Math.max(240, wrap.clientWidth);
    const h = heightPx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas._w = w;
    canvas._h = h;
  }

  function resizeCanvases() {
    const h = window.innerWidth < 640 ? 280 : 360;
    resizeOne(cockpitCanvas, cockpitWrap, h);
    resizeOne(topdownCanvas, topdownWrap, h);
    resizeOne(curveCanvas, curveCanvas.parentElement, 190);
  }

  function speedMs() {
    return state.speedKmh / 3.6;
  }

  function getEffectiveMu() {
    return state.mu * VEHICLE_CFG[state.vehicleType].muFactor;
  }

  function getAddedDelayMs() {
    return DRIVER_CFG[state.driverState].delayMs + VEHICLE_CFG[state.vehicleType].brakeLagMs;
  }

  function computePhysics(totalRtSec, speedKmh = state.speedKmh) {
    const v = speedKmh / 3.6;
    const muEff = getEffectiveMu();
    const reactDist = v * totalRtSec;
    const brakeDist = (v * v) / (2 * muEff * G);
    const totalDist = reactDist + brakeDist;
    const crashed = totalDist > state.gapMeters;
    let impactSpeedKmh = 0;

    if (crashed) {
      if (reactDist >= state.gapMeters) {
        impactSpeedKmh = speedKmh;
      } else {
        const remDist = state.gapMeters - reactDist;
        const vImpact = Math.sqrt(Math.max(0, v * v - 2 * muEff * G * remDist));
        impactSpeedKmh = vImpact * 3.6;
      }
    }

    return { reactDist, brakeDist, totalDist, crashed, impactSpeedKmh };
  }

  function getCurrentTraveled() {
    if (state.phase === 'signal') {
      return Math.min(state.unbrakedDist, state.gapMeters);
    }
    if (state.phase === 'braking' || state.phase === 'done') {
      const targetTraveled = Math.min(state.totalDist, state.gapMeters);
      const startTraveled = Math.min(state.reactDist, targetTraveled);
      return startTraveled + (targetTraveled - startTraveled) * state.brakeAnimProgress;
    }
    return 0;
  }

  function getCurrentSpeedKmh() {
    if (state.phase === 'idle' || state.phase === 'cruising' || state.phase === 'signal') return state.speedKmh;
    if (state.phase === 'braking') {
      const traveled = getCurrentTraveled();
      if (traveled <= state.reactDist) return state.speedKmh;
      const frac = Math.min(1, (traveled - state.reactDist) / Math.max(0.1, state.brakeDist));
      return Math.max(0, state.speedKmh * Math.sqrt(Math.max(0, 1 - frac)));
    }
    return state.crashed ? state.impactSpeedKmh : 0;
  }

  function updateControlsUI() {
    const v = speedMs();
    speedVal.textContent = state.speedKmh;
    speedMsVal.textContent = v.toFixed(1);
    gapVal.textContent = state.gapMeters;

    const vehFactor = state.vehicleType === 'truck' ? 1.35 : 1.0;
    const roadFactor = state.roadType === 'dry' ? 1 : state.roadType === 'wet' ? 1.5 : 2.5;
    const twoSec = v * 2 * roadFactor * vehFactor;
    ruleHint.innerHTML = `建議安全距離（含車種／路面）：約 <strong>${twoSec.toFixed(1)} m</strong>`;

    drawCurveChart();
    if (state.phase === 'done' && state.reactionMs > 0) {
      renderResults();
    }
  }

  function updateCompareUI() {
    const f = state.compareStats.focus;
    const d = state.compareStats.dist;
    document.getElementById('cmpFocusN').textContent = f.n;
    document.getElementById('cmpFocusRt').textContent = f.n ? `${Math.round(f.sumRt / f.n)} ms` : '—';
    document.getElementById('cmpFocusCrash').textContent = f.n ? `${Math.round((f.crashes / f.n) * 100)}%` : '—';

    document.getElementById('cmpDistN').textContent = d.n;
    document.getElementById('cmpDistRt').textContent = d.n ? `${Math.round(d.sumRt / d.n)} ms` : '—';
    document.getElementById('cmpDistCrash').textContent = d.n ? `${Math.round((d.crashes / d.n) * 100)}%` : '—';
  }

  function drawCurveChart() {
    const ctx = curveCtx;
    const w = curveCanvas._w;
    const h = curveCanvas._h;
    if (!w || !h) return;

    chartSubLabel.textContent = `安全線：${state.gapMeters} m`;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    const pad = { l: 16, r: 16, t: 34, b: 28 };
    const pw = w - pad.l - pad.r;

    const traveled = getCurrentTraveled();
    let reactM = 0;
    let brakeM = 0;
    let totalM = 0;

    if (state.phase === 'idle' || state.phase === 'cruising') {
      reactM = 0;
      brakeM = 0;
      totalM = 0;
    } else if (state.phase === 'signal') {
      reactM = traveled;
      brakeM = 0;
      totalM = traveled;
    } else {
      reactM = Math.min(state.reactDist, traveled);
      brakeM = Math.max(0, traveled - state.reactDist);
      totalM = state.totalDist;
    }

    const maxDist = Math.max(state.gapMeters, totalM, traveled, 40) * 1.15;
    const toX = (m) => pad.l + Math.min(1, Math.max(0, m / maxDist)) * pw;

    // Top Legend
    ctx.font = 'bold 10.5px system-ui';
    ctx.textAlign = 'left';
    const legItems = [
      { color: '#f59e0b', text: '未煞車前進 (反應距離)' },
      { color: '#ef4444', text: '煞車距離' },
      { color: '#38bdf8', text: `安全線 (${state.gapMeters}m)` }
    ];
    let lx = pad.l;
    legItems.forEach((item) => {
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, 11, 10, 5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(item.text, lx + 14, 17);
      lx += ctx.measureText(item.text).width + 24;
    });

    // Horizontal Ruler Ticks
    const axisY = h - pad.b;
    const stepM = maxDist > 100 ? 30 : maxDist > 60 ? 20 : 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px system-ui';
    ctx.textAlign = 'center';
    for (let m = 0; m <= maxDist; m += stepM) {
      const tx = toX(m);
      ctx.beginPath();
      ctx.moveTo(tx, pad.t);
      ctx.lineTo(tx, axisY);
      ctx.stroke();
      ctx.fillText(`${m}m`, tx, h - 10);
    }

    // Track Background
    const barY = pad.t + 26;
    const barH = 34;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(pad.l, barY, pw, barH, 6);
    ctx.fill();

    // Ghost full braking distance when braking/done and exceeding gap
    if ((state.phase === 'braking' || state.phase === 'done') && state.totalDist > traveled) {
      const fullReactX = toX(state.reactDist);
      const fullTotalX = toX(state.totalDist);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(fullReactX, barY, Math.max(0, fullTotalX - fullReactX), barH);
    }

    // Orange Bar: Reaction Distance (traveled without braking)
    const reactW = Math.max(0, toX(reactM) - pad.l);
    if (reactW > 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(pad.l, barY, reactW, barH, brakeM > 0 ? [6, 0, 0, 6] : 6);
      ctx.fill();
    }

    // Red Bar: Braking Distance
    const brakeW = Math.max(0, toX(reactM + brakeM) - toX(reactM));
    if (brakeW > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(pad.l + reactW, barY, brakeW, barH, reactW > 0 ? [0, 6, 6, 0] : 6);
      ctx.fill();
    }

    // Safety Line (Blue Dashed Vertical Line)
    const safeX = toX(state.gapMeters);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(safeX, pad.t + 8);
    ctx.lineTo(safeX, axisY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10.5px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(`安全線 ${state.gapMeters}m`, Math.min(w - 36, Math.max(pad.l + 32, safeX)), pad.t + 6);

    // Live Car Position Pointer
    const carPosX = toX(traveled);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(carPosX, barY - 2);
    ctx.lineTo(carPosX - 5, barY - 9);
    ctx.lineTo(carPosX + 5, barY - 9);
    ctx.closePath();
    ctx.fill();

    // Live Numeric Summary Below Bar
    const infoY = barY + barH + 22;
    ctx.font = 'bold 11.5px system-ui';
    ctx.textAlign = 'left';

    if (state.phase === 'idle' || state.phase === 'cruising') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        state.phase === 'cruising' ? '巡航中，等待前車訊號… 目前未開始累積煞停距離' : '按下「開始上路測試」後，將即時顯示反應與煞車距離',
        pad.l,
        infoY
      );
    } else if (state.phase === 'signal') {
      const over = traveled >= state.gapMeters;
      ctx.fillStyle = over ? '#ef4444' : '#f59e0b';
      ctx.fillText(
        `尚未踩煞車！已前進 ${traveled.toFixed(1)} m / 安全線 ${state.gapMeters} m`,
        pad.l,
        infoY
      );
    } else {
      const crossed = state.totalDist > state.gapMeters;
      ctx.fillStyle = crossed ? '#ef4444' : '#22c55e';
      const statusText = crossed
        ? `已過安全線 (+${(state.totalDist - state.gapMeters).toFixed(1)}m 追撞)`
        : `未過安全線 (安全餘裕 ${(state.gapMeters - state.totalDist).toFixed(1)}m)`;
      ctx.fillText(
        `反應 ${state.reactDist.toFixed(1)}m + 煞車 ${state.brakeDist.toFixed(1)}m = ${state.totalDist.toFixed(1)}m ｜ ${statusText}`,
        pad.l,
        infoY
      );
    }
  }

  function spawnFxParticles(x, y, kind, count) {
    if (!state.fxEnabled) return;
    for (let i = 0; i < count; i++) {
      const angle = kind === 'crash' ? Math.random() * Math.PI * 2 : Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
      const spd = kind === 'crash' ? 60 + Math.random() * 150 : 30 + Math.random() * 55;
      state.fxParticles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (kind === 'smoke' ? 35 : 0),
        life: 1,
        decay: kind === 'smoke' ? 0.65 : 1.4,
        size: kind === 'smoke' ? 5 + Math.random() * 6 : 2 + Math.random() * 3,
        color: kind === 'crash'
          ? (Math.random() < 0.5 ? '#f97316' : '#facc15')
          : kind === 'smoke' ? 'rgba(100,116,139,0.75)' : 'rgba(226,232,240,0.65)'
      });
    }
  }

  function drawGlow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ================= VIEW 1: 1ST-PERSON WINDSHIELD ================= */
  function drawLeadCarRear(ctx, cx, bottomY, carW, brakeOn, wetReflection) {
    const carH = carW * 0.56;
    const x = cx - carW / 2;
    const y = bottomY - carH;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, bottomY, carW * 0.54, carH * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (wetReflection && brakeOn) {
      const reflGrad = ctx.createLinearGradient(0, bottomY, 0, bottomY + carH * 0.75);
      reflGrad.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
      reflGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = reflGrad;
      ctx.fillRect(x + carW * 0.06, bottomY, carW * 0.22, carH * 0.75);
      ctx.fillRect(x + carW * 0.72, bottomY, carW * 0.22, carH * 0.75);
    }

    ctx.fillStyle = '#09090b';
    const tireW = carW * 0.17;
    const tireH = carH * 0.24;
    ctx.beginPath();
    ctx.roundRect(x + carW * 0.06, bottomY - tireH, tireW, tireH, 3);
    ctx.roundRect(x + carW * 0.77, bottomY - tireH, tireW, tireH, 3);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(x - carW * 0.04, y + carH * 0.28, carW * 0.09, carH * 0.11, 2);
    ctx.roundRect(x + carW * 0.95, y + carH * 0.28, carW * 0.09, carH * 0.11, 2);
    ctx.fill();

    const cabinGrad = ctx.createLinearGradient(0, y, 0, y + carH * 0.45);
    cabinGrad.addColorStop(0, '#f1f5f9');
    cabinGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = cabinGrad;
    ctx.beginPath();
    ctx.moveTo(x + carW * 0.17, y + carH * 0.02);
    ctx.lineTo(x + carW * 0.83, y + carH * 0.02);
    ctx.lineTo(x + carW * 0.96, y + carH * 0.44);
    ctx.lineTo(x + carW * 0.04, y + carH * 0.44);
    ctx.closePath();
    ctx.fill();

    const winGrad = ctx.createLinearGradient(x, y + carH * 0.06, x + carW, y + carH * 0.42);
    winGrad.addColorStop(0, '#0f172a');
    winGrad.addColorStop(0.5, '#1e293b');
    winGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.moveTo(x + carW * 0.21, y + carH * 0.08);
    ctx.lineTo(x + carW * 0.79, y + carH * 0.08);
    ctx.lineTo(x + carW * 0.88, y + carH * 0.4);
    ctx.lineTo(x + carW * 0.12, y + carH * 0.4);
    ctx.closePath();
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(0, y + carH * 0.4, 0, bottomY - carH * 0.12);
    bodyGrad.addColorStop(0, '#e2e8f0');
    bodyGrad.addColorStop(0.55, '#94a3b8');
    bodyGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(x, y + carH * 0.4, carW, carH * 0.48, 6);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(x + carW * 0.02, y + carH * 0.74, carW * 0.96, carH * 0.16, 4);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - carW * 0.12, y + carH * 0.56, carW * 0.24, carH * 0.14);

    const tlW = carW * 0.21;
    const tlH = carH * 0.13;
    const tlY = y + carH * 0.48;
    if (brakeOn) {
      drawGlow(ctx, x + carW * 0.14, tlY + tlH / 2, carW * 0.26, 'rgba(239, 68, 68, 0.75)');
      drawGlow(ctx, x + carW * 0.86, tlY + tlH / 2, carW * 0.26, 'rgba(239, 68, 68, 0.75)');
      drawGlow(ctx, cx, y + carH * 0.12, carW * 0.16, 'rgba(239, 68, 68, 0.65)');
    }
    ctx.fillStyle = brakeOn ? '#ff2a2a' : '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(x + carW * 0.04, tlY, tlW, tlH, 3);
    ctx.roundRect(x + carW * 0.75, tlY, tlW, tlH, 3);
    ctx.fill();

    if (brakeOn) {
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(x + carW * 0.07, tlY + tlH * 0.3, tlW * 0.7, tlH * 0.4);
      ctx.fillRect(x + carW * 0.78, tlY + tlH * 0.3, tlW * 0.7, tlH * 0.4);
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(cx - carW * 0.11, y + carH * 0.1, carW * 0.22, Math.max(2, carH * 0.04));
    }
  }

  function drawCockpit(dt) {
    const ctx = cockpitCtx;
    const w = cockpitCanvas._w;
    const h = cockpitCanvas._h;
    const horizonY = h * 0.34;
    const vx = w * 0.5;
    const curKmh = getCurrentSpeedKmh();
    const isMoving = state.phase === 'cruising' || state.phase === 'signal' || state.phase === 'braking';

    ctx.save();
    if (state.fxEnabled && state.shakeTime > 0) {
      const mag = state.shakeTime * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Drunk swaying camera
    if (state.driverState === 'drunk' && isMoving) {
      state.swayClock += dt * 2.2;
      ctx.translate(Math.sin(state.swayClock) * 6, Math.cos(state.swayClock * 0.7) * 3);
    }

    // Sky & Mountains
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (state.roadType === 'dry') {
      skyGrad.addColorStop(0, '#09152b');
      skyGrad.addColorStop(0.65, '#1d406b');
      skyGrad.addColorStop(1, '#f59e0b55');
    } else if (state.roadType === 'wet') {
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(0.7, '#1e293b');
      skyGrad.addColorStop(1, '#475569');
    } else {
      skyGrad.addColorStop(0, '#1e293b');
      skyGrad.addColorStop(0.65, '#475569');
      skyGrad.addColorStop(1, '#cbd5e1');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    ctx.fillStyle = state.roadType === 'ice' ? '#334155' : state.roadType === 'wet' ? '#111827' : '#0f223d';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w * 0.12, horizonY - 22);
    ctx.lineTo(w * 0.28, horizonY - 8);
    ctx.lineTo(w * 0.44, horizonY - 26);
    ctx.lineTo(w * 0.62, horizonY - 12);
    ctx.lineTo(w * 0.78, horizonY - 28);
    ctx.lineTo(w * 0.92, horizonY - 14);
    ctx.lineTo(w, horizonY - 20);
    ctx.lineTo(w, horizonY + 2);
    ctx.closePath();
    ctx.fill();

    // Ground
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    if (state.roadType === 'ice') {
      groundGrad.addColorStop(0, '#64748b');
      groundGrad.addColorStop(1, '#94a3b8');
    } else if (state.roadType === 'wet') {
      groundGrad.addColorStop(0, '#0f172a');
      groundGrad.addColorStop(1, '#090d16');
    } else {
      groundGrad.addColorStop(0, '#132a1e');
      groundGrad.addColorStop(1, '#0b1812');
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Perspective Road
    const roadTopW = w * 0.08;
    const roadBotW = w * 1.1;
    const roadGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    if (state.roadType === 'ice') {
      roadGrad.addColorStop(0, '#475569');
      roadGrad.addColorStop(1, '#334155');
    } else if (state.roadType === 'wet') {
      roadGrad.addColorStop(0, '#1e293b');
      roadGrad.addColorStop(1, '#0f172a');
    } else {
      roadGrad.addColorStop(0, '#333338');
      roadGrad.addColorStop(1, '#18181b');
    }
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(vx - roadTopW / 2, horizonY);
    ctx.lineTo(vx + roadTopW / 2, horizonY);
    ctx.lineTo(vx + roadBotW / 2, h);
    ctx.lineTo(vx - roadBotW / 2, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vx - roadTopW * 0.46, horizonY);
    ctx.lineTo(vx - roadBotW * 0.46, h);
    ctx.moveTo(vx + roadTopW * 0.46, horizonY);
    ctx.lineTo(vx + roadBotW * 0.46, h);
    ctx.stroke();

    if (isMoving) {
      state.roadScroll = (state.roadScroll + (curKmh / 3.6) * dt) % 10;
    }
    if (state.phase === 'cruising') {
      state.topScroll = (state.topScroll + (curKmh / 3.6) * dt) % 10;
    }

    const zNear = 2.0;
    const projectY = (z) => horizonY + (zNear / z) * (h - horizonY);

    for (let z = 10 - state.roadScroll; z <= 130; z += 10) {
      if (z < zNear) continue;
      const depth = zNear / z;
      const py = projectY(z);
      const halfW = (roadTopW + (roadBotW - roadTopW) * depth) * 0.54;
      const postH = 5 + depth * 36;
      const postW = 1.5 + depth * 3.5;

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(vx - halfW - postW, py - postH, postW, postH);
      ctx.fillRect(vx + halfW, py - postH, postW, postH);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(vx - halfW - postW, py - postH * 0.78, postW, Math.max(1.5, postH * 0.14));
      ctx.fillRect(vx + halfW, py - postH * 0.78, postW, Math.max(1.5, postH * 0.14));
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let zStart = -10 - state.roadScroll; zStart < 140; zStart += 10) {
      const z1 = Math.max(zNear, zStart);
      const z2 = Math.min(140, zStart + 4);
      if (z2 <= z1) continue;
      const d1 = zNear / z1;
      const d2 = zNear / z2;
      const y1 = projectY(z1);
      const y2 = projectY(z2);
      const w1 = 1.5 + d1 * 6.5;
      const w2 = 1.5 + d2 * 6.5;
      ctx.beginPath();
      ctx.moveTo(vx - w1 / 2, y1);
      ctx.lineTo(vx + w1 / 2, y1);
      ctx.lineTo(vx + w2 / 2, y2);
      ctx.lineTo(vx - w2 / 2, y2);
      ctx.closePath();
      ctx.fill();
    }

    // Lead Car Visibility (in 'stopped' mode, hidden around curve during cruising)
    const showLead = state.leadMode === 'sudden' || state.phase !== 'cruising';
    const traveled = getCurrentTraveled();
    const remGap = Math.max(0.4, state.gapMeters - traveled);
    const zLead = remGap + zNear;
    const leadDepth = Math.max(0.05, Math.min(1, zNear / zLead));
    const carBottomY = projectY(zLead);
    const carW = Math.max(24, leadDepth * (w * 0.52));

    const leadBrake = state.phase === 'signal' || state.phase === 'braking' || state.phase === 'done';
    const crashedDone = state.phase === 'done' && state.crashed && state.brakeAnimProgress >= 1;

    if (showLead) {
      if (state.driverState === 'drunk') {
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawLeadCarRear(ctx, vx - 7, carBottomY, carW, leadBrake, false);
        drawLeadCarRear(ctx, vx + 7, carBottomY, carW, leadBrake, false);
        ctx.restore();
      }
      drawLeadCarRear(ctx, vx, carBottomY, carW, leadBrake, state.roadType === 'wet');
    }

    // Weather particles
    if (state.roadType !== 'dry') {
      ctx.strokeStyle = state.roadType === 'wet' ? 'rgba(186, 230, 253, 0.32)' : 'rgba(241, 245, 249, 0.55)';
      ctx.lineWidth = state.roadType === 'wet' ? 1.2 : 2;
      state.particles.forEach((p) => {
        if (isMoving) {
          p.y += dt * (state.roadType === 'wet' ? 1.15 : 0.65);
          p.x += (p.x - 0.5) * dt * 0.55;
          if (p.y > 1 || p.x < 0 || p.x > 1) { p.y = 0; p.x = Math.random(); }
        }
        const px = p.x * w;
        const py = p.y * h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (p.x - 0.5) * 12, py + p.len);
        ctx.stroke();
      });
    }

    // Fatigue eyelid dim pulse
    if (state.driverState === 'fatigue' && isMoving) {
      const droop = (Math.sin(performance.now() * 0.004) * 0.5 + 0.5) * 0.28;
      ctx.fillStyle = `rgba(2, 6, 23, ${droop})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Cracked windshield
    if (crashedDone && state.fxEnabled) {
      const cx = w * 0.52;
      const cy = h * 0.48;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 11; i++) {
        const a = (i * Math.PI * 2) / 11 + 0.15;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * w * 0.42, cy + Math.sin(a) * h * 0.42);
      }
      ctx.stroke();
    }

    // Cockpit Frame
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w * 0.08, 0); ctx.lineTo(w * 0.02, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.92, 0); ctx.lineTo(w * 0.98, h); ctx.lineTo(w, h); ctx.closePath();
    ctx.fill();

    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(vx - 3, 6, 6, 12);
    ctx.beginPath();
    ctx.roundRect(vx - 36, 15, 72, 18, 5);
    ctx.fill();

    const dashH = h * 0.18;
    const dashGrad = ctx.createLinearGradient(0, h - dashH * 1.2, 0, h);
    dashGrad.addColorStop(0, '#1e293b');
    dashGrad.addColorStop(0.25, '#0f172a');
    dashGrad.addColorStop(1, '#020617');
    ctx.fillStyle = dashGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - dashH * 0.72);
    ctx.quadraticCurveTo(vx, h - dashH * 1.22, w, h - dashH * 0.72);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Steering Wheel (bigger flat wheel if truck)
    const swX = w * 0.28;
    const swY = h + 16;
    const swR = state.vehicleType === 'truck' ? 62 : 52;
    ctx.save();
    ctx.translate(swX, swY);
    if (crashedDone && state.fxEnabled) ctx.rotate(-0.25);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = state.vehicleType === 'truck' ? 12 : 10;
    ctx.beginPath();
    ctx.arc(0, 0, swR, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();

    // HUD
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(vx - 72, h - 38, 144, 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    const gapText = showLead ? `${Math.max(0, state.gapMeters - traveled).toFixed(0)}m` : '盲區';
    ctx.fillText(`${Math.round(curKmh)} km/h  |  ${gapText}`, vx, h - 18);

    // Ambient Distractions
    if (state.activeDistraction && state.phase !== 'done') {
      const d = state.activeDistraction;
      if (d.type === 'glare') {
        drawGlow(ctx, w * 0.14, horizonY + 18, 56, 'rgba(254, 249, 195, 0.75)');
      } else if (d.type === 'sign') {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.roundRect(w * 0.78, horizonY - 22, 46, 28, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px system-ui';
        ctx.fillText('特賣', w * 0.78 + 23, horizonY - 4);
      } else if (d.type === 'bird') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(d.x - 10, d.y + 4);
        ctx.quadraticCurveTo(d.x - 4, d.y - 6, d.x, d.y);
        ctx.quadraticCurveTo(d.x + 4, d.y - 6, d.x + 10, d.y + 4);
        ctx.stroke();
      }
    }

    if (state.fxEnabled && state.flashAlpha > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${state.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }

    if (state.phase === 'signal') {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
      ctx.beginPath();
      ctx.roundRect(vx - 108, 42, 216, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText(state.leadMode === 'stopped' ? '前方靜止車陣！快煞車！' : '前車急煞！快踩煞車！', vx, 62);
    }

    ctx.restore();
  }

  /* ================= VIEW 2: VERTICAL TOP-DOWN ================= */
  function getTopDownMetrics(w, h) {
    const maxScaleM = Math.max(state.gapMeters, state.totalDist, 45) * 1.15 + 14;
    const pxPerM = (h - 28) / maxScaleM;
    const leadCarH = Math.max(14, 4.8 * pxPerM);
    const playerCarH = Math.max(14, VEHICLE_CFG[state.vehicleType].lenM * pxPerM);
    const carW = Math.max(9, leadCarH * 0.52);
    const playerW = state.vehicleType === 'truck' ? Math.max(11, carW * 1.2) : carW;
    const roadW = Math.max(48, Math.min(w * 0.72, 11.0 * pxPerM));
    const roadLeft = (w - roadW) / 2;
    const myFrontY = h - 14 - playerCarH;
    return { maxScaleM, pxPerM, leadCarH, playerCarH, carW, playerW, roadW, roadLeft, myFrontY };
  }

  function drawTopDownCar(ctx, x, y, w, h, bodyTop, bodyBot, brakeOn, headlightsOn, damageType = null) {
    ctx.save();
    if (damageType && state.fxEnabled) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(damageType === 'front' ? -0.1 : 0.06);
      ctx.translate(-cx, -cy);
    }

    if (headlightsOn) {
      const beamGrad = ctx.createLinearGradient(0, y, 0, y - 50);
      beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.3)');
      beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x - 8, y - 50);
      ctx.lineTo(x + w + 8, y - 50);
      ctx.lineTo(x + w - 2, y);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w, h, 5);
    ctx.fill();

    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, bodyBot);
    g.addColorStop(0.5, bodyTop);
    g.addColorStop(1, bodyBot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + h * 0.18, w - 4, h * 0.22, 3);
    ctx.fill();

    if (damageType && state.fxEnabled) {
      ctx.fillStyle = '#1e293b';
      if (damageType === 'front') ctx.fillRect(x + 1, y - 1, w - 2, 6);
      else ctx.fillRect(x + 1, y + h - 5, w - 2, 6);
    }

    if (brakeOn) {
      drawGlow(ctx, x + 3, y + h, 10, 'rgba(239, 68, 68, 0.8)');
      drawGlow(ctx, x + w - 3, y + h, 10, 'rgba(239, 68, 68, 0.8)');
    }
    ctx.fillStyle = brakeOn ? '#ff2a2a' : '#7f1d1d';
    ctx.fillRect(x + 2, y + h - 3, Math.max(3, w * 0.25), 3);
    ctx.fillRect(x + w - Math.max(5, w * 0.25) - 2, y + h - 3, Math.max(3, w * 0.25), 3);

    ctx.restore();
  }

  function drawTopDown(dt) {
    const ctx = topdownCtx;
    const w = topdownCanvas._w;
    const h = topdownCanvas._h;
    const { maxScaleM, pxPerM, leadCarH, playerCarH, carW, playerW, roadW, roadLeft, myFrontY } = getTopDownMetrics(w, h);

    ctx.save();
    if (state.fxEnabled && state.shakeTime > 0) {
      const mag = state.shakeTime * 11;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.fillStyle = state.roadType === 'ice' ? '#334155' : state.roadType === 'wet' ? '#0b1322' : '#0f2219';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = state.roadType === 'ice' ? '#475569' : state.roadType === 'wet' ? '#1e293b' : '#27272a';
    ctx.fillRect(roadLeft, 0, roadW, h);

    ctx.fillStyle = '#eab308';
    ctx.fillRect(roadLeft, 0, 3, h);
    ctx.fillRect(roadLeft + roadW - 3, 0, 3, h);

    const leadY = myFrontY - leadCarH - state.gapMeters * pxPerM;

    const periodPx = 10 * pxPerM;
    const dashPx = 4 * pxPerM;
    const scrollPx = state.topScroll * pxPerM;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    for (let y = myFrontY + scrollPx + periodPx * 3; y > -periodPx; y -= periodPx) {
      ctx.fillRect(w / 2 - 1.5, y - dashPx, 3, dashPx);
    }

    ctx.font = '10px system-ui';
    ctx.textAlign = 'right';
    const stepM = maxScaleM > 80 ? 20 : 10;
    for (let m = 0; m <= maxScaleM; m += stepM) {
      const ty = myFrontY - m * pxPerM;
      if (ty > 14 && ty < h - 10) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(roadLeft + 3, ty, roadW - 6, 1);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(roadLeft - 5, ty, 5, 1.5);
        ctx.fillText(`${m}m`, roadLeft - 8, ty + 3);
      }
    }

    const traveled = getCurrentTraveled();
    const myY = myFrontY - traveled * pxPerM;
    const pX = w / 2 - playerW / 2;
    const lX = w / 2 - carW / 2;

    if (state.phase === 'signal' || state.phase === 'braking' || state.phase === 'done') {
      const reactM = state.phase === 'signal' ? traveled : Math.min(state.reactDist, traveled);
      const reactPx = reactM * pxPerM;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.fillRect(pX - 9, myFrontY - reactPx, 5, reactPx);

      const brakeM = state.phase === 'signal' ? 0 : Math.max(0, traveled - state.reactDist);
      const brakePx = brakeM * pxPerM;
      if (brakePx > 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
        ctx.fillRect(pX - 9, myFrontY - reactPx - brakePx, 5, brakePx);

        if (state.fxEnabled) {
          ctx.fillStyle = state.roadType === 'dry' ? 'rgba(9, 9, 11, 0.72)' : 'rgba(15, 23, 42, 0.45)';
          ctx.fillRect(pX + 2, myFrontY - reactPx - brakePx, 3, brakePx);
          ctx.fillRect(pX + playerW - 5, myFrontY - reactPx - brakePx, 3, brakePx);
          if (state.phase === 'braking' && Math.random() < 0.45) {
            spawnFxParticles(w / 2, myY + playerCarH - 4, 'tire', 1);
          }
        }
      }
    }

    const showLead = state.leadMode === 'sudden' || state.phase !== 'cruising';
    const crashedDone = state.phase === 'done' && state.crashed && state.brakeAnimProgress >= 1;
    const leadBrake = state.phase === 'signal' || state.phase === 'braking' || state.phase === 'done';
    const playerBrake = state.phase === 'braking' || state.phase === 'done';

    if (showLead) {
      drawTopDownCar(ctx, lX, leadY, carW, leadCarH, '#e2e8f0', '#94a3b8', leadBrake, false, crashedDone ? 'rear' : null);
    }
    const pColTop = state.vehicleType === 'truck' ? '#fb923c' : '#38bdf8';
    const pColBot = state.vehicleType === 'truck' ? '#c2410c' : '#0284c7';
    drawTopDownCar(ctx, pX, myY, playerW, playerCarH, pColTop, pColBot, playerBrake, true, crashedDone ? 'front' : null);

    if (crashedDone && state.fxEnabled && Math.random() < 0.25) {
      spawnFxParticles(w / 2, myY + 4, 'smoke', 1);
    }

    if (state.fxEnabled) {
      if (state.shockRadius > 0 && state.shockRadius < 70) {
        ctx.strokeStyle = `rgba(249, 115, 22, ${1 - state.shockRadius / 70})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w / 2, leadY + leadCarH, state.shockRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      state.fxParticles = state.fxParticles.filter((p) => p.life > 0);
      state.fxParticles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= p.decay * dt;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawAll(dt) {
    drawCockpit(dt);
    drawTopDown(dt);
    drawCurveChart();
  }

  function triggerCrashFx() {
    beep(130, 0.35, 'sawtooth', 0.22);
    if (state.fxEnabled) {
      state.shakeTime = 0.55;
      state.flashAlpha = 0.35;
      state.shockRadius = 4;
      const w = topdownCanvas._w;
      const h = topdownCanvas._h;
      const { pxPerM, myFrontY } = getTopDownMetrics(w, h);
      const leadBottomY = myFrontY - state.gapMeters * pxPerM;
      spawnFxParticles(w / 2, leadBottomY, 'crash', 26);
    }
  }

  function loop(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt * 1.8);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
    if (state.shockRadius > 0 && state.shockRadius < 75) state.shockRadius += dt * 180;

    if (state.activeDistraction) {
      state.activeDistraction.timer -= dt;
      if (state.activeDistraction.type === 'bird') {
        state.activeDistraction.x += state.activeDistraction.vx * dt;
        state.activeDistraction.y += state.activeDistraction.vy * dt;
      }
      if (state.activeDistraction.timer <= 0) state.activeDistraction = null;
    }

    if (state.phase === 'signal') {
      state.unbrakedDist = speedMs() * ((performance.now() - state.signalTime) / 1000);
      if (state.unbrakedDist >= state.gapMeters) {
        state.rawReactionMs = Math.round(performance.now() - state.signalTime);
        state.reactionMs = state.rawReactionMs;
        state.noBrakeCrash = true;
        state.phase = 'done';
        state.brakeAnimProgress = 1;
        hideDualTask();
        brakeBtn.disabled = true;
        startBtn.disabled = false;
        startBtn.textContent = '再測一次';
        renderResults(true);
        triggerCrashFx();
      }
    } else if (state.phase === 'braking') {
      state.brakeAnimProgress = Math.min(1, state.brakeAnimProgress + dt * 1.15);
      if (state.brakeAnimProgress >= 1) {
        state.phase = 'done';
        startBtn.disabled = false;
        startBtn.textContent = '再測一次';
        if (state.crashed) triggerCrashFx();
        else beep(660, 0.16, 'triangle', 0.16);
      }
    }

    drawAll(dt);
    const keepAnimating =
      state.phase === 'cruising' ||
      state.phase === 'signal' ||
      state.phase === 'braking' ||
      (state.phase === 'done' && state.fxEnabled && (state.crashed || state.fxParticles.length > 0 || state.shakeTime > 0));
    if (keepAnimating) {
      state.rafId = requestAnimationFrame(loop);
    }
  }

  /* ================= DISTRACTIONS & DUAL-TASK ================= */
  function hideDualTask() {
    dualTaskBox.classList.add('hidden');
    dtOptions.innerHTML = '';
  }

  function showDualTask() {
    if (state.phase !== 'cruising') return;
    const a = 3 + Math.floor(Math.random() * 8);
    const b = 2 + Math.floor(Math.random() * 8);
    const ans = a + b;
    const choices = [ans, ans + 1, ans - 1].sort(() => Math.random() - 0.5);

    dtPrompt.textContent = `${a} + ${b} = ?`;
    dtOptions.innerHTML = '';
    choices.forEach((val) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dt-opt-btn';
      btn.textContent = String(val);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        beep(val === ans ? 720 : 220, 0.08, 'sine', 0.12);
        hideDualTask();
      });
      dtOptions.appendChild(btn);
    });

    beep(988, 0.08, 'sine', 0.14);
    setTimeout(() => beep(1318, 0.12, 'sine', 0.14), 85);
    dualTaskBox.classList.remove('hidden');
  }

  function triggerDistraction() {
    if (state.phase !== 'cruising') return;
    if (state.distractMode === 'dualtask') {
      showDualTask();
      return;
    }
    if (state.distractMode !== 'ambient') return;

    const kinds = ['horn', 'glare', 'sign', 'bird'];
    const pick = kinds[Math.floor(Math.random() * kinds.length)];
    const w = cockpitCanvas._w;
    const h = cockpitCanvas._h;

    if (pick === 'horn') {
      beep(370, 0.28, 'sawtooth', 0.09);
      beep(466, 0.28, 'sawtooth', 0.09);
    } else if (pick === 'glare') {
      state.activeDistraction = { type: 'glare', timer: 1.2 };
    } else if (pick === 'sign') {
      state.activeDistraction = { type: 'sign', timer: 1.4 };
    } else if (pick === 'bird') {
      state.activeDistraction = { type: 'bird', x: 0, y: h * 0.28, vx: w * 0.7, vy: h * 0.06, timer: 1.5 };
    }
  }

  function startTest() {
    clearTimeout(state.waitTimer);
    clearTimeout(state.distractTimer);
    cancelAnimationFrame(state.rafId);

    state.phase = 'cruising';
    state.brakeAnimProgress = 0;
    state.unbrakedDist = 0;
    state.noBrakeCrash = false;
    state.lastTs = 0;
    state.shakeTime = 0;
    state.flashAlpha = 0;
    state.shockRadius = 0;
    state.fxParticles = [];
    state.activeDistraction = null;
    hideDualTask();
    resultCard.classList.add('hidden');
    startBtn.disabled = true;
    brakeBtn.disabled = false;
    statusBanner.className = 'status-banner';
    statusBanner.textContent = state.leadMode === 'stopped'
      ? '行駛中… 注意前方彎道！出現靜止車陣時立刻緊急煞車！'
      : '行駛中… 請專注盯著前車尾燈，亮起紅燈時立刻按下煞車！';

    const delayMs = 2100 + Math.random() * 3200;
    if (state.distractMode !== 'off') {
      const distDelay = 650 + Math.random() * Math.max(400, delayMs - 1100);
      state.distractTimer = setTimeout(triggerDistraction, distDelay);
    }

    state.waitTimer = setTimeout(() => {
      if (state.phase !== 'cruising') return;
      state.phase = 'signal';
      state.signalTime = performance.now();
      beep(880, 0.12, 'square', 0.15);
      statusBanner.className = 'status-banner warn';
      statusBanner.textContent = state.leadMode === 'stopped'
        ? '前方出現靜止車陣！！快按空白鍵或點擊緊急煞車！'
        : '前車急煞！！快按空白鍵或點擊緊急煞車！';
    }, delayMs);

    state.rafId = requestAnimationFrame(loop);
  }

  function triggerBrake() {
    if (state.phase === 'cruising') {
      clearTimeout(state.waitTimer);
      clearTimeout(state.distractTimer);
      cancelAnimationFrame(state.rafId);
      hideDualTask();
      state.phase = 'idle';
      brakeBtn.disabled = true;
      startBtn.disabled = false;
      beep(180, 0.22, 'sawtooth', 0.16);
      statusBanner.className = 'status-banner warn';
      statusBanner.textContent = '偷跑囉！煞車訊號還沒出現，請重新開始測試。';
      drawAll(0);
      return;
    }

    if (state.phase !== 'signal') return;

    hideDualTask();
    state.rawReactionMs = Math.max(80, Math.round(performance.now() - state.signalTime));
    state.reactionMs = state.rawReactionMs + getAddedDelayMs();

    state.rtHistory.push(state.rawReactionMs);
    lastRtEl.textContent = `${state.reactionMs} ms`;
    const avg = Math.round(state.rtHistory.reduce((a, b) => a + b, 0) / state.rtHistory.length);
    avgRtEl.textContent = `${avg} ms`;

    state.phase = 'braking';
    state.brakeAnimProgress = 0;
    brakeBtn.disabled = true;

    renderResults(true);
  }

  function renderResults(recordTrial = false) {
    const rtSec = state.reactionMs / 1000;
    const res = state.noBrakeCrash
      ? { reactDist: state.gapMeters, brakeDist: 0, totalDist: state.gapMeters, crashed: true, impactSpeedKmh: state.speedKmh }
      : computePhysics(rtSec);
    state.reactDist = res.reactDist;
    state.brakeDist = res.brakeDist;
    state.totalDist = res.totalDist;
    state.crashed = res.crashed;
    state.impactSpeedKmh = res.impactSpeedKmh;

    if (recordTrial) {
      const bucket = state.distractMode === 'off' ? state.compareStats.focus : state.compareStats.dist;
      bucket.n += 1;
      bucket.sumRt += state.reactionMs;
      if (res.crashed) bucket.crashes += 1;
      saveStats();
      updateCompareUI();
    }

    resultCard.classList.remove('hidden');
    document.getElementById('mRt').textContent = state.noBrakeCrash
      ? `未煞車 (>${state.reactionMs} ms)`
      : `${state.reactionMs} ms`;
    document.getElementById('mReactDist').textContent = `${res.reactDist.toFixed(1)} m`;
    document.getElementById('mBrakeDist').textContent = `${res.brakeDist.toFixed(1)} m`;
    document.getElementById('mTotalDist').textContent = `${res.totalDist.toFixed(1)} m`;

    const reactPct = res.totalDist > 0 ? (res.reactDist / res.totalDist) * 100 : 100;
    document.getElementById('barReact').style.width = `${reactPct.toFixed(1)}%`;
    document.getElementById('barBrake').style.width = `${(100 - reactPct).toFixed(1)}%`;

    const badge = document.getElementById('resultBadge');
    const title = document.getElementById('resultTitle');
    const advice = document.getElementById('adviceBox');

    const extraMs = getAddedDelayMs();
    const delayNote = extraMs > 0 ? `（含生理／氣壓煞車額外延遲 +${extraMs} ms）` : '';

    if (state.noBrakeCrash) {
      title.textContent = '未及時煞車，直接追撞！';
      badge.textContent = `時速 ${state.speedKmh} km/h 撞擊`;
      badge.className = 'badge bad';
      statusBanner.className = 'status-banner warn';
      statusBanner.textContent = `你在 ${(state.reactionMs / 1000).toFixed(2)} 秒內完全未踩煞車，車輛以原速直接撞上前車！`;
      advice.innerHTML = `在時速 <strong>${state.speedKmh} km/h</strong> 與跟車距離 <strong>${state.gapMeters} 公尺</strong> 下，若超過 <strong>${(state.gapMeters / speedMs()).toFixed(2)} 秒</strong> 仍未踩煞車就會直接撞上。`;
    } else if (res.crashed) {
      title.textContent = '發生追撞！跟車距離不足';
      badge.textContent = `不足 ${(res.totalDist - state.gapMeters).toFixed(1)} m`;
      badge.className = 'badge bad';
      statusBanner.className = 'status-banner warn';
      statusBanner.textContent = `總煞停距離 ${res.totalDist.toFixed(1)} m 大於跟車距離 ${state.gapMeters} m，發生追撞！`;
      advice.innerHTML = `有效反應時間 <strong>${state.reactionMs} ms</strong> ${delayNote}，光反應期間就滑行了 <strong>${res.reactDist.toFixed(1)} 公尺</strong>。建議將跟車距離拉大至 <strong>${Math.ceil(res.totalDist + 5)} 公尺</strong>以上！`;
    } else {
      title.textContent = '成功安全煞停！';
      badge.textContent = `餘裕 ${(state.gapMeters - res.totalDist).toFixed(1)} m`;
      badge.className = 'badge ok';
      statusBanner.className = 'status-banner ok';
      statusBanner.textContent = `安全煞停！總煞停距離 ${res.totalDist.toFixed(1)} m 小於跟車距離 ${state.gapMeters} m。`;
      advice.innerHTML = `有效反應時間 <strong>${state.reactionMs} ms</strong> ${delayNote}。試著切換「雙重任務分心」、「疲勞／酒駕」或「滿載大貨車」來比較煞停差異！`;
    }

    document.getElementById('distCompareText').textContent = `煞停 ${res.totalDist.toFixed(1)}m vs 跟車 ${state.gapMeters}m`;
    drawCurveChart();
    if (state.phase === 'done') drawAll(0);
  }

  // Events
  startBtn.addEventListener('click', startTest);
  brakeBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    triggerBrake();
  });

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && (state.phase === 'cruising' || state.phase === 'signal')) {
      e.preventDefault();
      triggerBrake();
    }
  });

  function bindGroup(selector, cb) {
    document.querySelectorAll(selector).forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll(selector).forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        cb(btn);
        updateControlsUI();
        if (state.phase === 'idle') drawAll(0);
      });
    });
  }

  speedSlider.addEventListener('input', (e) => {
    state.speedKmh = Number(e.target.value);
    document.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === state.speedKmh));
    updateControlsUI();
    if (state.phase === 'idle') drawAll(0);
  });

  bindGroup('.preset-btn', (btn) => {
    state.speedKmh = Number(btn.dataset.speed);
    speedSlider.value = state.speedKmh;
  });

  bindGroup('.road-btn', (btn) => {
    state.mu = Number(btn.dataset.mu);
    state.roadType = btn.dataset.road;
  });

  bindGroup('.veh-btn', (btn) => { state.vehicleType = btn.dataset.veh; });
  bindGroup('.drv-btn', (btn) => { state.driverState = btn.dataset.drv; });
  bindGroup('.lead-btn', (btn) => { state.leadMode = btn.dataset.lead; });
  bindGroup('.dist-btn', (btn) => {
    state.distractMode = btn.dataset.dist;
    if (state.distractMode === 'off') {
      clearTimeout(state.distractTimer);
      state.activeDistraction = null;
      hideDualTask();
    }
  });

  gapSlider.addEventListener('input', (e) => {
    state.gapMeters = Number(e.target.value);
    updateControlsUI();
    if (state.phase === 'idle') drawAll(0);
  });

  document.getElementById('clearStatsBtn').addEventListener('click', () => {
    state.compareStats = {
      focus: { n: 0, sumRt: 0, crashes: 0 },
      dist: { n: 0, sumRt: 0, crashes: 0 }
    };
    saveStats();
    updateCompareUI();
  });

  fxToggleBtn.addEventListener('click', () => {
    state.fxEnabled = !state.fxEnabled;
    fxToggleBtn.textContent = `視覺特效：${state.fxEnabled ? '開' : '關'}`;
    fxToggleBtn.classList.toggle('is-on', state.fxEnabled);
    fxToggleBtn.setAttribute('aria-pressed', state.fxEnabled ? 'true' : 'false');
    if (!state.fxEnabled) {
      state.shakeTime = 0;
      state.flashAlpha = 0;
      state.shockRadius = 0;
      state.fxParticles = [];
    } else if (state.phase === 'done' && state.crashed) {
      state.lastTs = 0;
      cancelAnimationFrame(state.rafId);
      state.rafId = requestAnimationFrame(loop);
    }
    drawAll(0);
  });

  window.addEventListener('resize', () => {
    resizeCanvases();
    drawAll(0);
    drawCurveChart();
  });

  resizeCanvases();
  updateCompareUI();
  updateControlsUI();
  drawAll(0);
})();
