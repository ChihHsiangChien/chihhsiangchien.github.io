(() => {
    // DOM Elements
    const simCanvas = document.getElementById('sim-canvas');
    const simCtx = simCanvas.getContext('2d');
    const curveCanvas = document.getElementById('curve-canvas');
    const curveCtx = curveCanvas.getContext('2d');

    const phDisplay = document.getElementById('ph-display');
    const phBadge = document.getElementById('ph-badge');
    const phMarker = document.getElementById('ph-marker');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    const volumeDisplay = document.getElementById('volume-display');
    const addedNaohTotalSpan = document.getElementById('added-naoh-total');
    const equivHint = document.getElementById('equiv-hint');

    const hclSlider = document.getElementById('hcl-amount');
    const hclValueSpan = document.getElementById('hcl-amount-value');
    const naohSlider = document.getElementById('naoh-amount');
    const naohValueSpan = document.getElementById('naoh-amount-value');

    const addBtn = document.getElementById('add-btn');
    const autoBtn = document.getElementById('auto-btn');
    const toggleBtn = document.getElementById('toggle-btn');
    const resetBtn = document.getElementById('reset-btn');
    const indicatorBtns = document.querySelectorAll('.indicator-btn');

    const countEls = {
        H: document.getElementById('count-H'),
        OH: document.getElementById('count-OH'),
        H2O: document.getElementById('count-H2O'),
        Cl: document.getElementById('count-Cl'),
        Na: document.getElementById('count-Na')
    };
    const spectatorCards = document.querySelectorAll('.particle-stat.spectator, .particle-stat[data-type="H2O"]');

    // Simulation State
    let initialH = 50;
    let addedNaOH = 0;
    let currentPH = 1.0;
    let indicatorMode = 'phenolphthalein'; // 'phenolphthalein' | 'universal'
    let ionsDimmed = false;
    let autoTitrating = false;
    let autoTimer = null;

    let particles = [];
    let droplets = [];
    let flashes = [];
    let curvePoints = [];

    // Smooth visual state
    let currentLiquidColor = { r: 226, g: 242, b: 255, a: 0.55 };
    let targetLiquidColor = { r: 226, g: 242, b: 255, a: 0.55 };
    let currentLiquidRatio = 0.52;
    let targetLiquidRatio = 0.52;
    let waveTime = 0;
    let splashAmplitude = 0;

    // Logical Canvas Dimensions (updated by ResizeObserver)
    let simW = 380;
    let simH = 440;
    let curveW = 400;
    let curveH = 170;

    // Beaker Geometry Helper
    function getBeakerMetrics() {
        const marginX = Math.max(36, simW * 0.16);
        const left = marginX;
        const right = simW - marginX;
        const width = right - left;
        const top = 76;
        const bottom = simH - 22;
        const height = bottom - top;
        const cornerRadius = Math.min(36, width * 0.16);
        return { left, right, width, top, bottom, height, cornerRadius };
    }

    // Resize handling for crisp HiDPI rendering
    function resizeCanvas(canvas, ctx, isSim) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (isSim) {
            simW = rect.width;
            simH = rect.height;
        } else {
            curveW = rect.width;
            curveH = rect.height;
            drawTitrationCurve();
        }
    }

    const resizeObserver = new ResizeObserver(() => {
        resizeCanvas(simCanvas, simCtx, true);
        resizeCanvas(curveCanvas, curveCtx, false);
    });
    resizeObserver.observe(simCanvas);
    resizeObserver.observe(curveCanvas);

    // Particle Factory
    function createParticle(type, x, y, isNew = false) {
        const speed = type === 'H' ? 75 : type === 'OH' ? 58 : 44;
        const angle = isNew
            ? Math.PI / 2 + (Math.random() - 0.5) * 1.4
            : Math.random() * Math.PI * 2;
        const radiusMap = { H: 6.5, Cl: 8, Na: 7.5, OH: 10, H2O: 10 };

        return {
            type,
            x,
            y,
            vx: Math.cos(angle) * speed * (0.7 + Math.random() * 0.6),
            vy: Math.sin(angle) * speed * (0.7 + Math.random() * 0.6),
            r: radiusMap[type] || 7,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 2.5,
            birth: performance.now(),
            state: 'active'
        };
    }

    // Chemistry: Calculate pH & Volume
    function calculatePH(hCount, ohCount, totalNaOH) {
        const totalVolume = 100 + totalNaOH * 0.5;
        const concScale = 0.2; // 50 H+ in 100 mL -> 0.1 M -> pH 1.00
        const net = hCount - ohCount;

        if (net > 0) {
            const hConc = (net / totalVolume) * concScale;
            return Math.max(0, Math.min(6.99, -Math.log10(hConc)));
        } else if (net < 0) {
            const ohConc = (-net / totalVolume) * concScale;
            const pOH = -Math.log10(ohConc);
            return Math.max(7.01, Math.min(14, 14 - pOH));
        }
        return 7.0;
    }

    function getTargetIndicatorColor(ph) {
        if (indicatorMode === 'phenolphthalein') {
            if (ph < 8.0) {
                return { r: 226, g: 242, b: 255, a: 0.55 };
            }
            // Smooth transition from 8.0 to 10.5 into vibrant magenta-pink
            const t = Math.min(1, (ph - 8.0) / 2.5);
            return {
                r: Math.round(226 + (236 - 226) * t),
                g: Math.round(242 + (72 - 242) * t),
                b: Math.round(255 + (153 - 255) * t),
                a: 0.55 + 0.25 * t
            };
        }

        // Universal indicator color stops
        const stops = [
            { ph: 0, r: 239, g: 68, b: 68 },
            { ph: 3, r: 249, g: 115, b: 22 },
            { ph: 5, r: 234, g: 179, b: 8 },
            { ph: 7, r: 34, g: 197, b: 94 },
            { ph: 9, r: 6, g: 182, b: 212 },
            { ph: 11, r: 59, g: 130, b: 246 },
            { ph: 14, r: 126, g: 34, b: 206 }
        ];
        let low = stops[0];
        let high = stops[stops.length - 1];
        for (let i = 0; i < stops.length - 1; i++) {
            if (ph >= stops[i].ph && ph <= stops[i + 1].ph) {
                low = stops[i];
                high = stops[i + 1];
                break;
            }
        }
        const span = Math.max(0.01, high.ph - low.ph);
        const t = Math.max(0, Math.min(1, (ph - low.ph) / span));
        return {
            r: Math.round(low.r + (high.r - low.r) * t),
            g: Math.round(low.g + (high.g - low.g) * t),
            b: Math.round(low.b + (high.b - low.b) * t),
            a: 0.62
        };
    }

    function updateUI() {
        const counts = { H: 0, OH: 0, H2O: 0, Cl: 0, Na: 0 };
        for (const p of particles) {
            if (p.state === 'active' && counts[p.type] !== undefined) {
                counts[p.type]++;
            }
        }

        currentPH = calculatePH(counts.H, counts.OH, addedNaOH);
        targetLiquidColor = getTargetIndicatorColor(currentPH);
        targetLiquidRatio = Math.min(0.88, 0.50 + (addedNaOH / Math.max(100, initialH * 2.4)) * 0.38);

        // Update digital pH meter
        phDisplay.textContent = currentPH.toFixed(2);
        phMarker.style.left = `${(currentPH / 14) * 100}%`;

        // Update counts
        for (const key of Object.keys(countEls)) {
            countEls[key].textContent = counts[key];
        }

        const totalVol = 100 + addedNaOH * 0.5;
        volumeDisplay.textContent = `溶液體積: ${totalVol.toFixed(1)} mL`;
        addedNaohTotalSpan.textContent = `已加入 NaOH: ${addedNaOH} 個`;

        // Status badge & banner
        if (currentPH < 6.8) {
            phBadge.textContent = currentPH < 3 ? '強酸性' : '弱酸性';
            phBadge.className = 'inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300';
            statusDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500';
            statusText.textContent = `酸性溶液（H⁺ 過量 ${counts.H - counts.OH} 個）`;
        } else if (currentPH <= 7.2) {
            phBadge.textContent = '中性（當量點）';
            phBadge.className = 'inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300';
            statusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse';
            statusText.textContent = '達當量點！完全中和 (pH = 7.00)';
        } else {
            phBadge.textContent = currentPH > 11 ? '強鹼性' : '弱鹼性';
            phBadge.className = 'inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300';
            statusDot.className = 'w-2.5 h-2.5 rounded-full bg-pink-500';
            statusText.textContent = `鹼性溶液（OH⁻ 過量 ${counts.OH - counts.H} 個）`;
        }

        // Record titration curve point if x changed or first point
        const lastPt = curvePoints[curvePoints.length - 1];
        if (!lastPt || lastPt.naoh !== addedNaOH) {
            curvePoints.push({ naoh: addedNaOH, ph: currentPH });
        } else {
            lastPt.ph = currentPH;
        }
        drawTitrationCurve();
    }

    function initializeSolution() {
        stopAutoTitration();
        particles = [];
        droplets = [];
        flashes = [];
        addedNaOH = 0;
        curvePoints = [];
        splashAmplitude = 0;

        initialH = parseInt(hclSlider.value, 10);
        equivHint.textContent = `當量點: ${initialH} 個`;

        const m = getBeakerMetrics();
        currentLiquidRatio = 0.50;
        targetLiquidRatio = 0.50;
        const liquidTop = m.bottom - m.height * currentLiquidRatio;

        for (let i = 0; i < initialH; i++) {
            const hx = m.left + 14 + Math.random() * (m.width - 28);
            const hy = liquidTop + 14 + Math.random() * (m.bottom - liquidTop - 28);
            particles.push(createParticle('H', hx, hy, false));

            const cx = m.left + 14 + Math.random() * (m.width - 28);
            const cy = liquidTop + 14 + Math.random() * (m.bottom - liquidTop - 28);
            particles.push(createParticle('Cl', cx, cy, false));
        }

        updateUI();
        currentLiquidColor = { ...targetLiquidColor };
    }

    function dropNaOH() {
        const amount = parseInt(naohSlider.value, 10);
        const m = getBeakerMetrics();
        const nozzleX = simW / 2;
        const nozzleY = 44;

        droplets.push({
            x: nozzleX + (Math.random() - 0.5) * 6,
            y: nozzleY,
            vy: 40,
            amount,
            radius: Math.min(13, 8 + amount * 0.5)
        });
    }

    function spawnDroppedIons(x, y, amount) {
        const m = getBeakerMetrics();
        const clampedX = Math.max(m.left + 20, Math.min(m.right - 20, x));
        const spawnY = y + 14;

        for (let i = 0; i < amount; i++) {
            const offsetX = (Math.random() - 0.5) * 18;
            const offsetY = Math.random() * 14;
            particles.push(createParticle('Na', clampedX + offsetX, spawnY + offsetY, true));
            particles.push(createParticle('OH', clampedX - offsetX, spawnY + offsetY, true));
        }

        addedNaOH += amount;
        splashAmplitude = Math.min(10, splashAmplitude + 5.5);
        updateUI();
    }

    // Auto-titration controls
    function stopAutoTitration() {
        autoTitrating = false;
        if (autoTimer) {
            clearInterval(autoTimer);
            autoTimer = null;
        }
        autoBtn.classList.remove('is-running');
        autoBtn.textContent = '▶ 自動滴定';
    }

    function toggleAutoTitration() {
        if (autoTitrating) {
            stopAutoTitration();
            return;
        }
        autoTitrating = true;
        autoBtn.classList.add('is-running');
        autoBtn.textContent = '⏸ 暫停滴定';
        dropNaOH();
        autoTimer = setInterval(() => {
            if (addedNaOH >= initialH * 2) {
                stopAutoTitration();
                return;
            }
            dropNaOH();
        }, 650);
    }

    // Event Listeners
    hclSlider.addEventListener('input', () => {
        hclValueSpan.textContent = `${hclSlider.value} 個`;
        initializeSolution();
    });

    naohSlider.addEventListener('input', () => {
        naohValueSpan.textContent = `${naohSlider.value} 個`;
    });

    addBtn.addEventListener('click', dropNaOH);
    autoBtn.addEventListener('click', toggleAutoTitration);

    toggleBtn.addEventListener('click', () => {
        ionsDimmed = !ionsDimmed;
        toggleBtn.classList.toggle('is-dimmed', ionsDimmed);
        toggleBtn.textContent = ionsDimmed ? '👁 顯示全部粒子' : '👁 聚焦反應離子';
        spectatorCards.forEach(card => card.classList.toggle('dimmed', ionsDimmed));
    });

    resetBtn.addEventListener('click', () => {
        initializeSolution();
    });

    indicatorBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            indicatorBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            indicatorMode = btn.dataset.indicator;
            targetLiquidColor = getTargetIndicatorColor(currentPH);
        });
    });

    // Beaker Path Helper (for clipping & stroke)
    function traceBeakerPath(ctx, m) {
        const r = m.cornerRadius;
        ctx.beginPath();
        ctx.moveTo(m.left - 8, m.top);
        ctx.quadraticCurveTo(m.left, m.top + 4, m.left, m.top + 14);
        ctx.lineTo(m.left, m.bottom - r);
        ctx.quadraticCurveTo(m.left, m.bottom, m.left + r, m.bottom);
        ctx.lineTo(m.right - r, m.bottom);
        ctx.quadraticCurveTo(m.right, m.bottom, m.right, m.bottom - r);
        ctx.lineTo(m.right, m.top + 14);
        ctx.quadraticCurveTo(m.right, m.top + 4, m.right + 8, m.top);
    }

    // Draw individual particle
    function drawParticle(ctx, p) {
        const isSpectator = p.type === 'Cl' || p.type === 'Na' || p.type === 'H2O';
        const alpha = isSpectator && ionsDimmed ? 0.16 : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);

        if (p.type === 'H') {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#38bdf8';
            ctx.stroke();

            ctx.fillStyle = '#0284c7';
            ctx.font = 'bold 9px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', 0, 0.5);
        } else if (p.type === 'Cl') {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fillStyle = '#22c55e';
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = '#15803d';
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('−', 0, 0.5);
        } else if (p.type === 'Na') {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fillStyle = '#f97316';
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = '#c2410c';
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', 0, 0.5);
        } else if (p.type === 'OH') {
            ctx.rotate(p.angle);
            // H atom
            ctx.beginPath();
            ctx.arc(-7.5, 0, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#64748b';
            ctx.stroke();

            // O atom
            ctx.beginPath();
            ctx.arc(2, 0, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#ef4444';
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = '#be123c';
            ctx.stroke();

            ctx.rotate(-p.angle);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('−', Math.cos(p.angle) * 2, Math.sin(p.angle) * 2 + 0.5);
        } else if (p.type === 'H2O') {
            ctx.rotate(p.angle);
            // Bent geometry (~104.5 deg)
            const bondAngle = 0.91; // ~52.25 deg half-angle
            const dist = 8.2;
            const h1x = Math.cos(bondAngle) * dist;
            const h1y = Math.sin(bondAngle) * dist;
            const h2x = Math.cos(-bondAngle) * dist;
            const h2y = Math.sin(-bondAngle) * dist;

            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.arc(h1x, h1y, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(h2x, h2y, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // O atom
            ctx.beginPath();
            ctx.arc(-1, 0, 6.8, 0, Math.PI * 2);
            ctx.fillStyle = '#ef4444';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#be123c';
            ctx.stroke();
        }

        ctx.restore();
    }

    // Draw Burette / Dropper at top
    function drawDropper(ctx) {
        const cx = simW / 2;
        ctx.save();
        // Glass pipette body
        const grad = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
        grad.addColorStop(0, '#cbd5e1');
        grad.addColorStop(0.4, '#f8fafc');
        grad.addColorStop(1, '#94a3b8');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - 9, 0);
        ctx.lineTo(cx + 9, 0);
        ctx.lineTo(cx + 6, 26);
        ctx.lineTo(cx + 2.5, 42);
        ctx.lineTo(cx - 2.5, 42);
        ctx.lineTo(cx - 6, 26);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Hanging mini meniscus at tip
        ctx.beginPath();
        ctx.arc(cx, 43, 2.5, 0, Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.restore();
    }

    // Titration Curve Canvas
    function drawTitrationCurve() {
        const padL = 36;
        const padR = 14;
        const padT = 14;
        const padB = 26;
        const plotW = curveW - padL - padR;
        const plotH = curveH - padT - padB;

        curveCtx.clearRect(0, 0, curveW, curveH);

        const maxNaOH = Math.max(initialH * 2, addedNaOH + 10, 40);

        // Background grid
        curveCtx.strokeStyle = '#e2e8f0';
        curveCtx.lineWidth = 1;
        curveCtx.fillStyle = '#64748b';
        curveCtx.font = '10px "JetBrains Mono", monospace';
        curveCtx.textAlign = 'right';
        curveCtx.textBaseline = 'middle';

        for (const pHVal of [0, 7, 14]) {
            const y = padT + plotH * (1 - pHVal / 14);
            curveCtx.beginPath();
            curveCtx.moveTo(padL, y);
            curveCtx.lineTo(padL + plotW, y);
            curveCtx.stroke();
            curveCtx.fillText(pHVal.toString(), padL - 6, y);
        }

        // Equivalence point vertical dashed line
        const eqX = padL + (initialH / maxNaOH) * plotW;
        curveCtx.save();
        curveCtx.setLineDash([4, 4]);
        curveCtx.strokeStyle = '#10b981';
        curveCtx.beginPath();
        curveCtx.moveTo(eqX, padT);
        curveCtx.lineTo(eqX, padT + plotH);
        curveCtx.stroke();
        curveCtx.restore();

        // Axes
        curveCtx.strokeStyle = '#94a3b8';
        curveCtx.lineWidth = 1.2;
        curveCtx.beginPath();
        curveCtx.moveTo(padL, padT);
        curveCtx.lineTo(padL, padT + plotH);
        curveCtx.lineTo(padL + plotW, padT + plotH);
        curveCtx.stroke();

        // X-axis label
        curveCtx.fillStyle = '#64748b';
        curveCtx.textAlign = 'center';
        curveCtx.fillText('0', padL, padT + plotH + 14);
        curveCtx.fillText(`${initialH}`, eqX, padT + plotH + 14);
        curveCtx.fillText(`${maxNaOH}`, padL + plotW, padT + plotH + 14);

        // Curve line
        if (curvePoints.length > 0) {
            curveCtx.strokeStyle = '#2563eb';
            curveCtx.lineWidth = 2.5;
            curveCtx.lineJoin = 'round';
            curveCtx.beginPath();
            curvePoints.forEach((pt, idx) => {
                const x = padL + (pt.naoh / maxNaOH) * plotW;
                const y = padT + plotH * (1 - pt.ph / 14);
                if (idx === 0) curveCtx.moveTo(x, y);
                else curveCtx.lineTo(x, y);
            });
            curveCtx.stroke();

            // Current point dot
            const last = curvePoints[curvePoints.length - 1];
            const lx = padL + (last.naoh / maxNaOH) * plotW;
            const ly = padT + plotH * (1 - last.ph / 14);
            curveCtx.beginPath();
            curveCtx.arc(lx, ly, 4.5, 0, Math.PI * 2);
            curveCtx.fillStyle = '#ef4444';
            curveCtx.fill();
            curveCtx.lineWidth = 2;
            curveCtx.strokeStyle = '#ffffff';
            curveCtx.stroke();
        }
    }

    // Main Animation Loop
    let lastTime = performance.now();

    function tick(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        waveTime += dt * 2.8;
        splashAmplitude *= Math.pow(0.08, dt);

        // Smoothly interpolate liquid color & height
        const lerp = 1 - Math.pow(0.02, dt);
        currentLiquidRatio += (targetLiquidRatio - currentLiquidRatio) * lerp;
        currentLiquidColor.r += (targetLiquidColor.r - currentLiquidColor.r) * lerp;
        currentLiquidColor.g += (targetLiquidColor.g - currentLiquidColor.g) * lerp;
        currentLiquidColor.b += (targetLiquidColor.b - currentLiquidColor.b) * lerp;
        currentLiquidColor.a += (targetLiquidColor.a - currentLiquidColor.a) * lerp;

        const m = getBeakerMetrics();
        const liquidTop = m.bottom - m.height * currentLiquidRatio;

        // Update droplets
        for (let i = droplets.length - 1; i >= 0; i--) {
            const d = droplets[i];
            d.vy += 680 * dt;
            d.y += d.vy * dt;
            if (d.y >= liquidTop) {
                spawnDroppedIons(d.x, liquidTop, d.amount);
                droplets.splice(i, 1);
            }
        }

        // Electrostatic attraction & Neutralization (H+ + OH- -> H2O)
        const hIons = [];
        const ohIons = [];
        for (const p of particles) {
            if (p.state !== 'active') continue;
            if (p.type === 'H') hIons.push(p);
            else if (p.type === 'OH') ohIons.push(p);
        }

        let neutralizedAny = false;
        const GRACE_MS = 180;
        const REACT_DIST = 18;
        const ATTRACT_DIST = 75;

        for (const h of hIons) {
            if (h.state !== 'active') continue;
            if (now - h.birth < GRACE_MS) continue;

            for (const oh of ohIons) {
                if (oh.state !== 'active') continue;
                if (now - oh.birth < GRACE_MS) continue;

                const dx = oh.x - h.x;
                const dy = oh.y - h.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < REACT_DIST * REACT_DIST) {
                    h.state = 'neutralized';
                    oh.state = 'neutralized';
                    const mx = (h.x + oh.x) / 2;
                    const my = (h.y + oh.y) / 2;

                    particles.push(createParticle('H2O', mx, my, false));
                    flashes.push({ x: mx, y: my, age: 0, maxAge: 0.45 });
                    neutralizedAny = true;
                    break;
                } else if (distSq < ATTRACT_DIST * ATTRACT_DIST && distSq > 1) {
                    const dist = Math.sqrt(distSq);
                    const pull = 120 * dt;
                    h.vx += (dx / dist) * pull;
                    h.vy += (dy / dist) * pull;
                    oh.vx -= (dx / dist) * pull * 0.7;
                    oh.vy -= (dy / dist) * pull * 0.7;
                }
            }
        }

        if (neutralizedAny) {
            particles = particles.filter(p => p.state === 'active');
            updateUI();
        }

        // Update particles motion & collisions
        const minX = m.left + 10;
        const maxX = m.right - 10;
        const minY = liquidTop + 10;
        const maxY = m.bottom - 10;

        for (const p of particles) {
            // Subtle thermal jitter & speed damping
            p.vx += (Math.random() - 0.5) * 35 * dt;
            p.vy += (Math.random() - 0.5) * 35 * dt;

            const maxSpeed = p.type === 'H' ? 110 : 85;
            const speed = Math.hypot(p.vx, p.vy);
            if (speed > maxSpeed) {
                p.vx = (p.vx / speed) * maxSpeed;
                p.vy = (p.vy / speed) * maxSpeed;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.angle += p.spin * dt;

            if (p.x < minX) {
                p.x = minX;
                p.vx = Math.abs(p.vx);
            } else if (p.x > maxX) {
                p.x = maxX;
                p.vx = -Math.abs(p.vx);
            }

            if (p.y < minY) {
                p.y = minY;
                p.vy = Math.abs(p.vy);
            } else if (p.y > maxY) {
                p.y = maxY;
                p.vy = -Math.abs(p.vy);
            }
        }

        // Update reaction flashes
        for (let i = flashes.length - 1; i >= 0; i--) {
            flashes[i].age += dt;
            if (flashes[i].age >= flashes[i].maxAge) {
                flashes.splice(i, 1);
            }
        }

        // --- RENDER ---
        simCtx.clearRect(0, 0, simW, simH);

        // 1. Draw Dropper
        drawDropper(simCtx);

        // 2. Draw Falling Droplets
        for (const d of droplets) {
            simCtx.save();
            simCtx.translate(d.x, d.y);
            simCtx.beginPath();
            simCtx.moveTo(0, -d.radius * 1.4);
            simCtx.bezierCurveTo(d.radius * 0.9, -d.radius * 0.2, d.radius, d.radius * 0.8, 0, d.radius);
            simCtx.bezierCurveTo(-d.radius, d.radius * 0.8, -d.radius * 0.9, -d.radius * 0.2, 0, -d.radius * 1.4);
            simCtx.fillStyle = 'rgba(186, 230, 253, 0.9)';
            simCtx.fill();
            simCtx.strokeStyle = '#38bdf8';
            simCtx.lineWidth = 1.5;
            simCtx.stroke();

            // Tiny Na+ and OH- inside drop
            simCtx.beginPath();
            simCtx.arc(-3, 2, 2.5, 0, Math.PI * 2);
            simCtx.fillStyle = '#f97316';
            simCtx.fill();
            simCtx.beginPath();
            simCtx.arc(3, 3, 2.5, 0, Math.PI * 2);
            simCtx.fillStyle = '#ef4444';
            simCtx.fill();
            simCtx.restore();
        }

        // 3. Draw Beaker Background & Clipped Liquid + Particles
        simCtx.save();
        traceBeakerPath(simCtx, m);
        simCtx.fillStyle = 'rgba(248, 250, 252, 0.65)';
        simCtx.fill();
        simCtx.clip();

        // Liquid body with surface wave
        const waveAmp = 2.2 + splashAmplitude;
        simCtx.beginPath();
        simCtx.moveTo(m.left - 10, m.bottom + 10);
        simCtx.lineTo(m.left - 10, liquidTop);
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
            const wx = m.left + (m.width * i) / steps;
            const wy = liquidTop + Math.sin(waveTime + i * 0.45) * waveAmp;
            simCtx.lineTo(wx, wy);
        }
        simCtx.lineTo(m.right + 10, m.bottom + 10);
        simCtx.closePath();

        simCtx.fillStyle = `rgba(${Math.round(currentLiquidColor.r)}, ${Math.round(currentLiquidColor.g)}, ${Math.round(currentLiquidColor.b)}, ${currentLiquidColor.a.toFixed(3)})`;
        simCtx.fill();

        // Liquid meniscus highlight
        simCtx.beginPath();
        for (let i = 0; i <= steps; i++) {
            const wx = m.left + (m.width * i) / steps;
            const wy = liquidTop + Math.sin(waveTime + i * 0.45) * waveAmp;
            if (i === 0) simCtx.moveTo(wx, wy);
            else simCtx.lineTo(wx, wy);
        }
        simCtx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        simCtx.lineWidth = 2;
        simCtx.stroke();

        // Draw Particles (spectators/water first, active H+/OH- on top)
        for (const p of particles) {
            if (p.type === 'Cl' || p.type === 'Na' || p.type === 'H2O') {
                drawParticle(simCtx, p);
            }
        }
        for (const p of particles) {
            if (p.type === 'H' || p.type === 'OH') {
                drawParticle(simCtx, p);
            }
        }

        // Draw Neutralization Reaction Flashes
        for (const f of flashes) {
            const progress = f.age / f.maxAge;
            const radius = 8 + progress * 24;
            const alpha = 1 - progress;
            simCtx.save();
            simCtx.beginPath();
            simCtx.arc(f.x, f.y, radius, 0, Math.PI * 2);
            simCtx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
            simCtx.lineWidth = 2.5 * (1 - progress * 0.5);
            simCtx.stroke();

            simCtx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.5).toFixed(2)})`;
            simCtx.fill();
            simCtx.restore();
        }

        // Glass specular highlight on left inside
        const glassGrad = simCtx.createLinearGradient(m.left, 0, m.left + 26, 0);
        glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
        glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        simCtx.fillStyle = glassGrad;
        simCtx.fillRect(m.left + 6, m.top + 10, 22, m.height - 20);

        simCtx.restore();

        // 4. Beaker Outer Glass Outline & Graduation Marks
        simCtx.save();
        traceBeakerPath(simCtx, m);
        simCtx.strokeStyle = '#64748b';
        simCtx.lineWidth = 3;
        simCtx.stroke();

        // Graduation marks (50, 100, 150 mL)
        simCtx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
        simCtx.fillStyle = '#64748b';
        simCtx.font = '10px "JetBrains Mono", monospace';
        simCtx.textAlign = 'left';
        simCtx.textBaseline = 'middle';

        const marks = [
            { label: '150 mL', ratio: 0.75 },
            { label: '100 mL', ratio: 0.50 },
            { label: '50 mL', ratio: 0.25 }
        ];
        for (const mk of marks) {
            const my = m.bottom - m.height * mk.ratio;
            simCtx.beginPath();
            simCtx.moveTo(m.left + 2, my);
            simCtx.lineTo(m.left + 14, my);
            simCtx.stroke();
            simCtx.fillText(mk.label, m.left + 18, my);
        }
        simCtx.restore();

        requestAnimationFrame(tick);
    }

    // Boot
    resizeCanvas(simCanvas, simCtx, true);
    resizeCanvas(curveCanvas, curveCtx, false);
    initializeSolution();
    requestAnimationFrame(tick);
})();
