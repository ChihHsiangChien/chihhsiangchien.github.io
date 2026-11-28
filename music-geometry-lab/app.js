(() => {
  'use strict';

  // --- Shared Audio Engine ---
  let audioCtx = null;
  let masterFilter = null;
  let masterGain = null;
  let activeVoices = [];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 1750;
      masterFilter.Q.value = 0.7;
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.85;
      masterFilter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playNoteFreq(freq, duration = 0.65, volume = 0.2) {
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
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

  function playSemitone(rootPc, semitone, duration = 0.6, volume = 0.2) {
    const midi = 60 + rootPc + semitone;
    playNoteFreq(440 * Math.pow(2, (midi - 69) / 12), duration, volume);
  }

  function playPercussion(isAccent, isHit) {
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    if (!isHit) {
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

  function stopSustainedVoices(fadeSec = 0.12) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const old = activeVoices;
    activeVoices = [];
    old.forEach(({ osc1, osc2, vGain }) => {
      try {
        vGain.gain.cancelScheduledValues(now);
        vGain.gain.setValueAtTime(vGain.gain.value, now);
        vGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        osc1.stop(now + fadeSec + 0.03);
        osc2.stop(now + fadeSec + 0.03);
      } catch (_) {}
    });
  }

  // --- Data ---
  const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const WORLD_SCALES = [
    { id: 'chahargah', flag: '🇮🇷', country: '伊朗 Iran', region: '中東', title: 'Chahargah', zh: '恰哈爾加調式', steps: [0, 1.5, 4, 5, 7, 8.5, 11], color: '#22d3ee', formula: '1 - d2(1.5) - 3 - 4 - 5 - d6(8.5) - 7', desc: '伊朗波斯傳統音階，第 2 音與第 6 音為四分音（◇），展現獨特的中東微音階張力。', useFlat: true },
    { id: 'phrygian-dom', flag: '🇪🇸', country: '西班牙 Spain', region: '佛朗明哥', title: 'Phrygian Dominant', zh: '弗里吉亞屬調式', steps: [0, 1, 4, 5, 7, 8, 10], color: '#fb7139', formula: '1 - b2 - 3 - 4 - 5 - b6 - b7', desc: '佛朗明哥吉他靈魂調式，b2 與大三度間的增二度跳躍充滿戲劇感。', useFlat: true },
    { id: 'hirajoshi', flag: '🇯🇵', country: '日本 Japan', region: '東亞', title: 'Hirajoshi', zh: '日本平調子', steps: [0, 2, 3, 7, 8], color: '#f472b6', formula: '1 - 2 - b3 - 5 - b6', desc: '日本箏經典五聲音階，充滿禪意與孤寂美感。', useFlat: true },
    { id: 'ryukyu', flag: '🇯🇵', country: '日本沖繩', region: '東亞', title: 'Ryukyu', zh: '琉球音階', steps: [0, 4, 5, 7, 11], color: '#38bdf8', formula: '1 - 3 - 4 - 5 - 7', desc: '沖繩三線民謠音階，明亮且帶有南國海島風情。', useFlat: false },
    { id: 'pentatonic', flag: '🇨🇳', country: '中國 China', region: '東亞', title: 'Major Pentatonic', zh: '宮調式五聲', steps: [0, 2, 4, 7, 9], color: '#34d399', formula: '1 - 2 - 3 - 5 - 6', desc: '避開半音摩擦的勻稱五邊形，溫潤流暢。', useFlat: false },
    { id: 'bhairav', flag: '🇮🇳', country: '印度 India', region: '南亞', title: 'Bhairav Raga', zh: '拜拉夫拉格', steps: [0, 1, 4, 5, 7, 8, 11], color: '#fbbf24', formula: '1 - b2 - 3 - 4 - 5 - b6 - 7', desc: '印度清晨拉格，對稱雙增二度帶來莊嚴冥想張力。', useFlat: true },
    { id: 'pelog', flag: '🇮🇩', country: '印尼 Indonesia', region: '東南亞', title: 'Pelog (5-tone)', zh: '佩洛格（甘美蘭）', steps: [0, 1, 3, 7, 8], color: '#2dd4bf', formula: '1 - b2 - b3 - 5 - b6', desc: '甘美蘭敲擊樂五聲音階，具奇幻異域感。', useFlat: true },
    { id: 'hungarian', flag: '🇭🇺', country: '匈牙利 Hungary', region: '東歐', title: 'Hungarian Minor', zh: '匈牙利小調', steps: [0, 2, 3, 6, 7, 8, 11], color: '#f43f5e', formula: '1 - 2 - b3 - #4 - 5 - b6 - 7', desc: '吉普賽與浪漫派古典樂愛用之雙增二度音階。', useFlat: true },
    { id: 'blues', flag: '🇺🇸', country: '美國 USA', region: '北美・藍調', title: 'Blues Scale', zh: '藍調六聲音階', steps: [0, 3, 5, 6, 7, 10], color: '#60a5fa', formula: '1 - b3 - 4 - b5 - 5 - b7', desc: '加入降五度藍調音（Blue Note），展現爵士搖擺感。', useFlat: true },
    { id: 'major', flag: '🎼', country: '西方古典', region: '歐洲', title: 'Major (Ionian)', zh: '自然大調', steps: [0, 2, 4, 5, 7, 9, 11], color: '#818cf8', formula: '1 - 2 - 3 - 4 - 5 - 6 - 7', desc: '與西非 12 拍鐵鐘節奏幾何同構的七聲音階，陽光穩定。', useFlat: false },
    { id: 'minor', flag: '🎼', country: '西方古典', region: '歐洲', title: 'Natural Minor', zh: '自然小調', steps: [0, 2, 3, 5, 7, 8, 10], color: '#a78bfa', formula: '1 - 2 - b3 - 4 - 5 - b6 - b7', desc: '內斂抒情的小調音階。', useFlat: true },
    { id: 'wholetone', flag: '🇫🇷', country: '法國印象派', region: '歐洲', title: 'Whole Tone', zh: '全音音階', steps: [0, 2, 4, 6, 8, 10], color: '#fde047', formula: '1 - 2 - 3 - #4 - #5 - b7', desc: '完美正六邊形！呈現夢幻漂浮感。', useFlat: false },
  ];

  const WORLD_RHYTHMS = [
    { id: 'sansannana', flag: '🇯🇵', country: '日本 Japan', region: '東亞', title: '三三七拍子', total: 16, bpm: 132, hits: [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14], accents: [0, 4, 8], color: '#fb7185', defaultScaleId: 'hirajoshi', formula: '16 拍（3+休 · 3+休 · 7+休）', desc: '日本應援與祭典經典 16 拍拍手型，預設搭配日本平調子五聲音階。' },
    { id: 'westafrica', flag: '🇬🇭', country: '西非 West Africa', region: '非洲', title: 'Standard Bell (7/12)', total: 12, bpm: 126, hits: [0, 2, 4, 5, 7, 9, 11], accents: [0, 5, 9], color: '#818cf8', defaultScaleId: 'major', formula: '12 拍 7 擊（2-2-1-2-2-2-1）', desc: '幾何上與「西方自然大調」完全同構！加速到音高領域就會聽到大調音色。' },
    { id: 'bossanova', flag: '🇧🇷', country: '巴西 Brazil', region: '南美', title: 'Bossa Nova Clave', total: 16, bpm: 118, hits: [0, 3, 6, 10, 12], accents: [0, 6, 12], color: '#34d399', defaultScaleId: 'major', formula: '16 拍 5 擊（3-3-4-2-4）', desc: '巴薩諾瓦柔和切分骨幹，搭配大調旋律展現慵懶搖曳感。' },
    { id: 'sonclave', flag: '🇨🇺', country: '古巴 Cuba', region: '拉丁美洲', title: 'Son Clave (3-2)', total: 16, bpm: 120, hits: [0, 3, 6, 10, 12], accents: [0, 10], color: '#fb923c', defaultScaleId: 'major', formula: '16 拍 3-2 Clave', desc: '拉丁騷莎與古巴頌樂的心臟，前半 3 擊切分、後半 2 擊穩定回歸。' },
    { id: 'samba', flag: '🇧🇷', country: '巴西 Brazil', region: '南美', title: 'Samba', total: 16, bpm: 128, hits: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], accents: [0, 4, 8, 12], color: '#facc15', defaultScaleId: 'pentatonic', formula: '16 拍嘉年華律動', desc: '森巴嘉年華的高密度切分推進感。' },
    { id: 'aksak', flag: '🇹🇷', country: '土耳其 Turkey', region: '中東／巴爾幹', title: 'Aksak (9/8)', total: 9, bpm: 144, hits: [0, 2, 4, 6, 7], accents: [0, 4, 6], color: '#22d3ee', defaultScaleId: 'chahargah', formula: '9 拍（2+2+2+3）', desc: '標誌性奇數拍「跛行節奏」，預設搭配中東四分音音階。' },
    { id: 'bulerias', flag: '🇪🇸', country: '西班牙 Spain', region: '佛朗明哥', title: 'Flamenco Bulerías', total: 12, bpm: 150, hits: [2, 5, 7, 9, 11], accents: [2, 5, 11], color: '#f43f5e', defaultScaleId: 'phrygian-dom', formula: '12 拍重音（3,6,8,10,12）', desc: '佛朗明哥 12 拍張力循環，預設搭配西班牙弗里吉亞屬調式。' },
    { id: 'rupak', flag: '🇮🇳', country: '印度 India', region: '南亞', title: 'Rupak Tala (7拍)', total: 7, bpm: 116, hits: [0, 3, 5], accents: [0, 3, 5], color: '#38bdf8', defaultScaleId: 'bhairav', formula: '7 拍（3+2+2）', desc: '印度古典音樂七拍塔拉，預設搭配印度拜拉夫拉格。' },
  ];

  const INTERVALS = {
    unison: { name: '純一度 (1:1)', justRatio: [1, 1], semitones: 0, hue: 195, visual: '相位差 90° 時為正圓或橢圓。', sound: '完全融合無拍頻。' },
    octave: { name: '純八度 (2:1)', justRatio: [2, 1], semitones: 12, hue: 210, visual: '經典 8 字形雙環，結構最簡潔。', sound: '高度融合、空靈穩定。' },
    fifth: { name: '純五度 (3:2)', justRatio: [3, 2], semitones: 7, hue: 170, visual: '雙峰對稱交織，節點清晰。', sound: '開闊明亮、具支撐感。' },
    fourth: { name: '純四度 (4:3)', justRatio: [4, 3], semitones: 5, hue: 150, visual: '交錯格狀稍密，對稱性佳。', sound: '平衡、帶懸停張力。' },
    maj3: { name: '大三度 (5:4)', justRatio: [5, 4], semitones: 4, hue: 40, visual: '十二平均律（1.2599）會隨時間緩慢進動旋轉。', sound: '溫暖明朗大調色彩。' },
    min3: { name: '小三度 (6:5)', justRatio: [6, 5], semitones: 3, hue: 265, visual: '折返次數更多，平均律產生輕微律動。', sound: '柔和內斂略帶憂鬱。' },
    tritone: { name: '三全音 (45:32)', justRatio: [45, 32], semitones: 6, hue: 345, visual: '頻率比複雜，形成密集交錯網格。', sound: '強烈不協和與不安張力。' },
  };

  const CHORDS = {
    major: { name: '大三和弦 (Major)', justRatios: [1, 5 / 4, 3 / 2], semitones: [0, 4, 7], hue: 190, visual: '簡單整數比 (4:5:6)，3D 扭結對稱封閉。', sound: '明亮穩定大調色彩。' },
    minor: { name: '小三和弦 (Minor)', justRatios: [1, 6 / 5, 3 / 2], semitones: [0, 3, 7], hue: 255, visual: '比例 10:12:15，扭結較密而內斂。', sound: '柔和深沉小調色彩。' },
    sus4: { name: '掛留四和弦 (Sus4)', justRatios: [1, 4 / 3, 3 / 2], semitones: [0, 5, 7], hue: 160, visual: '比例 6:8:9，呈現懸浮對稱結構。', sound: '開闊懸而未決。' },
    dim: { name: '減三和弦 (Diminished)', justRatios: [1, 6 / 5, 64 / 45], semitones: [0, 3, 6], hue: 345, visual: '含三全音，軌跡呈現密集扭曲。', sound: '緊張戲劇衝突感。' },
    aug: { name: '增三和弦 (Augmented)', justRatios: [1, 5 / 4, 25 / 16], semitones: [0, 4, 8], hue: 35, visual: '對稱擴張但缺乏根音支撐。', sound: '夢幻漂浮神祕感。' },
    dom7: { name: '屬七和弦 (Dom 7th)', justRatios: [1, 5 / 4, 3 / 2, 7 / 4], semitones: [0, 4, 7, 10], hue: 310, visual: '四音在極座標與相空間形成張力花瓣。', sound: '飽滿推動感，渴求解決。' },
  };

  // --- Tabs & Panels ---
  const tabs = ['scale', 'rhythm', 'chord', 'table', 'guide'];
  let activeTab = 'scale';

  function switchTab(tab) {
    activeTab = tab;
    tabs.forEach((t) => {
      document.getElementById(`tab-${t}`).classList.toggle('active', t === tab);
      document.getElementById(`panel-${t}`).hidden = t !== tab;
    });
    if (tab !== 'scale') stopScaleSeq();
    if (tab !== 'rhythm') stopRhythm();
    if (tab !== 'chord') stopChordSound();
    resizeAll();
  }

  tabs.forEach((t) => {
    document.getElementById(`tab-${t}`).addEventListener('click', () => switchTab(t));
  });

  // --- TAB 1: World Scales + Live Lissajous Bridge ---
  const scaleCanvas = document.getElementById('scaleCanvas');
  const sCtx = scaleCanvas.getContext('2d');
  const bridgeCanvas = document.getElementById('bridgeCanvas');
  const bCtx = bridgeCanvas.getContext('2d');
  const bridgeLabel = document.getElementById('bridgeLabel');
  const quickChordsEl = document.getElementById('quickChords');
  const notePillsEl = document.getElementById('notePills');
  const scaleListEl = document.getElementById('scaleList');
  const rootSelect = document.getElementById('rootSelect');
  const btnPlayScale = document.getElementById('btnPlayScale');
  const btnPlayMelody = document.getElementById('btnPlayMelody');
  const btnPlayBridgeChord = document.getElementById('btnPlayBridgeChord');
  const btnScaleEdit = document.getElementById('btnScaleEdit');

  let rootPc = 0;
  let currentScale = WORLD_SCALES[0];
  let activeSteps = [...currentScale.steps];
  let selectedBridgeSteps = [0, activeSteps[2] || 4, activeSteps[4] || 7];
  let scaleEditMode = false;
  let highlightedStep = 0;
  let seqTimer = null;
  let seqMode = null;

  function getNoteName(pcFloat) {
    const wrapped = ((pcFloat % 12) + 12) % 12;
    const baseIdx = Math.floor(wrapped);
    const isHalf = Math.abs(wrapped - baseIdx - 0.5) < 0.1;
    const base = currentScale.useFlat ? NOTE_NAMES_FLAT[baseIdx] : NOTE_NAMES_SHARP[baseIdx];
    return isHalf ? `${base}½#` : base;
  }

  function stopScaleSeq() {
    if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
    seqMode = null;
    btnPlayScale.textContent = '▶️ 演奏音階';
    btnPlayMelody.textContent = '🎶 A/B 旋律對比（大調 vs 本音階）';
  }

  function toggleBridgeStep(step) {
    const i = selectedBridgeSteps.indexOf(step);
    if (i >= 0) {
      if (selectedBridgeSteps.length > 2) {
        selectedBridgeSteps.splice(i, 1);
      }
    } else {
      if (selectedBridgeSteps.length >= 3) {
        selectedBridgeSteps.shift();
      }
      selectedBridgeSteps.push(step);
      selectedBridgeSteps.sort((a, b) => a - b);
    }
    const names = selectedBridgeSteps.map((s) => getNoteName(rootPc + s)).join(' + ');
    bridgeLabel.textContent = `連動和聲利薩茹：${names}（${selectedBridgeSteps.length}音）`;
    renderQuickChords();
  }

  function renderQuickChords() {
    quickChordsEl.innerHTML = '';
    const sorted = [...activeSteps].sort((a, b) => a - b);
    if (sorted.length < 2) return;

    const templates = [
      { label: 'I 主和弦', idxs: [0, 2, 4] },
      { label: 'ii 二級', idxs: [1, 3, 5] },
      { label: 'IV 下屬', idxs: [3, 5, 0] },
      { label: 'V 屬和弦', idxs: [4, 6, 1] },
      { label: 'Sus4', idxs: [0, 3, 4] },
      { label: '1+5 雙音', idxs: [0, 4] },
    ];

    templates.forEach((tpl) => {
      if (tpl.idxs.some((i) => i >= sorted.length)) return;
      const steps = [...new Set(tpl.idxs.map((i) => sorted[i]))].sort((a, b) => a - b);
      if (steps.length < 2) return;
      const noteStr = steps.map((s) => getNoteName(rootPc + s)).join('-');

      const isMatch =
        steps.length === selectedBridgeSteps.length &&
        steps.every((s, idx) => s === selectedBridgeSteps[idx]);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-chord-btn';
      if (isMatch) btn.classList.add('active');
      btn.textContent = `🎹 ${tpl.label} (${noteStr})`;
      btn.addEventListener('click', () => {
        selectedBridgeSteps = [...steps];
        const names = selectedBridgeSteps.map((s) => getNoteName(rootPc + s)).join(' + ');
        bridgeLabel.textContent = `連動和聲利薩茹：${names}（${selectedBridgeSteps.length}音）`;
        renderQuickChords();
        renderScalePills();
        selectedBridgeSteps.forEach((s, i) => setTimeout(() => playSemitone(rootPc, s, 1.1, 0.16), i * 50));
      });
      quickChordsEl.appendChild(btn);
    });
  }

  function renderScalePills() {
    notePillsEl.innerHTML = '';
    const sorted = [...activeSteps].sort((a, b) => a - b);
    sorted.forEach((step, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'note-pill';
      if (highlightedStep === step) btn.classList.add('active');
      if (selectedBridgeSteps.includes(step)) btn.classList.add('selected');
      btn.style.setProperty('--pill-color', currentScale.color);
      const isMicro = Math.abs(step - Math.round(step)) > 0.1;
      btn.textContent = `${selectedBridgeSteps.includes(step) ? '🎹 ' : ''}${idx + 1}. ${getNoteName(rootPc + step)}${isMicro ? ' ◇' : ''}`;
      btn.addEventListener('click', () => {
        highlightedStep = step;
        playSemitone(rootPc, step, 0.7, 0.24);
        toggleBridgeStep(step);
        renderScalePills();
      });
      notePillsEl.appendChild(btn);
    });
  }

  function updateScaleInfo() {
    document.getElementById('scaleFlag').textContent = currentScale.flag;
    document.getElementById('scaleCountry').textContent = `${currentScale.country} ・ ${currentScale.region}`;
    document.getElementById('scaleNameHeader').textContent = `${currentScale.zh} (${currentScale.title})`;
    document.getElementById('scaleInfoTitle').textContent = `${currentScale.flag} ${currentScale.zh} ${currentScale.title}`;
    document.getElementById('scaleInfoInterval').textContent = `音程：${currentScale.formula}`;
    document.getElementById('scaleInfoDesc').textContent = currentScale.desc;
    const names = selectedBridgeSteps.map((s) => getNoteName(rootPc + s)).join(' + ');
    bridgeLabel.textContent = `連動和聲利薩茹：${names}（${selectedBridgeSteps.length}音）`;
    renderQuickChords();
    renderScalePills();
  }

  function buildScaleList() {
    scaleListEl.innerHTML = '';
    WORLD_SCALES.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      if (s.id === currentScale.id) btn.classList.add('active');
      btn.innerHTML = `<strong>${s.flag} ${s.zh}</strong><span>${s.title} · ${s.steps.length}音</span>`;
      btn.addEventListener('click', () => {
        stopScaleSeq();
        currentScale = s;
        activeSteps = [...s.steps];
        selectedBridgeSteps = [activeSteps[0], activeSteps[Math.min(2, activeSteps.length - 1)], activeSteps[Math.min(4, activeSteps.length - 1)]].filter((v, i, a) => a.indexOf(v) === i);
        highlightedStep = 0;
        scaleListEl.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateScaleInfo();
        playScaleSeq('scale');
      });
      scaleListEl.appendChild(btn);
    });
  }

  function playScaleSeq(mode) {
    stopScaleSeq();
    const sorted = [...activeSteps].sort((a, b) => a - b);
    if (!sorted.length) return;
    seqMode = mode;
    if (mode === 'scale') btnPlayScale.textContent = '⏹️ 停止';
    else btnPlayMelody.textContent = '⏹️ 停止對比';

    const contour = [0, 2, 1, 3, 2, 4, 2, 0];

    if (mode === 'scale') {
      const seq = [...sorted, 12];
      let idx = 0;
      function tickScale() {
        if (seqMode !== 'scale' || idx >= seq.length) {
          stopScaleSeq();
          highlightedStep = 0;
          renderScalePills();
          return;
        }
        const step = seq[idx];
        highlightedStep = step % 12;
        playSemitone(rootPc, step, 0.5, 0.22);
        renderScalePills();
        idx++;
        seqTimer = setTimeout(tickScale, 260);
      }
      tickScale();
      return;
    }

    // A/B comparison: Reference Scale (Major, or Minor if Major is selected) vs Current Scale
    const refScale = currentScale.id === 'major'
      ? WORLD_SCALES.find((s) => s.id === 'chahargah')
      : WORLD_SCALES.find((s) => s.id === 'major');
    const refSeq = contour.map((d) => ({ step: refScale.steps[d % refScale.steps.length], phase: 'A' }));
    const curSeq = contour.map((d) => ({ step: sorted[d % sorted.length], phase: 'B' }));
    const combined = [...refSeq, { pause: true }, ...curSeq];

    let idx = 0;
    function tickCompare() {
      if (seqMode !== 'melody' || idx >= combined.length) {
        stopScaleSeq();
        highlightedStep = 0;
        renderScalePills();
        return;
      }
      const item = combined[idx];
      idx++;
      if (item.pause) {
        btnPlayMelody.textContent = `🔊 B：${currentScale.flag} ${currentScale.zh}`;
        seqTimer = setTimeout(tickCompare, 420);
        return;
      }
      btnPlayMelody.textContent = item.phase === 'A'
        ? `🔊 A(基準)：${refScale.flag} ${refScale.zh}`
        : `🔊 B(目前)：${currentScale.flag} ${currentScale.zh}`;
      highlightedStep = item.step % 12;
      playSemitone(rootPc, item.step, 0.45, 0.22);
      renderScalePills();
      seqTimer = setTimeout(tickCompare, 260);
    }
    tickCompare();
  }

  // --- TAB 2: World Rhythms + Pitch-Time Isomorphism ---
  const rhythmCanvas = document.getElementById('rhythmCanvas');
  const rCtx = rhythmCanvas.getContext('2d');
  const beatPillsEl = document.getElementById('beatPills');
  const rhythmListEl = document.getElementById('rhythmList');
  const btnPlayRhythm = document.getElementById('btnPlayRhythm');
  const btnRhythmMelody = document.getElementById('btnRhythmMelody');
  const rhythmScaleSelect = document.getElementById('rhythmScaleSelect');
  const bpmSlider = document.getElementById('bpmSlider');
  const bpmVal = document.getElementById('bpmVal');

  let currentRhythm = WORLD_RHYTHMS[0];
  let rhythmScale = WORLD_SCALES.find((s) => s.id === currentRhythm.defaultScaleId) || WORLD_SCALES[0];
  let rhythmHits = [...currentRhythm.hits];
  let rhythmAccents = [...currentRhythm.accents];
  let rhythmPlaying = false;
  let rhythmWithMelody = true;
  let rhythmBpm = currentRhythm.bpm;
  let currentBeat = -1;
  let rhythmTimer = null;
  let melodyIdx = 0;

  function stopRhythm() {
    if (rhythmTimer) { clearInterval(rhythmTimer); rhythmTimer = null; }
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
      if (!rhythmHits.includes(i)) btn.classList.add('dim');
      if (currentBeat === i) btn.classList.add('active');
      btn.style.setProperty('--pill-color', currentRhythm.color);
      btn.textContent = String(i + 1);
      btn.addEventListener('click', () => {
        const idx = rhythmHits.indexOf(i);
        if (idx >= 0) rhythmHits.splice(idx, 1);
        else { rhythmHits.push(i); rhythmHits.sort((a, b) => a - b); }
        renderBeatPills();
      });
      beatPillsEl.appendChild(btn);
    }
  }

  function updateRhythmInfo() {
    document.getElementById('rhythmFlag').textContent = currentRhythm.flag;
    document.getElementById('rhythmCountry').textContent = `${currentRhythm.country} ・ ${currentRhythm.region}`;
    document.getElementById('rhythmNameHeader').textContent = `${currentRhythm.title} × ${rhythmScale.zh}`;
    document.getElementById('rhythmTag').textContent = `${currentRhythm.total} 拍循環`;
    document.getElementById('rhythmInfoTitle').textContent = `${currentRhythm.flag} ${currentRhythm.title}`;
    document.getElementById('rhythmInfoFormula').textContent = `拍型：${currentRhythm.formula} ｜ 音階：${rhythmScale.flag} ${rhythmScale.zh}`;
    document.getElementById('rhythmInfoDesc').textContent = currentRhythm.desc;
    rhythmScaleSelect.value = rhythmScale.id;
    bpmSlider.value = String(rhythmBpm);
    bpmVal.textContent = String(rhythmBpm);
    renderBeatPills();
  }

  function buildRhythmScaleSelect() {
    rhythmScaleSelect.innerHTML = '';
    WORLD_SCALES.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `音階：${s.flag} ${s.zh}`;
      rhythmScaleSelect.appendChild(opt);
    });
    rhythmScaleSelect.value = rhythmScale.id;
  }

  function buildRhythmList() {
    rhythmListEl.innerHTML = '';
    WORLD_RHYTHMS.forEach((r) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      if (r.id === currentRhythm.id) btn.classList.add('active');
      btn.innerHTML = `<strong>${r.flag} ${r.title}</strong><span>${r.total} 拍 · ${r.bpm} BPM</span>`;
      btn.addEventListener('click', () => {
        const was = rhythmPlaying;
        stopRhythm();
        currentRhythm = r;
        rhythmHits = [...r.hits];
        rhythmAccents = [...r.accents];
        rhythmBpm = r.bpm;
        rhythmScale = WORLD_SCALES.find((s) => s.id === r.defaultScaleId) || WORLD_SCALES[0];
        rhythmListEl.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateRhythmInfo();
        if (was) startRhythm();
      });
      rhythmListEl.appendChild(btn);
    });
  }

  function startRhythm() {
    stopRhythm();
    rhythmPlaying = true;
    melodyIdx = 0;
    btnPlayRhythm.textContent = '⏹️ 停止節奏';
    const stepMs = (60 / rhythmBpm / 2) * 1000;
    const motif = [0, 2, 4, 2, 3, 1, 4, 0];
    const stepFn = () => {
      currentBeat = (currentBeat + 1) % currentRhythm.total;
      const isHit = rhythmHits.includes(currentBeat);
      const isAcc = rhythmAccents.includes(currentBeat);
      playPercussion(isAcc, isHit);
      if (isHit && rhythmWithMelody) {
        const steps = rhythmScale.steps;
        const deg = isAcc ? 0 : motif[melodyIdx % motif.length];
        const note = steps[deg % steps.length];
        playSemitone(rootPc, note, 0.28, isAcc ? 0.18 : 0.12);
        melodyIdx++;
      }
      renderBeatPills();
    };
    stepFn();
    rhythmTimer = setInterval(stepFn, stepMs);
  }

  // --- TAB 3: Chord Lissajous Lab ---
  const chordCanvas = document.getElementById('chordCanvas');
  const cCtx = chordCanvas.getContext('2d');
  const chordHud = document.getElementById('chordHud');
  const btnChordSound = document.getElementById('btnChordSound');
  const btnTuning = document.getElementById('btnTuning');
  const subIntervalBtn = document.getElementById('submode-interval');
  const subChordBtn = document.getElementById('submode-chord');
  const intervalControls = document.getElementById('intervalControls');
  const chordControls = document.getElementById('chordControls');
  const chordPhaseSlider = document.getElementById('chordPhaseSlider');
  const lblChordPhase = document.getElementById('lblChordPhase');

  let chordSubMode = 'interval';
  let tuning = 'just';
  let curInterval = 'fifth';
  let curChord = 'major';
  let curRoute = '3d';
  let chordPhaseDeg = 90;
  let chordSoundOn = false;
  let yaw = 0.55;
  let pitch = 0.35;
  let chordDragging = false;
  let chordDragId = null;
  let lastCx = 0;
  let lastCy = 0;

  function getChordRatios() {
    if (chordSubMode === 'interval') {
      const info = INTERVALS[curInterval];
      return tuning === 'just' ? [1, info.justRatio[0] / info.justRatio[1]] : [1, Math.pow(2, info.semitones / 12)];
    }
    const info = CHORDS[curChord];
    return tuning === 'just' ? info.justRatios : info.semitones.map((s) => Math.pow(2, s / 12));
  }

  function stopChordSound() {
    stopSustainedVoices(0.14);
    chordSoundOn = false;
    btnChordSound.classList.remove('playing');
    btnChordSound.textContent = '🔊 試聽和聲';
  }

  function startOrUpdateChordSound() {
    if (!chordSoundOn) return;
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;
    stopSustainedVoices(0.08);
    const ratios = getChordRatios();
    const now = ctxAudio.currentTime;
    const amp = 0.22 / Math.sqrt(ratios.length);
    ratios.forEach((r, idx) => {
      const freq = 261.63 * r;
      const onset = now + idx * 0.045;
      const osc1 = ctxAudio.createOscillator();
      const osc2 = ctxAudio.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, onset);
      osc2.frequency.setValueAtTime(freq * 2, onset);
      const h2 = ctxAudio.createGain();
      h2.gain.setValueAtTime(0.14, onset);
      h2.gain.exponentialRampToValueAtTime(0.04, onset + 1.2);
      const vGain = ctxAudio.createGain();
      vGain.gain.setValueAtTime(0.0001, onset);
      vGain.gain.linearRampToValueAtTime(amp, onset + 0.04);
      vGain.gain.exponentialRampToValueAtTime(amp * 0.62, onset + 0.9);
      osc1.connect(vGain);
      osc2.connect(h2);
      h2.connect(vGain);
      vGain.connect(masterFilter);
      osc1.start(onset);
      osc2.start(onset);
      activeVoices.push({ osc1, osc2, vGain });
    });
  }

  function updateChordInfo() {
    const tLabel = tuning === 'just' ? '純律' : '十二平均律';
    if (chordSubMode === 'interval') {
      const info = INTERVALS[curInterval];
      chordHud.textContent = `${info.name} ｜ ${tLabel}`;
      document.getElementById('chordInfoTitle').textContent = info.name;
      document.getElementById('chordInfoRatio').textContent = `純律比：${(info.justRatio[0] / info.justRatio[1]).toFixed(4)} ｜ 平均律：${Math.pow(2, info.semitones / 12).toFixed(4)}`;
      document.getElementById('chordInfoVisual').textContent = `圖形：${info.visual}`;
      document.getElementById('chordInfoSound').textContent = `聽感：${info.sound}`;
    } else {
      const info = CHORDS[curChord];
      chordHud.textContent = `${info.name} ｜ ${tLabel}`;
      document.getElementById('chordInfoTitle').textContent = info.name;
      document.getElementById('chordInfoRatio').textContent = `比例：${getChordRatios().map((r) => r.toFixed(3)).join(' : ')}`;
      document.getElementById('chordInfoVisual').textContent = `圖形：${info.visual}`;
      document.getElementById('chordInfoSound').textContent = `聽感：${info.sound}`;
    }
  }

  // --- TAB 4: 8x8 Table ---
  const tableCanvas = document.getElementById('tableCanvas');
  const tCtx = tableCanvas.getContext('2d');
  let tableGridSize = 8;
  let tablePhaseDeg = 0;
  let tableSpeed = 1.0;
  let tablePaused = false;
  let tableGuides = true;
  let tableLines = true;
  let tableTime = 0;
  let tableSelected = null;

  // --- Canvas Sizing & Drawing Helpers ---
  const sizes = { scale: 360, bridge: 360, rhythm: 420, chordW: 600, chordH: 450, table: 520 };

  function resizeOneSquare(canvas, ctx, key) {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const s = Math.max(200, Math.floor(rect.width));
    sizes[key] = s;
    canvas.width = Math.floor(s * dpr);
    canvas.height = Math.floor(s * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resizeAll() {
    if (activeTab === 'scale') {
      resizeOneSquare(scaleCanvas, sCtx, 'scale');
      resizeOneSquare(bridgeCanvas, bCtx, 'bridge');
    } else if (activeTab === 'rhythm') {
      resizeOneSquare(rhythmCanvas, rCtx, 'rhythm');
    } else if (activeTab === 'chord') {
      const rect = chordCanvas.parentElement.getBoundingClientRect();
      if (rect.width) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizes.chordW = Math.max(280, Math.floor(rect.width));
        sizes.chordH = Math.max(220, Math.floor(rect.height));
        chordCanvas.width = Math.floor(sizes.chordW * dpr);
        chordCanvas.height = Math.floor(sizes.chordH * dpr);
        cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    } else if (activeTab === 'table') {
      resizeOneSquare(tableCanvas, tCtx, 'table');
    }
  }

  function strokeGlowing(ctx, pts, baseHue, lw = 2.1) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const chunk = 24;
    for (let i = 0; i < pts.length - 1; i += chunk) {
      const end = Math.min(pts.length - 1, i + chunk);
      const frac = i / (pts.length - 1);
      const hue = (baseHue + frac * 100) % 360;
      const alpha = 0.25 + 0.75 * Math.pow(frac, 0.7);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      for (let j = i + 1; j <= end; j++) ctx.lineTo(pts[j].x, pts[j].y);
      ctx.strokeStyle = `hsla(${hue}, 92%, 62%, ${alpha * 0.24})`;
      ctx.lineWidth = lw * 3.2;
      ctx.stroke();
      ctx.strokeStyle = `hsla(${hue}, 95%, 74%, ${alpha})`;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  let simTime = 0;
  let lastTs = 0;

  function drawScaleAndBridge() {
    const S = sizes.scale;
    const cx = S * 0.5;
    const cy = S * 0.5;
    const r = S * 0.34;
    const lr = S * 0.43;
    sCtx.clearRect(0, 0, S, S);

    sCtx.strokeStyle = 'rgba(255,255,255,0.16)';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.arc(cx, cy, r, 0, Math.PI * 2);
    sCtx.stroke();

    const sorted = [...activeSteps].sort((a, b) => a - b);
    if (sorted.length >= 2) {
      sCtx.save();
      sCtx.beginPath();
      sorted.forEach((step, idx) => {
        const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (idx === 0) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      });
      sCtx.closePath();
      sCtx.fillStyle = `${currentScale.color}32`;
      sCtx.fill();
      sCtx.shadowColor = currentScale.color;
      sCtx.shadowBlur = 14;
      sCtx.strokeStyle = currentScale.color;
      sCtx.lineWidth = 2.6;
      sCtx.stroke();
      sCtx.restore();
    }

    // Draw inner glowing gold chord triangle/line connecting selected 2-3 chord notes!
    if (selectedBridgeSteps.length >= 2) {
      sCtx.save();
      sCtx.beginPath();
      selectedBridgeSteps.forEach((step, idx) => {
        const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (idx === 0) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      });
      if (selectedBridgeSteps.length >= 3) sCtx.closePath();
      sCtx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      if (selectedBridgeSteps.length >= 3) sCtx.fill();
      sCtx.strokeStyle = '#fde047';
      sCtx.shadowColor = '#fde047';
      sCtx.shadowBlur = 10;
      sCtx.lineWidth = 2.4;
      sCtx.setLineDash([6, 4]);
      sCtx.stroke();
      sCtx.restore();
    }

    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillStyle = '#fff';
    sCtx.font = `800 ${Math.round(S * 0.08)}px sans-serif`;
    sCtx.fillText(`${sorted.length}`, cx, cy - S * 0.015);
    sCtx.fillStyle = '#94a3b8';
    sCtx.font = `600 ${Math.round(S * 0.032)}px sans-serif`;
    sCtx.fillText('個組成音', cx, cy + S * 0.05);

    sorted.forEach((step, idx) => {
      const ang = -Math.PI / 2 + (step / 12) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * r;
      const vy = cy + Math.sin(ang) * r;
      const isMicro = Math.abs(step - Math.round(step)) > 0.1;
      const isSel = selectedBridgeSteps.includes(step);
      const isHi = highlightedStep === step;

      sCtx.save();
      if (isSel) {
        sCtx.strokeStyle = '#fde047';
        sCtx.lineWidth = 3;
        sCtx.beginPath();
        sCtx.arc(vx, vy, 15, 0, Math.PI * 2);
        sCtx.stroke();
      }
      sCtx.fillStyle = isHi ? '#ffffff' : currentScale.color;
      sCtx.strokeStyle = isSel ? '#fde047' : '#07090f';
      sCtx.lineWidth = isSel ? 2.5 : 1.5;
      if (isMicro) {
        sCtx.translate(vx, vy);
        sCtx.rotate(Math.PI / 4);
        sCtx.fillRect(-8, -8, 16, 16);
        sCtx.strokeRect(-8, -8, 16, 16);
      } else {
        sCtx.beginPath();
        sCtx.arc(vx, vy, isHi ? 11 : 9, 0, Math.PI * 2);
        sCtx.fill();
        sCtx.stroke();
      }
      sCtx.restore();

      sCtx.fillStyle = '#07090f';
      sCtx.font = `800 ${Math.round(S * 0.028)}px sans-serif`;
      sCtx.fillText(String(idx + 1), vx, vy + 0.5);

      sCtx.fillStyle = isSel ? '#ffffff' : '#cbd5e1';
      sCtx.font = `700 ${Math.round(S * 0.034)}px sans-serif`;
      sCtx.fillText(getNoteName(rootPc + step), cx + Math.cos(ang) * lr, cy + Math.sin(ang) * lr);
    });

    // Bridge Lissajous Canvas
    const B = sizes.bridge;
    bCtx.fillStyle = '#04070e';
    bCtx.fillRect(0, 0, B, B);
    const ratios = selectedBridgeSteps.map((s) => Math.pow(2, s / 12));
    const amp = B * 0.36;
    const pts = [];
    const cosY = Math.cos(simTime * 0.45);
    const sinY = Math.sin(simTime * 0.45);
    for (let i = 0; i <= 1000; i++) {
      const t = simTime + (i / 1000) * Math.PI * 24;
      if (ratios.length <= 2) {
        const f1 = ratios[0] || 1;
        const f2 = ratios[1] || 1.5;
        pts.push({ x: B * 0.5 + amp * Math.sin(f2 * t + Math.PI / 2), y: B * 0.5 + amp * Math.sin(f1 * t) });
      } else {
        const x0 = Math.sin(ratios[0] * t + Math.PI / 2);
        const y0 = Math.sin(ratios[1] * t);
        const z0 = Math.sin(ratios[2] * t);
        const x1 = x0 * cosY - z0 * sinY;
        pts.push({ x: B * 0.5 + x1 * amp, y: B * 0.5 + y0 * amp });
      }
    }
    strokeGlowing(bCtx, pts, 195, 2.0);
  }

  function drawRhythm() {
    const R = sizes.rhythm;
    const cx = R * 0.5;
    const cy = R * 0.5;
    const ringR = R * 0.34;
    const total = currentRhythm.total;
    rCtx.clearRect(0, 0, R, R);

    rCtx.strokeStyle = 'rgba(255,255,255,0.16)';
    rCtx.lineWidth = 1.5;
    rCtx.beginPath();
    rCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
    rCtx.stroke();

    const sorted = [...rhythmHits].sort((a, b) => a - b);
    if (sorted.length >= 2) {
      rCtx.save();
      rCtx.beginPath();
      sorted.forEach((b, idx) => {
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

    if (currentBeat >= 0) {
      const ang = -Math.PI / 2 + (currentBeat / total) * Math.PI * 2;
      rCtx.strokeStyle = '#ffffff';
      rCtx.lineWidth = 2.4;
      rCtx.beginPath();
      rCtx.moveTo(cx, cy);
      rCtx.lineTo(cx + Math.cos(ang) * ringR, cy + Math.sin(ang) * ringR);
      rCtx.stroke();
    }

    rCtx.textAlign = 'center';
    rCtx.textBaseline = 'middle';
    rCtx.fillStyle = '#fff';
    rCtx.font = `800 ${Math.round(R * 0.09)}px sans-serif`;
    rCtx.fillText(String(total), cx, cy - R * 0.015);
    rCtx.fillStyle = '#94a3b8';
    rCtx.font = `600 ${Math.round(R * 0.03)}px sans-serif`;
    rCtx.fillText('拍循環', cx, cy + R * 0.05);

    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const vx = cx + Math.cos(ang) * ringR;
      const vy = cy + Math.sin(ang) * ringR;
      const isHit = rhythmHits.includes(i);
      const isAct = currentBeat === i;
      if (isHit) {
        rCtx.fillStyle = isAct ? '#fff' : currentRhythm.color;
        rCtx.beginPath();
        rCtx.arc(vx, vy, isAct ? 12 : 9.5, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.fillStyle = '#07090f';
        rCtx.font = `800 ${Math.round(R * 0.026)}px sans-serif`;
        rCtx.fillText(String(i + 1), vx, vy + 0.5);
      } else {
        rCtx.fillStyle = isAct ? '#fff' : 'rgba(148,163,184,0.4)';
        rCtx.beginPath();
        rCtx.arc(vx, vy, isAct ? 6 : 3.5, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  function drawChordLab() {
    const W = sizes.chordW;
    const H = sizes.chordH;
    cCtx.fillStyle = '#04070e';
    cCtx.fillRect(0, 0, W, H);
    const ratios = getChordRatios();
    const phi = (chordPhaseDeg * Math.PI) / 180;
    const cx = W * 0.5;
    const cy = H * 0.5;
    const scale = Math.min(W, H) * 0.36;
    const pts = [];

    if (chordSubMode === 'interval') {
      for (let i = 0; i <= 1400; i++) {
        const t = simTime + (i / 1400) * Math.PI * 32;
        pts.push({ x: cx + scale * Math.sin(ratios[1] * t + phi), y: cy + scale * Math.sin(ratios[0] * t) });
      }
      strokeGlowing(cCtx, pts, INTERVALS[curInterval].hue, 2.2);
    } else if (curRoute === '3d') {
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      for (let i = 0; i <= 1400; i++) {
        const t = simTime + (i / 1400) * Math.PI * 28;
        const x0 = Math.sin(ratios[0] * t + phi), y0 = Math.sin((ratios[1] || 1) * t), z0 = Math.sin((ratios[2] || 1) * t + phi * 0.5);
        const x1 = x0 * cosY - z0 * sinY, z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosP - z1 * sinP, z2 = y0 * sinP + z1 * cosP;
        const persp = 2.8 / (2.8 - z2 * 0.55);
        pts.push({ x: cx + x1 * scale * persp, y: cy + y2 * scale * persp });
      }
      strokeGlowing(cCtx, pts, CHORDS[curChord].hue, 2.1);
    } else if (curRoute === 'pairs') {
      const pw = W / 3;
      const amp = Math.min(pw * 0.38, H * 0.28);
      [[ratios[1] || 1, ratios[0], 195], [ratios[2] || 1, ratios[0], 150], [ratios[2] || 1, ratios[1] || 1, 330]].forEach(([fx, fy, hue], idx) => {
        const pPts = [];
        for (let i = 0; i <= 600; i++) {
          const t = simTime + (i / 600) * Math.PI * 24;
          pPts.push({ x: pw * (idx + 0.5) + amp * Math.sin(fx * t + phi), y: cy + amp * Math.sin(fy * t) });
        }
        strokeGlowing(cCtx, pPts, hue, 1.8);
      });
    } else if (curRoute === 'phase') {
      for (let i = 0; i <= 1300; i++) {
        const t = simTime + (i / 1300) * Math.PI * 28;
        let s = 0, ds = 0;
        ratios.forEach((f) => { s += Math.sin(f * t); ds += f * Math.cos(f * t); });
        pts.push({ x: cx + (s / ratios.length) * scale, y: cy + (ds / (ratios.length * 1.4)) * scale });
      }
      strokeGlowing(cCtx, pts, CHORDS[curChord].hue, 2.1);
    } else {
      for (let i = 0; i <= 1300; i++) {
        const th = simTime + (i / 1300) * Math.PI * 28;
        let mod = 0;
        for (let k = 1; k < ratios.length; k++) mod += Math.cos(ratios[k] * th + phi * 0.5);
        const r = scale * (0.52 + 0.45 * (mod / Math.max(1, ratios.length - 1)));
        pts.push({ x: cx + r * Math.cos(th), y: cy + r * Math.sin(th) });
      }
      strokeGlowing(cCtx, pts, CHORDS[curChord].hue, 2.1);
    }
  }

  function drawTable() {
    const S = sizes.table;
    tCtx.fillStyle = '#04070e';
    tCtx.fillRect(0, 0, S, S);
    const cell = S / tableGridSize;
    const rad = cell * 0.36;
    const pRad = (tablePhaseDeg * Math.PI) / 180;

    if (tableSelected) {
      tCtx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      tCtx.fillRect(tableSelected.col * cell, tableSelected.row * cell, cell, cell);
    }

    if (tableGuides) {
      tCtx.save();
      tCtx.strokeStyle = 'rgba(255,255,255,0.12)';
      tCtx.setLineDash([4, 4]);
      for (let c = 1; c < tableGridSize; c++) {
        const px = (c + 0.5) * cell + rad * Math.cos(c * tableTime + pRad);
        tCtx.beginPath(); tCtx.moveTo(px, cell * 0.5); tCtx.lineTo(px, S); tCtx.stroke();
      }
      for (let r = 1; r < tableGridSize; r++) {
        const py = (r + 0.5) * cell + rad * Math.sin(r * tableTime);
        tCtx.beginPath(); tCtx.moveTo(cell * 0.5, py); tCtx.lineTo(S, py); tCtx.stroke();
      }
      tCtx.restore();
    }

    for (let c = 1; c < tableGridSize; c++) {
      const cx = (c + 0.5) * cell, cy = 0.5 * cell;
      tCtx.strokeStyle = `hsl(${c * 36}, 85%, 60%)`;
      tCtx.beginPath(); tCtx.arc(cx, cy, rad, 0, Math.PI * 2); tCtx.stroke();
    }
    for (let r = 1; r < tableGridSize; r++) {
      const cx = 0.5 * cell, cy = (r + 0.5) * cell;
      tCtx.strokeStyle = `hsl(${r * 36}, 85%, 60%)`;
      tCtx.beginPath(); tCtx.arc(cx, cy, rad, 0, Math.PI * 2); tCtx.stroke();
    }
    for (let r = 1; r < tableGridSize; r++) {
      for (let c = 1; c < tableGridSize; c++) {
        const cx = (c + 0.5) * cell, cy = (r + 0.5) * cell;
        if (tableLines) {
          tCtx.beginPath();
          for (let i = 0; i <= 180; i++) {
            const t = (i / 180) * Math.PI * 2;
            const px = cx + rad * Math.cos(c * t + pRad);
            const py = cy + rad * Math.sin(r * t);
            if (i === 0) tCtx.moveTo(px, py);
            else tCtx.lineTo(px, py);
          }
          tCtx.strokeStyle = `hsl(${(c + r) * 26}, 82%, 60%)`;
          tCtx.lineWidth = 1.4;
          tCtx.stroke();
        }
        tCtx.fillStyle = '#fff';
        tCtx.beginPath();
        tCtx.arc(cx + rad * Math.cos(c * tableTime + pRad), cy + rad * Math.sin(r * tableTime), 3, 0, Math.PI * 2);
        tCtx.fill();
      }
    }
  }

  function mainLoop(ts) {
    requestAnimationFrame(mainLoop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    simTime += dt * 0.45;
    if (!chordDragging && curRoute === '3d') yaw += dt * 0.35;
    if (!tablePaused) tableTime = (tableTime + dt * 1.15 * tableSpeed) % (Math.PI * 2);

    if (activeTab === 'scale') drawScaleAndBridge();
    else if (activeTab === 'rhythm') drawRhythm();
    else if (activeTab === 'chord') drawChordLab();
    else if (activeTab === 'table') drawTable();
  }

  // --- Wire Events ---
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resizeAll);

  rootSelect.addEventListener('change', () => { rootPc = Number(rootSelect.value); updateScaleInfo(); });
  btnPlayScale.addEventListener('click', () => (seqMode === 'scale' ? stopScaleSeq() : playScaleSeq('scale')));
  btnPlayMelody.addEventListener('click', () => (seqMode === 'melody' ? stopScaleSeq() : playScaleSeq('melody')));
  btnPlayBridgeChord.addEventListener('click', () => {
    selectedBridgeSteps.forEach((s, i) => setTimeout(() => playSemitone(rootPc, s, 1.1, 0.16), i * 50));
  });
  btnScaleEdit.addEventListener('click', () => {
    scaleEditMode = !scaleEditMode;
    btnScaleEdit.classList.toggle('active', scaleEditMode);
  });

  btnPlayRhythm.addEventListener('click', () => (rhythmPlaying ? stopRhythm() : startRhythm()));
  btnRhythmMelody.addEventListener('click', () => {
    rhythmWithMelody = !rhythmWithMelody;
    btnRhythmMelody.classList.toggle('active', rhythmWithMelody);
    btnRhythmMelody.textContent = rhythmWithMelody ? '🎶 疊加旋律：開' : '🎶 疊加旋律：關';
  });
  rhythmScaleSelect.addEventListener('change', () => {
    const found = WORLD_SCALES.find((s) => s.id === rhythmScaleSelect.value);
    if (found) {
      rhythmScale = found;
      updateRhythmInfo();
    }
  });
  bpmSlider.addEventListener('input', () => {
    rhythmBpm = Number(bpmSlider.value);
    bpmVal.textContent = String(rhythmBpm);
    if (rhythmPlaying) startRhythm();
  });

  btnChordSound.addEventListener('click', () => {
    if (chordSoundOn) stopChordSound();
    else {
      chordSoundOn = true;
      btnChordSound.classList.add('playing');
      btnChordSound.textContent = '🔇 停止聲音';
      startOrUpdateChordSound();
    }
  });
  btnTuning.addEventListener('click', () => {
    tuning = tuning === 'just' ? 'et' : 'just';
    btnTuning.textContent = tuning === 'just' ? '🎼 純律 (整數比)' : '🎹 十二平均律 (進動)';
    updateChordInfo();
    startOrUpdateChordSound();
  });
  subIntervalBtn.addEventListener('click', () => {
    chordSubMode = 'interval';
    subIntervalBtn.classList.add('active');
    subChordBtn.classList.remove('active');
    intervalControls.hidden = false;
    chordControls.hidden = true;
    updateChordInfo();
    startOrUpdateChordSound();
  });
  subChordBtn.addEventListener('click', () => {
    chordSubMode = 'chord';
    subChordBtn.classList.add('active');
    subIntervalBtn.classList.remove('active');
    intervalControls.hidden = true;
    chordControls.hidden = false;
    updateChordInfo();
    startOrUpdateChordSound();
  });

  document.querySelectorAll('#intervalGrid .preset-chip').forEach((b) => b.addEventListener('click', () => {
    curInterval = b.dataset.interval;
    document.querySelectorAll('#intervalGrid .preset-chip').forEach((x) => x.classList.toggle('active', x === b));
    updateChordInfo();
    startOrUpdateChordSound();
  }));
  document.querySelectorAll('#chordGrid .preset-chip').forEach((b) => b.addEventListener('click', () => {
    curChord = b.dataset.chord;
    document.querySelectorAll('#chordGrid .preset-chip').forEach((x) => x.classList.toggle('active', x === b));
    updateChordInfo();
    startOrUpdateChordSound();
  }));
  document.querySelectorAll('#routeGrid .route-chip').forEach((b) => b.addEventListener('click', () => {
    curRoute = b.dataset.route;
    document.querySelectorAll('#routeGrid .route-chip').forEach((x) => x.classList.toggle('active', x === b));
  }));
  chordPhaseSlider.addEventListener('input', () => {
    chordPhaseDeg = Number(chordPhaseSlider.value);
    lblChordPhase.textContent = `${chordPhaseDeg}°`;
  });

  chordCanvas.addEventListener('pointerdown', (e) => {
    if (chordSubMode !== 'chord' || curRoute !== '3d') return;
    chordDragging = true;
    chordDragId = e.pointerId;
    lastCx = e.clientX;
    lastCy = e.clientY;
    chordCanvas.setPointerCapture(e.pointerId);
  });
  chordCanvas.addEventListener('pointermove', (e) => {
    if (!chordDragging || e.pointerId !== chordDragId) return;
    yaw += (e.clientX - lastCx) * 0.01;
    pitch = Math.max(-1.4, Math.min(1.4, pitch + (e.clientY - lastCy) * 0.01));
    lastCx = e.clientX;
    lastCy = e.clientY;
  });
  const endDrag = (e) => { if (e.pointerId === chordDragId) chordDragging = false; };
  chordCanvas.addEventListener('pointerup', endDrag);
  chordCanvas.addEventListener('pointercancel', endDrag);

  scaleCanvas.addEventListener('pointerdown', (e) => {
    const rect = scaleCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * sizes.scale;
    const y = ((e.clientY - rect.top) / rect.height) * sizes.scale;
    const cx = sizes.scale * 0.5, cy = sizes.scale * 0.5, r = sizes.scale * 0.34;
    let best = -1, bestD = 34;
    const cands = scaleEditMode ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : activeSteps;
    for (const st of cands) {
      const ang = -Math.PI / 2 + (st / 12) * Math.PI * 2;
      const d = Math.hypot(x - (cx + Math.cos(ang) * r), y - (cy + Math.sin(ang) * r));
      if (d < bestD) { bestD = d; best = st; }
    }
    if (best >= 0) {
      if (scaleEditMode && best !== 0) {
        const idx = activeSteps.indexOf(best);
        if (idx >= 0) activeSteps.splice(idx, 1);
        else { activeSteps.push(best); activeSteps.sort((a, b) => a - b); }
        updateScaleInfo();
      }
      if (activeSteps.includes(best)) {
        highlightedStep = best;
        playSemitone(rootPc, best, 0.7, 0.24);
        if (!scaleEditMode) {
          toggleBridgeStep(best);
        }
        renderScalePills();
      }
    }
  });

  rhythmCanvas.addEventListener('pointerdown', (e) => {
    const rect = rhythmCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * sizes.rhythm;
    const y = ((e.clientY - rect.top) / rect.height) * sizes.rhythm;
    const cx = sizes.rhythm * 0.5, cy = sizes.rhythm * 0.5, r = sizes.rhythm * 0.34;
    let best = -1, bestD = 32;
    for (let i = 0; i < currentRhythm.total; i++) {
      const ang = -Math.PI / 2 + (i / currentRhythm.total) * Math.PI * 2;
      const d = Math.hypot(x - (cx + Math.cos(ang) * r), y - (cy + Math.sin(ang) * r));
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best >= 0) {
      const idx = rhythmHits.indexOf(best);
      if (idx >= 0) rhythmHits.splice(idx, 1);
      else { rhythmHits.push(best); rhythmHits.sort((a, b) => a - b); }
      renderBeatPills();
    }
  });

  tableCanvas.addEventListener('pointerdown', (e) => {
    const rect = tableCanvas.getBoundingClientRect();
    const cell = rect.width / tableGridSize;
    const col = Math.floor((e.clientX - rect.left) / cell);
    const row = Math.floor((e.clientY - rect.top) / cell);
    if (row > 0 && col > 0 && row < tableGridSize && col < tableGridSize) {
      tableSelected = { row, col };
      document.getElementById('cellInfo').textContent = `x = cos(${col}t + ${tablePhaseDeg}°), y = sin(${row}t) · 頻率比 ${col}:${row}`;
    }
  });
  document.getElementById('sizeSlider').addEventListener('input', (e) => {
    tableGridSize = Number(e.target.value);
    document.getElementById('lblSize').textContent = `${tableGridSize}×${tableGridSize}`;
    tableSelected = null;
  });
  document.getElementById('tablePhaseSlider').addEventListener('input', (e) => {
    tablePhaseDeg = Number(e.target.value);
    document.getElementById('lblTablePhase').textContent = `${tablePhaseDeg}°`;
  });
  document.getElementById('tableSpeedSlider').addEventListener('input', (e) => {
    tableSpeed = Number(e.target.value);
    document.getElementById('lblTableSpeed').textContent = `${tableSpeed.toFixed(1)}x`;
  });
  document.getElementById('btnTablePause').addEventListener('click', (e) => {
    tablePaused = !tablePaused;
    e.currentTarget.textContent = tablePaused ? '▶ 繼續' : '⏸ 暫停';
  });
  document.getElementById('btnTableGuides').addEventListener('click', (e) => {
    tableGuides = !tableGuides;
    e.currentTarget.classList.toggle('active', tableGuides);
  });
  document.getElementById('btnTableLines').addEventListener('click', (e) => {
    tableLines = !tableLines;
    e.currentTarget.classList.toggle('active', tableLines);
  });

  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => {
    const j = b.dataset.jump;
    if (j === 'westafrica') {
      currentRhythm = WORLD_RHYTHMS.find((r) => r.id === 'westafrica');
      rhythmHits = [...currentRhythm.hits];
      rhythmAccents = [...currentRhythm.accents];
      rhythmBpm = currentRhythm.bpm;
      updateRhythmInfo();
      switchTab('rhythm');
    } else if (j === 'chahargah') {
      currentScale = WORLD_SCALES[0];
      activeSteps = [...currentScale.steps];
      updateScaleInfo();
      switchTab('scale');
    } else if (j === 'et-maj3') {
      tuning = 'et';
      curInterval = 'maj3';
      chordSubMode = 'interval';
      btnTuning.textContent = '🎹 十二平均律 (進動)';
      updateChordInfo();
      switchTab('chord');
    }
  }));

  window.addEventListener('beforeunload', () => { stopScaleSeq(); stopRhythm(); stopChordSound(); });

  // Init
  resizeAll();
  buildScaleList();
  buildRhythmScaleSelect();
  buildRhythmList();
  updateScaleInfo();
  updateRhythmInfo();
  updateChordInfo();
  requestAnimationFrame(mainLoop);
})();
