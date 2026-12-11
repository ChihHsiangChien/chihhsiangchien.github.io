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

  const DIFFS = { lv1: 3, lv2: 5, lv3: 7, lv4: 9 };
  const diffSelect = document.getElementById('sc-diff');
  const timerEl = document.getElementById('sc-timer');
  const targetEl = document.getElementById('sc-target');
  const boardEl = document.getElementById('sc-board');
  const statusEl = document.getElementById('sc-status');

  let size = 5, maxNum = 25, target = 1, active = false, startTs = 0, iv = null;

  function stop() {
    clearInterval(iv);
    active = false;
  }

  function fmt(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  function render(startNow = false) {
    stop();
    size = DIFFS[diffSelect.value] || 5;
    maxNum = size * size;
    target = 1;
    targetEl.textContent = '1';
    timerEl.textContent = '00:00.00';
    statusEl.textContent = startNow ? '請依序點擊 1 到 ' + maxNum : '按下「開始計時」即可開始';

    const nums = Array.from({ length: maxNum }, (_, i) => i + 1);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }

    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    boardEl.innerHTML = '';
    nums.forEach((n) => {
      const cell = document.createElement('div');
      cell.className = 'sc-cell';
      cell.textContent = n;
      cell.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (!active) return;
        if (n === target) {
          tone(700, 0.08, 0.12);
          cell.classList.add('completed');
          if (target === maxNum) {
            stop();
            const ms = Date.now() - startTs;
            tone(920, 0.2, 0.16, 'triangle');
            if (window.parent !== window) {
              window.parent.postMessage({ type: 'scout-game', status: 'win' }, '*');
            }
            showModal('🎉 專注力挑戰完成！', `完成 ${size}×${size} 方格耗時：${fmt(ms)}`, '再玩一次', () => render(true));
          } else {
            target++;
            targetEl.textContent = target;
          }
        } else {
          tone(160, 0.15, 0.14, 'sawtooth');
          cell.classList.add('shake');
          setTimeout(() => cell.classList.remove('shake'), 280);
        }
      });
      boardEl.appendChild(cell);
    });

    if (startNow) {
      active = true;
      startTs = Date.now();
      iv = setInterval(() => { timerEl.textContent = fmt(Date.now() - startTs); }, 25);
    }
  }

  document.getElementById('sc-start').addEventListener('click', () => render(true));
  diffSelect.addEventListener('change', () => render(false));

  const params = new URLSearchParams(window.location.search);
  const diffParam = params.get('diff');
  if (diffParam && DIFFS[diffParam]) {
    diffSelect.value = diffParam;
    render(true);
  } else {
    render(false);
  }
})();
