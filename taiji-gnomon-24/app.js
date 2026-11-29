(() => {
  'use strict';

  const taijiCanvas = document.getElementById('taijiCanvas');
  const tCtx = taijiCanvas.getContext('2d');
  const gnomonCanvas = document.getElementById('gnomonCanvas');
  const gCtx = gnomonCanvas.getContext('2d');

  const termTitle = document.getElementById('termTitle');
  const termDateTag = document.getElementById('termDateTag');
  const btnViewMode = document.getElementById('btnViewMode');
  const mainPanelLabel = document.getElementById('mainPanelLabel');
  const btnPlay = document.getElementById('btnPlay');
  const btnTrace = document.getElementById('btnTrace');
  const btnGrid = document.getElementById('btnGrid');
  const termSlider = document.getElementById('termSlider');
  const latSlider = document.getElementById('latSlider');
  const valTerm = document.getElementById('valTerm');
  const valLat = document.getElementById('valLat');
  const valShadow = document.getElementById('valShadow');
  const valDecl = document.getElementById('valDecl');

  const SOLAR_TERMS = [
    { name: '冬至', note: '日影最長・一陽初生' },
    { name: '小寒', note: '陽氣漸升・日影微縮' },
    { name: '大寒', note: '歲末嚴寒・影漸短' },
    { name: '立春', note: '春季伊始・晝夜漸均' },
    { name: '雨水', note: '降雨漸增・陽氣上達' },
    { name: '驚蟄', note: '春雷始鳴・萬物復甦' },
    { name: '春分', note: '晝夜平分・影長適中' },
    { name: '清明', note: '氣清景明・陽盛於陰' },
    { name: '穀雨', note: '雨生百穀・日影轉短' },
    { name: '立夏', note: '夏季伊始・日照漸強' },
    { name: '小滿', note: '麥類飽滿・影近圓心' },
    { name: '芒種', note: '有芒麥熟・陽氣極盛' },
    { name: '夏至', note: '日影最短・一陰初生' },
    { name: '小暑', note: '暑氣漸增・日影微長' },
    { name: '大暑', note: '一年最熱・陰氣漸生' },
    { name: '立秋', note: '秋季伊始・日影漸伸' },
    { name: '處暑', note: '暑氣止息・晝漸短' },
    { name: '白露', note: '露凝而白・秋意漸濃' },
    { name: '秋分', note: '晝夜平分・陰陽相半' },
    { name: '寒露', note: '露寒將凝・影長過半' },
    { name: '霜降', note: '始見白霜・陰盛於陽' },
    { name: '立冬', note: '冬季伊始・日影更長' },
    { name: '小雪', note: '始降微雪・陽氣潛藏' },
    { name: '大雪', note: '積雪漸厚・影近極限' },
  ];

  let taijiSize = 480;
  let gnomonW = 480;
  let gnomonH = 270;

  let currentIdx = 0; // 0..23
  let latitude = 23.5;
  let showGrid = true;
  let is3D = true;
  let yaw3D = 0.55;
  let pitch3D = 0.52;
  const pointers3D = new Map();
  let dragMoved3D = false;
  let playing = false;
  let playTimer = null;

  // Trace animation state:
  // traceCount: 0..24 (number of solar term shadow dots plotted)
  // fillAlpha: 0..1 (smoothly fills in the Yin-Yang regions once 24 points are connected)
  let tracing = false;
  let traceCount = 24;
  let fillAlpha = 1.0;
  let traceRaf = null;
  let traceStart = 0;

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const tRect = taijiCanvas.parentElement.getBoundingClientRect();
    if (tRect.width) {
      taijiSize = Math.max(260, Math.floor(tRect.width));
      taijiCanvas.width = Math.floor(taijiSize * dpr);
      taijiCanvas.height = Math.floor(taijiSize * dpr);
      tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const gRect = gnomonCanvas.parentElement.getBoundingClientRect();
    if (gRect.width) {
      gnomonW = Math.max(260, Math.floor(gRect.width));
      gnomonH = Math.max(150, Math.floor(gRect.height));
      gnomonCanvas.width = Math.floor(gnomonW * dpr);
      gnomonCanvas.height = Math.floor(gnomonH * dpr);
      gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function getDeclination(idx) {
    return -23.44 * Math.cos((idx / 24) * Math.PI * 2);
  }

  function getSolarElevation(idx, lat) {
    const decl = getDeclination(idx);
    const zenDist = Math.abs(lat - decl);
    return Math.max(5, 90 - zenDist);
  }

  function getShadowFraction(idx, lat) {
    const elevMin = getSolarElevation(0, lat);
    const elevMax = getSolarElevation(12, lat);
    const sMin = 1 / Math.tan((elevMax * Math.PI) / 180);
    const sMax = 1 / Math.tan((elevMin * Math.PI) / 180);
    const curElev = getSolarElevation(idx, lat);
    const sCur = 1 / Math.tan((curElev * Math.PI) / 180);
    return sMax > 0 ? Math.min(1, Math.max(0, (sCur - sMin) / Math.max(0.01, sMax - sMin))) : 0;
  }

  function getAngleForIndex(idx) {
    // Keep Sun azimuth fixed (+X) and rotate the dial/paper across seasons:
    // Half 1 (0..11): pole at center, shadow casts along PI (-X), Sun at 0 (+X)
    // Half 2 (12..23): pole at rim (0, +X), shadow casts inward toward -X, Sun at 0 (+X)
    const targetAng = currentIdx < 12 ? Math.PI : 0;
    return targetAng + ((idx - currentIdx) / 24) * Math.PI * 2;
  }

  // Exact polar radius on the Taiji S-curve for solar term i:
  // Left half (0..11, 冬至->芒種): dark Yin shrinks from maxR -> 0 as shadow shrinks
  // Right half (12..23, 夏至->大雪): light Yang shrinks from maxR -> 0 as shadow grows
  function getTaijiCurvePoint(idx, maxR, cx, cy) {
    const ang = getAngleForIndex(idx % 24);
    const s = getShadowFraction(idx % 24, latitude);
    const r = idx < 12 ? s * maxR : (1 - s) * maxR;
    return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, r, ang };
  }

  function updateInfo() {
    const term = SOLAR_TERMS[currentIdx];
    const decl = getDeclination(currentIdx);
    const elev = getSolarElevation(currentIdx, latitude);
    const frac = getShadowFraction(currentIdx, latitude);
    const rings = (frac * 6).toFixed(1);
    const units = (frac * 24).toFixed(1);

    termTitle.textContent = `${term.name}（${term.note}）`;
    termDateTag.textContent = `第 ${currentIdx + 1} / 24 節氣 ・ 太陽仰角 ${elev.toFixed(1)}°`;
    valTerm.textContent = term.name;
    valLat.textContent = `${latitude.toFixed(1)}°N${latitude === 23.5 ? ' (北回歸線)' : ''}`;
    valShadow.textContent = `${rings} / 6 圈 (${units} 單位)`;
    valDecl.textContent = `${decl >= 0 ? '+' : ''}${decl.toFixed(1)}°`;
    termSlider.value = String(currentIdx);
  }

  function drawTaijiChart() {
    const S = taijiSize;
    const cx = S * 0.5;
    const cy = S * 0.5;
    const maxR = S * 0.36;
    const labelR = S * 0.44;

    tCtx.clearRect(0, 0, S, S);

    // Base disk
    tCtx.fillStyle = fillAlpha > 0.01 ? '#0f172a' : '#090e1a';
    tCtx.beginPath();
    tCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
    tCtx.fill();

    // Build the 24 astronomical shadow boundary points
    const leftPts = []; // indices 0..12 (冬至 -> 夏至): shadow shrinks maxR -> 0
    for (let i = 0; i <= 12; i++) {
      const ang = getAngleForIndex(i);
      const r = getShadowFraction(i % 24, latitude) * maxR;
      leftPts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
    }
    const rightPts = []; // indices 12..24 (夏至 -> 冬至): sunlit shrinks maxR -> 0
    for (let i = 12; i <= 24; i++) {
      const ang = getAngleForIndex(i % 24);
      const r = (1 - getShadowFraction(i % 24, latitude)) * maxR;
      rightPts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
    }

    // Fill Yin (dark) and Yang (ivory) bounded directly by the 24 Gnomon shadow curves!
    if (fillAlpha > 0.01) {
      tCtx.save();
      tCtx.globalAlpha = fillAlpha;
      tCtx.beginPath();
      tCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
      tCtx.clip();

      // Yang (bright ivory) base
      tCtx.fillStyle = '#f1ece1';
      tCtx.fillRect(cx - maxR, cy - maxR, maxR * 2, maxR * 2);

      // Yin (deep slate) = Left inner shadow lobe (0..12) + Right outer shadow crescent (12..24)
      tCtx.fillStyle = '#1e293b';

      // 1) Left inner shadow lobe: center -> leftPts[0..12] -> center
      tCtx.beginPath();
      tCtx.moveTo(cx, cy);
      leftPts.forEach((p) => tCtx.lineTo(p.x, p.y));
      tCtx.closePath();
      tCtx.fill();

      // 2) Right outer shadow crescent: outer arc (夏至 -> 冬至) then back along rightPts[12..0]
      tCtx.beginPath();
      const sol12Ang = getAngleForIndex(12);
      tCtx.arc(cx, cy, maxR, sol12Ang, sol12Ang + Math.PI, false);
      for (let i = rightPts.length - 1; i >= 0; i--) {
        tCtx.lineTo(rightPts[i].x, rightPts[i].y);
      }
      tCtx.closePath();
      tCtx.fill();

      tCtx.restore();
    }

    // 6 concentric circles + 24 radial lines
    if (showGrid) {
      tCtx.strokeStyle = fillAlpha > 0.5 ? 'rgba(100, 116, 139, 0.42)' : 'rgba(148, 163, 184, 0.35)';
      tCtx.lineWidth = 1;
      for (let ring = 1; ring <= 6; ring++) {
        tCtx.beginPath();
        tCtx.arc(cx, cy, (ring / 6) * maxR, 0, Math.PI * 2);
        tCtx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const ang = getAngleForIndex(i);
        tCtx.beginPath();
        tCtx.moveTo(cx, cy);
        tCtx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        tCtx.stroke();
      }
    }

    // Outer circle border
    tCtx.strokeStyle = '#94a3b8';
    tCtx.lineWidth = 2;
    tCtx.beginPath();
    tCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
    tCtx.stroke();

    // Draw the progressive 24-point shadow curve during/after trace!
    const limit = Math.min(24, traceCount);
    if (limit >= 1) {
      // Left curve (0..min(12, limit))
      const leftLim = Math.min(13, limit);
      if (leftLim >= 2) {
        tCtx.strokeStyle = '#fbbf24';
        tCtx.lineWidth = 2.6;
        tCtx.beginPath();
        for (let i = 0; i < leftLim; i++) {
          if (i === 0) tCtx.moveTo(leftPts[i].x, leftPts[i].y);
          else tCtx.lineTo(leftPts[i].x, leftPts[i].y);
        }
        tCtx.stroke();
      }

      // Right curve (12..limit)
      if (limit > 12) {
        const rightCount = Math.min(13, limit - 11);
        tCtx.strokeStyle = '#38bdf8';
        tCtx.lineWidth = 2.6;
        tCtx.beginPath();
        for (let i = 0; i < rightCount; i++) {
          if (i === 0) tCtx.moveTo(rightPts[i].x, rightPts[i].y);
          else tCtx.lineTo(rightPts[i].x, rightPts[i].y);
        }
        tCtx.stroke();
      }

      // Plotted dots
      for (let i = 0; i < limit; i++) {
        const p = getTaijiCurvePoint(i, maxR, cx, cy);
        const isCur = i === currentIdx;
        tCtx.fillStyle = isCur ? '#ef4444' : i < 12 ? '#fbbf24' : '#38bdf8';
        tCtx.beginPath();
        tCtx.arc(p.x, p.y, isCur ? 6 : 3.2, 0, Math.PI * 2);
        tCtx.fill();
        if (isCur) {
          tCtx.strokeStyle = '#ffffff';
          tCtx.lineWidth = 2;
          tCtx.stroke();
        }
      }
    }

    // Highlight current solar term ray (faint guide) + exact RED shadow length bar matching Gnomon!
    const curAng = getAngleForIndex(currentIdx);
    const curCos = Math.cos(curAng);
    const curSin = Math.sin(curAng);
    const curShadowFrac = getShadowFraction(currentIdx, latitude);
    const curCurvePt = getTaijiCurvePoint(currentIdx, maxR, cx, cy);

    // Faint full radial guide
    tCtx.save();
    tCtx.strokeStyle = 'rgba(239, 68, 68, 0.32)';
    tCtx.setLineDash([4, 4]);
    tCtx.lineWidth = 1.5;
    tCtx.beginPath();
    tCtx.moveTo(cx, cy);
    tCtx.lineTo(cx + curCos * maxR, cy + curSin * maxR);
    tCtx.stroke();
    tCtx.restore();

    // Thick glowing RED bar representing exact shadow length (= curShadowFrac * maxR):
    // Left half (0..11): from center outward to curve point
    // Right half (12..23): from outer rim inward to curve point
    tCtx.save();
    tCtx.strokeStyle = '#ef4444';
    tCtx.lineWidth = 5.5;
    tCtx.lineCap = 'round';
    tCtx.beginPath();
    if (currentIdx < 12) {
      tCtx.moveTo(cx, cy);
      tCtx.lineTo(curCurvePt.x, curCurvePt.y);
    } else {
      tCtx.moveTo(cx + curCos * maxR, cy + curSin * maxR);
      tCtx.lineTo(curCurvePt.x, curCurvePt.y);
    }
    tCtx.stroke();

    // Crisp dot at the shadow endpoint
    tCtx.fillStyle = '#ffffff';
    tCtx.beginPath();
    tCtx.arc(curCurvePt.x, curCurvePt.y, 4.5, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();

    // 24 Solar Term Labels
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const ang = getAngleForIndex(i);
      const lx = cx + Math.cos(ang) * labelR;
      const ly = cy + Math.sin(ang) * labelR;
      const isCur = i === currentIdx;
      tCtx.fillStyle = isCur ? '#fde047' : (i % 6 === 0 ? '#7dd3fc' : '#cbd5e1');
      tCtx.font = `${isCur || i % 6 === 0 ? '800' : '600'} ${Math.round(S * (isCur ? 0.032 : 0.025))}px sans-serif`;
      tCtx.fillText(SOLAR_TERMS[i].name, lx, ly);
    }
  }

  function drawGnomonDiagram() {
    const W = gnomonW;
    const H = gnomonH;
    gCtx.clearRect(0, 0, W, H);

    const sky = gCtx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#1e293b');
    gCtx.fillStyle = sky;
    gCtx.fillRect(0, 0, W, H);

    const groundY = H * 0.78;
    const poleX = W * 0.80;
    const poleH = H * 0.42;
    const poleTopY = groundY - poleH;

    gCtx.strokeStyle = '#94a3b8';
    gCtx.lineWidth = 2;
    gCtx.beginPath();
    gCtx.moveTo(W * 0.08, groundY);
    gCtx.lineTo(W * 0.92, groundY);
    gCtx.stroke();

    const maxShadowPx = W * 0.62;
    for (let d = 0; d <= 6; d++) {
      const tx = poleX - (d / 6) * maxShadowPx;
      gCtx.strokeStyle = 'rgba(148,163,184,0.5)';
      gCtx.lineWidth = 1;
      gCtx.beginPath();
      gCtx.moveTo(tx, groundY - 5);
      gCtx.lineTo(tx, groundY + 5);
      gCtx.stroke();
    }

    gCtx.strokeStyle = '#f8fafc';
    gCtx.lineWidth = 5;
    gCtx.lineCap = 'round';
    gCtx.beginPath();
    gCtx.moveTo(poleX, groundY);
    gCtx.lineTo(poleX, poleTopY);
    gCtx.stroke();

    const frac = getShadowFraction(currentIdx, latitude);
    const shadowPx = frac * maxShadowPx;
    const shadowTipX = poleX - shadowPx;

    // Place Sun collinearly along the ray from shadowTip -> poleTop -> sky!
    const dx = poleX - shadowTipX;
    const dy = poleTopY - groundY; // negative
    const rayLen = Math.hypot(dx, dy) || 1;
    const ux = dx / rayLen;
    const uy = dy / rayLen;
    const maxUpDist = Math.max(20, (poleTopY - 22) / Math.max(0.2, -uy));
    const extDist = Math.min(H * 0.34, maxUpDist);
    const sunX = poleX + ux * extDist;
    const sunY = poleTopY + uy * extDist;

    gCtx.save();
    gCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    gCtx.setLineDash([5, 5]);
    gCtx.lineWidth = 1.8;
    gCtx.beginPath();
    gCtx.moveTo(sunX, sunY);
    gCtx.lineTo(poleX, poleTopY);
    gCtx.lineTo(shadowTipX, groundY);
    gCtx.stroke();
    gCtx.restore();

    const sunGrad = gCtx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 20);
    sunGrad.addColorStop(0, '#fef08a');
    sunGrad.addColorStop(0.5, '#f59e0b');
    sunGrad.addColorStop(1, 'rgba(245,158,11,0)');
    gCtx.fillStyle = sunGrad;
    gCtx.beginPath();
    gCtx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    gCtx.fill();

    gCtx.strokeStyle = '#ef4444';
    gCtx.lineWidth = 6;
    gCtx.beginPath();
    gCtx.moveTo(poleX, groundY);
    gCtx.lineTo(shadowTipX, groundY);
    gCtx.stroke();

    gCtx.fillStyle = '#cbd5e1';
    gCtx.font = '600 12px sans-serif';
    gCtx.textAlign = 'center';
    gCtx.fillText('北 (子)', W * 0.12, groundY + 20);
    gCtx.fillText('南 (午)', poleX + 24, groundY + 20);
    gCtx.fillText('表', poleX + 16, poleTopY + poleH * 0.5);
    gCtx.fillStyle = '#fca5a5';
    gCtx.fillText(`日影 ${(frac * 24).toFixed(1)} 單位`, (poleX + shadowTipX) * 0.5, groundY + 20);
  }

  function project3D(x, y, z, cx, cy, scale) {
    const cosY = Math.cos(yaw3D), sinY = Math.sin(yaw3D);
    const cosP = Math.cos(pitch3D), sinP = Math.sin(pitch3D);
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;
    const z1 = z;
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;
    const persp = 4.0 / Math.max(1.2, 4.0 - y2 * 0.6);
    return {
      sx: cx + x1 * scale * persp,
      sy: cy - z2 * scale * persp,
      depth: y2,
    };
  }

  function drawTaiji3D() {
    const S = taijiSize;
    const cx = S * 0.5;
    const cy = S * 0.56;
    const scale = S * 0.34;

    const bg = tCtx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#091122');
    bg.addColorStop(1, '#04070e');
    tCtx.fillStyle = bg;
    tCtx.fillRect(0, 0, S, S);

    const p3 = (x, y, z) => project3D(x, y, z, cx, cy, scale);

    // 1. Ground circular dial (Yang base)
    tCtx.fillStyle = fillAlpha > 0.01 ? '#e2ddd0' : '#0f172a';
    tCtx.strokeStyle = '#64748b';
    tCtx.lineWidth = 2;
    tCtx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const pt = p3(Math.cos(a), Math.sin(a), 0);
      if (i === 0) tCtx.moveTo(pt.sx, pt.sy);
      else tCtx.lineTo(pt.sx, pt.sy);
    }
    tCtx.closePath();
    tCtx.fill();
    tCtx.stroke();

    // 2. Build 3D Taiji curve points on z = 0 ground plane
    const leftPts = [];
    for (let i = 0; i <= 12; i++) {
      const a = getAngleForIndex(i);
      const r = getShadowFraction(i % 24, latitude);
      leftPts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    const rightPts = [];
    for (let i = 12; i <= 24; i++) {
      const a = getAngleForIndex(i % 24);
      const r = 1 - getShadowFraction(i % 24, latitude);
      rightPts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    if (fillAlpha > 0.01) {
      tCtx.save();
      tCtx.globalAlpha = fillAlpha;
      tCtx.fillStyle = '#1e293b';

      // Left Yin lobe
      tCtx.beginPath();
      const o = p3(0, 0, 0);
      tCtx.moveTo(o.sx, o.sy);
      leftPts.forEach((pt) => {
        const sp = p3(pt.x, pt.y, 0);
        tCtx.lineTo(sp.sx, sp.sy);
      });
      tCtx.closePath();
      tCtx.fill();

      // Right Yin crescent
      tCtx.beginPath();
      for (let i = 12; i <= 24; i++) {
        const a = getAngleForIndex(i % 24);
        const sp = p3(Math.cos(a), Math.sin(a), 0);
        if (i === 12) tCtx.moveTo(sp.sx, sp.sy);
        else tCtx.lineTo(sp.sx, sp.sy);
      }
      for (let i = rightPts.length - 1; i >= 0; i--) {
        const sp = p3(rightPts[i].x, rightPts[i].y, 0);
        tCtx.lineTo(sp.sx, sp.sy);
      }
      tCtx.closePath();
      tCtx.fill();
      tCtx.restore();
    }

    // 3. 6 concentric rings + 24 radial lines on ground
    if (showGrid) {
      tCtx.strokeStyle = fillAlpha > 0.5 ? 'rgba(100,116,139,0.4)' : 'rgba(148,163,184,0.3)';
      tCtx.lineWidth = 1;
      for (let ring = 1; ring <= 6; ring++) {
        const rr = ring / 6;
        tCtx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const sp = p3(Math.cos(a) * rr, Math.sin(a) * rr, 0);
          if (i === 0) tCtx.moveTo(sp.sx, sp.sy);
          else tCtx.lineTo(sp.sx, sp.sy);
        }
        tCtx.stroke();
      }
      const o = p3(0, 0, 0);
      for (let i = 0; i < 24; i++) {
        const a = getAngleForIndex(i);
        const sp = p3(Math.cos(a), Math.sin(a), 0);
        tCtx.beginPath();
        tCtx.moveTo(o.sx, o.sy);
        tCtx.lineTo(sp.sx, sp.sy);
        tCtx.stroke();
      }
    }

    // 4. Progressive shadow curve on ground
    const limit = Math.min(24, traceCount);
    if (limit >= 2) {
      tCtx.strokeStyle = '#fbbf24';
      tCtx.lineWidth = 2.4;
      tCtx.beginPath();
      const lLim = Math.min(13, limit);
      for (let i = 0; i < lLim; i++) {
        const sp = p3(leftPts[i].x, leftPts[i].y, 0);
        if (i === 0) tCtx.moveTo(sp.sx, sp.sy);
        else tCtx.lineTo(sp.sx, sp.sy);
      }
      tCtx.stroke();

      if (limit > 12) {
        const rLim = Math.min(13, limit - 11);
        tCtx.strokeStyle = '#38bdf8';
        tCtx.lineWidth = 2.4;
        tCtx.beginPath();
        for (let i = 0; i < rLim; i++) {
          const sp = p3(rightPts[i].x, rightPts[i].y, 0);
          if (i === 0) tCtx.moveTo(sp.sx, sp.sy);
          else tCtx.lineTo(sp.sx, sp.sy);
        }
        tCtx.stroke();
      }
    }

    // 5. Current Solar Term:
    // Half 1 (0..11, 冬至→芒種): Pole at CENTER, shadow casts OUTWARD (0 -> sFrac)
    // Half 2 (12..23, 夏至→大雪): Pole at OUTER RIM, shadow casts INWARD (1 -> 1 - sFrac)
    const curAng = getAngleForIndex(currentIdx);
    const cosA = Math.cos(curAng);
    const sinA = Math.sin(curAng);
    const sFrac = getShadowFraction(currentIdx, latitude);
    const elevRad = (getSolarElevation(currentIdx, latitude) * Math.PI) / 180;
    const poleH = Math.max(0.26, Math.min(0.85, sFrac * Math.tan(elevRad)));

    const isCenterPole = currentIdx < 12;
    const poleBaseX = isCenterPole ? 0 : cosA;
    const poleBaseY = isCenterPole ? 0 : sinA;
    const tipR = isCenterPole ? sFrac : 1 - sFrac;

    const basePt = p3(poleBaseX, poleBaseY, 0);
    const poleTopPt = p3(poleBaseX, poleBaseY, poleH);
    const shadowTipX = cosA * tipR;
    const shadowTipY = sinA * tipR;
    const shadowTipPt = p3(shadowTipX, shadowTipY, 0);

    // Physical red shadow bar directly forming the Taiji S-curve!
    tCtx.strokeStyle = '#ef4444';
    tCtx.lineWidth = 5.5;
    tCtx.lineCap = 'round';
    tCtx.beginPath();
    tCtx.moveTo(basePt.sx, basePt.sy);
    tCtx.lineTo(shadowTipPt.sx, shadowTipPt.sy);
    tCtx.stroke();

    // Vertical 3D Gnomon pole
    tCtx.strokeStyle = '#f8fafc';
    tCtx.lineWidth = 4.5;
    tCtx.beginPath();
    tCtx.moveTo(basePt.sx, basePt.sy);
    tCtx.lineTo(poleTopPt.sx, poleTopPt.sy);
    tCtx.stroke();

    // Exact 3D collinear Sun position along shadowTip -> poleTop -> sky!
    const vx = poleBaseX - shadowTipX;
    const vy = poleBaseY - shadowTipY;
    const vz = poleH;
    const vLen = Math.hypot(vx, vy, vz) || 1;
    const ext = 0.85;
    const sunX = poleBaseX + (vx / vLen) * ext;
    const sunY = poleBaseY + (vy / vLen) * ext;
    const sunZ = poleH + (vz / vLen) * ext;
    const sunPt = p3(sunX, sunY, sunZ);

    // Single straight 3D Sun ray from Sun -> Pole Top -> Shadow Tip
    tCtx.save();
    tCtx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    tCtx.setLineDash([5, 4]);
    tCtx.lineWidth = 1.8;
    tCtx.beginPath();
    tCtx.moveTo(sunPt.sx, sunPt.sy);
    tCtx.lineTo(shadowTipPt.sx, shadowTipPt.sy);
    tCtx.stroke();
    tCtx.restore();

    // Glowing Sun sphere
    const sunGrad = tCtx.createRadialGradient(sunPt.sx, sunPt.sy, 2, sunPt.sx, sunPt.sy, 18);
    sunGrad.addColorStop(0, '#fef08a');
    sunGrad.addColorStop(0.5, '#f59e0b');
    sunGrad.addColorStop(1, 'rgba(245,158,11,0)');
    tCtx.fillStyle = sunGrad;
    tCtx.beginPath();
    tCtx.arc(sunPt.sx, sunPt.sy, 18, 0, Math.PI * 2);
    tCtx.fill();

    // 24 Solar term rim labels (major 4 + current)
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      if (i % 3 !== 0 && i !== currentIdx) continue;
      const a = getAngleForIndex(i);
      const lp = p3(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      const isCur = i === currentIdx;
      tCtx.fillStyle = isCur ? '#fde047' : '#94a3b8';
      tCtx.font = `${isCur ? '800 13px' : '600 11px'} sans-serif`;
      tCtx.fillText(SOLAR_TERMS[i].name, lp.sx, lp.sy);
    }
  }

  function renderAll() {
    updateInfo();
    if (is3D) drawTaiji3D();
    else drawTaijiChart();
    drawGnomonDiagram();
  }

  function stopTrace() {
    if (traceRaf) {
      cancelAnimationFrame(traceRaf);
      traceRaf = null;
    }
    tracing = false;
    traceCount = 24;
    fillAlpha = 1.0;
    btnTrace.textContent = '✏️ 逐點繪製太極';
  }

  function runTraceAnimation(now) {
    if (!tracing) return;
    const elapsed = (now - traceStart) / 1000;
    const plotDur = 4.8; // 4.8s to plot all 24 solar term shadow lengths
    const fillDur = 1.4; // 1.4s to fade in the Yin-Yang shading!

    if (elapsed < plotDur) {
      const progress = elapsed / plotDur;
      traceCount = Math.max(1, Math.min(24, Math.floor(progress * 24) + 1));
      currentIdx = Math.min(23, traceCount - 1);
      fillAlpha = 0.0;
      renderAll();
      traceRaf = requestAnimationFrame(runTraceAnimation);
    } else if (elapsed < plotDur + fillDur) {
      traceCount = 24;
      fillAlpha = Math.min(1, (elapsed - plotDur) / fillDur);
      renderAll();
      traceRaf = requestAnimationFrame(runTraceAnimation);
    } else {
      stopTrace();
      renderAll();
    }
  }

  // Events
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('resize', () => { resizeCanvases(); renderAll(); });

  termSlider.addEventListener('input', () => {
    if (tracing) stopTrace();
    currentIdx = Number(termSlider.value);
    renderAll();
  });

  latSlider.addEventListener('input', () => {
    latitude = Number(latSlider.value);
    renderAll();
  });

  btnViewMode.addEventListener('click', () => {
    is3D = !is3D;
    btnViewMode.classList.toggle('active', is3D);
    btnViewMode.textContent = is3D ? '🧊 3D 立體實景' : '📐 2D 平面圖';
    mainPanelLabel.textContent = is3D
      ? '3D 圭表日影 × 地面太極盤（拖曳旋轉視角・點擊節氣）'
      : '極座標太極日影圖（點擊任一節氣）';
    renderAll();
  });

  btnGrid.addEventListener('click', () => {
    showGrid = !showGrid;
    btnGrid.classList.toggle('active', showGrid);
    renderAll();
  });

  btnPlay.addEventListener('click', () => {
    if (playing) {
      clearInterval(playTimer);
      playTimer = null;
      playing = false;
      btnPlay.textContent = '▶️ 播放節氣循環';
      return;
    }
    if (tracing) stopTrace();
    playing = true;
    btnPlay.textContent = '⏸️ 暫停循環';
    playTimer = setInterval(() => {
      currentIdx = (currentIdx + 1) % 24;
      renderAll();
    }, 300);
  });

  btnTrace.addEventListener('click', () => {
    if (tracing) {
      stopTrace();
      renderAll();
      return;
    }
    if (playing) {
      clearInterval(playTimer);
      playTimer = null;
      playing = false;
      btnPlay.textContent = '▶️ 播放節氣循環';
    }
    tracing = true;
    traceCount = 1;
    fillAlpha = 0.0;
    currentIdx = 0;
    btnTrace.textContent = '⏹️ 停止繪製';
    traceStart = performance.now();
    traceRaf = requestAnimationFrame(runTraceAnimation);
  });

  taijiCanvas.addEventListener('pointerdown', (e) => {
    if (is3D) {
      pointers3D.set(e.pointerId, { x: e.clientX, y: e.clientY });
      taijiCanvas.setPointerCapture(e.pointerId);
      dragMoved3D = false;
      return;
    }
    if (tracing) stopTrace();
    const rect = taijiCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * taijiSize - taijiSize * 0.5;
    const y = ((e.clientY - rect.top) / rect.height) * taijiSize - taijiSize * 0.5;
    let ang = Math.atan2(y, x) - Math.PI / 2;
    if (ang < 0) ang += Math.PI * 2;
    currentIdx = Math.round((ang / (Math.PI * 2)) * 24) % 24;
    renderAll();
  });

  taijiCanvas.addEventListener('pointermove', (e) => {
    if (!is3D || !pointers3D.has(e.pointerId)) return;
    const prev = pointers3D.get(e.pointerId);
    const cur = { x: e.clientX, y: e.clientY };
    pointers3D.set(e.pointerId, cur);
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    if (Math.hypot(dx, dy) > 2) dragMoved3D = true;
    yaw3D += dx * 0.01;
    pitch3D = Math.max(0.15, Math.min(1.45, pitch3D + dy * 0.01));
    renderAll();
  });

  function release3D(e) {
    if (is3D && pointers3D.has(e.pointerId) && !dragMoved3D) {
      // Allow clicking on 3D dial to step to next solar term if desired
    }
    pointers3D.delete(e.pointerId);
  }
  taijiCanvas.addEventListener('pointerup', release3D);
  taijiCanvas.addEventListener('pointercancel', release3D);

  window.addEventListener('beforeunload', () => {
    if (playTimer) clearInterval(playTimer);
    if (traceRaf) cancelAnimationFrame(traceRaf);
  });

  // Init
  resizeCanvases();
  renderAll();
})();
