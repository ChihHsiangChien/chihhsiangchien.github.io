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

  const levelEl = document.getElementById('mn-level');
  const bestEl = document.getElementById('mn-best');
  const displayEl = document.getElementById('mn-display');
  const barEl = document.getElementById('mn-bar');
  const inputEl = document.getElementById('mn-input');
  const msgEl = document.getElementById('mn-msg');

  const START = 5;
  let level = START;
  let best = Number(localStorage.getItem('magic_num_best') || 0);
  let seq = [], userSeq = [], accepting = false, timer = null;

  function renderBest() {
    bestEl.textContent = best > 0 ? `${best} 位` : '—';
  }
  renderBest();

  function stop() {
    clearTimeout(timer);
    accepting = false;
  }

  function start() {
    stop();
    level = START;
    nextLevel();
  }

  function nextLevel() {
    stop();
    seq = Array.from({ length: level }, () => Math.floor(Math.random() * 10));
    userSeq = [];
    levelEl.textContent = level;
    inputEl.textContent = '';
    msgEl.textContent = '請記住數字…';
    msgEl.className = 'status-msg';
    barEl.style.transition = 'none';
    barEl.style.width = '100%';
    void barEl.offsetWidth;

    const ms = Math.max(1800, level * 650);
    displayEl.textContent = seq.join(' ');
    requestAnimationFrame(() => {
      barEl.style.transition = `width ${ms}ms linear`;
      barEl.style.width = '0%';
    });

    timer = setTimeout(() => {
      displayEl.textContent = '• '.repeat(level).trim();
      msgEl.textContent = '請依序輸入剛才的數字';
      accepting = true;
    }, ms);
  }

  function pushDigit(d) {
    if (!accepting) return;
    tone(480, 0.05, 0.1);
    userSeq.push(d);
    inputEl.textContent = userSeq.join(' ');
    if (userSeq.length === seq.length) {
      accepting = false;
      const ok = userSeq.join('') === seq.join('');
      if (ok) {
        tone(780, 0.14, 0.14, 'triangle');
        msgEl.textContent = '完全正確！';
        msgEl.className = 'status-msg ok';
        if (level > best) {
          best = level;
          localStorage.setItem('magic_num_best', String(best));
          renderBest();
        }
        level++;
        timer = setTimeout(nextLevel, 800);
      } else {
        tone(160, 0.25, 0.16, 'sawtooth');
        const done = Math.max(0, level - 1);
        showModal('挑戰結束', `正確答案為 ${seq.join('')}。最高完成位數：${done} 位`, '再試一次', start);
      }
    }
  }

  document.getElementById('mn-start').addEventListener('click', start);
  document.querySelectorAll('.kbtn[data-num]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); pushDigit(b.dataset.num); });
  });
  document.getElementById('mn-clear').addEventListener('click', () => {
    if (!accepting) return;
    userSeq = [];
    inputEl.textContent = '';
  });
  document.getElementById('mn-back').addEventListener('click', () => {
    if (!accepting || !userSeq.length) return;
    userSeq.pop();
    inputEl.textContent = userSeq.join(' ');
  });

  document.addEventListener('keydown', (e) => {
    if (!accepting) return;
    if (e.key >= '0' && e.key <= '9') pushDigit(e.key);
    else if (e.key === 'Backspace') { e.preventDefault(); userSeq.pop(); inputEl.textContent = userSeq.join(' '); }
  });
})();
