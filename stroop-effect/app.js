(() => {
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function tone(freq, dur = 0.12, vol = 0.14, type = 'sine', delay = 0) {
    if (muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.getElementById('muteBtn').addEventListener('click', (e) => {
    muted = !muted;
    e.currentTarget.textContent = muted ? '🔇 靜音' : '🔊 音效';
  });

  const modal = document.getElementById('resultModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalPrimary = document.getElementById('modalPrimary');
  let modalCb = null;

  function showModal(title, desc, btnText, cb) {
    modalTitle.textContent = title;
    modalDesc.textContent = desc;
    modalPrimary.textContent = btnText;
    modalCb = cb;
    modal.classList.remove('hidden');
  }

  function hideModal() { modal.classList.add('hidden'); }
  modalPrimary.addEventListener('click', () => { hideModal(); if (modalCb) modalCb(); });
  document.getElementById('modalClose').addEventListener('click', hideModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) hideModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) hideModal();
  });

  const COLORS = [
    { name: '紅', color: '#ef4444' },
    { name: '藍', color: '#3b82f6' },
    { name: '綠', color: '#22c55e' },
    { name: '黃', color: '#eab308' },
    { name: '黑', color: '#000000' },
    { name: '白', color: '#ffffff' }
  ];

  const countInput = document.getElementById('st-count');
  const qEl = document.getElementById('st-q');
  const scoreEl = document.getElementById('st-score');
  const barEl = document.getElementById('st-bar');
  const stemBox = document.getElementById('st-stem-box');
  const stemEl = document.getElementById('st-stem');
  const optsEl = document.getElementById('st-options');
  const fbEl = document.getElementById('st-feedback');

  let total = 10, cur = 0, score = 0, correctCount = 0, answer = '', active = false, iv = null, nextTid = null, timeLeft = 5000;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getTotal() {
    return Math.max(5, Math.min(50, parseInt(countInput.value, 10) || 10));
  }

  function stop() {
    clearInterval(iv);
    clearTimeout(nextTid);
    active = false;
  }

  function start() {
    stop();
    total = getTotal();
    countInput.value = total;
    cur = 0;
    score = 0;
    correctCount = 0;
    active = true;
    scoreEl.textContent = '0';
    nextQuestion();
  }

  function nextQuestion() {
    if (cur >= total) {
      stop();
      const acc = Math.round((correctCount / total) * 100);
      showModal('史托普挑戰結束', `總分：${score} 分｜答對率：${acc}%`, '再玩一次', start);
      return;
    }
    cur++;
    qEl.textContent = `${cur} / ${total}`;
    fbEl.textContent = '';

    const tIdx = Math.floor(Math.random() * COLORS.length);
    const target = COLORS[tIdx];
    answer = target.name;

    let mIdx = Math.floor(Math.random() * COLORS.length);
    while (mIdx === tIdx) mIdx = Math.floor(Math.random() * COLORS.length);

    stemEl.textContent = COLORS[mIdx].name;
    stemEl.style.color = target.color;
    stemBox.style.backgroundColor = (target.name === '白' || target.name === '黃') ? '#0f172a' : '#ffffff';

    const opts = shuffle(COLORS);
    let inks = shuffle(COLORS);
    while (inks.some((ink, i) => ink.name === opts[i].name)) {
      inks = shuffle(COLORS);
    }

    optsEl.innerHTML = '';
    opts.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.className = 'st-opt';
      btn.textContent = opt.name;
      const ink = inks[i];
      btn.style.color = ink.color;
      btn.style.backgroundColor = (ink.name === '黃' || ink.name === '白') ? '#000000' : '#ffffff';
      btn.addEventListener('click', () => handlePick(opt.name));
      optsEl.appendChild(btn);
    });

    clearInterval(iv);
    timeLeft = 5000;
    barEl.style.width = '100%';
    iv = setInterval(() => {
      timeLeft -= 50;
      barEl.style.width = `${Math.max(0, (timeLeft / 5000) * 100)}%`;
      if (timeLeft <= 0) {
        clearInterval(iv);
        handlePick(null);
      }
    }, 50);
  }

  function handlePick(name) {
    if (!active) return;
    clearInterval(iv);
    active = false;
    if (name === answer) {
      correctCount++;
      const pts = 100 + Math.ceil(timeLeft / 100) * 10;
      score += pts;
      scoreEl.textContent = score;
      fbEl.textContent = `答對了！+${pts}`;
      fbEl.className = 'status-msg ok';
      tone(820, 0.1, 0.14);
    } else {
      fbEl.textContent = name ? `答錯了（正確：${answer}）` : `時間到（正確：${answer}）`;
      fbEl.className = 'status-msg bad';
      tone(150, 0.2, 0.16, 'sawtooth');
    }
    nextTid = setTimeout(() => { active = true; nextQuestion(); }, 850);
  }

  countInput.addEventListener('change', () => {
    if (!active) qEl.textContent = `0 / ${getTotal()}`;
  });
  document.getElementById('st-start').addEventListener('click', start);
})();
