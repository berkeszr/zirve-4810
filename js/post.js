// Görüntü zinciri: HDR sahne -> ışıma -> ton eşleme, hız bulanıklığı, renk
import * as THREE from '../vendor/three.js';
const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
export class Post {
  constructor(r, Q) {
    this.r = r; this.Q = Q; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa, depthBuffer: true }); this.mips = []; for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, o));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    this.ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // kenar yumuşatma (FXAA) + hafif keskinleştirme
    this.aa = pass(`uniform sampler2D t; uniform vec2 px; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); } void main(){
      vec3 m = texture2D(t, v).rgb, a = texture2D(t, v + px * vec2(-1, -1)).rgb, b = texture2D(t, v + px * vec2(1, -1)).rgb, c = texture2D(t, v + px * vec2(-1, 1)).rgb, d = texture2D(t, v + px).rgb; float lm = L(m), la = L(a), lb = L(b), lc = L(c), ld = L(d), mn = min(lm, min(min(la, lb), min(lc, ld))), mx = max(lm, max(max(la, lb), max(lc, ld)));
      vec3 o; if (mx - mn > max(.035, mx * .11)) { vec2 g = vec2(-((la + lb) - (lc + ld)), (la + lc) - (lb + ld)); float rc = max((la + lb + lc + ld) * .03125, .0078125), q = 1.0 / (min(abs(g.x), abs(g.y)) + rc); g = clamp(g * q, -8.0, 8.0) * px; vec3 A = .5 * (texture2D(t, v + g * (1.0 / 3.0 - .5)).rgb + texture2D(t, v + g * (2.0 / 3.0 - .5)).rgb), B = A * .5 + .25 * (texture2D(t, v - g * .5).rgb + texture2D(t, v + g * .5).rgb); float lB = L(B); o = (lB < mn || lB > mx) ? A : B; } else o = m + (m - (a + b + c + d) * .25) * .55; gl_FragColor = vec4(clamp(o, 0.0, 1.0), 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.down = pass(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c = texture2D(t, v).rgb * 4.0; c += texture2D(t, v + px * vec2(1, 1)).rgb + texture2D(t, v + px * vec2(-1, 1)).rgb + texture2D(t, v + px * vec2(1, -1)).rgb + texture2D(t, v - px).rgb; c /= 8.0; if (th > 0.0) { c = min(c, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(th, th * 2.2, l); } gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.up = pass(`uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0); c += texture2D(t, v + px * vec2(-2, 0)).rgb + texture2D(t, v + px * vec2(2, 0)).rgb + texture2D(t, v + px * vec2(0, 2)).rgb + texture2D(t, v + px * vec2(0, -2)).rgb; c += 2.0 * (texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + px * vec2(1, -1)).rgb + texture2D(t, v + px * vec2(-1, 1)).rgb); gl_FragColor = vec4(c / 12.0 * k, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.fin = pass(`uniform sampler2D t, b; uniform float ex, bl, blur, vig, time, flash, sat, cold; uniform vec2 c0;
      vec3 aces(vec3 x){ x *= .72; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
      void main(){ vec2 q = v - c0; float r2 = dot(q, q); vec3 c;
        if (blur > .004) { c = vec3(0); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5); float m = blur * smoothstep(.01, .32, r2); for (int i = 0; i < 7; i++) { float f = 1.0 - m * (float(i) + n) / 7.0; c += texture2D(t, c0 + q * f).rgb; } c /= 7.0; float ca = blur * .035 * r2 * 4.0; c.r = mix(c.r, texture2D(t, c0 + q * (1.0 + ca)).r, .5); c.b = mix(c.b, texture2D(t, c0 + q * (1.0 - ca)).b, .5); } else c = texture2D(t, v).rgb;
        c = min(c, vec3(40.0)); c += texture2D(b, v).rgb * bl; c *= ex; c = aces(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = c * c * (3.0 - 2.0 * c) * .28 + c * .72; vec2 w = v - .5; c *= 1.0 - vig * smoothstep(.16, .78, dot(w, w) * 1.7); c = mix(c, vec3(.93, .97, 1.0), flash);
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1.0 / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + time) * 43758.5) - .5) / 255.0; gl_FragColor = vec4(c, 1.0); }`,
      { t: { value: null }, b: { value: null }, ex: { value: 1 }, bl: { value: .1 }, blur: { value: 0 }, vig: { value: .26 }, time: { value: 0 }, flash: { value: 0 }, sat: { value: 1.08 }, cold: { value: 0 }, c0: { value: new THREE.Vector2(.5, .54) } });
  }
  size(w, h) { this.ldr.setSize(w, h); this.aa.uniforms.px.value.set(1 / w, 1 / h); this.w = w; this.h = h; this.rt.setSize(w, h); this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); }
  draw(m, to, clear = true) { this.quad.material = m; this.r.setRenderTarget(to); const a = this.r.autoClear; this.r.autoClear = clear; this.r.render(this.sc, this.cam); this.r.autoClear = a; }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); const M = this.mips, d = this.down.uniforms, u = this.up.uniforms;
    if (this.Q.bloom) { let src = this.rt; M.forEach((m, i) => { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height).multiplyScalar(i ? 1 : 1.5); d.th.value = i ? 0 : 1.05; this.draw(this.down, m); src = m; }); for (let i = M.length - 1; i > 0; i--) { u.t.value = M[i].texture; u.px.value.set(1 / M[i].width, 1 / M[i].height); this.draw(this.up, M[i - 1], false); } }
    this.fin.uniforms.t.value = this.rt.texture; this.fin.uniforms.b.value = M[0].texture; this.draw(this.fin, this.ldr); this.aa.uniforms.t.value = this.ldr.texture; this.draw(this.aa, null);
  }
}
