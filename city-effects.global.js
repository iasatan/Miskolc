var CITYFX = (() => {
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
      module.exports = window.THREE;
    }
  });

  // city-effects.ts
  var city_effects_exports = {};
  __export(city_effects_exports, {
    WINDOW_GLSL: () => WINDOW_GLSL,
    bakeShoreDistance: () => bakeShoreDistance,
    createGlassWindowMaterial: () => createGlassWindowMaterial,
    createLowPolyWater: () => createLowPolyWater,
    createSky: () => createSky,
    createStreetlightEffect: () => createStreetlightEffect,
    createWaterMaterial: () => createWaterMaterial
  });
  var THREE = __toESM(require_three_global());
  var REVISION2 = parseInt(THREE.REVISION, 10);
  var PHYSICAL = REVISION2 >= 155;
  var TO_SCREEN = `#include <tonemapping_fragment>
#include <${REVISION2 >= 154 ? "colorspace" : "encodings"}_fragment>`;
  function createSky() {
    return {
      zenith: { value: new THREE.Color(0.05, 0.27, 0.72) },
      horizon: { value: new THREE.Color(0.55, 0.82, 1) },
      sunDirection: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
      sunColor: { value: new THREE.Color(1, 0.92, 0.75) }
    };
  }
  var HASH = (
    /* glsl */
    `
float fxHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fxNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(fxHash(i), fxHash(i + vec2(1, 0)), f.x), mix(fxHash(i + vec2(0, 1)), fxHash(i + vec2(1, 1)), f.x), f.y);
}
`
  );
  var WAVES = [[0.86, 0.51, 31, 0.36], [-0.42, 0.91, 19, 0.28], [0.98, -0.2, 11.5, 0.21], [-0.7, -0.71, 6.7, 0.15]];
  var WATER_VERTEX = (
    /* glsl */
    `
uniform float uTime, uWaveHeight, uShoreRange;
uniform vec4 uShoreBox;
uniform sampler2D uShore;
attribute vec2 aFlow;     // optional current, metres per second
attribute vec3 aBank;     // optional, for narrow winding streams: 1 + metres to the bank, metres along, metres across; 0 = read the shore map
varying vec3 vWorld;
varying vec2 vFlow;
varying vec3 vBank;
varying float vCrest;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>

vec3 fxWaves(vec2 p) {
  vec3 o = vec3(0.);
  ${WAVES.map(([x, z, l, h]) => {
      const k = 2 * Math.PI / l;
      return `{ float a = ${k.toFixed(5)} * dot(vec2(${x.toFixed(3)}, ${z.toFixed(3)}), p) - ${Math.sqrt(9.81 * k).toFixed(4)} * uTime; o += ${h.toFixed(3)} * vec3(${(x * 0.7).toFixed(3)} * cos(a), sin(a), ${(z * 0.7).toFixed(3)} * cos(a)); }`;
    }).join("\n  ")}
  return o;
}

void main() {
  #include <begin_vertex>
  vec4 rest = modelMatrix * vec4(transformed, 1.);
  float shore = aBank.x > 0. ? aBank.x - 1. : texture2D(uShore, (rest.xz - uShoreBox.xy) / uShoreBox.zw).r * uShoreRange;
  vec3 wave = fxWaves(rest.xz - (aBank.x > 0. ? vec2(0.) : aFlow * uTime * .5)) * uWaveHeight * (.12 + .88 * smoothstep(0., 9., shore));   // calm at the shore
  vCrest = wave.y / max(uWaveHeight, .001);
  wave.xz *= smoothstep(2., 9., shore);         // the outline itself never moves sideways
  transformed += wave;                          // the surface may be moved and turned about y, but not tilted
  vFlow = aFlow; vBank = aBank;
  #include <project_vertex>
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.);
  vWorld = worldPosition.xyz;
  vec3 transformedNormal = normalize(normalMatrix * vec3(0., 1., 0.));
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`
  );
  var WATER_FRAGMENT = (
    /* glsl */
    `
uniform float uTime, uShoreRange, uDepthRange, uRain, uCloudy, uMirrorOn, uMirrorY;
uniform vec3 uShallow, uDeep, uFoam, uZenith, uHorizon, uSunDir, uSunColor;
uniform vec4 uShoreBox;
uniform sampler2D uShore, uMirror;
uniform mat4 uMirrorMatrix;
varying vec3 vWorld;
varying vec2 vFlow;
varying vec3 vBank;
varying float vCrest;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${HASH}
// turns a point so that x runs along the current
vec2 fxFlow(vec2 p, vec2 flow) { vec2 d = dot(flow, flow) > .001 ? normalize(flow) : vec2(.8, .6); return vec2(dot(p, d), dot(p, vec2(-d.y, d.x))); }
void main() {
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 V = toEye / dist;
  vec2 P = vWorld.xz;
  float px = dist * .0016 / max(.06, abs(V.y));               // metres of water under one pixel

  // One normal per triangle. Far away a triangle is smaller than a pixel, so the surface calms down instead of flickering.
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (N.y < 0.) N = -N;
  N = normalize(mix(N, vec3(0., 1., 0.), .92 * smoothstep(60., 330., dist)));

  bool stream = vBank.x > 0.;
  float shore = stream ? vBank.x - 1. : texture2D(uShore, (P - uShoreBox.xy) / uShoreBox.zw).r * uShoreRange;

  // Two noise layers drifting against each other: patches of colour, broken foam and glints.
  // They float with the current; in a stream they follow its bends.
  vec2 A = stream ? vBank.yz - vec2(uTime * 1.1, 0.) : P - vFlow * uTime;
  float n1 = fxNoise(A * .33 + uTime * vec2(.16, .11)), n2 = fxNoise(A * .87 - uTime * vec2(.21, -.13));
  float churn = n1 * n2;

  // Shallow teal to deep navy; every facet a tone of its own from its slope and height.
  float depth = stream ? .55 * smoothstep(.2, 1.9, shore + (n1 - .5) * .7) : smoothstep(.5, uDepthRange, shore + (n1 - .5) * 6. * smoothstep(2., 9., shore));
  vec3 color = mix(uShallow, uDeep, depth);
  color *= max(1. + vCrest * .35 + dot(N.xz, vec2(.8, .6)) * 4.4 + (n1 - .5) * .14, .35);
  /*water-color*/

  if (uRain > 0.) {                                          // rings of falling drops
    vec2 q = P * 1.3, c = floor(q), o = fract(q) - .5 - (vec2(fxHash(c), fxHash(c + 9.)) - .5) * .4;
    float t = fract(uTime * (.7 + .5 * fxHash(c + 3.)) + fxHash(c + 5.)), r = length(o);
    N = normalize(N + vec3(o.x, 0., o.y) / max(r, .03) * sin((r - t * .4) * 40.) * smoothstep(.1, 0., abs(r - t * .4)) * (1. - t) * .4 * uRain * (1. - smoothstep(.04, .25, px)));
  }

  // Foam: a soft breathing edge at the shore and around piers, a second broken line, and flecks on the crests.
  float breath = .5 + .5 * sin(uTime * .8 + n1 * 5.), soft = .35 + px;
  float edge = stream ? .10 + n2 * .22 : .35 + n1 * 1.1 + breath * .4;
  float foam = 1. - smoothstep(edge * .45, edge + (stream ? .06 : soft), shore);
  foam = max(foam, (1. - smoothstep(.12, .3 + px, abs(shore - 2.6 - breath * .9 - n1 * 1.6))) * smoothstep(.45, .7, n2) * .4 * (stream ? 0. : 1.));
  vec2 f = stream ? A * 1.9 : fxFlow(A, vFlow);                       // flecks: short strokes along the current, only on wave crests
  float fleck = fxNoise(f * vec2(.55, 2.6) + uTime * vec2(.10, .04)) * fxNoise(f * vec2(.9, 4.1) - uTime * vec2(.13, .05));
  foam = max(foam, stream ? smoothstep(.40, .47, fleck) * .6 * (1. - smoothstep(.05, .3, px)) * smoothstep(.15, .4, shore)
    : smoothstep(.50, .60, fleck + vCrest * .10) * smoothstep(-.1, .6, vCrest) * .5 * (1. - smoothstep(.15, .7, px)) * smoothstep(1., 4., shore));
  foam *= 1. - smoothstep(140., 330., dist);
  color = mix(color, uFoam, foam);

  // The scene's own lights, so water darkens at night together with everything else.
  vec3 light = ambientLightColor;
  #if NUM_HEMI_LIGHTS > 0
    light += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5 + .5 * N.y);
  #endif
  float open = 1.;
  #if NUM_DIR_LIGHTS > 0
    open = getShadowMask();
    light += directionalLights[0].color * max(dot((viewMatrix * vec4(N, 0.)).xyz, directionalLights[0].direction), 0.) * open;
  #endif
  color *= light * ${PHYSICAL ? "RECIPROCAL_PI" : "1."};

  // Sky in the facets: a cheap gradient, or a ready-made picture of the city if there is one.
  vec3 R = reflect(-V, normalize(vec3(N.x * .8, 1., N.z * .8))); R.y = abs(R.y);
  float fresnel = min(.04 + .96 * pow(1. - max(dot(N, V), 0.), 4.2), .8);
  vec3 sky = mix(uHorizon, uZenith, pow(clamp(R.y * 1.6, 0., 1.), .7));
  if (uMirrorOn > .5 && abs(vWorld.y - uMirrorY) < 1.) {
    vec4 c = uMirrorMatrix * vec4(vWorld.x, uMirrorY, vWorld.z, 1.);
    vec4 m = texture2D(uMirror, clamp(c.xy / c.w + N.xz * vec2(.22, .30) * clamp(14. / dist + .25, 0., 1.), .002, .998));
    sky = mix(sky, pow(m.rgb, vec3(2.2)), m.a);
  }
  color = mix(color, sky, fresnel * .7 * (1. - foam * .8));

  // Sun: whole facets light up, and the noise breaks them into glints.
  float s = max(dot(R, uSunDir), 0.);
  color += uSunColor * (pow(s, 220.) * 2.2 + pow(s, 34.) * .22 * smoothstep(.2, .5, churn + .15)) * (1. - uCloudy) * mix(.35, 1., open) * (1. - foam * .6);

  gl_FragColor = vec4(color, 1.);
  ${TO_SCREEN}
  #include <fog_fragment>
}`
  );
  function createWaterMaterial(options = {}) {
    var _a, _b;
    const sky = options.sky || createSky();
    const material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]),
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      lights: true,
      fog: true
    });
    const shore = options.shore;
    Object.assign(material.uniforms, {
      uTime: { value: 0 },
      uWaveHeight: { value: (_a = options.waveHeight) != null ? _a : 0.45 },
      uShallow: { value: options.shallow || new THREE.Color(4e-3, 0.42, 0.46) },
      uDeep: { value: options.deep || new THREE.Color(3e-3, 0.085, 0.21) },
      uFoam: { value: new THREE.Color(0.72, 0.95, 0.96) },
      uDepthRange: { value: (_b = options.depthRange) != null ? _b : 30 },
      uShore: { value: shore ? shore.texture : null },
      uShoreBox: { value: shore ? shore.box : new THREE.Vector4(0, 0, 1, 1) },
      uShoreRange: { value: shore ? shore.range : 0 },
      uRain: { value: 0 },
      uCloudy: { value: 0 },
      uZenith: sky.zenith,
      uHorizon: sky.horizon,
      uSunDir: sky.sunDirection,
      uSunColor: sky.sunColor,
      // optional: a picture of the scene mirrored at height uMirrorY, if the game already draws one
      uMirror: { value: null },
      uMirrorOn: { value: 0 },
      uMirrorY: { value: 0 },
      uMirrorMatrix: { value: new THREE.Matrix4() }
    });
    return material;
  }
  function bakeShoreDistance(distance, box, range = 32, size = 256) {
    const k = size / Math.max(box.z, box.w), w = Math.max(2, Math.round(box.z * k)), h = Math.max(2, Math.round(box.w * k)), data = new Uint8Array(w * h * 4);
    for (let j = 0, i = 0; j < h; j++) for (let l = 0; l < w; l++, i += 4) {
      data[i] = Math.max(0, Math.min(255, distance(box.x + (l + 0.5) / w * box.z, box.y + (j + 0.5) / h * box.w) / range * 255));
      data[i + 3] = 255;
    }
    const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return { texture, box, range };
  }
  function createLowPolyWater(width, height, segments, options = {}) {
    let geometry = options.geometry;
    if (!geometry) {
      const cell = Math.max(width, height) / segments, nx = Math.max(1, Math.round(width / cell)), nz = Math.max(1, Math.round(height / cell));
      geometry = new THREE.PlaneGeometry(width, height, nx, nz).rotateX(-Math.PI / 2);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = i % (nx + 1), z = Math.floor(i / (nx + 1)), r = (n) => {
          const s = Math.sin(i * 127.1 + n) * 43758.5453;
          return s - Math.floor(s) - 0.5;
        };
        if (x && x < nx) p.setX(i, p.getX(i) + r(1) * cell * 0.55);
        if (z && z < nz) p.setZ(i, p.getZ(i) + r(7) * cell * 0.55);
      }
    }
    const material = createWaterMaterial(options);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    if (!options.shore) {
      const box = new THREE.Vector4(-width / 2, -height / 2, width, height);
      const map = bakeShoreDistance((x, z) => Math.min(x + width / 2, width / 2 - x, z + height / 2, height / 2 - z), box);
      const u = material.uniforms, world = new THREE.Vector4().copy(box);
      u.uShore.value = map.texture;
      u.uShoreBox.value = world;
      u.uShoreRange.value = map.range;
      mesh.onBeforeRender = () => {
        const e = mesh.matrixWorld.elements;
        world.set(box.x + e[12], box.y + e[14], box.z, box.w);
      };
    }
    geometry.computeBoundingSphere();
    if (geometry.boundingSphere) geometry.boundingSphere.radius += material.uniforms.uWaveHeight.value * 2;
    mesh.update = (dt) => {
      material.uniforms.uTime.value = (material.uniforms.uTime.value + dt) % 3600;
    };
    return mesh;
  }
  var BEAM = 0;
  var GLOW = 1;
  var DISK = 2;
  function lampGeometry(h, r, disk) {
    const ROWS = 4, position = [], normal = [], color = [], part = [];
    const cone = new THREE.ConeGeometry(r, h, 14, ROWS, true).translate(0, h / 2, 0), flat = cone.toNonIndexed(), P = flat.attributes.position, N = flat.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const t = P.getY(i) / h;
      position.push(P.getX(i), P.getY(i), P.getZ(i));
      normal.push(N.getX(i), N.getY(i), N.getZ(i));
      color.push(1, 0.86 + 0.14 * t, 0.7 + 0.3 * t, 0.4 * Math.pow(t, 1.7));
      part.push(BEAM);
    }
    cone.dispose();
    flat.dispose();
    const quad = (kind, corner, alpha) => {
      const cw = [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]];
      for (const [x, y] of kind === DISK ? cw : cw.reverse()) {
        position.push(...corner(x, y));
        normal.push(x, y, 0);
        color.push(1, 1, 1, alpha);
        part.push(kind);
      }
    };
    quad(GLOW, () => [0, h, 0], 1);
    if (disk) quad(DISK, (x, y) => [x * r * 1.35, 0.07, y * r * 1.35], 0.5);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 4));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1));
    return g;
  }
  var LAMP_VERTEX = (
    /* glsl */
    `
attribute vec4 color;
attribute float aPart;
varying vec4 vColor;
varying vec2 vCorner;
varying float vPart, vFacing, vDist;
void main() {
  mat4 place = modelMatrix;
  #ifdef USE_INSTANCING          // a game may compile its materials ahead without the instances
    place = place * instanceMatrix;
  #endif
  vec4 world = place * vec4(position, 1.);
  vec4 mv = viewMatrix * world;
  vColor = color; vCorner = normal.xy; vPart = aPart; vFacing = 1.;
  if (aPart == ${BEAM}.) {
    // seen edge-on the beam is thin: that hides the outline of the cone
    vFacing = dot(normalize(mat3(place) * normal), normalize(cameraPosition - world.xyz));
  } else if (aPart == ${GLOW}.) {
    float d = max(-mv.z, .1), size = max(length(place[1].xyz) * 1.5, d * .012);   // never smaller than a few pixels
    mv.xyz *= 1. - min(.6 / d, .5);                                               // in front of the lamp head
    mv.xy += normal.xy * size;
  }
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
  );
  var LAMP_FRAGMENT = (
    /* glsl */
    `
uniform vec3 uColor;
uniform float uLevel, uHaze;
#ifdef USE_FOG
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear, fogFar;
  #endif
#endif
varying vec4 vColor;
varying vec2 vCorner;
varying float vPart, vFacing, vDist;
void main() {
  float a, r = length(vCorner), fade = 1.;
  if (vPart < .5) a = vColor.a * pow(max(vFacing, 0.), 1.6) * smoothstep(1., 7., vDist) * mix(.45, 1.3, uHaze);
  else if (vPart < 1.5) { float g = max(1. - r, 0.); a = g * g * g * .55 + pow(g, 14.) * 1.6; a += max(1. - abs(vCorner.y) * 26., 0.) * g * g * .22; }  // halo, core, thin flare
  else { float g = max(1. - r * r, 0.); a = vColor.a * g * g; }
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      fade = exp(-fogDensity * fogDensity * vDist * vDist * .6);
    #else
      fade = 1. - smoothstep(fogNear, fogFar, vDist);
    #endif
  #endif
  a *= uLevel * fade;
  if (a < .002) discard;
  gl_FragColor = vec4(uColor * vColor.rgb, a);
  ${TO_SCREEN}
}`
  );
  function createStreetlightEffect(color, intensity, coneHeight, coneRadius, options = {}) {
    var _a;
    const tint = new THREE.Color(color), group = new THREE.Group(), geometry = lampGeometry(coneHeight, coneRadius, options.groundDisk !== false);
    const material = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uColor: { value: tint }, uLevel: { value: intensity }, uHaze: { value: 0 } }),
      vertexShader: LAMP_VERTEX,
      fragmentShader: LAMP_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      // the disk lies on the road
      toneMapped: false
      // it is added to a finished picture: keep the warm colour
    });
    const m = new THREE.Matrix4(), head = new THREE.Vector3(), near = [];
    const lights = Array.from({ length: (_a = options.lights) != null ? _a : 1 }, () => {
      const l = new THREE.PointLight(tint, 0, coneHeight * 3.4, PHYSICAL ? 1.6 : 1.8);
      l.castShadow = false;
      group.add(l);
      return l;
    });
    const reach = coneHeight * 7, power = intensity * (PHYSICAL ? coneHeight * coneHeight * 0.9 : 0.6);
    let level = 1;
    const effect = {
      group,
      lights,
      mesh: void 0,
      place(places) {
        if (effect.mesh) {
          group.remove(effect.mesh);
          effect.mesh.dispose();
        }
        const mesh = effect.mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, places.length));
        mesh.count = places.length;
        places.forEach((p, i) => {
          var _a2;
          const s = (_a2 = p.scale) != null ? _a2 : 1;
          mesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(p.x, p.y, p.z));
        });
        mesh.frustumCulled = false;
        mesh.castShadow = mesh.receiveShadow = false;
        mesh.renderOrder = 2;
        group.add(mesh);
        effect.update(head.set(0, 0, 0));
      },
      setLevel(v, haze = 0) {
        level = v;
        material.uniforms.uLevel.value = v * intensity;
        material.uniforms.uHaze.value = haze;
        effect.mesh.visible = v > 3e-3;
        if (!effect.mesh.visible) for (const l of lights) l.intensity = 0;
      },
      update(eye) {
        if (!lights.length || level <= 3e-3) return;
        const a = effect.mesh.instanceMatrix.array, n = effect.mesh.count;
        near.length = 0;
        for (let i = 0; i < n; i++) {
          const o = i * 16, dx = a[o + 12] - eye.x, dz = a[o + 14] - eye.z, d = dx * dx + dz * dz;
          if (d > reach * reach || !a[o + 5]) continue;
          let k = near.length;
          while (k > 0 && near[k - 1].d > d) k--;
          if (k <= lights.length) {
            near.splice(k, 0, { d, i });
            if (near.length > lights.length + 1) near.pop();
          }
        }
        const end = Math.min(reach, near.length > lights.length ? Math.sqrt(near[lights.length].d) : reach);
        lights.forEach((l, k) => {
          const q = near[k];
          if (!q) {
            l.intensity = 0;
            return;
          }
          effect.mesh.getMatrixAt(q.i, m);
          l.position.set(0, coneHeight * 0.93, 0).applyMatrix4(m);
          l.intensity = power * level * Math.min(1, Math.max(0, (end - Math.sqrt(q.d)) / (coneHeight * 0.8)));
        });
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        effect.mesh.dispose();
      }
    };
    effect.place([{ x: 0, y: 0, z: 0 }]);
    return effect;
  }
  var WINDOW_GLSL = (
    /* glsl */
    `
vec3 fxWindow(inout vec3 glass, vec2 uv, float seed, vec3 N, vec3 V, float night, float chance, vec3 zenith, vec3 horizon, vec3 sunDir, vec3 sunColor) {
  vec4 h = fract(sin(vec4(12.9898, 78.233, 37.719, 93.989) * (seed + 1.37)) * 4375.5453);
  float px = max(fwidth(uv.x), fwidth(uv.y)), near = 1. - smoothstep(.03, .13, px);     // details end before they flicker

  // A room behind the pane: where does the line of sight hit the walls of a box? No geometry, no texture.
  vec3 T = normalize(vec3(N.z, 1e-4, -N.x)), B = cross(N, T);
  vec3 d = vec3(-dot(V, T), -dot(V, B), max(dot(V, N), .08));
  vec3 t = vec3((step(0., d.xy) - uv) / (d.xy + step(abs(d.xy), vec2(1e-4)) * 1e-3), .9 / d.z);
  float hit = min(min(abs(t.x), abs(t.y)), t.z);
  vec3 q = vec3(uv, 0.) + d * hit;
  float wall = hit == t.z ? 1. : hit == abs(t.y) ? (d.y > 0. ? 1.1 : .45) : .74;        // back wall; ceiling, floor; sides
  if (hit == t.z) wall *= 1. - .55 * step(abs(q.x - .2 - h.x * .6), .16) * step(q.y, .3 + h.y * .4) * near;     // a piece of furniture
  // curtains at the sides, or a blind from the top
  float open = .5 - .30 * h.z * h.z, side = abs(uv.x - .5), fold = .82 + .18 * sin(uv.x * 46. + h.x * 9.) * near;
  float cloth = h.w < .55 ? smoothstep(open, open + .02 + px, side) : h.w < .8 ? smoothstep(1. - h.y * .75, 1.01 - h.y * .75 + px, uv.y) : 0.;

  // Night: lamps go on one after the other. The lamp hangs in the room, so the light falls off towards the corners.
  float on = step(h.y, chance) * smoothstep(.15 + .5 * h.x, .3 + .5 * h.x, night);
  float lamp = 1. / (1. + 3.2 * dot(q - vec3(.5, .8, .5), q - vec3(.5, .8, .5)));
  vec2 e = abs(uv - .5) * 2.; float vignette = 1. - .45 * smoothstep(.5, 1.05, max(e.x, e.y));
  vec3 tone = h.z < .08 ? vec3(.30, .48, .95) : mix(vec3(1., .50, .16), vec3(1., .78, .48), h.z);              // now and then a TV
  vec3 lit = tone * mix(wall * (.25 + .95 * lamp), .50 * fold, cloth * .85) * vignette * (.45 + .5 * h.x);

  // Day: what is behind the glass is dim, the sky in front of it is bright. Every pane hangs at a slightly different angle.
  vec3 n = normalize(N + (T * (h.x - .5) + B * (h.y - .5)) * .07), R = reflect(-V, n);
  float up = R.y + (.10 + .06 * step(.5, fract(R.x * 2.7 + R.z * 3.1 + h.w * .2))) * -1.;                       // blocky skyline across the street
  float cloud = smoothstep(.1, .5, sin(R.x * 5. + R.y * 9.) * sin(R.z * 6. - R.y * 7. + 1.) + .1) * .35;
  vec3 sky = mix(horizon, zenith, pow(clamp(R.y * 1.6, 0., 1.), .7));
  sky = mix(horizon * vec3(.34, .36, .42), mix(sky, horizon * 1.1, cloud), smoothstep(-.015, .015 + px * .4, up));
  float fresnel = .20 + .70 * pow(1. - clamp(dot(n, V), 0., 1.), 3.);
  vec3 room = glass * mix(.35 + .5 * wall * wall, 1., .3) + vec3(.34, .32, .29) * cloth * fold * .6;
  glass = room * (1. - fresnel);
  return sky * fresnel * (1. - on * .6) + sunColor * pow(max(dot(R, sunDir), 0.), 180.) * 1.4 * (1. - night) + lit * on;
}
`
  );
  function createGlassWindowMaterial(isNight, lightsOnChance, options = {}) {
    var _a;
    const sky = options.sky || createSky();
    const material = new THREE.MeshStandardMaterial({ color: (_a = options.color) != null ? _a : 2771558, roughness: 0.12, metalness: 0 });
    const uniforms = {
      uNight: { value: isNight ? 1 : 0 },
      uChance: { value: lightsOnChance },
      uZenith: sky.zenith,
      uHorizon: sky.horizon,
      uSunDir: sky.sunDirection,
      uSunColor: sky.sunColor
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPane; varying vec3 vPaneN, vPaneW; varying float vPaneSeed;").replace(
        "#include <project_vertex>",
        /* glsl */
        `#include <project_vertex>
        { mat4 place = modelMatrix;
          #ifdef USE_INSTANCING
            place = modelMatrix * instanceMatrix;
          #endif
          vPane = uv; vPaneN = mat3(place) * normal; vPaneW = (place * vec4(transformed, 1.)).xyz;
          vPaneSeed = mod(dot(floor(place[3].xyz * 4. + .5), vec3(1., 7.31, 3.77)), 977.); }`
      );
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
uniform float uNight, uChance; uniform vec3 uZenith, uHorizon, uSunDir, uSunColor;
        varying vec2 vPane; varying vec3 vPaneN, vPaneW; varying float vPaneSeed;
${WINDOW_GLSL}`).replace(
        "#include <emissivemap_fragment>",
        /* glsl */
        `#include <emissivemap_fragment>
        { vec2 cell = min(floor(vPane), ceil(vPane) - 1.);     // uv = 1 still belongs to the first window
          totalEmissiveRadiance += fxWindow(diffuseColor.rgb, clamp(vPane - cell, 0., 1.), floor(vPaneSeed + .5) + cell.x * 3. + cell.y * 41.,   // rounded: interpolation is never exact
            normalize(vPaneN), normalize(cameraPosition - vPaneW), uNight, uChance, uZenith, uHorizon, uSunDir, uSunColor); }`
      );
    };
    material.customProgramCacheKey = () => "city-glass";
    material.setNight = (v) => {
      uniforms.uNight.value = +v;
    };
    material.setLightsOn = (v) => {
      uniforms.uChance.value = v;
    };
    return material;
  }
  return __toCommonJS(city_effects_exports);
})();
