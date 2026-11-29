// Get canvas and context
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// 防止雙擊誤放大
document.addEventListener('dblclick', (e) => {
    e.preventDefault();
});

// 畫布邏輯尺寸與樹的起始位置
let logicalWidth = 0;
let logicalHeight = 0;
let startX = 0;
let startY = 0;
let trunkLength = 0;

// Tree settings
let nextLengthRatio = 0.7;
let trunkWidth = 15;
let startHue = 30;
let endHue = 120;
let leafLength = 15;
let leafWidth = 4;
let leafEnable = true;
let leftAngle = 55;
let rightAngle = 55;
let leftRatio = 0.7;
let rightRatio = 0.3;
let totalDepth = 6;

let rafId = null;

/**
 * 依據容器尺寸與 devicePixelRatio (上限 2) 調整畫布大小
 */
function resizeCanvas() {
    const wrap = canvas.parentElement;
    const rect = wrap ? wrap.getBoundingClientRect() : canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    logicalWidth = Math.max(1, Math.floor(rect.width - 16));
    logicalHeight = Math.max(1, Math.floor(rect.height - 16));

    canvas.width = Math.round(logicalWidth * dpr);
    canvas.height = Math.round(logicalHeight * dpr);
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    startX = logicalWidth / 2;
    startY = logicalHeight;
    trunkLength = logicalHeight / 3;

    scheduleDraw();
}

/**
 * 使用 requestAnimationFrame 節流重繪，避免滑桿快速拖動造成遞迴卡頓
 */
function scheduleDraw() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
        rafId = null;
        renderTree();
    });
}

function renderTree() {
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
    drawTree(startX, startY, trunkLength, 0, totalDepth, totalDepth);
}

function updateValueDisplays() {
    document.getElementById('nextLengthRatioValue').textContent = nextLengthRatio.toFixed(2);
    document.getElementById('trunkWidthValue').textContent = String(trunkWidth);
    document.getElementById('startHueValue').textContent = String(startHue);
    document.getElementById('endHueValue').textContent = String(endHue);
    document.getElementById('leafLengthValue').textContent = String(leafLength);
    document.getElementById('leafWidthValue').textContent = String(leafWidth);
    document.getElementById('leftAngleValue').textContent = `${leftAngle}°`;
    document.getElementById('rightAngleValue').textContent = `${rightAngle}°`;
    document.getElementById('leftRatioValue').textContent = leftRatio.toFixed(2);
    document.getElementById('rightRatioValue').textContent = rightRatio.toFixed(2);
    document.getElementById('totalDepthValue').textContent = String(totalDepth);
}

// Update variables based on input values
function updateVariables(shouldDraw = true) {
    nextLengthRatio = parseFloat(document.getElementById('nextLengthRatio').value);
    trunkWidth = parseFloat(document.getElementById('trunkWidth').value);
    startHue = parseFloat(document.getElementById('startHue').value);
    endHue = parseFloat(document.getElementById('endHue').value);
    leafLength = parseFloat(document.getElementById('leafLength').value);
    leafWidth = parseFloat(document.getElementById('leafWidth').value);
    leafEnable = document.getElementById('leafEnable').checked;
    leftAngle = parseFloat(document.getElementById('leftAngle').value);
    rightAngle = parseFloat(document.getElementById('rightAngle').value);
    leftRatio = parseFloat(document.getElementById('leftRatio').value);
    rightRatio = parseFloat(document.getElementById('rightRatio').value);
    totalDepth = parseInt(document.getElementById('totalDepth').value, 10);

    updateValueDisplays();

    if (shouldDraw) {
        scheduleDraw();
    }
}

// Add event listeners to inputs
document.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', () => updateVariables(true));
    input.addEventListener('change', () => updateVariables(true));
});

window.addEventListener('resize', resizeCanvas);

// 畫樹的函數
function drawTree(x, y, length, angle, depth, maxDepth) {
    if (depth === 0) {
        if (leafEnable) {
            // 在最後一個depth畫完時，添加代表葉子的橢圓形
            const leafX = x + leafLength * Math.sin(angle);
            const leafY = y - leafLength * Math.cos(angle);
            const perpendicularAngle = angle + Math.PI / 2;

            ctx.beginPath();
            ctx.fillStyle = 'green';
            ctx.ellipse(leafX, leafY, leafLength, leafWidth, perpendicularAngle, 0, Math.PI * 2);
            ctx.fill();
        }
        return;
    }

    // 設置筆劃寬度（根據深度）
    ctx.lineWidth = Math.max(0.5, trunkWidth * (depth / maxDepth));

    // 計算分支的終點位置
    const endX = x + length * Math.sin(angle);
    const endY = y - length * Math.cos(angle);

    // 計算顏色（根據深度）
    const hue = ((maxDepth - depth) / maxDepth) * (endHue - startHue) + startHue;
    ctx.strokeStyle = `hsl(${hue}, 100%, 50%)`;

    // 繪製分支
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // 畫下一個分支
    const nextLength = length * nextLengthRatio;
    const nextDepth = depth - 1;

    // 左分支
    drawTree(
        x + (endX - x) * leftRatio,
        y + (endY - y) * leftRatio,
        nextLength,
        angle - leftAngle * (Math.PI / 180),
        nextDepth,
        maxDepth
    );
    // 右分支
    drawTree(
        x + (endX - x) * rightRatio,
        y + (endY - y) * rightRatio,
        nextLength,
        angle + rightAngle * (Math.PI / 180),
        nextDepth,
        maxDepth
    );
    // 原分支
    drawTree(endX, endY, nextLength, angle, nextDepth, maxDepth);
}

// 初始化參數與畫布
updateVariables(false);
resizeCanvas();
