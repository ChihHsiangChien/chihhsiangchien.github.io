(() => {
  'use strict';

  const container = document.getElementById('canvas-container');
  const fallbackMsg = document.getElementById('fallbackMsg');
  const breathHud = document.getElementById('breathHud');
  const breathBtn = document.getElementById('breathBtn');
  const ribBtn = document.getElementById('ribBtn');
  const lobeBtn = document.getElementById('lobeBtn');
  const pneumoBtn = document.getElementById('pneumoBtn');
  const resetBtn = document.getElementById('resetBtn');
  const zoomInBtn = document.getElementById('zoomInBtn');
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  const breathRateSlider = document.getElementById('breathRateSlider');
  const breathRateVal = document.getElementById('breathRateVal');
  const breathCycleSlider = document.getElementById('breathCycleSlider');
  const breathCycleVal = document.getElementById('breathCycleVal');
  const modeBtns = document.querySelectorAll('.mode-btn[data-mode]');
  const inhaleCard = document.getElementById('inhaleCard');
  const exhaleCard = document.getElementById('exhaleCard');
  const inhaleDesc = document.getElementById('inhaleDesc');
  const exhaleDesc = document.getElementById('exhaleDesc');
  const pressureVal = document.getElementById('pressureVal');
  const volumeVal = document.getElementById('volumeVal');
  const physNote = document.getElementById('physNote');
  const legendBtns = document.querySelectorAll('.legend-item[data-layer]');

  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

  if (typeof THREE === 'undefined') {
    fallbackMsg.hidden = false;
    return;
  }

  // Deterministic PRNG so bronchial tree looks organic & identical across reloads
  let seed = 1337;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  class AnatomicalThorax {
    constructor() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x090e1a);

      this.width = container.clientWidth || 640;
      this.height = container.clientHeight || 500;

      this.camera = new THREE.PerspectiveCamera(44, this.width / this.height, 0.1, 200);
      this.camera.position.set(0, 0.3, 21.5);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      this.renderer.setSize(this.width, this.height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(this.renderer.domElement);

      this.setupLights();

      this.rootGroup = new THREE.Group();
      this.rootGroup.rotation.set(0.12, -0.22, 0);
      this.scene.add(this.rootGroup);

      // Toggleable anatomical layer groups
      this.layers = {
        ribcage: new THREE.Group(),
        trachea: new THREE.Group(),
        bronchi: new THREE.Group(),
        alveoli: new THREE.Group(),
        lobes: new THREE.Group(),
        diaphragm: new THREE.Group(),
        airflow: new THREE.Group(),
      };
      Object.values(this.layers).forEach((g) => this.rootGroup.add(g));

      // Per-side pivot groups anchored at the hila for realistic breathing & unilateral pneumothorax collapse!
      // Anatomical RIGHT lung is at x < 0 (viewer's left); Anatomical LEFT lung is at x > 0 (viewer's right)
      this.rightHilum = new THREE.Vector3(-1.35, 1.45, -0.35);
      this.leftHilum = new THREE.Vector3(1.45, 1.25, -0.35);

      this.rightBronchiPivot = this.createPivotAt(this.rightHilum, this.layers.bronchi);
      this.leftBronchiPivot = this.createPivotAt(this.leftHilum, this.layers.bronchi);
      this.rightAlveoliPivot = this.createPivotAt(this.rightHilum, this.layers.alveoli);
      this.leftAlveoliPivot = this.createPivotAt(this.leftHilum, this.layers.alveoli);
      this.rightLobePivot = this.createPivotAt(this.rightHilum, this.layers.lobes);
      this.leftLobePivot = this.createPivotAt(this.leftHilum, this.layers.lobes);

      this.initMaterials();

      this.ribPairs = [];
      this.sternumGroup = null;
      this.diaphragmGeo = null;
      this.diaphragmBaseY = null;
      this.airParticles = [];

      this.breathing = true;
      this.breathMode = 'normal'; // 'normal' | 'chest' | 'abdominal'
      this.manualCycle = null; // 0..1 when scrubbed manually
      this.pneumothorax = false;
      this.rightCollapse = 0;
      this.breathsPerMin = 15;
      this.breathPhase = 0;
      this.lastTs = 0;
      this.rafId = null;

      this.pointers = new Map();
      this.lastPinchDist = 0;

      this.buildTracheaAndLarynx();
      this.buildBronchialTreesAndAlveoli();
      this.buildSculptedLungs();
      this.buildDoubleDomedDiaphragm();
      this.buildAnatomicalThoraxSkeleton();
      this.buildAirflowParticles();

      this.bindEvents();
      this.animate(0);
    }

    createPivotAt(pos, parentGroup) {
      const g = new THREE.Group();
      g.position.copy(pos);
      parentGroup.add(g);
      return g;
    }

    setupLights() {
      const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.72);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfff7ed, 0.95);
      key.position.set(10, 16, 18);
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0x93c5fd, 0.45);
      fill.position.set(-14, 4, 10);
      this.scene.add(fill);

      const backRim = new THREE.DirectionalLight(0xe0f2fe, 0.55);
      backRim.position.set(0, 10, -16);
      this.scene.add(backRim);
    }

    initMaterials() {
      this.mats = {
        bone: new THREE.MeshStandardMaterial({
          color: 0xebe4d5,
          roughness: 0.48,
          metalness: 0.06,
        }),
        disc: new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.65,
          metalness: 0.05,
        }),
        costalCartilage: new THREE.MeshStandardMaterial({
          color: 0xbcd0df,
          roughness: 0.35,
          metalness: 0.08,
          transparent: true,
          opacity: 0.88,
        }),
        tracheaWall: new THREE.MeshStandardMaterial({
          color: 0xd9777f,
          roughness: 0.55,
          metalness: 0.05,
        }),
        tracheaRing: new THREE.MeshStandardMaterial({
          color: 0xf1ece1,
          roughness: 0.38,
          metalness: 0.05,
        }),
        larynx: new THREE.MeshStandardMaterial({
          color: 0xe2d9c8,
          roughness: 0.42,
          metalness: 0.05,
        }),
        bronchusMain: new THREE.MeshStandardMaterial({
          color: 0xd64550,
          roughness: 0.48,
          metalness: 0.08,
        }),
        bronchusSub: new THREE.MeshStandardMaterial({
          color: 0xe86f7c,
          roughness: 0.52,
          metalness: 0.06,
        }),
        bronchiole: new THREE.MeshStandardMaterial({
          color: 0xf4a4b8,
          roughness: 0.58,
          metalness: 0.04,
        }),
        alveoli: new THREE.MeshStandardMaterial({
          color: 0xfad2df,
          roughness: 0.68,
          metalness: 0.03,
        }),
        lungPleura: new THREE.MeshPhysicalMaterial
          ? new THREE.MeshPhysicalMaterial({
              color: 0xe06d78,
              roughness: 0.28,
              metalness: 0.02,
              clearcoat: 0.45,
              transparent: true,
              opacity: 0.34,
              depthWrite: false,
              side: THREE.FrontSide,
            })
          : new THREE.MeshStandardMaterial({
              color: 0xe06d78,
              roughness: 0.32,
              transparent: true,
              opacity: 0.34,
              depthWrite: false,
            }),
        fissureLine: new THREE.LineBasicMaterial({
          color: 0x9f1239,
          transparent: true,
          opacity: 0.45,
        }),
        diaphragmMuscle: new THREE.MeshStandardMaterial({
          color: 0xb84b44,
          roughness: 0.58,
          metalness: 0.06,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
        }),
        airIn: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        airOut: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
      };
    }

    // Evaluates the realistic 3D anatomical surface boundary of Right (side=-1) or Left (side=+1) lung
    // Input: unit sphere direction (ux, uy, uz) in [-1,1]^3. Output: world-space point (x, y, z)
    evalLungSurface(side, ux, uy, uz) {
      // Vertical span: Apex at y = +4.25, Diaphragmatic base at y = -3.55 (right slightly higher due to liver!)
      const yTop = 4.25;
      const yBot = side < 0 ? -3.35 : -3.65;
      const hFrac = (uy + 1) * 0.5; // 0 = base, 1 = apex

      // Conical taper toward the apex, fuller at lower-middle chest
      const coneProfile = Math.pow(Math.sin(Math.acos(Math.max(-1, Math.min(1, uy)))), 0.72) *
        (1.18 - 0.52 * Math.pow(hFrac, 1.35));

      let halfW = (side < 0 ? 2.35 : 2.18) * coneProfile;
      let halfD = 2.45 * coneProfile;

      // Center of lung shifts laterally from apex (±1.4) toward base (±2.85)
      const centerX = side * (1.35 + (1 - hFrac) * 1.45);
      const centerZ = -0.15 + (1 - hFrac) * 0.12;

      let x = centerX + ux * halfW;
      let y = yBot + hFrac * (yTop - yBot);
      let z = centerZ + uz * halfD;

      // 1. Flatten mediastinal (inner) wall facing the heart & great vessels (|x| >= ~0.85)
      if (side < 0 && x > -0.82) {
        x = -0.82 - (-0.82 - x) * 0.18;
      } else if (side > 0 && x < 0.88) {
        x = 0.88 + (x - 0.88) * 0.18;
      }

      // 2. Cardiac notch (心切跡) on anterior-inferior medial Left Lung (side = +1)
      if (side > 0 && y < 0.8 && y > -3.3 && z > -0.4) {
        const notchY = Math.exp(-Math.pow((y + 1.35) / 1.45, 2));
        const notchZ = Math.max(0, (z + 0.4) / 2.6);
        const pushOut = 1.15 * notchY * notchZ;
        if (x < 0.9 + pushOut) {
          x = 0.9 + pushOut * 0.85 + (x - 0.9) * 0.25;
        }
      }

      // 3. Concave semilunar diaphragmatic base hugging the diaphragm domes!
      if (uy < -0.15) {
        const domeFactor = Math.max(0, 1 - (ux * ux * 0.85 + uz * uz * 0.85));
        const indent = Math.pow((-uy - 0.15) / 0.85, 1.5) * domeFactor * 0.85;
        y += indent;
      }

      return new THREE.Vector3(x, y, z);
    }

    // Clamp any bronchial point softly inside the sculpted lung envelope so branches NEVER poke through ribs!
    clampInsideLung(pt, side, margin = 0.86) {
      const yTop = 3.95;
      const yBot = side < 0 ? -2.95 : -3.25;
      const y = Math.max(yBot, Math.min(yTop, pt.y));
      const hFrac = (y - yBot) / (yTop - yBot);
      const uy = hFrac * 2 - 1;
      const cone = Math.pow(Math.sin(Math.acos(Math.max(-0.98, Math.min(0.98, uy)))), 0.72) *
        (1.18 - 0.52 * Math.pow(hFrac, 1.35));

      const cx = side * (1.35 + (1 - hFrac) * 1.45);
      const cz = -0.15;
      const maxRx = (side < 0 ? 2.2 : 2.0) * cone * margin;
      const maxRz = 2.25 * cone * margin;

      let dx = (pt.x - cx) / Math.max(0.25, maxRx);
      let dz = (pt.z - cz) / Math.max(0.25, maxRz);
      const r2 = dx * dx + dz * dz;
      let x = pt.x;
      let z = pt.z;
      if (r2 > 1) {
        const inv = 1 / Math.sqrt(r2);
        x = cx + dx * inv * maxRx;
        z = cz + dz * inv * maxRz;
      }
      // Respect medial mediastinal clearance & cardiac notch
      if (side < 0) x = Math.min(-1.05, x);
      else {
        const minX = (y < 0.5 && z > 0) ? 1.75 : 1.1;
        x = Math.max(minX, x);
      }
      return new THREE.Vector3(x, y, z);
    }

    addSmoothBranch(parentGroup, pivotOrigin, pStart, pEnd, rStart, rEnd, mat) {
      const sLocal = pStart.clone().sub(pivotOrigin);
      const eLocal = pEnd.clone().sub(pivotOrigin);
      const dir = new THREE.Vector3().subVectors(eLocal, sLocal);
      const len = dir.length();
      if (len < 0.02) return;

      const cylGeo = new THREE.CylinderGeometry(rEnd, rStart, len, 10, 1);
      const mesh = new THREE.Mesh(cylGeo, mat);
      mesh.position.addVectors(sLocal, eLocal).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      parentGroup.add(mesh);

      const joint = new THREE.Mesh(new THREE.SphereGeometry(rEnd * 1.02, 8, 8), mat);
      joint.position.copy(eLocal);
      parentGroup.add(joint);
    }

    buildTracheaAndLarynx() {
      const zTrach = -0.45; // Anatomically posterior to sternum & great vessels!
      const top = new THREE.Vector3(0, 5.7, zTrach);
      const carina = new THREE.Vector3(0, 2.35, zTrach);

      // Larynx: Thyroid cartilage (shield-like) + Cricoid cartilage at top
      const thyroidGeo = new THREE.CylinderGeometry(0.62, 0.5, 0.78, 6, 1, false, -Math.PI * 0.75, Math.PI * 1.5);
      const thyroid = new THREE.Mesh(thyroidGeo, this.mats.larynx);
      thyroid.position.set(0, 6.25, zTrach + 0.04);
      thyroid.rotation.y = Math.PI;
      this.layers.trachea.add(thyroid);

      const cricoid = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.09, 10, 20), this.mats.larynx);
      cricoid.position.set(0, 5.72, zTrach);
      cricoid.rotation.x = Math.PI / 2;
      this.layers.trachea.add(cricoid);

      // Fibromuscular Trachea tube
      const zero = new THREE.Vector3(0, 0, 0);
      this.addSmoothBranch(this.layers.trachea, zero, carina, top, 0.44, 0.44, this.mats.tracheaWall);

      // 14 C-shaped hyaline cartilage rings (open posteriorly!)
      const cRingGeo = new THREE.TorusGeometry(0.46, 0.048, 8, 20, Math.PI * 1.55);
      for (let i = 0; i < 14; i++) {
        const y = 2.6 + i * 0.22;
        const ring = new THREE.Mesh(cRingGeo, this.mats.tracheaRing);
        ring.position.set(0, y, zTrach);
        ring.rotation.x = Math.PI / 2;
        ring.rotation.z = -Math.PI * 0.275; // Opening faces -Z (posterior esophagus)
        this.layers.trachea.add(ring);
      }
    }

    buildBronchialTreesAndAlveoli() {
      const carina = new THREE.Vector3(0, 2.35, -0.45);
      const zero = new THREE.Vector3(0, 0, 0);

      // Main bronchi from Carina to Right & Left Hila:
      // Right Main Bronchus (x < 0): wider (0.36), shorter, steeper
      this.addSmoothBranch(this.layers.bronchi, zero, carina, this.rightHilum, 0.38, 0.34, this.mats.bronchusMain);
      // Left Main Bronchus (x > 0): narrower (0.30), longer, more horizontal
      this.addSmoothBranch(this.layers.bronchi, zero, carina, this.leftHilum, 0.33, 0.29, this.mats.bronchusMain);

      const rightAlveoliPts = [];
      const leftAlveoliPts = [];

      // Anatomical RIGHT Lung (side = -1): 3 Lobar Bronchi (Superior, Middle, Inferior)
      const rLobarTargets = [
        { end: new THREE.Vector3(-2.1, 2.55, -0.1), dir: new THREE.Vector3(-0.6, 0.75, 0.15) },   // Right Superior
        { end: new THREE.Vector3(-2.35, 0.45, 0.55), dir: new THREE.Vector3(-0.7, -0.35, 0.6) }, // Right Middle
        { end: new THREE.Vector3(-2.45, -0.95, -0.35), dir: new THREE.Vector3(-0.55, -0.8, -0.2) }, // Right Inferior
      ];
      rLobarTargets.forEach((lt) => {
        this.addSmoothBranch(this.rightBronchiPivot, this.rightHilum, this.rightHilum, lt.end, 0.28, 0.21, this.mats.bronchusMain);
        this.growRecursiveTree(lt.end, lt.dir.normalize(), 0.20, 1, 4, -1, this.rightBronchiPivot, this.rightHilum, rightAlveoliPts);
      });

      // Anatomical LEFT Lung (side = +1): 2 Lobar Bronchi (Superior w/ Lingula, Inferior)
      const lLobarTargets = [
        { end: new THREE.Vector3(2.2, 2.35, -0.05), dir: new THREE.Vector3(0.65, 0.72, 0.15) },  // Left Superior
        { end: new THREE.Vector3(2.45, 0.3, 0.35), dir: new THREE.Vector3(0.75, -0.25, 0.45) },  // Lingular division
        { end: new THREE.Vector3(2.55, -1.15, -0.35), dir: new THREE.Vector3(0.55, -0.82, -0.2) }, // Left Inferior
      ];
      lLobarTargets.forEach((lt) => {
        this.addSmoothBranch(this.leftBronchiPivot, this.leftHilum, this.leftHilum, lt.end, 0.26, 0.19, this.mats.bronchusMain);
        this.growRecursiveTree(lt.end, lt.dir.normalize(), 0.19, 1, 4, 1, this.leftBronchiPivot, this.leftHilum, leftAlveoliPts);
      });

      // InstancedMesh grape-like Alveolar Sacs (super fast single draw call per lung!)
      this.populateInstancedAlveoli(rightAlveoliPts, this.rightAlveoliPivot, this.rightHilum);
      this.populateInstancedAlveoli(leftAlveoliPts, this.leftAlveoliPivot, this.leftHilum);
    }

    growRecursiveTree(start, dir, radius, depth, maxDepth, side, pivotGroup, pivotOrigin, outAlveoli) {
      if (depth > maxDepth) {
        outAlveoli.push(start.clone());
        return;
      }

      const branchCount = depth === 1 ? 3 : 2;
      const baseLen = depth === 1 ? 0.95 : depth === 2 ? 0.72 : 0.52;
      const mat = depth <= 2 ? this.mats.bronchusSub : this.mats.bronchiole;

      for (let b = 0; b < branchCount; b++) {
        const spreadYaw = (b - (branchCount - 1) * 0.5) * (0.72 + rand() * 0.25);
        const spreadPitch = (rand() - 0.48) * 0.75;

        const childDir = dir.clone();
        childDir.applyAxisAngle(new THREE.Vector3(0, 0, 1), spreadYaw * side * -0.65);
        childDir.applyAxisAngle(new THREE.Vector3(1, 0, 0), spreadPitch);
        childDir.x += side * 0.18;
        childDir.normalize();

        const rawEnd = start.clone().addScaledVector(childDir, baseLen * (0.85 + rand() * 0.3));
        const clampedEnd = this.clampInsideLung(rawEnd, side, 0.84);
        const nextDir = new THREE.Vector3().subVectors(clampedEnd, start).normalize();

        this.addSmoothBranch(pivotGroup, pivotOrigin, start, clampedEnd, radius, radius * 0.7, mat);
        this.growRecursiveTree(clampedEnd, nextDir, radius * 0.7, depth + 1, maxDepth, side, pivotGroup, pivotOrigin, outAlveoli);
      }
    }

    populateInstancedAlveoli(centers, pivotGroup, pivotOrigin) {
      const sacsPerTip = 8;
      const total = centers.length * sacsPerTip;
      const sphereGeo = new THREE.SphereGeometry(0.11, 8, 8);
      const inst = new THREE.InstancedMesh(sphereGeo, this.mats.alveoli, total);
      const dummy = new THREE.Object3D();

      let idx = 0;
      centers.forEach((c) => {
        const localC = c.clone().sub(pivotOrigin);
        for (let k = 0; k < sacsPerTip; k++) {
          const phi = Math.acos(1 - 2 * ((k + 0.5) / sacsPerTip));
          const theta = Math.PI * (1 + Math.sqrt(5)) * k;
          const r = 0.13 + rand() * 0.08;
          dummy.position.set(
            localC.x + Math.sin(phi) * Math.cos(theta) * r,
            localC.y + Math.cos(phi) * r,
            localC.z + Math.sin(phi) * Math.sin(theta) * r
          );
          const s = 0.8 + rand() * 0.45;
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          inst.setMatrixAt(idx++, dummy.matrix);
        }
      });
      inst.instanceMatrix.needsUpdate = true;
      pivotGroup.add(inst);
    }

    buildSculptedLungs() {
      [-1, 1].forEach((side) => {
        const pivot = side < 0 ? this.rightLobePivot : this.leftLobePivot;
        const origin = side < 0 ? this.rightHilum : this.leftHilum;

        const geo = new THREE.SphereGeometry(1, 48, 36);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const ux = pos.getX(i);
          const uy = pos.getY(i);
          const uz = pos.getZ(i);
          const worldPt = this.evalLungSurface(side, ux, uy, uz);

          // Subtle anatomical fissure groove indentation on outer surface!
          // Oblique fissure: plane y ≈ -0.55 * z + 0.2
          const obDist = Math.abs(worldPt.y - (-0.65 * worldPt.z - 0.35));
          let groove = obDist < 0.16 ? (1 - obDist / 0.16) * 0.07 : 0;
          // Horizontal fissure on Right Lung only (side = -1): y ≈ 0.85 for anterior z > -0.2
          if (side < 0 && worldPt.z > -0.2) {
            const hzDist = Math.abs(worldPt.y - 0.75);
            if (hzDist < 0.15) groove = Math.max(groove, (1 - hzDist / 0.15) * 0.065);
          }

          const localPt = worldPt.sub(origin).multiplyScalar(1 - groove);
          pos.setXYZ(i, localPt.x, localPt.y, localPt.z);
        }
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, this.mats.lungPleura);
        pivot.add(mesh);
      });
    }

    buildDoubleDomedDiaphragm() {
      // Parametric disc sculpted into Right & Left hemidiaphragm domes + central tendon depression
      const radialSegs = 28;
      const angularSegs = 56;
      const geo = new THREE.PlaneGeometry(1, 1, angularSegs, radialSegs);
      const pos = geo.attributes.position;
      this.diaphragmBaseY = new Float32Array(pos.count);

      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) + 0.5; // 0..1 angle around thoracic outlet
        const v = pos.getY(i) + 0.5; // 0 (center) .. 1 (costal margin rim)
        const ang = u * Math.PI * 2;

        // Thoracic inferior aperture cross-section (wider transversely, kidney-shaped posteriorly near spine)
        const maxX = 4.65;
        const maxZ = 2.85;
        let x = Math.cos(ang) * maxX * v;
        let z = Math.sin(ang) * maxZ * v - 0.15;

        // Posterior vertebral notch at spine (z < 0, x near 0)
        if (z < -0.5) {
          const spineIndent = Math.exp(-Math.pow(x / 1.4, 2)) * 0.55 * v;
          z += spineIndent;
        }

        // Rim slopes down posteriorly (y = -4.5 at back, -3.5 at anterior xiphoid)
        const rimY = -3.95 + 0.45 * Math.sin(ang);
        // Double dome arch: peaks over Right (-X, higher!) and Left (+X), slight dip at midline heart (x ≈ +0.4)
        const domeEnvelope = Math.sin((1 - v) * Math.PI * 0.5);
        const rightBump = 1.38 * Math.exp(-Math.pow((x + 2.1) / 2.2, 2));
        const leftBump = 1.12 * Math.exp(-Math.pow((x - 2.2) / 2.2, 2));
        const centralBridge = 0.65 * Math.exp(-Math.pow((x - 0.2) / 1.5, 2));
        const domeHeight = Math.max(rightBump, leftBump, centralBridge) * Math.pow(domeEnvelope, 0.85);

        const y = rimY + domeHeight;
        pos.setXYZ(i, x, y, z);
        this.diaphragmBaseY[i] = y;
      }
      geo.computeVertexNormals();
      this.diaphragmGeo = geo;
      this.diaphragmV = pos;
      const mesh = new THREE.Mesh(geo, this.mats.diaphragmMuscle);
      this.layers.diaphragm.add(mesh);
    }

    buildAnatomicalThoraxSkeleton() {
      // 1. Thoracic Spine T1 - T12 (with gentle kyphotic curve, vertebral body, disc, spinous & transverse processes)
      const spineGroup = new THREE.Group();
      const spineCoords = [];
      for (let t = 0; t < 12; t++) {
        const f = t / 11; // 0 (T1 top) .. 1 (T12 bottom)
        const y = 4.55 - t * 0.78;
        // Kyphosis bows backward (-Z) in mid-thorax (T5-T7)
        const z = -2.25 - Math.sin(f * Math.PI) * 0.85;
        spineCoords.push(new THREE.Vector3(0, y, z));

        const bodyR = 0.34 + f * 0.14;
        const vBody = new THREE.Mesh(new THREE.CylinderGeometry(bodyR, bodyR * 1.03, 0.54, 14), this.mats.bone);
        vBody.position.set(0, y, z);
        spineGroup.add(vBody);

        if (t < 11) {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(bodyR * 0.98, bodyR * 0.98, 0.2, 14), this.mats.disc);
          disc.position.set(0, y - 0.38, z - Math.cos(f * Math.PI) * 0.04);
          spineGroup.add(disc);
        }

        // Spinous process (棘突 sloping postero-inferiorly)
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 6), this.mats.bone);
        sp.position.set(0, y - 0.22, z - bodyR - 0.25);
        sp.rotation.x = -Math.PI * 0.68;
        spineGroup.add(sp);

        // Transverse processes (橫突 left & right where rib tubercles articulate)
        [-1, 1].forEach((s) => {
          const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.55, 8), this.mats.bone);
          tp.position.set(s * (bodyR + 0.2), y + 0.04, z - 0.16);
          tp.rotation.z = s * -Math.PI * 0.42;
          spineGroup.add(tp);
        });
      }
      this.layers.ribcage.add(spineGroup);

      // 2. Three-part Sternum (胸骨柄 Manubrium + 胸骨體 Body + 劍突 Xiphoid) seamlessly joined at Sternal Angle (y=2.78, z=2.56)
      this.sternumGroup = new THREE.Group();

      // Manubrium: spans y = 2.78 (z=2.56) up to jugular notch y = 3.66 (z=2.24)
      const manuShape = new THREE.Shape();
      manuShape.moveTo(-0.36, 0.46);
      manuShape.quadraticCurveTo(0, 0.32, 0.36, 0.46); // Jugular notch
      manuShape.lineTo(0.56, 0.16);
      manuShape.lineTo(0.31, -0.46);
      manuShape.lineTo(-0.31, -0.46);
      manuShape.lineTo(-0.56, 0.16);
      manuShape.closePath();
      const manuGeo = new THREE.ExtrudeGeometry(manuShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2 });
      const manubrium = new THREE.Mesh(manuGeo, this.mats.bone);
      manubrium.position.set(0, 3.22, 2.34);
      manubrium.rotation.x = -0.34;
      this.sternumGroup.add(manubrium);

      // Body of Sternum: spans y = 2.78 down to y = 0.38
      const bodyShape = new THREE.Shape();
      bodyShape.moveTo(-0.30, 1.2);
      bodyShape.lineTo(0.30, 1.2);
      bodyShape.lineTo(0.35, -0.35);
      bodyShape.lineTo(0.21, -1.2);
      bodyShape.lineTo(-0.21, -1.2);
      bodyShape.lineTo(-0.35, -0.35);
      bodyShape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      const sternBody = new THREE.Mesh(bodyGeo, this.mats.bone);
      sternBody.position.set(0, 1.58, 2.64);
      sternBody.rotation.x = -0.11;
      this.sternumGroup.add(sternBody);

      // Xiphoid process (劍突 cartilaginous tip below y = 0.38)
      const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.56, 8), this.mats.costalCartilage);
      xiphoid.position.set(0, 0.10, 2.83);
      xiphoid.rotation.z = Math.PI;
      xiphoid.scale.set(1, 1, 0.45);
      this.sternumGroup.add(xiphoid);

      this.layers.ribcage.add(this.sternumGroup);

      // 3. Paired S-curved Clavicles (鎖骨) articulating at clavicular notch of manubrium
      [-1, 1].forEach((s) => {
        const clavPts = [
          new THREE.Vector3(s * 0.44, 3.55, 2.30),
          new THREE.Vector3(s * 1.50, 3.72, 2.48),
          new THREE.Vector3(s * 3.00, 3.86, 1.75),
          new THREE.Vector3(s * 4.30, 3.98, 1.05),
        ];
        const clavCurve = new THREE.CatmullRomCurve3(clavPts);
        const clavMesh = new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 20, 0.125, 8, false), this.mats.bone);
        this.layers.ribcage.add(clavMesh);
      });

      // 4. 12 Pairs of Anatomically Proportioned Ribs + Costal Cartilages!
      // Anchored at each thoracic vertebra (sp) so respiratory rotation pivots around the true costovertebral joint!
      const ribSpecs = [
        { rx: 2.55, zF: 2.15, drop: 0.95, sternY: 3.36, sternX: 0.50, sternZ: 2.36, type: 'true' },   // Rib 1
        { rx: 3.45, zF: 2.42, drop: 1.05, sternY: 2.78, sternX: 0.31, sternZ: 2.56, type: 'true' },   // Rib 2 (sternal angle)
        { rx: 4.15, zF: 2.58, drop: 1.22, sternY: 2.22, sternX: 0.32, sternZ: 2.63, type: 'true' },   // Rib 3
        { rx: 4.62, zF: 2.68, drop: 1.38, sternY: 1.66, sternX: 0.34, sternZ: 2.70, type: 'true' },   // Rib 4
        { rx: 4.92, zF: 2.75, drop: 1.55, sternY: 1.12, sternX: 0.33, sternZ: 2.76, type: 'true' },   // Rib 5
        { rx: 5.10, zF: 2.78, drop: 1.72, sternY: 0.68, sternX: 0.27, sternZ: 2.80, type: 'true' },   // Rib 6
        { rx: 5.18, zF: 2.75, drop: 1.92, sternY: 0.38, sternX: 0.22, sternZ: 2.82, type: 'true' },   // Rib 7
        { rx: 5.12, zF: 2.50, drop: 2.05, sternY: 0.16, sternX: 0.72, sternZ: 2.74, type: 'false' },  // Rib 8 -> costal arch
        { rx: 4.95, zF: 2.15, drop: 2.10, sternY: -0.24, sternX: 1.32, sternZ: 2.55, type: 'false' }, // Rib 9 -> costal arch
        { rx: 4.68, zF: 1.70, drop: 2.05, sternY: -0.72, sternX: 2.00, sternZ: 2.22, type: 'false' }, // Rib 10 -> costal arch
        { rx: 4.15, zF: 0.35, drop: 1.45, sternY: 0, sternX: 0, sternZ: 0, type: 'floating' },        // Rib 11
        { rx: 3.45, zF: -0.55, drop: 1.15, sternY: 0, sternX: 0, sternZ: 0, type: 'floating' },       // Rib 12
      ];

      this.ribPairs = [];
      for (let i = 0; i < 12; i++) {
        const sp = spineCoords[i];
        const spec = ribSpecs[i];
        const pairGroup = new THREE.Group();
        pairGroup.position.copy(sp); // True anatomical costovertebral pivot!

        [-1, 1].forEach((side) => {
          const yLow = sp.y - spec.drop;
          const toLocal = (wx, wy, wz) => new THREE.Vector3(wx - sp.x, wy - sp.y, wz - sp.z);

          if (spec.type === 'floating') {
            const bonePts = [
              toLocal(side * 0.38, sp.y, sp.z),
              toLocal(side * spec.rx * 0.55, sp.y - 0.18, sp.z - 0.32),
              toLocal(side * spec.rx * 0.96, sp.y - spec.drop * 0.55, -1.05),
              toLocal(side * spec.rx * 0.88, yLow, spec.zF),
            ];
            const boneCurve = new THREE.CatmullRomCurve3(bonePts);
            const boneGeo = new THREE.TubeGeometry(boneCurve, 20, 0.10, 8, false);
            boneGeo.scale(1, 1.32, 1);
            pairGroup.add(new THREE.Mesh(boneGeo, this.mats.bone));
          } else {
            const ccX = side * spec.rx * 0.68;
            const ccY = yLow + 0.08;
            const ccZ = spec.zF * 0.74;

            const bonePts = [
              toLocal(side * 0.38, sp.y, sp.z),
              toLocal(side * spec.rx * 0.48, sp.y - 0.12, sp.z - 0.38),
              toLocal(side * spec.rx, (sp.y + yLow) * 0.52, -0.35),
              toLocal(side * spec.rx * 0.90, yLow, spec.zF * 0.38),
              toLocal(ccX, ccY, ccZ),
            ];
            const boneCurve = new THREE.CatmullRomCurve3(bonePts);
            const boneGeo = new THREE.TubeGeometry(boneCurve, 24, 0.11, 8, false);
            boneGeo.scale(1, 1.35, 1);
            pairGroup.add(new THREE.Mesh(boneGeo, this.mats.bone));

            const cartPts = [
              toLocal(ccX, ccY, ccZ),
              toLocal(
                side * (spec.sternX + (Math.abs(ccX) - spec.sternX) * 0.45),
                (ccY + spec.sternY) * 0.5 - (spec.type === 'false' ? 0.16 : 0.03),
                (ccZ + spec.sternZ) * 0.52
              ),
              toLocal(side * spec.sternX, spec.sternY, spec.sternZ),
            ];
            if (spec.type === 'false') {
              cartPts.push(toLocal(side * 0.24, 0.38, 2.82));
            }
            const cartCurve = new THREE.CatmullRomCurve3(cartPts);
            const cartGeo = new THREE.TubeGeometry(cartCurve, 14, 0.10, 8, false);
            pairGroup.add(new THREE.Mesh(cartGeo, this.mats.costalCartilage));
          }
        });

        this.ribPairs.push(pairGroup);
        this.layers.ribcage.add(pairGroup);
      }

      // Pneumothorax breach marker on anatomical RIGHT chest wall (viewer's left: x = -4.9)
      const breachGeo = new THREE.RingGeometry(0.24, 0.42, 20);
      const breachMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
      this.breachMarker = new THREE.Mesh(breachGeo, breachMat);
      this.breachMarker.position.set(-4.95, 0.6, 0.8);
      this.breachMarker.rotation.y = Math.PI / 2;
      this.breachMarker.visible = false;
      this.layers.ribcage.add(this.breachMarker);
    }

    buildAirflowParticles() {
      const airGeo = new THREE.SphereGeometry(0.085, 8, 8);
      for (let i = 0; i < 14; i++) {
        const ap = new THREE.Mesh(airGeo, this.mats.airIn);
        ap.position.set((rand() - 0.5) * 0.28, 2.5 + (i / 14) * 3.2, -0.45 + (rand() - 0.5) * 0.28);
        this.airParticles.push(ap);
        this.layers.airflow.add(ap);
      }
    }

    bindEvents() {
      const dom = this.renderer.domElement;

      breathBtn.addEventListener('click', () => {
        this.breathing = !this.breathing;
        if (this.breathing) {
          this.manualCycle = null;
          breathCycleVal.textContent = '自動播放中';
        }
        breathBtn.classList.toggle('active', this.breathing);
        breathBtn.textContent = this.breathing ? '🌬️ 呼吸動畫：開' : '🌬️ 呼吸動畫：關';
        if (!this.breathing && this.manualCycle === null) breathHud.textContent = '呼吸動畫已暫停';
      });

      modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.breathMode = btn.dataset.mode;
          modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
          if (this.breathMode === 'chest') {
            inhaleDesc.textContent = '肋骨大幅上提外擴（橫膈微動）→ 胸圍擴張吸氣';
            exhaleDesc.textContent = '肋骨下沉回落（橫膈微動）→ 胸腔縮小呼氣';
          } else if (this.breathMode === 'abdominal') {
            inhaleDesc.textContent = '橫膈大幅下降變平（肋骨微動）→ 肺向下伸展吸氣';
            exhaleDesc.textContent = '橫膈舒張拱起（肋骨微動）→ 肺回彈呼氣';
          } else {
            inhaleDesc.textContent = '肋骨上提外擴＋橫膈下降 → 胸腔變大、負壓進氣';
            exhaleDesc.textContent = '肋骨回落＋橫膈拱起 → 胸腔變小、氣體排出';
          }
        });
      });

      breathCycleSlider.addEventListener('input', () => {
        this.breathing = false;
        this.manualCycle = Number(breathCycleSlider.value) / 100;
        breathBtn.classList.remove('active');
        breathBtn.textContent = '🌬️ 呼吸動畫：關';
        breathCycleVal.textContent = `${breathCycleSlider.value}% (${this.manualCycle >= 0.5 ? '吸氣狀態' : '呼氣狀態'})`;
      });

      ribBtn.addEventListener('click', () => {
        const next = !this.layers.ribcage.visible;
        this.layers.ribcage.visible = next;
        ribBtn.classList.toggle('active', next);
        ribBtn.textContent = next ? '🦴 胸廓骨骼：開' : '🦴 胸廓骨骼：關';
        this.syncLegendBtn('ribcage', next);
      });

      lobeBtn.addEventListener('click', () => {
        const next = !this.layers.lobes.visible;
        this.layers.lobes.visible = next;
        lobeBtn.classList.toggle('active', next);
        lobeBtn.textContent = next ? '🫁 肺實質外膜：開' : '🫁 肺實質外膜：關';
        this.syncLegendBtn('lobes', next);
      });

      pneumoBtn.addEventListener('click', () => {
        this.pneumothorax = !this.pneumothorax;
        pneumoBtn.classList.toggle('active', this.pneumothorax);
        pneumoBtn.textContent = this.pneumothorax ? '⚠️ 氣胸模擬：開（右肺塌陷）' : '⚠️ 氣胸模擬：關';
        if (this.breachMarker) this.breachMarker.visible = this.pneumothorax;
        physNote.innerHTML = this.pneumothorax
          ? '<strong style="color:#fca5a5">右側胸壁（畫面左方）破口進氣</strong>：胸膜腔負壓消失，右肺三葉連同支氣管與肺泡向肺門回縮塌陷！'
          : '解剖正面視角：畫面左側為<strong>右肺（三葉、較寬短）</strong>，畫面右側為<strong>左肺（二葉、具心切跡）</strong>。含 T1–T12 胸椎、12 對肋骨、胸骨三部與鎖骨。';
      });

      zoomInBtn.addEventListener('click', () => {
        this.camera.position.z = Math.max(8, this.camera.position.z * 0.86);
      });

      zoomOutBtn.addEventListener('click', () => {
        this.camera.position.z = Math.min(34, this.camera.position.z * 1.15);
      });

      resetBtn.addEventListener('click', () => {
        this.camera.position.set(0, 0.3, 21.5);
        this.rootGroup.rotation.set(0.1, 0, 0);
      });

      breathRateSlider.addEventListener('input', () => {
        this.breathsPerMin = Number(breathRateSlider.value);
        breathRateVal.textContent = `${this.breathsPerMin} 次/分`;
      });

      legendBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.layer;
          if (!this.layers[key]) return;
          const next = !this.layers[key].visible;
          this.layers[key].visible = next;
          btn.classList.toggle('active', next);
          if (key === 'ribcage') {
            ribBtn.classList.toggle('active', next);
            ribBtn.textContent = next ? '🦴 胸廓骨骼：開' : '🦴 胸廓骨骼：關';
          } else if (key === 'lobes') {
            lobeBtn.classList.toggle('active', next);
            lobeBtn.textContent = next ? '🫁 肺實質外膜：開' : '🫁 肺實質外膜：關';
          }
        });
      });

      dom.addEventListener('pointerdown', (e) => {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        dom.setPointerCapture(e.pointerId);
        if (this.pointers.size === 2) {
          const pts = Array.from(this.pointers.values());
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      });

      dom.addEventListener('pointermove', (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        const prev = this.pointers.get(e.pointerId);
        const cur = { x: e.clientX, y: e.clientY };
        this.pointers.set(e.pointerId, cur);

        if (this.pointers.size === 1) {
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          this.rootGroup.rotation.y += dx * 0.009;
          this.rootGroup.rotation.x = Math.max(-1.2, Math.min(1.2, this.rootGroup.rotation.x + dy * 0.009));
        } else if (this.pointers.size === 2) {
          const pts = Array.from(this.pointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist > 0) {
            this.camera.position.z = Math.max(8, Math.min(34, this.camera.position.z * (this.lastPinchDist / dist)));
          }
          this.lastPinchDist = dist;
        }
      });

      const release = (e) => {
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2) this.lastPinchDist = 0;
      };
      dom.addEventListener('pointerup', release);
      dom.addEventListener('pointercancel', release);

      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.camera.position.z = Math.max(8, Math.min(34, this.camera.position.z * (e.deltaY > 0 ? 1.1 : 0.9)));
      }, { passive: false });

      window.addEventListener('resize', () => this.onWindowResize());
      window.addEventListener('beforeunload', () => {
        if (this.rafId) cancelAnimationFrame(this.rafId);
        this.renderer.dispose();
      });
    }

    syncLegendBtn(key, state) {
      legendBtns.forEach((b) => {
        if (b.dataset.layer === key) b.classList.toggle('active', state);
      });
    }

    animate(ts) {
      this.rafId = requestAnimationFrame((t) => this.animate(t));
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;

      const targetCollapse = this.pneumothorax ? 1 : 0;
      this.rightCollapse += (targetCollapse - this.rightCollapse) * Math.min(1, dt * 6);

      const cycle = this.manualCycle !== null
        ? this.manualCycle
        : (this.breathing ? (Math.sin(this.breathPhase) + 1) * 0.5 : 0.35);

      const modeFactors = {
        normal: { rib: 0.78, dia: 0.78, label: '混合呼吸' },
        chest: { rib: 1.15, dia: 0.18, label: '胸式呼吸' },
        abdominal: { rib: 0.16, dia: 1.25, label: '腹式呼吸' },
      }[this.breathMode];

      if (this.breathing) {
        this.breathPhase += dt * (this.breathsPerMin / 60) * Math.PI * 2;
        const flowVel = Math.cos(this.breathPhase);
        const isInhaling = flowVel >= 0;

        breathCycleSlider.value = String(Math.round(cycle * 100));
        inhaleCard.classList.toggle('active', isInhaling);
        exhaleCard.classList.toggle('active', !isInhaling);

        breathHud.textContent = this.pneumothorax
          ? (isInhaling ? `⚠️ 右肺氣胸塌陷｜${modeFactors.label}吸氣` : `⚠️ 右肺氣胸塌陷｜${modeFactors.label}呼氣`)
          : (isInhaling ? `${modeFactors.label}・吸氣中` : `${modeFactors.label}・呼氣中`);

        const pressure = 760 - flowVel * 2.2;
        const volume = Math.round((this.pneumothorax ? 260 : 500) * cycle);
        if (pressureVal) pressureVal.textContent = `${pressure.toFixed(1)} mmHg`;
        if (volumeVal) volumeVal.textContent = `${volume} mL`;

        this.airParticles.forEach((ap) => {
          ap.material = isInhaling ? this.mats.airIn : this.mats.airOut;
          ap.position.y -= flowVel * dt * 4.5;
          if (ap.position.y < 2.4) ap.position.y = 5.6;
          if (ap.position.y > 5.6) ap.position.y = 2.4;
        });
      } else if (this.manualCycle !== null) {
        const isInhaling = cycle >= 0.5;
        inhaleCard.classList.toggle('active', isInhaling);
        exhaleCard.classList.toggle('active', !isInhaling);
        breathHud.textContent = `${modeFactors.label}・手動檢視 (${Math.round(cycle * 100)}%)`;
        if (pressureVal) pressureVal.textContent = `${(760 - (cycle - 0.5) * 3.2).toFixed(1)} mmHg`;
        if (volumeVal) volumeVal.textContent = `${Math.round((this.pneumothorax ? 260 : 500) * cycle)} mL`;
      }

      // Left lung expansion (lateral/AP scaled by rib, inferior stretch scaled by diaphragm!)
      const lScaleXZ = 0.96 + cycle * 0.08 * modeFactors.rib;
      const lScaleY = 0.96 + cycle * 0.095 * modeFactors.dia;
      const lDropY = this.leftHilum.y - cycle * 0.16 * modeFactors.dia;
      [this.leftLobePivot, this.leftBronchiPivot, this.leftAlveoliPivot].forEach((p) => {
        p.position.y = lDropY;
        p.scale.set(lScaleXZ, lScaleY, lScaleXZ);
      });

      // Right lung: either breathes normally OR collapses toward right hilum in pneumothorax!
      const rBreathXZ = 0.96 + cycle * 0.08 * modeFactors.rib * (1 - this.rightCollapse);
      const rBreathY = 0.96 + cycle * 0.095 * modeFactors.dia * (1 - this.rightCollapse);
      const rDropY = this.rightHilum.y - cycle * 0.16 * modeFactors.dia * (1 - this.rightCollapse);
      const collapseFactor = 1 - this.rightCollapse * 0.48;
      [this.rightLobePivot, this.rightBronchiPivot, this.rightAlveoliPivot].forEach((p) => {
        p.position.y = rDropY;
        p.scale.set(rBreathXZ * collapseFactor, rBreathY * collapseFactor, rBreathXZ * collapseFactor);
      });

      // Ribcage pump-handle & bucket-handle motion scaled by modeFactors.rib!
      this.ribPairs.forEach((pair, i) => {
        const f = i / 11;
        pair.rotation.x = -cycle * 0.045 * modeFactors.rib * (0.7 + f * 0.3);
        pair.scale.set(1 + cycle * 0.045 * modeFactors.rib, 1, 1 + cycle * 0.038 * modeFactors.rib);
      });
      if (this.sternumGroup) {
        this.sternumGroup.position.y = cycle * 0.24 * modeFactors.rib;
        this.sternumGroup.position.z = cycle * 0.22 * modeFactors.rib;
      }

      // Diaphragm central domes contract downward scaled by modeFactors.dia!
      if (this.diaphragmGeo) {
        const pos = this.diaphragmGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const radNorm = Math.min(1, Math.hypot(x / 4.65, (z + 0.15) / 2.85));
          const centerWeight = Math.cos(radNorm * Math.PI * 0.5);
          pos.setY(i, this.diaphragmBaseY[i] - cycle * 0.72 * modeFactors.dia * centerWeight);
        }
        pos.needsUpdate = true;
      }

      this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
      this.width = container.clientWidth || 640;
      this.height = container.clientHeight || 500;
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new AnatomicalThorax();
  });
})();
