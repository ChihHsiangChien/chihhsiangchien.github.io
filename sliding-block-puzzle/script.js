const GAP = 2; // px
const GRID_W = 4;
const GRID_H = 5;

// State
let currentLevelIndex = 0;
let blocks = []; // Array of objects: { id, type, x, y, color, w, h }
let historyStack = [];
let futureStack = [];
let hasWonCurrentLevel = false;
let winModalTimer = null;

// Audio
let audioCtx = null;
function getAudioCtx() {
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
    getAudioCtx();
}
['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
    document.addEventListener(evt, unlockAudio, { once: true, passive: true });
});
document.addEventListener('dblclick', (e) => e.preventDefault());

function playTone(freq, duration, type = 'sine', volume = 0.08) {
    const ctx = getAudioCtx();
    if (!ctx) return;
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
    }, duration);
}

function playSlideSound() {
    playTone(220, 60, 'triangle', 0.08);
}

function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        setTimeout(() => playTone(freq, 180, 'sine', 0.1), idx * 90);
    });
}

function getUnitSize() {
    const unit = boardEl ? boardEl.clientWidth / GRID_W : 80;
    return unit > 0 ? unit : 80;
}

// DOM Elements
const boardEl = document.getElementById('board');
const levelSelect = document.getElementById('level-select');
const btnReset = document.getElementById('btn-reset');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const modal = document.getElementById('win-modal');
const btnNextLevel = document.getElementById('btn-next-level');
const btnCloseModal = document.getElementById('btn-close-modal');

// Init
function init() {
    // Populate Level Select
    levelSelect.innerHTML = ''; // Clear existing options
    LEVELS.forEach((lvl, idx) => {
        const option = document.createElement('option');
        option.value = idx;
        const difficulty = lvl.mini ? `(最少${lvl.mini}步)` : '';
        option.textContent = `${lvl.name} ${difficulty}`; 
        levelSelect.appendChild(option);
    });

    levelSelect.addEventListener('change', (e) => loadLevel(parseInt(e.target.value)));
    btnReset.addEventListener('click', () => loadLevel(currentLevelIndex));
    btnBack.addEventListener('click', undo);
    btnForward.addEventListener('click', redo);
    btnNextLevel.addEventListener('click', () => {
        closeModal();
        if (currentLevelIndex < LEVELS.length - 1) {
            loadLevel(currentLevelIndex + 1);
        }
    });
    btnCloseModal.addEventListener('click', closeModal);

    // Initial Load
    loadLevel(0);
}

function loadLevel(index) {
    resetDragState();
    if (winModalTimer) {
        clearTimeout(winModalTimer);
        winModalTimer = null;
    }
    closeModal();
    hasWonCurrentLevel = false;
    currentLevelIndex = index;
    levelSelect.value = index;
    
    const levelData = LEVELS[index];
    
    if (levelData.board) {
        blocks = parseBoardString(levelData.board);
    } else {
        // Fallback for old format if any (though we replaced all)
        blocks = levelData.blocks.map(b => {
             let w = 1, h = 1;
             if (b.type === '2x2') { w = 2; h = 2; }
             else if (b.type === '1x2') { w = 1; h = 2; }
             else if (b.type === '2x1') { w = 2; h = 1; }
             return { ...b, w, h };
        });
    }

    historyStack = [];
    futureStack = [];
    updateButtons();
    render();
}

function render() {
    boardEl.innerHTML = '';
    blocks.forEach(block => {
        const div = document.createElement('div');
        div.classList.add('block', block.color);
        if (block.h > block.w) div.classList.add('vertical-text');
        
        div.style.width = `calc(${block.w} * var(--unit-size))`;
        div.style.height = `calc(${block.h} * var(--unit-size))`;
        div.style.transform = `translate(calc(${block.x} * var(--unit-size)), calc(${block.y} * var(--unit-size)))`;
        div.textContent = block.text || '';
        
        // Drag Handling (Pointer Events)
        div.addEventListener('pointerdown', (e) => handleDragStart(e, block));

        boardEl.appendChild(div);
    });
}

// History
function saveState() {
    // Deep copy current blocks
    const state = JSON.stringify(blocks);
    historyStack.push(state);
    futureStack = []; // Clear redo
    updateButtons();
}

function undo() {
    if (historyStack.length === 0) return;
    const currentState = JSON.stringify(blocks);
    futureStack.push(currentState);
    
    const prev = JSON.parse(historyStack.pop());
    blocks = prev;
    render();
    updateButtons();
}

function redo() {
    if (futureStack.length === 0) return;
    const currentState = JSON.stringify(blocks);
    historyStack.push(currentState);
    
    const next = JSON.parse(futureStack.pop());
    blocks = next;
    render();
    updateButtons();
}

function updateButtons() {
    btnBack.disabled = historyStack.length === 0;
    btnForward.disabled = futureStack.length === 0;
}

// Movement Logic
let isDragging = false;
let activePointerId = null;
let activeElement = null;
let startX, startY;
let initialBlockX, initialBlockY;
let activeBlock = null;

function resetDragState() {
    if (activeElement && activePointerId !== null && activeElement.releasePointerCapture) {
        try {
            if (activeElement.hasPointerCapture && activeElement.hasPointerCapture(activePointerId)) {
                activeElement.releasePointerCapture(activePointerId);
            }
        } catch (_) {}
    }
    isDragging = false;
    activePointerId = null;
    activeElement = null;
    activeBlock = null;
    document.removeEventListener('pointermove', handleDragMove);
    document.removeEventListener('pointerup', handleDragEnd);
    document.removeEventListener('pointercancel', handleDragCancel);
}

function handleDragStart(e, block) {
    if (isDragging) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    isDragging = true;
    activePointerId = e.pointerId;
    activeElement = e.currentTarget;
    activeBlock = block;

    if (activeElement && activeElement.setPointerCapture) {
        try {
            activeElement.setPointerCapture(e.pointerId);
        } catch (_) {}
    }

    startX = e.clientX;
    startY = e.clientY;
    initialBlockX = block.x;
    initialBlockY = block.y;

    document.addEventListener('pointermove', handleDragMove);
    document.addEventListener('pointerup', handleDragEnd);
    document.addEventListener('pointercancel', handleDragCancel);
}

function handleDragMove(e) {
    if (!isDragging || !activeBlock || e.pointerId !== activePointerId) return;
    e.preventDefault();

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const threshold = getUnitSize() / 2;

    // Determine primary axis of movement
    if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal
        if (Math.abs(dx) > threshold) {
            const direction = dx > 0 ? 1 : -1;
            tryMove(activeBlock, direction, 0);
            // Reset drag origin to allow continuous movement
            startX = e.clientX;
            startY = e.clientY;
        }
    } else {
        // Vertical
        if (Math.abs(dy) > threshold) {
            const direction = dy > 0 ? 1 : -1;
            tryMove(activeBlock, 0, direction);
            startX = e.clientX;
            startY = e.clientY;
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

function tryMove(block, dx, dy) {
    const newX = block.x + dx;
    const newY = block.y + dy;
    
    // Boundary Check
    if (newX < 0 || newX + block.w > GRID_W) return;
    if (newY < 0 || newY + block.h > GRID_H) return;
    
    // Collision Check
    // We mask out the 'block' itself from the check
    const collision = blocks.some(other => {
        if (other.id === block.id) return false;
        return rectIntersect(
            {x: newX, y: newY, w: block.w, h: block.h},
            {x: other.x, y: other.y, w: other.w, h: other.h}
        );
    });
    
    if (!collision) {
        saveState(); // Save before move
        block.x = newX;
        block.y = newY;
        playSlideSound();
        render(); // Re-render to update position
    }
}

function rectIntersect(r1, r2) {
    return !(r2.x >= r1.x + r1.w || 
             r2.x + r2.w <= r1.x || 
             r2.y >= r1.y + r1.h || 
             r2.y + r2.h <= r1.y);
}

function checkWin() {
    if (hasWonCurrentLevel) return;

    const main = blocks.find(b => b.id === 'main');
    if (main && main.x === 1 && main.y === 3) {
        hasWonCurrentLevel = true;
        resetDragState();
        playWinSound();
        winModalTimer = setTimeout(() => {
            winModalTimer = null;
            modal.classList.add('visible');
        }, 200);
    }
}

// End of Script

function closeModal() {
    if (winModalTimer) {
        clearTimeout(winModalTimer);
        winModalTimer = null;
    }
    modal.classList.remove('visible');
}

// Start
init();

function parseBoardString(str) {
    const parsedBlocks = [];
    const visited = new Array(20).fill(false);
    
    // Name Pools
    const vNames = ['張飛', '趙雲', '馬超', '黃忠', '魏延'];
    const hNames = ['關羽', '許褚'];
    let vIndex = 0;
    let hIndex = 0;
    
    // Iterate 4x5 grid
    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 4; x++) {
            const i = y * 4 + x;
            if (visited[i]) continue;
            
            const char = str[i];
            if (char === '@') {
                visited[i] = true;
                continue;
            }
            
            // Determine shape
            // Check right
            let hasRight = false;
            if (x < 3) {
                 const iRight = i + 1;
                 if (str[iRight] === char && !visited[iRight]) hasRight = true;
            }
            
            // Check down
            let hasDown = false;
            if (y < 4) {
                const iDown = i + 4;
                if (str[iDown] === char && !visited[iDown]) hasDown = true;
            }
            
            let w = 1, h = 1;
            let type = '';
            let color = '';
            let text = '';
            // id needs to be unique. use char + index
            let id = `block_${char}_${i}`;
            
            if (hasRight && hasDown) {
                // 2x2
                // Verify check diagonal just in case, but usually sufficient
                w = 2; h = 2;
                type = '2x2';
                color = 'red';
                text = '曹操';
                id = 'main';
                
                visited[i] = true;
                visited[i+1] = true;
                visited[i+4] = true;
                visited[i+5] = true;
            } else if (hasRight) {
                // 2x1
                w = 2; h = 1;
                type = '2x1';
                color = 'green';
                text = hNames[hIndex % hNames.length];
                hIndex++;
                
                visited[i] = true;
                visited[i+1] = true;
            } else if (hasDown) {
                // 1x2
                w = 1; h = 2;
                type = '1x2';
                color = 'yellow';
                text = vNames[vIndex % vNames.length];
                vIndex++;
                
                visited[i] = true;
                visited[i+4] = true;
            } else {
                // 1x1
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
