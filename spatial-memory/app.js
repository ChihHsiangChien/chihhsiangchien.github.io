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

  const board = document.getElementById('sp-board');
  const levelEl = document.getElementById('sp-level');
  const scoreEl = document.getElementById('sp-score');
  const timeInput = document.getElementById('sp-time');
  const timeVal = document.getElementById('sp-time-val');
  const startNInput = document.getElementById('sp-start-n');
  const retryCheck = document.getElementById('sp-retry');
  const statusEl = document.getElementById('sp-status');

  let level = 5, score = 0, expected = 1, isPlaying = false, timer = null, cards = [];

  function clampStartN() {
    return Math.max(3, Math.min(15, parseInt(startNInput.value, 10) || 5));
  }

  function stop() {
    clearTimeout(timer);
    isPlaying = false;
  }

  function genPositions(n, r) {
    const pad = 10;
    const w = board.clientWidth - r * 2 - pad * 2;
    const h = board.clientHeight - r * 2 - pad * 2;
    if (w < 20 || h < 20) return null;
    const pts = [];
    for (let i = 0; i < n; i++) {
      let ok = false, x = 0, y = 0;
      for (let a = 0; a < 1500; a++) {
        x = pad + Math.random() * w;
        y = pad + Math.random() * h;
        ok = pts.every((p) => Math.hypot(x - p.x, y - p.y) >= r * 2 + 8);
        if (ok) break;
      }
      if (!ok) return null;
      pts.push({ x, y });
    }
    return pts;
  }

  function genGridFallback(n, r) {
    const pad = 10;
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * (board.clientWidth / Math.max(1, board.clientHeight)))));
    const rows = Math.max(1, Math.ceil(n / cols));
    const cellW = Math.max(r * 2 + 4, (board.clientWidth - pad * 2) / cols);
    const cellH = Math.max(r * 2 + 4, (board.clientHeight - pad * 2) / rows);
    const cells = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const jx = Math.random() * Math.max(0, cellW - r * 2 - 4);
        const jy = Math.random() * Math.max(0, cellH - r * 2 - 4);
        cells.push({ x: pad + col * cellW + jx, y: pad + row * cellH + jy });
      }
    }
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return cells.slice(0, n);
  }

  function startLevel() {
    stop();
    board.innerHTML = '';
    cards = [];
    expected = 1;
    statusEl.textContent = '請記住數字位置…';
    statusEl.className = 'status-msg';
    levelEl.textContent = level;
    scoreEl.textContent = score;

    let r = 36, pts = null;
    while (r >= 18 && !pts) {
      pts = genPositions(level, r);
      if (!pts) r -= 4;
    }
    if (!pts) {
      r = 16;
      pts = genPositions(level, r) || genGridFallback(level, r);
    }

    pts.forEach((p, idx) => {
      const val = idx + 1;
      const card = document.createElement('div');
      card.className = 'sp-card';
      card.style.left = `${p.x}px`;
      card.style.top = `${p.y}px`;
      card.style.width = `${r * 2}px`;
      card.style.height = `${r * 2}px`;
      card.innerHTML = `<div class="sp-card-inner"><div class="sp-face sp-front" style="font-size:${r}px">${val}</div><div class="sp-face sp-back"></div></div>`;
      card.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (!isPlaying || !card.classList.contains('is-flipped')) return;
        if (val === expected) {
          tone(660, 0.08, 0.12);
          card.classList.remove('is-flipped');
          expected++;
          if (expected > level) {
            isPlaying = false;
            tone(880, 0.16, 0.14, 'triangle');
            score += level * 10;
            level++;
            statusEl.textContent = '全對！進入下一關';
            statusEl.className = 'status-msg ok';
            timer = setTimeout(startLevel, 900);
          }
        } else {
          isPlaying = false;
          tone(150, 0.25, 0.18, 'sawtooth');
          cards.forEach((c) => c.classList.remove('is-flipped'));
          showModal('順序錯誤！', `你點到了 ${val}，正確應該是 ${expected}。`, retryCheck.checked ? '重試本關' : '重新開始', () => {
            if (!retryCheck.checked) {
              level = clampStartN();
              score = 0;
            }
            startLevel();
          });
        }
      });
      board.appendChild(card);
      cards.push(card);
    });

    const ms = (parseFloat(timeInput.value) || 2.0) * 1000;
    timer = setTimeout(() => {
      cards.forEach((c) => c.classList.add('is-flipped'));
      isPlaying = true;
      statusEl.textContent = '請依序從 1 開始點擊！';
    }, ms);
  }

  timeInput.addEventListener('input', () => { timeVal.textContent = `${timeInput.value}s`; });
  document.getElementById('sp-start').addEventListener('click', () => {
    level = clampStartN();
    score = 0;
    startLevel();
  });
})();
