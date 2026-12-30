var GROUND = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // .three-global.cjs
  var require_three_global = __commonJS({
    ".three-global.cjs"(exports, module) {
      module.exports = window.THREE;
    }
  });

  // ground-surface.ts
  var ground_surface_exports = {};
  __export(ground_surface_exports, {
    ContactMap: () => ContactMap,
    GROUND_DEFAULTS: () => GROUND_DEFAULTS,
    GroundSurface: () => GroundSurface,
    createGroundNoise: () => createGroundNoise
  });
  var THREE = __toESM(require_three_global());
  var GROUND_DEFAULTS = {
    wetness: 0,
    puddleIntensity: 0.55,
    microNormalStrength: 1,
    colorVariationStrength: 1,
    soilGloss: 0.3,
    cover: 0,
    contactWalls: 0.3,
    contactCurbs: 0.2,
    contactTrees: 0.3
  };
  function createGroundNoise(size = 256) {
    const n = size, height = new Float32Array(n * n), patch = new Float32Array(n * n);
    const random = (x, y, s) => {
      let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
      h = Math.imul(h ^ h >>> 13, 1103515245);
      return ((h ^ h >>> 16) >>> 0) / 4294967296;
    };
    const add = (to, cells, amount, seed) => {
      const grid = Float32Array.from({ length: cells * cells }, (_, i) => random(i % cells, i / cells | 0, seed));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * cells, v = y / n * cells, i = u | 0, k = v | 0, i1 = (i + 1) % cells, k1 = (k + 1) % cells;
        let a = u - i, b = v - k;
        a = a * a * a * (a * (a * 6 - 15) + 10);
        b = b * b * b * (b * (b * 6 - 15) + 10);
        const top = grid[k * cells + i] * (1 - a) + grid[k * cells + i1] * a, low = grid[k1 * cells + i] * (1 - a) + grid[k1 * cells + i1] * a;
        to[y * n + x] += (top * (1 - b) + low * b) * amount;
      }
    };
    [[5, 0.4], [11, 0.28], [23, 0.17], [47, 0.1], [89, 0.05]].forEach(([c, a], i) => add(height, c, a, i + 1));
    [[4, 0.5], [9, 0.28], [19, 0.14], [43, 0.08]].forEach(([c, a], i) => add(patch, c, a, i + 20));
    const spread = (l) => {
      const order = Array.from(l.keys()).sort((a, b) => l[a] - l[b]), out = new Float32Array(l.length);
      order.forEach((at2, rank) => {
        out[at2] = rank / (l.length - 1);
      });
      return out;
    };
    const even = spread(patch), level = spread(height), data = new Uint8Array(n * n * 4);
    const at = (x, y) => height[(y + n) % n * n + (x + n) % n];
    let sum = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sum += (at(x + 1, y) - at(x - 1, y)) ** 2;
    const scale = 40 / Math.sqrt(sum / (n * n));
    const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = y * n + x;
      data[o * 4] = byte(127.5 + (at(x + 1, y) - at(x - 1, y)) * scale);
      data[o * 4 + 1] = byte(127.5 + (at(x, y + 1) - at(x, y - 1)) * scale);
      data[o * 4 + 2] = byte(level[o] * 255);
      data[o * 4 + 3] = byte(even[o] * 255);
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }
  var VERTEX_HEAD = (
    /* glsl */
    `
#ifndef GS_WORLD
varying vec3 vGsPos;
#endif
`
  );
  var VERTEX_MAIN = (
    /* glsl */
    `
#ifndef GS_WORLD
{
  vec4 gsW = vec4(transformed, 1.);
  #ifdef USE_BATCHING
    gsW = batchingMatrix * gsW;
  #endif
  #ifdef USE_INSTANCING
    gsW = instanceMatrix * gsW;
  #endif
  vGsPos = (modelMatrix * gsW).xyz;
}
#endif
`
  );
  var FRAGMENT_HEAD = (
    /* glsl */
    `
#ifndef GS_WORLD
varying vec3 vGsPos;
#define GS_WORLD vGsPos
#endif
uniform sampler2D gsNoise, gsContactMap;
uniform float gsWetness, gsPuddleIntensity, gsMicroNormal, gsColorVariation, gsSoilGloss, gsCover;
uniform vec3 gsContact, gsContactBox, gsSkyTop, gsSkyHorizon;
// Results for shaders that run later, such as a wet-road reflection:
float gsPuddle = 0.;      // 0-1, standing water; always 0 on soil and paint
float gsDamp = 0.;        // 0-1, wet film
float gsLevel = 1.;       // 1 = lies flat, 0 = steep
float gsShine = 1.;       // what is left of the gloss
`
  );
  var FRAGMENT_SURFACE = (
    /* glsl */
    `
{
  vec3 gsP = GS_WORLD, gsV = gsP - cameraPosition;
  vec3 gsX = dFdx(gsV), gsY = dFdy(gsV), gsUp = normalize(cross(gsX, gsY));   // the real face, not the smoothed normal
  if (dot(gsUp, gsV) > 0.) gsUp = -gsUp;
  gsLevel = smoothstep(.55, .95, gsUp.y);
  float gsOpen = 1. - gsCover;
  vec3 gsC = diffuseColor.rgb;

  // Two readings that never line up; soil and puddles share them.
  vec4 gsWide = texture2D(gsNoise, gsP.xz * .031), gsTuft = texture2D(gsNoise, gsP.zx * .137 + .37);
  float gsSpread = gsWide.a * .63 + gsTuft.a * .37, gsSoil = GS_SOIL;

  #ifdef GS_HAS_SOIL        // ---- grass and earth ----
  {
    float pixel = max(length(gsX), length(gsY)), close = 1. - smoothstep(.012, .06, pixel), middle = 1. - smoothstep(.12, .6, pixel);
    float on = gsSoil * gsOpen;
    vec4 grain = vec4(.5);  // read only where it shows; it starts from zero, so the edge is invisible
    if (close > 0.) grain = texture2D(gsNoise, gsP.xz * .83 + .11);
    #ifdef GS_NORMAL        // hollows of metres, tufts, and grain close to the eye
      vec2 slope = (gsWide.rg - .5) * .34 + (gsTuft.gr - .5) * .55 * middle + (grain.rg - .5) * .60 * close;
      normal = normalize(normal - (viewMatrix * vec4(slope.x, 0., slope.y, 0.)).xyz * gsMicroNormal * on * gsLevel);
    #endif
    float dry = smoothstep(.58, .86, gsSpread), lush = 1. - smoothstep(.16, .44, gsSpread);
    vec3 tone = 1. + vec3((gsTuft.a - .5) * .20 + (gsTuft.b - .5) * .10 * middle + (grain.b - .5) * .22 * close);
    tone *= mix(vec3(1.), vec3(1.15, 1.02, .86), dry) * mix(vec3(1.), vec3(.80, .90, .84), lush);
    gsC *= mix(vec3(1.), tone, gsColorVariation * on);
    gsC *= 1. - .17 * gsWetness * on * (.8 + .4 * lush);
    // Blades and crumbs shade each other, so little gloss survives, and only here and there.
    gsShine = mix(1., gsSoilGloss * mix(.35, 1.45, gsTuft.b * .6 + gsWide.b * .4) * (1. - .45 * gsWetness), on);
    #ifdef STANDARD
      roughnessFactor = max(roughnessFactor, .86 * on);
    #endif
  }
  #endif

  #ifdef GS_HAS_PAVING      // ---- pavement and paint ----
  if (gsWetness * gsOpen > .003 && gsSoil < 1.) {
    float wet = gsWetness * gsOpen, paint = GS_PAINT;
    float share = gsPuddleIntensity * smoothstep(.35, 1., wet) * .62;
    gsPuddle = smoothstep(.98 - share, 1.06 - share, gsSpread) * smoothstep(.97, .995, gsUp.y) * (1. - paint) * (1. - gsSoil);
    gsDamp = clamp(wet * 1.7 - (1. - gsSpread) * .7, 0., 1.) * (1. - gsSoil);
    gsC *= 1. - mix(.44, .07, paint) * max(gsDamp, gsPuddle);
    gsDamp *= gsLevel * mix(1., .5, paint);
    #ifdef STANDARD
      roughnessFactor = mix(roughnessFactor * mix(1., .45, gsDamp), .07, gsPuddle);
    #endif
    #ifdef GS_NORMAL        // water lies level, whatever the stones below do
      normal = normalize(mix(normal, (viewMatrix * vec4(gsUp, 0.)).xyz, gsPuddle));
    #endif
  }
  #endif

  if (gsContactBox.z > 0.) {
    vec2 u = (gsP.xz - gsContactBox.xy) / gsContactBox.z;
    float inside = 1. - smoothstep(.40, .5, max(abs(u.x), abs(u.y)));
    if (inside > 0.) gsC *= 1. - min(.6, dot(texture2D(gsContactMap, u + .5).rgb, gsContact)) * inside * gsLevel;
  }
  diffuseColor.rgb = gsC;
}
`
  );
  var FRAGMENT_LIGHT = (
    /* glsl */
    `
#ifdef GS_HAS_SOIL
  reflectedLight.directSpecular *= gsShine;
  reflectedLight.indirectSpecular *= gsShine;
#endif
`
  );
  var FRAGMENT_REFLECTION = (
    /* glsl */
    `
#if defined(GS_REFLECT) && defined(GS_HAS_PAVING)
if (max(gsPuddle, gsDamp) > .003) {
  vec3 gsE = normalize(cameraPosition - GS_WORLD);
  float gsF = .04 + .96 * pow(1. - clamp(gsE.y, 0., 1.), 4.);
  vec3 gsSky = mix(gsSkyHorizon, gsSkyTop, pow(clamp(gsE.y * 1.6, 0., 1.), .7));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gsSky, gsF * max(gsPuddle, gsDamp * .3) * .7);
}
#endif
`
  );
  var GroundSurface = class {
    constructor(parameters = {}) {
      /** Shared by every extended material: one write per frame updates the whole world. */
      __publicField(this, "uniforms", {
        gsNoise: { value: null },
        gsWetness: { value: 0 },
        gsPuddleIntensity: { value: 0 },
        gsMicroNormal: { value: 0 },
        gsColorVariation: { value: 0 },
        gsSoilGloss: { value: 0 },
        gsCover: { value: 0 },
        /** Darkening beside kerbs, walls, trees. */
        gsContact: { value: new THREE.Vector3() },
        gsContactMap: { value: null },
        /** Centre x, centre z, side in metres; side 0 = no map. */
        gsContactBox: { value: new THREE.Vector3() },
        /** Linear colours for the reflection in puddles; share your sky's own uniforms if you like. */
        gsSkyTop: { value: new THREE.Color(0.16, 0.36, 0.72) },
        gsSkyHorizon: { value: new THREE.Color(0.62, 0.76, 0.9) }
      });
      __publicField(this, "known", /* @__PURE__ */ new Map());
      __publicField(this, "noise", createGroundNoise());
      this.uniforms.gsNoise.value = this.uniforms.gsContactMap.value = this.noise;
      this.set({ ...GROUND_DEFAULTS, ...parameters });
    }
    /** Changes any of the parameters. Only uniforms change, nothing recompiles. */
    set(p) {
      const u = this.uniforms, unit = (v) => Math.min(1, Math.max(0, v));
      if (p.wetness !== void 0) u.gsWetness.value = unit(p.wetness);
      if (p.puddleIntensity !== void 0) u.gsPuddleIntensity.value = unit(p.puddleIntensity);
      if (p.microNormalStrength !== void 0) u.gsMicroNormal.value = p.microNormalStrength;
      if (p.colorVariationStrength !== void 0) u.gsColorVariation.value = p.colorVariationStrength;
      if (p.soilGloss !== void 0) u.gsSoilGloss.value = p.soilGloss;
      if (p.cover !== void 0) u.gsCover.value = unit(p.cover);
      if (p.contactCurbs !== void 0) u.gsContact.value.x = p.contactCurbs;
      if (p.contactWalls !== void 0) u.gsContact.value.y = p.contactWalls;
      if (p.contactTrees !== void 0) u.gsContact.value.z = p.contactTrees;
      return this;
    }
    /** Extends one material. Earlier onBeforeCompile patches are kept; a second call does nothing. */
    enhance(material, kind, options = {}) {
      const m = material;
      const lit = m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial;
      if (!lit || this.known.has(material)) return material;
      const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
      this.known.set(material, { compile, key });
      const oldKey = key === THREE.Material.prototype.customProgramCacheKey ? () => compile.toString() : () => key.call(material);
      const paint = kind === "marking" ? "1." : options.paint ? "smoothstep(.35, .6, dot(gsC, vec3(.2126, .7152, .0722)))" : "0.";
      const defines = ["#define GROUND_SURFACE", `#define GS_SOIL ${options.soilMask ? `(${options.soilMask})` : kind === "soil" ? "1." : "0."}`, `#define GS_PAINT ${paint}`];
      if (kind === "soil" || options.soilMask) defines.push("#define GS_HAS_SOIL");
      if (kind !== "soil" || options.soilMask) defines.push("#define GS_HAS_PAVING");
      if (options.reflection !== false) defines.push("#define GS_REFLECT");
      if (options.worldPosition) defines.push(`#define GS_WORLD ${options.worldPosition}`);
      const own = defines.join("\n");
      material.onBeforeCompile = (shader, renderer) => {
        compile.call(material, shader, renderer);
        Object.assign(shader.uniforms, this.uniforms);
        let v = shader.vertexShader, f = shader.fragmentShader;
        v = put(v, "#include <common>", `${own}
${VERTEX_HEAD}`);
        v = put(v, "#include <fog_vertex>", VERTEX_MAIN);
        const normal = f.includes("#include <normal_fragment_begin>") ? "\n#define GS_NORMAL" : "";
        f = put(f, "#include <common>", `${own}${normal}
${FRAGMENT_HEAD}`);
        f = put(f, "#include <emissivemap_fragment>", FRAGMENT_SURFACE, true);
        if (f.includes("#include <lights_fragment_end>")) f = put(f, "#include <lights_fragment_end>", FRAGMENT_LIGHT);
        f = put(f, "#include <tonemapping_fragment>", FRAGMENT_REFLECTION, true);
        shader.vertexShader = v;
        shader.fragmentShader = f;
      };
      material.customProgramCacheKey = () => `ground|${own}|${oldKey()}`;
      material.needsUpdate = true;
      return material;
    }
    /** Extends everything below an object. `classify` says what a material is; null leaves it alone. */
    enhanceScene(root, classify) {
      root.traverse((o) => {
        const mesh = o;
        if (!mesh.isMesh) return;
        for (const m of [].concat(mesh.material)) {
          if (this.known.has(m)) continue;
          const as = classify(mesh, m);
          if (as) this.enhance(m, ...Array.isArray(as) ? as : [as]);
        }
      });
    }
    has(material) {
      return this.known.has(material);
    }
    /** Connects a contact map, or removes it. */
    setContactMap(map) {
      this.uniforms.gsContactMap.value = map ? map.texture : this.noise;
      this.uniforms.gsContactBox.value = map ? map.box : new THREE.Vector3();
    }
    /** Gives the materials back as they were. */
    dispose() {
      for (const [m, { compile, key }] of this.known) {
        m.onBeforeCompile = compile;
        m.customProgramCacheKey = key;
        m.needsUpdate = true;
      }
      this.known.clear();
      this.noise.dispose();
    }
  };
  function put(source, anchor, code, before = false) {
    if (!source.includes(anchor)) throw new Error(`ground-surface: this shader has no ${anchor}`);
    return source.replace(anchor, () => before ? `${code}
${anchor}` : `${anchor}
${code}`);
  }
  var ContactMap = class {
    /** side: metres covered; reach: how far the darkening goes. */
    constructor(sources, side = 96, reach = 1.1, size = 512) {
      __publicField(this, "side", side);
      __publicField(this, "reach", reach);
      __publicField(this, "texture");
      __publicField(this, "box", new THREE.Vector3());
      __publicField(this, "canvas", document.createElement("canvas"));
      __publicField(this, "cells", /* @__PURE__ */ new Map());
      var _a;
      this.canvas.width = this.canvas.height = size;
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.generateMipmaps = false;
      this.texture.minFilter = THREE.LinearFilter;
      this.texture.flipY = false;
      const cell = (x, z) => {
        const k = `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
        let c = this.cells.get(k);
        if (!c) this.cells.set(k, c = { lines: [], trees: [] });
        return c;
      };
      [sources.curbs, sources.walls].forEach((set, kind) => set == null ? void 0 : set.forEach((line) => {
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32));
          const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          for (let k = 0; k < n; k++) {
            const m = at((k + 0.5) / n);
            cell(m[0], m[1]).lines.push([at(k / n), at((k + 1) / n), kind]);
          }
        }
      }));
      (_a = sources.trees) == null ? void 0 : _a.forEach((t) => cell(t[0], t[1]).trees.push(t));
    }
    /** Call it every frame; it returns true when the map was redrawn. */
    update(x, z) {
      const { side, box } = this;
      if (box.z && Math.max(Math.abs(x - box.x), Math.abs(z - box.y)) < side / 8) return false;
      box.set(x, z, side);
      const g = this.canvas.getContext("2d"), n = this.canvas.width, s = n / side, r = Math.ceil((side / 2 + 32) / 32);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#000";
      g.fillRect(0, 0, n, n);
      g.setTransform(s, 0, 0, s, n / 2 - x * s, n / 2 - z * s);
      g.lineCap = g.lineJoin = "round";
      const near = [];
      for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) {
        const c = this.cells.get(`${Math.floor(x / 32) + i},${Math.floor(z / 32) + k}`);
        if (c) near.push(c);
      }
      g.globalCompositeOperation = "lighten";
      for (let step = 1; step <= 6; step++) for (const kind of [0, 1]) {
        const v = Math.round(255 * (step / 6) ** 1.6);
        g.strokeStyle = kind ? `rgb(0,${v},0)` : `rgb(${v},0,0)`;
        g.lineWidth = 2 * this.reach * (1 - (step - 1) / 6);
        g.beginPath();
        for (const c of near) for (const [a, b, k] of c.lines) if (k === kind) {
          g.moveTo(a[0], a[1]);
          g.lineTo(b[0], b[1]);
        }
        g.stroke();
      }
      for (const c of near) for (const [tx, tz, tr] of c.trees) {
        const d = tr + this.reach, f = g.createRadialGradient(tx, tz, 0, tx, tz, d);
        f.addColorStop(0, "rgb(0,0,255)");
        f.addColorStop(tr / d, "rgb(0,0,200)");
        f.addColorStop(1, "rgb(0,0,0)");
        g.fillStyle = f;
        g.fillRect(tx - d, tz - d, d * 2, d * 2);
      }
      this.texture.needsUpdate = true;
      return true;
    }
    dispose() {
      this.texture.dispose();
      this.canvas.width = this.canvas.height = 0;
    }
  };
  return __toCommonJS(ground_surface_exports);
})();
