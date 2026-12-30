"use strict";
var ATMOSPHERE = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // .three-global.cjs
  var require_three_global = __commonJS({
    ".three-global.cjs"(exports, module) {
      "use strict";
      module.exports = window.THREE;
    }
  });

  // atmosphere/index.ts
  var index_exports = {};
  __export(index_exports, {
    Atmosphere: () => Atmosphere,
    LIGHT_KEYS: () => LIGHT_KEYS,
    MOON: () => MOON,
    PICTURE_SIZE: () => PICTURE_SIZE,
    PLACE: () => PLACE,
    POST: () => POST,
    QUALITY: () => QUALITY,
    RATES: () => RATES,
    SEASONS: () => SEASONS,
    SHADOW: () => SHADOW,
    SLOTS: () => SLOTS,
    SURFACE: () => SURFACE,
    ScreenFX: () => ScreenFX,
    SurfaceLibrary: () => SurfaceLibrary,
    WEATHER: () => WEATHER,
    createAtmosphere: () => createAtmosphere,
    sunPosition: () => sunPosition
  });

  // atmosphere/atmosphere.ts
  var THREE4 = __toESM(require_three_global(), 1);

  // atmosphere/config.ts
  var LIGHT_KEYS = {
    evening: [
      { elevation: -14, sun: "#9db4e6", sunIntensity: 0, skyLight: "#7f90bd", groundLight: "#4c4a5c", hemisphere: 0.2, ambient: 0.05, zenith: "#0c1326", horizon: "#1f2a42", cloudLit: "#2c3650", cloudShade: "#151d31", daylight: 0.06, exposure: 1 },
      { elevation: -7, sun: "#9db4e6", sunIntensity: 0, skyLight: "#8b93c0", groundLight: "#5a5162", hemisphere: 0.24, ambient: 0.06, zenith: "#1a2547", horizon: "#6a5a7c", cloudLit: "#6d6284", cloudShade: "#2c3152", daylight: 0.13, exposure: 1 },
      { elevation: -2, sun: "#ff8a4c", sunIntensity: 0.05, skyLight: "#b3a6cc", groundLight: "#7d6a6c", hemisphere: 0.36, ambient: 0.08, zenith: "#3d528a", horizon: "#f0a17a", cloudLit: "#f3a582", cloudShade: "#6a6390", daylight: 0.34, exposure: 1.03 },
      { elevation: 3, sun: "#ff9d56", sunIntensity: 0.48, skyLight: "#c7c1dd", groundLight: "#9b8478", hemisphere: 0.4, ambient: 0.09, zenith: "#5a80bd", horizon: "#ffcf9c", cloudLit: "#ffd3ac", cloudShade: "#9d8fae", daylight: 0.62, exposure: 1.02 },
      { elevation: 12, sun: "#ffcb91", sunIntensity: 0.8, skyLight: "#d3dcf0", groundLight: "#b3a28f", hemisphere: 0.38, ambient: 0.08, zenith: "#5a97d8", horizon: "#eadfcd", cloudLit: "#fff4e4", cloudShade: "#bcc0d0", daylight: 0.88, exposure: 1 },
      { elevation: 28, sun: "#fff0d8", sunIntensity: 0.92, skyLight: "#dce9fb", groundLight: "#bfb19f", hemisphere: 0.36, ambient: 0.08, zenith: "#4f9be3", horizon: "#cfe4f2", cloudLit: "#ffffff", cloudShade: "#c6d3e0", daylight: 1, exposure: 1 },
      { elevation: 60, sun: "#fff8ea", sunIntensity: 0.98, skyLight: "#e2eefc", groundLight: "#c6b9a6", hemisphere: 0.35, ambient: 0.08, zenith: "#4595e4", horizon: "#c9e4f5", cloudLit: "#ffffff", cloudShade: "#cbd8e4", daylight: 1, exposure: 0.98 }
    ],
    // Mornings are cooler and pinker. Only the keys that differ; the rest is shared.
    morning: [
      { elevation: -7, sun: "#9db4e6", sunIntensity: 0, skyLight: "#8f9cc8", groundLight: "#565468", hemisphere: 0.25, ambient: 0.06, zenith: "#1b2a50", horizon: "#6b6690", cloudLit: "#6f6c96", cloudShade: "#2b3558", daylight: 0.13, exposure: 1 },
      { elevation: -2, sun: "#ff9a7c", sunIntensity: 0.05, skyLight: "#b5b1d6", groundLight: "#7a7078", hemisphere: 0.37, ambient: 0.08, zenith: "#4663a0", horizon: "#f2b3a6", cloudLit: "#f5b9ae", cloudShade: "#7277a4", daylight: 0.34, exposure: 1.03 },
      { elevation: 3, sun: "#ffb27c", sunIntensity: 0.46, skyLight: "#c8cce6", groundLight: "#968a86", hemisphere: 0.41, ambient: 0.09, zenith: "#6190cc", horizon: "#fbd9bd", cloudLit: "#ffe0cb", cloudShade: "#a3a3c0", daylight: 0.62, exposure: 1.02 }
    ]
  };
  var MOON = { color: "#a9bfee", intensity: 0.14, elevation: 42 };
  var WEATHER = {
    clear: { sun: 1, sky: 1, grey: 0, zenith: "#5a97d8", horizon: "#cfe4f2", cloudLit: "#ffffff", cloudShade: "#c6d3e0", clouds: 0.38, fog: 13e-4, exposure: 1, saturation: 1, wetness: 0, snow: 0, gloom: 0 },
    overcast: { sun: 0.24, sky: 1.62, grey: 0.94, zenith: "#939ca6", horizon: "#d2d7d9", cloudLit: "#e4e7e8", cloudShade: "#8d96a0", clouds: 0.85, fog: 19e-4, exposure: 0.92, saturation: 0.84, wetness: 0, snow: 0, gloom: 0.05 },
    rain: { sun: 0.12, sky: 1.7, grey: 1, zenith: "#717c89", horizon: "#aeb7be", cloudLit: "#b9c1c7", cloudShade: "#69747f", clouds: 0.95, fog: 55e-4, exposure: 0.94, saturation: 0.84, wetness: 1, snow: 0, gloom: 0.14 },
    fog: { sun: 0.1, sky: 1.85, grey: 1, zenith: "#b9c0c6", horizon: "#c9ced1", cloudLit: "#c9ced1", cloudShade: "#bcc3c8", clouds: 0.1, fog: 0.019, exposure: 0.96, saturation: 0.82, wetness: 0.45, snow: 0, gloom: 0.12 },
    snow: { sun: 0.16, sky: 1.8, grey: 1, zenith: "#a3adb9", horizon: "#d6dce2", cloudLit: "#dfe4e9", cloudShade: "#a5afba", clouds: 0.7, fog: 75e-4, exposure: 0.95, saturation: 0.88, wetness: 0.15, snow: 1, gloom: 0.08 }
  };
  var SEASONS = {
    spring: { leafA: "#8fc742", leafB: "#b9db5a", leafTint: 0.45, grassA: "#69a53a", grassB: "#8fb84c", grassTint: 0.6, litter: 0, damp: 0.12, snow: 0, warmth: 1, veil: 0, saturation: 1.06, exposure: 1.05, sun: 1.06 },
    summer: { leafA: "#4f8a2f", leafB: "#7ea83c", leafTint: 0, grassA: "#649437", grassB: "#93a04a", grassTint: 0.6, litter: 0, damp: 0, snow: 0, warmth: 1.6, veil: 0, saturation: 1.05, exposure: 1.05, sun: 1.12 },
    autumn: { leafA: "#c98a1c", leafB: "#a8502a", leafTint: 0.88, grassA: "#5f6e33", grassB: "#86793c", grassTint: 0.75, litter: 0.8, damp: 0.78, snow: 0, warmth: 0.6, veil: 0.3, saturation: 0.9, exposure: 1, sun: 1 },
    winter: { leafA: "#8b7d62", leafB: "#6f6a55", leafTint: 0.7, grassA: "#7c8058", grassB: "#96906c", grassTint: 0.7, litter: 0.12, damp: 0.35, snow: 0.5, warmth: 0.35, veil: 0.95, saturation: 0.84, exposure: 0.9, sun: 0.9 }
  };
  var SURFACE = {
    /** Strength of the procedural variation, 0 = flat colours, 1 = as designed. */
    detail: 1,
    /** How much darker fully wet asphalt gets. */
    roadDarkening: 0.46,
    sidewalkDarkening: 0.5,
    /** Walls only darken a little: rain rarely soaks them. */
    wallDarkening: 0.16,
    /** Markings stay light, so they are readable on wet asphalt. */
    markingDarkening: 0.07,
    /** Share of a level surface that is under puddles at wetness 1. */
    puddles: 0.55,
    /** Sky mirrored in wet surfaces. */
    reflection: 1,
    snowColor: "#eef3fa",
    /** Bare soil and stained slabs, 0 = none. The road itself has no damage and no manholes. */
    wear: 1,
    /** Brightness of paving slabs, 1 = the plain colour of the map. */
    paving: 0.5,
    /** Sky mirrored in window glass, 0 = flat colour. */
    glass: 0.4
  };
  var RATES = {
    /** Weather and season cross-fade (time constant of the damping). */
    weather: 2.5,
    season: 2.5,
    /** A jump of the clock is smoothed over this; normal ticking is followed exactly. */
    clock: 0.8,
    /** Seconds of full rain until everything is wet, and to dry again at warmth 1. */
    wet: 14,
    dry: 75,
    snow: 25,
    melt: 45
  };
  var PLACE = { latitude: 47.5, solarNoon: 12 };
  var SHADOW = {
    /** Half side of the shadowed square around the car, in metres. Smaller = sharper shadows. */
    radius: 70,
    /** Tallest thing that should still cast into the square, and how far the ground may drop. */
    casterHeight: 60,
    groundDrop: 15,
    /** Metres along the light. Raise it against stripes on flat ground. */
    bias: 0.03,
    /** Shadow texels along the normal. Raise it against stripes on walls, lower it if
        shadows come loose from objects. */
    normalBias: 1.8,
    /** Edge blur; only r182 and newer use it. */
    softness: 1.5,
    /** The light is never lower than this, or shadows become endless. */
    minElevation: 9
  };
  var POST = {
    ao: { radius: 1.1, intensity: 1.25 },
    /** strength: clear noon, and full night. Only colours above the threshold glow. */
    bloom: { day: 0, night: 0.38, threshold: 0.82, radius: 0.45 }
  };
  var QUALITY = {
    low: { shadowMap: 0, surface: 0, aoSamples: 0, bloom: false },
    medium: { shadowMap: 2048, surface: 1, aoSamples: 0, bloom: false },
    high: { shadowMap: 2048, surface: 2, aoSamples: 12, bloom: true }
  };

  // atmosphere/sky.ts
  var THREE = __toESM(require_three_global(), 1);
  var REVISION2 = parseInt(THREE.REVISION, 10);
  function createSkyUniforms() {
    const color = () => ({ value: new THREE.Color() });
    return {
      skZenith: color(),
      skHorizon: color(),
      skCloudLit: color(),
      skCloudShade: color(),
      skSunColor: color(),
      skSun: { value: new THREE.Vector3(0, 1, 0) },
      skMoon: { value: new THREE.Vector3(0, 1, 0) },
      /** Visibility of the sun disc, the moon and the stars, 0..1. */
      skLights: { value: new THREE.Vector3(1, 0, 0) },
      skClouds: { value: 0.4 },
      skDrift: { value: 0 }
    };
  }
  function createSkyMaterial() {
    const material = new THREE.ShaderMaterial({
      uniforms: createSkyUniforms(),
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      vertexShader: (
        /* glsl */
        `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
      ),
      fragmentShader: (
        /* glsl */
        `
      varying vec3 vDir;
      uniform vec3 skZenith, skHorizon, skCloudLit, skCloudShade, skSunColor, skSun, skMoon, skLights;
      uniform float skClouds, skDrift;
      float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float cloud(vec2 p) {
        p += vec2(n2(p * .8 + 3.), n2(p * .8 + 9.)) * .35;          // softens the grid of the noise
        return n2(p) * .46 + n2(p * 2.1 + 5.) * .27 + n2(p * 4.4 + 1.) * .15 + n2(p * 9.2) * .08 + n2(p * 19.) * .04;
      }
      void main() {
        vec3 d = normalize(vDir); float y = max(d.y, 0.);
        vec3 c = mix(skHorizon, skZenith, smoothstep(0., .75, pow(y, .75)));
        float s = dot(d, skSun);
        c += skSunColor * skLights.x * (pow(max(s, 0.), 6.) * .10 + pow(max(s, 0.), 60.) * .28) * smoothstep(-.02, .1, d.y + .04);
        c = mix(c, min(skSunColor * 1.25 + .12, vec3(1.)), skLights.x * smoothstep(.99885, .99925, s));
        vec3 g = floor(d * 150.); float star = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        c += vec3(.75) * smoothstep(.9972, .9995, star) * skLights.z * smoothstep(.04, .25, d.y);
        float m = dot(d, skMoon);
        c = mix(c, vec3(.80, .84, .90), skLights.y * smoothstep(.99955, .99968, m));
        c += vec3(.10, .13, .20) * skLights.y * pow(max(m, 0.), 220.);
        if (skClouds > .01 && y > 0.) {
          vec2 p = d.xz / (y + .2) * vec2(1.1, 1.35) + skDrift;
          float a = cloud(p), lit = cloud(p + normalize(skSun.xz + 1e-4) * .16);
          float edge = mix(.74, .26, skClouds), cover = smoothstep(edge, edge + .16, a) * smoothstep(.015, .16, y);
          float shade = clamp((a - lit) * 2.4 + .55 - (a - edge) * .7, 0., 1.);
          c = mix(c, mix(skCloudShade, skCloudLit, smoothstep(.12, .8, shade)), cover * mix(.88, 1., skClouds));
        }
        gl_FragColor = vec4(c, 1.);
        #include <${REVISION2 < 154 ? "encodings_fragment" : "colorspace_fragment"}>
      }`
      )
    });
    material.toneMapped = false;
    return material;
  }
  function createSkyDome(material) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), material);
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    dome.onBeforeRender = (_renderer, _scene, camera) => {
      dome.position.setFromMatrixPosition(camera.matrixWorld);
      dome.updateMatrixWorld();
      dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld);
    };
    return dome;
  }

  // atmosphere/sun.ts
  var RAD = Math.PI / 180;
  function sunPosition(hour, season, place = PLACE) {
    const declination = 23.44 * RAD * Math.cos(2 * Math.PI * (season - 0.73) / 4);
    const latitude = place.latitude * RAD;
    const angle = (hour - place.solarNoon) / 12 * Math.PI;
    const up = Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(angle);
    const east = -Math.cos(declination) * Math.sin(angle);
    const north = Math.cos(latitude) * Math.sin(declination) - Math.sin(latitude) * Math.cos(declination) * Math.cos(angle);
    return { elevation: Math.asin(up) / RAD, azimuth: (Math.atan2(east, north) / RAD + 360) % 360 };
  }
  function direction(azimuth, elevation, out) {
    const a = azimuth * RAD, e = elevation * RAD;
    out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    return out;
  }

  // atmosphere/surfaces.ts
  var THREE3 = __toESM(require_three_global(), 1);

  // atmosphere/tile.ts
  var THREE2 = __toESM(require_three_global(), 1);
  function createDetailTile(size = 512) {
    const n = size, data = new Uint8Array(n * n * 4);
    const rnd = (x, y, s) => {
      let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
      h = Math.imul(h ^ h >>> 13, 1103515245);
      return ((h ^ h >>> 16) >>> 0) / 4294967296;
    };
    const mod = (a, b) => (a % b + b) % b;
    const noise = (u, v, fx, fy, s) => {
      const x = u * fx, y = v * fy, i = Math.floor(x), k = Math.floor(y);
      let a = x - i, b = y - k;
      a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
      const g = (p, q) => rnd(mod(i + p, fx), mod(k + q, fy), s);
      return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b;
    };
    const cells = (u, v, f, s) => {
      const x = u * f, y = v * f, i = Math.floor(x), k = Math.floor(y);
      let d1 = 9, d2 = 9, id = 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const a = mod(i + p, f), b = mod(k + q, f);
        const d = Math.hypot(i + p + rnd(a, b, s) - x, k + q + rnd(a, b, s + 1) - y);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = rnd(a, b, s + 2);
        } else if (d < d2) d2 = d;
      }
      return [d1, d2 - d1, id];
    };
    const layers2 = [0, 1, 2, 3].map(() => new Float32Array(n * n));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, o = y * n + x;
      const [d, , id] = cells(u, v, 96, 1);
      layers2[0][o] = (1 - Math.min(1, d * 1.1)) * (0.25 + 0.75 * id) + noise(u, v, 9, 9, 5) * 0.16 + noise(u, v, 190, 190, 6) * 0.22;
      layers2[1][o] = noise(u, v, 5, 5, 10) * 0.34 + noise(u, v, 13, 13, 11) * 0.28 + noise(u, v, 37, 37, 12) * 0.2 + noise(u, v, 110, 110, 13) * 0.16 + noise(u, v, 240, 240, 14) * 0.16;
      const wu = u + (noise(u, v, 11, 11, 20) - 0.5) * 0.09 + (noise(u, v, 40, 40, 21) - 0.5) * 0.018;
      const wv = v + (noise(u, v, 11, 11, 22) - 0.5) * 0.09 + (noise(u, v, 40, 40, 23) - 0.5) * 0.018;
      const keep = Math.max(0, Math.min(1, (noise(u, v, 6, 6, 24) - 0.5) * 5));
      layers2[2][o] = Math.max(0, 1 - cells(wu, wv, 5, 25)[1] / 0.013) * keep;
      const bend = (noise(u, v, 9, 9, 30) - 0.5) * 0.05;
      layers2[3][o] = noise(u + bend, v, 150, 34, 31) * 0.42 + noise(u - bend * 1.7, v, 90, 26, 32) * 0.3 + noise(u, v, 16, 16, 33) * 0.28;
    }
    layers2.forEach((l, c) => {
      let mean = 0, dev = 0;
      for (const v of l) mean += v;
      mean /= l.length;
      for (const v of l) dev += (v - mean) ** 2;
      dev = Math.sqrt(dev / l.length);
      for (let i = 0; i < l.length; i++) data[i * 4 + c] = Math.max(0, Math.min(255, Math.round(c === 2 ? l[i] * 255 : 127.5 + (l[i] - mean) / dev * 44)));
    });
    const t = new THREE2.DataTexture(data, n, n, THREE2.RGBAFormat);
    t.wrapS = t.wrapT = THREE2.RepeatWrapping;
    t.magFilter = THREE2.LinearFilter;
    t.minFilter = THREE2.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  // atmosphere/surfaces.ts
  var ROLES = ["road", "marking", "sidewalk", "ground", "foliage", "building", "prop", "vehicle"];
  var SLOTS = ["road", "sidewalk", "square", "path", "bike", "kerb", "tram", "bridge", "grass", "sand", "rock", "water", "wall", "base", "roof", "flat", "door", "trim", "balcony", "fence", "leaves", "trunk", "street"];
  var PICTURE_SIZE = 1024;
  function layers(size, count, data) {
    const t = new THREE3.DataTexture2DArray(data, size, size, count);
    t.format = THREE3.RGBAFormat;
    t.type = THREE3.UnsignedByteType;
    t.wrapS = t.wrapT = THREE3.RepeatWrapping;
    t.magFilter = THREE3.LinearFilter;
    t.minFilter = THREE3.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }
  var blank = () => layers(1, 1, new Uint8Array([128, 128, 255, 255]));
  function createSurfaceUniforms() {
    const color = () => ({ value: new THREE3.Color(1, 1, 1) });
    return {
      /** 1 = grass gets neither picture nor pattern here, because another module draws it. */
      atDetail: { value: SURFACE.detail },
      atWet: { value: 0 },
      atSnow: { value: 0 },
      atSaturation: { value: 1 },
      atDark: { value: new THREE3.Vector4(SURFACE.roadDarkening, SURFACE.sidewalkDarkening, SURFACE.wallDarkening, SURFACE.markingDarkening) },
      atPuddles: { value: SURFACE.puddles },
      atReflect: { value: SURFACE.reflection },
      atSnowColor: color(),
      atLeafA: color(),
      atLeafB: color(),
      atLeafTint: { value: 0 },
      atGrassA: color(),
      atGrassB: color(),
      atGrassTint: { value: 0 },
      atLitter: { value: 0 },
      atZenith: color(),
      atHorizon: color(),
      /** Top view of wheel tracks, red = depth. Box: centre x, centre z, side in metres (0 = none). */
      atTracks: { value: null },
      atTracksBox: { value: new THREE3.Vector3(0, 0, 0) },
      /** The grey pattern tile, see tile.ts. */
      atTile: { value: null },
      /** Strength of bare soil and stained slabs; how light paving is; gloss of window glass. */
      atWear: { value: SURFACE.wear },
      atPaving: { value: SURFACE.paving },
      atGlass: { value: SURFACE.glass },
      /** Height map of the ground, red = metres above the lowest point; box: x0, z0, 1/width, 1/depth (0 = none); lowest point. */
      atGround: { value: null },
      atGroundBox: { value: new THREE3.Vector4(0, 0, 0, 0) },
      atGroundLow: { value: 0 },
      /** Chosen pictures, see setImages(). Per slot: 0 = none or layer + 1, repeats per metre, 1 = own colours (+2 = mix), average brightness. */
      atPics: { value: blank() },
      atReliefs: { value: blank() },
      atUse: { value: SLOTS.map(() => new THREE3.Vector4()) }
    };
  }
  var VERTEX_HEAD = (
    /* glsl */
    `
varying vec3 vAtPos;
varying float vAtSeed;
#if AT_ROLE == 0 || AT_ROLE == 2
  // Place along the street, filled in by the map: metres along, metres across from the first
  // lane's edge, lane width, street length (whole metres + 0.25, it also seeds the pattern). Width 0 (or no attribute): not on a street.
  attribute vec4 atStreet;
  varying vec4 vAtStreet;
#endif
#if AT_ROLE == 5
  uniform sampler2D atGround; uniform vec4 atGroundBox; uniform float atGroundLow;
  varying float vAtHigh;
#endif
#if AT_ROLE == 4
  varying float vAtPart;
#endif
`
  );
  var VERTEX_MAIN = (
    /* glsl */
    `
{
  vec4 atW = vec4(transformed, 1.0);
  vec3 atO = vec3(0.0);
  #ifdef USE_BATCHING
    atW = batchingMatrix * atW; atO = batchingMatrix[3].xyz;
  #endif
  #ifdef USE_INSTANCING
    atW = instanceMatrix * atW; atO = instanceMatrix[3].xyz;
  #endif
  vAtPos = (modelMatrix * atW).xyz;
  atO = (modelMatrix * vec4(atO, 1.0)).xyz;
  vAtSeed = fract(sin(dot(floor(atO.xz * 4.0), vec2(12.9898, 78.233))) * 43.7585);
  #if AT_ROLE == 0 || AT_ROLE == 2
    vAtStreet = atStreet;
  #endif
  #if AT_ROLE == 4
    vAtPart = AT_STEM;
  #endif
  #if AT_ROLE == 5
    vAtHigh = atGroundBox.z > 0. ? vAtPos.y - atGroundLow - texture2D(atGround, (vAtPos.xz - atGroundBox.xy) * atGroundBox.zw).r : 99.;
  #endif
}
`
  );
  var FRAGMENT_HEAD = (
    /* glsl */
    `
varying vec3 vAtPos;
varying float vAtSeed;
uniform float atDetail, atWet, atSnow, atSaturation, atPuddles, atReflect, atLeafTint, atGrassTint, atLitter;
uniform vec4 atDark;
uniform vec3 atSnowColor, atLeafA, atLeafB, atGrassA, atGrassB, atZenith, atHorizon, atTracksBox;
uniform sampler2D atTracks, atTile;
uniform float atWear, atPaving, atGlass;
#if AT_ROLE == 0 || AT_ROLE == 2
  varying vec4 vAtStreet;
#endif
#if AT_ROLE == 5
  varying float vAtHigh;
#endif
#if AT_ROLE == 4
  varying float vAtPart;
#endif
#ifdef AT_PICTURES
  uniform highp sampler2DArray atPics, atReliefs;
  uniform vec4 atUse[AT_PICTURES];
  uniform int atSlot;
#endif
#define AT_SHEEN
float atSheen = 1.;       // how well this spot mirrors when wet; other wet-road shaders may use it

float atHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float atHash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float atNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(atHash(i), atHash(i + vec2(1, 0)), f.x), mix(atHash(i + vec2(0, 1)), atHash(i + vec2(1, 1)), f.x), f.y);
}
// Solid noise: no UVs and no projection, so walls of any direction and roofs meet without a seam.
float atNoise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(atHash3(i), atHash3(i + vec3(1, 0, 0)), f.x), mix(atHash3(i + vec3(0, 1, 0)), atHash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(atHash3(i + vec3(0, 0, 1)), atHash3(i + vec3(1, 0, 1)), f.x), mix(atHash3(i + vec3(0, 1, 1)), atHash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float atLuma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float atRough = 1., atMirror = 0., atBump = 0.;
float atIsGrass = 0.;     // ground: 1 where it is grass; other patches may use it
float atGlossy = 0.;      // mirrors even when dry: glass, iron
vec3 atUp = vec3(0., 1., 0.);

// A chosen picture instead of the computed pattern. Read with explicit gradients, so it may sit in a branch.
vec2 atTilt = vec2(0.), atTiltQ = vec2(0.);
#ifdef AT_PICTURES
void atPicture(inout vec3 c, vec4 use, vec2 p, vec2 q, vec2 dx, vec2 dy) {
  vec2 u = q * use.y, x = dx * use.y, y = dy * use.y;
  float k = use.x - 1.;
  float cloud = texture2D(atTile, p * .027).g - .5, blot = texture2D(atTile, p.yx * .071).g - .5;
  // A second reading, shifted by half a turn, takes over in large soft patches. Most pixels lie inside
  // one patch and pay for one reading only.
  float s = use.z > 1.5 ? smoothstep(-.045, .045, cloud * .6 + blot) : 0.;
  // Relief is read near the eye only; farther away it would average out, so its mean does.
  float fine = 1. - smoothstep(.02, .05, max(length(x), length(y)));
  vec3 t = vec3(0.), n = vec3(0.), v = vec3(.37 - u * .83, k);
  if (s < 1.) {
    t = textureGrad(atPics, vec3(u, k), x, y).rgb * (1. - s);
    if (fine > 0.) n = textureGrad(atReliefs, vec3(u, k), x, y).rgb * (1. - s);
  }
  if (s > 0.) {
    t += textureGrad(atPics, v, -x * .83, -y * .83).rgb * s;
    if (fine > 0.) { vec3 m = textureGrad(atReliefs, v, -x * .83, -y * .83).rgb; n += vec3(1. - m.xy, m.z) * s; }
  }
  if (fine < 1.) n = mix(vec3(.5, .5, textureLod(atReliefs, vec3(u, k), 8.).b), n, fine);
  t = pow(t, vec3(2.2));
  float tone = atLuma(t) / use.w;   // around 1; bright joints are held back, or pale walls would burn out
  c = mix(c * tone * 1.6 / (tone + .6), t, mod(use.z, 2.)) * (1. + atDetail * (cloud * .30 + blot * .14));
  atTilt = n.xy * 2. - 1.; atTiltQ = u;
  atRough = clamp(n.z * 1.05, .3, 1.05); atSheen = clamp(1.7 - n.z * 1.1 + cloud, .2, 1.7);
}
#endif

// Concrete slabs: a tone and a gloss of their own, thin joints, soft stains. q: metres along the grid, size: one slab.
void atPave(inout vec3 c, vec2 p, vec2 q, vec2 size, float px) {
  vec2 g = q / size, i = floor(g), e = (.5 - abs(fract(g) - .5)) * size;
  float tone = atHash(i) - .5, tone2 = atHash(i + 37.) - .5, w = max(px, .006), close = 1. - smoothstep(.12, .5, px);
  float gap = min(e.x, e.y), seam = (1. - smoothstep(.005, .005 + w * 1.3, gap)) * min(1., .014 / w);
  float soft = texture2D(atTile, p * .19 + tone).g - .5, fine = texture2D(atTile, p * .62).r - .5, cloud = texture2D(atTile, p.yx * .027).g - .5;
  c *= atPaving * (1. + atDetail * (tone * .13 * close + soft * .30 + fine * .16 + cloud * .34));
  c *= 1. - atDetail * (seam * .42 + (1. - smoothstep(0., .09, gap)) * .06 * close);
  atSheen = clamp(1. + atDetail * (tone2 * 1.1 * close + soft * 1.3 + cloud * 1.2), .2, 1.8) * (1. - seam * .7);
  atRough = 1. + atDetail * (tone2 * .15 + soft * .2);
  atBump = atDetail * (fine * .0022 + soft * .004 - seam * .005);
  c *= 1. - texture2D(atTile, p * .13 + .4).b * .26 * atWear * step(.3, tone);
}

// Fallen leaves: one per cell, turned and coloured at random. Far away only their average is left.
vec3 atLeaves(vec3 col, vec2 p, float amount, float px) {
  float heap = smoothstep(.25, .75, atNoise(p * .23)) * amount;
  vec2 q = p * 3., cell = floor(q), f = fract(q) - .5;
  float h = atHash(cell), h2 = atHash(cell + 71.3), a = h2 * 6.283;
  f -= (vec2(h2, fract(h * 37.7)) - .5) * .5;
  f = vec2(f.x * cos(a) - f.y * sin(a), f.x * sin(a) + f.y * cos(a)) * vec2(1., 1.75);
  float close = 1. - smoothstep(.04, .14, px);
  float leaf = (1. - smoothstep(.2, .25, length(f))) * step(1. - heap * .8, h) * close + heap * .14 * (1. - close);
  vec3 tone = mix(vec3(.62, .30, .03), h2 < .5 ? vec3(.38, .13, .02) : vec3(.70, .48, .06), step(.35, fract(h * 91.7)) * close);
  return mix(col, tone * (.6 + .4 * atLuma(col) / .25 * .5), leaf);
}
`
  );
  var FRAGMENT_SURFACE = (
    /* glsl */
    `
{
  vec3 atP = vAtPos, atV = atP - cameraPosition;
  // The true face direction. Low-poly normals are often bent for shading; snow needs the real one.
  atUp = normalize(cross(dFdx(atV), dFdy(atV)));
  if (dot(atUp, atV) > 0.) atUp = -atUp;
  float atPx = max(length(dFdx(atV)), length(dFdy(atV)));   // metres per pixel
  float atLevel = smoothstep(.55, .95, atUp.y);
  vec3 atC = diffuseColor.rgb;

  #if AT_ROLE == 4        // foliage: tint the green parts, never the trunk
    float atGreen = smoothstep(0., .12, (atC.g - max(atC.r, atC.b)) / (atC.g + .001));
    #ifndef AT_EVERGREEN
      vec3 atLeaf = mix(atLeafA, atLeafB, clamp(vAtSeed * .8 + atNoise3(atP * .9) * .5 - .15, 0., 1.));
      atC = mix(atC, atLeaf * mix(1., atLuma(atC) / .25, .45), atGreen * atLeafTint * AT_TINT);
    #endif
    atC *= 1. + atDetail * ((vAtSeed - .5) * .22 + (atNoise3(atP * .8) - .5) * .30);
    atC.r *= 1. + atDetail * (fract(vAtSeed * 7.3) - .5) * .24;
  #endif

  #if AT_ROLE == 3        // grass: two hues in large patches, plus dry spots
    float atPatch = texture2D(atTile, atP.xz * .0113).g * .6 + texture2D(atTile, atP.zx * .052 + .4).g * .4;
    float atGrass = smoothstep(0., .1, (atC.g - max(atC.r, atC.b)) / (atC.g + .001));
    atIsGrass = step(.5, atGrass);
    atC = mix(atC, mix(atGrassA, atGrassB, smoothstep(.3, .7, atPatch)) * mix(1., atLuma(atC) / .28, .5), atGrass * atGrassTint * AT_TINT);
    atC *= 1. + atDetail * (atPatch - .5) * .34;
  #endif

  bool atPicked = false;
  #if AT_ROLE == 0
    float atPaint = smoothstep(.35, .6, atLuma(atC));   // paint may share the road's texture
  #endif
  #ifdef AT_PICTURES        // ---- a chosen picture ----
  {
    #ifdef AT_PART
      int atS = AT_PART;
    #elif AT_ROLE == 3      // green is grass and yellow is sand, whatever the mesh is
      int atS = atGrass > .5 ? AT_SLOT_GRASS : atC.b < atC.r * .5 ? AT_SLOT_SAND : atSlot;
    #else
      int atS = atSlot;
    #endif
    vec4 atOn = atS < 0 ? vec4(0.) : atUse[atS];
    vec3 atDx = dFdx(atV), atDy = dFdy(atV);
    #if AT_ROLE == 2
      vec2 atSx = dFdx(vAtStreet.xy), atSy = dFdy(vAtStreet.xy);
    #endif
    if (atOn.x > .5) {
      atPicked = true;
      vec2 atQ, atQx, atQy;
      #ifdef AT_FACE        // along the wall and up, or up the slope of the roof
        vec3 atN = normalize(AT_FACE);
        vec3 atT = abs(atN.y) > .9999 ? vec3(1., 0., 0.) : normalize(vec3(atN.z, 0., -atN.x)), atB = cross(atN, atT);
        #define AT_LAY(v) vec2(dot(v, atT), dot(v, atB))
      #else
        vec3 atN = abs(atUp);
        #define AT_LAY(v) (atN.y > .7 ? (v).xz : atN.x > atN.z ? (v).zy : (v).xy)
      #endif
      atQ = AT_LAY(atP); atQx = AT_LAY(atDx); atQy = AT_LAY(atDy);
      #if AT_ROLE == 2      // follows the street where there is one
        if (vAtStreet.z > .5) { atQ = vAtStreet.xy; atQx = atSx; atQy = atSy; }
      #endif
      vec3 atOld = atC;
      atPicture(atC, atOn, atP.xz + atP.y, atQ, atQx, atQy);
      #if AT_ROLE == 0
        atC = mix(atC, atOld, atPaint); atTilt *= 1. - atPaint;
      #endif
    }
  }
  #endif

  #if AT_DETAIL > 0
  #if AT_ROLE == 0          // ---- asphalt ----
  {
    float atK = atDetail * (1. - atPaint);
    vec2 atQ = atP.xz;
    float atStone = texture2D(atTile, atQ * .42).r - .5;
    float atCloud = texture2D(atTile, atQ.yx * .031).g - .5, atBlot = texture2D(atTile, atQ * .117 + .3).g - .5;
    if (!atPicked) {
      atC *= 1. + atK * (atStone * .62 + atCloud * .42 + atBlot * .26);
      atSheen = clamp(1. + atK * (atCloud * 1.5 + atBlot * 1.1 - atStone * .5), .25, 1.7);
      atBump = atK * atStone * .010;
      atRough = 1. - atK * (.06 + atBlot * .35);
    }
    if (vAtStreet.z > .5) {
      float atS = vAtStreet.x, atL = vAtStreet.y / vAtStreet.z;
      float atEnds = smoothstep(0., 9., min(atS, vAtStreet.w - atS)) * atK;
      float atLane = (fract(atL) - .5) * vAtStreet.z;
      // wheels polish two bands per lane; oil darkens the middle; everything is smeared along the way
      float atSmear = texture2D(atTile, vec2(atS * .012, vAtStreet.y * .31)).g - .5;
      float atWheel = exp(-pow((abs(atLane) - .78) / .30, 2.)), atOil = exp(-pow(atLane / .34, 2.));
      atC *= 1. + atEnds * (atWheel * (.13 + atSmear * .3) - atOil * .10 + atSmear * .22);
      atSheen *= 1. + atEnds * (atWheel * .35 + atSmear * .8);
      atRough -= atEnds * atWheel * .12;
    }
  }
  #elif AT_ROLE == 2        // ---- paving: slabs follow the street, elsewhere the compass ----
    if (atPicked) {}
    else if (vAtStreet.z > .5) atPave(atC, atP.xz, vAtStreet.xy, vec2(1.25, 1.), atPx);
    else atPave(atC, atP.xz, atP.xz, vec2(2.), atPx);
  #elif AT_ROLE == 3        // ---- grass: clumps, and bare soil where it is thin; what is not green is paved ----
  if (atPicked) {}
  else if (atGrass < .5) { if (AT_PAVED) atPave(atC, atP.xz, atP.xz, vec2(2.), atPx); }
  else {
    float atBlade = texture2D(atTile, atP.xz * .40).a - .5, atTuft = texture2D(atTile, atP.zx * .093 + .2).a - .5, atCloud = texture2D(atTile, atP.xz * .021).g - .5;
    atC *= 1. + atDetail * (atBlade * 1.0 + atTuft * .55);
    atC.r *= 1. + atDetail * atTuft * .35;
    float atBare = smoothstep(.13, .30, atCloud + atTuft * .30 + (texture2D(atTile, atP.xz * .11).g - .5) * .35) * atGrass * atWear;
    atC = mix(atC, vec3(.215, .140, .072) * (1. + atBlade * .5 + (texture2D(atTile, atP.xz * .5).r - .5) * .6), atBare * .8);
    atBump = atDetail * atBlade * .022 * (1. - atBare * .6);
  }
  #elif AT_ROLE == 5        // ---- plaster: only bare wall and flat roof; trim, frames and glass stay plain ----
  {
    float atPane = AT_GLASS, atK = atDetail * (AT_WALL) * (atPicked ? .6 : 1.), atWall = 1. - smoothstep(.3, .7, abs(atUp.y));
    vec3 atA = abs(atUp), atDx = dFdx(atV), atDy = dFdy(atV);
    // the wall's own plane; the gradients come from the true position, so edges stay clean
    #define AT_PLANE(p) (atA.y > .7 ? (p).xz : atA.x > atA.z ? (p).zy : (p).xy)
    vec2 atQ = AT_PLANE(atP), atQx = AT_PLANE(atDx), atQy = AT_PLANE(atDy);
    #define AT_READ(k, o) texture2DGradEXT(atTile, atQ * (k) + (o), atQx * (k), atQy * (k))
    if (atK > 0.) {
      // every house has its own cut-out, scale and amount of weathering
      vec4 atOwn = fract(sin(vec4(1.7, 5.3, 9.1, 13.7) * (AT_HOUSE + 1.)) * 4375.85);
      vec2 atO = atOwn.xy * 7.; float atZ = mix(.72, 1.3, atOwn.z), atAge = mix(.35, 1.35, atOwn.w);
      if (atOwn.x > .5) { atQ.x = -atQ.x; atQx.x = -atQx.x; atQy.x = -atQy.x; }
      // two readings that never line up again: no visible repeat along a wall
      #define AT_TURN(p) (mat2(.819, .574, -.574, .819) * (p))
      #define AT_READ2(k, o) texture2DGradEXT(atTile, AT_TURN(atQ) * (k) + (o), AT_TURN(atQx) * (k), AT_TURN(atQy) * (k))
      float atCloud = AT_READ(.043 * atZ, atO).g + AT_READ2(.0177, atO.yx).g - 1.;
      float atSoft = (AT_READ(.21 * atZ, atO + .6).g + AT_READ2(.133 * atZ, atO).g - 1.) * .8;
      atC *= 1. + atK * atAge * (atCloud * .24 + atSoft * .20);
      atC *= mix(vec3(1.), vec3(1.02, .985, .93), atK * atWall * atAge * smoothstep(0., .5, atCloud));
      #if AT_DETAIL > 1
        float atTooth = AT_READ(.9, atO).g - .5;
        atC *= 1. + atK * atTooth * .08;
        atBump = atPicked ? 0. : atK * (atTooth * .0035 + atSoft * .006) * mix(.4, 1.1, atOwn.z);
      #endif
      // splashed dirt above the ground
      float atDirt = (1. - smoothstep(.1, max(.35, 1.1 + atCloud * 1.2 + atSoft * .8), vAtHigh)) * atWall * atK * mix(.4, 1.1, atOwn.z);
      atC = mix(atC, atC * vec3(.60, .56, .50), atDirt * .75);
      atRough *= 1. + atK * atSoft * .3;
    }
    atGlossy = atPane * atGlass;
  }
  #elif AT_ROLE == 4 && AT_DETAIL > 1
  {
    float atFade = 1. - smoothstep(.03, .1, atPx);
    if (atFade > 0.) atC *= 1. + atDetail * atFade * (atNoise3(atP * 5.) - .5) * .10;
  }
  #endif
  #endif

  #if AT_ROLE == 3
    if (atLitter > .01) atC = atLeaves(atC, atP.xz, atLitter * atLevel, atPx);
  #elif AT_ROLE == 2
    if (atLitter > .01) atC = atLeaves(atC, atP.xz, atLitter * .3 * atLevel, atPx);
  #endif

  atC = mix(vec3(atLuma(atC)), atC, atSaturation);

  // ---- wet: level surfaces first get damp patches, then puddles; walls only darken ----
  float atGloss = 0., atPuddle = 0.;
  #if AT_ROLE != 7 && !defined(AT_DRY)
  if (atWet > .003) {
    float atSpread = atNoise(atP.xz * .16) * .65 + atNoise(atP.xz * .53 + 9.) * .35;
    float atDamp = clamp(atWet * 1.7 - (1. - atSpread) * .7, 0., 1.);
    float atEdge = mix(1.05, 1. - atPuddles, smoothstep(.35, 1., atWet));
    #if AT_ROLE == 0
      float atDarken = mix(atDark.x, atDark.w, smoothstep(.35, .6, atLuma(atC)));
      atPuddle = smoothstep(atEdge, atEdge + .08, atSpread) * smoothstep(.97, .995, atUp.y);
      atGloss = atDamp * atLevel;
    #elif AT_ROLE == 1
      float atDarken = atDark.w; atGloss = atDamp * atLevel * .5;
    #elif AT_ROLE == 2
      float atDarken = atDark.y;
      atPuddle = smoothstep(atEdge + .05, atEdge + .13, atSpread) * smoothstep(.97, .995, atUp.y) * .8;
      atGloss = atDamp * atLevel * .7;
    #elif AT_ROLE == 5
      float atDarken = mix(atDark.z, atDark.y * .55, atLevel); atGloss = atDamp * atLevel * .5;
    #else
      float atDarken = atDark.z; atDamp = atWet; atGloss = 0.;
    #endif
    atC *= 1. - atDarken * max(atDamp, atPuddle);
  }
  #endif

  // ---- snow: on everything that faces the sky, creeping out from drifts ----
  #ifdef AT_SNOW
  if (atSnow > .003) {
    float atDrift = atNoise(atP.xz * .35) * .55 + atNoise(atP.xz * 1.7) * .3 + atNoise(atP.xz * 6.) * .15;
    #if AT_ROLE < 2       // traffic clears a thin cover, so roads turn white last
      float atT = max(0., atSnow * 1.7 - .7) * 1.3;
    #else
      float atT = atSnow * 1.3;
    #endif
    float atCover = smoothstep(atDrift - .1, atDrift + .1, atT - .1);
    #if AT_ROLE == 4
      atCover *= smoothstep(.15, .6, atUp.y) * .92;
    #elif AT_ROLE == 7
      atCover *= smoothstep(.75, .95, atUp.y);
    #else
      atCover *= smoothstep(.38, .72, atUp.y);
    #endif
    vec3 atW = atSnowColor * (.93 + .1 * atDrift);
    #if AT_ROLE < 2       // wheel tracks: slush, with the road showing through
      if (atTracksBox.z > 0.) {
        vec2 atU = (atP.xz - atTracksBox.xy) / atTracksBox.z + .5;
        vec2 atI = step(0., atU) * step(atU, vec2(1.));
        float atT2 = texture2D(atTracks, atU).r * atI.x * atI.y;
        atW = mix(atW, atSnowColor * .55, smoothstep(0., .5, atT2) * .8);
        atCover *= 1. - .88 * smoothstep(.3, .85, atT2);
      }
      atCover *= .92;
    #endif
    atC = mix(atC, atW, atCover);
    atGloss *= 1. - atCover; atPuddle *= 1. - atCover; atBump *= 1. - atCover;
    atRough = mix(atRough, 1., atCover);
  }
  #endif

  diffuseColor.rgb = atC;
  atMirror = max(atGlossy, max(atGloss * .42 * min(atSheen, 1.6), atPuddle));
  #ifdef STANDARD
    roughnessFactor = clamp(roughnessFactor * atRough * mix(1., .42, atGloss * min(atSheen, 1.)), .05, 1.);
    roughnessFactor = mix(roughnessFactor, .07, atPuddle);
  #endif
  #if defined(AT_PICTURES) && defined(AT_NORMAL)
  if (atTilt.x != 0. || atTilt.y != 0.) {   // the picture's normal map; its axes come from how the picture lies on the ground
    vec3 atX = dFdx(-vViewPosition), atY = dFdy(-vViewPosition), atN = normalize(cross(atX, atY));
    vec2 atU = dFdx(atTiltQ), atW = dFdy(atTiltQ);
    vec3 atT = cross(atY, atN) * atU.x + cross(atN, atX) * atW.x, atB = cross(atY, atN) * atU.y + cross(atN, atX) * atW.y;
    float atS = inversesqrt(max(max(dot(atT, atT), dot(atB, atB)), 1e-20));
    normal = normalize(normal + (atT * atTilt.x + atB * atTilt.y) * atS * .8 * (1. - atPuddle));
  }
  #endif
  atBump *= 1. - smoothstep(.02, .07, atPx);   // finer than a pixel, relief would only flicker
  #if defined(AT_NORMAL) && AT_DETAIL > 1
  if (atBump != 0.) {     // bumps from the grain, without a normal map
    // Measured on the real face: generated meshes often carry normals that do not match it.
    vec3 atX = dFdx(-vViewPosition), atY = dFdy(-vViewPosition), atN = normalize(cross(atX, atY));
    vec3 atR1 = cross(atY, atN), atR2 = cross(atN, atX);
    float atDet = dot(atX, atR1);
    vec3 atSlope = (dFdx(atBump) * atR1 + dFdy(atBump) * atR2) / (abs(atDet) + 1e-9) * sign(atDet);
    normal = normalize(normal - clamp(atSlope, -.25, .25) * (1. - atPuddle));
  }
  #endif
}
`
  );
  var FRAGMENT_REFLECTION = (
    /* glsl */
    `
#ifdef AT_REFLECT
if (atMirror > .003) {
  vec3 atV = normalize(cameraPosition - vAtPos);
  float atF0 = .04 + .16 * min(1., atGlossy), atF = atF0 + (1. - atF0) * pow(1. - clamp(dot(atV, atUp), 0., 1.), 4.);
  vec3 atR = reflect(-atV, atUp);
  vec3 atSky = mix(atHorizon, atZenith, pow(clamp(atR.y * 1.6, 0., 1.), .7));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, atSky, clamp(atF * atMirror * atReflect * .85, 0., 1.));
}
#endif
`
  );
  var SurfaceLibrary = class {
    constructor() {
      this.uniforms = createSurfaceUniforms();
      this.known = /* @__PURE__ */ new Map();
      this.detail = 2;
      this.pictures = [];
      this.uniforms.atTile.value = createDetailTile();
    }
    /** Height map of the ground, so walls can be dirty just above it. */
    setGround(texture, x0, z0, width, depth, lowest) {
      this.uniforms.atGround.value = texture;
      this.uniforms.atGroundBox.value.set(x0, z0, 1 / width, 1 / depth);
      this.uniforms.atGroundLow.value = lowest;
    }
    /** Changing the detail recompiles the enhanced materials once. */
    setDetail(detail) {
      if (detail === this.detail) return;
      this.detail = detail;
      for (const material of this.known.keys()) material.needsUpdate = true;
    }
    /** Sets the picture of every surface at once; what is not listed goes back to the computed pattern. Only uniforms change, so nothing recompiles. */
    setImages(images) {
      const u = this.uniforms, list = [...new Set(SLOTS.flatMap((s) => {
        var _a, _b;
        return (_b = (_a = images[s]) == null ? void 0 : _a.picture) != null ? _b : [];
      }))];
      if (list.length !== this.pictures.length || list.some((p, i) => p !== this.pictures[i])) {
        const n = PICTURE_SIZE * PICTURE_SIZE * 4;
        for (const [uniform, key] of [[u.atPics, "colour"], [u.atReliefs, "relief"]]) {
          const data = new Uint8Array(n * list.length);
          list.forEach((p, i) => {
            data.set(p[key], i * n);
            p[key] = data.subarray(i * n, i * n + n);
          });
          uniform.value.dispose();
          uniform.value = list.length ? layers(PICTURE_SIZE, list.length, data) : blank();
        }
        this.pictures = list;
      }
      SLOTS.forEach((s, i) => {
        const g = images[s];
        if (g) u.atUse.value[i].set(list.indexOf(g.picture) + 1, 1 / g.size, (g.ownColours ? 1 : 0) + (g.mix ? 2 : 0), Math.max(0.02, g.picture.mean));
        else u.atUse.value[i].set(0, 1, 0, 1);
      });
    }
    has(material) {
      return this.known.has(material);
    }
    /** Adds the weather to one material. Safe to call twice; earlier patches are kept. */
    enhance(material, role, options = {}) {
      var _a, _b, _c, _d, _e;
      const m = material;
      const lit = m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial;
      if (!lit || this.known.has(material)) return false;
      const before = material.onBeforeCompile, key = material.customProgramCacheKey;
      this.known.set(material, { before, key });
      const oldKey = key === THREE3.Material.prototype.customProgramCacheKey ? () => before.toString() : () => key.call(material);
      const defines = [`#define AT_ROLE ${ROLES.indexOf(role)}`, `#define AT_TINT ${((_a = options.tint) != null ? _a : 1).toFixed(3)}`];
      if (options.evergreen) defines.push("#define AT_EVERGREEN");
      if (options.wetness === false) defines.push("#define AT_DRY");
      if (options.snow !== false) defines.push("#define AT_SNOW");
      if (options.reflection !== false && role !== "vehicle" && role !== "foliage") defines.push("#define AT_REFLECT");
      if (role === "building") defines.push(`#define AT_GLASS ${(_b = options.glass) != null ? _b : "0."}`, `#define AT_WALL ${(_c = options.wall) != null ? _c : "1."}`, `#define AT_HOUSE ${(_d = options.seed) != null ? _d : "0."}`);
      if (role === "foliage") defines.push(`#define AT_STEM ${(_e = options.stem) != null ? _e : "0."}`);
      if (role === "ground") defines.push(`#define AT_PAVED ${options.slot && options.slot !== "square" ? "false" : "true"}`);
      if (options.part) defines.push(`#define AT_PART ${options.part}`);
      if (options.face) defines.push(`#define AT_FACE ${options.face}`);
      const own = defines.join("\n"), slot = { value: options.slot ? SLOTS.indexOf(options.slot) : -1 };
      material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, this.uniforms, { atSlot: slot });
        shader.vertexShader = after(shader.vertexShader, "#include <common>", `${own}
${VERTEX_HEAD}`);
        shader.vertexShader = after(shader.vertexShader, "#include <fog_vertex>", VERTEX_MAIN);
        const head = [own, `#define AT_DETAIL ${this.detail}`];
        if (shader.fragmentShader.includes("#include <normal_fragment_begin>")) head.push("#define AT_NORMAL");
        if (renderer.capabilities.isWebGL2) head.push(`#define AT_PICTURES ${SLOTS.length}`, `#define AT_SLOT_GRASS ${SLOTS.indexOf("grass")}`, `#define AT_SLOT_SAND ${SLOTS.indexOf("sand")}`);
        shader.fragmentShader = after(shader.fragmentShader, "#include <common>", `${head.join("\n")}
${FRAGMENT_HEAD}`);
        const bent = "#include <normal_fragment_maps>";
        shader.fragmentShader = after(shader.fragmentShader, shader.fragmentShader.includes(bent) ? bent : "#include <emissivemap_fragment>", FRAGMENT_SURFACE);
        shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", () => `${FRAGMENT_REFLECTION}
#include <tonemapping_fragment>`);
      };
      material.customProgramCacheKey = () => `atmosphere|${this.detail}|${own}|${oldKey()}`;
      material.needsUpdate = true;
      return true;
    }
    dispose() {
      var _a;
      (_a = this.uniforms.atTile.value) == null ? void 0 : _a.dispose();
      for (const [material, { before, key }] of this.known) {
        material.onBeforeCompile = before;
        material.customProgramCacheKey = key;
        material.needsUpdate = true;
      }
      this.known.clear();
    }
  };
  function after(source, anchor, code) {
    if (!source.includes(anchor)) throw new Error(`atmosphere: this shader has no ${anchor}`);
    return source.replace(anchor, () => `${anchor}
${code}`);
  }

  // atmosphere/atmosphere.ts
  var REVISION4 = parseInt(THREE4.REVISION, 10);
  var WEATHER_NAMES = Object.keys(WEATHER);
  var SEASON_NAMES = Object.keys(SEASONS);
  var clamp01 = (v) => Math.min(1, Math.max(0, v));
  var mix = (a, b, t) => a + (b - a) * t;
  var smooth = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  var damp = (from, to, seconds, dt) => mix(from, to, 1 - Math.exp(-dt / Math.max(1e-4, seconds)));
  var around = (from, to, size) => ((to - from + size / 2) % size + size) % size - size / 2;
  var wrap = (v, size) => (v % size + size) % size;
  var Atmosphere = class {
    constructor(renderer, scene, options = {}) {
      this.renderer = renderer;
      this.scene = scene;
      this.fog = new THREE4.FogExp2(16777215, 2e-3);
      this.surfaces = new SurfaceLibrary();
      // --- differences between Three.js releases, all in one place ---
      /** Before r152 colours are not converted automatically. */
      this.manualColor = REVISION4 < 152;
      this.started = false;
      this.clock = 12;
      this.year = 1;
      this.wet = 0;
      this.snow = 0;
      this.lampsOn = null;
      this.lampSent = -1;
      this.focus = new THREE4.Vector3();
      this.center = new THREE4.Vector3();
      this.right = new THREE4.Vector3(1, 0, 0);
      this.up = new THREE4.Vector3(0, 0, 1);
      this.toLight = new THREE4.Vector3(0, 1, 0);
      this.lightDistance = 100;
      this.tmp = new THREE4.Color();
      /** The one call per frame. The first one takes the state over at once; dt = 0 does the same. */
      this.updateAtmosphere = (state, dt) => {
        const jump = !this.started || dt <= 0;
        this.started = true;
        this.advance(state, jump ? 0 : Math.min(dt, 0.25), jump);
        this.apply(state, dt);
        return this.frame;
      };
      var _a, _b, _c, _d, _e, _f, _g, _h, _i;
      const old = renderer;
      this.unit = REVISION4 >= 155 || old.physicallyCorrectLights === true || old.useLegacyLights === false ? Math.PI : 1;
      this.hooks = (_a = options.hooks) != null ? _a : {};
      this.viewDistance = (_b = options.viewDistance) != null ? _b : 0;
      this.quality = (_c = options.quality) != null ? _c : "high";
      const evening = LIGHT_KEYS.evening.map((k) => this.parse(k));
      const morning = LIGHT_KEYS.evening.map((k) => {
        var _a2;
        return this.parse((_a2 = LIGHT_KEYS.morning.find((m) => m.elevation === k.elevation)) != null ? _a2 : k);
      });
      this.keys = { evening, morning };
      this.weathers = Object.fromEntries(WEATHER_NAMES.map((n) => [n, this.parse(WEATHER[n])]));
      this.seasons = SEASON_NAMES.map((n) => this.parse(SEASONS[n]));
      this.moonColor = this.color(MOON.color);
      this.snowColor = this.color(SURFACE.snowColor);
      this.a = this.parse(LIGHT_KEYS.evening[0]);
      this.b = this.parse(LIGHT_KEYS.evening[0]);
      this.w = this.parse(WEATHER.clear);
      this.s = this.parse(SEASONS.summer);
      this.weights = { clear: 1, overcast: 0, rain: 0, fog: 0, snow: 0 };
      const before = { tone: renderer.toneMapping, exposure: renderer.toneMappingExposure, shadows: renderer.shadowMap.enabled, type: renderer.shadowMap.type, encoding: old.outputEncoding, space: old.outputColorSpace, fog: scene.fog, background: scene.background };
      renderer.toneMapping = THREE4.ACESFilmicToneMapping;
      if (this.manualColor) old.outputEncoding = 3001;
      else renderer.outputColorSpace = THREE4.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = REVISION4 >= 182 ? THREE4.PCFShadowMap : THREE4.PCFSoftShadowMap;
      this.sun = (_e = (_d = options.lights) == null ? void 0 : _d.sun) != null ? _e : new THREE4.DirectionalLight();
      this.hemisphere = (_g = (_f = options.lights) == null ? void 0 : _f.hemisphere) != null ? _g : new THREE4.HemisphereLight();
      this.ambient = (_i = (_h = options.lights) == null ? void 0 : _h.ambient) != null ? _i : new THREE4.AmbientLight();
      this.sky = createSkyMaterial();
      const all = [this.sun, this.sun.target, this.hemisphere, this.ambient];
      if (options.sky !== false) {
        all.push(createSkyDome(this.sky));
        scene.background = null;
      }
      this.added = all.filter((o) => !o.parent);
      scene.add(...this.added);
      scene.fog = this.fog;
      this.restore = () => {
        renderer.toneMapping = before.tone;
        renderer.toneMappingExposure = before.exposure;
        renderer.shadowMap.enabled = before.shadows;
        renderer.shadowMap.type = before.type;
        if (this.manualColor) old.outputEncoding = before.encoding;
        else if (before.space) old.outputColorSpace = before.space;
        scene.fog = before.fog;
        scene.background = before.background;
      };
      this.frame = {
        sunElevation: 0,
        sunDirection: new THREE4.Vector3(0, 1, 0),
        lightDirection: this.toLight,
        night: 0,
        lampLevel: 0,
        wetness: 0,
        snowAmount: 0,
        rain: 0,
        snowfall: 0,
        fogDensity: 0,
        exposure: 1,
        bloom: 0,
        ao: 0,
        zenith: new THREE4.Color(),
        horizon: new THREE4.Color(),
        season: 1,
        weather: this.weights
      };
      this.setQuality(this.quality);
    }
    /** Keeps the shadowed square around this point. Call it every frame with the car's position. */
    follow(point) {
      this.focus.set(point.x, point.y, point.z);
      this.placeLight();
    }
    /** Adds weather to one material. */
    enhance(material, role, options) {
      this.surfaces.enhance(material, role, options);
    }
    /** Walks a scene or a newly generated block. Already enhanced materials are skipped. */
    enhanceScene(root, classify) {
      root.traverse((object) => {
        const mesh = object;
        if (!mesh.isMesh || !mesh.material) return;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (this.surfaces.has(material)) continue;
          const found = classify(mesh, material);
          if (found) typeof found === "string" ? this.enhance(material, found) : this.enhance(material, found.role, found.options);
        }
      });
    }
    /** Top view of wheel tracks for the snow: red = depth, a square of `side` metres around x, z. */
    setTracks(texture, x = 0, z = 0, side = 0) {
      this.surfaces.uniforms.atTracks.value = texture;
      this.surfaces.uniforms.atTracksBox.value.set(x, z, texture ? side : 0);
    }
    setQuality(name) {
      var _a;
      this.quality = name;
      const q = QUALITY[name], shadow = this.sun.shadow;
      this.surfaces.setDetail(q.surface);
      this.sun.castShadow = q.shadowMap > 0;
      if (q.shadowMap && shadow.mapSize.x !== q.shadowMap) {
        shadow.mapSize.set(q.shadowMap, q.shadowMap);
        (_a = shadow.map) == null ? void 0 : _a.dispose();
        shadow.map = null;
      }
    }
    /** Puts the renderer, the scene and the materials back as they were. */
    dispose() {
      var _a;
      this.scene.remove(...this.added);
      (_a = this.sun.shadow.map) == null ? void 0 : _a.dispose();
      this.sun.shadow.map = null;
      this.sky.dispose();
      this.surfaces.dispose();
      this.restore();
    }
    /* ---------------- state: from what is asked to what is now ---------------- */
    advance(state, dt, jump) {
      var _a, _b, _c;
      const step = around(this.clock, state.timeOfDay, 24);
      const glide = jump || Math.abs(step) < 0.05 ? step : step * (1 - Math.exp(-dt / RATES.clock));
      this.clock = wrap(this.clock + glide, 24);
      const year = typeof state.season === "number" ? state.season : SEASON_NAMES.indexOf(state.season);
      this.year = wrap(this.year + around(this.year, year, 4) * (jump ? 1 : 1 - Math.exp(-dt / RATES.season)), 4);
      const asked = state.weather, weightOf = (n) => {
        var _a2;
        return typeof asked === "string" ? +(asked === n) : (_a2 = asked[n]) != null ? _a2 : 0;
      };
      let total = 0;
      for (const n of WEATHER_NAMES) total += weightOf(n);
      for (const n of WEATHER_NAMES) {
        const target = total > 0 ? weightOf(n) / total : +(n === "clear");
        this.weights[n] = jump ? target : damp(this.weights[n], target, RATES.weather, dt);
      }
      const s = this.blendSeason(), w = this.blendWeather(s);
      const wetTarget = (_a = state.wetness) != null ? _a : Math.max(w.wetness, s.damp * w.grey);
      const snowTarget = (_b = state.snowAmount) != null ? _b : Math.max(w.snow, s.snow);
      if (jump) {
        this.wet = wetTarget;
        this.snow = snowTarget;
        return;
      }
      const melting = Math.max(0, this.snow - snowTarget);
      const seconds = (from, to, rise, fall) => to > from ? rise : fall;
      this.snow = damp(this.snow, snowTarget, state.snowAmount !== void 0 ? RATES.weather : seconds(this.snow, snowTarget, RATES.snow, RATES.melt / s.warmth), dt);
      const wetGoal = (_c = state.wetness) != null ? _c : Math.max(wetTarget, Math.min(0.9, melting * 2));
      this.wet = damp(this.wet, wetGoal, state.wetness !== void 0 ? RATES.weather : seconds(this.wet, wetGoal, RATES.wet, RATES.dry / s.warmth), dt);
    }
    blendSeason() {
      const i = Math.floor(this.year) % 4, t = this.year - Math.floor(this.year);
      return lerpPreset(this.s, this.seasons[i], this.seasons[(i + 1) % 4], t);
    }
    /** The season comes first: its veil turns part of the clear weather into a grey sky. */
    blendWeather(season) {
      const shift = this.weights.clear * season.veil, out = this.w;
      let sum = 0;
      for (const n of WEATHER_NAMES) {
        const weight = this.weights[n] + (n === "clear" ? -shift : n === "overcast" ? shift : 0);
        if (weight <= 0) continue;
        sum += weight;
        lerpPreset(out, out, this.weathers[n], weight / sum);
      }
      return out;
    }
    /* ---------------- picture: lights, sky, fog, surfaces, hooks ---------------- */
    apply(state, dt) {
      var _a, _b, _c;
      const f = this.frame, w = this.w, s = this.s, u = this.surfaces.uniforms;
      const { elevation, azimuth } = sunPosition(this.clock, this.year);
      const key = this.lightKey(elevation);
      const night = smooth(1, -7, elevation);
      direction(azimuth, elevation, f.sunDirection);
      const moonlight = smooth(-5, -10, elevation), isMoon = elevation < -4.5;
      const share = w.sun * s.sun;
      if (isMoon) {
        direction(azimuth + 180, MOON.elevation, this.toLight);
        this.sun.color.copy(this.moonColor);
        this.sun.intensity = MOON.intensity * moonlight * mix(w.sun, 1, 0.15) * this.unit;
      } else {
        direction(azimuth, Math.max(SHADOW.minElevation, elevation), this.toLight);
        this.sun.color.copy(key.sun).lerp(WHITE, w.grey * 0.6);
        this.sun.intensity = key.sunIntensity * smooth(-4, 1, elevation) * share * this.unit;
      }
      const lift = mix(1, w.sky, mix(0.25, 1, key.daylight));
      this.hemisphere.color.copy(key.skyLight).lerp(this.grey(key.skyLight, 1.04), w.grey * 0.75);
      this.hemisphere.groundColor.copy(key.groundLight).lerp(this.grey(key.groundLight, 1.02), w.grey * 0.6);
      this.hemisphere.groundColor.lerp(WHITE, this.snow * 0.45 * key.daylight);
      this.hemisphere.intensity = key.hemisphere * lift * this.unit;
      this.ambient.color.copy(this.hemisphere.color);
      this.ambient.intensity = key.ambient * mix(1, 1.5, w.grey) * this.unit;
      f.exposure = key.exposure * mix(1, w.exposure, key.daylight) * s.exposure;
      this.renderer.toneMappingExposure = f.exposure;
      const k = this.sky.uniforms, dim = key.daylight;
      this.skyColor(f.zenith, key.zenith, w.zenith, w.grey, dim);
      this.skyColor(f.horizon, key.horizon, w.horizon, w.grey, dim);
      this.skyColor(k.skCloudLit.value, key.cloudLit, w.cloudLit, w.grey, dim);
      this.skyColor(k.skCloudShade.value, key.cloudShade, w.cloudShade, w.grey, dim);
      k.skZenith.value.copy(f.zenith);
      k.skHorizon.value.copy(f.horizon);
      k.skSunColor.value.copy(key.sun);
      k.skSun.value.copy(f.sunDirection);
      direction(azimuth + 180, MOON.elevation, k.skMoon.value);
      const open = 1 - w.grey;
      k.skLights.value.set(open * smooth(-3, 0, elevation), open * moonlight, open * smooth(-6, -13, elevation));
      k.skClouds.value = w.clouds;
      k.skDrift.value = (k.skDrift.value + dt * 16e-4) % 512;
      f.fogDensity = Math.max((_a = state.fogDensity) != null ? _a : w.fog, this.viewDistance > 0 ? 0.8 / this.viewDistance : 0);
      this.fog.density = f.fogDensity;
      this.fog.color.copy(f.horizon);
      if (this.manualColor) this.fog.color.convertLinearToSRGB();
      u.atWet.value = this.wet;
      u.atSnow.value = this.snow;
      u.atSaturation.value = w.saturation * s.saturation;
      u.atSnowColor.value.copy(this.snowColor);
      u.atLeafA.value.copy(s.leafA);
      u.atLeafB.value.copy(s.leafB);
      u.atLeafTint.value = s.leafTint;
      u.atGrassA.value.copy(s.grassA);
      u.atGrassB.value.copy(s.grassB);
      u.atGrassTint.value = s.grassTint;
      u.atLitter.value = s.litter;
      u.atZenith.value.copy(f.zenith);
      u.atHorizon.value.copy(f.horizon);
      f.sunElevation = elevation;
      f.night = night;
      f.lampLevel = clamp01(Math.max(night, smooth(6, -4, elevation)) + w.gloom * (1 - night));
      f.wetness = this.wet;
      f.snowAmount = this.snow;
      f.rain = this.weights.rain;
      f.snowfall = this.weights.snow;
      f.season = this.year;
      f.bloom = mix(POST.bloom.day, POST.bloom.night, f.lampLevel);
      f.ao = POST.ao.intensity * (1 - smooth(6e-3, 0.03, f.fogDensity) * 0.5);
      this.fitShadow();
      this.placeLight();
      const h = this.hooks;
      if (h.onLampLevel && Math.abs(f.lampLevel - this.lampSent) > 4e-3) {
        this.lampSent = f.lampLevel;
        h.onLampLevel(f.lampLevel);
      }
      if (this.lampsOn === null ? true : this.lampsOn ? f.lampLevel < 0.35 : f.lampLevel > 0.5) {
        this.lampsOn = f.lampLevel > 0.42;
        (_b = h.onLampSwitch) == null ? void 0 : _b.call(h, this.lampsOn);
      }
      (_c = h.onUpdate) == null ? void 0 : _c.call(h, f, dt);
    }
    /** The light of this sun height; mornings and evenings have their own table, merged at noon. */
    lightKey(elevation) {
      const pick = (keys, out) => {
        let i = 1;
        while (i < keys.length - 1 && keys[i].elevation < elevation) i++;
        return lerpPreset(out, keys[i - 1], keys[i], smoothT((elevation - keys[i - 1].elevation) / (keys[i].elevation - keys[i - 1].elevation)));
      };
      const evening = pick(this.keys.evening, this.a), morning = pick(this.keys.morning, this.b);
      const h = this.clock;
      return lerpPreset(evening, morning, evening, h < 1 ? 1 - h : smooth(11, 13, h));
    }
    skyColor(out, hour, weather, grey, daylight) {
      this.tmp.copy(weather).multiplyScalar(mix(0.035, 1, daylight * daylight)).lerp(hour, 0.22 * (1 - daylight));
      out.copy(hour).lerp(this.tmp, grey);
    }
    grey(color, gain) {
      const l = (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) * gain;
      return this.tmp.setRGB(l, l, l);
    }
    /* ---------------- shadow camera ---------------- */
    fitShadow() {
      const { radius: r, casterHeight, groundDrop } = SHADOW, camera = this.sun.shadow.camera;
      this.right.set(0, 1, 0).cross(this.toLight).normalize();
      this.up.copy(this.toLight).cross(this.right);
      const sin = Math.max(0.1, this.toLight.y), slack = r * Math.SQRT2 * Math.sqrt(1 - sin * sin);
      this.lightDistance = casterHeight / sin + slack;
      camera.left = camera.bottom = -r;
      camera.right = camera.top = r;
      camera.near = 0;
      camera.far = this.lightDistance + slack + groundDrop / sin;
      camera.updateProjectionMatrix();
      this.sun.shadow.bias = -SHADOW.bias / camera.far;
      this.sun.shadow.normalBias = SHADOW.normalBias * 2 * r / this.sun.shadow.mapSize.x;
      this.sun.shadow.radius = SHADOW.softness;
    }
    placeLight() {
      const texel = 2 * SHADOW.radius / this.sun.shadow.mapSize.x;
      const snap = (v) => Math.round(v / texel) * texel;
      this.center.copy(this.right).multiplyScalar(snap(this.focus.dot(this.right))).addScaledVector(this.up, snap(this.focus.dot(this.up))).addScaledVector(this.toLight, this.focus.dot(this.toLight));
      this.sun.target.position.copy(this.center);
      this.sun.position.copy(this.center).addScaledVector(this.toLight, this.lightDistance);
      this.sun.target.updateMatrixWorld();
      this.renderer.shadowMap.needsUpdate = true;
    }
    /* ---------------- colours ---------------- */
    color(input) {
      const c = new THREE4.Color(input);
      return this.manualColor ? c.convertSRGBToLinear() : c;
    }
    parse(preset) {
      return Object.fromEntries(Object.entries(preset).map(([k, v]) => [k, typeof v === "string" ? this.color(v) : v]));
    }
  };
  var WHITE = new THREE4.Color(1, 1, 1);
  var smoothT = (t) => {
    const c = clamp01(t);
    return c * c * (3 - 2 * c);
  };
  function lerpPreset(out, a, b, t) {
    for (const k in out) {
      const x = a[k], y = b[k];
      if (typeof x === "number") out[k] = mix(x, y, t);
      else {
        const p = x, q = y;
        out[k].setRGB(mix(p.r, q.r, t), mix(p.g, q.g, t), mix(p.b, q.b, t));
      }
    }
    return out;
  }
  function createAtmosphere(renderer, scene, options) {
    return new Atmosphere(renderer, scene, options);
  }

  // atmosphere/screen-fx.ts
  var THREE5 = __toESM(require_three_global(), 1);
  var REVISION6 = parseInt(THREE5.REVISION, 10);
  var QUAD = (
    /* glsl */
    `varying vec2 uvS; void main() { uvS = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
  );
  var DEPTH = (
    /* glsl */
    `
uniform sampler2D tDepth; uniform mat4 unproject;
float raw(vec2 p) { return texture2D(tDepth, p).x; }
vec3 view(vec2 p, float z) { vec4 v = unproject * vec4(vec3(p, z) * 2. - 1., 1.); return v.xyz / v.w; }
`
  );
  var ScreenFX = class {
    constructor(renderer, quality = "high") {
      this.renderer = renderer;
      /** false when the browser cannot copy the depth of the canvas; render() then does nothing. */
      this.supported = true;
      this.scene = new THREE5.Scene();
      this.camera = new THREE5.Camera();
      this.depth = null;
      this.half = null;
      this.glow = [];
      this.picture = null;
      this.size = new THREE5.Vector2();
      this.aoSamples = QUALITY[quality].aoSamples;
      this.bloom = QUALITY[quality].bloom;
      this.supported = "blitFramebuffer" in renderer.getContext();
      const pass = (uniforms, fragmentShader, extra = {}) => {
        const m = new THREE5.ShaderMaterial({ uniforms, vertexShader: QUAD, fragmentShader, depthTest: false, depthWrite: false, fog: false, ...extra });
        m.toneMapped = false;
        return m;
      };
      const depth = { value: null }, unproject = { value: new THREE5.Matrix4() }, picture = { value: null }, stride = { value: new THREE5.Vector2() };
      this.ao = pass(
        { tDepth: depth, unproject, scale: { value: 1 }, radius: { value: 1 }, texel: { value: new THREE5.Vector2() }, samples: { value: 12 }, up: { value: new THREE5.Vector3() } },
        /* glsl */
        `
      varying vec2 uvS; uniform float scale, radius, samples; uniform vec2 texel; uniform vec3 up;
      ${DEPTH}
      void main() {
        float z = raw(uvS);
        if (z >= .99999) { gl_FragColor = vec4(1.); return; }
        vec3 p = view(uvS, z);
        // Normal from the nearer neighbour on each side, so edges do not get a dark rim.
        vec3 l = p - view(uvS - vec2(texel.x, 0.), raw(uvS - vec2(texel.x, 0.))), r = view(uvS + vec2(texel.x, 0.), raw(uvS + vec2(texel.x, 0.))) - p;
        vec3 d = p - view(uvS - vec2(0., texel.y), raw(uvS - vec2(0., texel.y))), u = view(uvS + vec2(0., texel.y), raw(uvS + vec2(0., texel.y))) - p;
        vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
        float reach = min(radius * scale / -p.z, .22);
        float turn = fract(52.9829189 * fract(dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(.06711056, .00583715)))) * 6.2832;
        // On level ground low steps cast no shade: a kerb or the rim of a pavement would get a dark band.
        float level = smoothstep(.75, .85, dot(n, up));
        float sum = 0.;
        for (int i = 0; i < 24; i++) {
          float f = float(i); if (f >= samples) break;
          float a = turn + f * 2.39996, s = sqrt((f + .5) / samples) * reach;
          vec2 q = uvS + vec2(cos(a) * texel.x / texel.y, sin(a)) * s;
          vec3 v = view(q, raw(q)) - p; float d2 = dot(v, v);
          float w = max(0., 1. - d2 / (radius * radius)) * mix(1., smoothstep(.3, .45, dot(v, n)), level);
          sum += w * max(0., dot(v, n) / sqrt(d2 + 1e-5) - .12 - .0016 * -p.z);
        }
        gl_FragColor = vec4(vec3(1. - clamp(sum * 2.2 / samples, 0., 1.)), 1.);
      }`
      );
      this.shade = pass(
        { tDepth: depth, unproject, tAO: { value: null }, texel: { value: new THREE5.Vector2() }, strength: { value: 1 }, density: { value: 0 } },
        /* glsl */
        `
      varying vec2 uvS; uniform sampler2D tAO; uniform vec2 texel; uniform float strength, density;
      ${DEPTH}
      void main() {
        float z = raw(uvS);
        if (z >= .99999) { gl_FragColor = vec4(1.); return; }
        float d = -view(uvS, z).z, sum = 0., total = 0.;
        for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
          vec2 q = uvS + (vec2(float(x), float(y)) - 1.5) * texel;
          float w = 1. / (.02 + abs(-view(q, raw(q)).z - d) / (.02 * d + .05));
          sum += texture2D(tAO, q).x * w; total += w;
        }
        float haze = exp(-density * density * d * d);           // fog lies over the occlusion
        float near = smoothstep(1.2, 2.2, d);                   // leaves the cockpit alone
        float a = mix(1., pow(sum / total, strength), haze * near);
        gl_FragColor = vec4(mix(vec3(a), vec3(1.), .12 * vec3(.6, .7, 1.) * (1. - a)), 1.);
      }`,
        { blending: THREE5.CustomBlending, blendEquation: THREE5.AddEquation, blendSrc: THREE5.ZeroFactor, blendDst: THREE5.SrcColorFactor, transparent: true }
      );
      this.bright = pass(
        { tPicture: picture, texel: { value: new THREE5.Vector2() }, threshold: { value: POST.bloom.threshold } },
        /* glsl */
        `
      varying vec2 uvS; uniform sampler2D tPicture; uniform vec2 texel; uniform float threshold;
      void main() {
        vec3 c = vec3(0.);
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += min(texture2D(tPicture, uvS + (vec2(float(x), float(y)) - .5) * texel * 2.).rgb, 1.) * .25;
        gl_FragColor = vec4(c * smoothstep(threshold - .08, threshold + .08, max(c.r, max(c.g, c.b))), 1.);
      }`
      );
      this.blur = pass(
        { tPicture: picture, stride },
        /* glsl */
        `
      varying vec2 uvS; uniform sampler2D tPicture; uniform vec2 stride;
      void main() {
        vec3 c = texture2D(tPicture, uvS).rgb * .1964826;
        c += (texture2D(tPicture, uvS + stride * 1.411765).rgb + texture2D(tPicture, uvS - stride * 1.411765).rgb) * .2969069;
        c += (texture2D(tPicture, uvS + stride * 3.294118).rgb + texture2D(tPicture, uvS - stride * 3.294118).rgb) * .0944704;
        c += (texture2D(tPicture, uvS + stride * 5.176471).rgb + texture2D(tPicture, uvS - stride * 5.176471).rgb) * .0103814;
        gl_FragColor = vec4(c, 1.);
      }`
      );
      this.add = pass(
        { tPicture: picture, strength: { value: 0 } },
        /* glsl */
        `
      varying vec2 uvS; uniform sampler2D tPicture; uniform float strength;
      void main() { gl_FragColor = vec4(texture2D(tPicture, uvS).rgb * strength, 1.); }`,
        { blending: THREE5.CustomBlending, blendEquation: THREE5.AddEquation, blendSrc: THREE5.OneFactor, blendDst: THREE5.OneFactor, transparent: true }
      );
      const g = new THREE5.BufferGeometry();
      g.setAttribute("position", new THREE5.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      this.quad = new THREE5.Mesh(g, this.ao);
      this.quad.frustumCulled = false;
      this.scene.add(this.quad);
    }
    /** Call right after renderer.render(scene, camera), with nothing but the canvas as target. */
    render(camera, frame) {
      const { renderer } = this, ao = this.aoSamples > 0 && frame.ao > 0.01, glow = this.bloom && frame.bloom > 0.01;
      if (!this.supported || !ao && !glow || renderer.getRenderTarget()) return;
      const autoClear = renderer.autoClear, shadows = renderer.shadowMap.needsUpdate;
      renderer.autoClear = false;
      renderer.shadowMap.needsUpdate = false;
      this.fit();
      if (ao && this.copyDepth()) this.contact(camera, frame);
      if (glow) this.shine(frame);
      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
      renderer.shadowMap.needsUpdate = shadows;
    }
    dispose() {
      this.release();
      this.quad.geometry.dispose();
      for (const m of [this.ao, this.shade, this.bright, this.blur, this.add]) m.dispose();
    }
    contact(camera, frame) {
      const { width, height } = this.half, a = this.ao.uniforms, s = this.shade.uniforms;
      a.tDepth.value = this.depth.depthTexture;
      a.unproject.value.copy(camera.projectionMatrix).invert();
      a.scale.value = camera.projectionMatrix.elements[5] / 2;
      a.radius.value = POST.ao.radius;
      a.samples.value = this.aoSamples;
      a.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      a.texel.value.set(1 / width, 1 / height);
      this.draw(this.ao, this.half);
      s.tAO.value = this.half.texture;
      s.texel.value.set(1 / width, 1 / height);
      s.strength.value = frame.ao;
      s.density.value = frame.fogDensity;
      this.draw(this.shade, null);
    }
    shine(frame) {
      const { renderer } = this, [a, b] = this.glow, u = this.blur.uniforms, zero = new THREE5.Vector2();
      renderer.setRenderTarget(null);
      if (REVISION6 < 165) renderer.copyFramebufferToTexture(zero, this.picture);
      else renderer.copyFramebufferToTexture(this.picture, zero);
      this.bright.uniforms.tPicture.value = this.picture;
      this.bright.uniforms.texel.value.set(1 / this.size.x, 1 / this.size.y);
      this.draw(this.bright, a);
      for (const spread of [1, 2.2]) {
        u.tPicture.value = a.texture;
        u.stride.value.set(spread * POST.bloom.radius * 2 / a.width, 0);
        this.draw(this.blur, b);
        u.tPicture.value = b.texture;
        u.stride.value.set(0, spread * POST.bloom.radius * 2 / a.height);
        this.draw(this.blur, a);
      }
      this.add.uniforms.tPicture.value = a.texture;
      this.add.uniforms.strength.value = frame.bloom;
      this.draw(this.add, null);
    }
    draw(material, target) {
      this.quad.material = material;
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, this.camera);
    }
    /** Copies the canvas depth into a texture. Browsers insist on the same format on both sides. */
    copyDepth() {
      const gl = this.renderer.getContext(), { x: w, y: h } = this.size;
      const blit = () => {
        this.renderer.setRenderTarget(this.depth);
        const own = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, own);
      };
      if (this.depth) {
        blit();
        return true;
      }
      const kinds = [
        [THREE5.UnsignedInt248Type, THREE5.DepthStencilFormat],
        [THREE5.UnsignedIntType, THREE5.DepthFormat],
        [THREE5.FloatType, THREE5.DepthFormat]
      ];
      for (const [type, format] of kinds) {
        const t = new THREE5.WebGLRenderTarget(w, h, { minFilter: THREE5.NearestFilter, magFilter: THREE5.NearestFilter, stencilBuffer: format === THREE5.DepthStencilFormat });
        const d = new THREE5.DepthTexture(w, h, type);
        d.format = format;
        t.depthTexture = d;
        this.depth = t;
        this.renderer.setRenderTarget(t);
        while (gl.getError() !== gl.NO_ERROR) ;
        blit();
        if (gl.getError() === gl.NO_ERROR) return true;
        t.dispose();
        this.depth = null;
      }
      this.supported = false;
      console.warn("atmosphere: this browser cannot copy the canvas depth, contact shading is off");
      this.renderer.setRenderTarget(null);
      return false;
    }
    fit() {
      const s = this.renderer.getDrawingBufferSize(new THREE5.Vector2());
      if (s.equals(this.size)) return;
      this.release();
      this.size.copy(s);
      const make = (k) => {
        const t = new THREE5.WebGLRenderTarget(Math.max(1, Math.ceil(s.x / k)), Math.max(1, Math.ceil(s.y / k)), { minFilter: THREE5.LinearFilter, magFilter: THREE5.LinearFilter, depthBuffer: false });
        t.texture.generateMipmaps = false;
        return t;
      };
      this.half = make(2);
      this.glow = [make(4), make(4)];
      const Framebuffer = THREE5.FramebufferTexture;
      if (Framebuffer && REVISION6 >= 153) this.picture = new Framebuffer(s.x, s.y);
      else {
        const t = new THREE5.DataTexture(new Uint8Array(4), 1, 1, THREE5.RGBAFormat);
        t.format = 1022;
        t.image = { data: null, width: s.x, height: s.y };
        this.picture = t;
      }
      this.picture.minFilter = this.picture.magFilter = THREE5.LinearFilter;
      this.picture.generateMipmaps = false;
    }
    release() {
      var _a, _b, _c;
      (_a = this.depth) == null ? void 0 : _a.dispose();
      (_b = this.half) == null ? void 0 : _b.dispose();
      (_c = this.picture) == null ? void 0 : _c.dispose();
      for (const t of this.glow) t.dispose();
      this.depth = this.half = this.picture = null;
      this.glow = [];
      this.size.set(0, 0);
    }
  };
  return __toCommonJS(index_exports);
})();
