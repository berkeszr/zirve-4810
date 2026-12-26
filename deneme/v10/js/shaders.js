// Doku ve malzemeler: arazi, yol, gökyüzü, ağaç
import * as THREE from '../vendor/three.js';
import { noise, ridged, clamp, rng } from './util.js';

export const U = { // tüm malzemelerin paylaştığı değerler
  uTime: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: new THREE.Color() }, uSnow: { value: .5 }, uGlacier: { value: 0 }, uSand: { value: 0 }, uLava: { value: 0 }, uSea: { value: -9999 }, uGreen: { value: 0 }, uDetail: { value: null }, uGrain: { value: null }, uFinish: { value: 0 }, uHw: { value: 6 }, uWet: { value: 0 }, uAlt: { value: 0 }, uStorm: { value: 0 }, uRain: { value: 0 }, uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -9999, 0, 1)) }, uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uAlb: { value: null }, uNrm: { value: null }, uCar: { value: new THREE.Matrix4() }, uCarL: { value: 0 }
};
// yakın + uzak gölge: iki yönlü ışık tek güneş gibi çalışır, yakın haritanın dışında uzak harita devralır
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif', `vDirectionalShadowCoord[ i ] ) : 1.0;
		#if NUM_DIR_LIGHT_SHADOWS == 2
		{ vec2 cq = abs(vDirectionalShadowCoord[ 0 ].xy - .5); float ew = smoothstep(.49, .40, max(cq.x, cq.y)); directLight.color *= UNROLLED_LOOP_INDEX == 0 ? ew : 1.0 - ew; }
		#endif
		#endif`);
// sahnedeki en yakın 8 ışık: neon kapılar, farlar, egzoz alevi
const NEON = `uniform vec4 uLP[8]; uniform vec3 uLC[8]; vec3 neonL(vec3 p, vec3 n){ vec3 o = vec3(0.0); for (int i = 0; i < 8; i++) { vec3 d = uLP[i].xyz - p; float q = dot(d, d) + .01; o += uLC[i] * max(.12, dot(n, d) * inversesqrt(q)) / (1.0 + q * uLP[i].w); } return o; }`;
let detail;
export function detailTex() { // R,G: normal  B: kaya yüksekliği  A: yumuşak gürültü
  if (detail) return detail;
  const N = 512, h = new Float32Array(N * N), a = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = noise(u * 5, v * 5, 5) * .7; let s = 0, am = .5, f = 6;
    for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(noise(u * f + (o ? 0 : w), v * f, f)); s += n * n * am; am *= .5; f *= 2; }
    h[y * N + x] = s; let q = 0; am = .5; f = 4; for (let o = 0; o < 4; o++) { q += noise(u * f + 9, v * f + 4, f) * am; am *= .5; f *= 2; } a[y * N + x] = q;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, r = y * N + (x + 1) % N, b = ((y + 1) % N) * N + x, k = i * 4;
    d[k] = clamp(128 + (h[i] - h[r]) * 900, 0, 255); d[k + 1] = clamp(128 + (h[i] - h[b]) * 900, 0, 255); d[k + 2] = clamp((h[i] - .15) * 300, 0, 255); d[k + 3] = clamp(128 + a[i] * 210, 0, 255);
  }
  detail = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.generateMipmaps = true; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.magFilter = THREE.LinearFilter; detail.anisotropy = 8; detail.needsUpdate = true;
  U.uDetail.value = detail;
  // ince tane: asfalt, kar pırıltısı, çimen
  const M = 256, R = rng(77), w = [0, 1, 2, 3].map(() => Float32Array.from({ length: M * M }, R)), q = new Uint8Array(M * M * 4), I = (x, y) => ((y + M) % M) * M + (x + M) % M;
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let c = 0; c < 4; c++) { const a = w[c]; let v = a[I(x, y)] * (c === 3 ? 1 : .4); if (c < 3) v += (a[I(x + 1, y)] + a[I(x - 1, y)] + a[I(x, y + 1)] + a[I(x, y - 1)]) * .15; q[I(x, y) * 4 + c] = v * 255; }
  const gr = new THREE.DataTexture(q, M, M, THREE.RGBAFormat); gr.wrapS = gr.wrapT = THREE.RepeatWrapping; gr.generateMipmaps = true; gr.minFilter = THREE.LinearMipmapLinearFilter; gr.magFilter = THREE.LinearFilter; gr.anisotropy = 8; gr.needsUpdate = true; U.uGrain.value = gr; return detail;
}
// Güneşe doğru ısınan sis
const FOG = `
#ifdef USE_FOG
  float fogF = min(mix(.70, 1.0, uStorm), 1.0 - exp(-fogDensity * vFogDepth * mix(.62, 1.3, uStorm)));
  float sunA = pow(max(0.0, dot(normalize(-vViewPosition), uSunV)), 6.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uGlow, sunA * .55), fogF);
#endif`;
export function extend(m, { vp = '', vm = '', fp = '', color = '', normal = '', rough = '', emissive = '', light = '', last = '', uniforms = {}, key = '' }) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + vp).replace('#include <project_vertex>', '#include <project_vertex>\n' + vm);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunV, uGlow; uniform float uTime, uSnow, uGlacier, uFinish, uHw, uWet, uAlt, uStorm, uSand, uLava, uSea, uGreen, uRain; uniform sampler2D uDetail, uGrain; uniform highp sampler2DArray uAlb, uNrm;\n#define TA(l, p) texture(uAlb, vec3(p, l)).rgb\n#define TN(l, p) (texture(uNrm, vec3(p, l)).xyz * 2.0 - 1.0)\n' + fp)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + light).replace('#include <fog_fragment>', FOG + '\n' + last);
  };
  m.customProgramCacheKey = () => key; return m;
}
const WV = `varying vec3 vW; varying vec3 vWN;`;
const WM = `
  vec4 wq = vec4(transformed, 1.0); vec3 nq = objectNormal;
  #ifdef USE_INSTANCING
    wq = instanceMatrix * wq; nq = mat3(instanceMatrix) * nq;
  #endif
  wq = modelMatrix * wq; vW = wq.xyz; vWN = normalize(mat3(modelMatrix) * nq);`;

export function terrainMat(inst = false, lo = false) {
  return extend(new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 }), {
    key: 'terrain' + inst + lo, vp: WV + (inst ? '' : 'attribute float shade; varying float vShade;') + (lo ? '' : NEON + ' varying vec3 vNe;'), vm: WM + (inst ? '' : 'vShade = shade;') + (lo ? '' : 'vNe = distance(vW, cameraPosition) < 190.0 ? neonL(vW, vWN) : vec3(0.0);'),
    fp: (lo ? '#define LO\n' : '') + WV + (inst ? '' : 'varying float vShade;') + `float gSnow; vec3 gN; float gH;` + (lo ? '' : ' varying vec3 vNe;'),
    color: `
      vec3 wn = normalize(vWN), aw = abs(wn); float dist = length(vViewPosition), nearK = 1.0 - smoothstep(30.0, 260.0, dist);
      vec4 mac = texture2D(uDetail, vW.xz * .0061 + vW.y * .0023); vec4 mid = texture2D(uDetail, vW.xz * .031); float sx = smoothstep(.35, .65, aw.x / (aw.x + aw.z + .001));
      float rl = uSand > 0.0 ? 2.0 : 1.0, rs = uSand > 0.0 ? .062 : .105; vec2 p1 = vec2(vW.x, vW.y) + mac.r * 3.0, p2 = vec2(vW.z, vW.y) + mac.g * 3.0;
      #ifdef LO
        if (dist > 260.0 + mac.g * 160.0) rs = .017;
        vec3 rA = sx > .5 ? TA(rl, p2 * rs) : TA(rl, p1 * rs), rB = vec3(.17), rn = sx > .5 ? TN(rl, p2 * rs) : TN(rl, p1 * rs);
      #else
        vec3 rA = mix(TA(rl, p1 * rs), TA(rl, p2 * rs), sx), rB = mix(TA(rl, p1 * .017), TA(rl, p2 * .017), sx), rn = mix(TN(rl, p1 * rs), TN(rl, p2 * rs), sx); vec3 rf = mix(TN(rl, p1 * .017), TN(rl, p2 * .017), sx); rn = mix(rf, rn + rf * .7, nearK * .75 + .25);
      #endif
      float lB = dot(rB, vec3(.33)) / .15; vec3 rock = rA * mix(1.0, lB, .75); float rl0 = dot(rock, vec3(.33));
      if (uSand > 0.0) rock = mix(rock, vec3(rl0) * vec3(1.9, .82, .40), .25) * 1.55; else rock = mix(vec3(rl0) * vec3(1.0, .985, .97), rock, .30 + .25 * mac.a) * 1.75;
      if (uLava > 0.0) rock = vec3(rl0) * vec3(.42, .38, .38);
      vec3 ice = mix(vec3(.10, .30, .46), vec3(.52, .80, .92), clamp(rl0 * 3.0, 0.0, 1.0)); rock = mix(rock, ice, uGlacier * smoothstep(.35, .62, mac.b + rn.y * .3));
      vec2 pg = vW.xz; vec3 grass = TA(0.0, pg * .047), turf = TA(5.0, pg * .42), gn = mix(TN(0.0, pg * .047) * .8, TN(5.0, pg * .42), nearK * .6); float gl = dot(grass, vec3(.33)); float tl = dot(turf, vec3(.33)) / .22;
      grass = mix(grass * vec3(.72, 1.0, .9), vec3(gl) * vec3(.80, 1.12, .30), .55) * mix(1.0, tl, .55 * nearK) * mix(.72, 1.35, mac.a); grass = mix(grass, vec3(gl) * vec3(1.35, 1.05, .52), smoothstep(.52, .8, mid.a) * .5);
      if (uSand > 0.0) { vec3 sd = TA(6.0, pg * .085); grass = sd * vec3(1.55, .92, .55) * mix(.8, 1.2, mac.a) * mix(1.0, tl, .15 * nearK); gn = TN(6.0, pg * .085); }
      if (uGreen > 0.0) grass = grass * vec3(.62, 1.28, .85);
      if (uLava > 0.0) { grass = rock * 1.15; gn = rn; }
      vec3 wN2 = normalize(wn + vec3(mix(rn.x, 0.0, sx), rn.y, mix(0.0, rn.x, sx)) * .55); float flatK = smoothstep(.64, .80, wN2.y + (rn.z) * .10);
      float cov = uSnow + vW.y * .0011;
      gSnow = smoothstep(.0, .14, wN2.y * .5 + wn.y * .5 - (1.02 - min(cov, .66) * .62) + rn.z * .10 + (mac.a - .5) * .75 + (mid.a - .5) * .25 + min(cov, .35) * .5); gSnow *= smoothstep(-.25, .1, cov + (mac.a - .5));
      vec3 sn = TA(3.0, pg * .13) * 2.15; sn = mix(vec3(.80, .85, .92), min(sn, vec3(1.0)) * vec3(.93, .96, 1.0), .55) * mix(.92, 1.04, mid.a); vec3 snn = TN(3.0, pg * .13) + (TN(6.0, pg * .021)) * .5;
      float gk = flatK * (1.0 - smoothstep(.45, .8, cov)); vec3 base = mix(rock, grass, gk);
      if (uSea > -900.0) { float hs = vW.y - uSea + (mid.a - .5) * 2.4, bk = 1.0 - smoothstep(1.6, 4.4, hs); vec3 bs = TA(6.0, pg * .11) * vec3(2.3, 2.05, 1.7); base = mix(base, bs * mix(.42, 1.0, smoothstep(-.6, 1.1, hs)), bk * smoothstep(.45, .7, wn.y)); base = mix(base, vec3(.02, .20, .24), smoothstep(-.5, -9.0, vW.y - uSea) * .9);
        float fm = vW.y - uSea - .35 - .3 * sin(uTime * .9 + mac.r * 14.0); base = mix(base, vec3(.95), smoothstep(.34, .0, abs(fm)) * smoothstep(.25, .6, mid.b + mid.a * .4) * .9); }
      gH = mix(mix(rn.z, gn.z, gk), 0.0, gSnow); base *= mix(1.0, clamp(1.0 + gH * .9, .45, 1.35), nearK * .8 + .2);
      diffuseColor.rgb = mix(base, sn, gSnow);
      gN = vec3(mix(rn.x, 0.0, sx), rn.y, mix(0.0, rn.x, sx)) * (1.15 * (1.0 - gk)) + vec3(gn.x, 0.0, gn.y) * (.75 * gk * (.35 + .65 * nearK)); gN = mix(gN, vec3(snn.x, 0.0, snn.y) * .42 + gN * .12, gSnow);`,
    rough: `roughnessFactor = mix(mix(.94, .28, uGlacier * .7), .62, gSnow); roughnessFactor = mix(roughnessFactor, .58, uRain * .8); diffuseColor.rgb *= 1.0 - .3 * uRain * (1.0 - gSnow);`,
    normal: `normal = normalize((viewMatrix * vec4(normalize(normalize(vWN) + gN), 0.0)).xyz);`,
    light: (lo ? '' : 'reflectedLight.indirectDiffuse += diffuseColor.rgb * vNe * .8;') + (inst ? '' : `reflectedLight.directDiffuse *= vShade; reflectedLight.directSpecular *= vShade; reflectedLight.indirectDiffuse *= .55 + .45 * min(1.0, vShade * 1.4);`),
    emissive: `{ float sp = step(.985, texture2D(uGrain, vW.xz * 1.3).a) * step(.5, texture2D(uGrain, vW.zx * .7 + normalize(vViewPosition).xy * .6).a); totalEmissiveRadiance += vec3(sp) * gSnow * nearK * nearK * .7 * uGlow; totalEmissiveRadiance += vec3(.02, .05, .08) * uGlacier * (1.0 - gSnow); if (uLava > 0.0) { float lv = 1.0 - smoothstep(.0, .03, abs(mac.a - .5 + rn.z * .03)); totalEmissiveRadiance += vec3(5.5, .62, .05) * lv * lv * (.35 + .9 * mid.b); } }`
  });
}
export function roadMat(lo = false) {
  return extend(new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, side: THREE.DoubleSide }), {
    key: 'road' + lo, vp: WV + `attribute vec4 rd; attribute vec3 re; varying vec4 vR; varying vec3 vE;`, vm: WM + `vR = rd; vE = re;`,
    fp: (lo ? '#define LO\n' : '') + WV + (lo ? '' : NEON) + `varying vec4 vR; varying vec3 vE; float gSn; float gIce; float gRo; float gPud; float gWet; float gOut; vec2 gCr;
      float crk(vec2 p){ return smoothstep(.030, .004, abs(texture2D(uDetail, p * .043 + .4).a - .5 + (texture2D(uGrain, p * .6).b - .5) * .035)) * smoothstep(.50, .62, texture2D(uDetail, p * .013 + .7).a); }`,
    color: `
      float s = vR.x, d = vR.y, ad = abs(d); vec4 n1 = texture2D(uDetail, vW.xz * .037), g1 = texture2D(uGrain, vW.xz * 1.1), g2 = texture2D(uGrain, vW.xz * .17), n2 = vec4(g1.rg, g1.b * .6 + g2.b * .4, g2.a * .5 + g1.a * .5), n3 = texture2D(uDetail, vec2(d * .05, s * .009));
      vec3 aT = TA(4.0, vW.xz * .23), aF = TA(4.0, vW.zx * .041); float farA = smoothstep(25.0, 140.0, length(vViewPosition)); vec3 asph = mix(aT, vec3(.105), farA * .7) * vec3(.80, .83, .90) * (.55 + dot(aF, vec3(.33)) * 4.2) * (.80 + n1.a * .36); asph *= 1.0 - .22 * smoothstep(.5, .15, abs(ad - uHw * .5 + .85) ) * n3.a - .2 * smoothstep(.5, .15, abs(ad - uHw * .5 - .85)) * n3.a;
      float crack = smoothstep(.10, .03, abs(texture2D(uDetail, vW.xz * .019 + .4).a - .5)) * smoothstep(.55, .75, n1.b); asph *= 1.0 - .35 * crack;
      gCr = vec2(0.0); gWet = uWet * (1.0 - vE.x);
      #ifndef LO
      { float dv = length(vViewPosition); if (dv < 44.0) { vec3 V = normalize(cameraPosition - vW); vec2 o = V.xz / max(V.y, .16) * .016, q = vW.xz; float c = 0.0; for (int i = 0; i < 4; i++) { c = crk(q); if (c < float(i) / 4.0 + .02) break; q -= o; } float f = 1.0 - smoothstep(26.0, 44.0, dv); if (c > .0 || dv < 20.0) gCr = vec2(crk(q + vec2(.03, 0.0)) - c, crk(q + vec2(0.0, .03)) - c) * f; asph *= 1.0 - .82 * c * f; } }
      #endif
      float px = fwidth(d) + .01, py = fwidth(s) + .01;
      float line = smoothstep(.09 + px, .09, abs(ad - uHw + .38)); float dash = smoothstep(.08 + px, .08, ad) * smoothstep(-py, py, 2.0 - abs(mod(s, 9.0) - 4.5));
      float wear = smoothstep(.22, .5, n2.b * .6 + n1.a * .5); vec3 col = mix(asph, vec3(.78), max(line, dash) * wear * .85);
      float fz = s - uFinish; if (fz > 0.0 && fz < 4.0) col = mix(col, vec3(mod(floor(d / 1.0) + floor(fz), 2.0) * .85 + .02), .95);
      float kb = abs(vE.z) * smoothstep(uHw - .12, uHw - .08, ad) * (1.0 - smoothstep(uHw + .52, uHw + .56, ad)); col = mix(col, mix(vec3(.74), vec3(.62, .02, .02), step(.5, fract(s / 3.2))) * (.62 + n2.b * .5), kb * step(uSnow, .1));
      float cov = clamp(uSnow + .12, 0.0, 1.0); float edge = smoothstep(uHw - 1.7 * cov - .1, uHw + .75, ad + (n1.a - .5) * 2.4 + (n2.b - .5) * .8);
      float ruts = 1.0 - smoothstep(.45, .95, abs(ad - uHw * .5) + (n2.a - .5) * .4); ruts = max(ruts, 0.0);
      float film = smoothstep(.62, .3, abs(n3.a - .3) + ruts * .55) * smoothstep(.45, 1.1, uSnow) ; gSn = clamp(max(edge, film * (.45 + .5 * uStorm)), 0.0, 1.0);
      float out1 = smoothstep(uHw + .2 + kb * .4, uHw + 1.0, ad); gOut = out1; vec3 dg = TA(0.0, vW.xz * .09), dt = TA(5.0, vW.xz * .4), dr = TA(1.0, vW.xz * .16); vec3 dirt = mix(dr * vec3(1.0, .95, .88) * .95, vec3(dot(dg, vec3(.33))) * vec3(.85, 1.1, .38) * (dot(dt, vec3(.33)) * 2.6 + .35), smoothstep(uHw + .7, uHw + 2.0, ad + (n1.a - .5) * 2.0) * (1.0 - max(uSand, uLava))); if (uSand > 0.0) dirt = TA(6.0, vW.xz * .09) * vec3(1.5, .92, .58); if (uLava > 0.0) dirt = vec3(dot(dr, vec3(.33))) * .55;
      col = mix(col, dirt, out1); gSn *= smoothstep(-.05, .06, uSnow + .12 + (n1.a - .5) * 1.5 + (g2.r - .5) * .4); gSn *= 1.0 - vE.x; gSn *= 1.0 - vE.y * .85;
      col = mix(col, vec3(.86, .90, .95) * (.86 + n2.a * .2), gSn);
      gIce = vR.z * smoothstep(.0, .35, vR.z - .5 + (n1.b - .3) * 1.1 + (.6 - ad / uHw * .5)) * (1.0 - out1); vec3 icol = mix(vec3(.20, .42, .55), vec3(.62, .84, .93), n1.b * .8 + crack * .5 + n2.b * .2); col = mix(col, icol, gIce * .86 * (1.0 - uRain));
      float rmp = vR.w; if (rmp > .01) { float str = step(.5, fract((d + s) * .32)); col = mix(col, mix(vec3(.02), vec3(.95, .62, .03), str) * (.75 + n2.b * .4), rmp * (1.0 - out1)); }
      gPud = smoothstep(.56 - uWet * .34, .70 - uWet * .20, n1.a * .62 + texture2D(uDetail, vW.xz * .011 + .3).a * .38 + ruts * .07) * smoothstep(.02, .3, gWet) * (1.0 - gSn) * (1.0 - out1) * (1.0 - vE.x); col *= mix(1.0, .55, max(gPud, gWet * .62 * (1.0 - gSn))); gPud = max(gPud, gIce * uRain); diffuseColor.rgb = col; gRo = mix(mix(.86, .34, gWet), .75, gSn); gRo = mix(gRo, .05, gPud);`,
    rough: `roughnessFactor = mix(gRo, .07, gIce);`,
    normal: `{ vec2 rp = vec2(0.0); if (uRain > 0.0) { float dv = length(vViewPosition); if (dv < ${lo ? '8.0' : '15.0'}) for (int k = 0; k < 2; k++) { vec2 g = vW.xz * (k == 0 ? 2.1 : 3.3) + float(k) * 7.3, c = floor(g), f = fract(g) - .5; vec4 h = texture2D(uGrain, (c + .5) / 256.0); float a = fract(uTime * 1.5 + h.a), l = length(f - (h.rg - .5) * .5); rp += normalize(f + .001) * sin((l - a * .5) * 46.0) * smoothstep(.10, .0, abs(l - a * .46)) * (1.0 - a) * .30 * (1.0 - smoothstep(${lo ? '3.0, 8.0' : '5.0, 15.0'}, dv)) * (1.0 - vE.x) * (1.0 - gOut); } }
      vec2 dn = rp - gCr * .42 * (1.0 - gPud) * (1.0 - gSn) + mix(TN(4.0, vW.xz * .23).xy * .85, TN(3.0, vW.xz * .3).xy * .5, gSn) * (1.0 - gIce * .85) * (1.0 - gPud * .96) * (1.0 - smoothstep(25.0, 150.0, length(vViewPosition)) * .85); normal = normalize(normal + (viewMatrix * vec4(dn.x, 0.0, dn.y, 0.0)).xyz); }`,
    light: `{ float t = vE.x; reflectedLight.directDiffuse *= 1.0 - t * .92; reflectedLight.indirectDiffuse *= 1.0 - t * .72; reflectedLight.indirectSpecular *= 1.0 - t * .6; 
#ifndef LO
 reflectedLight.indirectDiffuse += (diffuseColor.rgb + .012) * neonL(vW, vec3(0.0, 1.0, 0.0));
#endif
 float pool = exp(-pow((mod(vR.x, 16.0) - 8.0) / 5.5, 2.0)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, .62, .28) * t * (.25 + pool * 1.7); }`,
    last: `gl_FragColor.a = 1.0 - clamp(max(gPud, max(gWet * .62, gIce * .6)) * (1.0 - gSn) * (1.0 - gOut * .7) * (1.0 - fogF * .8), 0.0, .97);`
  });
}
// Gökyüzü
export function skyMat(st) {
  const k = st.sky, c = h => ({ value: new THREE.Color(h) }), a = k.sunAz * Math.PI / 180, e = k.sunEl * Math.PI / 180;
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, uDetail: U.uDetail, dir: { value: dir }, top: c(k.top), hor: c(k.hor), glow: c(k.glow), sun: c(k.sun), cl: { value: k.cloud }, st: { value: k.stars || 0 }, au: { value: k.aurora || 0 }, si: { value: st.night ? .35 : 1 } },
    vertexShader: `varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 v; uniform vec3 dir, top, hor, glow, sun; uniform float uTime, cl, st, au, si; uniform sampler2D uDetail;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){ vec3 n = normalize(v); float y = max(n.y, 0.0), sd = max(dot(n, dir), 0.0);
        vec3 c = mix(hor, top, pow(smoothstep(0.0, .62, y), .62)); c = mix(c, glow, pow(sd, 5.0) * .5 * (1.0 - y * .6)); c += glow * pow(sd, 48.0) * .55 * si;
        if (st > 0.0) { vec3 q = n * 190.0; vec2 g = floor(q.xz / (abs(q.y) * .006 + .55)); vec2 f = fract(q.xz / (abs(q.y) * .006 + .55)) - .5; float r = h21(g); c += vec3(.8, .88, 1.0) * step(.965, r) * smoothstep(.32, .0, length(f + (vec2(r, fract(r * 77.0)) - .5) * .4)) * st * smoothstep(.02, .3, y) * (.35 + r * r * .9); }
        if (au > 0.0) { vec2 p = n.xz / (n.y + .22); float w = texture2D(uDetail, vec2(p.x * .05 + uTime * .0015, p.y * .018)).a; float b = smoothstep(.13, .0, abs(w - .5 + (p.y + 1.6) * .05)); float ray = texture2D(uDetail, vec2(p.x * .32 + w, uTime * .002)).a; c += mix(vec3(.04, .85, .45), vec3(.35, .2, .8), smoothstep(.25, .7, y)) * b * (.3 + ray * .9) * au * .55 * smoothstep(.06, .3, y); }
        vec2 p = n.xz / (n.y + .16) * .085; float t = uTime * .0006; float a1 = texture2D(uDetail, p + t).a, a2 = texture2D(uDetail, p * 2.9 - t * 1.7).a, a3 = texture2D(uDetail, p * 8.0 + t).a; float d = a1 * .58 + a2 * .28 + a3 * .14;
        float cm = smoothstep(.62 - cl * .24, .80 - cl * .16, d) * smoothstep(.015, .2, n.y); float li = texture2D(uDetail, p + dir.xz * .012 + t).a; vec3 cc = mix(mix(hor, top, .35) * .85, sun, clamp(.62 + (a1 - li) * 3.2, .12, 1.0)); cc = mix(cc, glow * 1.25, pow(sd, 7.0) * .8); if (st > .9) cc *= .16;
        c = mix(c, cc, cm * .86); c += sun * smoothstep(.99955, .99985, sd) * 26.0 * si * (1.0 - cm * .8);
        c = mix(c, mix(hor, glow, pow(sd, 6.0) * .55), smoothstep(.03, -.04, n.y)); gl_FragColor = vec4(c, 1.0); }` });
  m.userData.dir = dir; return m;
}
export function cloudSeaMat(st) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, hor: { value: new THREE.Color(st.sky.hor) }, sun: { value: new THREE.Color(st.sky.sun) }, sd: { value: new THREE.Vector3() }, amb: { value: st.night ? .35 : 1 } },
    vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 w; uniform sampler2D uDetail; uniform float uTime, amb; uniform vec3 hor, sun, uGlow, sd; void main(){ vec2 p = w.xz * .00042; float t = uTime * .0009; float a = texture2D(uDetail, p + t).a * .6 + texture2D(uDetail, p * 3.7 - t).a * .28 + texture2D(uDetail, p * 11.0).a * .12; float b = texture2D(uDetail, p + t + sd.xz * .006).a * .6 + texture2D(uDetail, p * 3.7 - t + sd.xz * .01).a * .4; float dist = distance(w, cameraPosition); float al = smoothstep(.36, .58, a) * smoothstep(60.0, 420.0, dist) * .93; vec3 v = normalize(w - cameraPosition); float g = pow(max(dot(v, sd), 0.0), 5.0); vec3 c = mix(hor * .78, mix(vec3(.96), sun, .5) * 1.12, clamp(.55 + (a - b) * 3.6, 0.0, 1.0)) * amb; c = mix(c, mix(hor, uGlow, g * .7), smoothstep(500.0, 5200.0, dist) * .8); gl_FragColor = vec4(c, al); }` });
}
export function branchTex(snow) { // çam dalı
  const c = document.createElement('canvas'), N = 256; c.width = c.height = N; const x = c.getContext('2d'), R = rng(5); x.lineCap = 'round';
  const twig = (px, py, a, l, w, lv) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; x.strokeStyle = '#3a2a1c'; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
    const m = lv ? 9 : 14; if (lv) for (let i = 1; i <= m; i++) { const t = i / (m + .6), s = i % 2 ? 1 : -1; twig(px + (ex - px) * t, py + (ey - py) * t, a + s * (.72 - t * .2), l * .46 * (1.08 - t * .72), 2, lv - 1); }
    for (let i = 0; i < l * 1.25; i++) { const t = R(), s = R() < .5 ? 1 : -1, q = a + s * (.6 + R() * .5), nl = 9 + R() * 9, bx = px + (ex - px) * t, by = py + (ey - py) * t, g = 46 + R() * 58; x.strokeStyle = `rgb(${g * .42 | 0},${g * .95 | 0},${g * .48 | 0})`; x.lineWidth = 2.7; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(q) * nl, by + Math.sin(q) * nl); x.stroke(); }
    if (snow > 0) for (let i = 0; i < l / 3 * snow; i++) { const t = R(), r = 1.5 + R() * 4.2 * snow; x.fillStyle = `rgba(${225 + R() * 25 | 0},${235 + R() * 20 | 0},250,.95)`; x.beginPath(); x.ellipse(px + (ex - px) * t + (R() - .5) * 7, py + (ey - py) * t + (R() - .5) * 7, r * 1.5, r, a, 0, 7); x.fill(); } };
  twig(N / 2, N - 4, -Math.PI / 2, N * .86, 6, 1); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// deniz: iki yönlü dalgacık, gökyüzü yansıması, güneş parıltısı
export function seaMat() {
  return extend(new THREE.MeshPhysicalMaterial({ color: 0x06505f, roughness: .09, metalness: 0, transparent: true, opacity: .9, envMapIntensity: 1.35 }), { key: 'sea', vp: WV, vm: WM, fp: WV,
    color: `float dS = length(vViewPosition); vec2 q = vW.xz; float sw = texture2D(uDetail, q * .0016 + uTime * .0012).a; diffuseColor.rgb = mix(vec3(.004, .075, .13), vec3(.01, .27, .30), smoothstep(.35, .75, sw)); diffuseColor.a = mix(.80, .97, smoothstep(20.0, 260.0, dS));`,
    rough: `roughnessFactor = mix(.07, .22, smoothstep(60.0, 900.0, length(vViewPosition)));`,
    normal: `{ vec2 a = texture2D(uGrain, vW.xz * .047 + vec2(uTime * .011, uTime * .007)).rg - .5, b = texture2D(uGrain, vW.zx * .021 - vec2(uTime * .006, uTime * .009)).rg - .5, c = texture2D(uDetail, vW.xz * .006 + uTime * .0015).rg - .5; vec2 n = (a * .55 + b * .7 + c * .5) * mix(.62, .22, smoothstep(40.0, 700.0, length(vViewPosition))); normal = normalize((viewMatrix * vec4(normalize(vec3(n.x, 1.0, n.y)), 0.0)).xyz); }`
  });
}
// palmiye yaprağı dokusu
export function frondTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); x.fillStyle = 'rgba(52,96,28,0)'; x.fillRect(0, 0, 128, 512); x.lineCap = 'round';
  for (let i = 0; i < 74; i++) { const y = 500 - i * 6.6, f = i / 74, w = 60 * Math.sin(Math.PI * Math.min(1, .16 + f * .86)) ** .7; for (const s of [-1, 1]) { x.strokeStyle = `rgb(${40 + (i * 37 % 40)},${96 + (i * 53 % 60)},${22 + (i * 17 % 24)})`; x.lineWidth = 5.2 * (1 - f * .45); x.beginPath(); x.moveTo(64, y); x.quadraticCurveTo(64 + s * w * .5, y - 16, 64 + s * w, y - 30 - f * 14); x.stroke(); } }
  x.strokeStyle = '#9aa04a'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 508); x.lineTo(64, 14); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
