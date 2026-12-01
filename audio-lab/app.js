(() => {
  let audioCtx = null;
  let masterBus = null;
  let scopeAnalyser = null;

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterBus = audioCtx.createGain();
      masterBus.gain.value = 0.85;
      scopeAnalyser = audioCtx.createAnalyser();
      scopeAnalyser.fftSize = 2048;
      masterBus.connect(scopeAnalyser);
      scopeAnalyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || canvas.clientWidth || 320);
    const h = Math.max(100, rect.height || canvas.clientHeight || 120);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function autoCorrelate(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return -1;

    let r1 = 0, r2 = buf.length - 1;
    const thres = 0.2;
    for (let i = 0; i < buf.length / 2; i++) {
      if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    }
    for (let i = 1; i < buf.length / 2; i++) {
      if (Math.abs(buf[buf.length - i]) < thres) { r2 = buf.length - i; break; }
    }
    const sliced = buf.slice(r1, r2);
    const len = sliced.length;
    if (len < 16) return -1;

    const c = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      let sum = 0;
      for (let j = 0; j < len - i; j++) sum += sliced[j] * sliced[j + i];
      c[i] = sum;
    }
    let d = 0;
    while (d < len - 1 && c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < len; i++) {
      if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    }
    if (maxpos <= 0) return -1;
    return sampleRate / maxpos;
  }

  /* ================= 1. TONE GENERATOR & OSCILLOSCOPE ================= */
  const keypad = document.getElementById('keypad');
  const baseFreqInput = document.getElementById('base-freq');
  const freqStepInput = document.getElementById('freq-step');
  const durationInput = document.getElementById('duration');
  const durationVal = document.getElementById('duration-val');
  const waveformSelect = document.getElementById('waveform');
  const scopeCanvas = document.getElementById('scopeCanvas');
  const scopeSourceEl = document.getElementById('scope-source');
  const scopePitchEl = document.getElementById('scope-pitch');
  const micBtn = document.getElementById('mic-btn');

  let micStream = null;
  let micAnalyser = null;
  let micActive = false;
  let scopeBuf = new Float32Array(2048);
  let activeTab = 'tone';

  function playCustomTone(freq, durationMs, type) {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.012);
    const stopAt = now + durationMs / 1000;
    gain.gain.exponentialRampToValueAtTime(0.001, stopAt);
    osc.connect(gain).connect(masterBus);
    osc.start(now);
    osc.stop(stopAt + 0.04);
  }

  function renderKeypad() {
    keypad.innerHTML = '';
    const pb = parseFloat(baseFreqInput.value);
    const ps = parseFloat(freqStepInput.value);
    const baseFreq = Number.isFinite(pb) ? Math.max(20, Math.min(20000, pb)) : 1000;
    const step = Number.isFinite(ps) ? Math.max(0, ps) : 1000;

    for (let i = 1; i <= 20; i++) {
      const freq = Math.min(20000, baseFreq + (i - 1) * step);
      const btn = document.createElement('button');
      btn.className = 'sound-btn';
      btn.innerHTML = `${i}<span class="btn-freq">${Math.round(freq)} Hz</span>`;
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const dur = parseInt(durationInput.value, 10) || 300;
        playCustomTone(freq, dur, waveformSelect.value);
        btn.classList.add('playing');
        setTimeout(() => btn.classList.remove('playing'), Math.min(dur, 400));
      });
      keypad.appendChild(btn);
    }
  }

  function stopMic() {
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    micAnalyser = null;
    micActive = false;
    micBtn.textContent = '🎤 開啟麥克風';
    scopeSourceEl.textContent = '合成器輸出';
  }

  micBtn.addEventListener('click', async () => {
    if (micActive) {
      stopMic();
      return;
    }
    try {
      const ctx = ensureAudio();
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const src = ctx.createMediaStreamSource(micStream);
      micAnalyser = ctx.createAnalyser();
      micAnalyser.fftSize = 2048;
      src.connect(micAnalyser);
      micActive = true;
      micBtn.textContent = '⏹ 關閉麥克風';
      scopeSourceEl.textContent = '麥克風即時輸入';
    } catch (_) {
      scopeSourceEl.textContent = '無法存取麥克風';
    }
  });

  function drawScope() {
    if (activeTab !== 'tone') return;
    const { ctx, w, h } = prepCanvas(scopeCanvas);
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const analyser = micActive ? micAnalyser : scopeAnalyser;
    if (analyser && audioCtx) {
      analyser.getFloatTimeDomainData(scopeBuf);
      ctx.strokeStyle = micActive ? '#a855f7' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const slice = w / scopeBuf.length;
      for (let i = 0; i < scopeBuf.length; i++) {
        const y = h / 2 + scopeBuf[i] * (h * 0.44);
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * slice, y);
      }
      ctx.stroke();

      const hz = autoCorrelate(scopeBuf, audioCtx.sampleRate);
      scopePitchEl.textContent = hz > 20 && hz < 12000 ? `${hz.toFixed(1)} Hz` : '— Hz';
    }
    requestAnimationFrame(drawScope);
  }

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      baseFreqInput.value = btn.dataset.base;
      freqStepInput.value = btn.dataset.step;
      renderKeypad();
    });
  });
  baseFreqInput.addEventListener('input', renderKeypad);
  freqStepInput.addEventListener('input', renderKeypad);
  durationInput.addEventListener('input', () => { durationVal.textContent = `${durationInput.value}ms`; });
  renderKeypad();

  /* ================= 2. SWEEP & BEAT FREQUENCY ================= */
  const sweepSlider = document.getElementById('sweep-slider');
  const sweepFreqVal = document.getElementById('sweep-freq-val');
  const sweepToggle = document.getElementById('sweep-toggle');
  const sweepAutoBtn = document.getElementById('sweep-auto');

  let sweepOsc = null, sweepGain = null, sweepPlaying = false, autoSweeping = false, autoSweepRaf = null;

  function sliderToFreq(v) {
    return Math.round(20 * Math.pow(1000, v / 1000));
  }
  function freqToSlider(f) {
    return Math.round((Math.log(Math.max(20, Math.min(20000, f)) / 20) / Math.log(1000)) * 1000);
  }

  function updateSweepFreq(freq) {
    sweepFreqVal.textContent = freq.toLocaleString();
    if (sweepOsc && audioCtx) {
      sweepOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.015);
    }
  }

  function stopSweep() {
    autoSweeping = false;
    cancelAnimationFrame(autoSweepRaf);
    sweepAutoBtn.textContent = '📈 自動向上掃頻';
    if (sweepOsc) {
      try { sweepOsc.stop(); } catch (_) {}
      sweepOsc.disconnect();
      sweepOsc = null;
    }
    if (sweepGain) { sweepGain.disconnect(); sweepGain = null; }
    sweepPlaying = false;
    sweepToggle.textContent = '▶ 播放單音';
  }

  function startSweep() {
    const ctx = ensureAudio();
    stopSweep();
    sweepOsc = ctx.createOscillator();
    sweepGain = ctx.createGain();
    sweepOsc.type = 'sine';
    sweepOsc.frequency.value = sliderToFreq(Number(sweepSlider.value));
    sweepGain.gain.value = 0.18;
    sweepOsc.connect(sweepGain).connect(masterBus);
    sweepOsc.start();
    sweepPlaying = true;
    sweepToggle.textContent = '⏹ 停止單音';
  }

  sweepSlider.addEventListener('input', () => updateSweepFreq(sliderToFreq(Number(sweepSlider.value))));
  document.querySelectorAll('.sweep-preset').forEach((b) => {
    b.addEventListener('click', () => {
      const f = Number(b.dataset.freq);
      sweepSlider.value = freqToSlider(f);
      updateSweepFreq(f);
    });
  });
  sweepToggle.addEventListener('click', () => (sweepPlaying ? stopSweep() : startSweep()));
  sweepAutoBtn.addEventListener('click', () => {
    if (autoSweeping) {
      autoSweeping = false;
      cancelAnimationFrame(autoSweepRaf);
      sweepAutoBtn.textContent = '📈 自動向上掃頻';
      return;
    }
    if (!sweepPlaying) startSweep();
    autoSweeping = true;
    sweepAutoBtn.textContent = '⏸ 暫停掃頻';
    let val = Number(sweepSlider.value);
    const step = () => {
      if (!autoSweeping) return;
      val = (val + 1.8) % 1000;
      sweepSlider.value = Math.round(val);
      updateSweepFreq(sliderToFreq(val));
      autoSweepRaf = requestAnimationFrame(step);
    };
    autoSweepRaf = requestAnimationFrame(step);
  });

  // Beat Frequency
  const beatF1 = document.getElementById('beat-f1');
  const beatF2 = document.getElementById('beat-f2');
  const beatF1Val = document.getElementById('beat-f1-val');
  const beatF2Val = document.getElementById('beat-f2-val');
  const beatDiffEl = document.getElementById('beat-diff');
  const beatToggle = document.getElementById('beat-toggle');
  const beatCanvas = document.getElementById('beatCanvas');

  let bOsc1 = null, bOsc2 = null, bGain = null, beatPlaying = false, beatPhase = 0;

  function drawBeatWave() {
    if (activeTab !== 'physics') return;
    const { ctx, w, h } = prepCanvas(beatCanvas);
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    const f1 = Number(beatF1.value);
    const f2 = Number(beatF2.value);
    const diff = Math.abs(f1 - f2);
    if (beatPlaying) beatPhase += 0.04;

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const t = (x / w) * 0.16;
      const y1 = Math.sin(2 * Math.PI * (f1 * 0.08) * t + beatPhase);
      const y2 = Math.sin(2 * Math.PI * ((f1 * 0.08) + diff * 0.4) * t + beatPhase);
      const y = h / 2 + ((y1 + y2) / 2) * (h * 0.42);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    requestAnimationFrame(drawBeatWave);
  }

  function updateBeatReadout() {
    const f1 = Number(beatF1.value);
    const f2 = Number(beatF2.value);
    beatF1Val.textContent = f1;
    beatF2Val.textContent = f2;
    beatDiffEl.textContent = Math.abs(f1 - f2).toFixed(1);
    if (beatPlaying && audioCtx) {
      bOsc1.frequency.setTargetAtTime(f1, audioCtx.currentTime, 0.015);
      bOsc2.frequency.setTargetAtTime(f2, audioCtx.currentTime, 0.015);
    }
  }

  function stopBeat() {
    [bOsc1, bOsc2].forEach((o) => { if (o) { try { o.stop(); } catch (_) {} o.disconnect(); } });
    bOsc1 = null; bOsc2 = null;
    if (bGain) { bGain.disconnect(); bGain = null; }
    beatPlaying = false;
    beatToggle.textContent = '▶ 同時播放兩音';
  }

  beatToggle.addEventListener('click', () => {
    if (beatPlaying) { stopBeat(); return; }
    const ctx = ensureAudio();
    bGain = ctx.createGain();
    bGain.gain.value = 0.22;
    bOsc1 = ctx.createOscillator();
    bOsc2 = ctx.createOscillator();
    bOsc1.frequency.value = Number(beatF1.value);
    bOsc2.frequency.value = Number(beatF2.value);
    bOsc1.connect(bGain);
    bOsc2.connect(bGain);
    bGain.connect(masterBus);
    bOsc1.start();
    bOsc2.start();
    beatPlaying = true;
    beatToggle.textContent = '⏹ 停止拍頻';
  });

  beatF1.addEventListener('input', updateBeatReadout);
  beatF2.addEventListener('input', updateBeatReadout);

  /* ================= 3. AUDITORY ILLUSIONS ================= */
  const shepardCanvas = document.getElementById('shepardCanvas');
  const shepardSpeed = document.getElementById('shepard-speed');
  const shepardSpeedVal = document.getElementById('shepard-speed-val');
  const shepardToggle = document.getElementById('shepard-toggle');
  const shepardDirBtn = document.getElementById('shepard-dir');

  let shPlaying = false, shDir = 1, shPhase = 0, shNodes = [], shTimer = null;
  const SH_LAYERS = 8;

  function shBell(norm) {
    const x = (norm - 0.5) * 4.2;
    return Math.exp(-0.5 * x * x);
  }

  function stopShepard() {
    clearInterval(shTimer);
    shNodes.forEach(({ osc, gain }) => {
      try { osc.stop(); } catch (_) {}
      osc.disconnect();
      gain.disconnect();
    });
    shNodes = [];
    shPlaying = false;
    shepardToggle.textContent = '▶ 播放錯覺音階';
  }

  function updateShepard() {
    if (shPlaying) {
      shPhase = (shPhase + 0.004 * Number(shepardSpeed.value) * shDir + 1) % 1;
      shNodes.forEach(({ osc, gain }, i) => {
        const norm = (i + shPhase) / SH_LAYERS;
        const freq = 55 * Math.pow(2, norm * SH_LAYERS);
        osc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.02);
        gain.gain.setTargetAtTime(shBell(norm) * 0.14, audioCtx.currentTime, 0.02);
      });
    }
  }

  function drawShepard() {
    if (activeTab !== 'illusions') return;
    const { ctx, w, h } = prepCanvas(shepardCanvas);
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < SH_LAYERS; i++) {
      const norm = (i + shPhase) / SH_LAYERS;
      const x = norm * w;
      const amp = shBell(norm);
      const bh = amp * (h - 24);
      ctx.fillStyle = `hsla(${195 + norm * 90}, 85%, 60%, 0.88)`;
      ctx.fillRect(x - 6, h - bh - 10, 12, bh);
    }
    requestAnimationFrame(drawShepard);
  }

  shepardToggle.addEventListener('click', () => {
    if (shPlaying) { stopShepard(); return; }
    const ctx = ensureAudio();
    shNodes = Array.from({ length: SH_LAYERS }, () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      gain.gain.value = 0;
      osc.connect(gain).connect(masterBus);
      osc.start();
      return { osc, gain };
    });
    shPlaying = true;
    shepardToggle.textContent = '⏹ 停止錯覺音階';
    shTimer = setInterval(updateShepard, 30);
  });

  shepardDirBtn.addEventListener('click', () => {
    shDir *= -1;
    shepardDirBtn.textContent = shDir === 1 ? '方向：無限上升 ↑' : '方向：無限下降 ↓';
  });
  shepardSpeed.addEventListener('input', () => { shepardSpeedVal.textContent = shepardSpeed.value; });

  // Stereo Localization
  const panSlider = document.getElementById('pan-slider');
  const panVal = document.getElementById('pan-val');
  const panQuizBox = document.getElementById('pan-quiz-box');
  const panQuizMsg = document.getElementById('pan-quiz-msg');
  let quizTargetSide = 'center';

  function playStereoPing(pan) {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    panner.pan.setValueAtTime(pan, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(panner).connect(masterBus);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  panSlider.addEventListener('input', () => {
    const v = Number(panSlider.value);
    panVal.textContent = v === 0 ? '正中央 (0%)' : v < 0 ? `偏左 (${Math.abs(v)}%)` : `偏右 (${v}%)`;
  });
  document.getElementById('pan-play').addEventListener('click', () => playStereoPing(Number(panSlider.value) / 100));
  document.getElementById('pan-quiz').addEventListener('click', () => {
    panQuizBox.classList.remove('hidden');
    const sides = [
      { side: 'left', pan: -0.85 },
      { side: 'center', pan: 0 },
      { side: 'right', pan: 0.85 }
    ];
    const pick = sides[Math.floor(Math.random() * sides.length)];
    quizTargetSide = pick.side;
    panQuizMsg.textContent = '仔細聽！聲音來自哪一側？';
    playStereoPing(pick.pan);
  });
  document.querySelectorAll('.pan-guess').forEach((b) => {
    b.addEventListener('click', () => {
      const ok = b.dataset.side === quizTargetSide;
      const map = { left: '左側', center: '中央', right: '右側' };
      panQuizMsg.textContent = ok ? `答對了！來自${map[quizTargetSide]}` : `答錯了，其實來自${map[quizTargetSide]}`;
    });
  });

  /* ================= 4. ABSOLUTE PITCH ================= */
  const startBtn = document.getElementById('start-btn');
  const replayBtn = document.getElementById('replay-btn');
  const levelSelect = document.getElementById('level-select');
  const showLabelsCheck = document.getElementById('show-labels');
  const scoreDisplay = document.getElementById('score-display');
  const streakDisplay = document.getElementById('streak-display');
  const pianoContainer = document.getElementById('piano-container');
  const feedbackBar = document.getElementById('pitch-feedback');

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const LEVELS = {
    easy: { startOct: 4, endOct: 4, black: false },
    medium: { startOct: 4, endOct: 4, black: true },
    hard: { startOct: 3, endOct: 4, black: true },
    expert: { startOct: 3, endOct: 5, black: true }
  };

  let isGameActive = false, waitingNext = false, score = 0, streak = 0, currentNote = null, roundTimer = null;

  function getNoteFreq(note, octave) {
    return 440 * Math.pow(2, ((octave - 4) * 12 + NOTE_NAMES.indexOf(note) - 9) / 12);
  }

  function playPianoNote(freq, durSec = 1.2) {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(gain).connect(masterBus);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  function renderPiano() {
    const cfg = LEVELS[levelSelect.value];
    const showLabels = showLabelsCheck.checked;
    pianoContainer.innerHTML = '';
    let whiteCount = 0;
    const whiteW = 50;

    for (let oct = cfg.startOct; oct <= cfg.endOct; oct++) {
      NOTE_NAMES.forEach((note) => {
        const isBlack = note.includes('#');
        if (isBlack && !cfg.black) return;
        const key = document.createElement('div');
        key.className = `key ${isBlack ? 'black' : 'white'}`;
        key.dataset.note = note;
        key.dataset.octave = oct;
        if (showLabels) key.textContent = `${note}${oct}`;
        if (isBlack) key.style.left = `${whiteCount * whiteW - 15}px`;
        else whiteCount++;
        key.addEventListener('click', () => handleKeyClick(note, oct, key));
        pianoContainer.appendChild(key);
      });
    }
    pianoContainer.style.width = `${whiteCount * whiteW}px`;
  }

  function nextPitchRound() {
    clearTimeout(roundTimer);
    waitingNext = false;
    const cfg = LEVELS[levelSelect.value];
    const pool = [];
    for (let oct = cfg.startOct; oct <= cfg.endOct; oct++) {
      NOTE_NAMES.forEach((note) => {
        if (!cfg.black && note.includes('#')) return;
        pool.push({ note, octave: oct });
      });
    }
    currentNote = pool[Math.floor(Math.random() * pool.length)];
    feedbackBar.className = 'feedback-bar';
    feedbackBar.textContent = '請仔細聆聽並點選對應的琴鍵…';
    roundTimer = setTimeout(() => {
      if (currentNote) playPianoNote(getNoteFreq(currentNote.note, currentNote.octave), 1.4);
    }, 350);
  }

  function startPitchGame() {
    ensureAudio();
    isGameActive = true;
    score = 0; streak = 0;
    scoreDisplay.textContent = '0';
    streakDisplay.textContent = '0';
    startBtn.textContent = '重新開始';
    replayBtn.disabled = false;
    renderPiano();
    nextPitchRound();
  }

  function handleKeyClick(note, oct, el) {
    playPianoNote(getNoteFreq(note, oct), 0.55);
    if (!isGameActive || waitingNext || !currentNote) return;
    waitingNext = true;
    if (note === currentNote.note && oct === currentNote.octave) {
      score += 10 + Math.floor(streak / 3) * 5;
      streak++;
      el.classList.add('correct');
      feedbackBar.className = 'feedback-bar ok';
      feedbackBar.textContent = `答對了！正是 ${currentNote.note}${currentNote.octave}`;
    } else {
      score = Math.max(0, score - 5);
      streak = 0;
      el.classList.add('wrong');
      const rightEl = Array.from(pianoContainer.children).find(
        (k) => k.dataset.note === currentNote.note && Number(k.dataset.octave) === currentNote.octave
      );
      if (rightEl) rightEl.classList.add('correct');
      feedbackBar.className = 'feedback-bar bad';
      feedbackBar.textContent = `答錯了！正確音高是 ${currentNote.note}${currentNote.octave}`;
    }
    scoreDisplay.textContent = score;
    streakDisplay.textContent = streak;
    roundTimer = setTimeout(() => {
      Array.from(pianoContainer.children).forEach((k) => k.classList.remove('correct', 'wrong'));
      nextPitchRound();
    }, 1300);
  }

  startBtn.addEventListener('click', startPitchGame);
  replayBtn.addEventListener('click', () => {
    if (currentNote) playPianoNote(getNoteFreq(currentNote.note, currentNote.octave), 1.4);
  });
  levelSelect.addEventListener('change', () => (isGameActive ? startPitchGame() : renderPiano()));
  showLabelsCheck.addEventListener('change', renderPiano);
  renderPiano();

  /* ================= 5. JND & INTERVAL TRAINER ================= */
  const jndDeltaEl = document.getElementById('jnd-delta');
  const jndBestEl = document.getElementById('jnd-best');
  const jndLivesEl = document.getElementById('jnd-lives');
  const jndStatus = document.getElementById('jnd-status');
  const jndStartBtn = document.getElementById('jnd-start');
  const jndReplayBtn = document.getElementById('jnd-replay');
  const jndHighBtn = document.getElementById('jnd-higher');
  const jndLowBtn = document.getElementById('jnd-lower');

  let jndDelta = 30, jndLives = 3, jndBest = null, jndBase = 440, jndDir = 1, jndPlaying = false, jndWait = false;

  function playJndPair() {
    ensureAudio();
    playCustomTone(jndBase, 420, 'sine');
    setTimeout(() => playCustomTone(jndBase + jndDelta * jndDir, 420, 'sine'), 580);
  }

  function nextJndRound() {
    jndWait = false;
    jndBase = 340 + Math.random() * 260;
    jndDir = Math.random() < 0.5 ? 1 : -1;
    jndDeltaEl.textContent = `${jndDelta.toFixed(1)} Hz`;
    jndLivesEl.textContent = '♥'.repeat(jndLives) || '0';
    jndStatus.className = 'feedback-bar';
    jndStatus.textContent = '仔細聆聽兩音差異…';
    playJndPair();
  }

  function answerJnd(guessDir) {
    if (!jndPlaying || jndWait) return;
    jndWait = true;
    if (guessDir === jndDir) {
      if (jndBest === null || jndDelta < jndBest) {
        jndBest = jndDelta;
        jndBestEl.textContent = `${jndBest.toFixed(1)} Hz`;
      }
      jndStatus.className = 'feedback-bar ok';
      jndStatus.textContent = `答對！差距 ${jndDelta.toFixed(1)} Hz，繼續縮小！`;
      jndDelta = Math.max(0.5, jndDelta > 4 ? jndDelta * 0.72 : jndDelta - 0.5);
      setTimeout(nextJndRound, 900);
    } else {
      jndLives--;
      jndLivesEl.textContent = '♥'.repeat(Math.max(0, jndLives)) || '0';
      jndStatus.className = 'feedback-bar bad';
      if (jndLives <= 0) {
        jndPlaying = false;
        jndHighBtn.disabled = true;
        jndLowBtn.disabled = true;
        jndReplayBtn.disabled = true;
        jndStatus.textContent = `挑戰結束！你的最小分辨紀錄：${jndBest ? jndBest.toFixed(1) + ' Hz' : '尚未答對'}`;
      } else {
        jndStatus.textContent = `答錯了！第二音其實比較${jndDir === 1 ? '高' : '低'}`;
        setTimeout(nextJndRound, 1100);
      }
    }
  }

  jndStartBtn.addEventListener('click', () => {
    jndDelta = 30; jndLives = 3; jndPlaying = true;
    jndReplayBtn.disabled = false;
    jndHighBtn.disabled = false;
    jndLowBtn.disabled = false;
    nextJndRound();
  });
  jndReplayBtn.addEventListener('click', playJndPair);
  jndHighBtn.addEventListener('click', () => answerJnd(1));
  jndLowBtn.addEventListener('click', () => answerJnd(-1));

  // Interval Trainer
  const INTERVALS = [
    { semi: 2, name: '大二度 (Do→Re)' },
    { semi: 4, name: '大三度 (Do→Mi)' },
    { semi: 5, name: '純四度 (Do→Fa)' },
    { semi: 7, name: '純五度 (Do→Sol)' },
    { semi: 9, name: '大六度 (Do→La)' },
    { semi: 12, name: '八度 (Do→高音Do)' }
  ];

  const intScoreEl = document.getElementById('int-score');
  const intStreakEl = document.getElementById('int-streak');
  const intStatus = document.getElementById('int-status');
  const intOptions = document.getElementById('int-options');
  const intReplay = document.getElementById('int-replay');

  let intScore = 0, intStreak = 0, intBase = 261.63, intTarget = null, intActive = false, intLock = false;

  INTERVALS.forEach((iv) => {
    const btn = document.createElement('button');
    btn.className = 'int-btn';
    btn.textContent = iv.name;
    btn.disabled = true;
    btn.dataset.semi = iv.semi;
    btn.addEventListener('click', () => {
      if (!intActive || intLock) return;
      intLock = true;
      if (iv.semi === intTarget.semi) {
        intScore += 10; intStreak++;
        btn.classList.add('ok');
        intStatus.className = 'feedback-bar ok';
        intStatus.textContent = `答對了！這是 ${intTarget.name}`;
      } else {
        intStreak = 0;
        btn.classList.add('bad');
        intStatus.className = 'feedback-bar bad';
        intStatus.textContent = `答錯了！正確是 ${intTarget.name}`;
      }
      intScoreEl.textContent = intScore;
      intStreakEl.textContent = intStreak;
      setTimeout(nextIntRound, 1100);
    });
    intOptions.appendChild(btn);
  });

  function playIntPair() {
    if (!intTarget) return;
    playPianoNote(intBase, 0.7);
    setTimeout(() => playPianoNote(intBase * Math.pow(2, intTarget.semi / 12), 0.9), 520);
  }

  function nextIntRound() {
    intLock = false;
    Array.from(intOptions.children).forEach((b) => { b.disabled = false; b.classList.remove('ok', 'bad'); });
    const semis = [0, 2, 4, 5, 7, 9];
    const s = semis[Math.floor(Math.random() * semis.length)];
    intBase = 261.63 * Math.pow(2, s / 12);
    intTarget = INTERVALS[Math.floor(Math.random() * INTERVALS.length)];
    intStatus.className = 'feedback-bar';
    intStatus.textContent = '聆聽兩音之間的音程距離…';
    playIntPair();
  }

  document.getElementById('int-start').addEventListener('click', () => {
    ensureAudio();
    intScore = 0; intStreak = 0; intActive = true;
    intScoreEl.textContent = '0'; intStreakEl.textContent = '0';
    intReplay.disabled = false;
    nextIntRound();
  });
  intReplay.addEventListener('click', playIntPair);

  /* ================= TAB SWITCHING ================= */
  function switchTab(tab) {
    if (!['tone', 'physics', 'illusions', 'pitch', 'ear'].includes(tab)) tab = 'tone';
    activeTab = tab;

    stopMic();
    stopSweep();
    stopBeat();
    stopShepard();

    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${tab}`);
    });

    const url = new URL(window.location);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);

    if (tab === 'tone') requestAnimationFrame(drawScope);
    if (tab === 'physics') requestAnimationFrame(drawBeatWave);
    if (tab === 'illusions') requestAnimationFrame(drawShepard);
  }

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
  });

  switchTab(new URLSearchParams(window.location.search).get('tab') || 'tone');
})();
