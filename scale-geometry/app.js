(() => {
  'use strict';

  // --- DOM ---
  const tabScale = document.getElementById('tab-scale');
  const tabRhythm = document.getElementById('tab-rhythm');
  const panelScale = document.getElementById('panel-scale');
  const panelRhythm = document.getElementById('panel-rhythm');
  const scaleTopControls = document.getElementById('scale-top-controls');
  const rhythmTopControls = document.getElementById('rhythm-top-controls');

  // Scale DOM
  const scaleCanvas = document.getElementById('scaleCanvas');
  const sCtx = scaleCanvas.getContext('2d');
  const notePillsEl = document.getElementById('notePills');
  const scaleListEl = document.getElementById('scaleList');
  const rootSelect = document.getElementById('rootSelect');
  const btnPlayScale = document.getElementById('btnPlayScale');
  const btnPlayMelody = document.getElementById('btnPlayMelody');
  const btnPlayChord = document.getElementById('btnPlayChord');
  const btnEditMode = document.getElementById('btnEditMode');
  const scaleFlag = document.getElementById('scaleFlag');
  const scaleCountry = document.getElementById('scaleCountry');
  const scaleNameHeader = document.getElementById('scaleNameHeader');
  const microTag = document.getElementById('microTag');
  const scaleInfoTitle = document.getElementById('scaleInfoTitle');
  const scaleInfoInterval = document.getElementById('scaleInfoInterval');
  const scaleInfoDesc = document.getElementById('scaleInfoDesc');

  // Rhythm DOM
  const rhythmCanvas = document.getElementById('rhythmCanvas');
  const rCtx = rhythmCanvas.getContext('2d');
  const beatPillsEl = document.getElementById('beatPills');
  const rhythmListEl = document.getElementById('rhythmList');
  const btnPlayRhythm = document.getElementById('btnPlayRhythm');
  const btnRhythmMelody = document.getElementById('btnRhythmMelody');
  const bpmSlider = document.getElementById('bpmSlider');
  const bpmVal = document.getElementById('bpmVal');
  const rhythmFlag = document.getElementById('rhythmFlag');
  const rhythmCountry = document.getElementById('rhythmCountry');
  const rhythmNameHeader = document.getElementById('rhythmNameHeader');
  const rhythmPatternTag = document.getElementById('rhythmPatternTag');
  const rhythmInfoTitle = document.getElementById('rhythmInfoTitle');
  const rhythmInfoFormula = document.getElementById('rhythmInfoFormula');
  const rhythmInfoDesc = document.getElementById('rhythmInfoDesc');

  const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const WORLD_SCALES = [
    {
      id: 'chahargah',
      flag: '🇮🇷',
      country: '伊朗 Iran',
      region: '中東',
      title: 'Chahargah',
      zh: '恰哈爾加調式',
      steps: [0, 1.5, 4, 5, 7, 8.5, 11],
      color: '#22d3ee',
      formula: '1 - d2(1.5) - 3 - 4 - 5 - d6(8.5) - 7',
      desc: '伊朗波斯傳統 Dastgah 音階，第 2 音與第 6 音為「四分音（微分音 ◇）」，介於大小二度之間，產生極具辨識度的中東韻味。',
      useFlat: true,
    },
    {
      id: 'phrygian-dom',
      flag: '🇪🇸',
      country: '西班牙 Spain',
      region: '中東・佛朗明哥',
      title: 'Phrygian Dominant',
      zh: '弗里吉亞屬調式',
      steps: [0, 1, 4, 5, 7, 8, 10],
      color: '#fb7139',
      formula: '1 - b2 - 3 - 4 - 5 - b6 - b7',
      desc: '西班牙佛朗明哥吉他與阿拉伯音樂靈魂調式，b2 到 3 之間的增二度跳躍充滿戲劇張力。',
      useFlat: true,
    },
    {
      id: 'hirajoshi',
      flag: '🇯🇵',
      country: '日本 Japan',
      region: '東亞',
      title: 'Hirajoshi',
      zh: '日本平調子',
      steps: [0, 2, 3, 7, 8],
      color: '#f472b6',
      formula: '1 - 2 - b3 - 5 - b6',
      desc: '日本箏代表性五聲音階，兩組「半音＋大三度」跳躍構成鮮明五邊形，充滿禪意與孤寂美感。',
      useFlat: true,
    },
    {
      id: 'ryukyu',
      flag: '🇯🇵',
      country: '日本沖繩 Okinawa',
      region: '東亞',
      title: 'Ryukyu',
      zh: '琉球音階',
      steps: [0, 4, 5, 7, 11],
      color: '#38bdf8',
      formula: '1 - 3 - 4 - 5 - 7',
      desc: '沖繩三線民謠音階，完全捨棄 2 音與 6 音，保留大三度與大七度，聽起來明亮又帶有南國海島風情。',
      useFlat: false,
    },
    {
      id: 'pentatonic',
      flag: '🇨🇳',
      country: '中國 China',
      region: '東亞',
      title: 'Major Pentatonic',
      zh: '宮調式五聲',
      steps: [0, 2, 4, 7, 9],
      color: '#34d399',
      formula: '1 - 2 - 3 - 5 - 6（宮商角徵羽）',
      desc: '中國傳統五聲音階，避開所有半音摩擦，幾何上呈勻稱五邊形，溫潤流暢。',
      useFlat: false,
    },
    {
      id: 'bhairav',
      flag: '🇮🇳',
      country: '印度 India',
      region: '南亞',
      title: 'Bhairav Raga',
      zh: '拜拉夫拉格',
      steps: [0, 1, 4, 5, 7, 8, 11],
      color: '#fbbf24',
      formula: '1 - b2 - 3 - 4 - 5 - b6 - 7',
      desc: '印度古典清晨拉格，包含兩個對稱的增二度（b2–3 與 b6–7），莊嚴神聖且富有冥想張力。',
      useFlat: true,
    },
    {
      id: 'pelog',
      flag: '🇮🇩',
      country: '印尼 Indonesia',
      region: '東南亞',
      title: 'Pelog (5-tone)',
      zh: '佩洛格（甘美蘭）',
      steps: [0, 1, 3, 7, 8],
      color: '#2dd4bf',
      formula: '1 - b2 - b3 - 5 - b6',
      desc: '爪哇／峇里島甘美蘭敲擊樂常用的五聲音階近似型，兩個小二度與大跳音程交織出奇幻異域感。',
      useFlat: true,
    },
    {
      id: 'hungarian',
      flag: '🇭🇺',
      country: '匈牙利 Hungary',
      region: '東歐',
      title: 'Hungarian Minor',
      zh: '匈牙利吉普賽小調',
      steps: [0, 2, 3, 6, 7, 8, 11],
      color: '#f43f5e',
      formula: '1 - 2 - b3 - #4 - 5 - b6 - 7',
      desc: '東歐吉普賽與李斯特狂想曲愛用音階，雙增二度帶來濃烈戲劇起伏。',
      useFlat: true,
    },
    {
      id: 'blues',
      flag: '🇺🇸',
      country: '美國 USA',
      region: '北美・藍調',
      title: 'Blues Scale',
      zh: '藍調六聲音階',
      steps: [0, 3, 5, 6, 7, 10],
      color: '#60a5fa',
      formula: '1 - b3 - 4 - b5 - 5 - b7',
      desc: '在五聲小調加入降五度藍調音（Blue Note），頂點聚成密集半音群，展現靈魂樂與爵士搖擺感。',
      useFlat: true,
    },
    {
      id: 'major',
      flag: '🎼',
      country: '西方古典 Western',
      region: '歐洲',
      title: 'Major (Ionian)',
      zh: '自然大調',
      steps: [0, 2, 4, 5, 7, 9, 11],
      color: '#818cf8',
      formula: '1 - 2 - 3 - 4 - 5 - 6 - 7',
      desc: '西方調性音樂基準七聲音階，穩定開朗。',
      useFlat: false,
    },
    {
      id: 'minor',
      flag: '🎼',
      country: '西方古典 Western',
      region: '歐洲',
      title: 'Natural Minor',
      zh: '自然小調',
      steps: [0, 2, 3, 5, 7, 8, 10],
      color: '#a78bfa',
      formula: '1 - 2 - b3 - 4 - 5 - b6 - b7',
      desc: '內斂抒情的小調音階，與自然大調幾何同構。',
      useFlat: true,
    },
    {
      id: 'wholetone',
      flag: '🇫🇷',
      country: '法國印象派 France',
      region: '歐洲',
      title: 'Whole Tone',
      zh: '全音音階',
      steps: [0, 2, 4, 6, 8, 10],
      color: '#fde047',
      formula: '1 - 2 - 3 - #4 - #5 - b7',
      desc: '幾何上是完美正六邊形！沒有半音與五度解決，呈現德布西式的夢幻漂浮感。',
      useFlat: false,
    },
  ];

  const WORLD_RHYTHMS = [
    {
      id: 'sansannana',
      flag: '🇯🇵',
      country: '日本 Japan',
      region: '東亞',
      title: '三三七拍子 (San-san-nana)',
      total: 16,
      bpm: 132,
      hits: [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14],
      accents: [0, 4, 8],
      color: '#fb7185',
      formula: '16 拍（3+休 · 3+休 · 7+休）',
      desc: '日本應援與祭典最經典的 16 拍拍手型，三段式結構清晰有力。',
    },
    {
      id: 'bossanova',
      flag: '🇧🇷',
      country: '巴西 Brazil',
      region: '南美',
      title: 'Bossa Nova Clave',
      total: 16,
      bpm: 118,
      hits: [0, 3, 6, 10, 12],
      accents: [0, 6, 12],
      color: '#34d399',
      formula: '16 拍 5 擊（3-3-4-2-4 切分）',
      desc: '巴薩諾瓦柔和切分骨幹，第 11 拍（索引10）的微妙搶拍造就慵懶搖曳感。',
    },
    {
      id: 'sonclave',
      flag: '🇨🇺',
      country: '古巴 Cuba',
      region: '拉丁美洲',
      title: 'Son Clave (3-2)',
      total: 16,
      bpm: 120,
      hits: [0, 3, 6, 10, 12],
      accents: [0, 10],
      color: '#fb923c',
      formula: '16 拍 3-2 Clave',
      desc: '拉丁騷莎與古巴頌樂（Son）的心臟，前半 3 擊切分、後半 2 擊穩定回歸。',
    },
    {
      id: 'samba',
      flag: '🇧🇷',
      country: '巴西 Brazil',
      region: '南美',
      title: 'Samba Surdo / Agogo',
      total: 16,
      bpm: 128,
      hits: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14],
      accents: [0, 4, 8, 12],
      color: '#facc15',
      formula: '16 拍嘉年華律動',
      desc: '森巴嘉年華的高密度對稱切分，充滿狂歡向前推進的能量。',
    },
    {
      id: 'aksak',
      flag: '🇹🇷',
      country: '土耳其 Turkey',
      region: '中東／巴爾幹',
      title: 'Aksak (9/8 跛行節奏)',
      total: 9,
      bpm: 144,
      hits: [0, 2, 4, 6, 7],
      accents: [0, 4, 6],
      color: '#22d3ee',
      formula: '9 拍（2 + 2 + 2 + 3）',
      desc: '土耳其語意為「跛行」，前三個雙拍接一個三拍，是中東與巴爾幹舞曲標誌性奇數拍。',
    },
    {
      id: 'bulerias',
      flag: '🇪🇸',
      country: '西班牙 Spain',
      region: '歐洲・佛朗明哥',
      title: 'Flamenco Bulerías',
      total: 12,
      bpm: 150,
      hits: [2, 5, 7, 9, 11],
      accents: [2, 5, 11],
      color: '#f43f5e',
      formula: '12 拍重音（3, 6, 8, 10, 12）',
      desc: '佛朗明哥最具代表性的 12 拍循環，重音落在第 3、6、8、10、12 拍，形成獨特張力。',
    },
    {
      id: 'westafrica',
      flag: '🇬🇭',
      country: '西非 West Africa',
      region: '非洲',
      title: 'Standard Bell Pattern',
      total: 12,
      bpm: 126,
      hits: [0, 2, 4, 5, 7, 9, 11],
      accents: [0, 5, 9],
      color: '#a78bfa',
      formula: '12 拍 7 擊（2-2-1-2-2-2-1）',
      desc: '西非約魯巴與迦納鼓樂的核心鐵鐘節奏，幾何上對應大調七聲音階的歐幾里得結構！',
    },
    {
      id: 'rupak',
      flag: '🇮🇳',
      country: '印度 India',
      region: '南亞',
      title: 'Rupak Tala (7拍)',
      total: 7,
      bpm: 116,
      hits: [0, 3, 5],
      accents: [0, 3, 5],
      color: '#38bdf8',
      formula: '7 拍（3 + 2 + 2）',
      desc: '印度古典音樂七拍塔拉，與常見重音相反，第 1 拍反而輕巧（Khali），營造獨特循環感。',
    },
  ];

  // --- Shared State ---
  let activeTab = 'scale';
  let size = 460;
  let lastTs = 0;

  // Scale State
  let rootPc = 0;
  let currentScale = WORLD_SCALES[0];
  let activeSteps = [...currentScale.steps];
  let editMode = false;
  let highlightedStep = 0;
  const vertexAnim = new Float32Array(24); // 24 quarter-tone slots (0..11.5 in 0.5 steps)
  let seqTimer = null;
  let seqMode = null; // null | 'scale' | 'melody'

  // Rhythm State
  let currentRhythm = WORLD_RHYTHMS[0];
  let rhythmHits = [...currentRhythm.hits];
  let rhythmAccents = [...currentRhythm.accents];
  let rhythmPlaying = false;
  let rhythmWithMelody = true;
  let rhythmBpm = currentRhythm.bpm;
  let currentBeat = -1;
  let rhythmTimer = null;
  let melodyIdx = 0;

  // Web Audio
  let audioCtx = null;
  let masterFilter = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 1900;
      masterFilter.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playNote(semitoneOffset, duration = 0.6, volume = 0.22) {
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    const midi = 60 + rootPc + semitoneOffset;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const now = ctxAudio.currentTime;

    const osc1 = ctxAudio.createOscillator();
    const osc2 = ctxAudio.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const h2 = ctxAudio.createGain();
    h2.gain.setValueAtTime(0.14, now);
    h2.gain.exponentialRampToValueAtTime(0.02, now + duration);

    const env = ctxAudio.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(env);
    osc2.connect(h2);
    h2.connect(env);
    env.connect(masterFilter);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  function playPercussion(isAccent, isHit) {
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;

    if (!isHit) {
      // Soft ghost woodblock tick for unhit pulse
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, now);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(ctxAudio.destination);
      osc.start(now);
      osc.stop(now + 0.035);
      return;
    }

    // Crisp hand-clap / taiko-like drum hit
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = isAccent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isAccent ? 220 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isAccent ? 70 : 180, now + 0.09);
    gain.gain.setValueAtTime(isAccent ? 0.34 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function resizeCanvases() {
    const activeCanvas = activeTab === 'scale' ? scaleCanvas : rhythmCanvas;
    const rect = activeCanvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.max(260, Math.floor(rect.width));
    [scaleCanvas, rhythmCanvas].forEach((c) => {
      c.width = Math.floor(size * dpr);
      c.height = Math.floor(size * dpr);
    });
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getNoteName(pcFloat) {
    const wrapped = ((pcFloat % 12) + 12) % 12;
    const baseIdx = Math.floor(wrapped);
    const isHalf = Math.abs(wrapped - baseIdx - 0.5) < 0.1;
    const base = currentScale.useFlat ? NOTE_NAMES_FLAT[baseIdx] : NOTE_NAMES_SHARP[baseIdx];
    return isHalf ? `${base}½#` : base;
  }

  function stopScaleSeq() {
    if (seqTimer) {
      clearTimeout(seqTimer);
      seqTimer = null;
    }
    seqMode = null;
    btnPlayScale.textContent = '▶️ 演奏音階';
    btnPlayMelody.textContent = '🎶 同旋律比較';
  }

  function renderScalePills() {
    notePillsEl.innerHTML = '';
    const sorted = [...activeSteps].sort((a, b) => a - b);
    sorted.forEach((step, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'note-pill';
      if (highlightedStep === step) btn.classList.add('active');
      btn.style.setProperty('--pill-color', currentScale.color);
      btn.style.setProperty('--pill-glow', `${currentScale.color}66`);
      const isMicro = Math.abs(step - Math.round(step)) > 0.1;
      btn.textContent = `${idx + 1}. ${getNoteName(rootPc + step)}${isMicro ? ' ◇' : ''}`;
      btn.addEventListener('click', () => {
        highlightedStep = step;
        playNote(step, 0.7, 0.24);
        renderScalePills();
      });
      notePillsEl.appendChild(btn);
    });
  }

  function updateScaleInfo() {
    scaleFlag.textContent = currentScale.flag;
    scaleCountry.textContent = `${currentScale.country} ・ ${currentScale.region}`;
    scaleNameHeader.textContent = `${currentScale.zh} (${currentScale.title})`;
    const hasMicro = activeSteps.some((s) => Math.abs(s - Math.round(s)) > 0.1);
    microTag.textContent = hasMicro ? '◇ 含四分音 (微分音)' : `${activeSteps.length} 音階`;

    scaleInfoTitle.textContent = `${currentScale.flag} ${currentScale.zh} ${currentScale.title}`;
    scaleInfoInterval.textContent = `音程結構：${currentScale.formula}`;
    scaleInfoDesc.textContent = currentScale.desc;
    renderScalePills();
  }

  function buildScaleList() {
    scaleListEl.innerHTML = '';
    WORLD_SCALES.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scale-btn';
      btn.dataset.id = s.id;
      btn.style.setProperty('--btn-accent', s.color);
      if (s.id === currentScale.id) btn.classList.add('active');

      const title = document.createElement('strong');
      title.textContent = `${s.flag} ${s.zh}`;
      const sub = document.createElement('span');
      sub.textContent = `${s.title} · ${s.steps.length}音`;
      btn.appendChild(title);
      btn.appendChild(sub);

      btn.addEventListener('click', () => {
        stopScaleSeq();
        currentScale = s;
        activeSteps = [...s.steps];
        highlightedStep = 0;
        scaleListEl.querySelectorAll('.scale-btn').forEach((b) => b.classList.toggle('active', b.dataset.id === s.id));
        updateScaleInfo();
        playScaleSequence('scale');
      });
      scaleListEl.appendChild(btn);
    });
  }

  function playScaleSequence(mode) {
    stopScaleSeq();
    const sorted = [...activeSteps].sort((a, b) => a - b);
    if (sorted.length === 0) return;

    seqMode = mode;
    if (mode === 'scale') btnPlayScale.textContent = '⏹️ 停止';
    else btnPlayMelody.textContent = '⏹️ 停止';

    // Same 8-note melody contour mapped onto scale degrees!
    const degreeContour = [0, 2, 1, 3, 2, 4, 2, 0];
    const seq = mode === 'scale'
      ? [...sorted, 12]
      : degreeContour.map((d) => sorted[d % sorted.length]);

    let idx = 0;
    function tick() {
      if (seqMode !== mode || idx >= seq.length) {
        stopScaleSeq();
        highlightedStep = 0;
        renderScalePills();
        return;
      }
      const step = seq[idx];
      highlightedStep = step % 12;
      playNote(step, 0.5, 0.22);
      renderScalePills();
      idx++;
      seqTimer = setTimeout(tick, mode === 'scale' ? 270 : 250);
    }
    tick();
  }

  function playCharacteristicChord() {
    const sorted = [...activeSteps].sort((a, b) => a - b);
    [0, 2, 4].filter((i) => i < sorted.length).forEach((si, idx) => {
      setTimeout(() => playNote(sorted[si], 1.2, 0.16), idx * 55);
    });
  }

  function drawScaleCircle(dt) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const ringR = size * 0.34;
    const labelR = size * 0.43;

    for (let slot = 0; slot < 24; slot++) {
      const target = activeSteps.some((s) => Math.abs(s * 2 - slot) < 0.1) ? 1 : 0;
      vertexAnim[slot] += (target - vertexAnim[slot]) * Math.min(1, dt * 12);
    }

    sCtx.clearRect(0, 0, size, size);

    const bg = sCtx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.5);
    bg.addColorStop(0, `${currentScale.color}20`);
    bg.addColorStop(1, 'rgba(7, 9, 15, 0)');
    sCtx.fillStyle = bg;
    sCtx.fillRect(0, 0, size, size);

    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
    sCtx.stroke();

    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      sCtx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      sCtx.lineWidth = 1.2;
      sCtx.beginPath();
      sCtx.moveTo(cx + Math.cos(ang) * (ringR - 5), cy + Math.sin(ang) * (ringR - 5));
      sCtx.lineTo(cx + Math.cos(ang) * (ringR + 5), cy + Math.sin(ang) * (ringR + 5));
      sCtx.stroke();
    }

    const sorted = [...activeSteps].sort((a, b) => a - b);
    if (sorted.length >= 2) {
      sCtx.save();
      sCtx.beginPath();
      sorted.forEach((step, idx) => {
        const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
        const slot = Math.round(step * 2) % 24;
        const r = ringR * (0.2 + 0.8 * vertexAnim[slot]);
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (idx === 0) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      });
      sCtx.closePath();
      sCtx.fillStyle = `${currentScale.color}36`;
      sCtx.fill();
      sCtx.shadowColor = currentScale.color;
      sCtx.shadowBlur = 16;
      sCtx.strokeStyle = currentScale.color;
      sCtx.lineWidth = 2.8;
      sCtx.stroke();
      sCtx.restore();
    }

    // Center badge
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillStyle = '#ffffff';
    sCtx.font = `800 ${Math.round(size * 0.085)}px system-ui, sans-serif`;
    sCtx.fillText(`${sorted.length}`, cx, cy - size * 0.015);
    sCtx.fillStyle = '#94a3b8';
    sCtx.font = `600 ${Math.round(size * 0.028)}px system-ui, sans-serif`;
    sCtx.fillText('個組成音', cx, cy + size * 0.048);

    // Vertices with degree numbers & diamond shape for quarter-tones!
    sorted.forEach((step, idx) => {
      const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * ringR;
      const vy = cy + Math.sin(ang) * ringR;
      const isMicro = Math.abs(step - Math.round(step)) > 0.1;
      const isHighlighted = highlightedStep === step;

      sCtx.save();
      sCtx.fillStyle = isHighlighted ? '#ffffff' : currentScale.color;
      sCtx.strokeStyle = '#07090f';
      sCtx.lineWidth = 2;

      if (isMicro) {
        // Diamond marker for microtones like Iranian Chahargah!
        sCtx.translate(vx, vy);
        sCtx.rotate(Math.PI / 4);
        sCtx.beginPath();
        sCtx.rect(-9, -9, 18, 18);
        sCtx.fill();
        sCtx.stroke();
      } else {
        sCtx.beginPath();
        sCtx.arc(vx, vy, isHighlighted ? 12 : 10, 0, Math.PI * 2);
        sCtx.fill();
        sCtx.stroke();
      }
      sCtx.restore();

      sCtx.fillStyle = '#07090f';
      sCtx.font = `800 ${Math.round(size * 0.028)}px system-ui, sans-serif`;
      sCtx.fillText(String(idx + 1), vx, vy + 0.5);

      const lx = cx + Math.cos(ang) * labelR;
      const ly = cy + Math.sin(ang) * labelR;
      sCtx.fillStyle = isHighlighted ? '#ffffff' : '#e2e8f0';
      sCtx.font = `700 ${Math.round(size * 0.034)}px system-ui, sans-serif`;
      sCtx.fillText(getNoteName(rootPc + step), lx, ly);
    });
  }

  // --- RHYTHM ENGINE ---
  function stopRhythm() {
    if (rhythmTimer) {
      clearInterval(rhythmTimer);
      rhythmTimer = null;
    }
    rhythmPlaying = false;
    currentBeat = -1;
    btnPlayRhythm.textContent = '▶️ 播放節奏';
    renderBeatPills();
  }

  function renderBeatPills() {
    beatPillsEl.innerHTML = '';
    for (let i = 0; i < currentRhythm.total; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'note-pill';
      const isHit = rhythmHits.includes(i);
      if (!isHit) btn.classList.add('dim');
      if (currentBeat === i) btn.classList.add('active');
      btn.style.setProperty('--pill-color', currentRhythm.color);
      btn.style.setProperty('--pill-glow', `${currentRhythm.color}66`);
      btn.textContent = String(i + 1);
      btn.addEventListener('click', () => {
        const idx = rhythmHits.indexOf(i);
        if (idx >= 0) rhythmHits.splice(idx, 1);
        else {
          rhythmHits.push(i);
          rhythmHits.sort((a, b) => a - b);
        }
        renderBeatPills();
      });
      beatPillsEl.appendChild(btn);
    }
  }

  function updateRhythmInfo() {
    rhythmFlag.textContent = currentRhythm.flag;
    rhythmCountry.textContent = `${currentRhythm.country} ・ ${currentRhythm.region}`;
    rhythmNameHeader.textContent = currentRhythm.title;
    rhythmPatternTag.textContent = `${currentRhythm.total} 拍循環`;
    rhythmInfoTitle.textContent = `${currentRhythm.flag} ${currentRhythm.title}`;
    rhythmInfoFormula.textContent = `拍型結構：${currentRhythm.formula}`;
    rhythmInfoDesc.textContent = currentRhythm.desc;
    bpmSlider.value = String(rhythmBpm);
    bpmVal.textContent = String(rhythmBpm);
    renderBeatPills();
  }

  function buildRhythmList() {
    rhythmListEl.innerHTML = '';
    WORLD_RHYTHMS.forEach((r) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scale-btn';
      btn.dataset.id = r.id;
      btn.style.setProperty('--btn-accent', r.color);
      if (r.id === currentRhythm.id) btn.classList.add('active');

      const title = document.createElement('strong');
      title.textContent = `${r.flag} ${r.title}`;
      const sub = document.createElement('span');
      sub.textContent = `${r.total} 拍 · ${r.bpm} BPM`;
      btn.appendChild(title);
      btn.appendChild(sub);

      btn.addEventListener('click', () => {
        const wasPlaying = rhythmPlaying;
        stopRhythm();
        currentRhythm = r;
        rhythmHits = [...r.hits];
        rhythmAccents = [...r.accents];
        rhythmBpm = r.bpm;
        rhythmListEl.querySelectorAll('.scale-btn').forEach((b) => b.classList.toggle('active', b.dataset.id === r.id));
        updateRhythmInfo();
        if (wasPlaying) startRhythm();
      });
      rhythmListEl.appendChild(btn);
    });
  }

  function stepRhythmTick() {
    currentBeat = (currentBeat + 1) % currentRhythm.total;
    const isHit = rhythmHits.includes(currentBeat);
    const isAccent = rhythmAccents.includes(currentBeat);
    playPercussion(isAccent, isHit);

    if (isHit && rhythmWithMelody) {
      const degs = currentScale.steps;
      const note = degs[melodyIdx % degs.length];
      playNote(note, 0.28, isAccent ? 0.16 : 0.11);
      melodyIdx++;
    }
    renderBeatPills();
  }

  function startRhythm() {
    stopRhythm();
    rhythmPlaying = true;
    melodyIdx = 0;
    btnPlayRhythm.textContent = '⏹️ 停止節奏';
    const stepMs = (60 / rhythmBpm / 2) * 1000; // Eighth-note pulse
    stepRhythmTick();
    rhythmTimer = setInterval(stepRhythmTick, stepMs);
  }

  function drawRhythmCircle() {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const ringR = size * 0.34;
    const labelR = size * 0.43;
    const total = currentRhythm.total;

    rCtx.clearRect(0, 0, size, size);

    const bg = rCtx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.5);
    bg.addColorStop(0, `${currentRhythm.color}20`);
    bg.addColorStop(1, 'rgba(7, 9, 15, 0)');
    rCtx.fillStyle = bg;
    rCtx.fillRect(0, 0, size, size);

    rCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    rCtx.lineWidth = 1.5;
    rCtx.beginPath();
    rCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
    rCtx.stroke();

    // Polygon connecting active beat hits
    const sortedHits = [...rhythmHits].sort((a, b) => a - b);
    if (sortedHits.length >= 2) {
      rCtx.save();
      rCtx.beginPath();
      sortedHits.forEach((b, idx) => {
        const ang = -Math.PI / 2 + (b / total) * Math.PI * 2;
        const x = cx + Math.cos(ang) * ringR;
        const y = cy + Math.sin(ang) * ringR;
        if (idx === 0) rCtx.moveTo(x, y);
        else rCtx.lineTo(x, y);
      });
      rCtx.closePath();
      rCtx.fillStyle = `${currentRhythm.color}32`;
      rCtx.fill();
      rCtx.shadowColor = currentRhythm.color;
      rCtx.shadowBlur = 14;
      rCtx.strokeStyle = currentRhythm.color;
      rCtx.lineWidth = 2.6;
      rCtx.stroke();
      rCtx.restore();
    }

    // Sweeping clock hand when playing
    if (currentBeat >= 0) {
      const handAng = -Math.PI / 2 + (currentBeat / total) * Math.PI * 2;
      rCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      rCtx.lineWidth = 2.5;
      rCtx.beginPath();
      rCtx.moveTo(cx, cy);
      rCtx.lineTo(cx + Math.cos(handAng) * ringR, cy + Math.sin(handAng) * ringR);
      rCtx.stroke();
    }

    // Center beat count
    rCtx.textAlign = 'center';
    rCtx.textBaseline = 'middle';
    rCtx.fillStyle = '#ffffff';
    rCtx.font = `800 ${Math.round(size * 0.09)}px system-ui, sans-serif`;
    rCtx.fillText(String(total), cx, cy - size * 0.015);
    rCtx.fillStyle = '#94a3b8';
    rCtx.font = `600 ${Math.round(size * 0.028)}px system-ui, sans-serif`;
    rCtx.fillText('拍為一循環', cx, cy + size * 0.05);

    // Beat nodes around circle
    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * ringR;
      const vy = cy + Math.sin(ang) * ringR;
      const isHit = rhythmHits.includes(i);
      const isActive = currentBeat === i;

      if (isHit) {
        rCtx.fillStyle = isActive ? '#ffffff' : currentRhythm.color;
        rCtx.strokeStyle = '#07090f';
        rCtx.lineWidth = 2;
        rCtx.beginPath();
        rCtx.arc(vx, vy, isActive ? 13 : 10, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.stroke();

        rCtx.fillStyle = '#07090f';
        rCtx.font = `800 ${Math.round(size * 0.026)}px system-ui, sans-serif`;
        rCtx.fillText(String(i + 1), vx, vy + 0.5);
      } else {
        rCtx.fillStyle = isActive ? '#ffffff' : 'rgba(148, 163, 184, 0.4)';
        rCtx.beginPath();
        rCtx.arc(vx, vy, isActive ? 6 : 3.5, 0, Math.PI * 2);
        rCtx.fill();
      }

      const lx = cx + Math.cos(ang) * labelR;
      const ly = cy + Math.sin(ang) * labelR;
      rCtx.fillStyle = isActive ? '#ffffff' : isHit ? '#e2e8f0' : 'rgba(148, 163, 184, 0.5)';
      rCtx.font = `600 ${Math.round(size * 0.028)}px system-ui, sans-serif`;
      rCtx.fillText(String(i + 1), lx, ly);
    }
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (activeTab === 'scale') drawScaleCircle(dt);
    else drawRhythmCircle();
  }

  function switchTab(tab) {
    activeTab = tab;
    const isScale = tab === 'scale';
    tabScale.classList.toggle('active', isScale);
    tabRhythm.classList.toggle('active', !isScale);
    tabScale.setAttribute('aria-selected', String(isScale));
    tabRhythm.setAttribute('aria-selected', String(!isScale));

    panelScale.hidden = !isScale;
    panelRhythm.hidden = isScale;
    scaleTopControls.hidden = !isScale;
    rhythmTopControls.hidden = isScale;

    if (isScale) stopRhythm();
    else stopScaleSeq();
    resizeCanvases();
  }

  // Events
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resizeCanvases);

  tabScale.addEventListener('click', () => switchTab('scale'));
  tabRhythm.addEventListener('click', () => switchTab('rhythm'));

  rootSelect.addEventListener('change', () => {
    rootPc = Number(rootSelect.value);
    renderScalePills();
  });

  btnPlayScale.addEventListener('click', () => {
    if (seqMode === 'scale') stopScaleSeq();
    else playScaleSequence('scale');
  });

  btnPlayMelody.addEventListener('click', () => {
    if (seqMode === 'melody') stopScaleSeq();
    else playScaleSequence('melody');
  });

  btnPlayChord.addEventListener('click', playCharacteristicChord);

  btnEditMode.addEventListener('click', () => {
    editMode = !editMode;
    btnEditMode.classList.toggle('active', editMode);
    updateScaleInfo();
  });

  btnPlayRhythm.addEventListener('click', () => {
    if (rhythmPlaying) stopRhythm();
    else startRhythm();
  });

  btnRhythmMelody.addEventListener('click', () => {
    rhythmWithMelody = !rhythmWithMelody;
    btnRhythmMelody.classList.toggle('active', rhythmWithMelody);
    btnRhythmMelody.textContent = rhythmWithMelody ? '🎶 旋律疊加：開' : '🎶 旋律疊加：關';
  });

  bpmSlider.addEventListener('input', () => {
    rhythmBpm = Number(bpmSlider.value);
    bpmVal.textContent = String(rhythmBpm);
    if (rhythmPlaying) startRhythm();
  });

  scaleCanvas.addEventListener('pointerdown', (e) => {
    const rect = scaleCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * size;
    const y = ((e.clientY - rect.top) / rect.height) * size;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const ringR = size * 0.34;

    let bestStep = -1;
    let bestDist = 36;
    const candidates = editMode ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : activeSteps;
    for (const step of candidates) {
      const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * ringR;
      const vy = cy + Math.sin(ang) * ringR;
      const d = Math.hypot(x - vx, y - vy);
      if (d < bestDist) {
        bestDist = d;
        bestStep = step;
      }
    }

    if (bestStep >= 0) {
      if (editMode && bestStep !== 0) {
        const idx = activeSteps.indexOf(bestStep);
        if (idx >= 0) activeSteps.splice(idx, 1);
        else activeSteps.push(bestStep);
        activeSteps.sort((a, b) => a - b);
        updateScaleInfo();
      }
      if (activeSteps.includes(bestStep)) {
        highlightedStep = bestStep;
        playNote(bestStep, 0.7, 0.24);
        renderScalePills();
      }
    }
  });

  rhythmCanvas.addEventListener('pointerdown', (e) => {
    const rect = rhythmCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * size;
    const y = ((e.clientY - rect.top) / rect.height) * size;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const ringR = size * 0.34;

    let bestBeat = -1;
    let bestDist = 34;
    for (let i = 0; i < currentRhythm.total; i++) {
      const ang = -Math.PI / 2 + (i / currentRhythm.total) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * ringR;
      const vy = cy + Math.sin(ang) * ringR;
      const d = Math.hypot(x - vx, y - vy);
      if (d < bestDist) {
        bestDist = d;
        bestBeat = i;
      }
    }

    if (bestBeat >= 0) {
      const idx = rhythmHits.indexOf(bestBeat);
      if (idx >= 0) rhythmHits.splice(idx, 1);
      else {
        rhythmHits.push(bestBeat);
        rhythmHits.sort((a, b) => a - b);
      }
      renderBeatPills();
    }
  });

  window.addEventListener('beforeunload', () => {
    stopScaleSeq();
    stopRhythm();
  });

  // Init
  resizeCanvases();
  buildScaleList();
  buildRhythmList();
  updateScaleInfo();
  updateRhythmInfo();
  requestAnimationFrame(loop);
})();
