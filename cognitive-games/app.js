(() => {
  /* ================= SHARED AUDIO & MODAL ================= */
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function tone(freq, dur = 0.12, vol = 0.14, type = 'sine', delay = 0) {
    if (muted) return;
    const ctx = ensureAudio();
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

  /* ================= 1. SPATIAL INSTANT MEMORY ================= */
  const SpatialGame = (() => {
    const board = document.getElementById('sp-board');
    const levelEl = document.getElementById('sp-level');
    const scoreEl = document.getElementById('sp-score');
    const timeInput = document.getElementById('sp-time');
    const timeVal = document.getElementById('sp-time-val');
    const startNInput = document.getElementById('sp-start-n');
    const retryCheck = document.getElementById('sp-retry');
    const statusEl = document.getElementById('sp-status');

    let level = 5, score = 0, expected = 1, isPlaying = false, timer = null, cards = [];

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
      if (!pts) pts = genPositions(level, 16) || [];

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
                level = parseInt(startNInput.value, 10) || 5;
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
      level = Math.max(3, Math.min(15, parseInt(startNInput.value, 10) || 5));
      score = 0;
      startLevel();
    });

    return { stop };
  })();

  /* ================= 2. MAGIC NUMBER 7±2 ================= */
  const SpanGame = (() => {
    const levelEl = document.getElementById('mn-level');
    const bestEl = document.getElementById('mn-best');
    const displayEl = document.getElementById('mn-display');
    const barEl = document.getElementById('mn-bar');
    const inputEl = document.getElementById('mn-input');
    const msgEl = document.getElementById('mn-msg');

    const START = 5;
    let level = START;
    let best = Number(localStorage.getItem('magic_num_best') || START);
    let seq = [], userSeq = [], accepting = false, timer = null;
    bestEl.textContent = best;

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
            bestEl.textContent = best;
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
    document.querySelectorAll('#panel-span .kbtn[data-num]').forEach((b) => {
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
      if (activeGame !== 'span' || !accepting) return;
      if (e.key >= '0' && e.key <= '9') pushDigit(e.key);
      else if (e.key === 'Backspace') { e.preventDefault(); userSeq.pop(); inputEl.textContent = userSeq.join(' '); }
    });

    return { stop };
  })();

  /* ================= 3. SCHULTE GRID ================= */
  const SchulteGame = (() => {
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
      statusEl.textContent = '';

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
        cell.addEventListener('pointerdown', () => {
          if (!active) return;
          if (n === target) {
            tone(700, 0.08, 0.12);
            cell.classList.add('completed');
            if (target === maxNum) {
              stop();
              const ms = Date.now() - startTs;
              tone(920, 0.2, 0.16, 'triangle');
              window.parent.postMessage({ type: 'scout-game', status: 'win' }, '*');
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
    render(false);

    return {
      stop,
      setDiff: (d) => { if (DIFFS[d]) { diffSelect.value = d; render(true); } }
    };
  })();

  /* ================= 4. STROOP GAME ================= */
  const StroopGame = (() => {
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

    function stop() {
      clearInterval(iv);
      clearTimeout(nextTid);
      active = false;
    }

    function start() {
      stop();
      total = Math.max(5, Math.min(50, parseInt(countInput.value, 10) || 10));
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

      const opts = [...COLORS].sort(() => Math.random() - 0.5);
      let inks = [...COLORS];
      while (inks.some((ink, i) => ink.name === opts[i].name)) {
        inks.sort(() => Math.random() - 0.5);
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

    document.getElementById('st-start').addEventListener('click', start);
    return { stop };
  })();

  /* ================= 5. NUMBER SENSE (ANS) ================= */
  const AnsGame = (() => {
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
      const sz = Math.max(14, Math.min(26, Math.floor(Math.min(w, h) * 0.08)));
      const pad = sz;
      const pts = [];
      for (let i = 0; i < count; i++) {
        let x = 0, y = 0, ok = false;
        for (let a = 0; a < 300; a++) {
          x = pad + Math.random() * Math.max(10, w - sz - pad * 2);
          y = pad + Math.random() * Math.max(10, h - sz - pad * 2);
          ok = pts.every((p) => Math.abs(x - p.x) > sz + 4 || Math.abs(y - p.y) > sz + 4);
          if (ok) break;
        }
        pts.push({ x, y });
        const sq = document.createElement('div');
        sq.className = 'ans-sq';
        sq.style.width = `${sz}px`;
        sq.style.height = `${sz}px`;
        sq.style.left = `${x}px`;
        sq.style.top = `${y}px`;
        container.appendChild(sq);
      }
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

    document.querySelectorAll('#panel-ans .preset-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#panel-ans .preset-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        aIn.value = b.dataset.a; bIn.value = b.dataset.b; tIn.value = b.dataset.t;
      });
    });

    document.getElementById('ans-start').addEventListener('click', start);
    document.getElementById('ans-quit').addEventListener('click', resetUI);
    leftEl.addEventListener('pointerdown', (e) => { e.preventDefault(); pick('left'); });
    rightEl.addEventListener('pointerdown', (e) => { e.preventDefault(); pick('right'); });

    document.addEventListener('keydown', (e) => {
      if (activeGame !== 'ans' || !playing || !canClick) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); pick('left'); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); pick('right'); }
    });

    return { stop };
  })();

  /* ================= TAB SWITCHING ================= */
  let activeGame = 'spatial';

  function switchGame(game) {
    if (!['spatial', 'span', 'schulte', 'stroop', 'ans'].includes(game)) game = 'spatial';
    activeGame = game;

    SpatialGame.stop();
    SpanGame.stop();
    SchulteGame.stop();
    StroopGame.stop();
    AnsGame.stop();

    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.game === game;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    document.querySelectorAll('.game-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${game}`);
    });

    const url = new URL(window.location);
    url.searchParams.set('game', game);
    window.history.replaceState({}, '', url);
  }

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.addEventListener('click', () => switchGame(b.dataset.game));
  });

  const params = new URLSearchParams(window.location.search);
  const g = params.get('game') || 'spatial';
  switchGame(g);
  if (g === 'schulte' && params.get('diff')) {
    SchulteGame.setDiff(params.get('diff'));
  }
})();
