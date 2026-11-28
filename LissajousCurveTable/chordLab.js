(() => {
  'use strict';

  const tabTable = document.getElementById('tab-table');
  const tabChord = document.getElementById('tab-chord');
  const tabGuide = document.getElementById('tab-guide');
  const panelTable = document.getElementById('panel-table');
  const panelChord = document.getElementById('panel-chord');
  const panelGuide = document.getElementById('panel-guide');
  const tableActions = document.getElementById('table-actions');
  const chordActions = document.getElementById('chord-actions');
  const cellInfo = document.getElementById('cell-info');

  const chordCanvas = document.getElementById('chordCanvas');
  const ctx = chordCanvas.getContext('2d');
  const chordHud = document.getElementById('chord-hud');

  const btnSound = document.getElementById('btn-sound');
  const btnTuning = document.getElementById('btn-tuning');
  const subIntervalBtn = document.getElementById('submode-interval');
  const subChordBtn = document.getElementById('submode-chord');
  const intervalControls = document.getElementById('interval-controls');
  const chordControls = document.getElementById('chord-controls');

  const intervalBtns = document.querySelectorAll('#interval-grid .preset-btn');
  const chordBtns = document.querySelectorAll('#chord-grid .preset-btn');
  const routeBtns = document.querySelectorAll('#route-grid .route-btn');
  const chordPhaseSlider = document.getElementById('chordPhaseSlider');
  const lblChordPhase = document.getElementById('lbl-chord-phase');

  const infoTitle = document.getElementById('info-title');
  const infoRatio = document.getElementById('info-ratio');
  const infoVisual = document.getElementById('info-visual');
  const infoSound = document.getElementById('info-sound');

  const BASE_HZ = 261.63; // C4

  const INTERVALS = {
    unison: {
      name: '純一度 (1:1)',
      justRatio: [1, 1],
      semitones: 0,
      hue: 195,
      visual: '相位差 90° 時為正圓或橢圓，結構最單純。',
      sound: '完全融合，無任何拍頻與張力。',
    },
    octave: {
      name: '純八度 (2:1)',
      justRatio: [2, 1],
      semitones: 12,
      hue: 210,
      visual: '單一 8 字形雙環，結構最簡潔對稱。',
      sound: '高度融合、空靈穩定。',
    },
    fifth: {
      name: '純五度 (3:2)',
      justRatio: [3, 2],
      semitones: 7,
      hue: 170,
      visual: '雙峰對稱交織，節點清晰。',
      sound: '開闊、明亮、具支撐感。',
    },
    fourth: {
      name: '純四度 (4:3)',
      justRatio: [4, 3],
      semitones: 5,
      hue: 150,
      visual: '交錯格狀稍密，對稱性佳。',
      sound: '平衡、帶有懸停張力。',
    },
    maj3: {
      name: '大三度 (5:4)',
      justRatio: [5, 4],
      semitones: 4,
      hue: 40,
      visual: '邊界波浪增多，閉合線條細膩；十二平均律下會緩慢進動旋轉。',
      sound: '溫暖、明朗、大調色彩。',
    },
    min3: {
      name: '小三度 (6:5)',
      justRatio: [6, 5],
      semitones: 3,
      hue: 265,
      visual: '折返次數更多，圖形更繁複；平均律微差產生輕微律動。',
      sound: '柔和、內斂、略帶憂鬱。',
    },
    tritone: {
      name: '三全音 (45:32)',
      justRatio: [45, 32],
      semitones: 6,
      hue: 345,
      visual: '頻率比複雜，線條高度交錯成密網，不易一眼看出週期。',
      sound: '強烈不協和與不安張力，亟需解決。',
    },
  };

  const CHORDS = {
    major: {
      name: '大三和弦 (Major)',
      justRatios: [1, 5 / 4, 3 / 2],
      semitones: [0, 4, 7],
      hue: 190,
      visual: '三個音皆為簡單整數比 (4:5:6)，3D 扭結對稱且高度封閉。',
      sound: '明亮、穩定、充滿陽光的大調色彩。',
    },
    minor: {
      name: '小三和弦 (Minor)',
      justRatios: [1, 6 / 5, 3 / 2],
      semitones: [0, 3, 7],
      hue: 255,
      visual: '比例為 10:12:15，交織圈數較大三和弦更密，扭結感較內斂。',
      sound: '柔和、深沉、帶有憂鬱感的小調色彩。',
    },
    sus4: {
      name: '掛留四和弦 (Sus4)',
      justRatios: [1, 4 / 3, 3 / 2],
      semitones: [0, 5, 7],
      hue: 160,
      visual: '比例 6:8:9，四度與五度並存，呈現懸浮對稱結構。',
      sound: '開闊、懸而未決的現代感。',
    },
    dim: {
      name: '減三和弦 (Diminished)',
      justRatios: [1, 6 / 5, 64 / 45],
      semitones: [0, 3, 6],
      hue: 345,
      visual: '包含三全音 (64:45)，3D 與相空間軌跡呈現破碎、密集扭曲。',
      sound: '緊張、懸疑、具戲劇衝突感。',
    },
    aug: {
      name: '增三和弦 (Augmented)',
      justRatios: [1, 5 / 4, 25 / 16],
      semitones: [0, 4, 8],
      hue: 35,
      visual: '兩個大三度疊加 (16:20:25)，對稱擴張但缺乏根音支撐。',
      sound: '夢幻、漂浮、具張力的神祕感。',
    },
    dom7: {
      name: '屬七和弦 (Dominant 7th)',
      justRatios: [1, 5 / 4, 3 / 2, 7 / 4],
      semitones: [0, 4, 7, 10],
      hue: 310,
      visual: '四音 (4:5:6:7) 在極座標與相空間形成複雜張力花瓣，渴求解決回主和弦。',
      sound: '飽滿、強烈推動感，典型爵士／藍調與終止式張力。',
    },
  };

  let activeTab = 'table';
  let subMode = 'interval';
  let tuning = 'just';
  let curInterval = 'fifth';
  let curChord = 'major';
  let curRoute = '3d';
  let phaseDeg = 90;

  let W = 640;
  let H = 480;
  let simTime = 0;
  let rotYaw = 0.55;
  let rotPitch = 0.35;
  let dragging = false;
  let dragPointerId = null;
  let lastDragX = 0;
  let lastDragY = 0;
  let lastTs = 0;

  // Warm Web Audio synthesizer state
  let audioCtx = null;
  let activeVoices = [];
  let masterFilter = null;
  let masterGain = null;
  let isPlayingSound = false;

  function resizeChordCanvas() {
    const rect = chordCanvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(300, Math.floor(rect.width));
    H = Math.max(220, Math.floor(rect.height));
    chordCanvas.width = Math.floor(W * dpr);
    chordCanvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getActiveRatios() {
    if (subMode === 'interval') {
      const info = INTERVALS[curInterval];
      if (tuning === 'just') return [1, info.justRatio[0] / info.justRatio[1]];
      return [1, Math.pow(2, info.semitones / 12)];
    }
    const info = CHORDS[curChord];
    if (tuning === 'just') return info.justRatios;
    return info.semitones.map((st) => Math.pow(2, st / 12));
  }

  function getActiveHue() {
    return subMode === 'interval' ? INTERVALS[curInterval].hue : CHORDS[curChord].hue;
  }

  function stopVoices(fadeSec = 0.12) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const oldVoices = activeVoices;
    activeVoices = [];
    oldVoices.forEach(({ osc1, osc2, vGain }) => {
      try {
        vGain.gain.cancelScheduledValues(now);
        vGain.gain.setValueAtTime(vGain.gain.value, now);
        vGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        osc1.stop(now + fadeSec + 0.03);
        osc2.stop(now + fadeSec + 0.03);
      } catch (_) {}
    });
  }

  function stopSound() {
    stopVoices(0.15);
    isPlayingSound = false;
    btnSound.classList.remove('playing');
    btnSound.textContent = '🔊 試聽和聲';
  }

  function startOrUpdateSound() {
    if (!isPlayingSound) return;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    if (!masterFilter) {
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 1450; // Warm electric-piano / pad roll-off
      masterFilter.Q.value = 0.7;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.85;

      masterFilter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }

    stopVoices(0.08);

    const ratios = getActiveRatios();
    const now = audioCtx.currentTime;
    const voiceAmp = 0.24 / Math.sqrt(ratios.length);

    // Gentle staggered arpeggio onset (45ms per note) + warm harmonic layer
    ratios.forEach((r, idx) => {
      const freq = BASE_HZ * r;
      const onset = now + idx * 0.045;

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, onset);

      // Soft triangle 2nd harmonic / warm body
      const osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, onset);
      osc2.detune.setValueAtTime(tuning === 'just' ? 0 : (idx % 2 === 0 ? 2 : -2), onset);

      const h2Gain = audioCtx.createGain();
      h2Gain.gain.setValueAtTime(0.14, onset);
      h2Gain.gain.exponentialRampToValueAtTime(0.04, onset + 1.2);

      const vGain = audioCtx.createGain();
      vGain.gain.setValueAtTime(0.0001, onset);
      vGain.gain.linearRampToValueAtTime(voiceAmp, onset + 0.04);
      vGain.gain.exponentialRampToValueAtTime(voiceAmp * 0.62, onset + 0.9);

      osc1.connect(vGain);
      osc2.connect(h2Gain);
      h2Gain.connect(vGain);
      vGain.connect(masterFilter);

      osc1.start(onset);
      osc2.start(onset);

      activeVoices.push({ osc1, osc2, vGain });
    });
  }

  function updateInfoPanel() {
    const tuningLabel = tuning === 'just' ? '純律' : '十二平均律';
    if (subMode === 'interval') {
      const info = INTERVALS[curInterval];
      const justVal = (info.justRatio[0] / info.justRatio[1]).toFixed(4);
      const etVal = Math.pow(2, info.semitones / 12).toFixed(4);
      chordHud.textContent = `${info.name} ｜ ${tuningLabel}`;
      infoTitle.textContent = info.name;
      infoRatio.textContent = `純律比：${justVal} ｜ 十二平均律：${etVal}`;
      infoVisual.textContent = `圖形特徵：${info.visual}`;
      infoSound.textContent = `和聲聽感：${info.sound}`;
    } else {
      const info = CHORDS[curChord];
      const ratios = getActiveRatios().map((r) => r.toFixed(3)).join(' : ');
      chordHud.textContent = `${info.name} ｜ ${tuningLabel}`;
      infoTitle.textContent = info.name;
      infoRatio.textContent = `頻率比例：${ratios}`;
      infoVisual.textContent = `圖形特徵：${info.visual}`;
      infoSound.textContent = `和聲聽感：${info.sound}`;
    }
  }

  function drawBackdrop(cx, cy, radius) {
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.65);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#03060d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle concentric polar guide rings
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function strokeGlowingSegments(pts, baseHue, lineWidth = 2.2) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const chunkSize = 24;
    for (let i = 0; i < pts.length - 1; i += chunkSize) {
      const end = Math.min(pts.length - 1, i + chunkSize);
      const frac = i / (pts.length - 1);
      const hue = (baseHue + frac * 110) % 360;
      const alpha = 0.25 + 0.75 * Math.pow(frac, 0.7);

      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      for (let j = i + 1; j <= end; j++) {
        ctx.lineTo(pts[j].x, pts[j].y);
      }

      // Soft outer aura
      ctx.strokeStyle = `hsla(${hue}, 92%, 62%, ${alpha * 0.24})`;
      ctx.lineWidth = lineWidth * 3.4;
      ctx.stroke();

      // Bright core
      ctx.strokeStyle = `hsla(${hue}, 95%, 72%, ${alpha})`;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    // Glowing tracer head
    const head = pts[pts.length - 1];
    const headGrad = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 16);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.35, `hsla(${(baseHue + 110) % 360}, 100%, 75%, 0.85)`);
    headGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawInterval2D(ratios) {
    const f1 = ratios[1];
    const f2 = ratios[0];
    const cx = W * 0.5;
    const cy = H * 0.5;
    const amp = Math.min(W, H) * 0.37;
    const phi = (phaseDeg * Math.PI) / 180;

    drawBackdrop(cx, cy, amp);

    const steps = 1500;
    const tStart = simTime;
    const tEnd = simTime + Math.PI * 2 * 16;
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const t = tStart + (i / steps) * (tEnd - tStart);
      pts.push({
        x: cx + amp * Math.sin(f1 * t + phi),
        y: cy + amp * Math.sin(f2 * t),
      });
    }
    strokeGlowingSegments(pts, getActiveHue(), 2.2);
  }

  function drawChord3D(ratios) {
    const f1 = ratios[0];
    const f2 = ratios[1] || 1;
    const f3 = ratios[2] || ratios[1] || 1;
    const cx = W * 0.5;
    const cy = H * 0.52;
    const scale = Math.min(W, H) * 0.34;
    const phi = (phaseDeg * Math.PI) / 180;

    drawBackdrop(cx, cy, scale);

    const cosY = Math.cos(rotYaw);
    const sinY = Math.sin(rotYaw);
    const cosP = Math.cos(rotPitch);
    const sinP = Math.sin(rotPitch);

    const steps = 1500;
    const tEnd = simTime + Math.PI * 2 * 14;
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const t = simTime + (i / steps) * (tEnd - simTime);
      const x0 = Math.sin(f1 * t + phi);
      const y0 = Math.sin(f2 * t);
      const z0 = Math.sin(f3 * t + phi * 0.5);

      const x1 = x0 * cosY - z0 * sinY;
      const z1 = x0 * sinY + z0 * cosY;
      const y2 = y0 * cosP - z1 * sinP;
      const z2 = y0 * sinP + z1 * cosP;

      const persp = 2.8 / (2.8 - z2 * 0.55);
      pts.push({
        x: cx + x1 * scale * persp,
        y: cy + y2 * scale * persp,
      });
    }

    strokeGlowingSegments(pts, getActiveHue(), 2.1);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('可拖曳旋轉 3D 立體軌跡', W - 14, H - 12);
  }

  function drawChordPairs(ratios) {
    drawBackdrop(W * 0.5, H * 0.52, Math.min(W, H) * 0.42);
    const f1 = ratios[0];
    const f2 = ratios[1] || 1;
    const f3 = ratios[2] || 1;
    const pairs = [
      { fx: f2, fy: f1, title: '三音 : 根音', hue: 195 },
      { fx: f3, fy: f1, title: '五音 : 根音', hue: 150 },
      { fx: f3, fy: f2, title: '五音 : 三音', hue: 330 },
    ];
    const phi = (phaseDeg * Math.PI) / 180;
    const panelW = W / 3;
    const amp = Math.min(panelW * 0.38, H * 0.28);
    const cy = H * 0.5;

    pairs.forEach((p, idx) => {
      const cx = panelW * (idx + 0.5);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(panelW * idx + 8, H * 0.14, panelW - 16, H * 0.74);

      const pts = [];
      for (let i = 0; i <= 650; i++) {
        const t = simTime + (i / 650) * Math.PI * 14;
        pts.push({
          x: cx + amp * Math.sin(p.fx * t + phi),
          y: cy + amp * Math.sin(p.fy * t),
        });
      }
      strokeGlowingSegments(pts, p.hue, 1.8);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.title, cx, H * 0.84);
    });
  }

  function drawChordPhaseSpace(ratios) {
    const cx = W * 0.5;
    const cy = H * 0.52;
    const scale = Math.min(W, H) * 0.34;
    drawBackdrop(cx, cy, scale);

    const steps = 1400;
    const norm = ratios.length;
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const t = simTime + (i / steps) * Math.PI * 16;
      let s = 0;
      let ds = 0;
      for (let k = 0; k < ratios.length; k++) {
        const f = ratios[k];
        s += Math.sin(f * t);
        ds += f * Math.cos(f * t);
      }
      pts.push({
        x: cx + (s / norm) * scale,
        y: cy + (ds / (norm * 1.4)) * scale,
      });
    }
    strokeGlowingSegments(pts, getActiveHue(), 2.1);
  }

  function drawChordPolar(ratios) {
    const cx = W * 0.5;
    const cy = H * 0.52;
    const maxR = Math.min(W, H) * 0.36;
    drawBackdrop(cx, cy, maxR);

    const steps = 1400;
    const phi = (phaseDeg * Math.PI) / 180;
    const pts = [];

    for (let i = 0; i <= steps; i++) {
      const theta = simTime + (i / steps) * Math.PI * 16;
      let mod = 0;
      for (let k = 1; k < ratios.length; k++) {
        mod += Math.cos(ratios[k] * theta + phi * 0.5);
      }
      const r = maxR * (0.52 + 0.45 * (mod / Math.max(1, ratios.length - 1)));
      pts.push({
        x: cx + r * Math.cos(theta),
        y: cy + r * Math.sin(theta),
      });
    }
    strokeGlowingSegments(pts, getActiveHue(), 2.1);
  }

  function renderChordLab(ts) {
    requestAnimationFrame(renderChordLab);
    if (activeTab !== 'chord') return;

    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    simTime += dt * 0.45;
    if (!dragging && curRoute === '3d' && subMode === 'chord') {
      rotYaw += dt * 0.35;
    }

    const ratios = getActiveRatios();
    if (subMode === 'interval') {
      drawInterval2D(ratios);
    } else if (curRoute === '3d') {
      drawChord3D(ratios);
    } else if (curRoute === 'pairs') {
      drawChordPairs(ratios);
    } else if (curRoute === 'phase') {
      drawChordPhaseSpace(ratios);
    } else {
      drawChordPolar(ratios);
    }
  }

  function switchTab(tab) {
    activeTab = tab;
    const isTable = tab === 'table';
    const isChord = tab === 'chord';
    const isGuide = tab === 'guide';

    tabTable.classList.toggle('active', isTable);
    tabChord.classList.toggle('active', isChord);
    tabGuide.classList.toggle('active', isGuide);
    tabTable.setAttribute('aria-selected', String(isTable));
    tabChord.setAttribute('aria-selected', String(isChord));
    tabGuide.setAttribute('aria-selected', String(isGuide));

    panelTable.hidden = !isTable;
    panelChord.hidden = !isChord;
    panelGuide.hidden = !isGuide;
    tableActions.hidden = !isTable;
    chordActions.hidden = !isChord;
    cellInfo.hidden = !isTable;

    if (!isChord) {
      stopSound();
    } else {
      resizeChordCanvas();
      updateInfoPanel();
    }
  }

  tabTable.addEventListener('click', () => switchTab('table'));
  tabChord.addEventListener('click', () => switchTab('chord'));
  tabGuide.addEventListener('click', () => switchTab('guide'));

  document.querySelectorAll('.try-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.tryMode;
      const val = btn.dataset.tryVal;
      const route = btn.dataset.tryRoute;
      const wantTuning = btn.dataset.tryTuning || 'just';

      tuning = wantTuning;
      btnTuning.textContent = tuning === 'just' ? '🎼 純律 (整數比)' : '🎹 十二平均律 (進動)';

      if (mode === 'interval') {
        subMode = 'interval';
        curInterval = val;
        subIntervalBtn.classList.add('active');
        subChordBtn.classList.remove('active');
        intervalControls.hidden = false;
        chordControls.hidden = true;
        intervalBtns.forEach((b) => b.classList.toggle('active', b.dataset.interval === val));
      } else {
        subMode = 'chord';
        curChord = val;
        if (route) {
          curRoute = route;
          routeBtns.forEach((b) => b.classList.toggle('active', b.dataset.route === route));
        }
        subChordBtn.classList.add('active');
        subIntervalBtn.classList.remove('active');
        intervalControls.hidden = true;
        chordControls.hidden = false;
        chordBtns.forEach((b) => b.classList.toggle('active', b.dataset.chord === val));
      }

      switchTab('chord');
    });
  });

  btnSound.addEventListener('click', () => {
    if (isPlayingSound) {
      stopSound();
    } else {
      isPlayingSound = true;
      btnSound.classList.add('playing');
      btnSound.textContent = '🔇 停止聲音';
      startOrUpdateSound();
    }
  });

  btnTuning.addEventListener('click', () => {
    tuning = tuning === 'just' ? 'et' : 'just';
    btnTuning.textContent = tuning === 'just' ? '🎼 純律 (整數比)' : '🎹 十二平均律 (進動)';
    updateInfoPanel();
    startOrUpdateSound();
  });

  subIntervalBtn.addEventListener('click', () => {
    subMode = 'interval';
    subIntervalBtn.classList.add('active');
    subChordBtn.classList.remove('active');
    intervalControls.hidden = false;
    chordControls.hidden = true;
    updateInfoPanel();
    startOrUpdateSound();
  });

  subChordBtn.addEventListener('click', () => {
    subMode = 'chord';
    subChordBtn.classList.add('active');
    subIntervalBtn.classList.remove('active');
    intervalControls.hidden = true;
    chordControls.hidden = false;
    updateInfoPanel();
    startOrUpdateSound();
  });

  intervalBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      curInterval = btn.dataset.interval;
      intervalBtns.forEach((b) => b.classList.toggle('active', b === btn));
      updateInfoPanel();
      startOrUpdateSound();
    });
  });

  chordBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      curChord = btn.dataset.chord;
      chordBtns.forEach((b) => b.classList.toggle('active', b === btn));
      updateInfoPanel();
      startOrUpdateSound();
    });
  });

  routeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      curRoute = btn.dataset.route;
      routeBtns.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  chordPhaseSlider.addEventListener('input', () => {
    phaseDeg = Number(chordPhaseSlider.value);
    lblChordPhase.textContent = `${phaseDeg}°`;
  });

  chordCanvas.addEventListener('pointerdown', (e) => {
    if (subMode !== 'chord' || curRoute !== '3d') return;
    dragging = true;
    dragPointerId = e.pointerId;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    chordCanvas.setPointerCapture(e.pointerId);
  });

  chordCanvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - lastDragX;
    const dy = e.clientY - lastDragY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    rotYaw += dx * 0.01;
    rotPitch = Math.max(-1.4, Math.min(1.4, rotPitch + dy * 0.01));
  });

  function stopDrag(e) {
    if (e.pointerId === dragPointerId) {
      dragging = false;
      dragPointerId = null;
    }
  }
  chordCanvas.addEventListener('pointerup', stopDrag);
  chordCanvas.addEventListener('pointercancel', stopDrag);

  window.addEventListener('resize', () => {
    if (activeTab === 'chord') resizeChordCanvas();
  });

  window.addEventListener('beforeunload', stopSound);

  updateInfoPanel();
  requestAnimationFrame(renderChordLab);
})();
