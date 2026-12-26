/**
 * Taiwan 3D Topography & Bathymetry Visualizer
 * Landmarks Module - 3D Projected Screen Labels & Camera Navigation
 */

class LandmarkManager {
  constructor(scene, camera, renderer, terrainManager, controls) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.terrain = terrainManager;
    this.controls = controls;

    this.landmarks = [];
    this.pinElements = [];
    this.container = document.getElementById('landmark-labels-container');
    this.listContainer = document.getElementById('landmark-list-container');
    this.isVisible = true;
    this.activeFilter = 'all';
    // Video-mode label control (null = normal interactive behaviour)
    this.videoLabelIds = null; // null | 'none' | 'all' | [landmarkIds]
    this.labelOpacity = 1; // number or { landmarkId: opacity }
    this.safeBottom = 0; // px reserved at bottom (subtitle safe area)

    // Camera fly-to animation state
    this.isFlying = false;
    this.flyStartTime = 0;
    this.flyDuration = 1200; // ms
    this.camStartPos = new THREE.Vector3();
    this.camEndPos = new THREE.Vector3();
    this.targetStartPos = new THREE.Vector3();
    this.targetEndPos = new THREE.Vector3();

    this.initFilterEvents();
  }

  setLandmarks(landmarksList) {
    this.landmarks = landmarksList || [];
    this.buildLandmarkPins();
    this.buildLandmarkList();
  }

  buildLandmarkPins() {
    this.container.innerHTML = '';
    this.pinElements = [];

    this.landmarks.forEach(lm => {
      const pin = document.createElement('div');
      pin.className = `landmark-3d-pin category-${lm.type}`;
      pin.dataset.id = lm.id;

      const altDisplay = (lm.elevation >= 0) ? `+${lm.elevation}m` : `${lm.elevation}m`;

      pin.innerHTML = `
        <div class="pin-bubble">
          <strong>${lm.name}</strong>
          <span>${altDisplay}</span>
        </div>
        <div class="pin-dot"></div>
        <div class="pin-ripple"></div>
      `;

      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        this.flyToLandmark(lm);
      });

      this.container.appendChild(pin);
      this.pinElements.push({ element: pin, data: lm });
    });
  }

  buildLandmarkList() {
    if (!this.listContainer) return;
    this.listContainer.innerHTML = '';

    const filtered = (this.activeFilter === 'all')
      ? this.landmarks
      : this.landmarks.filter(lm => {
          if (this.activeFilter === 'city') return lm.type === 'city' || lm.type === 'basin';
          if (this.activeFilter === 'canyon') return lm.type === 'canyon' || lm.type === 'ridge';
          return lm.type === this.activeFilter;
        });

    filtered.forEach(lm => {
      const card = document.createElement('div');
      card.className = 'landmark-card';
      card.dataset.id = lm.id;

      const altDisplay = (lm.elevation >= 0) ? `+${lm.elevation}m` : `${lm.elevation}m`;
      const altColorClass = (lm.elevation >= 0) ? 'text-green' : 'text-blue';

      card.innerHTML = `
        <div class="lm-main">
          <span class="lm-name">${lm.name}</span>
          <span class="lm-en">${lm.name_en}</span>
        </div>
        <span class="lm-alt ${altColorClass}">${altDisplay}</span>
      `;

      card.addEventListener('click', () => {
        this.flyToLandmark(lm);
        // Highlight active card
        document.querySelectorAll('.landmark-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
      });

      this.listContainer.appendChild(card);
    });
  }

  initFilterEvents() {
    const filterBtns = document.querySelectorAll('.landmark-categories .chip');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeFilter = btn.dataset.filter;
        this.buildLandmarkList();
        this.updateFilterVisibility();
      });
    });

    document.getElementById('toggle-landmarks')?.addEventListener('change', (e) => {
      this.setVisible(e.target.checked);
    });
  }

  updateFilterVisibility() {
    this.pinElements.forEach(({ element, data }) => {
      let match = (this.activeFilter === 'all' || data.type === this.activeFilter);
      if (this.activeFilter === 'city' && (data.type === 'city' || data.type === 'basin')) match = true;
      if (this.activeFilter === 'canyon' && (data.type === 'canyon' || data.type === 'ridge')) match = true;
      element.style.display = (match && this.isVisible) ? 'flex' : 'none';
    });
  }

  setVisible(visible) {
    this.isVisible = visible;
    this.container.style.display = visible ? 'block' : 'none';
  }

  /**
   * Video mode: show only the specified landmark labels.
   * labels: 'none' | 'all' | array of landmark ids.
   * opacity: number, or { landmarkId: opacity } for crossfades.
   */
  setVideoLabels(labels, opacity, safeBottom) {
    this.videoLabelIds = labels;
    if (opacity !== undefined) this.labelOpacity = opacity;
    if (safeBottom !== undefined) this.safeBottom = safeBottom;
    this.isVisible = labels !== 'none';
    this.container.style.display = this.isVisible ? 'block' : 'none';
  }

  labelOpacityFor(id) {
    if (typeof this.labelOpacity === 'number') return this.labelOpacity;
    if (this.labelOpacity && typeof this.labelOpacity === 'object') {
      const v = this.labelOpacity[id];
      return (typeof v === 'number') ? v : 1;
    }
    return 1;
  }

  flyToLandmark(lm) {
    const uv = this.terrain.latLonToUV(lm.lat, lm.lon);
    const target = this.terrain.uvToWorld(uv.u, uv.v, lm.elevation);

    // Camera offset positioning relative to landmark
    let camOffset;
    if (lm.type === 'mountain') {
      camOffset = new THREE.Vector3(-25, 18, 30);
    } else if (lm.type === 'trench') {
      camOffset = new THREE.Vector3(20, 35, 40);
    } else if (lm.type === 'canyon' || lm.type === 'ridge') {
      camOffset = new THREE.Vector3(-18, 30, 34);
    } else {
      camOffset = new THREE.Vector3(0, 30, 35);
    }

    const camPos = target.clone().add(camOffset);

    // Initiate smooth tween
    this.camStartPos.copy(this.camera.position);
    this.camEndPos.copy(camPos);
    this.targetStartPos.copy(this.controls.target);
    this.targetEndPos.copy(target);

    this.flyStartTime = performance.now();
    this.isFlying = true;

    // Show educational toast
    const banner = document.getElementById('toast-banner');
    const msgEl = document.getElementById('toast-message');
    if (banner && msgEl) {
      msgEl.innerHTML = `<strong>${lm.name}</strong> (${lm.elevation}m)：${lm.desc}`;
      banner.classList.remove('hidden');
    }
  }

  update(now) {
    // 1. Handle Camera Flight Animation
    if (this.isFlying) {
      const elapsed = now - this.flyStartTime;
      const progress = Math.min(1.0, elapsed / this.flyDuration);
      // EaseInOutCubic
      const ease = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      this.camera.position.lerpVectors(this.camStartPos, this.camEndPos, ease);
      this.controls.target.lerpVectors(this.targetStartPos, this.targetEndPos, ease);

      if (progress >= 1.0) {
        this.isFlying = false;
      }
    }

    // 2. Project 3D World Positions to Screen Pixels for DOM Pins
    if (!this.isVisible) return;

    const viewW = this.renderer.domElement.clientWidth || window.innerWidth;
    const viewH = this.renderer.domElement.clientHeight || window.innerHeight;
    const widthHalf = viewW / 2;
    const heightHalf = viewH / 2;
    const tempVec = new THREE.Vector3();
    const videoMode = this.videoLabelIds !== null;

    const camDist = this.camera.position.distanceTo(this.controls.target);
    const placed = [];
    this.pinElements.forEach(({ element, data }) => {
      if (videoMode) {
        const show = this.videoLabelIds === 'all' ||
          (Array.isArray(this.videoLabelIds) && this.videoLabelIds.includes(data.id));
        if (!show) {
          element.style.display = 'none';
          return;
        }
      } else {
        // Canyon/ridge pins only when zoomed in (or explicitly filtered),
        // otherwise the overview gets crowded.
        if (this.activeFilter === 'all' &&
            (data.type === 'canyon' || data.type === 'ridge') && camDist > 95) {
          element.style.display = 'none';
          return;
        }
        if (this.activeFilter !== 'all' && data.type !== this.activeFilter &&
            !(this.activeFilter === 'canyon' && data.type === 'ridge') &&
            !(this.activeFilter === 'city' && data.type === 'basin')) {
          element.style.display = 'none';
          return;
        }
      }

      const uv = this.terrain.latLonToUV(data.lat, data.lon);
      const worldPos = this.terrain.uvToWorld(uv.u, uv.v, data.elevation);
      tempVec.copy(worldPos);
      tempVec.y += 1.2; // slightly above terrain surface
      tempVec.project(this.camera);

      if (tempVec.z > 1.0) {
        element.style.display = 'none';
        return;
      }

      let x = (tempVec.x * widthHalf) + widthHalf;
      let y = -(tempVec.y * heightHalf) + heightHalf;

      if (x < -60 || x > viewW + 60 || y < -60 || y > viewH + 60) {
        element.style.display = 'none';
        return;
      }

      if (videoMode) {
        // Keep the whole pin inside the frame and out of the subtitle
        // safe area at the bottom.
        const halfW = Math.max(60, element.offsetWidth / 2 + 6);
        x = Math.max(halfW, Math.min(viewW - halfW, x));
        y = Math.max(56, Math.min(viewH - this.safeBottom - 8, y));
      }

      element.style.display = 'flex';
      element.style.opacity = videoMode ? this.labelOpacityFor(data.id) : '';
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      if (videoMode) placed.push({ element, x, y });
    });

    // Simple de-overlap for the small specified label sets used in video:
    // nudge colliding pins upward until their bubbles clear each other.
    if (videoMode && placed.length > 1) {
      placed.sort((a, b) => a.y - b.y);
      for (let i = 1; i < placed.length; i++) {
        for (let j = 0; j < i; j++) {
          const a = placed[j];
          const b = placed[i];
          const minDx = (a.element.offsetWidth + b.element.offsetWidth) / 2 + 8;
          const minDy = Math.max(a.element.offsetHeight, b.element.offsetHeight) + 6;
          if (Math.abs(b.x - a.x) < minDx && Math.abs(b.y - a.y) < minDy) {
            b.y = Math.max(56, a.y - minDy);
            b.element.style.top = `${b.y}px`;
          }
        }
      }
    }
  }
}
