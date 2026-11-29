(() => {
  const simCanvas = document.getElementById("simCanvas");
  const simCtx = simCanvas.getContext("2d");
  const chartCanvas = document.getElementById("chartCanvas");
  const chartCtx = chartCanvas.getContext("2d");

  const scheduleBadge = document.getElementById("scheduleBadge");
  const bgValueEl = document.getElementById("bgValue");
  const dayValueEl = document.getElementById("dayValue");
  const scoreValueEl = document.getElementById("scoreValue");
  const statusHintEl = document.getElementById("statusHint");

  const scheduleModeBtn = document.getElementById("scheduleModeBtn");
  const challengeModeBtn = document.getElementById("challengeModeBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const autoHomeoBtn = document.getElementById("autoHomeoBtn");

  const insulinValEl = document.getElementById("insulinVal");
  const glucagonValEl = document.getElementById("glucagonVal");
  const adrenalineValEl = document.getElementById("adrenalineVal");
  const insulinBar = document.getElementById("insulinBar");
  const glucagonBar = document.getElementById("glucagonBar");
  const adrenalineBar = document.getElementById("adrenalineBar");

  const btnEat = document.getElementById("btnEat");
  const btnExercise = document.getElementById("btnExercise");
  const btnInsulin = document.getElementById("btnInsulin");
  const btnGlucagon = document.getElementById("btnGlucagon");
  const btnEpinephrine = document.getElementById("btnEpinephrine");

  const muscleMassSlider = document.getElementById("muscleMassSlider");
  const muscleMassVal = document.getElementById("muscleMassVal");
  const speedSlider = document.getElementById("speedSlider");
  const speedVal = document.getElementById("speedVal");

  const liverGlycogenVal = document.getElementById("liverGlycogenVal");
  const muscleGlycogenVal = document.getElementById("muscleGlycogenVal");
  const fatVal = document.getElementById("fatVal");

  const gameOverBanner = document.getElementById("gameOverBanner");
  const gameOverTitle = document.getElementById("gameOverTitle");
  const gameOverDesc = document.getElementById("gameOverDesc");
  const restartAfterFailBtn = document.getElementById("restartAfterFailBtn");

  const molToggleBtns = document.querySelectorAll(".mol-toggle[data-mol]");
  const toggleAllMolBtn = document.getElementById("toggleAllMolBtn");
  const chartToggleBtns = document.querySelectorAll(".mol-toggle[data-chart]");
  const toggleAllChartBtn = document.getElementById("toggleAllChartBtn");

  const visibleMols = {
    glucose: true,
    insulin: true,
    glucagon: true,
    adrenaline: true,
    atp: true,
  };

  const visibleCharts = {
    bg: true,
    ins: true,
    glu: true,
    adr: true,
  };

  const COLOR_TO_MOL = {
    "#f43f5e": "glucose",
    "#38bdf8": "insulin",
    "#fb923c": "glucagon",
    "#facc15": "adrenaline",
  };

  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

  // Simulation State
  let simW = 860;
  let simH = 510;
  let chartW = 860;
  let chartH = 155;

  let bloodGlucose = 95;
  let insulin = 15; // 0..100
  let glucagon = 15; // 0..100
  let adrenaline = 0; // 0..100
  let liverGlycogen = 500; // 0..1000
  let muscleGlycogen = 800; // 0..1800
  let fatStorage = 1000; // 200..2500

  let muscleMass = 1.0;
  let simSpeed = 1.0;
  let autoHomeostasis = true;
  let scheduleEnabled = true;
  let challengeMode = false;
  let paused = false;
  let failed = false;

  let simMinutes = 8 * 60; // Start at 08:00
  let daysSurvived = 0;
  let score = 0;
  let lastTime = performance.now();
  let rafId = null;

  // Rolling history for chart
  const history = []; // { bg, ins, glu, adr }
  const MAX_HISTORY = 240;
  let historyAccum = 0;

  // Visual particles in bloodstream & ATP bursts
  const particles = []; // { from, to, t, speed, color, type, r }
  const atpBursts = []; // { x, y, life }
  const organRipples = []; // { x, y, color, life, label }
  let hoveredOrgan = null;

  // Organ positions (normalized 0..1 in simCanvas)
  const ORGANS = {
    heart: { x: 0.50, y: 0.49, label: "全身循環", icon: "🩸", color: "#e11d48" },
    brain: { x: 0.50, y: 0.13, label: "腦部（持續耗糖）", icon: "🧠", color: "#38bdf8" },
    adrenal: { x: 0.17, y: 0.18, label: "腎上腺（緊急分泌）", icon: "⚡", color: "#facc15" },
    intestine: { x: 0.15, y: 0.50, label: "小腸（進食吸收）", icon: "🍞", color: "#f43f5e" },
    adipose: { x: 0.17, y: 0.82, label: "脂肪組織（長期儲存）", icon: "☁️", color: "#facc15" },
    pancreas: { x: 0.50, y: 0.85, label: "胰臟（激素分泌）", icon: "💊", color: "#f59e0b" },
    liver: { x: 0.83, y: 0.20, label: "肝臟（肝糖雙向）", icon: "🏭", color: "#10b981" },
    muscle: { x: 0.83, y: 0.78, label: "骨骼肌（儲糖/運動）", icon: "💪", color: "#a78bfa" },
  };

  function resizeCanvases() {
    const sRect = simCanvas.getBoundingClientRect();
    simW = Math.max(320, Math.floor(sRect.width));
    simH = Math.max(220, Math.floor(sRect.height));
    simCanvas.width = Math.floor(simW * DPR);
    simCanvas.height = Math.floor(simH * DPR);
    simCtx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const cRect = chartCanvas.getBoundingClientRect();
    chartW = Math.max(320, Math.floor(cRect.width));
    chartH = Math.max(110, Math.floor(cRect.height));
    chartCanvas.width = Math.floor(chartW * DPR);
    chartCanvas.height = Math.floor(chartH * DPR);
    chartCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function spawnParticle(fromKey, toKey, color, speed = 0.7) {
    if (particles.length > 90) particles.shift();
    particles.push({
      from: ORGANS[fromKey],
      to: ORGANS[toKey],
      t: 0,
      speed: speed * (0.85 + Math.random() * 0.3),
      color,
      type: COLOR_TO_MOL[color] || "glucose",
      r: color === "#f43f5e" ? 4.5 : 3.6,
    });
  }

  function spawnAtpBurst(organKey) {
    const org = ORGANS[organKey];
    atpBursts.push({
      x: org.x * simW + (Math.random() - 0.5) * 34,
      y: org.y * simH + (Math.random() - 0.5) * 24,
      life: 1.0,
    });
  }

  function getScheduleState(hour) {
    if (hour >= 7 && hour < 8.5) return { label: "早餐吸收中", bgDelta: 4.2, type: "eat" };
    if (hour >= 12 && hour < 13.5) return { label: "午餐吸收中", bgDelta: 4.5, type: "eat" };
    if (hour >= 15 && hour < 16) return { label: "午後飢餓", bgDelta: -2.2, type: "hungry" };
    if (hour >= 16.5 && hour < 17.5) return { label: "運動打球", bgDelta: -4.0, type: "exercise" };
    if (hour >= 18 && hour < 19.5) return { label: "晚餐吸收中", bgDelta: 4.2, type: "eat" };
    if (hour >= 22 || hour < 6) return { label: "睡眠基礎代謝", bgDelta: -1.1, type: "sleep" };
    return { label: "日常活動", bgDelta: -0.6, type: "normal" };
  }

  function spawnOrganRipple(organKey, label) {
    const org = ORGANS[organKey];
    if (!org) return;
    organRipples.push({
      x: org.x * simW,
      y: org.y * simH,
      color: org.color,
      life: 1.0,
      label,
    });
  }

  function triggerEat() {
    if (failed) return;
    bloodGlucose = clamp(bloodGlucose + 18, 25, 240);
    for (let i = 0; i < 6; i++) spawnParticle("intestine", "heart", "#f43f5e", 0.9);
    spawnOrganRipple("intestine", "+葡萄糖入血");
  }

  function emitAdrenalineFlow(amount, speed, rippleLabel) {
    adrenaline = clamp(adrenaline + amount, 0, 100);
    // Secreted by adrenal gland into bloodstream, then transported to liver & muscle
    spawnParticle("adrenal", "heart", "#facc15", speed);
    spawnParticle("heart", "liver", "#facc15", speed);
    spawnParticle("heart", "muscle", "#facc15", speed);
    spawnOrganRipple("adrenal", rippleLabel);
  }

  function triggerExercise() {
    if (failed) return;
    const burn = 8 + muscleMass * 4;
    bloodGlucose = clamp(bloodGlucose - burn * 0.65, 25, 240);
    muscleGlycogen = Math.max(0, muscleGlycogen - burn * 1.4);
    for (let i = 0; i < 4; i++) {
      spawnParticle("heart", "muscle", "#f43f5e", 1.1);
      spawnAtpBurst("muscle");
    }
    spawnOrganRipple("muscle", "運動消耗＋ATP");
    emitAdrenalineFlow(22, 1.05, "運動誘發腎上腺素");
  }

  function triggerInsulin() {
    if (failed) return;
    insulin = clamp(insulin + 26, 0, 100);
    spawnParticle("pancreas", "heart", "#38bdf8", 1.0);
    spawnParticle("heart", "liver", "#38bdf8", 0.95);
    spawnParticle("heart", "muscle", "#38bdf8", 0.95);
    spawnParticle("heart", "adipose", "#38bdf8", 0.95);
    spawnParticle("heart", "adipose", "#f43f5e", 0.85);
    spawnOrganRipple("pancreas", "分泌胰島素");
  }

  function triggerGlucagon() {
    if (failed) return;
    glucagon = clamp(glucagon + 26, 0, 100);
    spawnParticle("pancreas", "heart", "#fb923c", 1.0);
    spawnParticle("heart", "liver", "#fb923c", 0.95);
    spawnOrganRipple("pancreas", "分泌升糖素");
  }

  function triggerEpinephrine() {
    if (failed) return;
    emitAdrenalineFlow(45, 1.15, "分泌腎上腺素");
  }

  function triggerLiverAction() {
    if (failed) return;
    if (bloodGlucose >= 95 && liverGlycogen < 980) {
      const store = Math.min(24, 1000 - liverGlycogen);
      liverGlycogen += store;
      bloodGlucose = clamp(bloodGlucose - store * 0.65, 25, 240);
      for (let i = 0; i < 4; i++) spawnParticle("heart", "liver", "#f43f5e", 0.95);
      spawnOrganRipple("liver", "合成肝糖儲存");
    } else if (liverGlycogen > 10) {
      const release = Math.min(24, liverGlycogen);
      liverGlycogen -= release;
      bloodGlucose = clamp(bloodGlucose + release * 0.65, 25, 240);
      for (let i = 0; i < 4; i++) spawnParticle("liver", "heart", "#f43f5e", 0.95);
      spawnOrganRipple("liver", "拆解肝糖升糖");
    }
  }

  function triggerAdiposeAction() {
    if (failed) return;
    if (bloodGlucose > 55 && fatStorage < 2480) {
      fatStorage = Math.min(2500, fatStorage + 24);
      bloodGlucose = clamp(bloodGlucose - 12, 25, 240);
      for (let i = 0; i < 4; i++) spawnParticle("heart", "adipose", "#f43f5e", 0.9);
      spawnOrganRipple("adipose", "轉化為脂肪儲存");
    }
  }

  function triggerBrainAction() {
    if (failed) return;
    bloodGlucose = clamp(bloodGlucose - 6, 25, 240);
    for (let i = 0; i < 3; i++) {
      spawnParticle("heart", "brain", "#f43f5e", 1.0);
      spawnAtpBurst("brain");
    }
    spawnOrganRipple("brain", "思考耗糖＋ATP");
  }

  function resetSimulation() {
    bloodGlucose = 95;
    insulin = 15;
    glucagon = 15;
    adrenaline = 0;
    liverGlycogen = 500;
    muscleGlycogen = 800 * muscleMass;
    fatStorage = 1000;
    simMinutes = 8 * 60;
    daysSurvived = 0;
    score = 0;
    failed = false;
    paused = false;
    particles.length = 0;
    atpBursts.length = 0;
    history.length = 0;
    gameOverBanner.hidden = true;
    pauseBtn.textContent = "⏸️ 暫停";
    updateUI(getScheduleState(8));
  }

  function stepSimulation(dt) {
    if (paused || failed) return;

    // Advance clock: 1 real sec at 1.0x = 40 simulated minutes (1 day = 36s)
    simMinutes += dt * 40 * simSpeed;
    if (simMinutes >= 24 * 60) {
      simMinutes -= 24 * 60;
      daysSurvived += 1;
    }

    const hour = simMinutes / 60;
    const sched = scheduleEnabled
      ? getScheduleState(hour)
      : { label: "手動實驗中", bgDelta: -0.4, type: "normal" };

    // 1. Basal brain + tissue consumption
    bloodGlucose -= 1.4 * dt * simSpeed;
    if (Math.random() < 0.14 * simSpeed) {
      spawnParticle("heart", "brain", "#f43f5e", 0.85);
      spawnAtpBurst("brain");
    }

    // 2. Schedule event effect
    bloodGlucose += sched.bgDelta * dt * simSpeed;
    if (sched.type === "eat" && Math.random() < 0.25 * simSpeed) {
      spawnParticle("intestine", "heart", "#f43f5e", 0.85);
    } else if (sched.type === "exercise") {
      // Exercise directly stimulates adrenal medulla to secrete adrenaline
      if (adrenaline < 45) {
        adrenaline = Math.min(45, adrenaline + 22 * dt * simSpeed);
      }
      if (Math.random() < 0.25 * simSpeed) {
        muscleGlycogen = Math.max(0, muscleGlycogen - 4 * dt * simSpeed);
        spawnParticle("heart", "muscle", "#f43f5e", 1.0);
        spawnAtpBurst("muscle");
        spawnParticle("adrenal", "heart", "#facc15", 1.0);
        spawnParticle("heart", "liver", "#facc15", 1.0);
        spawnParticle("heart", "muscle", "#facc15", 1.0);
      }
    }

    // 3. Auto Homeostasis (Pancreas feedback)
    if (autoHomeostasis) {
      const adrenalineSuppress = adrenaline > 20;
      if (adrenalineSuppress) {
        // Sympathetic/adrenaline surge inhibits pancreatic insulin release
        insulin = clamp(insulin - (adrenaline / 100) * 18 * dt * simSpeed, 5, 100);
      }
      if (bloodGlucose > 105 && !adrenalineSuppress) {
        const excess = bloodGlucose - 105;
        insulin = clamp(insulin + excess * 0.45 * dt * simSpeed, 0, 100);
        glucagon = clamp(glucagon - 12 * dt * simSpeed, 5, 100);
        if (Math.random() < 0.12 * simSpeed) spawnParticle("pancreas", "heart", "#38bdf8", 0.9);
      } else if (bloodGlucose < 78) {
        const deficit = 78 - bloodGlucose;
        glucagon = clamp(glucagon + deficit * 0.55 * dt * simSpeed, 0, 100);
        insulin = clamp(insulin - 12 * dt * simSpeed, 5, 100);
        if (Math.random() < 0.12 * simSpeed) spawnParticle("pancreas", "heart", "#fb923c", 0.9);
      } else {
        if (!adrenalineSuppress) insulin += (15 - insulin) * 0.4 * dt * simSpeed;
        glucagon += (15 - glucagon) * 0.4 * dt * simSpeed;
      }
    } else {
      // Natural hormone decay when manual
      insulin = Math.max(0, insulin - 6.5 * dt * simSpeed);
      glucagon = Math.max(0, glucagon - 6.5 * dt * simSpeed);
    }
    adrenaline = Math.max(0, adrenaline - 14 * dt * simSpeed);

    // 4. Hormone effects on Liver, Muscle, Adipose
    if (insulin > 20) {
      const rate = ((insulin - 15) / 85) * 8.5 * dt * simSpeed;
      if (bloodGlucose > 55) {
        const liverTake = Math.min(rate * 0.55, 1000 - liverGlycogen);
        const muscleMax = 1200 * muscleMass;
        const muscleTake = Math.min(rate * 0.45 * muscleMass, muscleMax - muscleGlycogen);
        const fatTake = liverGlycogen > 850 ? rate * 0.4 : rate * 0.15;

        liverGlycogen += liverTake;
        muscleGlycogen += muscleTake;
        fatStorage = Math.min(2500, fatStorage + fatTake);
        bloodGlucose -= (liverTake + muscleTake + fatTake) * 0.8;

        if (Math.random() < 0.18 * simSpeed) {
          if (liverTake > 0) spawnParticle("heart", "liver", "#f43f5e", 0.85);
          if (muscleTake > 0) spawnParticle("heart", "muscle", "#f43f5e", 0.85);
        }
        if (fatTake > 0 && Math.random() < 0.16 * simSpeed) {
          spawnParticle("heart", "adipose", "#f43f5e", 0.8);
        }
      }
    }

    if (glucagon > 20 && liverGlycogen > 5) {
      const release = Math.min(((glucagon - 15) / 85) * 9.5 * dt * simSpeed, liverGlycogen);
      liverGlycogen -= release;
      bloodGlucose += release * 0.95;
      if (Math.random() < 0.18 * simSpeed) {
        spawnParticle("liver", "heart", "#f43f5e", 0.95);
      }
    }

    if (adrenaline > 10) {
      if (liverGlycogen > 5) {
        const surge = Math.min((adrenaline / 100) * 16 * dt * simSpeed, liverGlycogen);
        liverGlycogen -= surge;
        bloodGlucose += surge * 1.1;
        if (Math.random() < 0.22 * simSpeed) {
          spawnParticle("adrenal", "heart", "#facc15", 1.1);
          spawnParticle("heart", "liver", "#facc15", 1.1);
          spawnParticle("liver", "heart", "#f43f5e", 1.2);
        }
      }
      if (muscleGlycogen > 5) {
        // Muscle lacks glucose-6-phosphatase; adrenaline mobilizes muscle glycogen into local ATP
        const muscleBurn = Math.min((adrenaline / 100) * 10 * muscleMass * dt * simSpeed, muscleGlycogen);
        muscleGlycogen -= muscleBurn;
        if (Math.random() < 0.2 * simSpeed) {
          spawnParticle("heart", "muscle", "#facc15", 1.1);
          spawnAtpBurst("muscle");
        }
      }
    }

    bloodGlucose = clamp(bloodGlucose, 25, 240);

    // 5. Scoring & Challenge Mode check
    if (bloodGlucose >= 70 && bloodGlucose <= 110) {
      score += Math.round(12 * dt * simSpeed);
    } else {
      score = Math.max(0, score - Math.round(15 * dt * simSpeed));
    }

    if (challengeMode) {
      if (bloodGlucose > 150) {
        failed = true;
        gameOverTitle.textContent = "高血糖危機！";
        gameOverDesc.textContent = `血糖飆升至 ${Math.round(bloodGlucose)} mg/dL（>150），請適時注射胰島素或運動消耗。`;
        gameOverBanner.hidden = false;
      } else if (bloodGlucose < 50) {
        failed = true;
        gameOverTitle.textContent = "低血糖昏迷！";
        gameOverDesc.textContent = `血糖降至 ${Math.round(bloodGlucose)} mg/dL（<50），腦部缺乏葡萄糖供應！`;
        gameOverBanner.hidden = false;
      }
    }

    // 6. Update particles & ATP bursts
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.t += dt * p.speed * simSpeed;
      if (p.t >= 1) particles.splice(i, 1);
    }
    for (let i = atpBursts.length - 1; i >= 0; i--) {
      atpBursts[i].life -= dt * 1.4 * simSpeed;
      if (atpBursts[i].life <= 0) atpBursts.splice(i, 1);
    }
    for (let i = organRipples.length - 1; i >= 0; i--) {
      organRipples[i].life -= dt * 1.6;
      if (organRipples[i].life <= 0) organRipples.splice(i, 1);
    }

    // 7. Record chart history (~10 Hz)
    historyAccum += dt * simSpeed;
    if (historyAccum >= 0.1) {
      historyAccum = 0;
      history.push({ bg: bloodGlucose, ins: insulin, glu: glucagon, adr: adrenaline });
      if (history.length > MAX_HISTORY) history.shift();
    }

    updateUI(sched);
  }

  function updateUI(sched) {
    const h = Math.floor(simMinutes / 60);
    const m = Math.floor(simMinutes % 60);
    const hh = String(h).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    scheduleBadge.textContent = `${hh}:${mm} ｜ ${sched.label}`;

    const bgInt = Math.round(bloodGlucose);
    bgValueEl.textContent = `${bgInt} mg/dL`;
    bgValueEl.classList.remove("high", "low", "ok");
    if (bgInt > 110) {
      bgValueEl.classList.add("high");
      statusHintEl.textContent = bgInt > 150 ? "⚠️ 嚴重高血糖" : "偏高（建議胰島素/運動）";
    } else if (bgInt < 70) {
      bgValueEl.classList.add("low");
      statusHintEl.textContent = bgInt < 50 ? "⚠️ 嚴重低血糖" : "偏低（建議進食/升糖素）";
    } else {
      bgValueEl.classList.add("ok");
      statusHintEl.textContent = "✅ 血糖恆定正常";
    }

    dayValueEl.textContent = `${daysSurvived} 天`;
    scoreValueEl.textContent = String(score);

    insulinValEl.textContent = `${Math.round(insulin)}%`;
    glucagonValEl.textContent = `${Math.round(glucagon)}%`;
    adrenalineValEl.textContent = `${Math.round(adrenaline)}%`;
    insulinBar.style.width = `${insulin}%`;
    glucagonBar.style.width = `${glucagon}%`;
    adrenalineBar.style.width = `${adrenaline}%`;

    liverGlycogenVal.textContent = String(Math.round(liverGlycogen));
    muscleGlycogenVal.textContent = String(Math.round(muscleGlycogen));
    fatVal.textContent = String(Math.round(fatStorage));
  }

  function drawGlycogenBranch(cx, cy, amount, maxAmount, color, branches = 5) {
    const ratio = clamp(amount / maxAmount, 0, 1);
    const maxBeads = 4;
    const totalBeads = Math.round(ratio * branches * maxBeads);

    simCtx.save();
    let drawn = 0;
    for (let b = 0; b < branches; b++) {
      const ang = -Math.PI * 0.8 + (b / (branches - 1)) * Math.PI * 0.6;
      let px = cx;
      let py = cy;
      for (let k = 1; k <= maxBeads; k++) {
        if (drawn >= totalBeads) break;
        const nx = px + Math.cos(ang) * 9;
        const ny = py + Math.sin(ang) * 9;
        simCtx.strokeStyle = "rgba(255,255,255,0.35)";
        simCtx.lineWidth = 1.5;
        simCtx.beginPath();
        simCtx.moveTo(px, py);
        simCtx.lineTo(nx, ny);
        simCtx.stroke();

        simCtx.fillStyle = color;
        simCtx.beginPath();
        simCtx.arc(nx, ny, 3.3, 0, Math.PI * 2);
        simCtx.fill();

        px = nx;
        py = ny;
        drawn++;
      }
    }
    simCtx.restore();
  }

  function getOrganCardSize(key) {
    if (key === "heart") return { w: 114, h: 58 };
    if (key === "liver") return { w: 138, h: 76 };
    if (key === "muscle") {
      const scale = 1 + (muscleMass - 1) * 0.14;
      return { w: Math.round(138 * scale), h: Math.round(76 * scale) };
    }
    return { w: 138, h: 58 };
  }

  function drawSimCanvas() {
    simCtx.clearRect(0, 0, simW, simH);

    // Draw blood vessels connecting central circulation hub to each organ
    const hub = ORGANS.heart;
    const hx = hub.x * simW;
    const hy = hub.y * simH;

    Object.entries(ORGANS).forEach(([key, org]) => {
      if (key === "heart") return;
      const ox = org.x * simW;
      const oy = org.y * simH;

      simCtx.strokeStyle = "rgba(244, 63, 94, 0.24)";
      simCtx.lineWidth = key === "muscle" ? 10 + (muscleMass - 1) * 4 : 10;
      simCtx.lineCap = "round";
      simCtx.beginPath();
      simCtx.moveTo(hx, hy);
      simCtx.lineTo(ox, oy);
      simCtx.stroke();
    });

    // Draw flowing glucose & hormone particles
    for (const p of particles) {
      if (!visibleMols[p.type]) continue;
      const x = p.from.x * simW + (p.to.x - p.from.x) * simW * p.t;
      const y = p.from.y * simH + (p.to.y - p.from.y) * simH * p.t;
      simCtx.fillStyle = p.color;
      simCtx.beginPath();
      simCtx.arc(x, y, p.r, 0, Math.PI * 2);
      simCtx.fill();
    }

    // Draw organ nodes + internal molecular storage visuals
    Object.entries(ORGANS).forEach(([key, org]) => {
      const ox = org.x * simW;
      const oy = org.y * simH;
      const { w: cardW, h: cardH } = getOrganCardSize(key);

      simCtx.fillStyle = hoveredOrgan === key ? "#334155" : "#1e293b";
      simCtx.strokeStyle = org.color;
      simCtx.lineWidth = hoveredOrgan === key ? 3 : 2;
      simCtx.beginPath();
      simCtx.roundRect(ox - cardW / 2, oy - cardH / 2, cardW, cardH, 12);
      simCtx.fill();
      simCtx.stroke();

      simCtx.fillStyle = "#f8fafc";
      simCtx.font = "600 12.5px system-ui, sans-serif";
      simCtx.textAlign = "center";
      const labelText = key === "muscle"
        ? `${org.icon} 骨骼肌（${muscleMass.toFixed(1)}×）`
        : `${org.icon} ${org.label}`;
      simCtx.fillText(labelText, ox, oy - cardH / 2 + 18);

      if (key === "liver") {
        drawGlycogenBranch(ox, oy + 22, liverGlycogen, 1000, "#34d399");
      } else if (key === "muscle") {
        const muscleBranches = 5 + Math.round((muscleMass - 1) * 2);
        drawGlycogenBranch(ox, oy + cardH * 0.28, muscleGlycogen, 1200 * muscleMass, "#c4b5fd", muscleBranches);
      } else if (key === "adipose") {
        const fatR = clamp((fatStorage / 2500) * 14, 4, 15);
        simCtx.fillStyle = "#facc15";
        simCtx.beginPath();
        simCtx.arc(ox, oy + 12, fatR, 0, Math.PI * 2);
        simCtx.fill();
      } else if (key === "heart") {
        simCtx.fillStyle = bloodGlucose > 110 ? "#fb923c" : bloodGlucose < 70 ? "#f43f5e" : "#34d399";
        simCtx.font = "700 14px system-ui, sans-serif";
        simCtx.fillText(`${Math.round(bloodGlucose)} mg/dL`, ox, oy + 14);
      }
    });

    // Draw organ click ripples & floating feedback labels
    for (const r of organRipples) {
      simCtx.save();
      simCtx.globalAlpha = clamp(r.life, 0, 1);
      simCtx.strokeStyle = r.color;
      simCtx.lineWidth = 3;
      const rad = 36 + (1 - r.life) * 34;
      simCtx.beginPath();
      simCtx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      simCtx.stroke();

      simCtx.fillStyle = "#f8fafc";
      simCtx.font = "700 12.5px system-ui, sans-serif";
      simCtx.textAlign = "center";
      simCtx.fillText(r.label, r.x, r.y - 36 - (1 - r.life) * 18);
      simCtx.restore();
    }

    // Draw ATP bursts
    if (visibleMols.atp) {
      for (const b of atpBursts) {
        simCtx.save();
        simCtx.globalAlpha = clamp(b.life, 0, 1);
        simCtx.fillStyle = "#a78bfa";
        simCtx.font = "700 12px system-ui, sans-serif";
        simCtx.textAlign = "center";
        simCtx.fillText("⚡ATP", b.x, b.y - (1 - b.life) * 16);
        simCtx.restore();
      }
    }
  }

  function drawChartCanvas() {
    chartCtx.clearRect(0, 0, chartW, chartH);

    const minY = 30;
    const maxY = 180;
    const yOf = (val) => chartH - ((clamp(val, minY, maxY) - minY) / (maxY - minY)) * chartH;

    // Normal range 70-110 green band
    const y110 = yOf(110);
    const y70 = yOf(70);
    chartCtx.fillStyle = "rgba(16, 185, 129, 0.14)";
    chartCtx.fillRect(0, y110, chartW, y70 - y110);

    // Threshold lines: 150, 110, 70, 50
    [
      { val: 150, color: "rgba(251, 146, 60, 0.45)", label: "150" },
      { val: 110, color: "rgba(16, 185, 129, 0.4)", label: "110" },
      { val: 70, color: "rgba(16, 185, 129, 0.4)", label: "70" },
      { val: 50, color: "rgba(244, 63, 94, 0.45)", label: "50" },
    ].forEach((line) => {
      const y = yOf(line.val);
      chartCtx.strokeStyle = line.color;
      chartCtx.setLineDash([4, 4]);
      chartCtx.beginPath();
      chartCtx.moveTo(0, y);
      chartCtx.lineTo(chartW, y);
      chartCtx.stroke();
      chartCtx.setLineDash([]);
      chartCtx.fillStyle = "rgba(148, 163, 184, 0.85)";
      chartCtx.font = "11px sans-serif";
      chartCtx.fillText(line.label, 6, y - 3);
    });

    if (history.length < 2) return;
    const stepX = chartW / (MAX_HISTORY - 1);
    const startX = chartW - (history.length - 1) * stepX;
    const yOfPct = (pct) => chartH - (clamp(pct, 0, 100) / 100) * (chartH - 12) - 6;

    const drawSeries = (getY, color, width, alpha = 1) => {
      chartCtx.save();
      chartCtx.globalAlpha = alpha;
      chartCtx.beginPath();
      chartCtx.strokeStyle = color;
      chartCtx.lineWidth = width;
      history.forEach((pt, i) => {
        const x = startX + i * stepX;
        const y = getY(pt);
        if (i === 0) chartCtx.moveTo(x, y);
        else chartCtx.lineTo(x, y);
      });
      chartCtx.stroke();
      chartCtx.restore();
    };

    // Hormone curves (0-100%)
    if (visibleCharts.ins) drawSeries((pt) => yOfPct(pt.ins), "#38bdf8", 1.6, 0.8);
    if (visibleCharts.glu) drawSeries((pt) => yOfPct(pt.glu), "#fb923c", 1.6, 0.8);
    if (visibleCharts.adr) drawSeries((pt) => yOfPct(pt.adr), "#facc15", 1.6, 0.85);
    // Blood glucose curve (mg/dL)
    if (visibleCharts.bg) drawSeries((pt) => yOf(pt.bg), "#f43f5e", 2.5, 1);
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    stepSimulation(dt);
    drawSimCanvas();
    drawChartCanvas();
    rafId = requestAnimationFrame(loop);
  }

  // Event bindings
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  window.addEventListener("resize", resizeCanvases);

  btnEat.addEventListener("click", triggerEat);
  btnExercise.addEventListener("click", triggerExercise);
  btnInsulin.addEventListener("click", triggerInsulin);
  btnGlucagon.addEventListener("click", triggerGlucagon);
  btnEpinephrine.addEventListener("click", triggerEpinephrine);
  resetBtn.addEventListener("click", resetSimulation);
  restartAfterFailBtn.addEventListener("click", resetSimulation);

  autoHomeoBtn.addEventListener("click", () => {
    autoHomeostasis = !autoHomeostasis;
    autoHomeoBtn.classList.toggle("active", autoHomeostasis);
    autoHomeoBtn.textContent = autoHomeostasis ? "🤖 自動生理恆定：開" : "🤖 自動生理恆定：關（手動調控）";
  });

  scheduleModeBtn.addEventListener("click", () => {
    scheduleEnabled = !scheduleEnabled;
    scheduleModeBtn.classList.toggle("active", scheduleEnabled);
    scheduleModeBtn.textContent = scheduleEnabled ? "🕒 24H作息：開" : "🕒 24H作息：關";
  });

  challengeModeBtn.addEventListener("click", () => {
    challengeMode = !challengeMode;
    challengeModeBtn.classList.toggle("active", challengeMode);
    challengeModeBtn.textContent = challengeMode ? "🏆 挑戰模式（會結束）" : "🎓 自由教學模式";
    if (!challengeMode && failed) {
      failed = false;
      gameOverBanner.hidden = true;
    }
  });

  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "▶️ 繼續" : "⏸️ 暫停";
  });

  muscleMassSlider.addEventListener("input", () => {
    const prevMass = muscleMass;
    muscleMass = Number(muscleMassSlider.value);
    muscleGlycogen = clamp(muscleGlycogen * (muscleMass / prevMass), 0, 1200 * muscleMass);
    muscleMassVal.textContent = `${muscleMass.toFixed(1)}×`;
    muscleGlycogenVal.textContent = String(Math.round(muscleGlycogen));
  });

  speedSlider.addEventListener("input", () => {
    simSpeed = Number(speedSlider.value);
    speedVal.textContent = `${simSpeed.toFixed(1)}×`;
  });

  document.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === "i") triggerInsulin();
    else if (k === "g") triggerGlucagon();
    else if (k === "e") triggerEpinephrine();
  });

  window.addEventListener("beforeunload", () => {
    if (rafId) cancelAnimationFrame(rafId);
  });

  function bindToggleGroup(btns, allBtn, stateObj, dataAttr) {
    const syncUI = () => {
      let anyVisible = false;
      btns.forEach((btn) => {
        const on = Boolean(stateObj[btn.dataset[dataAttr]]);
        btn.classList.toggle("active", on);
        if (on) anyVisible = true;
      });
      allBtn.textContent = anyVisible ? "👁️ 全部隱藏" : "👁️ 全部顯示";
    };

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset[dataAttr];
        stateObj[key] = !stateObj[key];
        syncUI();
      });
    });

    allBtn.addEventListener("click", () => {
      const nextState = !Object.values(stateObj).some(Boolean);
      Object.keys(stateObj).forEach((k) => {
        stateObj[k] = nextState;
      });
      syncUI();
    });
  }

  bindToggleGroup(molToggleBtns, toggleAllMolBtn, visibleMols, "mol");
  bindToggleGroup(chartToggleBtns, toggleAllChartBtn, visibleCharts, "chart");

  function hitTestOrgan(clientX, clientY) {
    const rect = simCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((clientX - rect.left) / rect.width) * simW;
    const y = ((clientY - rect.top) / rect.height) * simH;

    for (const [key, org] of Object.entries(ORGANS)) {
      if (key === "heart") continue;
      const ox = org.x * simW;
      const oy = org.y * simH;
      const { w: cardW, h: cardH } = getOrganCardSize(key);
      if (
        x >= ox - cardW / 2 &&
        x <= ox + cardW / 2 &&
        y >= oy - cardH / 2 &&
        y <= oy + cardH / 2
      ) {
        return key;
      }
    }
    return null;
  }

  simCanvas.addEventListener("pointermove", (e) => {
    hoveredOrgan = hitTestOrgan(e.clientX, e.clientY);
    simCanvas.style.cursor = hoveredOrgan ? "pointer" : "default";
  });

  simCanvas.addEventListener("pointerleave", () => {
    hoveredOrgan = null;
    simCanvas.style.cursor = "default";
  });

  simCanvas.addEventListener("pointerdown", (e) => {
    const hit = hitTestOrgan(e.clientX, e.clientY);
    if (!hit) return;
    if (hit === "intestine") triggerEat();
    else if (hit === "muscle") triggerExercise();
    else if (hit === "adrenal") triggerEpinephrine();
    else if (hit === "liver") triggerLiverAction();
    else if (hit === "adipose") triggerAdiposeAction();
    else if (hit === "brain") triggerBrainAction();
    else if (hit === "pancreas") {
      if (bloodGlucose >= 95) triggerInsulin();
      else triggerGlucagon();
    }
  });

  // Init
  resizeCanvases();
  updateUI(getScheduleState(8));
  rafId = requestAnimationFrame(loop);
})();
