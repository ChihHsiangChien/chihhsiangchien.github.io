document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const gameWrapper = document.getElementById('game-wrapper');
    const classicBoard = document.getElementById('classic-board');
    const zoneBoard = document.getElementById('zone-board');
    const grid = document.getElementById('game-grid');
    const symptomGrid = document.getElementById('symptom-grid');
    const hormoneDock = document.getElementById('hormone-dock');
    const zoneInstruction = document.getElementById('zone-instruction');

    const modeClassicBtn = document.getElementById('mode-classic-btn');
    const modeZoneBtn = document.getElementById('mode-zone-btn');
    const scoreDisplay = document.getElementById('score');
    const remainingDisplay = document.getElementById('remaining');
    const timeDisplay = document.getElementById('time');
    const comboBadge = document.getElementById('combo-badge');
    const comboCountDisplay = document.getElementById('combo-count');

    const resetBtn = document.getElementById('reset-btn');
    const shuffleBtn = document.getElementById('shuffle-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const switchModeBtn = document.getElementById('switch-mode-btn');

    const modal = document.getElementById('game-over-modal');
    const finalScoreDisplay = document.getElementById('final-score');
    const finalTimeDisplay = document.getElementById('final-time');
    const finalComboDisplay = document.getElementById('final-combo');
    const finalAccuracyDisplay = document.getElementById('final-accuracy');
    const vfxCanvas = document.getElementById('vfx-canvas');
    const vfxCtx = vfxCanvas.getContext('2d');

    // Game State
    let currentMode = 'classic'; // 'classic' | 'zone'
    let itemToHormones = new Map();
    let hormoneList = [];
    let classicDeck = [];

    // Classic Mode State
    let cards = [];
    let selectedCards = [];
    let width = 0;
    let height = 0;

    // Zone Mode State
    let symptomCards = []; // { text, matchTargets, element, cleared, pendingHit }
    let hormoneLaunchers = []; // { name, element }
    let selectedHormone = null; // { name, element }
    let selectedSymptom = null; // symptomCard object if tapped first
    let dragState = null; // { active, hormoneName, launcherEl, startX, startY, currX, currY, moved, pointerId, hoveredSymptom }

    // Shared Stats
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let attempts = 0;
    let correctHits = 0;
    let remainingCount = 0;
    let startTime = 0;
    let timerInterval = null;
    let isGameActive = false;

    // Audio Context
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = AudioCtx ? new AudioCtx() : null;
    document.addEventListener('pointerdown', () => {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

    function playSound(type, comboLevel = 1) {
        if (!audioCtx) return;
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        if (type === 'select') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.005, now + 0.06);
            osc.start(now);
            osc.stop(now + 0.06);
        } else if (type === 'shoot') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(760, now);
            osc.frequency.exponentialRampToValueAtTime(280, now + 0.14);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.005, now + 0.14);
            osc.start(now);
            osc.stop(now + 0.14);
        } else if (type === 'match') {
            const baseFreq = Math.min(600 + (comboLevel - 1) * 55, 1100);
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.12);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.005, now + 0.28);
            osc.start(now);
            osc.stop(now + 0.28);
        } else if (type === 'error') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(190, now);
            osc.frequency.linearRampToValueAtTime(140, now + 0.18);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.005, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'win') {
            [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, i) => {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.connect(g);
                g.connect(audioCtx.destination);
                o.type = 'triangle';
                o.frequency.value = freq;
                g.gain.setValueAtTime(0.11, now + i * 0.09);
                g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.09 + 0.35);
                o.start(now + i * 0.09);
                o.stop(now + i * 0.09 + 0.36);
            });
        }
    }

    // ==================== VFX ENGINE ====================
    const vfx = {
        beams: [],
        projectiles: [],
        particles: [],
        rings: [],
        texts: [],
        confetti: [],
        aimLine: null,
        rafId: null,
        dpr: window.devicePixelRatio || 1,
        width: 0,
        height: 0,

        resize() {
            const rect = gameWrapper.getBoundingClientRect();
            this.dpr = window.devicePixelRatio || 1;
            this.width = rect.width;
            this.height = rect.height;
            vfxCanvas.width = Math.max(1, Math.floor(rect.width * this.dpr));
            vfxCanvas.height = Math.max(1, Math.floor(rect.height * this.dpr));
        },

        getCenter(el) {
            const wrapRect = gameWrapper.getBoundingClientRect();
            const elRect = el.getBoundingClientRect();
            return {
                x: elRect.left - wrapRect.left + elRect.width / 2,
                y: elRect.top - wrapRect.top + elRect.height / 2
            };
        },

        clientToCanvas(clientX, clientY) {
            const wrapRect = gameWrapper.getBoundingClientRect();
            return {
                x: clientX - wrapRect.left,
                y: clientY - wrapRect.top
            };
        },

        ensureRunning() {
            if (!this.rafId) {
                this.rafId = requestAnimationFrame(() => this.loop());
            }
        },

        addBeam(points, color = '#f59e0b') {
            this.beams.push({ points, color, life: 1.0 });
            this.ensureRunning();
        },

        addBurst(x, y, color = '#10b981', count = 20) {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
                const speed = 2.2 + Math.random() * 5.2;
                this.particles.push({
                    x, y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    radius: 2.5 + Math.random() * 4,
                    color,
                    life: 1.0,
                    decay: 0.022 + Math.random() * 0.02
                });
            }
            this.rings.push({ x, y, radius: 8, maxRadius: 56, color, life: 1.0 });
            this.ensureRunning();
        },

        addFloatingText(x, y, text, color = '#10b981') {
            this.texts.push({
                x, y,
                vy: -1.4,
                text,
                color,
                life: 1.0
            });
            this.ensureRunning();
        },

        addProjectile(start, end, color, onArrive) {
            this.projectiles.push({
                sx: start.x,
                sy: start.y,
                ex: end.x,
                ey: end.y,
                progress: 0,
                speed: 0.075,
                color,
                trail: [],
                onArrive
            });
            this.ensureRunning();
        },

        launchConfetti() {
            const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
            for (let i = 0; i < 90; i++) {
                this.confetti.push({
                    x: Math.random() * this.width,
                    y: -20 - Math.random() * 140,
                    vx: (Math.random() - 0.5) * 3.5,
                    vy: 2.5 + Math.random() * 4,
                    w: 7 + Math.random() * 6,
                    h: 5 + Math.random() * 5,
                    rot: Math.random() * Math.PI * 2,
                    vRot: (Math.random() - 0.5) * 0.18,
                    color: colors[i % colors.length],
                    life: 1.0
                });
            }
            this.ensureRunning();
        },

        clearAll() {
            this.beams = [];
            this.projectiles = [];
            this.particles = [];
            this.rings = [];
            this.texts = [];
            this.confetti = [];
            this.aimLine = null;
            vfxCtx.clearRect(0, 0, vfxCanvas.width, vfxCanvas.height);
        },

        loop() {
            const ctx = vfxCtx;
            ctx.save();
            ctx.scale(this.dpr, this.dpr);
            ctx.clearRect(0, 0, this.width, this.height);

            // 1. Aiming Laser
            if (this.aimLine) {
                const { sx, sy, ex, ey, snapped } = this.aimLine;
                ctx.save();
                ctx.beginPath();
                ctx.setLineDash([10, 7]);
                ctx.lineDashOffset = -(performance.now() * 0.05) % 17;
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex, ey);
                ctx.strokeStyle = snapped ? '#eab308' : '#f43f5e';
                ctx.lineWidth = snapped ? 4.5 : 3.5;
                ctx.shadowBlur = 12;
                ctx.shadowColor = snapped ? '#facc15' : '#fb7185';
                ctx.stroke();

                // Reticle at end
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.arc(ex, ey, snapped ? 18 : 12, 0, Math.PI * 2);
                ctx.strokeStyle = snapped ? '#eab308' : '#f43f5e';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.restore();
            }

            // 2. Match Beams
            for (let i = this.beams.length - 1; i >= 0; i--) {
                const b = this.beams[i];
                b.life -= 0.045;
                if (b.life <= 0) {
                    this.beams.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = b.life;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                b.points.forEach((pt, idx) => {
                    if (idx === 0) ctx.moveTo(pt.x, pt.y);
                    else ctx.lineTo(pt.x, pt.y);
                });
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 8 * b.life;
                ctx.shadowBlur = 18;
                ctx.shadowColor = b.color;
                ctx.stroke();

                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3 * b.life;
                ctx.shadowBlur = 0;
                ctx.stroke();
                ctx.restore();
            }

            // 3. Projectiles
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const p = this.projectiles[i];
                p.progress += p.speed;
                const t = Math.min(1, p.progress);
                // Ease-out quad
                const ease = 1 - (1 - t) * (1 - t);
                const cx = p.sx + (p.ex - p.sx) * ease;
                const cy = p.sy + (p.ey - p.sy) * ease;

                p.trail.push({ x: cx, y: cy });
                if (p.trail.length > 8) p.trail.shift();

                // Draw trail
                ctx.save();
                for (let j = 0; j < p.trail.length; j++) {
                    const pt = p.trail[j];
                    const ratio = (j + 1) / p.trail.length;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 4 + ratio * 6, 0, Math.PI * 2);
                    ctx.fillStyle = p.color;
                    ctx.globalAlpha = ratio * 0.55;
                    ctx.fill();
                }
                // Draw orb core
                ctx.globalAlpha = 1;
                ctx.beginPath();
                ctx.arc(cx, cy, 10, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 18;
                ctx.shadowColor = p.color;
                ctx.fill();
                ctx.restore();

                if (t >= 1) {
                    const cb = p.onArrive;
                    this.projectiles.splice(i, 1);
                    if (cb) cb();
                }
            }

            // 4. Shockwave Rings
            for (let i = this.rings.length - 1; i >= 0; i--) {
                const r = this.rings[i];
                r.life -= 0.05;
                r.radius += (r.maxRadius - r.radius) * 0.18;
                if (r.life <= 0) {
                    this.rings.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = r.life;
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.strokeStyle = r.color;
                ctx.lineWidth = 4 * r.life;
                ctx.stroke();
                ctx.restore();
            }

            // 5. Particles
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const pt = this.particles[i];
                pt.x += pt.vx;
                pt.y += pt.vy;
                pt.vy += 0.12;
                pt.vx *= 0.96;
                pt.life -= pt.decay;
                if (pt.life <= 0) {
                    this.particles.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = pt.life;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.radius * pt.life, 0, Math.PI * 2);
                ctx.fillStyle = pt.color;
                ctx.fill();
                ctx.restore();
            }

            // 6. Floating Texts
            for (let i = this.texts.length - 1; i >= 0; i--) {
                const ft = this.texts[i];
                ft.y += ft.vy;
                ft.life -= 0.022;
                if (ft.life <= 0) {
                    this.texts.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = Math.min(1, ft.life * 1.4);
                ctx.font = '800 20px "PingFang TC", "Microsoft JhengHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 4;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
                ctx.strokeText(ft.text, ft.x, ft.y);
                ctx.fillStyle = ft.color;
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            }

            // 7. Confetti
            for (let i = this.confetti.length - 1; i >= 0; i--) {
                const c = this.confetti[i];
                c.x += c.vx;
                c.y += c.vy;
                c.rot += c.vRot;
                if (c.y > this.height + 30) {
                    this.confetti.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.translate(c.x, c.y);
                ctx.rotate(c.rot);
                ctx.fillStyle = c.color;
                ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                ctx.restore();
            }

            ctx.restore();

            const hasWork =
                this.aimLine !== null ||
                this.beams.length > 0 ||
                this.projectiles.length > 0 ||
                this.rings.length > 0 ||
                this.particles.length > 0 ||
                this.texts.length > 0 ||
                this.confetti.length > 0;

            if (hasWork) {
                this.rafId = requestAnimationFrame(() => this.loop());
            } else {
                this.rafId = null;
            }
        }
    };

    window.addEventListener('resize', () => vfx.resize());
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => vfx.resize()).observe(gameWrapper);
    }
    vfx.resize();

    // ==================== DATA INITIALIZATION ====================
    if (typeof GAME_DATA !== 'undefined') {
        prepareData(GAME_DATA);
        startMode(currentMode);
    } else {
        console.error('GAME_DATA not found. Make sure data.js is loaded.');
    }

    function prepareData(rawData) {
        itemToHormones = new Map();
        hormoneList = [];
        classicDeck = [];

        rawData.forEach(entry => {
            const hormone = entry.hormone;
            if (!hormoneList.includes(hormone)) {
                hormoneList.push(hormone);
            }
            entry.relate.forEach(item => {
                if (!itemToHormones.has(item)) {
                    itemToHormones.set(item, new Set());
                }
                itemToHormones.get(item).add(hormone);
            });
        });

        itemToHormones.forEach((hormones, itemText) => {
            const targetArr = Array.from(hormones);
            hormones.forEach(hormoneName => {
                classicDeck.push({
                    type: 'item',
                    text: itemText,
                    matchTargets: targetArr
                });
                classicDeck.push({
                    type: 'hormone',
                    text: hormoneName,
                    matchTargets: [itemText]
                });
            });
        });
    }

    // ==================== MODE & HUD CONTROLS ====================
    modeClassicBtn.addEventListener('click', () => switchMode('classic'));
    modeZoneBtn.addEventListener('click', () => switchMode('zone'));

    resetBtn.addEventListener('click', () => startMode(currentMode));
    shuffleBtn.addEventListener('click', () => {
        if (currentMode === 'classic') shuffleClassicBoard();
        else shuffleZoneSymptoms();
    });

    playAgainBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        startMode(currentMode);
    });

    switchModeBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        switchMode(currentMode === 'classic' ? 'zone' : 'classic');
    });

    function switchMode(mode) {
        if (currentMode === mode && isGameActive) return;
        currentMode = mode;
        modeClassicBtn.classList.toggle('active', mode === 'classic');
        modeZoneBtn.classList.toggle('active', mode === 'zone');
        startMode(mode);
    }

    function resetSharedStats(initialRemaining) {
        score = 0;
        combo = 0;
        maxCombo = 0;
        attempts = 0;
        correctHits = 0;
        remainingCount = initialRemaining;
        isGameActive = true;

        vfx.clearAll();
        modal.classList.add('hidden');
        updateStatsUI();

        timeDisplay.textContent = '00:00';
        startTime = Date.now();
        clearInterval(timerInterval);
        timerInterval = setInterval(updateTime, 1000);
    }

    function updateStatsUI() {
        scoreDisplay.textContent = score;
        remainingDisplay.textContent = remainingCount;
        if (combo >= 2) {
            comboBadge.classList.remove('hidden');
            comboCountDisplay.textContent = combo;
            // Re-trigger pulse animation
            comboBadge.style.animation = 'none';
            void comboBadge.offsetWidth;
            comboBadge.style.animation = '';
        } else {
            comboBadge.classList.add('hidden');
        }
    }

    function updateTime() {
        const diff = Math.floor((Date.now() - startTime) / 1000);
        const m = Math.floor(diff / 60).toString().padStart(2, '0');
        const s = (diff % 60).toString().padStart(2, '0');
        timeDisplay.textContent = `${m}:${s}`;
    }

    function endGame() {
        isGameActive = false;
        clearInterval(timerInterval);
        playSound('win');
        vfx.launchConfetti();

        const acc = attempts > 0 ? Math.round((correctHits / attempts) * 100) : 100;
        finalScoreDisplay.textContent = score;
        finalTimeDisplay.textContent = timeDisplay.textContent;
        finalComboDisplay.textContent = maxCombo;
        finalAccuracyDisplay.textContent = `${acc}%`;
        modal.classList.remove('hidden');
    }

    function startMode(mode) {
        selectedCards = [];
        selectedHormone = null;
        selectedSymptom = null;
        dragState = null;

        if (mode === 'classic') {
            classicBoard.classList.remove('hidden');
            zoneBoard.classList.add('hidden');
            startClassicGame();
        } else {
            classicBoard.classList.add('hidden');
            zoneBoard.classList.remove('hidden');
            startZoneGame();
        }
        vfx.resize();
    }

    // ==================== CLASSIC MODE ====================
    function startClassicGame() {
        const shuffledDeck = [...classicDeck].sort(() => Math.random() - 0.5);
        const totalCards = shuffledDeck.length;
        resetSharedStats(totalCards / 2);

        const cols = Math.ceil(Math.sqrt(totalCards));
        const rows = Math.ceil(totalCards / cols);
        width = cols;
        height = rows;

        cards = new Array(height).fill(null).map(() => new Array(width).fill(null));
        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
        grid.innerHTML = '';

        let cardIndex = 0;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (cardIndex < totalCards) {
                    const cardData = shuffledDeck[cardIndex++];
                    const cardObj = {
                        ...cardData,
                        x,
                        y,
                        element: createClassicCardElement(cardData, x, y, cardIndex)
                    };
                    cards[y][x] = cardObj;
                    grid.appendChild(cardObj.element);
                }
            }
        }
    }

    function createClassicCardElement(cardData, x, y, animIdx = 0) {
        const el = document.createElement('div');
        el.classList.add('card', cardData.type);
        el.textContent = cardData.text;
        el.style.gridColumn = x + 1;
        el.style.gridRow = y + 1;
        el.style.animationDelay = `${Math.min(animIdx * 8, 250)}ms`;
        el.addEventListener('click', () => handleClassicCardClick(x, y));
        return el;
    }

    function shuffleClassicBoard() {
        if (!isGameActive) return;
        playSound('select');

        const activeCardsData = [];
        const slots = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const card = cards[y][x];
                if (card) {
                    activeCardsData.push({
                        type: card.type,
                        text: card.text,
                        matchTargets: card.matchTargets
                    });
                    slots.push({ x, y });
                    card.element.remove();
                    cards[y][x] = null;
                }
            }
        }

        activeCardsData.sort(() => Math.random() - 0.5);
        slots.forEach((slot, i) => {
            const cardData = activeCardsData[i];
            const cardObj = {
                ...cardData,
                x: slot.x,
                y: slot.y,
                element: createClassicCardElement(cardData, slot.x, slot.y, i)
            };
            cards[slot.y][slot.x] = cardObj;
            grid.appendChild(cardObj.element);
        });
        selectedCards = [];
    }

    function handleClassicCardClick(x, y) {
        if (!isGameActive) return;
        const clickedCard = cards[y][x];
        if (!clickedCard) return;

        playSound('select');
        const index = selectedCards.indexOf(clickedCard);
        if (index > -1) {
            clickedCard.element.classList.remove('selected');
            selectedCards.splice(index, 1);
        } else if (selectedCards.length < 2) {
            clickedCard.element.classList.add('selected');
            selectedCards.push(clickedCard);
        }

        if (selectedCards.length === 2) {
            checkClassicMatch();
        }
    }

    function checkClassicMatch() {
        const [c1, c2] = selectedCards;
        attempts++;

        let itemCard = null;
        let hormoneCard = null;
        if (c1.type === 'item' && c2.type === 'hormone') {
            itemCard = c1;
            hormoneCard = c2;
        } else if (c1.type === 'hormone' && c2.type === 'item') {
            itemCard = c2;
            hormoneCard = c1;
        }

        const isLogicalMatch = Boolean(
            itemCard && hormoneCard && itemCard.matchTargets.includes(hormoneCard.text)
        );

        if (isLogicalMatch) {
            handleClassicSuccess(c1, c2);
        } else {
            handleClassicFail(c1, c2);
        }
    }

    function handleClassicSuccess(c1, c2) {
        combo++;
        correctHits++;
        if (combo > maxCombo) maxCombo = combo;
        playSound('match', combo);

        // Compute 90-degree beam in canvas coordinates
        const p1 = vfx.getCenter(c1.element);
        const p2 = vfx.getCenter(c2.element);
        const beamPts = (c1.x === c2.x || c1.y === c2.y)
            ? [p1, p2]
            : [p1, { x: p2.x, y: p1.y }, p2];

        vfx.addBeam(beamPts, '#f59e0b');
        vfx.addBurst(p1.x, p1.y, '#10b981', 14);
        vfx.addBurst(p2.x, p2.y, '#f43f5e', 14);

        const distance = Math.abs(c1.x - c2.x) + Math.abs(c1.y - c2.y);
        const comboBonus = (combo - 1) * 30;
        const gained = 100 + distance * 40 + comboBonus;
        score += gained;
        remainingCount--;
        updateStatsUI();

        const label = combo >= 2 ? `+${gained} (${combo}連擊!)` : `+${gained}`;
        vfx.addFloatingText((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 10, label, '#059669');

        c1.element.classList.add('matched');
        c2.element.classList.add('matched');
        cards[c1.y][c1.x] = null;
        cards[c2.y][c2.x] = null;
        selectedCards = [];

        setTimeout(() => {
            c1.element.classList.remove('selected');
            c2.element.classList.remove('selected');
            if (remainingCount <= 0 && isGameActive) endGame();
        }, 320);
    }

    function handleClassicFail(c1, c2) {
        combo = 0;
        updateStatsUI();
        playSound('error');

        c1.element.classList.add('error-shake');
        c2.element.classList.add('error-shake');
        selectedCards = [];

        setTimeout(() => {
            c1.element.classList.remove('selected', 'error-shake');
            c2.element.classList.remove('selected', 'error-shake');
        }, 420);
    }

    // ==================== ZONE AIM & SHOOT MODE ====================
    function startZoneGame() {
        const symptoms = [];
        itemToHormones.forEach((hormones, itemText) => {
            symptoms.push({
                text: itemText,
                matchTargets: Array.from(hormones)
            });
        });
        symptoms.sort(() => Math.random() - 0.5);

        resetSharedStats(symptoms.length);
        zoneInstruction.textContent = '拖曳下方激素瞄準發射，或點擊配對！';

        // Render Symptom Target Zone
        symptomGrid.innerHTML = '';
        symptomCards = symptoms.map((sym, idx) => {
            const el = document.createElement('div');
            el.className = 'symptom-card';
            el.textContent = sym.text;
            el.style.animationDelay = `${Math.min(idx * 10, 260)}ms`;

            const cardObj = {
                text: sym.text,
                matchTargets: sym.matchTargets,
                element: el,
                cleared: false,
                pendingHit: false
            };

            el.addEventListener('click', () => handleSymptomTap(cardObj));
            symptomGrid.appendChild(el);
            return cardObj;
        });

        // Render Non-Repeating Hormone Launcher Dock
        hormoneDock.innerHTML = '';
        hormoneLaunchers = hormoneList.map(name => {
            const el = document.createElement('div');
            el.className = 'hormone-launcher';
            el.textContent = name;

            const launcherObj = { name, element: el };
            el.addEventListener('pointerdown', (e) => handleLauncherPointerDown(e, launcherObj));
            hormoneDock.appendChild(el);
            return launcherObj;
        });

        refreshLauncherStates();
    }

    function shuffleZoneSymptoms() {
        if (!isGameActive) return;
        playSound('select');
        const active = symptomCards.filter(s => !s.cleared && !s.pendingHit);
        active.sort(() => Math.random() - 0.5);
        active.forEach((s, idx) => {
            s.element.style.animation = 'none';
            void s.element.offsetWidth;
            s.element.style.animation = '';
            s.element.style.animationDelay = `${idx * 8}ms`;
            symptomGrid.appendChild(s.element);
        });
    }

    function refreshLauncherStates() {
        const remainingSymptoms = symptomCards.filter(s => !s.cleared);
        hormoneLaunchers.forEach(launcher => {
            const hasRemainingTarget = remainingSymptoms.some(s =>
                s.matchTargets.includes(launcher.name)
            );
            launcher.element.classList.toggle('all-cleared', !hasRemainingTarget);
        });
    }

    function setSelectedHormone(launcherObj) {
        hormoneLaunchers.forEach(l => l.element.classList.remove('active-launcher'));
        selectedHormone = launcherObj;
        if (launcherObj) {
            launcherObj.element.classList.add('active-launcher');
            zoneInstruction.textContent = `已鎖定【${launcherObj.name}】，請點擊上方症狀發射！`;
        } else {
            zoneInstruction.textContent = '拖曳下方激素瞄準發射，或點擊配對！';
        }
    }

    function handleSymptomTap(symObj) {
        if (!isGameActive || symObj.cleared || symObj.pendingHit) return;

        if (selectedHormone) {
            // Fire from currently selected hormone launcher!
            fireProjectile(selectedHormone, symObj);
            return;
        }

        // Otherwise highlight this symptom and prompt student to pick a hormone
        playSound('select');
        symptomCards.forEach(s => s.element.classList.remove('aim-hover'));
        selectedSymptom = symObj;
        symObj.element.classList.add('aim-hover');
        zoneInstruction.textContent = `已選「${symObj.text}」，請點擊下方的激素發射！`;
    }

    function handleLauncherPointerDown(e, launcherObj) {
        if (!isGameActive) return;
        e.preventDefault();

        const startPt = vfx.clientToCanvas(e.clientX, e.clientY);
        dragState = {
            active: true,
            launcher: launcherObj,
            startX: startPt.x,
            startY: startPt.y,
            currX: startPt.x,
            currY: startPt.y,
            moved: false,
            pointerId: e.pointerId,
            hoveredSymptom: null
        };
    }

    window.addEventListener('pointermove', (e) => {
        if (!dragState || !dragState.active || e.pointerId !== dragState.pointerId) return;

        const pt = vfx.clientToCanvas(e.clientX, e.clientY);
        const dist = Math.hypot(pt.x - dragState.startX, pt.y - dragState.startY);
        if (dist > 12) {
            dragState.moved = true;
            if (selectedSymptom) {
                selectedSymptom.element.classList.remove('aim-hover');
                selectedSymptom = null;
            }
            setSelectedHormone(dragState.launcher);
        }

        if (!dragState.moved) return;

        // Find symptom card under pointer
        let hovered = null;
        for (const sym of symptomCards) {
            if (sym.cleared || sym.pendingHit) continue;
            const r = sym.element.getBoundingClientRect();
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
                hovered = sym;
                break;
            }
        }

        if (dragState.hoveredSymptom && dragState.hoveredSymptom !== hovered) {
            dragState.hoveredSymptom.element.classList.remove('aim-hover');
        }
        if (hovered) {
            hovered.element.classList.add('aim-hover');
        }
        dragState.hoveredSymptom = hovered;

        const origin = vfx.getCenter(dragState.launcher.element);
        const targetPt = hovered ? vfx.getCenter(hovered.element) : pt;

        vfx.aimLine = {
            sx: origin.x,
            sy: origin.y,
            ex: targetPt.x,
            ey: targetPt.y,
            snapped: Boolean(hovered)
        };
        vfx.ensureRunning();
    });

    window.addEventListener('pointerup', (e) => {
        if (!dragState || !dragState.active || e.pointerId !== dragState.pointerId) return;

        const state = dragState;
        dragState = null;
        vfx.aimLine = null;

        if (state.hoveredSymptom) {
            state.hoveredSymptom.element.classList.remove('aim-hover');
        }

        if (state.moved) {
            // Drag-to-aim release
            if (state.hoveredSymptom) {
                fireProjectile(state.launcher, state.hoveredSymptom);
            }
            return;
        }

        // It was a tap on the hormone launcher
        if (selectedSymptom) {
            const sym = selectedSymptom;
            sym.element.classList.remove('aim-hover');
            selectedSymptom = null;
            fireProjectile(state.launcher, sym);
            return;
        }

        playSound('select');
        if (selectedHormone === state.launcher) {
            setSelectedHormone(null);
        } else {
            setSelectedHormone(state.launcher);
        }
    });

    window.addEventListener('pointercancel', () => {
        if (!dragState) return;
        if (dragState.hoveredSymptom) {
            dragState.hoveredSymptom.element.classList.remove('aim-hover');
        }
        dragState = null;
        vfx.aimLine = null;
    });

    function fireProjectile(launcherObj, symObj) {
        if (!isGameActive || symObj.cleared || symObj.pendingHit) return;

        const isCorrect = symObj.matchTargets.includes(launcherObj.name);
        if (isCorrect) {
            symObj.pendingHit = true;
        }

        attempts++;
        playSound('shoot');

        const start = vfx.getCenter(launcherObj.element);
        const end = vfx.getCenter(symObj.element);
        const orbColor = isCorrect ? '#10b981' : '#f43f5e';

        vfx.addProjectile(start, end, orbColor, () => {
            if (!isGameActive) return;

            if (isCorrect) {
                combo++;
                correctHits++;
                if (combo > maxCombo) maxCombo = combo;
                playSound('match', combo);

                symObj.cleared = true;
                symObj.element.classList.add('cleared');

                const gained = 100 + (combo - 1) * 30;
                score += gained;
                remainingCount--;
                updateStatsUI();
                refreshLauncherStates();

                vfx.addBurst(end.x, end.y, '#10b981', 22);
                const label = combo >= 2 ? `+${gained} (${combo}連擊!)` : `+${gained}`;
                vfx.addFloatingText(end.x, end.y - 12, label, '#059669');

                if (remainingCount <= 0) {
                    setTimeout(() => {
                        if (isGameActive) endGame();
                    }, 350);
                }
            } else {
                combo = 0;
                updateStatsUI();
                playSound('error');

                vfx.addBurst(end.x, end.y, '#ef4444', 12);
                vfx.addFloatingText(end.x, end.y - 12, '再試試!', '#dc2626');

                symObj.element.classList.add('error-shake');
                launcherObj.element.classList.add('error-flash');
                setTimeout(() => {
                    symObj.element.classList.remove('error-shake');
                    launcherObj.element.classList.remove('error-flash');
                }, 400);
            }
        });
    }
});
