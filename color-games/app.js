(() => {
  /* ================= SHARED AUDIO ================= */
  let audioCtx = null;
  let muted = false;

  function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, duration = 0.14, volume = 0.18, type = 'sine', delay = 0) {
    if (muted) return;
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  function sequence(steps) {
    steps.forEach(([f, d, v, type, delay], i) =>
      tone(f, d ?? 0.14, v ?? 0.18, type ?? 'sine', (delay ?? 0) + 0.05 * i)
    );
  }

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  document.getElementById('muteBtn').addEventListener('click', (e) => {
    muted = !muted;
    e.currentTarget.textContent = muted ? '🔇 靜音' : '🔊 音效';
  });

  /* ================= SHARED MODAL ================= */
  const modal = document.getElementById('resultModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalPrimary = document.getElementById('modalPrimary');
  const modalSecondary = document.getElementById('modalSecondary');
  let modalPrimaryCb = null;

  function showModal(title, desc, primaryText, onPrimary) {
    modalTitle.textContent = title;
    modalDesc.textContent = desc;
    modalPrimary.textContent = primaryText;
    modalPrimaryCb = onPrimary;
    modal.classList.remove('hidden');
  }

  function hideModal() {
    modal.classList.add('hidden');
  }

  modalPrimary.addEventListener('click', () => {
    hideModal();
    if (modalPrimaryCb) modalPrimaryCb();
  });
  modalSecondary.addEventListener('click', hideModal);

  /* ================= GAME 1: ILLUSION MATCH ================= */
  const IllusionGame = (() => {
    const board = document.getElementById('il-board');
    const levelEl = document.getElementById('il-level');
    const timeEl = document.getElementById('il-time');
    const timeBar = document.getElementById('il-timebar');
    const scoreEl = document.getElementById('il-score');
    const stateEl = document.getElementById('il-state');
    const statusEl = document.getElementById('il-status');

    const levels = [
      { grid: 3, delta: 70, time: 60 },
      { grid: 3, delta: 55, time: 60 },
      { grid: 4, delta: 40, time: 120 },
      { grid: 4, delta: 30, time: 120 },
      { grid: 5, delta: 24, time: 120 },
      { grid: 6, delta: 18, time: 120 }
    ];

    const bgPalette = [
      'linear-gradient(135deg, #ff9a8b, #ff6a88)',
      'linear-gradient(135deg, #ffd166, #fca311)',
      'linear-gradient(135deg, #6dd3ff, #1a9ffd)',
      'linear-gradient(135deg, #ff6f61, #de1b51)',
      'linear-gradient(135deg, #8ec5fc, #e0c3fc)',
      'linear-gradient(135deg, #f97316, #fb923c)',
      'linear-gradient(135deg, #c084fc, #9333ea)',
      'linear-gradient(135deg, #22d3ee, #06b6d4)',
      'linear-gradient(135deg, #fcd34d, #fb7185)'
    ];

    let currentLevel = 0;
    let score = 0;
    let timer = null;
    let timeLeft = 0;
    let targets = new Set();
    let selections = [];
    let playing = false;
    let transitioning = false;
    let nextTimeout = null;

    function stop() {
      clearInterval(timer);
      clearTimeout(nextTimeout);
      playing = false;
      transitioning = false;
    }

    function start() {
      stop();
      currentLevel = 0;
      score = 0;
      playing = true;
      statusEl.textContent = '';
      sequence([[480, 0.1, 0.18, 'triangle'], [620, 0.12, 0.18, 'triangle'], [760, 0.14, 0.18, 'triangle']]);
      nextLevel();
    }

    function nextLevel() {
      if (currentLevel >= levels.length) {
        endGame(true);
        return;
      }
      const lvl = levels[currentLevel];
      levelEl.textContent = `${currentLevel + 1} / ${levels.length}`;
      scoreEl.textContent = score;
      stateEl.textContent = '找出兩個相同的圓點';
      selections = [];
      renderBoard(lvl);
      startTimer(lvl.time);
    }

    function startTimer(seconds) {
      clearInterval(timer);
      timeLeft = seconds;
      updateTimeUI();
      timer = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 0.1);
        updateTimeUI();
        if (timeLeft <= 0) {
          clearInterval(timer);
          endGame(false);
        }
      }, 100);
    }

    function updateTimeUI() {
      const lvl = levels[currentLevel] || { time: 1 };
      timeEl.textContent = `${timeLeft.toFixed(1)} 秒`;
      timeBar.style.width = `${Math.max(0, Math.min(100, (timeLeft / lvl.time) * 100))}%`;
    }

    function randColor() {
      return {
        r: 60 + Math.floor(Math.random() * 160),
        g: 60 + Math.floor(Math.random() * 160),
        b: 60 + Math.floor(Math.random() * 160)
      };
    }

    function similarColor(base, delta) {
      const d = () => (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * delta);
      const r = Math.max(0, Math.min(255, base.r + d()));
      const g = Math.max(0, Math.min(255, base.g + d()));
      const b = Math.max(0, Math.min(255, base.b + d()));
      if (r === base.r && g === base.g && b === base.b) return similarColor(base, delta + 5);
      return { r, g, b };
    }

    function renderBoard(lvl) {
      const total = lvl.grid * lvl.grid;
      const base = randColor();
      const a = Math.floor(Math.random() * total);
      let b = Math.floor(Math.random() * total);
      while (b === a) b = Math.floor(Math.random() * total);
      targets = new Set([a, b]);

      const gridEl = document.createElement('div');
      gridEl.className = 'il-grid';
      gridEl.style.gridTemplateColumns = `repeat(${lvl.grid}, 1fr)`;

      for (let i = 0; i < total; i++) {
        const c = targets.has(i) ? base : similarColor(base, lvl.delta);
        const cell = document.createElement('div');
        cell.className = 'il-cell';
        cell.dataset.index = i;
        cell.style.background = bgPalette[Math.floor(Math.random() * bgPalette.length)];

        const dot = document.createElement('div');
        dot.className = 'dot';
        dot.style.background = `rgb(${c.r}, ${c.g}, ${c.b})`;
        cell.appendChild(dot);
        cell.addEventListener('click', () => handleSelect(cell));
        gridEl.appendChild(cell);
      }

      board.innerHTML = '';
      board.appendChild(gridEl);
    }

    function showComparison(cells, isOk) {
      if (cells.length !== 2) return 0;
      const layer = document.createElement('div');
      layer.className = 'compare-layer';
      const rect = board.getBoundingClientRect();

      const info = cells.map((cell) => {
        const dot = cell.querySelector('.dot');
        const dr = dot.getBoundingClientRect();
        return {
          x: dr.left + dr.width / 2 - rect.left,
          y: dr.top + dr.height / 2 - rect.top,
          size: dr.width,
          color: dot.style.background
        };
      });

      const dots = info.map((d) => {
        const el = document.createElement('div');
        el.className = 'compare-dot';
        el.style.background = d.color;
        el.style.width = `${d.size}px`;
        el.style.height = `${d.size}px`;
        el.style.left = '0';
        el.style.top = '0';
        el.style.transform = `translate(${d.x}px, ${d.y}px) translate(-50%, -50%)`;
        layer.appendChild(el);
        return el;
      });

      const mx = (info[0].x + info[1].x) / 2;
      const my = (info[0].y + info[1].y) / 2;
      const mark = document.createElement('div');
      mark.className = `compare-mark ${isOk ? '' : 'bad'}`;
      mark.textContent = isOk ? '✓' : '✕';
      mark.style.left = '0';
      mark.style.top = '0';
      mark.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%) scale(0.5)`;
      layer.appendChild(mark);
      board.appendChild(layer);

      const dx = info[0].x - info[1].x;
      const dy = info[0].y - info[1].y;
      const dist = Math.hypot(dx, dy) || 1;
      const offset = Math.min(info[0].size, info[1].size) / 4;
      const dur = Math.max(180, (dist / 2 - offset) / 1.15);
      const hold = 420;

      dots.forEach((el) => { el.style.transition = `transform ${dur}ms ease`; });
      requestAnimationFrame(() => {
        dots[0].style.transform = `translate(${mx + (dx / dist) * offset}px, ${my + (dy / dist) * offset}px) translate(-50%, -50%) scale(1.06)`;
        dots[1].style.transform = `translate(${mx - (dx / dist) * offset}px, ${my - (dy / dist) * offset}px) translate(-50%, -50%) scale(1.06)`;
        mark.style.opacity = '1';
        mark.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%) scale(1)`;
        setTimeout(() => {
          dots[0].style.transform = `translate(${info[0].x}px, ${info[0].y}px) translate(-50%, -50%)`;
          dots[1].style.transform = `translate(${info[1].x}px, ${info[1].y}px) translate(-50%, -50%)`;
          setTimeout(() => layer.remove(), dur + 60);
        }, dur + hold);
      });

      return dur * 2 + hold + 80;
    }

    function handleSelect(cell) {
      if (!playing || transitioning || timeLeft <= 0) return;
      const idx = Number(cell.dataset.index);
      if (selections.includes(idx)) return;
      selections.push(idx);
      cell.classList.add('selected');
      tone(520, 0.08, 0.15, 'square');

      if (selections.length === 2) {
        const picked = selections.map((i) => board.querySelector(`[data-index="${i}"]`)).filter(Boolean);
        const ok = targets.has(selections[0]) && targets.has(selections[1]);

        if (ok) {
          transitioning = true;
          score += 120 + Math.round(timeLeft * 6) + currentLevel * 12;
          scoreEl.textContent = score;
          statusEl.textContent = '太棒了！進入下一關';
          statusEl.className = 'status-msg ok';
          sequence([[820, 0.12, 0.18], [980, 0.14, 0.2], [1240, 0.16, 0.2, 'triangle']]);
          const dur = showComparison(picked, true);
          currentLevel++;
          nextTimeout = setTimeout(() => {
            transitioning = false;
            if (playing) nextLevel();
          }, Math.max(420, dur));
        } else {
          timeLeft = Math.max(0, timeLeft - 3.5);
          updateTimeUI();
          statusEl.textContent = '再想想！時間 -3.5 秒';
          statusEl.className = 'status-msg bad';
          tone(180, 0.18, 0.2, 'sawtooth');
          const dur = showComparison(picked, false);
          picked.forEach((c) => c.classList.add('wrong'));
          setTimeout(() => {
            board.querySelectorAll('.il-cell').forEach((el) => el.classList.remove('selected', 'wrong'));
          }, Math.max(680, dur));
          selections = [];
          if (timeLeft === 0) endGame(false);
        }
      }
    }

    function endGame(win) {
      stop();
      stateEl.textContent = win ? '全部破關！' : '時間到';
      statusEl.textContent = win ? `恭喜完成所有關卡！總分：${score}` : '未及時選出，試著再來一次。';
      statusEl.className = `status-msg ${win ? 'ok' : 'bad'}`;
      if (win) {
        sequence([[620, 0.14], [780, 0.14], [980, 0.16], [1280, 0.2, 0.2, 'triangle']]);
      } else {
        tone(140, 0.28, 0.22, 'square');
      }
    }

    document.getElementById('il-start').addEventListener('click', start);
    document.getElementById('il-restart').addEventListener('click', start);
    board.innerHTML = '<div class="idle-msg">按下「開始遊戲」來挑戰</div>';

    return { stop };
  })();

  /* ================= GAME 2: COLOR SORT ================= */
  const SortGame = (() => {
    const LEVELS = {
      lv1: { count: 6, label: '初級（入門）' },
      lv2: { count: 10, label: '中級（進階）' },
      lv3: { count: 15, label: '高級（挑戰）' },
      lv4: { count: 25, label: '專業級（大師）' }
    };

    const menuEl = document.getElementById('sort-menu');
    const playEl = document.getElementById('sort-play');
    const boardEl = document.getElementById('sort-board');
    const levelLabel = document.getElementById('sort-level-label');
    const movesEl = document.getElementById('sort-moves');
    const statusEl = document.getElementById('sort-status');

    let currentDiff = 'lv2';
    let currentColors = [];
    let moves = 0;
    let firstIdx = null;
    let dragSrcIdx = null;

    function hsbToRgbString(h, s, b) {
      s /= 100;
      b /= 100;
      const k = (n) => (n + h / 60) % 6;
      const f = (n) => b * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1)));
      return `rgb(${Math.round(255 * f(5))}, ${Math.round(255 * f(3))}, ${Math.round(255 * f(1))})`;
    }

    function generateGradient(count) {
      const startH = Math.floor(Math.random() * 360);
      const dist = 70 + Math.floor(Math.random() * 110);
      const S = 62 + Math.floor(Math.random() * 35);
      const B = 80 + Math.floor(Math.random() * 18);
      const arr = [];
      for (let i = 0; i < count; i++) {
        const h = ((startH + dist * (i / (count - 1))) % 360 + 360) % 360;
        arr.push({ css: hsbToRgbString(h, S, B), originalIndex: i });
      }
      return arr;
    }

    function start(diffKey) {
      currentDiff = LEVELS[diffKey] ? diffKey : 'lv2';
      const cfg = LEVELS[currentDiff];
      levelLabel.textContent = cfg.label;
      menuEl.classList.add('hidden');
      playEl.classList.remove('hidden');
      initLevel(cfg.count);
    }

    function initLevel(count) {
      moves = 0;
      firstIdx = null;
      dragSrcIdx = null;
      movesEl.textContent = '0';
      statusEl.textContent = '';

      const target = generateGradient(count);
      const middle = target.slice(1, count - 1);
      for (let i = middle.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [middle[i], middle[j]] = [middle[j], middle[i]];
      }
      currentColors = [target[0], ...middle, target[count - 1]];
      renderBoard();
    }

    function renderBoard() {
      boardEl.innerHTML = '';
      currentColors.forEach((c, idx) => {
        const div = document.createElement('div');
        div.className = 'sort-block';
        div.style.backgroundColor = c.css;
        div.dataset.index = idx;

        if (idx === 0 || idx === currentColors.length - 1) {
          div.classList.add('fixed');
        } else {
          div.draggable = true;
          div.addEventListener('dragstart', () => {
            dragSrcIdx = idx;
            tone(400, 0.08, 0.12);
          });
          div.addEventListener('dragover', (e) => {
            e.preventDefault();
            div.classList.add('over');
          });
          div.addEventListener('dragleave', () => div.classList.remove('over'));
          div.addEventListener('drop', (e) => {
            e.preventDefault();
            div.classList.remove('over');
            if (dragSrcIdx !== null && dragSrcIdx !== idx) {
              swap(dragSrcIdx, idx);
            }
          });
          div.addEventListener('click', () => handleTap(idx, div));
        }

        if (idx === firstIdx) div.classList.add('selected');
        boardEl.appendChild(div);
      });
    }

    function handleTap(idx, el) {
      if (firstIdx === null) {
        firstIdx = idx;
        el.classList.add('selected');
        tone(400, 0.08, 0.12);
      } else if (firstIdx === idx) {
        firstIdx = null;
        el.classList.remove('selected');
      } else {
        swap(firstIdx, idx);
      }
    }

    function swap(a, b) {
      [currentColors[a], currentColors[b]] = [currentColors[b], currentColors[a]];
      firstIdx = null;
      moves++;
      movesEl.textContent = moves;
      tone(600, 0.12, 0.12);
      renderBoard();
      checkWin(false);
    }

    function checkWin(showHint) {
      const ok = currentColors.every((c, i) => c.originalIndex === i);
      if (ok) {
        sequence([[523.25, 0.14], [659.25, 0.14], [783.99, 0.16], [1046.5, 0.22, 0.18, 'triangle']]);
        showModal('🎉 完美漸層！', `你在 ${moves} 步內完成了「${LEVELS[currentDiff].label}」！`, '下一題', () => start(currentDiff));
      } else if (showHint) {
        statusEl.textContent = '順序還差一點點喔，再仔細看看色相過渡！';
        statusEl.className = 'status-msg bad';
        tone(200, 0.15, 0.15, 'sawtooth');
      }
    }

    document.querySelectorAll('.diff-card').forEach((btn) => {
      btn.addEventListener('click', () => start(btn.dataset.diff));
    });
    document.getElementById('sort-back').addEventListener('click', () => {
      playEl.classList.add('hidden');
      menuEl.classList.remove('hidden');
    });
    document.getElementById('sort-reset').addEventListener('click', () => start(currentDiff));
    document.getElementById('sort-check').addEventListener('click', () => checkWin(true));

    return { start };
  })();

  /* ================= GAME 3: COLOR PERCEPTION ================= */
  const PerceptionGame = (() => {
    const levelEl = document.getElementById('pc-level');
    const timeEl = document.getElementById('pc-time');
    const scoreEl = document.getElementById('pc-score');
    const livesEl = document.getElementById('pc-lives');
    const boardEl = document.getElementById('pc-board');
    const statusEl = document.getElementById('pc-status');
    const diffSelect = document.getElementById('pc-diff');
    const startBtn = document.getElementById('pc-start');
    const pauseBtn = document.getElementById('pc-pause');
    const hintBtn = document.getElementById('pc-hint');
    const slowBtn = document.getElementById('pc-slow');

    const TARGET_LEVEL = 10;
    let level = 1;
    let score = 0;
    let lives = 3;
    let timeLeft = 15;
    let isPlaying = false;
    let isPaused = false;
    let differentIndex = -1;
    let timer = null;
    let slowTimer = null;
    let hintTimer = null;
    let tickMs = 1000;

    function getLevelConfig() {
      const d = diffSelect.value;
      let startGrid = 4, diffStep = 10, baseTime = 15;
      if (d === 'lv1') { startGrid = 2; diffStep = 15; baseTime = 20; }
      else if (d === 'lv3') { startGrid = 6; diffStep = 6; baseTime = 12; }
      else if (d === 'lv4') { startGrid = 8; diffStep = 4; baseTime = 10; }

      return {
        gridSize: Math.min(14, startGrid + Math.floor((level - 1) / 3)),
        timeLimit: Math.max(4, baseTime - Math.floor(level / 5)),
        colorDiff: Math.max(1.5, diffStep - Math.floor(level / 2))
      };
    }

    function getPerceptualDiff(hue, baseDiff) {
      const m = (hue >= 30 && hue < 90) ? 0.6
        : (hue >= 90 && hue < 150) ? 0.8
        : (hue >= 150 && hue < 210) ? 1.0
        : (hue >= 210 && hue < 270) ? 1.2
        : (hue >= 270 && hue < 330) ? 1.1 : 0.7;
      return baseDiff * m;
    }

    function stop() {
      clearInterval(timer);
      clearTimeout(slowTimer);
      clearTimeout(hintTimer);
      isPlaying = false;
      isPaused = false;
      tickMs = 1000;
      startBtn.disabled = false;
      pauseBtn.disabled = true;
      pauseBtn.textContent = '暫停';
      hintBtn.disabled = true;
      slowBtn.disabled = true;
    }

    function start() {
      stop();
      level = 1;
      score = 0;
      lives = 3;
      isPlaying = true;
      statusEl.textContent = '';
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      hintBtn.disabled = false;
      slowBtn.disabled = false;
      loadLevel();
    }

    function loadLevel() {
      const cfg = getLevelConfig();
      timeLeft = cfg.timeLimit;
      updateUI();
      createBoard(cfg);
      restartTimer();
    }

    function createBoard(cfg) {
      const total = cfg.gridSize * cfg.gridSize;
      const baseH = Math.random() * 360;
      const baseS = 68 + Math.random() * 22;
      const baseL = 55 + Math.random() * 25;
      const baseColor = `hsl(${baseH}, ${baseS}%, ${baseL}%)`;

      differentIndex = Math.floor(Math.random() * total);
      const adjH = getPerceptualDiff(baseH, cfg.colorDiff) * (Math.random() < 0.5 ? 1 : -1);
      const adjL = cfg.colorDiff * (Math.random() < 0.5 ? 1 : -1);
      const oddColor = `hsl(${(baseH + adjH + 360) % 360}, ${baseS}%, ${Math.max(15, Math.min(90, baseL + adjL))}%)`;

      boardEl.style.gridTemplateColumns = `repeat(${cfg.gridSize}, 1fr)`;
      boardEl.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const sw = document.createElement('div');
        sw.className = 'pc-swatch';
        sw.style.backgroundColor = i === differentIndex ? oddColor : baseColor;
        sw.addEventListener('click', () => handlePick(i));
        boardEl.appendChild(sw);
      }
    }

    function restartTimer() {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!isPlaying || isPaused) return;
        timeLeft--;
        updateUI();
        if (timeLeft <= 0) handleTimeUp();
      }, tickMs);
    }

    function handlePick(idx) {
      if (!isPlaying || isPaused) return;
      if (idx === differentIndex) {
        score += Math.max(1, timeLeft * 2);
        level++;
        tone(760, 0.1, 0.16);
        if (level > TARGET_LEVEL) {
          endGame(true);
          return;
        }
        loadLevel();
      } else {
        lives--;
        tone(180, 0.16, 0.2, 'sawtooth');
        const sw = boardEl.children[idx];
        const target = boardEl.children[differentIndex];
        if (sw) sw.style.outline = '3px solid #e11d48';
        if (target) target.style.outline = '3px solid #16a34a';
        setTimeout(() => {
          if (sw) sw.style.outline = 'none';
          if (target) target.style.outline = 'none';
        }, 700);
        updateUI();
        if (lives <= 0) endGame(false);
      }
    }

    function handleTimeUp() {
      lives--;
      tone(180, 0.18, 0.2, 'sawtooth');
      updateUI();
      if (lives <= 0) endGame(false);
      else loadLevel();
    }

    function updateUI() {
      levelEl.textContent = `${Math.min(level, TARGET_LEVEL)} / ${TARGET_LEVEL}`;
      scoreEl.textContent = score;
      timeEl.textContent = `${timeLeft}s`;
      livesEl.textContent = '♥'.repeat(Math.max(0, lives)) || '0';
    }

    function endGame(win) {
      stop();
      if (win) {
        sequence([[620, 0.14], [780, 0.14], [980, 0.16], [1280, 0.2, 0.2, 'triangle']]);
        showModal('🎉 挑戰成功！', `恭喜完成 ${TARGET_LEVEL} 關色彩辨識挑戰！最終得分：${score}`, '再玩一次', start);
        window.parent.postMessage({ type: 'scout-game', status: 'win' }, '*');
      } else {
        tone(140, 0.28, 0.22, 'square');
        showModal('遊戲結束', `你的最終得分為 ${score} 分，要再挑戰一次嗎？`, '再玩一次', start);
        window.parent.postMessage({ type: 'scout-game', status: 'lose' }, '*');
      }
    }

    startBtn.addEventListener('click', start);
    pauseBtn.addEventListener('click', () => {
      if (!isPlaying) return;
      isPaused = !isPaused;
      pauseBtn.textContent = isPaused ? '繼續' : '暫停';
      Array.from(boardEl.children).forEach((el) => {
        el.style.filter = isPaused ? 'grayscale(100%) brightness(70%)' : 'none';
      });
    });
    hintBtn.addEventListener('click', () => {
      if (!isPlaying || isPaused) return;
      const t = boardEl.children[differentIndex];
      if (t) {
        t.classList.add('hint-pulse');
        setTimeout(() => t.classList.remove('hint-pulse'), 1000);
      }
      hintBtn.disabled = true;
      hintTimer = setTimeout(() => { if (isPlaying) hintBtn.disabled = false; }, 5000);
    });
    slowBtn.addEventListener('click', () => {
      if (!isPlaying || isPaused) return;
      tickMs = 2000;
      restartTimer();
      slowBtn.disabled = true;
      slowTimer = setTimeout(() => {
        tickMs = 1000;
        if (isPlaying) {
          restartTimer();
          slowBtn.disabled = false;
        }
      }, 5000);
    });

    return {
      stop,
      setDiff: (d) => { if (['lv1', 'lv2', 'lv3', 'lv4'].includes(d)) diffSelect.value = d; },
      start
    };
  })();

  /* ================= TAB SWITCHING ================= */
  let activeGame = 'illusion';

  function switchGame(game) {
    if (!['illusion', 'sort', 'perception'].includes(game)) game = 'illusion';
    activeGame = game;

    IllusionGame.stop();
    PerceptionGame.stop();

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isActive = btn.dataset.game === game;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.game-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `panel-${game}`);
    });

    const url = new URL(window.location);
    url.searchParams.set('game', game);
    window.history.replaceState({}, '', url);
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchGame(btn.dataset.game));
  });

  const params = new URLSearchParams(window.location.search);
  const initialGame = params.get('game') || 'illusion';
  const diffParam = params.get('diff');
  switchGame(initialGame);

  if (diffParam) {
    if (initialGame === 'sort') SortGame.start(diffParam);
    if (initialGame === 'perception') {
      PerceptionGame.setDiff(diffParam);
      PerceptionGame.start();
    }
  }
})();
