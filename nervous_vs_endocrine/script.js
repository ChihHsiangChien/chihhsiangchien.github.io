(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  // ==================== 生理情境設定 ====================
  const SCENARIOS = {
    emergency: {
      nerveStimSub: "痛覺受器",
      nerveOrganTitle: "目標動器：上臂骨骼肌",
      nerveOrganDesc: "局部專一反應：瞬間收縮縮手",
      endoGlandTitle: "內分泌腺：腎上腺髓質",
      endoHormoneName: "分泌：腎上腺素 (Epinephrine)",
      endoOrgans: [
        { title: "器官 A：心臟（具受體）", desc: "心跳加快、心輸出量增加" },
        { title: "器官 B：肝臟（具受體）", desc: "促進肝糖分解、提升血糖" },
        { title: "器官 C：支氣管與血管", desc: "支氣管擴張、血流重分配" }
      ],
      hormoneColor: "#fb7185"
    },
    metabolic: {
      nerveStimSub: "視網膜感光",
      nerveOrganTitle: "目標動器：虹膜環狀肌",
      nerveOrganDesc: "局部專一反應：瞳孔瞬間縮小",
      endoGlandTitle: "內分泌腺：胰島 β 細胞",
      endoHormoneName: "分泌：胰島素 (Insulin)",
      endoOrgans: [
        { title: "器官 A：肝臟（具受體）", desc: "促進葡萄糖合成肝糖" },
        { title: "器官 B：骨骼肌（具受體）", desc: "加速細胞攝取並利用葡萄糖" },
        { title: "器官 C：脂肪組織（具受體）", desc: "促進葡萄糖轉化為脂肪儲存" }
      ],
      hormoneColor: "#34d399"
    },
    growth: {
      nerveStimSub: "肌梭牽張",
      nerveOrganTitle: "目標動器：股四頭肌",
      nerveOrganDesc: "局部專一反應：膝跳反射伸直",
      endoGlandTitle: "內分泌腺：甲狀腺濾泡",
      endoHormoneName: "分泌：甲狀腺素 (Thyroxine)",
      endoOrgans: [
        { title: "器官 A：全身細胞粒線體", desc: "持續提高基礎代謝率與產熱" },
        { title: "器官 B：心臟與血管（具受體）", desc: "維持心率與組織耗氧量" },
        { title: "器官 C：腦與骨骼（具受體）", desc: "促進神經發育與骨骼生長" }
      ],
      hormoneColor: "#a78bfa"
    }
  };

  // ==================== DOM 元素 ====================
  const scenarioSelect = document.getElementById("scenario-select");
  const btnTriggerBoth = document.getElementById("btn-trigger-both");
  const btnTriggerNerve = document.getElementById("btn-trigger-nerve");
  const btnTriggerEndo = document.getElementById("btn-trigger-endocrine");
  const btnReset = document.getElementById("btn-reset");
  const speedBtns = document.querySelectorAll(".speed-btn");

  const nerveFxLayer = document.getElementById("nerve-fx-layer");
  const endoFxLayer = document.getElementById("endo-fx-layer");
  const bloodRbcLayer = document.getElementById("blood-rbc-layer");

  const nerveStatusText = document.getElementById("nerve-status-text");
  const nerveTimerText = document.getElementById("nerve-timer-text");
  const nerveOrganBar = document.getElementById("nerve-organ-bar");
  const nerveOrganVal = document.getElementById("nerve-organ-val");

  const endoStatusText = document.getElementById("endo-status-text");
  const endoTimerText = document.getElementById("endo-timer-text");
  const endoOrganBars = [
    document.getElementById("endo-org1-bar"),
    document.getElementById("endo-org2-bar"),
    document.getElementById("endo-org3-bar")
  ];
  const endoOrganVals = [
    document.getElementById("endo-org1-val"),
    document.getElementById("endo-org2-val"),
    document.getElementById("endo-org3-val")
  ];

  const infoBanner = document.getElementById("info-banner");
  const waveCanvas = document.getElementById("waveform-canvas");
  const waveCtx = waveCanvas.getContext("2d");

  // ==================== 模擬狀態 ====================
  let simSpeed = 1;
  let currentScenario = "emergency";

  const nerveState = {
    active: false,
    elapsed: 0,
    pulses: [], // { progress: 0..1 }
    transmitters: [], // { x, y, vx, vy, life, maxLife }
    organLevel: 0 // 0..1
  };

  const endoState = {
    active: false,
    elapsed: 0,
    hormones: [], // { branch: 0..3, t: 0..1, speed, offsetY, bound }
    organLevels: [0, 0, 0],
    sustainTimer: 0
  };

  // 背景紅血球
  const rbcs = [];
  const RBC_COUNT = 24;

  // 波形歷史資料
  const WAVE_MAX_POINTS = 260;
  const waveHistory = [];

  // ==================== 工具函式 ====================
  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    };
  }

  // 計算神經脈衝在路徑上的座標 (progress: 0 -> 1)
  function getNervePosition(p) {
    if (p < 0.34) {
      // 感覺神經元: (75,165) -> (348,165)
      const t = p / 0.34;
      return { x: 75 + (348 - 75) * t, y: 165 };
    } else if (p < 0.38) {
      // 突觸 1 跨越: (348,165) -> (374,165)
      const t = (p - 0.34) / 0.04;
      return { x: 348 + 26 * t, y: 165 };
    } else if (p < 0.64) {
      // 聯絡神經元: (374,165) -> (566,165)
      const t = (p - 0.38) / 0.26;
      return { x: 374 + (566 - 374) * t, y: 165 };
    } else if (p < 0.68) {
      // 突觸 2 跨越: (566,165) -> (592,165)
      const t = (p - 0.64) / 0.04;
      return { x: 566 + 26 * t, y: 165 };
    } else {
      // 運動神經元: (592,165) -> (649,165) -> 貝茲曲線到 (838,120)
      const t = (p - 0.68) / 0.32;
      if (t < 0.2) {
        const lt = t / 0.2;
        return { x: 592 + (649 - 592) * lt, y: 165 };
      }
      const bt = (t - 0.2) / 0.8;
      return cubicBezier(
        { x: 649, y: 165 },
        { x: 710, y: 165 },
        { x: 730, y: 120 },
        { x: 838, y: 120 },
        bt
      );
    }
  }

  // 計算血液中粒子座標 (branch: 0..3, t: 0..1)
  const ENDO_BRANCH_TARGETS = [
    { c1: { x: 725, y: 185 }, c2: { x: 745, y: 102 }, end: { x: 835, y: 102 } },
    { c1: { x: 725, y: 185 }, c2: { x: 755, y: 170 }, end: { x: 835, y: 170 } },
    { c1: { x: 725, y: 185 }, c2: { x: 755, y: 238 }, end: { x: 835, y: 238 } },
    { c1: { x: 725, y: 185 }, c2: { x: 745, y: 296 }, end: { x: 835, y: 296 } }
  ];

  function getBloodPosition(branch, t, offsetY = 0) {
    if (t < 0.72) {
      // 主血管: (228, 185) -> (665, 185)
      const lt = t / 0.72;
      return { x: 228 + (665 - 228) * lt, y: 185 + offsetY };
    }
    const bt = Math.min(1, (t - 0.72) / 0.28);
    const b = ENDO_BRANCH_TARGETS[branch];
    const pt = cubicBezier({ x: 665, y: 185 }, b.c1, b.c2, b.end, bt);
    return { x: pt.x, y: pt.y + offsetY * 0.45 };
  }

  // ==================== 初始化背景紅血球 ====================
  function initBloodCells() {
    rbcs.length = 0;
    bloodRbcLayer.innerHTML = "";
    for (let i = 0; i < RBC_COUNT; i++) {
      const el = createSvgEl("ellipse", {
        rx: "6.5",
        ry: "4",
        fill: "#ef4444",
        stroke: "#fca5a5",
        "stroke-width": "0.8",
        opacity: "0.75"
      });
      bloodRbcLayer.appendChild(el);
      rbcs.push({
        el,
        branch: i % 4,
        t: Math.random(),
        speed: 0.14 + Math.random() * 0.05,
        offsetY: (Math.random() - 0.5) * 26
      });
    }
  }

  // ==================== 觸發函式 ====================
  function triggerNerve() {
    nerveState.active = true;
    nerveState.elapsed = 0;
    nerveState.pulses.push({ progress: 0 });
    nerveStatusText.textContent = "神經衝動傳導中";
    nerveStatusText.setAttribute("fill", "#fde047");
  }

  function triggerEndocrine() {
    endoState.active = true;
    endoState.elapsed = 0;
    endoState.sustainTimer = 0;
    endoStatusText.textContent = "分泌激素入血中";
    endoStatusText.setAttribute("fill", "#fda4af");

    const color = SCENARIOS[currentScenario].hormoneColor;
    // 生成一批激素分子進入血液，分佈到四條分支
    for (let i = 0; i < 28; i++) {
      const el = createSvgEl("circle", {
        r: "4.5",
        fill: color,
        stroke: "#fff",
        "stroke-width": "0.8",
        filter: "url(#glow-rose)"
      });
      endoFxLayer.appendChild(el);
      endoState.hormones.push({
        el,
        branch: i % 4,
        t: -Math.random() * 0.25, // 錯開釋放時間
        speed: 0.14 + Math.random() * 0.04,
        offsetY: (Math.random() - 0.5) * 28,
        bound: false
      });
    }
  }

  function resetAll() {
    nerveState.active = false;
    nerveState.elapsed = 0;
    nerveState.pulses = [];
    nerveState.transmitters = [];
    nerveState.organLevel = 0;
    nerveFxLayer.innerHTML = "";
    nerveStatusText.textContent = "待命中";
    nerveStatusText.setAttribute("fill", "#38bdf8");
    nerveTimerText.textContent = "0.00 s";

    endoState.active = false;
    endoState.elapsed = 0;
    endoState.sustainTimer = 0;
    endoState.hormones = [];
    endoState.organLevels = [0, 0, 0];
    endoFxLayer.innerHTML = "";
    endoStatusText.textContent = "待命中";
    endoStatusText.setAttribute("fill", "#fb7185");
    endoTimerText.textContent = "0.00 s";

    waveHistory.length = 0;
    updateOrganUI();
  }

  function applyScenario(key) {
    currentScenario = key;
    const s = SCENARIOS[key];
    document.getElementById("nerve-stim-sub").textContent = s.nerveStimSub;
    document.getElementById("nerve-organ-title").textContent = s.nerveOrganTitle;
    document.getElementById("nerve-organ-desc").textContent = s.nerveOrganDesc;

    document.getElementById("endo-gland-title").textContent = s.endoGlandTitle;
    document.getElementById("endo-hormone-name").textContent = s.endoHormoneName;
    s.endoOrgans.forEach((org, idx) => {
      document.getElementById(`endo-org${idx + 1}-title`).textContent = org.title;
      document.getElementById(`endo-org${idx + 1}-desc`).textContent = org.desc;
      endoOrganBars[idx].setAttribute("fill", s.hormoneColor);
    });
    resetAll();
  }

  // ==================== 更新器官進度條 ====================
  function updateOrganUI() {
    const nPct = Math.round(nerveState.organLevel * 100);
    nerveOrganBar.setAttribute("width", (200 * nerveState.organLevel).toFixed(1));
    nerveOrganVal.textContent = `${nPct}%`;

    endoState.organLevels.forEach((lvl, idx) => {
      const pct = Math.round(lvl * 100);
      endoOrganBars[idx].setAttribute("width", (235 * lvl).toFixed(1));
      endoOrganVals[idx].textContent = `${pct}%`;
    });
  }

  // ==================== 繪製波形圖 ====================
  function drawWaveform() {
    const rect = waveCanvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || waveCanvas.width));
    const cssH = Math.max(120, Math.round(rect.height || waveCanvas.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (waveCanvas.width !== targetW || waveCanvas.height !== targetH) {
      waveCanvas.width = targetW;
      waveCanvas.height = targetH;
    }

    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = cssW;
    const h = cssH;
    waveCtx.clearRect(0, 0, w, h);

    // 網格線
    waveCtx.strokeStyle = "#1e293b";
    waveCtx.lineWidth = 1;
    for (let y = 30; y < h; y += 30) {
      waveCtx.beginPath();
      waveCtx.moveTo(0, y);
      waveCtx.lineTo(w, y);
      waveCtx.stroke();
    }

    if (waveHistory.length < 2) return;

    const padX = 14;
    const padY = 16;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;

    // 繪製內分泌曲線 (較寬廣持久)
    waveCtx.beginPath();
    waveHistory.forEach((pt, idx) => {
      const x = padX + (idx / (WAVE_MAX_POINTS - 1)) * plotW;
      const y = h - padY - pt.endo * plotH;
      if (idx === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    });
    waveCtx.strokeStyle = "#fb7185";
    waveCtx.lineWidth = 2.8;
    waveCtx.stroke();

    // 繪製神經曲線 (急起急落)
    waveCtx.beginPath();
    waveHistory.forEach((pt, idx) => {
      const x = padX + (idx / (WAVE_MAX_POINTS - 1)) * plotW;
      const y = h - padY - pt.nerve * plotH;
      if (idx === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    });
    waveCtx.strokeStyle = "#38bdf8";
    waveCtx.lineWidth = 2.8;
    waveCtx.stroke();
  }

  // ==================== 主動畫迴圈 ====================
  let lastTs = performance.now();
  let waveSampleAcc = 0;

  function tick(now) {
    const rawDt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const dt = rawDt * simSpeed;

    // 1. 持續流動的紅血球
    rbcs.forEach((rbc) => {
      rbc.t += rbc.speed * dt;
      if (rbc.t > 1) {
        rbc.t = 0;
        rbc.branch = Math.floor(Math.random() * 4);
      }
      const pos = getBloodPosition(rbc.branch, rbc.t, rbc.offsetY);
      rbc.el.setAttribute("cx", pos.x.toFixed(1));
      rbc.el.setAttribute("cy", pos.y.toFixed(1));
    });

    // 2. 更新神經系統狀態
    if (nerveState.active) {
      nerveState.elapsed += dt;
      nerveTimerText.textContent = `${nerveState.elapsed.toFixed(2)} s`;
    }

    // 清理上一幀神經脈衝特效並重繪
    nerveFxLayer.innerHTML = "";
    for (let i = nerveState.pulses.length - 1; i >= 0; i--) {
      const pulse = nerveState.pulses[i];
      const prevP = pulse.progress;
      pulse.progress += dt * 2.2; // 約 0.45 秒走完全程 (極快!)

      // 經過突觸時產生短暫神經遞質閃爍
      if (prevP < 0.36 && pulse.progress >= 0.36) {
        spawnTransmitters(362, 165);
      }
      if (prevP < 0.66 && pulse.progress >= 0.66) {
        spawnTransmitters(580, 165);
      }

      if (pulse.progress >= 1) {
        // 抵達局部目標器官
        spawnTransmitters(842, 120);
        nerveState.organLevel = 1.0;
        nerveStatusText.textContent = "局部快速反應！";
        nerveStatusText.setAttribute("fill", "#38bdf8");
        nerveState.pulses.splice(i, 1);
      } else {
        const pos = getNervePosition(pulse.progress);
        const halo = createSvgEl("circle", {
          cx: pos.x.toFixed(1),
          cy: pos.y.toFixed(1),
          r: "14",
          fill: "rgba(56, 189, 248, 0.35)",
          filter: "url(#glow-cyan)"
        });
        const core = createSvgEl("circle", {
          cx: pos.x.toFixed(1),
          cy: pos.y.toFixed(1),
          r: "7",
          fill: "#fde047",
          stroke: "#ffffff",
          "stroke-width": "1.5"
        });
        nerveFxLayer.appendChild(halo);
        nerveFxLayer.appendChild(core);
      }
    }

    // 神經遞質粒子
    for (let i = nerveState.transmitters.length - 1; i >= 0; i--) {
      const tr = nerveState.transmitters[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        nerveState.transmitters.splice(i, 1);
        continue;
      }
      const x = tr.x + tr.vx * tr.life;
      const y = tr.y + tr.vy * tr.life;
      const alpha = 1 - tr.life / tr.maxLife;
      const dot = createSvgEl("circle", {
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: "3",
        fill: "#fde047",
        opacity: alpha.toFixed(2)
      });
      nerveFxLayer.appendChild(dot);
    }

    // 神經器官反應迅速衰減 (短暫特性)
    if (nerveState.organLevel > 0) {
      nerveState.organLevel = Math.max(0, nerveState.organLevel - dt * 1.15);
      if (nerveState.organLevel === 0 && nerveState.pulses.length === 0 && nerveState.active) {
        nerveState.active = false;
        nerveStatusText.textContent = "已恢復平靜（短暫）";
        nerveStatusText.setAttribute("fill", "#94a3b8");
      }
    }

    // 3. 更新內分泌系統狀態
    if (endoState.active) {
      endoState.elapsed += dt;
      endoTimerText.textContent = `${endoState.elapsed.toFixed(2)} s`;
    }

    let anyHormoneActive = false;
    for (let i = endoState.hormones.length - 1; i >= 0; i--) {
      const hm = endoState.hormones[i];
      hm.t += hm.speed * dt;
      if (hm.t < 0) {
        hm.el.setAttribute("opacity", "0");
        anyHormoneActive = true;
        continue;
      }
      if (hm.t >= 1) {
        // 到達器官
        if (hm.branch < 3) {
          // 器官 A, B, C 具受體 -> 累積反應
          endoState.organLevels[hm.branch] = Math.min(1, endoState.organLevels[hm.branch] + 0.16);
          endoState.sustainTimer = 8.5; // 維持持久調節
          endoStatusText.textContent = "多器官持久調節中";
          endoStatusText.setAttribute("fill", "#fbbf24");
        }
        hm.el.remove();
        endoState.hormones.splice(i, 1);
      } else {
        anyHormoneActive = true;
        const pos = getBloodPosition(hm.branch, hm.t, hm.offsetY);
        hm.el.setAttribute("cx", pos.x.toFixed(1));
        hm.el.setAttribute("cy", pos.y.toFixed(1));
        hm.el.setAttribute("opacity", "0.95");
      }
    }

    // 內分泌持久效應緩慢衰退
    if (endoState.sustainTimer > 0) {
      endoState.sustainTimer = Math.max(0, endoState.sustainTimer - dt);
    } else {
      let maxLvl = 0;
      for (let idx = 0; idx < 3; idx++) {
        if (endoState.organLevels[idx] > 0) {
          endoState.organLevels[idx] = Math.max(0, endoState.organLevels[idx] - dt * 0.085);
          maxLvl = Math.max(maxLvl, endoState.organLevels[idx]);
        }
      }
      if (maxLvl === 0 && !anyHormoneActive && endoState.active) {
        endoState.active = false;
        endoStatusText.textContent = "調節漸緩結束";
        endoStatusText.setAttribute("fill", "#94a3b8");
      }
    }

    updateOrganUI();

    // 4. 取樣波形歷史
    waveSampleAcc += rawDt;
    if (waveSampleAcc >= 0.05) {
      waveSampleAcc = 0;
      const avgEndo =
        (endoState.organLevels[0] + endoState.organLevels[1] + endoState.organLevels[2]) / 3;
      waveHistory.push({
        nerve: nerveState.organLevel,
        endo: avgEndo
      });
      if (waveHistory.length > WAVE_MAX_POINTS) {
        waveHistory.shift();
      }
      drawWaveform();
    }

    requestAnimationFrame(tick);
  }

  function spawnTransmitters(x, y) {
    for (let i = 0; i < 8; i++) {
      nerveState.transmitters.push({
        x,
        y,
        vx: (Math.random() - 0.2) * 38,
        vy: (Math.random() - 0.5) * 42,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.15
      });
    }
  }

  // ==================== 事件綁定 ====================
  btnTriggerBoth.addEventListener("click", () => {
    triggerNerve();
    triggerEndocrine();
  });
  btnTriggerNerve.addEventListener("click", triggerNerve);
  btnTriggerEndo.addEventListener("click", triggerEndocrine);
  btnReset.addEventListener("click", resetAll);

  scenarioSelect.addEventListener("change", (e) => {
    applyScenario(e.target.value);
  });

  speedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      speedBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      simSpeed = parseFloat(btn.dataset.speed);
    });
  });

  // 互動解說提示與點擊細胞觸發
  function flashElement(el) {
    el.classList.add("is-triggered");
    setTimeout(() => el.classList.remove("is-triggered"), 260);
  }

  ["nerve-stimulus-node", "neuron-1", "neuron-2", "neuron-3"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("clickable-cell");
    el.addEventListener("click", () => {
      flashElement(el);
      triggerNerve();
    });
  });

  const endocrineGlandEl = document.getElementById("endocrine-gland");
  if (endocrineGlandEl) {
    endocrineGlandEl.classList.add("clickable-cell");
    endocrineGlandEl.addEventListener("click", () => {
      flashElement(endocrineGlandEl);
      triggerEndocrine();
    });
  }

  document.querySelectorAll(".interactive-node").forEach((node) => {
    node.addEventListener("mouseenter", () => {
      const info = node.getAttribute("data-info");
      if (info) infoBanner.textContent = info;
    });
  });

  // 分頁切換
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });
    });
  });

  // ==================== TAB 2: 激素需要量與一生總量資料 ====================
  const HORMONES_DATA = [
    {
      name: "甲狀腺素 (Thyroxine, T4)",
      gland: "甲狀腺",
      dailyMg: 0.09, // ~90 µg/day
      dailyLabel: "約 80 ～ 100 微克 (µg)/天",
      bloodConc: "5 ～ 12 µg/dL（游離型僅 ~1 ng/dL）",
      analogy: (g) =>
        g < 1
          ? `約 ${(g * 1000).toFixed(0)} 毫克，不到一粒米重`
          : `約 ${g.toFixed(2)} 克，僅相當於 ${(g / 4).toFixed(2)} 顆方糖（半茶匙鹽不到）`,
      func: "調節全身細胞呼吸速率、基礎代謝率與體溫，並促進幼年腦部與骨骼發育。"
    },
    {
      name: "胰島素 (Insulin)",
      gland: "胰臟（胰島 β 細胞）",
      dailyMg: 1.4, // ~40 IU/day ≈ 1.4 mg
      dailyLabel: "約 1.2 ～ 2.0 毫克 (mg)/天",
      bloodConc: "5 ～ 20 µIU/mL（約 0.2 ～ 0.8 ng/mL）",
      analogy: (g) => `約 ${g.toFixed(1)} 克，約等於 ${(g / 5).toFixed(1)} 茶匙細砂糖的重量`,
      func: "飯後血糖升高時分泌，促使肝臟、肌肉與脂肪細胞吸收葡萄糖並儲存為肝糖。"
    },
    {
      name: "腎上腺素 (Epinephrine)",
      gland: "腎上腺髓質",
      dailyMg: 0.05, // 基礎 ~10-50 µg，含壓力突發平均 ~0.05 mg/day
      dailyLabel: "基礎約 10 ～ 50 微克 (µg)/天（壓力時急升）",
      bloodConc: "20 ～ 60 pg/mL（靜息時極微）",
      analogy: (g) =>
        g < 1
          ? `約 ${(g * 1000).toFixed(0)} 毫克，不到半顆方糖的 1/4`
          : `一生僅約 ${g.toFixed(2)} 克（不到半顆方糖），卻支撐了一生所有緊急應變！`,
      func: "面對緊張、恐懼或劇烈運動時快速升高心跳、血壓與血糖（戰或逃反應）。"
    },
    {
      name: "生長激素 (Growth Hormone, GH)",
      gland: "腦垂腺前葉",
      dailyMg: 0.65, // 成人~0.5mg, 青少年~1-2mg，全生涯平均 ~0.65 mg/day
      dailyLabel: "約 0.4 ～ 1.5 毫克 (mg)/天（青春期最高）",
      bloodConc: "0.5 ～ 5 ng/mL（夜間深睡脈衝升高）",
      analogy: (g) => `約 ${g.toFixed(1)} 克，大約 ${(g / 4).toFixed(1)} 顆方糖，卻決定了一生的身高與組織修復`,
      func: "刺激骨骼生長板與肌肉蛋白質合成，促進身體成長與細胞修復。"
    },
    {
      name: "褪黑激素 (Melatonin)",
      gland: "松果腺",
      dailyMg: 0.03, // ~30 µg/day
      dailyLabel: "約 10 ～ 80 微克 (µg)/天",
      bloodConc: "白天 <10 pg/mL；夜間 40 ～ 100 pg/mL",
      analogy: (g) =>
        g < 1
          ? `一生總量僅約 ${(g * 1000).toFixed(0)} 毫克（不到 1 克，約 ${(g / 0.02).toFixed(0)} 粒米）`
          : `約 ${g.toFixed(2)} 克，只比一顆小鈕扣輕`,
      func: "受光線抑制、黑暗時分泌，負責調控人體晝夜節律（生理時鐘）與睡眠週期。"
    },
    {
      name: "皮質醇 (Cortisol)",
      gland: "腎上腺皮質",
      dailyMg: 15.0, // ~10-20 mg/day
      dailyLabel: "約 10 ～ 20 毫克 (mg)/天",
      bloodConc: "50 ～ 200 ng/mL（清晨最高）",
      analogy: (g) => `約 ${g.toFixed(0)} 克，約等於 ${(g / 300).toFixed(2)} 瓶小礦泉水的重量（屬於分泌量較大的類固醇激素）`,
      func: "長期壓力反應與清醒節律調節，協助維持血糖穩定並抑制過度發炎。"
    },
    {
      name: "副甲狀腺素 (Parathyroid Hormone, PTH)",
      gland: "副甲狀腺",
      dailyMg: 0.15, // ~100-200 µg/day
      dailyLabel: "約 100 ～ 200 微克 (µg)/天",
      bloodConc: "10 ～ 65 pg/mL",
      analogy: (g) =>
        g < 1
          ? `約 ${(g * 1000).toFixed(0)} 毫克，不到 1/4 顆方糖`
          : `約 ${g.toFixed(2)} 克，僅相當於 ${(g / 4).toFixed(2)} 顆方糖（不到一茶匙鹽）`,
      func: "血鈣濃度下降時分泌，促進骨骼釋放鈣離子、腎臟再吸收鈣，並活化維生素 D 增加腸道鈣吸收。"
    },
    {
      name: "睪固酮 (Testosterone｜男性激素)",
      gland: "睪丸（萊迪氏細胞）",
      dailyMg: 5.0, // 成人男性 ~5-7 mg/day，全生涯平均約 5 mg/day
      dailyLabel: "成人約 5 ～ 7 毫克 (mg)/天",
      bloodConc: "300 ～ 1,000 ng/dL（3 ～ 10 ng/mL）",
      analogy: (g) => `約 ${g.toFixed(1)} 克，大約 ${(g / 150).toFixed(2)} 顆小蘋果的重量`,
      func: "促進男性第二性徵發育、精子生成，並維持肌肉量、骨密度與紅血球生成。"
    },
    {
      name: "雌二醇 (Estradiol｜女性激素)",
      gland: "卵巢（濾泡與黃體）",
      dailyMg: 0.12, // 育齡期 ~50-300 µg/day，全生涯平均約 0.12 mg/day
      dailyLabel: "育齡期約 50 ～ 300 微克 (µg)/天",
      bloodConc: "30 ～ 300 pg/mL（隨月經週期波動）",
      analogy: (g) =>
        g < 1
          ? `約 ${(g * 1000).toFixed(0)} 毫克，僅幾十粒米的重量`
          : `一生僅約 ${g.toFixed(2)} 克（不到 1 顆方糖），卻主導了女性一生的生理週期`,
      func: "促進女性第二性徵發育、子宮內膜增厚與排卵週期，並保護心血管與骨密度。"
    }
  ];

  const ageSlider = document.getElementById("age-slider");
  const ageDisplay = document.getElementById("age-display");
  const btnAge80 = document.getElementById("btn-age-80");
  const hormoneGrid = document.getElementById("hormone-grid");

  function renderHormones(age) {
    ageDisplay.textContent = age === 80 ? "80 歲（一生總量）" : `${age} 歲累積量`;
    hormoneGrid.innerHTML = "";

    // 用皮質醇 80 年作為相對條寬參考基準 (對數尺度讓微量激素也能看清)
    const maxLog = Math.log10(15 * 365 * 80 / 1000 + 1);

    HORMONES_DATA.forEach((h) => {
      const totalGrams = (h.dailyMg * 365 * age) / 1000;
      const displayTotal =
        totalGrams < 1
          ? `${(totalGrams * 1000).toFixed(0)} 毫克 (mg)`
          : `${totalGrams.toFixed(2)} 克 (g)`;
      const pct = Math.min(100, Math.max(6, (Math.log10(totalGrams + 1) / maxLog) * 100));

      const card = document.createElement("article");
      card.className = "hormone-card";
      card.innerHTML = `
        <div class="h-card-top">
          <div class="h-name">${h.name}</div>
          <span class="h-gland">${h.gland}</span>
        </div>
        <div class="h-metrics">
          <div class="metric-box">
            <div class="metric-label">每日平均分泌/需要量</div>
            <div class="metric-value">${h.dailyLabel}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">血液正常濃度</div>
            <div class="metric-value">${h.bloodConc}</div>
          </div>
        </div>
        <div class="h-lifetime-box">
          <div class="lifetime-row">
            <span class="metric-label">${age} 年累積總量</span>
            <span class="lifetime-val">${displayTotal}</span>
          </div>
          <div class="h-bar-bg">
            <div class="h-bar-fill" style="width: ${pct.toFixed(1)}%"></div>
          </div>
          <div class="h-analogy">${h.analogy(totalGrams)}</div>
        </div>
        <div class="h-function"><strong>主要生理作用：</strong>${h.func}</div>
      `;
      hormoneGrid.appendChild(card);
    });
  }

  ageSlider.addEventListener("input", (e) => {
    renderHormones(parseInt(e.target.value, 10));
  });

  btnAge80.addEventListener("click", () => {
    ageSlider.value = "80";
    renderHormones(80);
  });

  // ==================== 啟動 ====================
  initBloodCells();
  applyScenario("emergency");
  renderHormones(80);
  requestAnimationFrame(tick);
})();
