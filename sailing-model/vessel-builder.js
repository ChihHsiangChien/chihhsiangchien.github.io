import * as THREE from 'three';
import {
  DEG2RAD,
  clamp,
  SPIN_HATCH,
  SPIN_TACK,
  SPIN_HEAD,
  computeClewJibePath,
  sampleSpinnakerSurface,
  computeHoistPose,
} from './sailing-physics.js';

function createTeakTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9d7448';
  ctx.fillRect(0, 0, 256, 512);
  const planks = 12;
  const w = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (i % 3) * 6 - 6;
    ctx.fillStyle = `rgb(${157 + shade}, ${116 + shade}, ${72 + shade})`;
    ctx.fillRect(i * w + 1.5, 0, w - 3, 512);
    ctx.fillStyle = '#251a11';
    ctx.fillRect(i * w, 0, 1.5, 512);
    ctx.strokeStyle = 'rgba(45,28,12,0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      const gx = i * w + 3 + g * 4;
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + ((i % 2) * 2 - 1), 512);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSailTexture(isSpinnaker = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (isSpinnaker) {
    // High-contrast regatta livery: cream, coral-orange, deep ocean navy
    ctx.fillStyle = '#f6f2e8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e6633d';
    ctx.fillRect(0, 68, 256, 78);
    ctx.fillStyle = '#132d46';
    ctx.fillRect(0, 146, 256, 24);
    ctx.fillStyle = '#38d6f5';
    ctx.fillRect(0, 170, 256, 7);
    ctx.strokeStyle = 'rgba(20,30,40,0.16)';
    ctx.lineWidth = 1.4;
    for (let y = 24; y < 256; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  } else {
    // Crisp racing-white membrane sailcloth with slate panel seams
    ctx.fillStyle = '#fafcff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(95, 118, 138, 0.24)';
    ctx.lineWidth = 1.2;
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameplateTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Warm gold trim line between boat name and school name
  ctx.strokeStyle = 'rgba(255, 225, 132, 0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(96, 152);
  ctx.lineTo(928, 152);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 98px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText('光華號', 512, 88);

  ctx.fillStyle = '#ffe184';
  ctx.font = '600 44px "Space Grotesk", "Noto Sans TC", sans-serif';
  ctx.fillText('GHJHS · Hsinchu', 512, 198);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildHullNameplates() {
  const group = new THREE.Group();
  const tex = createNameplateTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });

  // Stern transom nameplate (facing +Z)
  const transomPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.52), mat);
  transomPlate.position.set(0, 1.06, 6.19);
  group.add(transomPlate);

  // Sample hull surface along mid-aft topside (z from -0.4 to 3.35) so lettering hugs the curve
  const hullSpan = [
    [-0.4, 1.97, -0.44, 1.72, 0.77],
    [0.5, 2.04, -0.45, 1.71, 0.75],
    [1.55, 2.01, -0.42, 1.70, 0.76],
    [2.6, 1.97, -0.38, 1.70, 0.78],
    [3.35, 1.90, -0.32, 1.70, 0.80],
  ];
  const sLow = 0.65;
  const sHigh = 0.92;

  const makeSideStrip = (sideSign) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const n = hullSpan.length;
    for (let i = 0; i < n; i++) {
      const [z, halfB, yKeel, ySheer, p] = hullSpan[i];
      // Starboard (+X): +Z is left, -Z is right; Port (-X): -Z is left, +Z is right
      const u = sideSign > 0 ? 1 - i / (n - 1) : i / (n - 1);
      [sLow, sHigh].forEach((s, rowIdx) => {
        const x = sideSign * (halfB * Math.pow(s, 0.62) + 0.045);
        const y = yKeel + (ySheer - yKeel) * Math.pow(s, p * 1.45);
        positions.push(x, y, z);
        uvs.push(u, rowIdx === 0 ? 0 : 1);
      });
    }
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (sideSign > 0) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return new THREE.Mesh(geo, mat);
  };

  group.add(makeSideStrip(1), makeSideStrip(-1));
  return group;
}

function buildHullGeometry() {
  const stations = [
    [-6.65, 0.02, 0.72, 2.04, 1.3],
    [-6.20, 0.34, 0.05, 1.98, 1.15],
    [-5.10, 0.92, -0.24, 1.88, 1.05],
    [-3.50, 1.48, -0.36, 1.79, 0.92],
    [-1.60, 1.88, -0.44, 1.74, 0.80],
    [0.50, 2.04, -0.45, 1.71, 0.75],
    [2.60, 1.97, -0.38, 1.70, 0.78],
    [4.50, 1.78, -0.22, 1.71, 0.85],
    [6.15, 1.50, 0.06, 1.74, 0.92],
  ];

  const vSteps = 14;
  const cols = vSteps * 2 + 1;
  const positions = [];
  const colors = [];
  const indices = [];

  const colorTopside = new THREE.Color('#df5638');
  const colorBoot = new THREE.Color('#f2c14e');
  const colorBottom = new THREE.Color('#1e2d3b');

  for (let i = 0; i < stations.length; i++) {
    const [z, halfB, yKeel, ySheer, p] = stations[i];
    for (let j = 0; j < cols; j++) {
      const s = (j - vSteps) / vSteps;
      const absS = Math.abs(s);
      const x = Math.sign(s) * halfB * Math.pow(absS, 0.62);
      const y = yKeel + (ySheer - yKeel) * Math.pow(absS, p * 1.45);
      positions.push(x, y, z);

      let c = colorTopside;
      if (y < 0.03) c = colorBottom;
      else if (y < 0.14) c = colorBoot;
      colors.push(c.r, c.g, c.b);
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const lastRow = (stations.length - 1) * cols;
  const transomCenterIdx = positions.length / 3;
  positions.push(0, 1.15, 6.15);
  colors.push(colorTopside.r, colorTopside.g, colorTopside.b);
  for (let j = 0; j < cols - 1; j++) {
    indices.push(lastRow + j, lastRow + j + 1, transomCenterIdx);
  }
  // Close the top of the transom flush with the cambered aft deck edge
  const [, aftHalfB, , aftSheer] = stations[stations.length - 1];
  const aftDeckCamber = 0.06 * (aftHalfB / 2.04);
  const transomDeckCenterIdx = positions.length / 3;
  positions.push(0, aftSheer + aftDeckCamber, 6.15);
  colors.push(colorTopside.r, colorTopside.g, colorTopside.b);
  indices.push(lastRow + cols - 1, transomDeckCenterIdx, transomCenterIdx);
  indices.push(transomDeckCenterIdx, lastRow, transomCenterIdx);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDeckGeometry() {
  const stations = [
    [-6.60, 0.03, 2.04],
    [-6.20, 0.34, 1.98],
    [-5.10, 0.92, 1.88],
    [-3.50, 1.48, 1.79],
    [-1.60, 1.88, 1.74],
    [0.50, 2.04, 1.71],
    [2.60, 1.97, 1.70],
    [4.50, 1.78, 1.71],
    [6.15, 1.50, 1.74],
  ];
  const positions = [];
  const uvs = [];
  const indices = [];
  const cols = 3;

  for (let i = 0; i < stations.length; i++) {
    const [z, hb, ys] = stations[i];
    const camber = 0.06 * (hb / 2.04);
    positions.push(-hb, ys, z, 0, ys + camber, z, hb, ys, z);
    const v = (z + 6.6) / 12.75;
    uvs.push(0, v, 0.5, v, 1, v);
  }
  for (let i = 0; i < stations.length - 1; i++) {
    const r0 = i * cols;
    const r1 = (i + 1) * cols;
    indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
    indices.push(r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildKeelGroup() {
  const group = new THREE.Group();
  const keelMat = new THREE.MeshStandardMaterial({
    color: '#b63c2c',
    roughness: 0.42,
    metalness: 0.12,
  });

  const shape = new THREE.Shape();
  shape.moveTo(-1.0, -0.35);
  shape.lineTo(2.0, -0.35);
  shape.lineTo(1.5, -2.35);
  shape.lineTo(0.0, -2.35);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  extrude.translate(0, 0, -0.12);
  extrude.rotateY(-Math.PI / 2);
  group.add(new THREE.Mesh(extrude, keelMat));

  const bulbGeo = new THREE.CapsuleGeometry(0.24, 2.0, 8, 16);
  bulbGeo.rotateX(Math.PI / 2);
  const bulb = new THREE.Mesh(
    bulbGeo,
    new THREE.MeshStandardMaterial({ color: '#273138', roughness: 0.32, metalness: 0.45 })
  );
  bulb.position.set(0, -2.38, 0.72);
  group.add(bulb);

  return group;
}

function buildRudderGroup() {
  const rudderRig = new THREE.Group();
  rudderRig.position.set(0, -0.1, 5.45);

  const shape = new THREE.Shape();
  shape.moveTo(-0.35, 0.0);
  shape.lineTo(0.45, 0.0);
  shape.lineTo(0.28, -1.65);
  shape.lineTo(-0.22, -1.65);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.05);
  geo.rotateY(-Math.PI / 2);

  const blade = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color: '#c44332', roughness: 0.42, metalness: 0.12 })
  );
  rudderRig.add(blade);
  return rudderRig;
}

function createWireLine(points, color = '#9eb6c4') {
  const geo = new THREE.BufferGeometry().setFromPoints(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  return new THREE.Line(
    geo,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
}

function createDeformableGrid(uSegs, vSegs, material) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let j = 0; j < rows; j++) {
    const v = j / vSegs;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegs;
      const idx = j * cols + i;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }
  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = (j + 1) * cols + i;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return { mesh, geo, uSegs, vSegs, cols, rows };
}

function createTelltalePair(parent, colorWindward = '#ff5e6c', colorLeeward = '#2ee6a6') {
  const makeRibbon = (color) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
    parent.add(line);
    return line;
  };
  return {
    windward: makeRibbon(colorWindward),
    leeward: makeRibbon(colorLeeward),
  };
}

function createSpinnakerSystem(parent, spinMaterial) {
  const group = new THREE.Group();
  parent.add(group);

  const uSegs = 14;
  const vSegs = 16;
  const grid = createDeformableGrid(uSegs, vSegs, spinMaterial);
  group.add(grid.mesh);

  const makeRope = (color, opacity = 0.92) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity })
    );
    line.frustumCulled = false;
    group.add(line);
    return line;
  };

  const activeSheet = makeRope('#ffe39c');
  const lazySheet = makeRope('#9fc0d1', 0.55);
  const tackLine = makeRope('#a9c2cf', 0.82);
  const halyard = makeRope('#a9c2cf', 0.82);

  const pathGeo = new THREE.BufferGeometry();
  const pathPts = new Float32Array(41 * 3);
  pathGeo.setAttribute('position', new THREE.BufferAttribute(pathPts, 3));
  const pathLine = new THREE.Line(
    pathGeo,
    new THREE.LineBasicMaterial({ color: '#ffb443', transparent: true, opacity: 0.95 })
  );
  pathLine.frustumCulled = false;
  group.add(pathLine);

  const clewBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#ffb443' })
  );
  group.add(clewBead);

  const cornerColors = ['#ffb443', '#38d6f5', '#ff5e6c'];
  const cornerMarkers = cornerColors.map((col) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshBasicMaterial({ color: col })
    );
    group.add(m);
    return m;
  });

  let lastPathKey = '';

  function update({
    hoist,
    clew,
    side,
    fullness,
    time,
    route,
    progress,
    startSide,
    startClew,
    showPath,
    showCorners,
    pose,
    deform = true,
  }) {
    const visible = hoist > 0.005;
    grid.mesh.visible = visible;
    activeSheet.visible = visible;
    lazySheet.visible = visible;
    tackLine.visible = visible;
    halyard.visible = visible;

    const p = pose || computeHoistPose(hoist, side, clew);
    const pos = grid.geo.attributes.position;

    if (visible && deform) {
      let idx = 0;
      for (let j = 0; j < grid.rows; j++) {
        const v = j / vSegs;
        for (let i = 0; i < grid.cols; i++) {
          const u = i / uSegs;
          const [x, y, z] = sampleSpinnakerSurface(u, v, clew, side, fullness, hoist, time, p);
          pos.array[idx++] = x;
          pos.array[idx++] = y;
          pos.array[idx++] = z;
        }
      }
      pos.needsUpdate = true;
      grid.geo.computeVertexNormals();

      const setLine = (line, a, b) => {
        const arr = line.geometry.attributes.position.array;
        arr[0] = a[0]; arr[1] = a[1]; arr[2] = a[2];
        arr[3] = b[0]; arr[4] = b[1]; arr[5] = b[2];
        line.geometry.attributes.position.needsUpdate = true;
      };
      setLine(activeSheet, p.clew, [-side * 1.5, 1.9, 5.2]);
      setLine(lazySheet, p.clew, [side * 1.5, 1.9, 5.2]);
      setLine(tackLine, p.tack, SPIN_TACK);
      setLine(halyard, p.head, SPIN_HEAD);
    }

    pathLine.visible = showPath;
    clewBead.visible = showPath && (visible || progress > 0);
    if (showPath) {
      const pathKey = `${route}|${startSide}|${startClew[0].toFixed(2)},${startClew[2].toFixed(2)}`;
      if (pathKey !== lastPathKey) {
        lastPathKey = pathKey;
        const pArr = pathLine.geometry.attributes.position.array;
        for (let k = 0; k <= 40; k++) {
          const pt = computeClewJibePath(k / 40, route, startSide, startClew);
          pArr[k * 3] = pt[0];
          pArr[k * 3 + 1] = pt[1];
          pArr[k * 3 + 2] = pt[2];
        }
        pathLine.geometry.attributes.position.needsUpdate = true;
      }
      const beadPt = progress > 0
        ? computeClewJibePath(progress, route, startSide, startClew)
        : p.clew;
      clewBead.position.set(beadPt[0], beadPt[1], beadPt[2]);
    }

    const corners = [p.tack, p.head, p.clew];
    cornerMarkers.forEach((m, idx) => {
      m.visible = visible && showCorners;
      m.position.set(corners[idx][0], corners[idx][1], corners[idx][2]);
    });

    return corners;
  }

  return { group, update };
}

export function createVessel(heelGroup) {
  const root = new THREE.Group();
  heelGroup.add(root);

  const teakTex = createTeakTexture();
  const whiteSailTex = createSailTexture(false);
  const spinSailTex = createSailTexture(true);

  const hullMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.14,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: teakTex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: '#f4f8fc',
    roughness: 0.34,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#dce5eb',
    roughness: 0.22,
    metalness: 0.86,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#1f2b36',
    roughness: 0.32,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#112230',
    roughness: 0.12,
    metalness: 0.4,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a657',
    roughness: 0.28,
    metalness: 0.85,
  });

  const hullMesh = new THREE.Mesh(buildHullGeometry(), hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  root.add(hullMesh);
  root.add(buildHullNameplates());

  const deckMesh = new THREE.Mesh(buildDeckGeometry(), deckMat);
  deckMesh.receiveShadow = true;
  root.add(deckMesh);

  root.add(buildKeelGroup());
  const rudderRig = buildRudderGroup();
  root.add(rudderRig);

  const coachroof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 4.4), cabinMat);
  coachroof.position.set(0, 1.98, 0.05);
  coachroof.castShadow = true;
  root.add(coachroof);

  const portlights = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 2.8), glassMat);
  portlights.position.set(0, 2.02, 0.05);
  root.add(portlights);

  const fwdHatch = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), carbonMat);
  fwdHatch.position.set(0, 1.85, -3.5);
  root.add(fwdHatch);

  const spinHatchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.86), carbonMat);
  spinHatchFrame.position.set(SPIN_HATCH[0], SPIN_HATCH[1], SPIN_HATCH[2]);
  root.add(spinHatchFrame);
  const spinHatchLid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.74), glassMat);
  spinHatchLid.position.set(SPIN_HATCH[0], SPIN_HATCH[1] + 0.05, SPIN_HATCH[2]);
  root.add(spinHatchLid);

  const coamingL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 3.2), cabinMat);
  coamingL.position.set(-1.32, 1.88, 3.85);
  const coamingR = coamingL.clone();
  coamingR.position.x = 1.32;
  root.add(coamingL, coamingR);

  const winchGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.24, 16);
  const winchL = new THREE.Mesh(winchGeo, brassMat);
  winchL.position.set(-1.55, 1.92, 3.3);
  const winchR = winchL.clone();
  winchR.position.x = 1.55;
  root.add(winchL, winchR);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.9, 12), carbonMat);
  pedestal.position.set(0, 2.0, 4.45);
  root.add(pedestal);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 10, 24), metalMat);
  wheel.position.set(0, 2.38, 4.35);
  root.add(wheel);

  // Carbon bowsprit
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.6, 12), carbonMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.13;
  bowsprit.position.set(0, 1.98, -7.12);
  root.add(bowsprit);

  const stanchionCoords = [
    [-0.95, 1.88, -4.9], [0.95, 1.88, -4.9],
    [-1.62, 1.76, -2.5], [1.62, 1.76, -2.5],
    [-1.98, 1.72, 0.4], [1.98, 1.72, 0.4],
    [-1.76, 1.72, 3.4], [1.76, 1.72, 3.4],
    [-1.46, 1.74, 5.9], [1.46, 1.74, 5.9],
  ];
  const stanGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8);
  stanchionCoords.forEach(([x, y, z]) => {
    const s = new THREE.Mesh(stanGeo, metalMat);
    s.position.set(x, y + 0.32, z);
    root.add(s);
  });
  const portRailPts = stanchionCoords.filter((_, i) => i % 2 === 0).map(([x, y, z]) => [x, y + 0.62, z]);
  const stbdRailPts = stanchionCoords.filter((_, i) => i % 2 === 1).map(([x, y, z]) => [x, y + 0.62, z]);
  root.add(createWireLine(portRailPts, '#c9d7e0'), createWireLine(stbdRailPts, '#c9d7e0'));

  // Carbon Mast & Spreaders
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 14.5, 14), carbonMat);
  mast.position.set(0, 9.1, -1.25);
  mast.castShadow = true;
  root.add(mast);

  [7.6, 12.0].forEach((sy, idx) => {
    const span = idx === 0 ? 1.45 : 1.05;
    [-1, 1].forEach((side) => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(span, 0.05, 0.08), carbonMat);
      sp.position.set(side * span * 0.5, sy, -1.16);
      sp.rotation.y = -side * 0.16;
      root.add(sp);
    });
  });

  root.add(
    createWireLine([[0, 15.6, -1.25], [0, 1.88, -6.4]], '#9bb2bf'),
    createWireLine([[0, 16.1, -1.25], [0, 1.75, 6.1]], '#9bb2bf'),
    createWireLine([[0, 15.6, -1.25], [-1.45, 7.6, -1.08], [-1.96, 1.75, -0.7]], '#9bb2bf'),
    createWireLine([[0, 15.6, -1.25], [1.45, 7.6, -1.08], [1.96, 1.75, -0.7]], '#9bb2bf'),
    createWireLine([[0, 7.6, -1.25], [-1.96, 1.75, -1.25]], '#9bb2bf'),
    createWireLine([[0, 7.6, -1.25], [1.96, 1.75, -1.25]], '#9bb2bf')
  );

  // Mainsail & Carbon Boom
  const mainRig = new THREE.Group();
  mainRig.position.set(0, 2.55, -1.15);
  root.add(mainRig);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 5.75, 12), carbonMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0, 2.88);
  boom.castShadow = true;
  mainRig.add(boom);

  const vang = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), metalMat);
  vang.position.set(0, -0.45, 0.7);
  vang.rotation.x = 0.85;
  mainRig.add(vang);

  const sailMat = new THREE.MeshStandardMaterial({
    map: whiteSailTex,
    side: THREE.DoubleSide,
    roughness: 0.54,
    metalness: 0.04,
  });
  const spinMat = new THREE.MeshStandardMaterial({
    map: spinSailTex,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.04,
  });

  const mainGrid = createDeformableGrid(12, 16, sailMat);
  mainRig.add(mainGrid.mesh);

  // Bernoulli airflow & pressure-differential ("機翼升力 / 氣流壓差") visualization
  const airflowGroup = new THREE.Group();
  airflowGroup.visible = false;
  airflowGroup.userData = { enabled: false };
  mainRig.add(airflowGroup);

  const airflowLevels = [0.24, 0.48, 0.72];
  const airflowCurvePts = 18;
  const leewardMat = new THREE.LineBasicMaterial({ color: '#38d6f5', transparent: true, opacity: 0.78 });
  const windwardMat = new THREE.LineBasicMaterial({ color: '#ff9a4d', transparent: true, opacity: 0.72 });
  const leewardArrowMat = new THREE.MeshBasicMaterial({ color: '#5be8ff', transparent: true, opacity: 0.95 });
  const windwardArrowMat = new THREE.MeshBasicMaterial({ color: '#ff9a4d', transparent: true, opacity: 0.9 });
  const liftMat = new THREE.MeshBasicMaterial({ color: '#2ee6a6', transparent: true, opacity: 0.95 });

  const makeStreamLine = (mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(airflowCurvePts * 3), 3));
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    airflowGroup.add(line);
    return line;
  };

  const makeFlowArrow = (mat, length = 0.55) => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, length, 8), mat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -length * 0.5;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 10), mat);
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.13;
    g.add(shaft, head);
    airflowGroup.add(g);
    return g;
  };

  const airflowStreams = airflowLevels.map((vFrac) => ({
    vFrac,
    leeLine: makeStreamLine(leewardMat),
    windLine: makeStreamLine(windwardMat),
    leeArrows: [0, 0.5].map((phase) => ({ phase, mesh: makeFlowArrow(leewardArrowMat, 0.62) })),
    windArrows: [0, 0.5].map((phase) => ({ phase, mesh: makeFlowArrow(windwardArrowMat, 0.36) })),
  }));

  // Net lift vector perpendicular to the sail chord (pointing from windward high-P to leeward low-P)
  const liftArrowGroup = new THREE.Group();
  const liftShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 12), liftMat);
  liftShaft.rotation.z = -Math.PI / 2;
  liftShaft.position.x = 0.5;
  const liftHead = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 14), liftMat);
  liftHead.rotation.z = -Math.PI / 2;
  liftHead.position.x = 1.2;
  const liftBaseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.24, 20),
    new THREE.MeshBasicMaterial({ color: '#2ee6a6', side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  liftBaseRing.rotation.y = Math.PI / 2;
  liftArrowGroup.add(liftShaft, liftHead, liftBaseRing);
  airflowGroup.add(liftArrowGroup);

  const jibOrigin = new THREE.Vector3(0, 1.88, -6.4);
  const forestayTop = new THREE.Vector3(0, 15.6, -1.25);
  const jibAxis = forestayTop.clone().sub(jibOrigin).normalize();

  const jibRig = new THREE.Group();
  jibRig.position.copy(jibOrigin);
  root.add(jibRig);

  const jibGrid = createDeformableGrid(10, 14, sailMat);
  jibRig.add(jibGrid.mesh);

  const jibTelltales = [0.28, 0.50, 0.72].map(() => createTelltalePair(jibRig));

  const makeSheet = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#dbe8ef' }));
    line.frustumCulled = false;
    root.add(line);
    return line;
  };
  const mainSheet = makeSheet();
  const jibSheet = makeSheet();

  const spinRig = createSpinnakerSystem(root, spinMat);

  // Reusable scratch vectors (zero per-frame heap allocations)
  const _yAxis = new THREE.Vector3(0, 1, 0);
  const _luffVec = forestayTop.clone().sub(jibOrigin);
  const _clewLocal = new THREE.Vector3(0, 1.25, 4.95);
  const _boomEnd = new THREE.Vector3();
  const _jibClewScratch = new THREE.Vector3();

  function updateMainsail({ tackSide, camber, twist, reef, quality, windSpeed, time }) {
    const footLen = 5.45;
    const height = 13.0 * (1 - 0.17 * reef);
    const camberRatio = camber / 100;
    const twistRad = twist * DEG2RAD;
    const flutter = (1 - quality) * clamp(windSpeed / 14, 0, 1);

    const pos = mainGrid.geo.attributes.position;
    let idx = 0;
    for (let j = 0; j < mainGrid.rows; j++) {
      const v = j / mainGrid.vSegs;
      const chord = footLen * (1 - 0.86 * Math.pow(v, 1.15));
      const y = 0.08 + v * height;
      const localTwist = -tackSide * twistRad * Math.pow(v, 1.35);
      const cosT = Math.cos(localTwist);
      const sinT = Math.sin(localTwist);

      for (let i = 0; i < mainGrid.cols; i++) {
        const u = i / mainGrid.uSegs;
        const zBase = u * chord;
        const draftProfile = Math.sin(Math.PI * Math.pow(u, 0.72));
        let xBelly = -tackSide * camberRatio * chord * draftProfile * (0.4 + 0.6 * Math.sin(Math.PI * (0.15 + 0.7 * v)));
        xBelly += Math.sin(time * 12 + v * 15 + u * 8) * 0.09 * flutter * u;

        const rx = xBelly * cosT + zBase * sinT;
        const rz = -xBelly * sinT + zBase * cosT;
        pos.array[idx++] = rx;
        pos.array[idx++] = y;
        pos.array[idx++] = rz;
      }
    }
    pos.needsUpdate = true;
    mainGrid.geo.computeVertexNormals();
  }

  function updateJib({ tackSide, camber, twist, jibStatus, windSpeed, time }) {
    const camberRatio = (camber / 100) * 0.9;
    const twistRad = twist * DEG2RAD * 0.85;
    const flutter = jibStatus.id === 'luff' ? clamp(windSpeed / 12, 0.25, 1) : 0.05;

    const pos = jibGrid.geo.attributes.position;
    let idx = 0;
    for (let j = 0; j < jibGrid.rows; j++) {
      const v = j / jibGrid.vSegs;
      const ly = _luffVec.y * v;
      const lz = _luffVec.z * v;
      const ry = _clewLocal.y + (_luffVec.y - _clewLocal.y) * v;
      const rz = _clewLocal.z + (_luffVec.z - _clewLocal.z) * v;
      const chord = Math.hypot(ry - ly, rz - lz);
      const localTwist = -tackSide * twistRad * Math.pow(v, 1.4);

      for (let i = 0; i < jibGrid.cols; i++) {
        const u = i / jibGrid.uSegs;
        let x = 0;
        const y = ly + (ry - ly) * u;
        const z = lz + (rz - lz) * u;

        const draft = Math.sin(Math.PI * Math.pow(u, 0.72));
        x += -tackSide * camberRatio * chord * draft * (0.45 + 0.55 * Math.sin(Math.PI * (0.1 + 0.8 * v)));
        x += Math.sin(localTwist) * chord * u;
        x += Math.sin(time * 14 + v * 18 + u * 6) * 0.11 * flutter * (1 - u * 0.5);

        pos.array[idx++] = x;
        pos.array[idx++] = y;
        pos.array[idx++] = z;
      }
    }
    pos.needsUpdate = true;
    jibGrid.geo.computeVertexNormals();

    const vPos = [0.28, 0.50, 0.72];
    jibTelltales.forEach((pair, k) => {
      const v = vPos[k];
      const baseY = _luffVec.y * v;
      const baseZ = _luffVec.z * v + 0.25;
      const sideSign = tackSide;

      const setTail = (line, sideX, liftY, flutterAmp) => {
        const arr = line.geometry.attributes.position.array;
        const len = 0.58;
        const osc = Math.sin(time * 13 + k * 2.1) * flutterAmp;
        arr[0] = sideX * 0.04;
        arr[1] = baseY;
        arr[2] = baseZ;
        arr[3] = sideX * (0.08 + Math.abs(osc) * 0.35);
        arr[4] = baseY + liftY * 0.5 + osc * 0.15;
        arr[5] = baseZ + len * 0.5;
        arr[6] = sideX * (0.1 + Math.abs(osc) * 0.65);
        arr[7] = baseY + liftY + osc * 0.28;
        arr[8] = baseZ + len;
        line.geometry.attributes.position.needsUpdate = true;
      };

      if (jibStatus.id === 'luff') {
        setTail(pair.windward, sideSign, 0.28, 0.25);
        setTail(pair.leeward, -sideSign, -0.02, 0.04);
      } else if (jibStatus.id === 'stall') {
        setTail(pair.windward, sideSign, -0.02, 0.03);
        setTail(pair.leeward, -sideSign, -0.32, 0.24);
      } else {
        setTail(pair.windward, sideSign, 0.03, 0.02);
        setTail(pair.leeward, -sideSign, 0.03, 0.02);
      }
    });
  }

  function updateRopes({ boomAngleRad, jibAngleRad, tackSide, travellerDeg }) {
    _boomEnd
      .set(0, 2.52, 4.9)
      .sub(mainRig.position)
      .applyAxisAngle(_yAxis, -tackSide * boomAngleRad)
      .add(mainRig.position);
    const travX = clamp((-tackSide * travellerDeg) / 20, -0.8, 0.8);
    const msArr = mainSheet.geometry.attributes.position.array;
    msArr[0] = _boomEnd.x; msArr[1] = _boomEnd.y; msArr[2] = _boomEnd.z;
    msArr[3] = travX; msArr[4] = 1.82; msArr[5] = 3.55;
    msArr[6] = -tackSide * 0.4; msArr[7] = 1.8; msArr[8] = 3.85;
    mainSheet.geometry.attributes.position.needsUpdate = true;

    _jibClewScratch
      .copy(_clewLocal)
      .applyAxisAngle(jibAxis, -tackSide * jibAngleRad)
      .add(jibOrigin);
    const jsArr = jibSheet.geometry.attributes.position.array;
    jsArr[0] = _jibClewScratch.x; jsArr[1] = _jibClewScratch.y; jsArr[2] = _jibClewScratch.z;
    jsArr[3] = -tackSide * 1.55; jsArr[4] = 1.92; jsArr[5] = 3.3;
    jsArr[6] = -tackSide * 1.2; jsArr[7] = 1.84; jsArr[8] = 3.7;
    jibSheet.geometry.attributes.position.needsUpdate = true;
  }

  function setAirflowVisible(visible) {
    const flag = Boolean(visible);
    airflowGroup.visible = flag;
    airflowGroup.userData.enabled = flag;
  }

  function updateAirflow(state = {}, derived = {}, time = 0) {
    if (!airflowGroup.visible) return;

    const twa = derived?.twa ?? 45;
    const tackSide = derived?.tackSide ?? (Math.abs(twa) > 1.2 ? Math.sign(twa) : 1);
    const camberRatio = clamp((state?.camber ?? 45) / 100, 0.05, 0.35);
    const reef = state?.reef ?? 0;
    const windSpeed = state?.windSpeed ?? 12;
    const quality = clamp(derived?.quality ?? 0.8, 0.05, 1);
    const noGo = Boolean(derived?.noGo);
    const windNorm = clamp(windSpeed / 16, 0.2, 1.5);
    const effQuality = noGo ? 0.12 : quality;

    const footLen = 5.45;
    const height = 13.0 * (1 - 0.17 * reef);
    const twistRad = (state?.twist ?? 12) * DEG2RAD;

    const evalStreamPoint = (vFrac, u, isLeeward, out) => {
      const chord = footLen * (1 - 0.86 * Math.pow(vFrac, 1.15));
      const y = 0.08 + vFrac * height;
      const localTwist = -tackSide * twistRad * Math.pow(vFrac, 1.35);
      const cosT = Math.cos(localTwist);
      const sinT = Math.sin(localTwist);

      const uClamped = clamp(u, 0, 1);
      const draft = Math.sin(Math.PI * Math.pow(uClamped, 0.72));
      const belly = camberRatio * chord * draft * (0.4 + 0.6 * Math.sin(Math.PI * (0.15 + 0.7 * vFrac)));
      const offset = isLeeward ? 0.34 : 0.32;
      const xSail = -tackSide * belly;
      const xRaw = xSail + (isLeeward ? -tackSide * offset : tackSide * (offset + belly * 0.25));
      const zRaw = -0.35 + u * (chord + 0.85);

      out[0] = xRaw * cosT + zRaw * sinT;
      out[1] = y;
      out[2] = -xRaw * sinT + zRaw * cosT;
    };

    const p0 = [0, 0, 0];
    const p1 = [0, 0, 0];
    const speedLee = (noGo ? 0.35 : 0.85) * windNorm;
    const speedWind = speedLee * 0.54;

    airflowStreams.forEach((stream, sIdx) => {
      const leeArr = stream.leeLine.geometry.attributes.position.array;
      const windArr = stream.windLine.geometry.attributes.position.array;
      for (let k = 0; k < airflowCurvePts; k++) {
        const u = k / (airflowCurvePts - 1);
        evalStreamPoint(stream.vFrac, u, true, p0);
        leeArr[k * 3] = p0[0];
        leeArr[k * 3 + 1] = p0[1];
        leeArr[k * 3 + 2] = p0[2];

        evalStreamPoint(stream.vFrac, u, false, p1);
        windArr[k * 3] = p1[0];
        windArr[k * 3 + 1] = p1[1];
        windArr[k * 3 + 2] = p1[2];
      }
      stream.leeLine.geometry.attributes.position.needsUpdate = true;
      stream.windLine.geometry.attributes.position.needsUpdate = true;

      const updateArrows = (arrows, isLeeward, speed) => {
        arrows.forEach((item) => {
          const u = ((time * speed + item.phase + sIdx * 0.17) % 1 + 1) % 1;
          const uNext = Math.min(1, u + 0.04);
          evalStreamPoint(stream.vFrac, u, isLeeward, p0);
          evalStreamPoint(stream.vFrac, uNext, isLeeward, p1);
          item.mesh.position.set(p0[0], p0[1], p0[2]);
          item.mesh.lookAt(
            mainRig.localToWorld(
              _boomEnd.set(p1[0], p1[1], p1[2])
            )
          );
          const arrowScale = isLeeward ? 0.85 + 0.35 * effQuality : 0.72 + 0.15 * effQuality;
          item.mesh.scale.setScalar(arrowScale);
        });
      };

      updateArrows(stream.leeArrows, true, speedLee);
      updateArrows(stream.windArrows, false, speedWind);
    });

    // Position and orient the perpendicular Lift vector at mid-sail center of effort
    const midV = 0.45;
    const midChord = footLen * (1 - 0.86 * Math.pow(midV, 1.15));
    const midY = 0.08 + midV * height;
    const midTwist = -tackSide * twistRad * Math.pow(midV, 1.35);
    const cosM = Math.cos(midTwist);
    const sinM = Math.sin(midTwist);
    const liftZLocal = midChord * 0.36;
    const liftBelly = -tackSide * camberRatio * midChord * 0.9;

    liftArrowGroup.position.set(
      liftBelly * cosM + liftZLocal * sinM,
      midY,
      -liftBelly * sinM + liftZLocal * cosM
    );
    // Point perpendicular to sail chord toward leeward (-tackSide local X)
    liftArrowGroup.rotation.y = (tackSide > 0 ? Math.PI : 0) + midTwist;
    const liftLen = noGo ? 0.35 : clamp(0.65 + effQuality * windNorm * 1.45, 0.45, 2.6);
    liftArrowGroup.scale.set(liftLen, 1, 1);
    liftMat.color.set(noGo ? '#ff5e6c' : '#2ee6a6');
    liftMat.opacity = noGo ? 0.55 : 0.95;
  }

  const labelAnchors = [
    ['主帆 · Mainsail', new THREE.Vector3(0, 8.8, 1.5)],
    ['前帆 · Jib', new THREE.Vector3(0, 5.8, -3.5)],
    ['帆桁 · Boom', new THREE.Vector3(0, 2.55, 2.2)],
    ['桅桿 · Mast', new THREE.Vector3(0, 12.2, -1.25)],
    ['長龍骨 · Keel', new THREE.Vector3(0, -1.75, 0.7)],
    ['方向舵 · Rudder', new THREE.Vector3(0, -1.1, 5.45)],
    ['絞盤 · Winch', new THREE.Vector3(-1.55, 2.0, 3.3)],
    ['舵輪 · Helm', new THREE.Vector3(0, 2.4, 4.35)],
  ];

  return {
    root,
    rudderRig,
    mainRig,
    jibRig,
    jibAxis,
    mainSheet,
    jibSheet,
    spinRig,
    airflowGroup,
    setAirflowVisible,
    updateAirflow,
    updateMainsail,
    updateJib,
    updateRopes,
    labelAnchors,
  };
}
