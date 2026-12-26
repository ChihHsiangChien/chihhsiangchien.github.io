/**
 * Sea Lab video mode: deterministic parameter control for screenshots
 * and frame-by-frame video capture.
 *
 * Clean mode is enabled with ?video=1 (optional &w=1920&h=1080
 * &safeBottom=90). The window.__seaLab API is available in both modes;
 * see docs/VIDEO_MODE.md for the full reference.
 */
(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const isVideo = params.get('video') === '1';
  const clampInt = (v, lo, hi, dflt) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
  };
  const config = {
    video: isVideo,
    width: clampInt(params.get('w'), 320, 7680, 1920),
    height: clampInt(params.get('h'), 240, 4320, 1080),
    safeBottom: clampInt(params.get('safeBottom'), 0, 600, 90),
    // Supersampling factor for final renders (ss=2 renders 3840x2160
    // backing store for a 1920x1080 frame; downscale after capture).
    supersample: Math.max(1, Math.min(3, parseFloat(params.get('ss')) || 1))
  };
  window.__seaLabConfig = config;

  if (isVideo) {
    document.documentElement.classList.add('video-mode');
    document.documentElement.style.setProperty('--video-w', config.width + 'px');
    document.documentElement.style.setProperty('--video-h', config.height + 'px');
    document.documentElement.style.setProperty('--safe-bottom', config.safeBottom + 'px');
    const applyBodyClass = () => document.body && document.body.classList.add('video-mode');
    if (document.body) applyBodyClass();
    else document.addEventListener('DOMContentLoaded', applyBodyClass);
  }

  const THEMES = { hypsometric: 0, natural: 1, scifi: 2, hillshade: 3 };
  // Smootherstep (quintic): velocity AND acceleration are zero at both
  // ends, so chained keyframe moves have no acceleration jump at the
  // joins (easeInOutCubic only zeroes velocity).
  const easeInOutCubic = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpAngle = (a, b, t) => {
    let d = ((b - a + 540) % 360) - 180;
    return a + d * t;
  };
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

  class SeaLab {
    constructor() {
      this.app = null;
      this.config = config;
      this.safeBottom = config.safeBottom;
      this.cameraSpec = null; // last setCamera spec, re-applied on exaggeration change
      this.labelsSpec = isVideo ? 'none' : 'all';
      this.labelOpacity = 1;
      this.dataCard = null;
      this.overlay = null;
      this.timeline = null;
      this.currentTime = 0;
      this._renderSuspended = 0;
      this._readyResolve = null;
      this._readyReject = null;
      this.ready = new Promise((resolve, reject) => {
        this._readyResolve = resolve;
        this._readyReject = reject;
      });
      // Avoid unhandled rejection noise if nobody awaits ready.
      this.ready.catch(() => {});
    }

    _fail(err) {
      if (this._readyReject) this._readyReject(err);
    }

    async _attach(app) {
      this.app = app;
      if (config.video) {
        app.controls.enableDamping = false;
        app.controls.enabled = false;
        if (app.water) {
          app.water.toggleAnimation(false);
          app.water.isLerping = false;
        }
        if (app.landmarks) {
          app.landmarks.isFlying = false;
          app.landmarks.setVideoLabels('none', 1, this.safeBottom);
        }
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.style.display = 'none';
      }
      this._ensureDom();
      this.renderFrame(0);
      try { await document.fonts.ready; } catch (e) { /* fonts API optional */ }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      this.renderFrame(this.currentTime);
      if (this._readyResolve) this._readyResolve(this.getState());
    }

    _ensureDom() {
      if (!document.getElementById('sea-lab-data-card')) {
        const card = document.createElement('div');
        card.id = 'sea-lab-data-card';
        card.className = 'sea-lab-data-card hidden';
        document.getElementById('canvas-wrapper').appendChild(card);
      }
      if (!document.getElementById('sea-lab-overlay')) {
        const wrap = document.createElement('div');
        wrap.id = 'sea-lab-overlay';
        wrap.innerHTML = '<svg id="sea-lab-overlay-svg" xmlns="http://www.w3.org/2000/svg"></svg>' +
          '<div id="sea-lab-overlay-points"></div>';
        document.getElementById('canvas-wrapper').appendChild(wrap);
      }
    }

    _requireApp() {
      if (!this.app) throw new Error('__seaLab 尚未就緒，請先 await __seaLab.ready');
      return this.app;
    }

    // ---------------------------------------------------------------- state
    /**
     * Apply a state object. Backward compatible: calls without
     * `dataset` (or with the current dataset) are synchronous and
     * return getState(). A call that changes dataset loads the other
     * DEM asynchronously and returns a Promise<getState>; await it.
     */
    setState(state) {
      const app = this._requireApp();
      if (!state || typeof state !== 'object') return this.getState();
      if (state.dataset !== undefined) {
        if (state.dataset !== 'taiwan' && state.dataset !== 'region') {
          throw new Error('dataset 必須是 taiwan 或 region');
        }
        const rest = Object.assign({}, state);
        delete rest.dataset;
        if (state.dataset !== app.terrain.dataset) {
          return this.setDataset(state.dataset).then(() => this.setState(rest));
        }
        state = rest;
      }

      if (isNum(state.safeBottom)) {
        this.safeBottom = Math.max(0, state.safeBottom);
        document.documentElement.style.setProperty('--safe-bottom', this.safeBottom + 'px');
        if (app.landmarks) app.landmarks.safeBottom = this.safeBottom;
      }
      if (state.controls !== undefined) app.controls.enabled = !!state.controls;
      if (state.compass !== undefined) {
        document.body.classList.toggle('sea-lab-show-compass', !!state.compass);
      }
      if (state.attribution !== undefined) {
        document.body.classList.toggle('sea-lab-show-attribution', !!state.attribution);
      }

      if (state.floodMode !== undefined) {
        app.water.setFloodMode(state.floodMode === 'bathtub' ? 'bathtub' : 'connected');
        const mode = app.water.floodMode;
        const btnConn = document.getElementById('btn-flood-connected');
        const btnBath = document.getElementById('btn-flood-bathtub');
        const badge = document.getElementById('flood-mode-badge');
        if (btnConn) btnConn.classList.toggle('active', mode === 'connected');
        if (btnBath) btnBath.classList.toggle('active', mode === 'bathtub');
        if (badge) badge.textContent = mode === 'connected' ? '連通淹水' : '浴缸模型';
      }

      if (isNum(state.waterLevel)) {
        app.water.toggleAnimation(false);
        app.water.setWaterLevel(state.waterLevel, false); // immediate, no lerp
      }
      if (state.waterVisible !== undefined) app.water.setVisible(!!state.waterVisible);

      if (isNum(state.exaggeration)) {
        const num = Math.max(1, Math.min(30, state.exaggeration));
        app.terrain.setExaggeration(num);
        app.water.updateMeshPosition();
        if (app.profile) app.profile.setExaggeration(num);
        const str = num.toFixed(1) + 'x';
        ['header-exag-val', 'onscreen-exag-val', 'hud-coord-exag', 'exaggeration-display']
          .forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = str; });
        const slider = document.getElementById('slider-exaggeration');
        if (slider) slider.value = num;
        document.querySelectorAll('.preset-chips .chip').forEach((chip) => {
          chip.classList.toggle('active', parseFloat(chip.dataset.exag) === num);
        });
        if (this.cameraSpec) this.setCamera(this.cameraSpec);
      }

      if (state.theme !== undefined) {
        const themeId = typeof state.theme === 'string'
          ? (THEMES[state.theme] !== undefined ? THEMES[state.theme] : parseInt(state.theme, 10))
          : state.theme;
        if (Number.isFinite(themeId)) {
          app.terrain.setTheme(themeId);
          document.querySelectorAll('.theme-card').forEach((card) => {
            card.classList.toggle('active', parseInt(card.dataset.theme, 10) === themeId);
          });
        }
      }

      if (state.contours && typeof state.contours === 'object') {
        const c = state.contours;
        const on = c.on !== undefined ? !!c.on : app.terrain.contourEnabled;
        const interval = isNum(c.interval) ? c.interval : app.terrain.contourInterval;
        const opacity = isNum(c.opacity) ? c.opacity : app.terrain.contourOpacity;
        app.terrain.setContours(on, interval, opacity);
        const toggle = document.getElementById('toggle-contours');
        const sel = document.getElementById('select-contour-interval');
        const op = document.getElementById('slider-contour-opacity');
        const opts = document.getElementById('contour-options');
        if (toggle) toggle.checked = on;
        if (sel) sel.value = String(interval);
        if (op) op.value = opacity;
        if (opts) opts.style.display = on ? 'flex' : 'none';
      }

      if (isNum(state.sunAzimuth)) {
        app.terrain.setSunAngle(state.sunAzimuth);
        if (app.water.waterMaterial) {
          app.water.waterMaterial.uniforms.uSunDirection.value =
            app.terrain.computeSunDirection();
        }
        const slider = document.getElementById('slider-sun-angle');
        const disp = document.getElementById('sun-angle-display');
        if (slider) slider.value = state.sunAzimuth;
        if (disp) disp.textContent = Math.round(state.sunAzimuth) + '°';
      }

      if (state.labels !== undefined || state.labelOpacity !== undefined) {
        if (state.labels !== undefined) this.labelsSpec = state.labels;
        if (state.labelOpacity !== undefined) this.labelOpacity = state.labelOpacity;
        if (app.landmarks) {
          app.landmarks.setVideoLabels(this.labelsSpec, this.labelOpacity, this.safeBottom);
        }
      }

      if (state.dataCard !== undefined) this.setDataCard(state.dataCard);
      if (state.overlay !== undefined) this.setOverlay(state.overlay);
      if (state.profile !== undefined) this.setProfile(state.profile);

      this.renderFrame(this.currentTime);
      return this.getState();
    }

    /**
     * Switch dataset ('taiwan' 280 m | 'region' ~728 m). Async because
     * the other DEM may need downloading; resolves to getState().
     * Camera: resets to the dataset overview, unless a camera spec was
     * set earlier, in which case the same lon/lat view is kept with
     * distance rescaled to the same kilometres. Pass
     * { resetCamera: true } to force the overview.
     */
    async setDataset(name, options = {}) {
      const app = this._requireApp();
      if (name !== 'taiwan' && name !== 'region') {
        throw new Error('dataset 必須是 taiwan 或 region');
      }
      if (name === app.terrain.dataset) return this.getState();
      const oldMetersPerUnit = app.terrain.metersPerUnit;
      const keepCamera = options.resetCamera !== true && !!this.cameraSpec;
      await app.switchDataset(name, { resetCamera: !keepCamera });
      if (keepCamera && this.cameraSpec) {
        const spec = Object.assign({}, this.cameraSpec);
        spec.distance = spec.distance * oldMetersPerUnit / app.terrain.metersPerUnit;
        this.setCamera(spec);
      }
      if (app.landmarks) {
        app.landmarks.setVideoLabels(this.labelsSpec, this.labelOpacity, this.safeBottom);
      }
      this.renderFrame(this.currentTime);
      return this.getState();
    }

    getState() {
      const app = this._requireApp();
      const stats = app.water.calculateEnvironmentalStats();
      return {
        videoMode: config.video,
        dataset: app.terrain.dataset,
        gridCellMeters: app.terrain.meta ? app.terrain.meta.gridCellMeters : null,
        bounds: app.terrain.meta ? app.terrain.meta.bounds : null,
        width: app.renderer.domElement.clientWidth,
        height: app.renderer.domElement.clientHeight,
        safeBottom: this.safeBottom,
        waterLevel: app.water.waterLevel,
        floodMode: app.water.floodMode,
        exaggeration: app.terrain.exaggeration,
        theme: app.terrain.theme,
        contours: {
          on: app.terrain.contourEnabled,
          interval: app.terrain.contourInterval,
          opacity: app.terrain.contourOpacity
        },
        sunAzimuth: app.terrain.sunAngle,
        labels: this.labelsSpec,
        labelOpacity: this.labelOpacity,
        dataCard: this.dataCard,
        camera: this.getCamera(),
        stats: {
          floodAreaKm2: stats.floodAreaKm2,
          floodPercent: stats.floodPercent,
          exposedKm2: stats.exposedKm2,
          landPercent: parseFloat(stats.landPercent),
          straitState: stats.straitState,
          taipeiState: stats.taipeiState
        }
      };
    }

    // --------------------------------------------------------------- camera
    /**
     * azimuthDeg: bearing of the CAMERA position relative to the target,
     * clockwise from north (0 = camera north of target looking south,
     * 90 = camera east looking west, 180 = camera south looking north).
     * elevationDeg: camera height angle above the horizon.
     * distance: world units (taiwan 1 unit ≈ 6.67 km, region ≈ 12.4 km);
     * distanceKm also accepted and converted per dataset.
     * Target height: fixed reference plane, NOT the terrain elevation at
     * lon/lat. Sampling terrain height made the camera bob up and down
     * like a plane in turbulence whenever the look-at point crossed
     * mountains (10x exaggeration: a 2,600 m ridge = ~3.9 world units of
     * target travel). Default targetElevMeters = 0 (sea level); pass
     * targetElevMeters for a constant offset in metres (scaled by
     * exaggeration), or targetY for a constant world-unit height.
     */
    setCamera(spec) {
      const app = this._requireApp();
      if (!spec) return this.getCamera();
      const cur = this.getCamera();
      const lon = isNum(spec.lon) ? spec.lon : cur.lon;
      const lat = isNum(spec.lat) ? spec.lat : cur.lat;
      const azimuthDeg = isNum(spec.azimuthDeg) ? spec.azimuthDeg : cur.azimuthDeg;
      const elevationDeg = Math.max(2, Math.min(89,
        isNum(spec.elevationDeg) ? spec.elevationDeg : cur.elevationDeg));
      let distance = isNum(spec.distance) ? spec.distance : cur.distance;
      if (isNum(spec.distanceKm)) distance = spec.distanceKm * 1000 / app.terrain.metersPerUnit;
      distance = Math.max(8, Math.min(400, distance));
      const targetElevMeters = isNum(spec.targetElevMeters) ? spec.targetElevMeters
        : (this.cameraSpec && isNum(this.cameraSpec.targetElevMeters)
          ? this.cameraSpec.targetElevMeters : 0);
      const targetY = isNum(spec.targetY) ? spec.targetY
        : (this.cameraSpec && isNum(this.cameraSpec.targetY)
          ? this.cameraSpec.targetY : null);
      this.cameraSpec = { lon, lat, azimuthDeg, elevationDeg, distance, targetElevMeters, targetY };

      const uv = app.terrain.latLonToUV(lat, lon);
      const target = app.terrain.uvToWorld(uv.u, uv.v, targetElevMeters);
      if (targetY !== null) target.y = targetY;
      const az = THREE.MathUtils.degToRad(azimuthDeg);
      const el = THREE.MathUtils.degToRad(elevationDeg);
      const horiz = distance * Math.cos(el);
      // North is world -Z, east is world +X.
      const pos = new THREE.Vector3(
        target.x + horiz * Math.sin(az),
        target.y + distance * Math.sin(el),
        target.z - horiz * Math.cos(az)
      );
      if (app.landmarks) app.landmarks.isFlying = false;
      app.controls.target.copy(target);
      app.camera.position.copy(pos);
      app.camera.lookAt(target);
      this.renderFrame(this.currentTime);
      return this.getCamera();
    }

    getCamera() {
      const app = this._requireApp();
      const target = app.controls.target;
      const offset = app.camera.position.clone().sub(target);
      const distance = offset.length();
      const azimuthDeg = (THREE.MathUtils.radToDeg(Math.atan2(offset.x, -offset.z)) + 360) % 360;
      const elevationDeg = THREE.MathUtils.radToDeg(Math.asin(
        distance > 0 ? offset.y / distance : 0));
      const uv = app.terrain.worldToUV(target.x, target.z);
      const ll = app.terrain.uvToLatLon(uv.u, uv.v);
      return {
        lon: ll.lon, lat: ll.lat, azimuthDeg, elevationDeg,
        distance, distanceKm: distance * app.terrain.metersPerUnit / 1000,
        targetY: target.y, cameraY: app.camera.position.y
      };
    }

    // -------------------------------------------------------------- profile
    setProfile(spec) {
      const app = this._requireApp();
      if (!spec) {
        // null clears markers and panel entirely.
        if (app.profile) app.profile.closePanel();
        this.renderFrame(this.currentTime);
        return null;
      }
      if (spec.show === false && !spec.a) {
        if (app.profile) app.profile.hidePanelOnly();
        this.renderFrame(this.currentTime);
        return null;
      }
      const info = app.profile.setProfileByCoords(spec.a, spec.b, spec.show !== false);
      this.renderFrame(this.currentTime);
      return info;
    }

    // ------------------------------------------------------------ data card
    setDataCard(card) {
      this._ensureDom();
      const el = document.getElementById('sea-lab-data-card');
      this.dataCard = card || null;
      if (!card) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return null;
      }
      el.innerHTML = '';
      if (card.title) {
        const h = document.createElement('div');
        h.className = 'sea-lab-card-title';
        h.textContent = card.title;
        el.appendChild(h);
      }
      const lines = card.lines || (card.text ? [card.text] : []);
      lines.forEach((line) => {
        const p = document.createElement('div');
        p.className = 'sea-lab-card-line';
        p.textContent = line;
        el.appendChild(p);
      });
      const pos = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
        .includes(card.position) ? card.position : 'top-left';
      el.className = 'sea-lab-data-card pos-' + pos;
      el.style.opacity = isNum(card.opacity) ? card.opacity : 1;
      return this.dataCard;
    }

    // -------------------------------------------------------------- overlay
    /**
     * Biogeography overlay layer (points / lines / arrows in lon-lat).
     * Points outside the current DEM bounds are reported and not drawn;
     * no fake terrain is rendered for out-of-range areas.
     */
    setOverlay(overlay) {
      this.overlay = overlay || null;
      const result = this._renderOverlay();
      this.renderFrame(this.currentTime);
      return result;
    }

    _project(lon, lat) {
      const app = this.app;
      const bounds = app.terrain.meta.bounds;
      const inside = lon >= bounds.west && lon <= bounds.east &&
                     lat >= bounds.south && lat <= bounds.north;
      const uv = app.terrain.latLonToUV(lat, lon);
      const world = app.terrain.uvToWorld(uv.u, uv.v);
      world.y += 1.0;
      const v = world.clone().project(app.camera);
      const w = app.renderer.domElement.clientWidth;
      const h = app.renderer.domElement.clientHeight;
      return {
        inside,
        behind: v.z > 1,
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h
      };
    }

    _renderOverlay() {
      this._ensureDom();
      const svg = document.getElementById('sea-lab-overlay-svg');
      const pointsEl = document.getElementById('sea-lab-overlay-points');
      const app = this.app;
      if (!app || !svg) return { drawn: 0, outOfBounds: [] };
      const w = app.renderer.domElement.clientWidth;
      const h = app.renderer.domElement.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);
      svg.innerHTML = '';
      pointsEl.innerHTML = '';
      const outOfBounds = [];
      let drawn = 0;
      if (!this.overlay) return { drawn, outOfBounds };
      const NS = 'http://www.w3.org/2000/svg';
      const opacity = isNum(this.overlay.opacity) ? this.overlay.opacity : 1;
      svg.style.opacity = opacity;
      pointsEl.style.opacity = opacity;

      const addLine = (pts, color, width, dash, arrow) => {
        const projected = pts.map(([lon, lat]) => this._project(lon, lat));
        if (projected.some((p) => p.behind)) return;
        const poly = document.createElementNS(NS, 'polyline');
        poly.setAttribute('points', projected.map((p) => `${p.x},${p.y}`).join(' '));
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', color || '#ffd166');
        poly.setAttribute('stroke-width', width || 3);
        poly.setAttribute('stroke-linejoin', 'round');
        poly.setAttribute('stroke-linecap', 'round');
        if (dash) poly.setAttribute('stroke-dasharray', dash);
        svg.appendChild(poly);
        drawn++;
        if (arrow && projected.length >= 2) {
          const a = projected[projected.length - 2];
          const b = projected[projected.length - 1];
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          const size = 14;
          const head = document.createElementNS(NS, 'polygon');
          const p1 = `${b.x},${b.y}`;
          const p2 = `${b.x - size * Math.cos(ang - 0.42)},${b.y - size * Math.sin(ang - 0.42)}`;
          const p3 = `${b.x - size * Math.cos(ang + 0.42)},${b.y - size * Math.sin(ang + 0.42)}`;
          head.setAttribute('points', `${p1} ${p2} ${p3}`);
          head.setAttribute('fill', color || '#ffd166');
          svg.appendChild(head);
        }
      };

      (this.overlay.lines || []).forEach((line) => {
        addLine(line.points || [], line.color, line.width, line.dash, false);
        if (line.label && line.points && line.points.length) {
          const mid = line.points[Math.floor(line.points.length / 2)];
          this._addOverlayLabel(pointsEl, mid[0], mid[1], line.label, line.color, outOfBounds);
        }
      });
      (this.overlay.arrows || []).forEach((arrow) => {
        addLine([[arrow.from.lon, arrow.from.lat], [arrow.to.lon, arrow.to.lat]],
          arrow.color, arrow.width, arrow.dash, true);
        if (arrow.label) {
          this._addOverlayLabel(pointsEl,
            (arrow.from.lon + arrow.to.lon) / 2,
            (arrow.from.lat + arrow.to.lat) / 2,
            arrow.label, arrow.color, outOfBounds);
        }
      });
      (this.overlay.points || []).forEach((pt) => {
        const p = this._project(pt.lon, pt.lat);
        if (!p.inside || p.behind) {
          outOfBounds.push({ lon: pt.lon, lat: pt.lat, label: pt.label || null });
          return;
        }
        const dot = document.createElement('div');
        dot.className = 'sea-lab-overlay-point';
        dot.style.left = p.x + 'px';
        dot.style.top = Math.min(p.y, h - this.safeBottom - 8) + 'px';
        if (pt.color) dot.style.background = pt.color;
        if (pt.r) { dot.style.width = pt.r * 2 + 'px'; dot.style.height = pt.r * 2 + 'px'; }
        if (pt.label) {
          const lab = document.createElement('span');
          lab.className = 'sea-lab-overlay-label';
          lab.textContent = pt.label;
          dot.appendChild(lab);
        }
        pointsEl.appendChild(dot);
        drawn++;
      });
      return { drawn, outOfBounds };
    }

    _addOverlayLabel(container, lon, lat, text, color, outOfBounds) {
      const p = this._project(lon, lat);
      if (!p.inside || p.behind) {
        outOfBounds.push({ lon, lat, label: text });
        return;
      }
      const h = this.app.renderer.domElement.clientHeight;
      const el = document.createElement('div');
      el.className = 'sea-lab-overlay-line-label';
      el.textContent = text;
      el.style.left = p.x + 'px';
      el.style.top = Math.min(p.y, h - this.safeBottom - 8) + 'px';
      if (color) el.style.borderColor = color;
      container.appendChild(el);
    }

    // ------------------------------------------------------------- timeline
    setTimeline(timeline) {
      const keyframes = Array.isArray(timeline) ? timeline : (timeline.keyframes || []);
      if (!keyframes.length) throw new Error('timeline 至少需要一個 keyframe');
      const sorted = keyframes.slice().sort((a, b) => a.t - b.t);
      // Precompute cumulative snapshots so partial keyframes inherit.
      let acc = { camera: {}, state: {} };
      this.timeline = sorted.map((kf) => {
        acc = {
          camera: Object.assign({}, acc.camera, kf.camera || {}),
          state: Object.assign({}, acc.state, kf.state || {}),
          profile: kf.profile !== undefined ? kf.profile : acc.profile,
          overlay: kf.overlay !== undefined ? kf.overlay : acc.overlay
        };
        if (kf.labels !== undefined) acc.state.labels = kf.labels;
        if (kf.labelOpacity !== undefined) acc.state.labelOpacity = kf.labelOpacity;
        if (kf.dataCard !== undefined) acc.state.dataCard = kf.dataCard;
        if (kf.waterLevel !== undefined) acc.state.waterLevel = kf.waterLevel;
        return {
          t: kf.t,
          ease: kf.ease || 'easeInOut',
          camera: Object.assign({}, acc.camera),
          state: Object.assign({}, acc.state),
          profile: acc.profile,
          overlay: acc.overlay
        };
      });
      this.duration = (!Array.isArray(timeline) && isNum(timeline.duration))
        ? timeline.duration
        : this.timeline[this.timeline.length - 1].t;
      return { duration: this.duration, keyframes: this.timeline.length };
    }

    seek(tSeconds) {
      return this.batch(() => this._seekInner(tSeconds));
    }

    _seekInner(tSeconds) {
      const app = this._requireApp();
      this.currentTime = tSeconds;
      if (!this.timeline) {
        this.renderFrame(tSeconds);
        return this.getState();
      }
      const tl = this.timeline;
      let a = tl[0];
      let b = tl[tl.length - 1];
      if (tSeconds <= tl[0].t) { a = b = tl[0]; }
      else if (tSeconds >= tl[tl.length - 1].t) { a = b = tl[tl.length - 1]; }
      else {
        for (let i = 0; i < tl.length - 1; i++) {
          if (tSeconds >= tl[i].t && tSeconds <= tl[i + 1].t) {
            a = tl[i]; b = tl[i + 1]; break;
          }
        }
      }
      const span = b.t - a.t;
      const raw = span > 0 ? (tSeconds - a.t) / span : 0;
      const k = a.ease === 'linear' ? raw : easeInOutCubic(Math.max(0, Math.min(1, raw)));

      // Discrete fields step at keyframe a; numeric fields interpolate.
      const state = Object.assign({}, a.state);
      ['waterLevel', 'exaggeration', 'sunAzimuth'].forEach((field) => {
        if (isNum(a.state[field]) && isNum(b.state[field])) {
          state[field] = lerp(a.state[field], b.state[field], k);
        }
      });
      // Label crossfade when the visible set changes between keyframes.
      const labelsA = a.state.labels;
      const labelsB = b.state.labels;
      const opA = isNum(a.state.labelOpacity) ? a.state.labelOpacity : 1;
      const opB = isNum(b.state.labelOpacity) ? b.state.labelOpacity : 1;
      if (Array.isArray(labelsA) && Array.isArray(labelsB) &&
          JSON.stringify(labelsA) !== JSON.stringify(labelsB)) {
        const union = Array.from(new Set(labelsA.concat(labelsB)));
        const opacityMap = {};
        union.forEach((id) => {
          const inA = labelsA.includes(id);
          const inB = labelsB.includes(id);
          opacityMap[id] = inA && inB ? lerp(opA, opB, k)
            : inA ? opA * (1 - k) : opB * k;
        });
        state.labels = union;
        state.labelOpacity = opacityMap;
      } else {
        state.labelOpacity = lerp(opA, opB, k);
      }
      if (b.state.dataCard !== undefined && raw >= 1) state.dataCard = b.state.dataCard;
      // Dataset switching is async and cannot happen mid-timeline;
      // select the dataset before setTimeline/seek.
      if (state.dataset !== undefined && state.dataset !== app.terrain.dataset) {
        throw new Error('timeline 不支援中途切換資料集，請先 await __seaLab.setDataset(...) 再 seek');
      }
      delete state.dataset;

      this.setState(state);
      if (a.overlay !== undefined || b.overlay !== undefined) {
        this.setOverlay(raw >= 1 ? b.overlay : a.overlay);
      }
      if (a.profile !== undefined) this.setProfile(a.profile);

      const camA = a.camera;
      const camB = b.camera;
      if (Object.keys(camA).length || Object.keys(camB).length) {
        const cam = {};
        ['lon', 'lat', 'elevationDeg', 'targetElevMeters', 'targetY'].forEach((f) => {
          if (isNum(camA[f]) && isNum(camB[f])) cam[f] = lerp(camA[f], camB[f], k);
          else if (isNum(camA[f])) cam[f] = camA[f];
        });
        // Distance interpolates geometrically (log space) so zoom speed
        // feels uniform; linear distance rushes the close end.
        ['distance', 'distanceKm'].forEach((f) => {
          if (isNum(camA[f]) && isNum(camB[f]) && camA[f] > 0 && camB[f] > 0) {
            cam[f] = Math.exp(lerp(Math.log(camA[f]), Math.log(camB[f]), k));
          } else if (isNum(camA[f])) cam[f] = camA[f];
        });
        if (isNum(camA.azimuthDeg) && isNum(camB.azimuthDeg)) {
          cam.azimuthDeg = lerpAngle(camA.azimuthDeg, camB.azimuthDeg, k);
        } else if (isNum(camA.azimuthDeg)) cam.azimuthDeg = camA.azimuthDeg;
        if (Object.keys(cam).length) this.setCamera(cam);
      }
      this.renderFrame(tSeconds);
      return this.getState();
    }

    /** Apply several API calls, rendering only once at the end. */
    batch(fn) {
      this._renderSuspended++;
      try {
        return fn();
      } finally {
        this._renderSuspended--;
        this.renderFrame(this.currentTime);
      }
    }

    renderFrame(tSeconds) {
      const app = this.app;
      if (!app) return;
      if (isNum(tSeconds)) this.currentTime = tSeconds;
      if (this._renderSuspended > 0) return;
      // Single-frame rendering: refresh matrices before projecting labels,
      // otherwise pins use the previous camera position.
      app.camera.updateMatrixWorld();
      app.scene.updateMatrixWorld();
      if (app.landmarks) app.landmarks.update(0);
      this._renderOverlay();
      if (app.compassNeedle && app.controls) {
        const deg = THREE.MathUtils.radToDeg(app.controls.getAzimuthalAngle());
        app.compassNeedle.style.transform = `rotate(${deg}deg)`;
      }
      app.renderer.render(app.scene, app.camera);
    }
  }

  window.__seaLab = new SeaLab();
})();
