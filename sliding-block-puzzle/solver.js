// solver.js - 高效能對稱剪枝 BFS 求解器（支援同型方塊等價與水平鏡像剪枝）

(function (global) {
    const GRID_W = 4;
    const GRID_H = 5;
    const CELLS = GRID_W * GRID_H;

    // 方向表：上、下、左、右
    const DIRS = [
        { dx: 0, dy: -1, name: 'U', label: '上' },
        { dx: 0, dy: 1, name: 'D', label: '下' },
        { dx: -1, dy: 0, name: 'L', label: '左' },
        { dx: 1, dy: 0, name: 'R', label: '右' }
    ];

    // 依方塊尺寸編碼類型（0 為空位）
    function getTypeCode(w, h) {
        if (w === 2 && h === 2) return 1; // 曹操 2x2
        if (w === 2 && h === 1) return 2; // 橫將 2x1
        if (w === 1 && h === 2) return 3; // 縱將 1x2
        return 4;                         // 小兵 1x1
    }

    // 計算含同型別等價與左右鏡像的 canonical state key（BigInt，零碰撞且比字串快）
    // 每格 3 bits（0~4），共 20 格 = 60 bits
    const SHIFT_NORM = new Array(CELLS);
    const SHIFT_MIRROR = new Array(CELLS);
    for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
            const idx = y * GRID_W + x;
            SHIFT_NORM[idx] = BigInt(idx * 3);
            const mx = (GRID_W - 1) - x;
            SHIFT_MIRROR[idx] = BigInt((y * GRID_W + mx) * 3);
        }
    }

    const TYPE_CODE_BI = [0n, 1n, 2n, 3n, 4n];

    function computeCanonicalKey(positions, widths, heights, types, count) {
        let kNorm = 0n;
        let kMirr = 0n;
        for (let i = 0; i < count; i++) {
            const x = positions[i * 2];
            const y = positions[i * 2 + 1];
            const w = widths[i];
            const h = heights[i];
            const code = TYPE_CODE_BI[types[i]];
            for (let dy = 0; dy < h; dy++) {
                const rowBase = (y + dy) * GRID_W;
                for (let dx = 0; dx < w; dx++) {
                    const idx = rowBase + x + dx;
                    kNorm |= code << SHIFT_NORM[idx];
                    kMirr |= code << SHIFT_MIRROR[idx];
                }
            }
        }
        return kNorm < kMirr ? kNorm : kMirr;
    }

    function fillOccupancy(positions, widths, heights, count, occ) {
        occ.fill(-1);
        for (let i = 0; i < count; i++) {
            const x = positions[i * 2];
            const y = positions[i * 2 + 1];
            const w = widths[i];
            const h = heights[i];
            for (let dy = 0; dy < h; dy++) {
                const rowBase = (y + dy) * GRID_W;
                for (let dx = 0; dx < w; dx++) {
                    occ[rowBase + x + dx] = i;
                }
            }
        }
    }

    function canMove(blockIdx, x, y, w, h, dx, dy, occ) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx + w > GRID_W || ny + h > GRID_H) {
            return false;
        }
        if (dx === -1) {
            for (let r = 0; r < h; r++) {
                if (occ[(y + r) * GRID_W + nx] !== -1) return false;
            }
            return true;
        }
        if (dx === 1) {
            const tx = x + w;
            for (let r = 0; r < h; r++) {
                if (occ[(y + r) * GRID_W + tx] !== -1) return false;
            }
            return true;
        }
        if (dy === -1) {
            const rowBase = ny * GRID_W;
            for (let c = 0; c < w; c++) {
                if (occ[rowBase + x + c] !== -1) return false;
            }
            return true;
        }
        if (dy === 1) {
            const rowBase = (y + h) * GRID_W;
            for (let c = 0; c < w; c++) {
                if (occ[rowBase + x + c] !== -1) return false;
            }
            return true;
        }
        return false;
    }

    /**
     * 求解華容道最佳路徑
     * @param {Array} initialBlocks 當前盤面方塊陣列
     * @param {Object} options { maxIterations }
     * @returns {Array|null} 移動陣列 [{ id, dx, dy, dirName, dirLabel }]，若已通關回傳 []，無解/超時回傳 null
     */
    function solvePuzzle(initialBlocks, options = {}) {
        const maxIterations = options.maxIterations || 250000;
        const count = initialBlocks.length;
        if (count === 0) return null;

        let mainIdx = -1;
        const ids = new Array(count);
        const widths = new Uint8Array(count);
        const heights = new Uint8Array(count);
        const types = new Uint8Array(count);
        const startPos = new Uint8Array(count * 2);

        for (let i = 0; i < count; i++) {
            const b = initialBlocks[i];
            ids[i] = b.id;
            widths[i] = b.w;
            heights[i] = b.h;
            types[i] = getTypeCode(b.w, b.h);
            startPos[i * 2] = b.x;
            startPos[i * 2 + 1] = b.y;
            if (b.id === 'main') mainIdx = i;
        }

        if (mainIdx === -1) return null;

        // 已經通關
        if (startPos[mainIdx * 2] === 1 && startPos[mainIdx * 2 + 1] === 3) {
            return [];
        }

        const startKey = computeCanonicalKey(startPos, widths, heights, types, count);
        const visited = new Set();
        visited.add(startKey);

        // 陣列指標佇列，避免 shift() 的 O(N) 開銷
        const queuePos = [startPos];
        const parentIdx = [-1];
        const moveBlock = [-1];
        const moveDir = [-1];
        const occ = new Int8Array(CELLS);

        let head = 0;
        while (head < queuePos.length) {
            if (head >= maxIterations) {
                return null;
            }

            const pos = queuePos[head];
            fillOccupancy(pos, widths, heights, count, occ);

            for (let i = 0; i < count; i++) {
                const bx = pos[i * 2];
                const by = pos[i * 2 + 1];
                const bw = widths[i];
                const bh = heights[i];

                for (let d = 0; d < 4; d++) {
                    const dir = DIRS[d];
                    if (!canMove(i, bx, by, bw, bh, dir.dx, dir.dy, occ)) continue;

                    const nextPos = new Uint8Array(pos);
                    nextPos[i * 2] = bx + dir.dx;
                    nextPos[i * 2 + 1] = by + dir.dy;

                    // 提前檢查目標達成
                    if (i === mainIdx && nextPos[i * 2] === 1 && nextPos[i * 2 + 1] === 3) {
                        const path = [{
                            id: ids[i],
                            dx: dir.dx,
                            dy: dir.dy,
                            dirName: dir.name,
                            dirLabel: dir.label
                        }];
                        let cur = head;
                        while (cur > 0) {
                            const bIdx = moveBlock[cur];
                            const mDir = DIRS[moveDir[cur]];
                            path.push({
                                id: ids[bIdx],
                                dx: mDir.dx,
                                dy: mDir.dy,
                                dirName: mDir.name,
                                dirLabel: mDir.label
                            });
                            cur = parentIdx[cur];
                        }
                        path.reverse();
                        return path;
                    }

                    const key = computeCanonicalKey(nextPos, widths, heights, types, count);
                    if (!visited.has(key)) {
                        visited.add(key);
                        queuePos.push(nextPos);
                        parentIdx.push(head);
                        moveBlock.push(i);
                        moveDir.push(d);
                    }
                }
            }
            head++;
        }

        return null;
    }

    /**
     * 取得目前盤面的單一步驟狀態鍵，用來判斷玩家是否仍沿著快取解前進
     */
    function getStateSignature(blocks) {
        return blocks
            .map(b => `${b.id}:${b.x},${b.y}`)
            .sort()
            .join('|');
    }

    global.solvePuzzle = solvePuzzle;
    global.getStateSignature = getStateSignature;
})(typeof window !== 'undefined' ? window : globalThis);
