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

  const setupEl = document.getElementById('ans-setup');
  const playEl = document.getElementById('ans-play');
  const aIn = document.getElementById('ans-a');
  const bIn = document.getElementById('ans-b');
  const rIn = document.getElementById('ans-rounds');
  const tIn = document.getElementById('ans-time');
  const fbCheck = document.getElementById('ans-fb');
  const errEl = document.getElementById('ans-err');
  const progEl = document.getElementById('ans-progress');
  const promptEl = document.getElementById('ans-prompt');
  const leftEl = document.getElementById('ans-left');
  const rightEl = document.getElementById('ans-right');
  const presetBtns = document.querySelectorAll('.preset-btn');

  let round = 0, total = 10, correct = 0, rts = [], shownAt = 0, canClick = false, playing = false, correctSide = 'left', tid = null;
  let numA = 9, numB = 10, showMs = 1000;

  function stop() {
    clearTimeout(tid);
    playing = false;
    canClick = false;
  }

  function resetUI() {
    stop();
    playEl.classList.add('hidden');
    setupEl.classList.remove('hidden');
  }

  function start() {
    numA = Math.max(1, Math.min(50, parseInt(aIn.value, 10) || 9));
    numB = Math.max(1, Math.min(50, parseInt(bIn.value, 10) || 10));
    total = Math.max(1, Math.min(50, parseInt(rIn.value, 10) || 10));
    showMs = Math.max(150, Math.min(5000, parseInt(tIn.value, 10) || 1000));
    aIn.value = numA;
    bIn.value = numB;
    rIn.value = total;
    tIn.value = showMs;

    if (numA === numB) {
      errEl.textContent = '請選擇兩個不同的數字！';
      return;
    }
    errEl.textContent = '';
    round = 0; correct = 0; rts = []; playing = true;
    setupEl.classList.add('hidden');
    playEl.classList.remove('hidden');
    nextRound();
  }

  function drawSquares(container, count) {
    const w = container.clientWidth, h = container.clientHeight;
    let sz = Math.max(12, Math.min(26, Math.floor(Math.min(w, h) * 0.08)));
    const pad = Math.min(sz, 16);

    let pts = [];
    let allPlaced = true;
    for (let i = 0; i < count; i++) {
      let x = 0, y = 0, ok = false;
      for (let a = 0; a < 300; a++) {
        x = pad + Math.random() * Math.max(10, w - sz - pad * 2);
        y = pad + Math.random() * Math.max(10, h - sz - pad * 2);
        ok = pts.every((p) => Math.abs(x - p.x) > sz + 4 || Math.abs(y - p.y) > sz + 4);
        if (ok) break;
      }
      if (!ok) {
        allPlaced = false;
        break;
      }
      pts.push({ x, y });
    }

    if (!allPlaced) {
      pts = [];
      const cols = Math.max(1, Math.ceil(Math.sqrt(count * (w / Math.max(1, h)))));
      const rows = Math.max(1, Math.ceil(count / cols));
      const cellW = (w - pad * 2) / cols;
      const cellH = (h - pad * 2) / rows;
      sz = Math.max(8, Math.min(sz, Math.floor(Math.min(cellW, cellH) - 4)));
      const cells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jx = Math.random() * Math.max(0, cellW - sz - 2);
          const jy = Math.random() * Math.max(0, cellH - sz - 2);
          cells.push({ x: pad + c * cellW + jx, y: pad + r * cellH + jy });
        }
      }
      for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
      }
      pts = cells.slice(0, count);
    }

    pts.forEach((p) => {
      const sq = document.createElement('div');
      sq.className = 'ans-sq';
      sq.style.width = `${sz}px`;
      sq.style.height = `${sz}px`;
      sq.style.left = `${p.x}px`;
      sq.style.top = `${p.y}px`;
      container.appendChild(sq);
    });
  }

  function nextRound() {
    if (!playing) return;
    if (round >= total) {
      stop();
      const acc = Math.round((correct / total) * 100);
      const avg = rts.length ? `${Math.round(rts.reduce((a, b) => a + b, 0) / rts.length)} ms` : '—';
      showModal('數感挑戰完成！', `正確率：${acc}%（${correct}/${total}）｜平均反應：${avg}`, '返回設定', resetUI);
      return;
    }
    round++;
    canClick = false;
    leftEl.innerHTML = '';
    rightEl.innerHTML = '';
    leftEl.className = 'split-box';
    rightEl.className = 'split-box';
    progEl.textContent = `第 ${round} / ${total} 題`;
    promptEl.textContent = '👀 請記住兩側數量…';

    const aLeft = Math.random() < 0.5;
    const cL = aLeft ? numA : numB;
    const cR = aLeft ? numB : numA;
    correctSide = cL > cR ? 'left' : 'right';

    drawSquares(leftEl, cL);
    drawSquares(rightEl, cR);

    tid = setTimeout(() => {
      if (!playing) return;
      leftEl.innerHTML = '';
      rightEl.innerHTML = '';
      leftEl.classList.add('selectable');
      rightEl.classList.add('selectable');
      canClick = true;
      shownAt = performance.now();
      promptEl.textContent = '👆 請點擊較多的一側！';
    }, showMs);
  }

  function pick(side) {
    if (!playing || !canClick) return;
    canClick = false;
    rts.push(performance.now() - shownAt);
    const ok = side === correctSide;
    if (ok) correct++;
    if (fbCheck.checked) {
      tone(ok ? 740 : 160, ok ? 0.1 : 0.2, 0.14, ok ? 'triangle' : 'sawtooth');
      (side === 'left' ? leftEl : rightEl).textContent = ok ? '⭕' : '❌';
      tid = setTimeout(nextRound, 650);
    } else {
      nextRound();
    }
  }

  presetBtns.forEach((b) => {
    b.addEventListener('click', () => {
      presetBtns.forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      aIn.value = b.dataset.a; bIn.value = b.dataset.b; tIn.value = b.dataset.t;
    });
  });

  [aIn, bIn, tIn].forEach((input) => {
    input.addEventListener('input', () => {
      presetBtns.forEach((x) => x.classList.remove('active'));
    });
  });

  document.getElementById('ans-start').addEventListener('click', start);
  document.getElementById('ans-quit').addEventListener('click', resetUI);

  function bindSide(el, side) {
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pick(side);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick(side);
      }
    });
  }
  bindSide(leftEl, 'left');
  bindSide(rightEl, 'right');

  document.addEventListener('keydown', (e) => {
    if (!playing || !canClick) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); pick('left'); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); pick('right'); }
  });
})();
