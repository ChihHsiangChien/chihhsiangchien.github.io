(() => {
  const STORAGE_KEY = 'tappingTestHistoryV2';
  const tapBtn = document.getElementById('tapButton');
  const timerEl = document.getElementById('timer');
  const clickCountEl = document.getElementById('clickCount');
  const resultBox = document.getElementById('resultBox');
  const resSecEl = document.getElementById('resSec');
  const finalCountEl = document.getElementById('finalCount');
  const clickRateEl = document.getElementById('clickRate');
  const restartBtn = document.getElementById('restartButton');
  const clearBtn = document.getElementById('clearDataButton');
  const bestEl = document.getElementById('bestScore');
  const avgEl = document.getElementById('averageScore');
  const countEl = document.getElementById('testCount');
  const canvas = document.getElementById('performanceChart');
  const ctx = canvas.getContext('2d');

  let totalSec = 10;
  let timeLeft = 10;
  let clicks = 0;
  // 明確區分三種狀態：結束後（finished）點擊一律忽略，
  // 不能和未開始（idle）共用旗標，否則結束後的點擊會直接重開新一輪。
  let state = 'idle'; // 'idle' | 'running' | 'finished'
  let iv = null;
  let endAt = 0;
  let restartTimer = null;
  let restartUnlockAt = 0;
  let confirmClear = false;
  let history = loadHistory();

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
      const legacy = localStorage.getItem('tappingTestHistory');
      if (legacy) {
        return JSON.parse(legacy).map((h) => ({ rate: +(h.clicks / 10).toFixed(2), clicks: h.clicks, sec: 10 }));
      }
    } catch (_) {}
    return [];
  }

  function saveHistory() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }

  function startTest() {
    if (state !== 'idle') return;
    state = 'running';
    clicks = 0;
    clickCountEl.textContent = '0';
    timeLeft = totalSec;
    endAt = performance.now() + totalSec * 1000;
    tapBtn.disabled = false;
    tapBtn.textContent = '快速點擊！';
    iv = setInterval(() => {
      timeLeft = Math.max(0, (endAt - performance.now()) / 1000);
      timerEl.textContent = timeLeft.toFixed(1);
      timerEl.classList.toggle('urgent', timeLeft <= 3);
      if (timeLeft <= 0) endTest();
    }, 50);
  }

  function endTest() {
    if (state !== 'running') return;
    state = 'finished';
    clearInterval(iv);
    iv = null;
    timeLeft = 0;
    timerEl.textContent = '0.0';
    const rate = +(clicks / totalSec).toFixed(2);
    history.push({ rate, clicks, sec: totalSec });
    saveHistory();

    // 倒數結束就停止接受點擊：按鈕停用並隱藏，
    // 「再測一次」先鎖 0.8 秒，避免連點慣性誤觸、結果還沒看就被重開。
    tapBtn.disabled = true;
    tapBtn.classList.remove('pressed');
    tapBtn.classList.add('hidden');
    restartBtn.disabled = true;
    restartUnlockAt = performance.now() + 800;
    clearTimeout(restartTimer);
    restartTimer = setTimeout(() => {
      if (state === 'finished') restartBtn.disabled = false;
    }, 800);
    resultBox.classList.remove('hidden');
    resSecEl.textContent = totalSec;
    finalCountEl.textContent = clicks;
    clickRateEl.textContent = rate.toFixed(2);

    updateStats();
    drawChart();
  }

  function resetTest() {
    clearInterval(iv);
    iv = null;
    clearTimeout(restartTimer);
    restartTimer = null;
    restartUnlockAt = 0;
    state = 'idle';
    clicks = 0;
    timeLeft = totalSec;
    timerEl.textContent = totalSec.toFixed(1);
    timerEl.classList.remove('urgent');
    clickCountEl.textContent = '0';
    tapBtn.disabled = false;
    tapBtn.classList.remove('pressed');
    tapBtn.textContent = '點擊開始';
    tapBtn.classList.remove('hidden');
    restartBtn.disabled = false;
    resultBox.classList.add('hidden');
  }

  function updateStats() {
    if (!history.length) {
      bestEl.textContent = '-';
      avgEl.textContent = '-';
      countEl.textContent = '0';
      clearBtn.classList.add('hidden');
      return;
    }
    const rates = history.map((h) => h.rate);
    bestEl.textContent = `${Math.max(...rates).toFixed(2)} /s`;
    avgEl.textContent = `${(rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2)} /s`;
    countEl.textContent = history.length;
    clearBtn.classList.remove('hidden');
  }

  function drawChart() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(200, rect.width - 16);
    const h = Math.max(140, rect.height - 16);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!history.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('尚無測試紀錄，完成一次測試即可看到趨勢圖', w / 2, h / 2);
      return;
    }

    const pad = { l: 36, r: 14, t: 16, b: 24 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const rates = history.map((d) => d.rate);
    const maxVal = Math.max(5, Math.ceil(Math.max(...rates) * 1.2));

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (ph * i) / 4;
      const val = (maxVal * (4 - i)) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1), pad.l - 6, y + 4);
    }

    const pts = rates.map((r, i) => ({
      x: pad.l + (rates.length === 1 ? pw / 2 : (pw * i) / (rates.length - 1)),
      y: pad.t + ph - (r / maxVal) * ph
    }));

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    pts.forEach((p) => {
      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  tapBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (state === 'finished') return; // 倒數已結束，不再接受點擊、也不重開
    // 已過結束時刻但計時器還沒檢查到：立刻結束，這一下不計入。
    if (state === 'running' && performance.now() >= endAt) {
      endTest();
      return;
    }
    if (state === 'idle') startTest();
    if (state === 'running' && performance.now() < endAt) {
      clicks++;
      clickCountEl.textContent = clicks;
      tapBtn.classList.add('pressed');
      setTimeout(() => tapBtn.classList.remove('pressed'), 50);
    }
  });

  restartBtn.addEventListener('click', () => {
    if (performance.now() < restartUnlockAt) return; // 防連點慣性誤觸
    resetTest();
  });

  document.querySelectorAll('.dur-btn').forEach((b) => {
    b.addEventListener('click', () => {
      if (state === 'running') return;
      document.querySelectorAll('.dur-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      totalSec = Number(b.dataset.sec);
      resetTest();
    });
  });

  clearBtn.addEventListener('click', () => {
    if (!confirmClear) {
      confirmClear = true;
      clearBtn.textContent = '確定清除？';
      clearBtn.classList.add('danger');
      setTimeout(() => {
        confirmClear = false;
        clearBtn.textContent = '清除紀錄';
        clearBtn.classList.remove('danger');
      }, 3000);
      return;
    }
    history = [];
    saveHistory();
    confirmClear = false;
    clearBtn.textContent = '清除紀錄';
    clearBtn.classList.remove('danger');
    updateStats();
    drawChart();
  });

  window.addEventListener('resize', drawChart);
  updateStats();
  drawChart();
})();
