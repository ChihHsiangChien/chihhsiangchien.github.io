// script.js - 華容道主邏輯（含 DOM 複用動畫、智慧提示引導、任務說明、紀錄保存與鍵盤支援）

const GRID_W = 4;
const GRID_H = 5;
const STORAGE_KEY = 'huarong_progress_v1';

// 遊戲狀態
let currentLevelIndex = 0;
let blocks = []; // { id, type, x, y, w, h, color, text }
const blockElements = new Map(); // id -> DOM element (複用以保留平滑動畫)
let historyStack = []; // [{ id, dx, dy }]
let futureStack = [];  // [{ id, dx, dy }]
let moveCount = 0;
let hasWonCurrentLevel = false;
let winModalTimer = null;
let selectedBlockId = null;

// 提示狀態與求解快取
let currentHint = null; // { id, dx, dy, dirName, dirLabel, remainingSteps }
let cachedSolution = null; // [{ id, dx, dy, dirName, dirLabel }]
let cachedStateSig = null;
let hintModeActive = false; // 開啟後會持續引導下一步
let autoPlayTimer = null;
let isHintSolving = false;

// 音效與存檔設定
let soundEnabled = true;
let progressData = loadProgress(); // { [levelIndex]: { bestMoves: number } }

// Audio
let audioCtx = null;
function getAudioCtx() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function unlockAudio() {
    if (!soundEnabled) return;
    getAudioCtx();
}
['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
    document.addEventListener(evt, unlockAudio, { once: true, passive: true });
});
document.addEventListener('dblclick', (e) => e.preventDefault());

function playTone(freq, duration, type = 'sine', volume = 0.08) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(() => {
            try { osc.stop(); } catch (_) {}
        }, duration + 15);
    } catch (_) {}
}

function playSlideSound() {
    playTone(230, 55, 'triangle', 0.075);
}

function playHintSound() {
    playTone(587.33, 90, 'sine', 0.07);
    setTimeout(() => playTone(783.99, 120, 'sine', 0.07), 70);
}

function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        setTimeout(() => playTone(freq, 180, 'sine', 0.095), idx * 90);
    });
}

// 進度存取
function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
}

function saveProgress() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progressData));
    } catch (_) {}
}

function getUnitSize() {
    const unit = boardEl ? boardEl.clientWidth / GRID_W : 80;
    return unit > 0 ? unit : 80;
}

// DOM Elements
const boardEl = document.getElementById('board');
let hintDestEl = document.getElementById('hint-dest');
if (!hintDestEl && boardEl) {
    hintDestEl = document.createElement('div');
    hintDestEl.id = 'hint-dest';
    hintDestEl.className = 'hint-dest';
    hintDestEl.hidden = true;
    hintDestEl.setAttribute('aria-hidden', 'true');
    boardEl.appendChild(hintDestEl);
}
let hintOverlayEl = document.getElementById('hint-overlay');
if (!hintOverlayEl && boardEl) {
    hintOverlayEl = document.createElement('div');
    hintOverlayEl.id = 'hint-overlay';
    hintOverlayEl.className = 'hint-overlay';
    hintOverlayEl.hidden = true;
    hintOverlayEl.setAttribute('aria-hidden', 'true');
    boardEl.appendChild(hintOverlayEl);
}
const levelSelect = document.getElementById('level-select');
const difficultyBadge = document.getElementById('difficulty-badge');
const missionDescEl = document.getElementById('mission-desc');
const missionTipEl = document.getElementById('mission-tip');
const statMovesEl = document.getElementById('stat-moves');
const statTargetEl = document.getElementById('stat-target');
const statBestEl = document.getElementById('stat-best');

const btnReset = document.getElementById('btn-reset');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const btnHint = document.getElementById('btn-hint');
const btnSound = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const btnGuide = document.getElementById('btn-guide');
const btnCloseGuide = document.getElementById('btn-close-guide');

const hintBanner = document.getElementById('hint-banner');
const hintTextEl = document.getElementById('hint-text');
const btnApplyHint = document.getElementById('btn-apply-hint');
const btnAutoHint = document.getElementById('btn-auto-hint');
const btnClearHint = document.getElementById('btn-clear-hint');

const guideModal = document.getElementById('guide-modal');
const winModal = document.getElementById('win-modal');
const winStarsEl = document.getElementById('win-stars');
const winSummaryEl = document.getElementById('win-summary');
const winMovesEl = document.getElementById('win-moves');
const winTargetEl = document.getElementById('win-target');
const winBestEl = document.getElementById('win-best');
const winNewRecordEl = document.getElementById('win-new-record');
const btnReplayLevel = document.getElementById('btn-replay-level');
const btnNextLevel = document.getElementById('btn-next-level');
const btnCloseModal = document.getElementById('btn-close-modal');

// 關卡任務與難度分析
function getDifficultyMeta(mini) {
    if (!mini) return { label: '一般', cls: 'badge-normal' };
    if (mini <= 25) return { label: '入門', cls: 'badge-easy' };
    if (mini <= 55) return { label: '進階', cls: 'badge-normal' };
    if (mini <= 90) return { label: '挑戰', cls: 'badge-hard' };
    return { label: '大師', cls: 'badge-master' };
}

function getLevelMissionInfo(levelData, index, initialBlocks) {
    const main = initialBlocks.find(b => b.id === 'main');
    const hCount = initialBlocks.filter(b => b.type === '2x1').length;
    const vCount = initialBlocks.filter(b => b.type === '1x2').length;
    const sCount = initialBlocks.filter(b => b.type === '1x1').length;

    let posDesc = '棋盤中';
    let tip = '';

    if (main) {
        const horiz = main.x === 0 ? '左側' : main.x === 2 ? '右側' : '中央';
        const vert = main.y === 0 ? '上方' : main.y >= 2 ? '下方' : '中段';
        posDesc = `${vert}${horiz}`;

        const blockersBelow = initialBlocks.some(b =>
            b.id !== 'main' &&
            b.type === '2x1' &&
            b.y >= main.y + 2 &&
            b.x < 3 &&
            b.x + b.w > 1
        );

        if (main.y === 0 && main.x === 1) {
            tip = blockersBelow
                ? '開局重點：曹操位於上方中央，下方有橫將擋道，先利用兩個空位左右騰挪開出缺口。'
                : '開局重點：曹操位於上方中央，先調整兩側縱將與小兵，為曹操騰出南下通道。';
        } else if (main.y >= 2) {
            tip = '開局重點：曹操已接近下半部，重點在於將出口前的橫向障礙移開或向上調度。';
        } else if (main.x === 0 || main.x === 2) {
            const side = main.x === 0 ? '右' : '左';
            tip = `開局重點：曹操偏居${horiz}，需先騰出中間直排空間，再將曹操往${side}引導對準出口。`;
        } else {
            tip = '開局重點：先觀察空位與橫將的連動關係，善用 1x1 小兵作為過渡緩衝。';
        }
    }

    const layoutNote = `盤面配置：橫將 ${hCount}、縱將 ${vCount}、小兵 ${sCount}。`;
    const numStr = String(index + 1).padStart(2, '0');
    return {
        displayName: `第 ${numStr} 關`,
        missionDesc: `將位於${posDesc}的「曹操」移至底部中央出口（EXIT）。`,
        missionTip: `${tip}${layoutNote}`
    };
}

// 下拉選單同步（含已通關標記）
function populateLevelSelect() {
    const prevValue = currentLevelIndex;
    levelSelect.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
        const option = document.createElement('option');
        option.value = idx;
        const numStr = String(idx + 1).padStart(2, '0');
        const diff = lvl.mini ? `最少${lvl.mini}步` : '';
        const rec = progressData[idx];
        const status = rec ? `[已過 ${rec.bestMoves}步] ` : '';
        option.textContent = `${status}第 ${numStr} 關 (${diff})`;
        levelSelect.appendChild(option);
    });
    levelSelect.value = prevValue;
}

// 初始化
function init() {
    populateLevelSelect();

    levelSelect.addEventListener('change', (e) => {
        loadLevel(parseInt(e.target.value, 10));
    });
    btnReset.addEventListener('click', () => loadLevel(currentLevelIndex));
    btnBack.addEventListener('click', undo);
    btnForward.addEventListener('click', redo);
    btnHint.addEventListener('click', requestHint);
    if (btnApplyHint) btnApplyHint.addEventListener('click', applyCurrentHint);
    if (btnAutoHint) btnAutoHint.addEventListener('click', toggleAutoHint);
    if (btnClearHint) btnClearHint.addEventListener('click', clearHint);

    btnSound.addEventListener('click', toggleSound);
    btnGuide.addEventListener('click', () => openModal(guideModal, btnGuide));
    btnCloseGuide.addEventListener('click', () => closeModal(guideModal, btnGuide));

    btnReplayLevel.addEventListener('click', () => {
        closeModal(winModal);
        loadLevel(currentLevelIndex);
    });
    btnNextLevel.addEventListener('click', () => {
        closeModal(winModal);
        if (currentLevelIndex < LEVELS.length - 1) {
            loadLevel(currentLevelIndex + 1);
        }
    });
    btnCloseModal.addEventListener('click', () => closeModal(winModal));

    // 點擊彈窗背景關閉
    [guideModal, winModal].forEach(m => {
        m.addEventListener('click', (e) => {
            if (e.target === m) {
                closeModal(m, m === guideModal ? btnGuide : null);
            }
        });
    });

    // 鍵盤操作
    document.addEventListener('keydown', handleKeyDown);

    // 載入第一關
    loadLevel(0);
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    btnSound.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
    iconSoundOn.hidden = !soundEnabled;
    iconSoundOff.hidden = soundEnabled;
    if (soundEnabled) {
        playTone(440, 60, 'sine', 0.06);
    }
}

function openModal(modalEl, triggerBtn = null) {
    resetDragState();
    modalEl.classList.add('visible');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'true');
}

function closeModal(modalEl, triggerBtn = null) {
    if (modalEl === winModal && winModalTimer) {
        clearTimeout(winModalTimer);
        winModalTimer = null;
    }
    modalEl.classList.remove('visible');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'false');
}

// 載入關卡
function loadLevel(index) {
    resetDragState();
    if (winModalTimer) {
        clearTimeout(winModalTimer);
        winModalTimer = null;
    }
    closeModal(winModal);
    clearHint();
    hasWonCurrentLevel = false;
    selectedBlockId = null;
    currentLevelIndex = index;
    levelSelect.value = index;

    const levelData = LEVELS[index];
    blocks = parseBoardString(levelData.board);
    historyStack = [];
    futureStack = [];
    moveCount = 0;
    cachedSolution = null;
    cachedStateSig = null;

    // 更新難度與任務卡
    const diff = getDifficultyMeta(levelData.mini);
    difficultyBadge.textContent = diff.label;
    difficultyBadge.className = `badge ${diff.cls}`;

    const info = getLevelMissionInfo(levelData, index, blocks);
    missionDescEl.textContent = info.missionDesc;
    missionTipEl.textContent = info.missionTip;

    statTargetEl.textContent = levelData.mini ? `${levelData.mini}` : '-';
    updateBestStat();
    updateMoveStat();
    updateButtons();

    buildBoardDOM();
}

function updateMoveStat() {
    statMovesEl.textContent = String(moveCount);
}

function updateBestStat() {
    const rec = progressData[currentLevelIndex];
    statBestEl.textContent = rec ? String(rec.bestMoves) : '-';
}

function updateButtons() {
    btnBack.disabled = historyStack.length === 0;
    btnForward.disabled = futureStack.length === 0;
}

// 只在載入關卡時建立 DOM 元素
function buildBoardDOM() {
    // 清除舊方塊，保留 hintOverlayEl
    blockElements.forEach(el => el.remove());
    blockElements.clear();

    blocks.forEach(block => {
        const outer = document.createElement('div');
        outer.className = `block ${block.color}`;
        if (block.h > block.w) outer.classList.add('vertical-text');
        outer.dataset.id = block.id;
        outer.style.width = `calc(${block.w} * var(--unit-size))`;
        outer.style.height = `calc(${block.h} * var(--unit-size))`;
        outer.style.transform = `translate3d(calc(${block.x} * var(--unit-size)), calc(${block.y} * var(--unit-size)), 0)`;

        const inner = document.createElement('div');
        inner.className = 'block-inner';
        inner.textContent = block.text || '';
        outer.appendChild(inner);

        outer.addEventListener('pointerdown', (e) => handleDragStart(e, block));
        boardEl.appendChild(outer);
        blockElements.set(block.id, outer);
    });
}

function updateBlockTransform(block, offsetX = 0, offsetY = 0) {
    const el = blockElements.get(block.id);
    if (!el) return;
    if (offsetX === 0 && offsetY === 0) {
        el.style.transform = `translate3d(calc(${block.x} * var(--unit-size)), calc(${block.y} * var(--unit-size)), 0)`;
    } else {
        el.style.transform = `translate3d(calc(${block.x} * var(--unit-size) + ${offsetX}px), calc(${block.y} * var(--unit-size) + ${offsetY}px), 0)`;
    }
}

function syncAllBlockTransforms() {
    blocks.forEach(b => updateBlockTransform(b, 0, 0));
    updateSelectedVisual();
    updateHintOverlayPosition();
}

function updateSelectedVisual() {
    blockElements.forEach((el, id) => {
        el.classList.toggle('selected', id === selectedBlockId);
    });
}

// 復原 / 重做（只存移動差值，省記憶體且可保留動畫）
function undo() {
    if (historyStack.length === 0) return;
    clearHint();
    const move = historyStack.pop();
    const block = blocks.find(b => b.id === move.id);
    if (!block) return;
    block.x -= move.dx;
    block.y -= move.dy;
    moveCount = Math.max(0, moveCount - 1);
    futureStack.push(move);
    updateBlockTransform(block);
    updateMoveStat();
    updateButtons();
    playSlideSound();
}

function redo() {
    if (futureStack.length === 0) return;
    clearHint();
    const move = futureStack.pop();
    const block = blocks.find(b => b.id === move.id);
    if (!block) return;
    block.x += move.dx;
    block.y += move.dy;
    moveCount++;
    historyStack.push(move);
    updateBlockTransform(block);
    updateMoveStat();
    updateButtons();
    playSlideSound();
    checkWin();
}

// 碰撞與移動
function canBlockMove(block, dx, dy) {
    const newX = block.x + dx;
    const newY = block.y + dy;
    if (newX < 0 || newX + block.w > GRID_W) return false;
    if (newY < 0 || newY + block.h > GRID_H) return false;

    return !blocks.some(other => {
        if (other.id === block.id) return false;
        return rectIntersect(
            { x: newX, y: newY, w: block.w, h: block.h },
            { x: other.x, y: other.y, w: other.w, h: other.h }
        );
    });
}

function tryMove(block, dx, dy, isFromHint = false) {
    if (hasWonCurrentLevel) return false;
    if (!canBlockMove(block, dx, dy)) return false;

    const prevWasHintMatch = isFromHint || (
        currentHint &&
        currentHint.id === block.id &&
        currentHint.dx === dx &&
        currentHint.dy === dy
    );

    historyStack.push({ id: block.id, dx, dy });
    futureStack = [];
    block.x += dx;
    block.y += dy;
    moveCount++;

    updateBlockTransform(block);
    updateMoveStat();
    updateButtons();
    playSlideSound();

    if (prevWasHintMatch && cachedSolution && cachedSolution.length > 0) {
        cachedSolution.shift();
        cachedStateSig = getStateSignature(blocks);
        if (hintModeActive && cachedSolution.length > 0 && !hasWonCurrentLevel) {
            // 持續引導模式：自動推進顯示下一步
            displayNextHintStep(false);
        } else {
            clearHintVisualOnly();
            currentHint = null;
            if (!hintModeActive) hintBanner.hidden = true;
        }
    } else if (hintModeActive && !isFromHint) {
        // 玩家沒照提示走：停止自動示範並重新提示
        stopAutoHint();
        clearHintVisualOnly();
        currentHint = null;
        showHintMessage('已偏離提示路徑，點擊「提示」可從目前盤面重新規劃。', false);
    } else {
        clearHint();
    }

    checkWin();
    return true;
}

function rectIntersect(r1, r2) {
    return !(
        r2.x >= r1.x + r1.w ||
        r2.x + r2.w <= r1.x ||
        r2.y >= r1.y + r1.h ||
        r2.y + r2.h <= r1.y
    );
}

// 智慧提示引導（Guide Hint）
function getArrowSvg(dirName) {
    const paths = {
        U: '<line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline>',
        D: '<line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline>',
        L: '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
        R: '<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>'
    };
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${paths[dirName] || ''}</svg>`;
}

function requestHint() {
    if (hasWonCurrentLevel || isHintSolving) return;
    if (typeof solvePuzzle !== 'function') return;

    hintModeActive = true;
    const sig = getStateSignature(blocks);
    if (!cachedSolution || cachedStateSig !== sig || cachedSolution.length === 0) {
        isHintSolving = true;
        btnHint.disabled = true;
        showHintMessage('正在計算最佳提示路徑…', false);
        // 讓瀏覽器先繪製提示狀態訊息再執行計算
        setTimeout(() => {
            const path = solvePuzzle(blocks, { maxIterations: 250000 });
            isHintSolving = false;
            btnHint.disabled = false;
            if (hasWonCurrentLevel || !hintModeActive) return;
            if (!path || path.length === 0) {
                showHintMessage('目前盤面暫時無法算出提示，建議先退回幾步或重置。', false);
                return;
            }
            cachedSolution = path;
            cachedStateSig = sig;
            displayNextHintStep(true);
        }, 24);
        return;
    }

    displayNextHintStep(true);
}

function displayNextHintStep(playAudio = true) {
    if (!cachedSolution || cachedSolution.length === 0) return;
    const step = cachedSolution[0];
    const block = blocks.find(b => b.id === step.id);
    if (!block) return;

    currentHint = { ...step, remainingSteps: cachedSolution.length };
    selectedBlockId = block.id;
    updateSelectedVisual();

    clearHintVisualOnly();
    const el = blockElements.get(block.id);
    if (el) el.classList.add('hint-target');

    hintOverlayEl.innerHTML = `<div class="hint-arrow-badge dir-${step.dirName}">${getArrowSvg(step.dirName)}</div>`;
    hintOverlayEl.hidden = false;
    if (hintDestEl) hintDestEl.hidden = false;
    updateHintOverlayPosition();

    const typeLabel = block.type === '2x2' ? '2x2' : block.type === '2x1' ? '橫將' : block.type === '1x2' ? '縱將' : '小兵';
    showHintMessage(`提示引導：將「${block.text}」（${typeLabel}）向${step.dirLabel}移 1 格（剩餘 ${cachedSolution.length} 步）`, true);
    if (playAudio) playHintSound();
}

function updateHintOverlayPosition() {
    if (!currentHint || hintOverlayEl.hidden) return;
    const block = blocks.find(b => b.id === currentHint.id);
    if (!block) return;
    hintOverlayEl.style.width = `calc(${block.w} * var(--unit-size))`;
    hintOverlayEl.style.height = `calc(${block.h} * var(--unit-size))`;
    hintOverlayEl.style.transform = `translate3d(calc(${block.x} * var(--unit-size)), calc(${block.y} * var(--unit-size)), 0)`;

    if (hintDestEl) {
        const destX = block.x + currentHint.dx;
        const destY = block.y + currentHint.dy;
        hintDestEl.style.width = `calc(${block.w} * var(--unit-size))`;
        hintDestEl.style.height = `calc(${block.h} * var(--unit-size))`;
        hintDestEl.style.transform = `translate3d(calc(${destX} * var(--unit-size)), calc(${destY} * var(--unit-size)), 0)`;
    }
}

function showHintMessage(msg, showActionBtns) {
    if (hintTextEl) hintTextEl.textContent = msg;
    if (btnApplyHint) btnApplyHint.hidden = !showActionBtns;
    if (btnAutoHint) btnAutoHint.hidden = !showActionBtns;
    if (hintBanner) hintBanner.hidden = false;
}

function applyCurrentHint() {
    if (!currentHint) return;
    const block = blocks.find(b => b.id === currentHint.id);
    if (!block) return;
    tryMove(block, currentHint.dx, currentHint.dy, true);
}

function toggleAutoHint() {
    if (autoPlayTimer) {
        stopAutoHint();
        return;
    }
    if (!currentHint || hasWonCurrentLevel) return;
    if (btnAutoHint) {
        btnAutoHint.textContent = '暫停示範';
        btnAutoHint.classList.add('is-playing');
    }

    const stepLoop = () => {
        if (hasWonCurrentLevel || !hintModeActive || !currentHint) {
            stopAutoHint();
            return;
        }
        applyCurrentHint();
        if (hasWonCurrentLevel || !currentHint) {
            stopAutoHint();
            return;
        }
        autoPlayTimer = setTimeout(stepLoop, 520);
    };
    autoPlayTimer = setTimeout(stepLoop, 180);
}

function stopAutoHint() {
    if (autoPlayTimer) {
        clearTimeout(autoPlayTimer);
        autoPlayTimer = null;
    }
    if (btnAutoHint) {
        btnAutoHint.textContent = '自動示範';
        btnAutoHint.classList.remove('is-playing');
    }
}

function clearHintVisualOnly() {
    blockElements.forEach(el => el.classList.remove('hint-target'));
    if (hintOverlayEl) {
        hintOverlayEl.hidden = true;
        hintOverlayEl.innerHTML = '';
    }
    if (hintDestEl) hintDestEl.hidden = true;
}

function clearHint() {
    stopAutoHint();
    hintModeActive = false;
    currentHint = null;
    clearHintVisualOnly();
    hintBanner.hidden = true;
}

// 拖曳控制（Pointer Events + 跟手微調）
let isDragging = false;
let activePointerId = null;
let activeElement = null;
let activeBlock = null;
let startX = 0;
let startY = 0;
let dragAxis = null; // null | 'x' | 'y'

function resetDragState() {
    if (activeBlock) {
        updateBlockTransform(activeBlock, 0, 0);
    }
    if (activeElement) {
        activeElement.classList.remove('dragging');
        if (activePointerId !== null && activeElement.releasePointerCapture) {
            try {
                if (activeElement.hasPointerCapture && activeElement.hasPointerCapture(activePointerId)) {
                    activeElement.releasePointerCapture(activePointerId);
                }
            } catch (_) {}
        }
    }
    isDragging = false;
    activePointerId = null;
    activeElement = null;
    activeBlock = null;
    dragAxis = null;
    document.removeEventListener('pointermove', handleDragMove);
    document.removeEventListener('pointerup', handleDragEnd);
    document.removeEventListener('pointercancel', handleDragCancel);
}

function handleDragStart(e, block) {
    if (hasWonCurrentLevel || isDragging) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    selectedBlockId = block.id;
    updateSelectedVisual();

    isDragging = true;
    activePointerId = e.pointerId;
    activeElement = e.currentTarget;
    activeBlock = block;
    dragAxis = null;
    startX = e.clientX;
    startY = e.clientY;

    activeElement.classList.add('dragging');
    if (activeElement.setPointerCapture) {
        try {
            activeElement.setPointerCapture(e.pointerId);
        } catch (_) {}
    }

    document.addEventListener('pointermove', handleDragMove, { passive: false });
    document.addEventListener('pointerup', handleDragEnd);
    document.addEventListener('pointercancel', handleDragCancel);
}

function handleDragMove(e) {
    if (!isDragging || !activeBlock || e.pointerId !== activePointerId) return;
    e.preventDefault();

    const unit = getUnitSize();
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const threshold = unit * 0.36;

    // 鎖定主移動軸，手感更穩定
    if (!dragAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        dragAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }

    if (dragAxis === 'x') {
        const dir = dx > 0 ? 1 : dx < 0 ? -1 : 0;
        const canMoveDir = dir !== 0 && canBlockMove(activeBlock, dir, 0);
        if (canMoveDir && Math.abs(dx) >= threshold) {
            tryMove(activeBlock, dir, 0);
            startX = e.clientX;
            startY = e.clientY;
            updateBlockTransform(activeBlock, 0, 0);
        } else if (canMoveDir) {
            const clamped = Math.max(-unit * 0.48, Math.min(unit * 0.48, dx));
            updateBlockTransform(activeBlock, clamped, 0);
        } else {
            updateBlockTransform(activeBlock, dx * 0.08, 0);
        }
    } else if (dragAxis === 'y') {
        const dir = dy > 0 ? 1 : dy < 0 ? -1 : 0;
        const canMoveDir = dir !== 0 && canBlockMove(activeBlock, 0, dir);
        if (canMoveDir && Math.abs(dy) >= threshold) {
            tryMove(activeBlock, 0, dir);
            startX = e.clientX;
            startY = e.clientY;
            updateBlockTransform(activeBlock, 0, 0);
        } else if (canMoveDir) {
            const clamped = Math.max(-unit * 0.48, Math.min(unit * 0.48, dy));
            updateBlockTransform(activeBlock, 0, clamped);
        } else {
            updateBlockTransform(activeBlock, 0, dy * 0.08);
        }
    }
}

function handleDragEnd(e) {
    if (e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
    resetDragState();
    checkWin();
}

function handleDragCancel(e) {
    if (e && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
    resetDragState();
}

// 鍵盤操作
function handleKeyDown(e) {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (e.key === 'Escape') {
        if (guideModal.classList.contains('visible')) closeModal(guideModal, btnGuide);
        if (winModal.classList.contains('visible')) closeModal(winModal);
        return;
    }

    if (guideModal.classList.contains('visible') || winModal.classList.contains('visible')) return;

    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        undo();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        redo();
        return;
    }
    if (key === 'z') {
        undo();
        return;
    }
    if (key === 'y') {
        redo();
        return;
    }
    if (key === 'r') {
        loadLevel(currentLevelIndex);
        return;
    }
    if (key === 'h') {
        requestHint();
        return;
    }

    const dirMap = {
        arrowup: { dx: 0, dy: -1 },
        w: { dx: 0, dy: -1 },
        arrowdown: { dx: 0, dy: 1 },
        s: { dx: 0, dy: 1 },
        arrowleft: { dx: -1, dy: 0 },
        a: { dx: -1, dy: 0 },
        arrowright: { dx: 1, dy: 0 },
        d: { dx: 1, dy: 0 }
    };
    const dir = dirMap[key];
    if (dir && selectedBlockId) {
        e.preventDefault();
        const block = blocks.find(b => b.id === selectedBlockId);
        if (block) tryMove(block, dir.dx, dir.dy);
    }
}

// 過關檢查與星級結算
function renderStars(count) {
    const starPath = 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';
    let html = '';
    for (let i = 1; i <= 3; i++) {
        const cls = i <= count ? 'star-filled' : 'star-empty';
        html += `<svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" class="${cls}" aria-hidden="true"><path d="${starPath}"></path></svg>`;
    }
    winStarsEl.innerHTML = html;
}

function checkWin() {
    if (hasWonCurrentLevel) return;

    const main = blocks.find(b => b.id === 'main');
    if (main && main.x === 1 && main.y === 3) {
        hasWonCurrentLevel = true;
        resetDragState();
        clearHint();

        const levelData = LEVELS[currentLevelIndex];
        const target = levelData.mini || moveCount;
        const prevBest = progressData[currentLevelIndex]?.bestMoves;
        const isNewRecord = prevBest === undefined || moveCount < prevBest;

        if (isNewRecord) {
            progressData[currentLevelIndex] = { bestMoves: moveCount };
            saveProgress();
            populateLevelSelect();
            updateBestStat();
        }

        const ratio = moveCount / Math.max(1, target);
        const stars = ratio <= 1.25 ? 3 : ratio <= 1.8 ? 2 : 1;
        renderStars(stars);

        winMovesEl.textContent = String(moveCount);
        winTargetEl.textContent = String(target);
        winBestEl.textContent = String(progressData[currentLevelIndex].bestMoves);
        winNewRecordEl.hidden = !isNewRecord;

        const numStr = String(currentLevelIndex + 1).padStart(2, '0');
        winSummaryEl.textContent = `你成功在第 ${numStr} 關讓曹操從出口脫困。`;
        btnNextLevel.hidden = currentLevelIndex >= LEVELS.length - 1;

        playWinSound();
        winModalTimer = setTimeout(() => {
            winModalTimer = null;
            openModal(winModal);
        }, 220);
    }
}

function parseBoardString(str) {
    const parsedBlocks = [];
    const visited = new Array(20).fill(false);

    const vNames = ['張飛', '趙雲', '馬超', '黃忠', '魏延'];
    const hNames = ['關羽', '許褚'];
    let vIndex = 0;
    let hIndex = 0;

    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 4; x++) {
            const i = y * 4 + x;
            if (visited[i]) continue;

            const char = str[i];
            if (char === '@') {
                visited[i] = true;
                continue;
            }

            const hasRight = x < 3 && str[i + 1] === char && !visited[i + 1];
            const hasDown = y < 4 && str[i + 4] === char && !visited[i + 4];

            let w = 1, h = 1;
            let type = '';
            let color = '';
            let text = '';
            let id = `block_${char}_${i}`;

            if (hasRight && hasDown) {
                w = 2; h = 2;
                type = '2x2';
                color = 'red';
                text = '曹操';
                id = 'main';
                visited[i] = visited[i + 1] = visited[i + 4] = visited[i + 5] = true;
            } else if (hasRight) {
                w = 2; h = 1;
                type = '2x1';
                color = 'green';
                text = hNames[hIndex % hNames.length];
                hIndex++;
                visited[i] = visited[i + 1] = true;
            } else if (hasDown) {
                w = 1; h = 2;
                type = '1x2';
                color = 'yellow';
                text = vNames[vIndex % vNames.length];
                vIndex++;
                visited[i] = visited[i + 4] = true;
            } else {
                w = 1; h = 1;
                type = '1x1';
                color = 'blue';
                text = '卒';
                visited[i] = true;
            }

            parsedBlocks.push({ id, type, x, y, w, h, color, text });
        }
    }
    return parsedBlocks;
}

// 啟動
init();
