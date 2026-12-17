(() => {
  'use strict';

  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ZODIAC_NAMES = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];
  const ZODIAC_EMOJIS = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷'];

  const STEM_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  const WUXING_COLOR = {
    '木': '#22c55e',
    '火': '#ef4444',
    '土': '#eab308',
    '金': '#cbd5e1',
    '水': '#38bdf8'
  };

  // --- DOM ---
  const svg = document.getElementById('zodiac-svg');
  const yearInput = document.getElementById('year-input');
  const btnLookup = document.getElementById('btn-lookup');
  const btnToday = document.getElementById('btn-today');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnPlay = document.getElementById('btn-play');

  const detailYearEl = document.getElementById('detail-year');
  const detailGanzhiEl = document.getElementById('detail-ganzhi');
  const detailZodiacEl = document.getElementById('detail-zodiac');
  const detailStemEl = document.getElementById('detail-stem');
  const detailBranchEl = document.getElementById('detail-branch');
  const detailIndexEl = document.getElementById('detail-index');
  const detailYinYangEl = document.getElementById('detail-yinyang');
  const detailRelatedEl = document.getElementById('detail-related');

  const quizScoreEl = document.getElementById('quiz-score');
  const quizQuestionEl = document.getElementById('quiz-question');
  const quizOptionsEl = document.getElementById('quiz-options');
  const quizFeedbackEl = document.getElementById('quiz-feedback');
  const btnNextQuiz = document.getElementById('btn-next-quiz');

  // --- State ---
  let cycleBaseYear = 1984;
  let selectedYear = new Date().getFullYear();
  let activeWx = 'all';
  let playTimer = null;
  let quizCorrectCount = 0;
  let currentQuizAnswer = null;
  let quizAnswered = false;

  // Gear animation state (continuous step relative to 1984)
  let targetStep = selectedYear - 1984;
  let currentStep = targetStep;
  let animFrameId = null;
  let stemGearGroup = null;
  let branchGearGroup = null;
  let hubYearEl = null;
  let hubGzEl = null;
  let hubMetaEl = null;

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function getYearInfo(year) {
    const idx60 = mod(year - 1984, 60);
    const stemIdx = idx60 % 10;
    const branchIdx = idx60 % 12;
    const stem = STEMS[stemIdx];
    const branch = BRANCHES[branchIdx];
    const wx = STEM_WUXING[stemIdx];
    const yinYang = stemIdx % 2 === 0 ? '陽' : '陰';
    return {
      year,
      idx60,
      stem,
      branch,
      ganzhi: `${stem}${branch}`,
      wx,
      yinYang,
      zodiacName: ZODIAC_NAMES[branchIdx],
      zodiacEmoji: ZODIAC_EMOJIS[branchIdx],
      color: WUXING_COLOR[wx]
    };
  }

  function syncCycleBaseForYear(year) {
    // Snap cycleBaseYear to the 60-year cycle containing `year` (1984 is a Jia-Zi year)
    const offset = Math.floor((year - 1984) / 60);
    cycleBaseYear = 1984 + offset * 60;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.base) === cycleBaseYear);
    });
  }

  // --- Dual Gear SVG Builder ---
  const STEM_CX = -165;
  const BRANCH_CX = 165;
  const GEAR_CY = 0;

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function buildGearPath(rRoot, rTip, teethCount, phaseDeg = 0) {
    const step = 360 / teethCount;
    const pts = [];
    for (let i = 0; i < teethCount; i++) {
      const base = i * step + phaseDeg;
      // Tooth centered at `base`
      const a0 = ((base - step * 0.42) * Math.PI) / 180;
      const a1 = ((base - step * 0.22) * Math.PI) / 180;
      const a2 = ((base + step * 0.22) * Math.PI) / 180;
      const a3 = ((base + step * 0.42) * Math.PI) / 180;

      pts.push(`${Math.cos(a0) * rRoot} ${Math.sin(a0) * rRoot}`);
      pts.push(`${Math.cos(a1) * rTip} ${Math.sin(a1) * rTip}`);
      pts.push(`${Math.cos(a2) * rTip} ${Math.sin(a2) * rTip}`);
      pts.push(`${Math.cos(a3) * rRoot} ${Math.sin(a3) * rRoot}`);
    }
    return `M ${pts.join(' L ')} Z`;
  }

  function sectorPath(rIn, rOut, a1Deg, a2Deg) {
    const a1 = (a1Deg * Math.PI) / 180;
    const a2 = (a2Deg * Math.PI) / 180;
    const x1 = Math.cos(a1) * rOut;
    const y1 = Math.sin(a1) * rOut;
    const x2 = Math.cos(a2) * rOut;
    const y2 = Math.sin(a2) * rOut;
    const x3 = Math.cos(a2) * rIn;
    const y3 = Math.sin(a2) * rIn;
    const x4 = Math.cos(a1) * rIn;
    const y4 = Math.sin(a1) * rIn;
    return `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;
  }

  function applyGearTransforms() {
    if (!stemGearGroup || !branchGearGroup) return;
    const stemAngle = -currentStep * 36;
    const branchAngle = currentStep * 30;
    stemGearGroup.setAttribute('transform', `translate(${STEM_CX}, ${GEAR_CY}) rotate(${stemAngle})`);
    branchGearGroup.setAttribute('transform', `translate(${BRANCH_CX}, ${GEAR_CY}) rotate(${branchAngle})`);
  }

  function startGearAnimation() {
    if (animFrameId) return;
    const tick = () => {
      const diff = targetStep - currentStep;
      if (Math.abs(diff) < 0.002) {
        currentStep = targetStep;
        applyGearTransforms();
        animFrameId = null;
        return;
      }
      currentStep += diff * 0.22;
      applyGearTransforms();
      animFrameId = requestAnimationFrame(tick);
    };
    animFrameId = requestAnimationFrame(tick);
  }

  function renderWheel() {
    svg.innerHTML = '';
    const selInfo = getYearInfo(selectedYear);
    const selStemIdx = selInfo.idx60 % 10;
    const selBranchIdx = selInfo.idx60 % 12;

    // Subtle mechanical background plate
    svg.appendChild(createSvgEl('rect', {
      x: -440, y: -245, width: 880, height: 490, rx: 24,
      fill: 'rgba(15, 23, 42, 0.55)', stroke: 'rgba(255,255,255,0.08)', 'stroke-width': 1.5
    }));

    // Connecting axle bar
    svg.appendChild(createSvgEl('line', {
      x1: STEM_CX, y1: GEAR_CY, x2: BRANCH_CX, y2: GEAR_CY,
      stroke: 'rgba(148, 163, 184, 0.2)', 'stroke-width': 6, 'stroke-dasharray': '8 6'
    }));

    // --- 1. Left Gear: 10 Heavenly Stems (天干) ---
    stemGearGroup = createSvgEl('g', { id: 'stem-gear' });
    stemGearGroup.appendChild(createSvgEl('path', {
      d: buildGearPath(136, 166, 10, 0),
      fill: '#0f172a', stroke: 'rgba(255,255,255,0.22)', 'stroke-width': 2
    }));
    stemGearGroup.appendChild(createSvgEl('circle', {
      cx: 0, cy: 0, r: 58, fill: '#111827', stroke: 'rgba(255,255,255,0.18)', 'stroke-width': 2
    }));

    for (let i = 0; i < 10; i++) {
      const aCenter = i * 36;
      const wx = STEM_WUXING[i];
      const color = WUXING_COLOR[wx];
      const isSelected = i === selStemIdx;
      const isDimmed = activeWx !== 'all' && wx !== activeWx;

      const g = createSvgEl('g', { class: `gear-tooth ${isDimmed ? 'dimmed' : ''}` });
      g.appendChild(createSvgEl('path', {
        d: sectorPath(58, 136, aCenter - 18, aCenter + 18),
        fill: isSelected ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255,255,255,0.03)',
        stroke: isSelected ? '#fbbf24' : 'rgba(255,255,255,0.1)',
        'stroke-width': isSelected ? 2 : 1
      }));

      const rad = (aCenter * Math.PI) / 180;
      const tx = Math.cos(rad) * 102;
      const ty = Math.sin(rad) * 102;
      const t = createSvgEl('text', {
        x: tx, y: ty, fill: color, 'font-size': 24, 'font-weight': '900',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        transform: `rotate(${aCenter + 90}, ${tx}, ${ty})`
      });
      t.textContent = STEMS[i];
      g.appendChild(t);

      const wxTxt = createSvgEl('text', {
        x: Math.cos(rad) * 74, y: Math.sin(rad) * 74,
        fill: '#94a3b8', 'font-size': 11, 'font-weight': '700',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        transform: `rotate(${aCenter + 90}, ${Math.cos(rad) * 74}, ${Math.sin(rad) * 74})`
      });
      wxTxt.textContent = wx;
      g.appendChild(wxTxt);

      g.addEventListener('click', () => {
        const delta = mod(i - selStemIdx, 10);
        if (delta !== 0) selectYear(selectedYear + delta);
      });
      stemGearGroup.appendChild(g);
    }
    svg.appendChild(stemGearGroup);

    // Stem Gear Fixed Center Label
    const stemHub = createSvgEl('g', { transform: `translate(${STEM_CX}, ${GEAR_CY})`, 'pointer-events': 'none' });
    const sh1 = createSvgEl('text', { x: 0, y: -8, fill: '#f8fafc', 'font-size': 18, 'font-weight': 800, 'text-anchor': 'middle' });
    sh1.textContent = '天干';
    const sh2 = createSvgEl('text', { x: 0, y: 14, fill: '#94a3b8', 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' });
    sh2.textContent = '10 齒';
    stemHub.append(sh1, sh2);
    svg.appendChild(stemHub);

    // --- 2. Right Gear: 12 Earthly Branches (地支) ---
    branchGearGroup = createSvgEl('g', { id: 'branch-gear' });
    branchGearGroup.appendChild(createSvgEl('path', {
      d: buildGearPath(166, 196, 12, 180),
      fill: '#0f172a', stroke: 'rgba(255,255,255,0.22)', 'stroke-width': 2
    }));
    branchGearGroup.appendChild(createSvgEl('circle', {
      cx: 0, cy: 0, r: 66, fill: '#111827', stroke: 'rgba(255,255,255,0.18)', 'stroke-width': 2
    }));

    for (let j = 0; j < 12; j++) {
      const aCenter = 180 - j * 30;
      const isSelected = j === selBranchIdx;

      const g = createSvgEl('g', { class: 'gear-tooth' });
      g.appendChild(createSvgEl('path', {
        d: sectorPath(66, 166, aCenter - 15, aCenter + 15),
        fill: isSelected ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255,255,255,0.03)',
        stroke: isSelected ? '#fbbf24' : 'rgba(255,255,255,0.1)',
        'stroke-width': isSelected ? 2 : 1
      }));

      const rad = (aCenter * Math.PI) / 180;
      const tx = Math.cos(rad) * 128;
      const ty = Math.sin(rad) * 128;
      const t = createSvgEl('text', {
        x: tx, y: ty, fill: isSelected ? '#fde68a' : '#e2e8f0', 'font-size': 22, 'font-weight': '800',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        transform: `rotate(${aCenter - 90}, ${tx}, ${ty})`
      });
      t.textContent = BRANCHES[j];
      g.appendChild(t);

      const zx = Math.cos(rad) * 90;
      const zy = Math.sin(rad) * 90;
      const zt = createSvgEl('text', {
        x: zx, y: zy, fill: '#94a3b8', 'font-size': 15, 'font-weight': '700',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        transform: `rotate(${aCenter - 90}, ${zx}, ${zy})`
      });
      zt.textContent = ZODIAC_NAMES[j];
      g.appendChild(zt);

      g.addEventListener('click', () => {
        const delta = mod(j - selBranchIdx, 12);
        if (delta !== 0) selectYear(selectedYear + delta);
      });
      branchGearGroup.appendChild(g);
    }
    svg.appendChild(branchGearGroup);

    // Branch Gear Fixed Center Label
    const branchHub = createSvgEl('g', { transform: `translate(${BRANCH_CX}, ${GEAR_CY})`, 'pointer-events': 'none' });
    const bh1 = createSvgEl('text', { x: 0, y: -8, fill: '#f8fafc', 'font-size': 18, 'font-weight': 800, 'text-anchor': 'middle' });
    bh1.textContent = '地支';
    const bh2 = createSvgEl('text', { x: 0, y: 14, fill: '#94a3b8', 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' });
    bh2.textContent = '12 齒';
    branchHub.append(bh1, bh2);
    svg.appendChild(branchHub);

    // --- 3. Center Meshing Readout Window ---
    const readout = createSvgEl('g', { transform: 'translate(0, 0)', 'pointer-events': 'none' });
    readout.appendChild(createSvgEl('rect', {
      x: -64, y: -44, width: 128, height: 88, rx: 14,
      fill: 'rgba(15, 23, 42, 0.92)', stroke: '#fbbf24', 'stroke-width': 2.5
    }));
    hubYearEl = createSvgEl('text', { x: 0, y: -22, fill: '#94a3b8', 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' });
    hubYearEl.textContent = `${selInfo.year} 年 · ${selInfo.idx60 + 1}/60`;
    hubGzEl = createSvgEl('text', { x: 0, y: 8, fill: '#fde68a', 'font-size': 30, 'font-weight': 900, 'text-anchor': 'middle' });
    hubGzEl.textContent = selInfo.ganzhi;
    hubMetaEl = createSvgEl('text', { x: 0, y: 31, fill: selInfo.color, 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' });
    hubMetaEl.textContent = `${selInfo.wx} · ${selInfo.zodiacName}`;
    readout.append(hubYearEl, hubGzEl, hubMetaEl);
    svg.appendChild(readout);

    applyGearTransforms();
  }

  function updateDetailPanel() {
    const info = getYearInfo(selectedYear);
    const roc = selectedYear - 1911;
    const rocText = roc >= 1 ? `民國 ${roc} 年` : `民國前 ${1 - roc} 年`;

    detailYearEl.textContent = `西元 ${selectedYear} 年（${rocText}）`;
    detailGanzhiEl.textContent = `${info.ganzhi}年`;
    detailZodiacEl.textContent = info.zodiacEmoji;
    detailStemEl.textContent = `${info.stem} · 五行${info.wx}`;
    detailStemEl.style.color = info.color;
    detailBranchEl.textContent = `${info.branch} · ${info.zodiacName}`;
    detailIndexEl.textContent = `第 ${info.idx60 + 1} / 60 位`;
    detailYinYangEl.textContent = info.yinYang;

    const sameYears = [-120, -60, 0, 60, 120].map((d) => selectedYear + d).filter((y) => y > 0);
    detailRelatedEl.textContent = `同干支年份：${sameYears.join('、')}`;
    yearInput.value = String(selectedYear);
  }

  function selectYear(year) {
    selectedYear = Math.max(1, Math.min(9999, Math.round(year)));
    targetStep = selectedYear - 1984;
    syncCycleBaseForYear(selectedYear);
    updateDetailPanel();
    renderWheel();
    startGearAnimation();
  }

  // --- Quiz Generator ---
  function generateQuiz() {
    quizAnswered = false;
    quizFeedbackEl.textContent = '';
    quizOptionsEl.innerHTML = '';

    const baseYear = 1984 + Math.floor(Math.random() * 60);
    const baseInfo = getYearInfo(baseYear);
    const type = Math.random() < 0.5 ? 'nextYear' : 'zodiac';

    let question = '';
    let answer = '';
    const choices = new Set();

    if (type === 'nextYear') {
      const nextInfo = getYearInfo(baseYear + 1);
      question = `已知 ${baseYear} 年是「${baseInfo.ganzhi}年」，請問隔年（${baseYear + 1} 年）是什麼干支年？`;
      answer = nextInfo.ganzhi;
      choices.add(answer);
      while (choices.size < 4) {
        const randInfo = getYearInfo(baseYear + 1 + Math.floor(Math.random() * 11) + 1);
        choices.add(randInfo.ganzhi);
      }
    } else {
      question = `「${baseInfo.ganzhi}年」（${baseYear} 年）對應的生肖與天干五行分別是？`;
      answer = `${baseInfo.zodiacName} · ${baseInfo.wx}`;
      choices.add(answer);
      while (choices.size < 4) {
        const rInfo = getYearInfo(1984 + Math.floor(Math.random() * 60));
        choices.add(`${rInfo.zodiacName} · ${rInfo.wx}`);
      }
    }

    currentQuizAnswer = answer;
    quizQuestionEl.textContent = question;

    const shuffled = Array.from(choices).sort(() => Math.random() - 0.5);
    shuffled.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (quizAnswered) return;
        quizAnswered = true;
        if (opt === currentQuizAnswer) {
          btn.classList.add('correct');
          quizCorrectCount++;
          quizScoreEl.textContent = `答對 ${quizCorrectCount} 題`;
          quizFeedbackEl.textContent = '✅ 答對了！干支是 10 天干與 12 地支的最小公倍數循環。';
        } else {
          btn.classList.add('wrong');
          quizOptionsEl.querySelectorAll('.quiz-opt').forEach((b) => {
            if (b.textContent === currentQuizAnswer) b.classList.add('correct');
          });
          quizFeedbackEl.textContent = `❌ 正確答案是：${currentQuizAnswer}`;
        }
      });
      quizOptionsEl.appendChild(btn);
    });
  }

  // --- Events ---
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newBase = Number(btn.dataset.base);
      const offset = mod(selectedYear - 1984, 60);
      selectYear(newBase + offset);
    });
  });

  document.querySelectorAll('.wx-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeWx = btn.dataset.wx;
      document.querySelectorAll('.wx-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderWheel();
    });
  });

  btnLookup.addEventListener('click', () => {
    const val = parseInt(yearInput.value, 10);
    if (!isNaN(val)) selectYear(val);
  });

  yearInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = parseInt(yearInput.value, 10);
      if (!isNaN(val)) selectYear(val);
    }
  });

  btnToday.addEventListener('click', () => selectYear(new Date().getFullYear()));
  btnPrev.addEventListener('click', () => selectYear(selectedYear - 1));
  btnNext.addEventListener('click', () => selectYear(selectedYear + 1));

  btnPlay.addEventListener('click', () => {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
      btnPlay.textContent = '▶ 輪轉';
    } else {
      btnPlay.textContent = '⏸ 暫停';
      playTimer = setInterval(() => selectYear(selectedYear + 1), 350);
    }
  });

  btnNextQuiz.addEventListener('click', generateQuiz);

  // --- Boot ---
  selectYear(selectedYear);
  generateQuiz();
})();
