/**
 * Taiwan 3D Topography & Bathymetry Visualizer
 * Terrain Module - DEM Processing, Mesh Generation & Custom Shaders
 */

// Two datasets share one renderer. 'taiwan' is the fine 280 m grid;
// 'region' is the ~728 m Luzon-to-Tokara grid for biogeography
// (scripts/build_region_dem.py). World width stays 120 units in both;
// height follows the Web-Mercator aspect of the bounds.
const SEA_LAB_DATASETS = {
  taiwan: {
    metaUrl: 'data/meta.json',
    demUrl: 'data/taiwan_dem_thr.webp',
    worldWidth: 120.0,
    worldHeight: 100.0,
    metersPerUnit: 6670.0, // ~800 km span / 120 units
    gridW: 768,
    gridH: 640
  },
  region: {
    metaUrl: 'data/region_meta.json',
    demUrl: 'data/region_dem_thr.webp',
    worldWidth: 120.0,
    worldHeight: 130.7, // mercator aspect of lon 116.4-131, lat 16.2-30.8
    metersPerUnit: 12400.0, // ~1490 km span / 120 units
    gridW: 704,
    gridH: 768
  }
};

class TerrainManager {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer || null;
    this.dataset = 'taiwan';
    this.meta = null;
    this.demArray = null; // Float32Array elevation (m)
    this.thrArray = null; // Float32Array connectivity threshold (m)
    this.detailTexture = null; // packed elev+threshold texture for fragment detail
    this.elevTexture = null; // half-float elevation, linear+mipmap (anti-shimmer)
    this.floodMode = 'connected'; // 'connected' | 'bathtub'
    this.mesh = null;
    this.geometry = null;
    this.material = null;
    this._datasetCache = {}; // name -> {meta, demArray, thrArray, detailTexture}

    // World Dimensions (3D scene units), set per dataset in loadDataset
    this.worldWidth = 120.0;
    this.worldHeight = 100.0;
    this.metersPerUnit = 6670.0;
    this.scaleFactor = 1.0 / this.metersPerUnit;

    // Default configuration
    this.exaggeration = 10.0;
    this.waterLevel = 0.0; // meters
    this.theme = 0; // 0: hypsometric, 1: natural, 2: scifi, 3: hillshade
    this.contourEnabled = true;
    this.contourInterval = 200.0; // meters
    this.contourOpacity = 0.6;
    this.sunAngle = 315.0; // degrees (Northwest light standard in cartography)

    // Geometry grid (~1M triangles in both datasets). Fine detail comes
    // from the packed texture in the fragment shader: hillshade
    // normals, curvature, contours and flood tint are per-texel, so
    // ridges and submarine canyons stay sharp without millions of vertices.
    this.gridW = 768;
    this.gridH = 640;
  }

  async load(onProgress) {
    return this.loadDataset('taiwan', onProgress);
  }

  /**
   * Load (or switch to) a dataset: 'taiwan' (280 m) or 'region'
   * (~728 m, Luzon to Tokara). Decoded datasets are cached, so
   * switching back does not re-download. Current display settings
   * (water level, exaggeration, theme, contours, flood mode) carry over.
   */
  async loadDataset(name, onProgress) {
    const cfg = SEA_LAB_DATASETS[name];
    if (!cfg) throw new Error('未知資料集: ' + name);
    if (name === this.dataset && this.meta) return this.meta;

    let entry = this._datasetCache[name];
    if (!entry) {
      if (onProgress) onProgress(0.1, `讀取高程數據庫中繼資料 (${cfg.metaUrl})...`);
      const metaResp = await fetch(cfg.metaUrl);
      if (!metaResp.ok) throw new Error('Failed to load ' + cfg.metaUrl);
      const meta = await metaResp.json();

      if (onProgress) onProgress(0.3, `下載高程與連通門檻資料 (${cfg.demUrl})...`);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('Failed to load ' + cfg.demUrl));
        im.src = cfg.demUrl;
      });
      const w = meta.width, h = meta.height;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, w, h).data;
      const demArray = new Float32Array(w * h);
      const thrArray = new Float32Array(w * h);
      const decode12 = (code) => {
        const t = (code / 4095.0 - 0.5) * 17.0;
        return Math.sign(t) * 2.0 * Math.expm1(Math.abs(t));
      };
      for (let i = 0, j = 0; i < w * h; i++, j += 4) {
        const eCode = (px[j] << 4) | (px[j + 1] >> 4);
        const tCode = ((px[j + 1] & 15) << 8) | px[j + 2];
        demArray[i] = decode12(eCode);
        thrArray[i] = decode12(tCode);
      }
      // Packed texture sampled with NearestFilter (byte pairs must not interpolate).
      const detailTexture = new THREE.Texture(img);
      detailTexture.magFilter = THREE.NearestFilter;
      detailTexture.minFilter = THREE.NearestFilter;
      detailTexture.generateMipmaps = false;
      detailTexture.needsUpdate = true;
      // Smooth elevation texture for shading: the packed texture cannot be
      // filtered, so per-texel hillshade/curvature/contours alias badly
      // when a texel is sub-pixel (mountain shimmer while zooming).
      // A half-float copy with linear+mipmap filtering prefilters those
      // terms properly. The packed texture stays authoritative for the
      // flood threshold, so inundation boundaries do not move.
      // Half-float linear filtering + NPOT mipmaps need WebGL2; on
      // WebGL1 the shader falls back to the packed nearest path.
      let elevTexture = null;
      const isWebGL2 = !!(this.renderer && this.renderer.capabilities.isWebGL2);
      if (isWebGL2 && THREE.DataUtils && THREE.DataUtils.toHalfFloat) {
        const half = new Uint16Array(w * h);
        for (let i = 0; i < w * h; i++) {
          half[i] = THREE.DataUtils.toHalfFloat(demArray[i]);
        }
        elevTexture = new THREE.DataTexture(
          half, w, h, THREE.RedFormat, THREE.HalfFloatType);
        elevTexture.magFilter = THREE.LinearFilter;
        elevTexture.minFilter = THREE.LinearMipmapLinearFilter;
        elevTexture.generateMipmaps = true;
        elevTexture.wrapS = THREE.ClampToEdgeWrapping;
        elevTexture.wrapT = THREE.ClampToEdgeWrapping;
        elevTexture.flipY = true; // match the packed image texture
        const maxAniso = this.renderer.capabilities.getMaxAnisotropy
          ? this.renderer.capabilities.getMaxAnisotropy() : 1;
        elevTexture.anisotropy = Math.min(8, maxAniso);
        elevTexture.needsUpdate = true;
      }
      entry = { meta, demArray, thrArray, detailTexture, elevTexture };
      this._datasetCache[name] = entry;
    }

    this.dataset = name;
    this.meta = entry.meta;
    this.demArray = entry.demArray;
    this.thrArray = entry.thrArray;
    this.detailTexture = entry.detailTexture;
    this.elevTexture = entry.elevTexture || null;
    this.worldWidth = cfg.worldWidth;
    this.worldHeight = cfg.worldHeight;
    this.metersPerUnit = cfg.metersPerUnit;
    this.scaleFactor = 1.0 / cfg.metersPerUnit;
    this.gridW = cfg.gridW;
    this.gridH = cfg.gridH;

    if (onProgress) onProgress(0.7, "建構 3D 數值高程網格與著色器...");
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.geometry.dispose();
      this.material.dispose();
      this.mesh = null;
    }
    this.buildMesh();
    // Re-apply display settings to the fresh material.
    this.setWaterLevel(this.waterLevel);
    this.setFloodMode(this.floodMode);
    this.setTheme(this.theme);
    this.setContours(this.contourEnabled, this.contourInterval, this.contourOpacity);
    this.setSunAngle(this.sunAngle);

    if (onProgress) onProgress(1.0, "載入完成！");
    return this.meta;
  }

  get bounds() {
    return this.meta ? this.meta.bounds
      : { west: 116.71875, east: 125.15625, south: 20.6328, north: 27.0591 };
  }

  inBounds(lat, lon) {
    const b = this.bounds;
    return lon >= b.west && lon <= b.east && lat >= b.south && lat <= b.north;
  }

  buildMesh() {
    const w = this.gridW;
    const h = this.gridH;
    const demW = this.meta.width; // 768
    const demH = this.meta.height; // 640

    // Create PlaneGeometry lying flat in X-Z plane
    this.geometry = new THREE.PlaneGeometry(this.worldWidth, this.worldHeight, w - 1, h - 1);
    this.geometry.rotateX(-Math.PI / 2); // Orient X horizontally, Z vertically, Y up

    const count = w * h;
    const elevations = new Float32Array(count);
    const pos = this.geometry.attributes.position.array;

    for (let j = 0; j < h; j++) {
      const v = j / (h - 1);
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1);
        const idx = j * w + i;
        const elev = this.sampleElevation(u, v);
        elevations[idx] = elev;
        // pos[idx * 3 + 1] is Y (elevation)
        pos[idx * 3 + 1] = elev * this.scaleFactor * this.exaggeration;
      }
    }

    this.geometry.setAttribute('elevation', new THREE.BufferAttribute(elevations, 1));
    this.geometry.computeVertexNormals();

    // Custom ShaderMaterial for realistic Hypsometric / Bathymetric coloring & GPU Contours
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uWaterLevel: { value: this.waterLevel },
        uExaggeration: { value: this.exaggeration },
        uScaleFactor: { value: this.scaleFactor },
        uTheme: { value: this.theme },
        uContourEnabled: { value: this.contourEnabled ? 1.0 : 0.0 },
        uContourInterval: { value: this.contourInterval },
        uContourOpacity: { value: this.contourOpacity },
        uSunDirection: { value: this.computeSunDirection() },
        uDetailTex: { value: this.detailTexture },
        uElevTex: { value: this.elevTexture },
        uSmoothElev: { value: this.elevTexture ? 1.0 : 0.0 },
        uTexel: { value: new THREE.Vector2(1.0 / this.meta.width, 1.0 / this.meta.height) },
        uFloodMode: { value: 1.0 }, // 1 = connected, 0 = bathtub
        uExaggerationF: { value: this.exaggeration },
        uCellMeters: { value: (this.meta && this.meta.gridCellMeters) || 280.0 },
        uProfileActive: { value: 0.0 },
        uProfileP1: { value: new THREE.Vector2(0, 0) },
        uProfileP2: { value: new THREE.Vector2(0, 0) }
      },
      vertexShader: `
        attribute float elevation;
        varying float vElevation;
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vWorldPos;
        uniform float uExaggeration;
        uniform float uScaleFactor;

        void main() {
          vElevation = elevation;
          vUv = uv;
          
          vec3 displacedPos = position;
          displacedPos.y = elevation * uScaleFactor * uExaggeration;

          vec4 worldPosition = modelMatrix * vec4(displacedPos, 1.0);
          vWorldPos = worldPosition.xyz;
          vNormalWorld = normalize(normalMatrix * normal);

          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        varying float vElevation;
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vWorldPos;

        uniform float uWaterLevel;
        uniform sampler2D uDetailTex;
        uniform sampler2D uElevTex;
        uniform float uSmoothElev;
        uniform vec2 uTexel;
        uniform float uFloodMode;
        uniform float uExaggerationF;
        uniform float uCellMeters;
        uniform int uTheme;
        uniform float uContourEnabled;
        uniform float uContourInterval;
        uniform float uContourOpacity;
        uniform vec3 uSunDirection;

        // Hypsometric & Bathymetric Color Ramps
        vec3 getTheme0Color(float elev) {
          // Classic Hypsometric with Sandy Seafloor & Distinct Blue Water
          if (elev < -4000.0) {
            float t = smoothstep(-6800.0, -4000.0, elev);
            return mix(vec3(0.22, 0.17, 0.14), vec3(0.38, 0.30, 0.22), t); // Deep trench basalt / bedrock
          } else if (elev < -1000.0) {
            float t = smoothstep(-4000.0, -1000.0, elev);
            return mix(vec3(0.38, 0.30, 0.22), vec3(0.58, 0.48, 0.34), t); // Abyssal benthic silt
          } else if (elev < -150.0) {
            float t = smoothstep(-1000.0, -150.0, elev);
            return mix(vec3(0.58, 0.48, 0.34), vec3(0.78, 0.68, 0.48), t); // Continental slope sediment
          } else if (elev < 0.0) {
            float t = smoothstep(-150.0, 0.0, elev);
            return mix(vec3(0.78, 0.68, 0.48), vec3(0.88, 0.80, 0.62), t); // Shallow sandy shelf (Taiwan Strait)
          } else if (elev < 100.0) {
            float t = smoothstep(0.0, 100.0, elev);
            return mix(vec3(0.24, 0.58, 0.32), vec3(0.38, 0.72, 0.42), t); // Coastal plains
          } else if (elev < 800.0) {
            float t = smoothstep(100.0, 800.0, elev);
            return mix(vec3(0.38, 0.72, 0.42), vec3(0.68, 0.82, 0.48), t); // Hills & lowlands
          } else if (elev < 1800.0) {
            float t = smoothstep(800.0, 1800.0, elev);
            return mix(vec3(0.68, 0.82, 0.48), vec3(0.82, 0.72, 0.45), t); // Mid-altitude
          } else if (elev < 3000.0) {
            float t = smoothstep(1800.0, 3000.0, elev);
            return mix(vec3(0.82, 0.72, 0.45), vec3(0.65, 0.45, 0.28), t); // High mountains
          } else {
            float t = smoothstep(3000.0, 3952.0, elev);
            return mix(vec3(0.65, 0.45, 0.28), vec3(0.95, 0.96, 0.98), t); // Alpine peaks / snow
          }
        }

        vec3 getTheme1Color(float elev) {
          // Natural Satellite with Sandy / Clay Seafloor
          if (elev < 0.0) {
            float t = smoothstep(-6800.0, 0.0, elev);
            return mix(vec3(0.20, 0.16, 0.13), vec3(0.85, 0.76, 0.58), t);
          } else if (elev < 500.0) {
            float t = smoothstep(0.0, 500.0, elev);
            return mix(vec3(0.16, 0.38, 0.22), vec3(0.26, 0.50, 0.28), t);
          } else if (elev < 2000.0) {
            float t = smoothstep(500.0, 2000.0, elev);
            return mix(vec3(0.26, 0.50, 0.28), vec3(0.48, 0.45, 0.32), t);
          } else {
            float t = smoothstep(2000.0, 3952.0, elev);
            return mix(vec3(0.48, 0.45, 0.32), vec3(0.82, 0.80, 0.78), t);
          }
        }

        vec3 getTheme2Color(float elev) {
          // Sci-Fi Neon / Radar Bathymetry
          if (elev < 0.0) {
            float t = smoothstep(-6800.0, 0.0, elev);
            return mix(vec3(0.02, 0.02, 0.10), vec3(0.0, 0.94, 1.0), t);
          } else {
            float t = smoothstep(0.0, 3952.0, elev);
            return mix(vec3(0.0, 0.94, 1.0), vec3(1.0, 0.0, 0.5), t);
          }
        }

        vec3 getTheme3Color(float elev) {
          // Hillshade Monochromatic
          float t = smoothstep(-6800.0, 3952.0, elev);
          return mix(vec3(0.12, 0.14, 0.18), vec3(0.92, 0.94, 0.96), t);
        }

        float decode12(float code) {
          float t = (code / 4095.0 - 0.5) * 17.0;
          return sign(t) * 2.0 * (exp(abs(t)) - 1.0);
        }
        float decodeElev(vec4 p) {
          return decode12(p.r * 255.0 * 16.0 + floor(p.g * 255.0 / 16.0));
        }
        float decodeThr(vec4 p) {
          return decode12(mod(p.g * 255.0, 16.0) * 256.0 + p.b * 255.0);
        }

        void main() {
          // Per-texel detail from the 280 m DEM texture (geometry is coarser).
          // Elevation for shading comes from the mipmapped half-float copy
          // when available: nearest-sampled texels are sub-pixel at wide
          // zooms, so hillshade/curvature/contours shimmer while zooming.
          // The flood threshold stays on the exact packed texture.
          vec4 packed = texture2D(uDetailTex, vUv);
          float texThr = decodeThr(packed);
          float texElev, eE, eW, eN, eS;
          if (uSmoothElev > 0.5) {
            texElev = texture2D(uElevTex, vUv).r;
            eE = texture2D(uElevTex, vUv + vec2(uTexel.x, 0.0)).r;
            eW = texture2D(uElevTex, vUv - vec2(uTexel.x, 0.0)).r;
            eN = texture2D(uElevTex, vUv + vec2(0.0, uTexel.y)).r;
            eS = texture2D(uElevTex, vUv - vec2(0.0, uTexel.y)).r;
          } else {
            texElev = decodeElev(packed);
            eE = decodeElev(texture2D(uDetailTex, vUv + vec2(uTexel.x, 0.0)));
            eW = decodeElev(texture2D(uDetailTex, vUv - vec2(uTexel.x, 0.0)));
            eN = decodeElev(texture2D(uDetailTex, vUv + vec2(0.0, uTexel.y)));
            eS = decodeElev(texture2D(uDetailTex, vUv - vec2(0.0, uTexel.y)));
          }

          vec3 baseColor;
          if (uTheme == 0) {
            baseColor = getTheme0Color(texElev);
          } else if (uTheme == 1) {
            baseColor = getTheme1Color(texElev);
          } else if (uTheme == 2) {
            baseColor = getTheme2Color(texElev);
          } else {
            baseColor = getTheme3Color(texElev);
          }

          // Exposed shelf (ice-age land bridge) reads as dry plain, not seabed.
          if (uTheme == 0 && texElev < 0.0 && texElev > uWaterLevel && uWaterLevel < -5.0 && uWaterLevel > -250.0) {
            float t = smoothstep(-160.0, 0.0, texElev);
            baseColor = mix(vec3(0.55, 0.62, 0.38), vec3(0.42, 0.66, 0.40), t);
          }

          // Detail hillshade normal from DEM gradient (per-dataset cell size).
          float slopeScale = uExaggerationF / uCellMeters;
          vec3 detailNorm = normalize(vec3(
            -(eE - eW) * 0.5 * slopeScale,
            1.0,
            (eN - eS) * 0.5 * slopeScale));
          vec3 norm = normalize(mix(normalize(vNormalWorld), detailNorm, 0.82));
          float diff = max(dot(norm, uSunDirection), 0.0);
          float ambient = 0.45;
          vec3 shadedColor = baseColor * (diff * 0.75 + ambient);

          // Curvature shading: canyon floors / valleys darken, ridges lighten.
          // Stronger underwater so submarine canyon incisions read clearly.
          float lap = (eE + eW + eN + eS - 4.0 * texElev);
          float curvStrength = (texElev < 0.0) ? 0.0045 : 0.0022;
          shadedColor *= 1.0 + clamp(lap * curvStrength, -0.34, 0.26);

          // Real-time Procedural Vector Contour Lines (GPU Isocontours)
          if (uContourEnabled > 0.5) {
            float interval = uContourInterval;
            float f = abs(fract((texElev + 10000.0) / interval - 0.5) - 0.5);
            float df = fwidth((texElev + 10000.0) / interval);
            float line = 1.0 - smoothstep(0.0, max(df * 1.5, 0.001), f);

            // Index Contour every 5x interval (thicker and darker)
            float f5 = abs(fract((texElev + 10000.0) / (interval * 5.0) - 0.5) - 0.5);
            float df5 = fwidth((texElev + 10000.0) / (interval * 5.0));
            float indexLine = 1.0 - smoothstep(0.0, max(df5 * 2.0, 0.001), f5);

            // Crisp contours: dark olive for land, dark earth-bronze for sandy seabed
            vec3 contourColor = (texElev >= 0.0) ? vec3(0.10, 0.06, 0.02) : vec3(0.32, 0.22, 0.14);
            float lineAlpha = max(line * 0.5, indexLine * 0.85) * uContourOpacity;
            // Fade contours out where their spacing drops below ~2 px
            // (steep mountains at wide zoom): unresolved contour spacing
            // is pure moire and crawls while zooming. df is contour
            // intervals per pixel; index lines survive a bit longer.
            float fade = 1.0 - smoothstep(0.18, 0.45, df);
            float fade5 = 1.0 - smoothstep(0.18, 0.45, df5);
            lineAlpha = max(line * 0.5 * fade, indexLine * 0.85 * fade5)
              * uContourOpacity;
            shadedColor = mix(shadedColor, contourColor, lineAlpha);
          }

          // Inundation tint. Connected mode: land floods only when the sea
          // level reaches its connectivity threshold (priority-flood), so
          // inland basins below sea level stay dry until water can flow in.
          // Bathtub mode: every cell below sea level floods.
          // Flood test uses exact packed elevation so the tinted area
          // stays consistent with the CPU grid statistics.
          float exactElev = decodeElev(packed);
          bool flooded = (uFloodMode > 0.5) ? (texThr <= uWaterLevel)
                                            : (exactElev <= uWaterLevel);
          if (exactElev > 0.0 && uWaterLevel > 0.0 && flooded) {
            float depth = max(uWaterLevel - exactElev, 0.0);
            float a = clamp(0.45 + depth / 60.0, 0.45, 0.82);
            shadedColor = mix(shadedColor, vec3(0.05, 0.42, 0.72), a);
          } else if (texElev < uWaterLevel) {
            float depth = uWaterLevel - texElev;
            float waterAbsorb = clamp(depth / 3500.0, 0.0, 0.35);
            shadedColor = mix(shadedColor, vec3(0.02, 0.28, 0.45), waterAbsorb);
          }

          gl_FragColor = vec4(shadedColor, 1.0);
        }
      `,
      side: THREE.DoubleSide
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    // Add Base skirt walls under the terrain box for visual finish
    this.buildBaseSkirt();
  }

  buildBaseSkirt() {
    // Adds solid base walls around the perimeter of the terrain plane
    const skirtColor = 0x060c18;
    const skirtMat = new THREE.MeshBasicMaterial({ color: skirtColor, side: THREE.DoubleSide });
    
    // Bottom cap
    const bottomGeo = new THREE.PlaneGeometry(this.worldWidth, this.worldHeight);
    bottomGeo.rotateX(Math.PI / 2);
    const bottomMesh = new THREE.Mesh(bottomGeo, skirtMat);
    bottomMesh.position.y = -7500.0 * this.scaleFactor * this.exaggeration;
    this.mesh.add(bottomMesh);
  }

  computeSunDirection() {
    const rad = THREE.MathUtils.degToRad(this.sunAngle);
    const altitudeRad = THREE.MathUtils.degToRad(45.0); // 45 degree sun elevation
    const x = Math.cos(rad) * Math.cos(altitudeRad);
    const z = Math.sin(rad) * Math.cos(altitudeRad);
    const y = Math.sin(altitudeRad);
    return new THREE.Vector3(x, y, z).normalize();
  }

  setExaggeration(val) {
    this.exaggeration = Math.max(1.0, Math.min(30.0, val));
    if (!this.mesh) return;

    this.material.uniforms.uExaggeration.value = this.exaggeration;
    if (this.material.uniforms.uExaggerationF) {
      this.material.uniforms.uExaggerationF.value = this.exaggeration;
    }

    // Update geometry vertex Y coordinates
    const w = this.gridW;
    const h = this.gridH;
    const pos = this.geometry.attributes.position.array;
    const elevs = this.geometry.attributes.elevation.array;

    for (let i = 0; i < w * h; i++) {
      pos[i * 3 + 1] = elevs[i] * this.scaleFactor * this.exaggeration;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  setWaterLevel(meters) {
    this.waterLevel = meters;
    if (this.material) {
      this.material.uniforms.uWaterLevel.value = meters;
    }
  }

  setFloodMode(mode) {
    this.floodMode = (mode === 'bathtub') ? 'bathtub' : 'connected';
    if (this.material) {
      this.material.uniforms.uFloodMode.value = (this.floodMode === 'connected') ? 1.0 : 0.0;
    }
  }

  sampleThreshold(u, v) {
    if (!this.thrArray || !this.meta) return 0;
    const w = this.meta.width, h = this.meta.height;
    const x = Math.max(0, Math.min(w - 1, Math.round(u * (w - 1))));
    const y = Math.max(0, Math.min(h - 1, Math.round(v * (h - 1))));
    return this.thrArray[y * w + x];
  }

  setTheme(themeId) {
    this.theme = parseInt(themeId, 10);
    if (this.material) {
      this.material.uniforms.uTheme.value = this.theme;
    }
  }

  setContours(enabled, interval, opacity) {
    this.contourEnabled = enabled;
    if (interval !== undefined) this.contourInterval = parseFloat(interval);
    if (opacity !== undefined) this.contourOpacity = parseFloat(opacity);

    if (this.material) {
      this.material.uniforms.uContourEnabled.value = this.contourEnabled ? 1.0 : 0.0;
      this.material.uniforms.uContourInterval.value = this.contourInterval;
      this.material.uniforms.uContourOpacity.value = this.contourOpacity;
    }
  }

  setSunAngle(degrees) {
    this.sunAngle = degrees;
    if (this.material) {
      this.material.uniforms.uSunDirection.value = this.computeSunDirection();
    }
  }

  /**
   * Sample elevation with bilinear interpolation from DEM Int16 grid
   * u, v in [0, 1] range
   */
  sampleElevation(u, v) {
    if (!this.demArray || !this.meta) return 0;
    const w = this.meta.width;
    const h = this.meta.height;

    const x = Math.max(0, Math.min(w - 1, u * (w - 1)));
    const y = Math.max(0, Math.min(h - 1, v * (h - 1)));

    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);

    const fx = x - x0;
    const fy = y - y0;

    const v00 = this.demArray[y0 * w + x0];
    const v10 = this.demArray[y0 * w + x1];
    const v01 = this.demArray[y1 * w + x0];
    const v11 = this.demArray[y1 * w + x1];

    const v0 = v00 * (1 - fx) + v10 * fx;
    const v1 = v01 * (1 - fx) + v11 * fx;

    return v0 * (1 - fy) + v1 * fy;
  }

  /**
   * Geographic conversions: (lat, lon) <-> normalized (u, v) <-> 3D world (x, y, z)
   */
  latLonToUV(lat, lon) {
    // Web Mercator mapping over the current dataset bounds. For the
    // taiwan dataset the bounds are the z8 tile extent (211..216,
    // 108..112), so this matches the original tile formula exactly.
    const b = this.bounds;
    const mercY = (latDeg) => Math.asinh(Math.tan(THREE.MathUtils.degToRad(latDeg)));
    const u = (lon - b.west) / (b.east - b.west);
    const v = (mercY(b.north) - mercY(lat)) / (mercY(b.north) - mercY(b.south));
    return { u: THREE.MathUtils.clamp(u, 0, 1), v: THREE.MathUtils.clamp(v, 0, 1) };
  }

  uvToLatLon(u, v) {
    const b = this.bounds;
    const mercY = (latDeg) => Math.asinh(Math.tan(THREE.MathUtils.degToRad(latDeg)));
    const lon = b.west + u * (b.east - b.west);
    const y = mercY(b.north) - v * (mercY(b.north) - mercY(b.south));
    const lat = THREE.MathUtils.radToDeg(Math.atan(Math.sinh(y)));
    return { lat, lon };
  }

  uvToWorld(u, v, elevMeters) {
    // PlaneGeometry extends from -worldWidth/2 to +worldWidth/2
    const x = (u - 0.5) * this.worldWidth;
    const z = (v - 0.5) * this.worldHeight;
    const elev = (elevMeters !== undefined) ? elevMeters : this.sampleElevation(u, v);
    const y = elev * this.scaleFactor * this.exaggeration;
    return new THREE.Vector3(x, y, z);
  }

  worldToUV(worldX, worldZ) {
    const u = (worldX / this.worldWidth) + 0.5;
    const v = (worldZ / this.worldHeight) + 0.5;
    return { u: THREE.MathUtils.clamp(u, 0, 1), v: THREE.MathUtils.clamp(v, 0, 1) };
  }
}
