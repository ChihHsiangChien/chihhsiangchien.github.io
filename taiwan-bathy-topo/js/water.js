/**
 * Taiwan 3D Topography & Bathymetry Visualizer
 * Water Module - Dynamic Sea Level Mesh, Waves & Environmental Simulation
 */

class WaterSimulation {
  constructor(scene, terrainManager) {
    this.scene = scene;
    this.terrain = terrainManager;

    this.waterMesh = null;
    this.waterMaterial = null;
    this.waterLevel = 0.0; // in meters
    this.targetWaterLevel = 0.0;
    this.isLerping = false;
    this.lerpSpeed = 0.06;

    // Animation status
    this.isAnimating = false;
    this.animScenario = 'all_cycle';
    this.animSpeed = 1.0;
    this.animTime = 0.0;

    // Simulation presets
    this.presets = [];
    this.floodMode = 'connected'; // 'connected' | 'bathtub'

    this.initWaterMesh();
  }

  initWaterMesh() {
    const geo = new THREE.PlaneGeometry(this.terrain.worldWidth * 1.05, this.terrain.worldHeight * 1.05, 64, 64);
    geo.rotateX(-Math.PI / 2);

    // Tranquil flat hydrostatic water plane (no wave ripples or wave distortion)
    this.waterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSunDirection: { value: this.terrain.computeSunDirection() },
        uWaterColor: { value: new THREE.Color(0x0088cc) },
        uDeepWaterColor: { value: new THREE.Color(0x005588) },
        uOpacity: { value: 0.62 },
        uDetailTex: { value: null },
        uWaterLevel: { value: 0.0 },
        uFloodMode: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        void main() {
          vUv = uv;
          vec3 pos = position; // Smooth flat hydrostatic water level

          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          vNormal = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));

          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        uniform vec3 uSunDirection;
        uniform vec3 uWaterColor;
        uniform vec3 uDeepWaterColor;
        uniform float uOpacity;
        uniform sampler2D uDetailTex;
        uniform float uWaterLevel;
        uniform float uFloodMode;

        void main() {
          // Water plane is 1.05x terrain size; map back to terrain UV.
          vec2 tUv = (vUv - 0.5) * 1.05 + 0.5;
          if (tUv.x < 0.0 || tUv.x > 1.0 || tUv.y < 0.0 || tUv.y > 1.0) discard;
          if (uFloodMode > 0.5) {
            // Connected mode: no water surface over inland basins that the
            // sea cannot reach yet (connectivity threshold above sea level).
            vec4 packed = texture2D(uDetailTex, tUv);
            float tCode = mod(packed.g * 255.0, 16.0) * 256.0 + packed.b * 255.0;
            float tt = (tCode / 4095.0 - 0.5) * 17.0;
            float thr = sign(tt) * 2.0 * (exp(abs(tt)) - 1.0);
            if (thr > uWaterLevel + 0.01) discard;
          }
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 norm = normalize(vNormal);

          // Subtle natural Fresnel edge reflection without wave glitter
          float fresnel = pow(1.0 - max(dot(viewDir, norm), 0.0), 2.5);
          fresnel = clamp(fresnel, 0.1, 0.6);

          vec3 baseColor = mix(uWaterColor, uDeepWaterColor, 0.35);
          vec3 finalColor = mix(baseColor, vec3(0.7, 0.9, 1.0), fresnel * 0.4);

          gl_FragColor = vec4(finalColor, uOpacity);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    this.waterMesh = new THREE.Mesh(geo, this.waterMaterial);
    this.updateMeshPosition();
    this.scene.add(this.waterMesh);
  }

  setPresets(presetsList) {
    this.presets = presetsList || [];
    if (this.terrain.detailTexture) {
      this.waterMaterial.uniforms.uDetailTex.value = this.terrain.detailTexture;
    }
  }

  /** Rebuild the water plane for the current dataset's world size. */
  onDatasetChanged() {
    if (this.waterMesh) {
      const geo = new THREE.PlaneGeometry(
        this.terrain.worldWidth * 1.05, this.terrain.worldHeight * 1.05, 64, 64);
      geo.rotateX(-Math.PI / 2);
      this.waterMesh.geometry.dispose();
      this.waterMesh.geometry = geo;
    }
    if (this.terrain.detailTexture) {
      this.waterMaterial.uniforms.uDetailTex.value = this.terrain.detailTexture;
    }
    this.applyWaterLevel();
  }

  setFloodMode(mode) {
    this.floodMode = (mode === 'bathtub') ? 'bathtub' : 'connected';
    this.terrain.setFloodMode(this.floodMode);
    if (this.waterMaterial) {
      this.waterMaterial.uniforms.uFloodMode.value = (this.floodMode === 'connected') ? 1.0 : 0.0;
    }
    this.dispatchWaterChangeEvent();
  }

  updateMeshPosition() {
    if (!this.waterMesh) return;
    const yPos = this.waterLevel * this.terrain.scaleFactor * this.terrain.exaggeration;
    this.waterMesh.position.y = yPos;
  }

  setWaterLevel(level, animate = false) {
    const clamped = Math.max(-7000, Math.min(100, level));
    if (animate) {
      this.targetWaterLevel = clamped;
      this.isLerping = true;
    } else {
      this.waterLevel = clamped;
      this.targetWaterLevel = clamped;
      this.isLerping = false;
      this.applyWaterLevel();
    }
  }

  applyWaterLevel() {
    this.updateMeshPosition();
    this.terrain.setWaterLevel(this.waterLevel);
    if (this.waterMaterial) {
      this.waterMaterial.uniforms.uWaterLevel.value = this.waterLevel;
      if (!this.waterMaterial.uniforms.uDetailTex.value && this.terrain.detailTexture) {
        this.waterMaterial.uniforms.uDetailTex.value = this.terrain.detailTexture;
      }
    }
    this.dispatchWaterChangeEvent();
  }

  dispatchWaterChangeEvent() {
    const event = new CustomEvent('waterchange', {
      detail: {
        level: this.waterLevel,
        stats: this.calculateEnvironmentalStats()
      }
    });
    window.dispatchEvent(event);
  }

  calculateEnvironmentalStats() {
    const dem = this.terrain.demArray;
    if (!dem) return { landPercent: 0, straitState: '海峽', taipeiState: '陸地', floodAreaKm2: null, floodPercent: null, exposedKm2: null, floodMode: this.floodMode };

    const totalCount = dem.length;
    let aboveCount = 0;
    // Fast sampled loop for performance
    const step = 64;
    let sampledCount = 0;
    for (let i = 0; i < totalCount; i += step) {
      if (dem[i] > this.waterLevel) aboveCount++;
      sampledCount++;
    }

    const landPercent = ((aboveCount / sampledCount) * 100).toFixed(1);

    // Taiwan Strait status (average shelf depth -60m)
    let straitState = '海洋海峽';
    if (this.waterLevel <= -100) {
      straitState = '完全陸橋 (連通大陸)';
    } else if (this.waterLevel <= -50) {
      straitState = '淺灘沙洲 (大部出露)';
    } else if (this.waterLevel <= -20) {
      straitState = '極淺水道 (群島群立)';
    } else if (this.waterLevel >= 20) {
      straitState = '寬廣深邃海峽';
    }

    // Flooded Taiwan+Penghu land area from precomputed curve (build_dem.py).
    // Region mode (~728 m cells) has no floodStats on purpose: flood-area
    // numbers at that resolution would mislead, so they stay null.
    let floodAreaKm2 = null, floodPercent = null, exposedKm2 = null;
    const fs = this.terrain.meta && this.terrain.meta.floodStats;
    if (fs && fs.curve) {
      const lv = Math.max(-130, Math.min(100, this.waterLevel));
      const i = Math.floor(lv) + 130;
      const frac = lv - Math.floor(lv);
      const a = fs.curve[i], b = fs.curve[Math.min(i + 1, fs.curve.length - 1)];
      const col = (this.floodMode === 'connected') ? 1 : 2;
      floodAreaKm2 = a[col] + (b[col] - a[col]) * frac;
      floodPercent = floodAreaKm2 / fs.landAreaKm2 * 100.0;
    }
    if (fs && fs.exposedConnectedKm2) {
      const keys = Object.keys(fs.exposedConnectedKm2).map(Number).sort((x, y) => x - y);
      let best = keys[0];
      for (const k of keys) if (Math.abs(k - this.waterLevel) < Math.abs(best - this.waterLevel)) best = k;
      exposedKm2 = fs.exposedConnectedKm2[String(best)];
    }

    // Taipei basin: connectivity threshold at basin centre (~14-16 m on the
    // 280 m grid via the Tamsui River corridor), not just floor elevation.
    const tpUv = this.terrain.latLonToUV(25.0478, 121.5318);
    const tpThr = this.terrain.sampleThreshold(tpUv.u, tpUv.v);
    const tpElev = this.terrain.sampleElevation(tpUv.u, tpUv.v);
    let taipeiState = '乾燥盆地';
    if (this.terrain.dataset === 'region') {
      // Taipei basin threshold is not meaningful on the ~728 m grid.
      return { landPercent, straitState, taipeiState: '—（區域模式）',
               floodAreaKm2, floodPercent, exposedKm2, floodMode: this.floodMode };
    }
    if (this.floodMode === 'connected') {
      if (this.waterLevel >= tpThr) taipeiState = '海水經淡水河口灌入盆地';
      else if (this.waterLevel >= 5) taipeiState = '河口倒灌與排水風險（盆地未直接淹沒）';
      else if (this.waterLevel >= 1) taipeiState = '沿海潮汐防洪警戒';
    } else {
      if (this.waterLevel >= tpElev) taipeiState = '盆地低地淹沒（浴缸模型）';
      else if (this.waterLevel >= 5) taipeiState = '盆地低窪處淹水（浴缸模型）';
      else if (this.waterLevel >= 1) taipeiState = '沿海潮汐防洪警戒';
    }

    return { landPercent, straitState, taipeiState, floodAreaKm2, floodPercent, exposedKm2, floodMode: this.floodMode };
  }

  toggleAnimation(forceState) {
    this.isAnimating = (forceState !== undefined) ? forceState : !this.isAnimating;
    return this.isAnimating;
  }

  setAnimationScenario(scenario) {
    this.animScenario = scenario;
    this.animTime = 0.0;
  }

  setAnimationSpeed(speed) {
    this.animSpeed = parseFloat(speed);
  }

  update(delta) {
    if (!this.waterMesh) return;

    // Smooth lerp when moving between presets
    if (this.isLerping) {
      const diff = this.targetWaterLevel - this.waterLevel;
      if (Math.abs(diff) < 0.2) {
        this.waterLevel = this.targetWaterLevel;
        this.isLerping = false;
      } else {
        this.waterLevel += diff * this.lerpSpeed;
      }
      this.applyWaterLevel();
    }

    // Autonomous animation cycle
    if (this.isAnimating) {
      this.animTime += delta * this.animSpeed;
      let newLevel = this.waterLevel;

      if (this.animScenario === 'all_cycle') {
        // Continuous smooth wave between -7000 and +66
        // Use non-linear sinusoidal transformation to spend more time around key transitions (-120m to +10m)
        const t = (Math.sin(this.animTime * 0.3) + 1.0) * 0.5; // 0 to 1
        if (t < 0.6) {
          // -7000m to -120m (drained to ice age)
          newLevel = -7000 + (t / 0.6) * 6880;
        } else {
          // -120m to +66m (human history to global melt)
          const subT = (t - 0.6) / 0.4;
          newLevel = -120 + subT * 186;
        }
      } else if (this.animScenario === 'drain') {
        // Drain 0m down to -7000m and loop
        const t = (this.animTime * 0.25) % 1.0;
        newLevel = 0 - t * 7000;
      } else if (this.animScenario === 'ice_age') {
        // Ping-pong between 0m and -120m
        const t = (Math.sin(this.animTime * 0.6) + 1.0) * 0.5;
        newLevel = -t * 120;
      } else if (this.animScenario === 'sea_rise') {
        // Ping-pong between 0m and +66m
        const t = (Math.sin(this.animTime * 0.6) + 1.0) * 0.5;
        newLevel = t * 66;
      }

      this.waterLevel = newLevel;
      this.targetWaterLevel = newLevel;
      this.applyWaterLevel();
    }
  }

  setVisible(visible) {
    if (this.waterMesh) {
      this.waterMesh.visible = visible;
    }
  }
}
