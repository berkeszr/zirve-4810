// Oyun akışı: sahne, kamera, efektler, kurallar
import * as THREE from '../vendor/three.js';
import { mergeGeometries } from '../vendor/three.js';
import { clamp, lerp, damp, smooth, noise } from './util.js';
import { STAGES } from './stages.js';
import { Track, DS } from './track.js';
import { CARS, TRUCK, buildCar } from './cars.js';
import { Sim, bot } from './sim.js';
import { World, label } from './world.js';
import { Post } from './post.js';
import { Particles, Debris, Skids, Snowfall, flame, blob } from './fx.js';

export const REF = [74, 86.5, 110, 87, 109, 97, 83, 73, 86, 90];
export const limitOf = i => Math.round(REF[i] * [1.8, 1.7, 1.6, 1.6, 1.55, 1.55, 1.55, 1.55, 1.5, 1.5][i]), starsOf = (i, t) => t <= REF[i] * 1.08 ? 3 : t <= REF[i] * 1.25 ? 2 : 1;
export const QUAL = {
  dusuk: { shadow: 512, grid: 22, trees: 1300, rocks: 380, treeNear: 42, far: .6, msaa: 0, bloom: 1, pr: 1, part: 220 },
  orta: { shadow: 1024, grid: 30, trees: 2400, rocks: 760, treeNear: 66, far: .85, msaa: 4, bloom: 1, pr: 1.5, part: 340 },
  yuksek: { shadow: 2048, grid: 40, trees: 3800, rocks: 1200, treeNear: 105, far: 1, msaa: 4, bloom: 1, pr: 2, part: 460 }
};
const V3 = THREE.Vector3, tmp = new V3(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Trafik aracını tek ağ hâline getir (telefonlar için çizim sayısı azalır)
const baked = new Map(), PALE = [0xb8c0c8, 0x27588f, 0x9b1c1f, 0x2d6b4a, 0xd9d4c7, 0x3a3d44];
function trafficCar(kind, n) {
  const spec = kind === 'truck' ? TRUCK : CARS[+kind], color = kind === 'truck' ? spec.color : PALE[n % PALE.length], key = kind + color; let b = baked.get(key);
  if (!b) {
    const c = buildCar(spec, { q: .55, color, key: 't' + kind }), body = [], glow = []; c.group.updateMatrixWorld(true);
    c.group.traverse(o => { if (!o.isMesh || (o.material.map && !o.material.color)) return; if (o.material.map) return; let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.applyMatrix4(o.matrixWorld); const m = o.material, e = m.emissive && m.emissiveIntensity > 1, k = e ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : m.color, a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) k.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (e ? glow : body).push(g); });
    b = { L: c.L, body: mergeGeometries(body), glow: glow.length ? mergeGeometries(glow) : null }; baked.set(key, b);
  }
  const g = new THREE.Group(), m = new THREE.Mesh(b.body, trafficCar.m ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .25, side: THREE.DoubleSide })); m.castShadow = true; m.userData.keep = 1; g.add(m); if (b.glow) { const e = new THREE.Mesh(b.glow, trafficCar.e ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); e.userData.keep = 1; g.add(e); } return g;
}

export class Game {
  constructor(canvas, ui, audio) {
    this.ui = ui; this.au = audio; this.canvas = canvas; this.mode = 'boot'; this.inp = { steer: 0, gas: 1, brake: false, nitro: false }; this.scale = 1;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(62, 1, .25, 9000); this.camP = new V3(); this.look = new V3(); this.shake = 0; this.t = 0; this.last = 0; this.ft = 16;
    addEventListener('resize', () => this.resize()); this.loop = this.loop.bind(this);
  }
  quality(name) { this.qn = name; this.Q = QUAL[name]; this.post?.rt.dispose(); this.post = new Post(this.r, this.Q); this.scale = 1; this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight; if (!this.Q || !w || !h) return; const pr = Math.min(devicePixelRatio || 1, this.Q.pr) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.post.size(Math.round(w * pr), Math.round(h * pr)); this.cam.aspect = w / h; this.port = w < h; this.cam.updateProjectionMatrix(); this.ui.resize?.();
  }
  async load(stage, car) {
    const id = this.loadId = (this.loadId || 0) + 1; this.mode = 'load'; this.ui.loading(0, 'Rota çiziliyor', stage); await new Promise(r => setTimeout(r, 40)); if (id !== this.loadId) return;
    this.world?.dispose(); this.idx = stage; this.st = STAGES[stage]; this.T = new Track(this.st, stage); const w = new World(this.T, this.st, stage, this.Q, this.r); let t = performance.now();
    for (const [p, msg] of w.build()) if (performance.now() - t > 28) { this.ui.loading(p * .9, msg, stage); await new Promise(r => setTimeout(r)); if (id !== this.loadId) return w.dispose(); t = performance.now(); }
    this.world = w; const s = w.scene; this.parts = new Particles(s, this.Q.part); this.skids = new Skids(s); this.deb = new Debris(s, w.rockGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }));
    const st = this.st; this.snow = st.snow > .4 && this.qn ? new Snowfall(s, st.storm ? (this.qn === 'dusuk' ? 1600 : 3200) : 420, st.storm) : null;
    if (st.night || st.storm) { const l = this.head = new THREE.SpotLight(0xe8f1ff, st.night ? 900 : 260, 120, .52, .55, 1.6); s.add(l, l.target); } else this.head = null;
    this.setCar(car); this.actors(); this.ui.loading(.95, 'Motor ısınıyor', stage); await new Promise(r => setTimeout(r, 20)); if (id !== this.loadId) return;
    this.reset(); this.camera(0, true); w.update(0, this.cam, this.car.group.position); try { this.r.compile(s, this.cam); } catch { } this.render(); this.ui.loading(1, 'Hazır', stage);
  }
  setCar(i, color) {
    if (this.car) this.car.group.removeFromParent(); this.ci = i; const c = this.car = buildCar(CARS[i], { color }); c.group.traverse(o => o.userData.keep = 1); this.world.scene.add(c.group);
    this.fl = c.tips.map(p => { const f = flame(); f.position.copy(p); f.visible = false; f.userData.keep = 1; c.body.add(f); return f; }); const b = this.sh = blob(); b.scale.set(c.W * 1.45, 1, c.L * 1.28); b.position.y = .035; b.userData.keep = 1; c.group.add(b); this.au.kind(CARS[i].sound); this.pose = { p: 0, r: 0, h: 0, vp: 0, vr: 0, vh: 0, spin: 0 }; if (this.sim) this.reset();
  }
  reset() {
    this.shown = false; this.won = undefined; this.finT = 0; this.lastL = 0; this.flash = 0; this.slowmo = 0; this.sim = new Sim(this.T, CARS[this.ci]); this.sim.d = 0; this.camYaw = this.sim.dir; this.gr = 0; this.shake = 0; this.fov = 62; this.left = limitOf(this.idx); this.boulderWarn = 0; this.skids.last = {}; for (const o of this.act || []) o.reset?.(); this.bindActors();
  }
  actors() { // engeller, trafik, toplanacaklar
    const s = this.world.scene, T = this.T, W = this.world, add = o => (s.add(o), o); this.meshes = { obs: [], pick: [], bould: [], tr: [] }; const S = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
    const wood = S(0x5a3a22, .95), end = S(0xc79a62, .9), snow = S(0xeef4fb, .85), rm = W.rockMat, one = (g, m) => { const i = new THREE.InstancedMesh(g, m, 1); i.setMatrixAt(0, new THREE.Matrix4()); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; return i; };
    const cone = mergeGeometries([[.2, .03, .62, .31, 0xff5a12], [.3, .3, .05, .02, 0xff5a12], [.145, .1, .16, .34, 0xffffff]].map(([a, b, h, y, c]) => { const g = new THREE.CylinderGeometry(b, a, h, 14); g.translate(0, y, 0); const k = new THREE.Color(c), q = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < q.length; i += 3) k.toArray(q, i); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); return g; })), coneM = S(0xffffff, .5, { vertexColors: true });
    for (const o of T.obs) {
      const a = T.at(o.s, o.d), g = new THREE.Group(); let up = 0;
      if (o.t === 'log') { const L = T.hw * 1.25, c = new THREE.Mesh(new THREE.CylinderGeometry(.36, .5, L, 14), wood); c.rotation.z = Math.PI / 2; c.position.set(o.q * .8, .42, 0); g.add(c); const e = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .04, 14), end); e.rotation.z = Math.PI / 2; e.position.set(o.q * .8 - o.q * L / 2, .42, 0); g.add(e); const n = new THREE.Mesh(new THREE.CylinderGeometry(.3, .42, L * .96, 10, 1, false, 0, Math.PI), snow); n.rotation.set(0, 0, Math.PI / 2); n.position.set(o.q * .8, .55, 0); n.scale.set(1, 1, .92); g.add(n); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .08, .9 + (k % 3) * .5, 6), wood); b.position.set(o.q * .8 + (k - 2.5) * L / 7, .75, Math.sin(k * 3) * .4); b.rotation.set(Math.sin(k * 2.4) * 1.1, 0, Math.cos(k * 5) * .5); g.add(b); } g.rotation.z = 0; }
      else if (o.t === 'rock') { const m = one(W.rockGeo, rm); m.scale.set(o.r * 1.05, o.r * 1.15, o.r); m.position.y = o.r * .5; g.add(m); }
      else if (o.t === 'drift') { const q = new THREE.SphereGeometry(1, 26, 12, 0, 6.3, 0, 1.6), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + noise(p.getX(i) * 2.2 + o.s, p.getZ(i) * 2.2) * .7)); q.computeVertexNormals(); const m = one(q, rm); m.scale.set(o.hd * 1.35, .85, o.hl); m.position.set(o.q * .7, -.12, 0); g.add(m); }
      else if (o.t === 'cone') { const m = new THREE.Mesh(cone, coneM); g.add(m); }
      else { const tx = label('◀◀◀◀', 512, 90, { bg: '#e3141d', fg: '#fff', size: .9 }); const m = new THREE.Mesh(new THREE.BoxGeometry(o.hd * 2, .5, .1), S(0xffffff, .5, { map: tx })); m.position.y = .95; g.add(m); for (const x of [-.8, .8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.1, .5), S(0x33383f)); l.position.set(o.hd * x, .5, 0); g.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, .1) })); b.position.set(o.hd * x, 1.3, 0); g.add(b); } }
      g.position.set(a.x, a.y, a.z); g.rotation.y = -a.th; g.traverse(m => { if (m.isMesh && o.t !== 'cone') m.castShadow = true; }); this.meshes.obs.push(add(g));
    }
    const can = new THREE.Group(), blue = S(0x0a66ff, .25, { metalness: .6, emissive: 0x0a5cff, emissiveIntensity: .8 }), wt = S(0xf4f8ff, .3, { metalness: .5 }), ring = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.1, 3.4), transparent: true, opacity: .85 }), gring = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.6, .8), transparent: true, opacity: .85 });
    const cylG = new THREE.CapsuleGeometry(.24, .62, 6, 16), capG = new THREE.CylinderGeometry(.09, .12, .22, 10), tor = new THREE.TorusGeometry(.72, .035, 8, 36), cr = new THREE.BoxGeometry(.78, .26, .2), gm = S(0x12b34a, .3, { emissive: 0x0f9d40, emissiveIntensity: .8 });
    for (const p of T.pick) { const g = new THREE.Group(), i = new THREE.Group(), a = T.at(p.s, p.d); if (p.t === 'nitro') { const c = new THREE.Mesh(cylG, blue), d = new THREE.Mesh(capG, wt); d.position.y = .62; c.rotation.z = d.rotation.z = 0; const band = new THREE.Mesh(new THREE.CylinderGeometry(.247, .247, .16, 16), wt); i.add(c, d, band); i.rotation.z = .35; } else { const c = new THREE.Mesh(cr, gm), d = new THREE.Mesh(cr, gm); d.rotation.z = Math.PI / 2; i.add(c, d); } const spin = new THREE.Group(); spin.add(i); g.add(spin, new THREE.Mesh(tor, p.t === 'nitro' ? ring : gring)); g.userData.spin = spin; g.position.set(a.x, a.y + 1.05, a.z); g.rotation.y = -a.th; this.meshes.pick.push(add(g)); }
    for (const b of T.bould) { const m = one(W.rockGeo, rm); m.scale.setScalar(b.r * 1.08); m.visible = false; this.meshes.bould.push(add(m)); }
    T.traffic.forEach((t, i) => { const g = trafficCar(t.kind, i); g.visible = false; g.rotation.order = 'YXZ'; this.meshes.tr.push(add(g)); });
  }
  bindActors() { const M = this.meshes; if (!M) return; M.obs.forEach(m => m.visible = true); M.pick.forEach(m => m.visible = true); M.bould.forEach(m => m.visible = false); M.tr.forEach(m => m.visible = false); }
  menu() { this.mode = 'menu'; this.reset(); this.menuT = 0; this.garage = false; }
  begin() { this.reset(); this.mode = 'intro'; this.introT = 0; this.ui.hud(true); this.au.hot = 1; this.ui.banner(this.st.name, this.st.hint, 2.6); }
  skip() { if (this.mode === 'intro' && this.introT > .4) this.introT = 99; }
  pause(p) { if (p && ['run', 'count', 'intro'].includes(this.mode)) { this.pm = this.mode; this.mode = 'pause'; this.au.suspend(true); return true; } if (!p && this.mode === 'pause') { this.mode = this.pm; this.au.suspend(false); this.last = 0; } }
  loop(ts) {
    this.raf = requestAnimationFrame(this.loop); const dt0 = this.last ? (ts - this.last) / 1000 : 1 / 60; this.last = ts; const dt = Math.min(dt0, .05); if (!this.world || this.mode === 'load' || this.mode === 'boot' || this.mode === 'pause' || document.hidden) return; this.adapt(dt0); this.frame(dt); this.render();
  }
  adapt(dt) { // çözünürlüğü kare hızına göre ayarla
    if (dt > .2) return; this.ft = lerp(this.ft, dt * 1000, .04); this.at = (this.at || 0) + dt; if (this.at < 1.6 || this.noAdapt) return;
    if (this.ft > 27 && this.scale <= .5 && !this.lite) { this.lite = true; this.world.sun.castShadow = false; this.Q = { ...this.Q, far: this.Q.far * .7, treeNear: 34, shadow: 0 }; this.world.Q = this.Q; this.at = 0; this.ft = 16; } // zayıf cihaz
    else if (this.ft > 21.5 && this.scale > .5) { this.ceil = this.scale; this.scale = Math.max(.5, this.scale * (this.ft > 32 ? .8 : .9)); this.at = 0; this.ft = 16; this.resize(); } else if (this.ft < 17.4 && this.scale < 1 && this.at > 7 && this.scale * 1.08 < (this.ceil || 9)) { this.scale = Math.min(1, this.scale * 1.08); this.at = 0; this.resize(); }
  }
  frame(dt) {
    this.t += dt; const s = this.sim, slow = this.slowmo > 0 ? .35 : 1; this.slowmo = Math.max(0, (this.slowmo || 0) - dt);
    if (this.mode === 'intro') { this.introT += dt; if (this.introT > 3.4) { this.mode = 'count'; this.cnt = 3.2; this.lastC = 9; } }
    else if (this.mode === 'count') { this.cnt -= dt; const c = Math.ceil(this.cnt - .2); if (c !== this.lastC) { this.lastC = c; if (c > 0) { this.ui.count(c); this.au.play('beep'); } else { this.ui.count('BAS!'); this.au.play('go'); this.mode = 'run'; s.go(); if (s.av) this.ui.toast('Çığ koptu, kaç!', 'warn'); } } }
    if (this.mode === 'run' || this.mode === 'fin') {
      const inp = this.auto ? bot(s, this.auto) : this.inp, n = Math.max(1, Math.ceil(dt * slow * 120)); for (let i = 0; i < n; i++) s.step(dt * slow / n, inp); for (const e of s.ev) this.event(e); s.ev.length = 0;
      if (this.mode === 'run') { this.left = limitOf(this.idx) - s.time; const L = Math.ceil(this.left); if (L <= 10 && L !== this.lastL && L > 0) { this.lastL = L; this.au.play('beep'); } if (this.left <= 0) { this.left = 0; this.mode = 'fin'; s.state = 'done'; this.finT = 0; this.won = false; this.au.play('lose'); this.ui.count('SÜRE BİTTİ'); this.au.hot = 0; } }
      else { this.finT += dt; if (this.won && Math.random() < dt * 5) this.firework(); if (this.finT > (this.won ? 3.4 : 1.9) && !this.shown) { this.shown = true; this.ui.result(this.won, this.idx, s.time, s.stats); } }
    }
    this.actorsUpdate(dt); this.carUpdate(dt * slow); this.camera(dt); this.particles(dt * slow); const st = this.st; this.world.update(this.t, this.cam, this.car.group.position);
    const v = s.v, on = this.mode === 'run' || this.mode === 'count' || this.mode === 'fin', av = s.av ? clamp(1 - (s.s - s.av.s) / 170) : 0; this.au.engine(v, s.vmax, this.mode === 'run' && this.inp.gas, s.boost, on, { slip: s.drift ? 1 : Math.abs(s.slip) * 1.2, scrape: s.scrape, air: s.air, ice: this.T.ice[s.a.i || 0] > .4, av: this.mode === 'run' ? av : 0, storm: st.storm });
    if (this.mode !== 'menu') this.ui.tick(this, dt);
  }
  event(e) {
    const s = this.sim, P = this.parts, U = this.ui, A = this.au, x = s.x, y = s.y, z = s.z, fx = Math.sin(s.dir), fz = -Math.cos(s.dir), buzz = n => { try { navigator.vibrate?.(n); } catch { } };
    const burst = (n, c, sp, sz) => { for (let i = 0; i < n; i++) this.deb.add(x + fx * 2 + (Math.random() - .5) * 2, y + .5 + Math.random(), z + fz * 2 + (Math.random() - .5) * 2, fx * s.v * .7 + (Math.random() - .5) * sp, 2 + Math.random() * sp * .7, fz * s.v * .7 + (Math.random() - .5) * sp, sz * (.4 + Math.random()), Array.isArray(c) ? c[i % c.length] : c, y); };
    const puff = (n, c, r, al = .6) => { for (let i = 0; i < n; i++) P.add(x + fx * 1.6 + (Math.random() - .5) * 2, y + .5, z + fz * 1.6 + (Math.random() - .5) * 2, fx * s.v * .4 + (Math.random() - .5) * 8, 1 + Math.random() * 4, fz * s.v * .4 + (Math.random() - .5) * 8, { life: .7 + Math.random() * .6, s0: .4, s1: r, col: c, al, g: 1 }); };
    const spark = n => { for (let i = 0; i < n; i++) P.add(x + fx + (Math.random() - .5) * 2, y + .5, z + fz, fx * s.v * .8 + (Math.random() - .5) * 12, 2 + Math.random() * 6, fz * s.v * .8 + (Math.random() - .5) * 12, { life: .35 + Math.random() * .4, s0: .06, s1: .03, col: [6, 2.6, .6], al: 1, g: 14, drag: .4, glow: 1 }); };
    switch (e.t) {
      case 'nitro': A.play('nitro'); this.kick = 1; break;
      case 'wall': A.play('wall', clamp(e.imp / 14, .3, 1)); this.shake = Math.max(this.shake, clamp(e.imp / 22, .15, .8)); spark(Math.min(24, 6 + e.imp)); buzz(30); break;
      case 'smash': { A.play('crash', clamp(.4 + e.v / 50)); this.shake = 1; this.flash = .35; spark(20); const k = e.o.t; burst(k === 'car' ? 10 : 14, k === 'log' ? [0x5a3a22, 0xc79a62] : k === 'car' ? [0x30343a, 0xb8c0c8, 0x8a1c1c] : k === 'block' ? [0xe3141d, 0xffffff] : [0x5f5953, 0x3d3935, 0xe8eef5], 9, k === 'car' ? .16 : .3); puff(12, [.75, .77, .8], 2.6); buzz(90); break; }
      case 'takedown': A.play('crash', .8); this.shake = .6; spark(26); burst(10, [0x30343a, 0xb8c0c8], 11, .15); U.toast('Devirdin! +Nitro', 'good'); this.slowmo = .35; buzz(60); break;
      case 'cone': A.play('wall', .3); this.deb.add(x + fx * 2.4, y + .5, z + fz * 2.4, fx * s.v * 1.1, 6, fz * s.v * 1.1, .28, 0xff5a12, y); break;
      case 'snow': A.play('snow'); puff(18, [.93, .96, 1], 3.2, .8); U.toast('Kar yığını!', 'warn'); this.shake = .4; break;
      case 'pick': A.play(e.o.t === 'nitro' ? 'pick' : 'fix'); for (let i = 0; i < 14; i++) P.add(x + fx * 2, y + 1, z + fz * 2, fx * s.v + (Math.random() - .5) * 9, (Math.random() - .3) * 8, fz * s.v + (Math.random() - .5) * 9, { life: .5, s0: .13, s1: .02, col: e.o.t === 'nitro' ? [.5, 2, 6] : [.5, 5, 1.4], al: 1, glow: 1 }); break;
      case 'near': A.play('near'); U.toast('Kıl payı! +Nitro', 'good'); break;
      case 'jump': U.toast('Uçuyorsun!', 'good'); break;
      case 'land': if (e.hit > 4) { A.play('land', clamp(e.hit / 14, .3, 1)); this.shake = Math.max(this.shake, clamp(e.hit / 18, 0, .7)); this.pose.vh -= e.hit * .16; puff(Math.min(16, e.hit), this.st.snow > .3 ? [.92, .95, 1] : [.6, .55, .48], 2.2, .5); } break;
      case 'boulder': if (this.t - (this.boulderWarn || -9) > .9) { this.boulderWarn = this.t; A.play('warn'); U.rock(e.o.q); } break;
      case 'crash': A.play('crash'); this.shake = 1.2; U.toast({ fall: 'Uçuruma düştün', wreck: 'Araç parçalandı', avalanche: 'Çığ seni yuttu' }[e.why], 'warn'); if (e.why !== 'fall') { burst(16, [0x30343a, 0x8c929a, 0xe3141d], 10, .18); puff(18, e.why === 'avalanche' ? [.95, .97, 1] : [.12, .12, .13], 5, .85); } U.fade(1.25); buzz([80, 40, 120]); break;
      case 'respawn': this.camYaw = s.dir; this.camera(0, true); this.skids.last = {}; break;
      case 'finish': this.mode = 'fin'; this.won = true; this.finT = 0; this.shown = false; A.play('win'); A.hot = 0; U.count(this.idx === 9 ? 'ZİRVE!' : `KAMP ${this.idx + 1}!`); for (let i = 0; i < 4; i++) this.firework(); break;
    }
  }
  firework() { const s = this.sim, a = this.T.at(this.T.finish + 10 + Math.random() * 60, (Math.random() - .5) * 50), y = a.y + 13 + Math.random() * 15, C = [[7, 1.2, .8], [7, 5, 1], [1, 3.6, 7], [6, 6, 6]][(Math.random() * 4) | 0]; for (let i = 0; i < 34; i++) { const u = Math.random() * 2 - 1, f = Math.random() * 6.283, q = Math.sqrt(1 - u * u), v = 15 + Math.random() * 4; this.parts.add(a.x, y, a.z, Math.cos(f) * q * v, u * v, Math.sin(f) * q * v, { life: 1.1 + Math.random() * .7, s0: .36, s1: .1, col: C, al: 1, g: 5, drag: 1.7, glow: 1 }); } this.au.play('boom'); }
  actorsUpdate(dt) {
    const s = this.sim, M = this.meshes, T = this.T, far = this.st.storm ? 260 : 620;
    s.obs.forEach((o, i) => { const m = M.obs[i]; m.visible = !o.hit && o.s - s.s < far && o.s - s.s > -40; }); s.pick.forEach((o, i) => { const m = M.pick[i]; m.visible = !o.got && o.s - s.s < far * .6 && o.s - s.s > -10; if (m.visible) { m.userData.spin.rotation.y = this.t * 2.6 + i; } });
    s.bould.forEach((o, i) => { const m = M.bould[i]; m.visible = o.on === 1 && !o.hit; if (!m.visible) return; const a = T.at(o.s, 0), out = Math.abs(o.d) - T.hw - 2, x = a.x + Math.cos(a.th) * o.d, z = a.z + Math.sin(a.th) * o.d, g = out > 0 ? T.terrain(x, z) : a.y + o.d * Math.tan(a.bank), hop = Math.abs(Math.sin(o.roll * 1.1)) * .55; m.position.set(x, lerp(m.userData.y ?? g, g, .35) + o.r * .75 + hop, z); m.userData.y = g; m.rotation.set(0, -a.th, 0); m.rotateZ(o.q * o.roll); if (Math.random() < dt * 40) this.parts.add(x, g + .2, z, (Math.random() - .5) * 3, 1.5, (Math.random() - .5) * 3, { life: .9, s0: .5, s1: 2.3, col: this.st.snow > .3 ? [.88, .92, .97] : [.55, .5, .44], al: .5 }); });
    s.traffic.forEach((t, i) => { const m = M.tr[i], g = t.s - s.s; m.visible = g < Math.min(far, 460) && g > -60 && !(t.out > 3); if (!m.visible) return; if (t.out) { if (t.fl) { const f = t.fl; if (f.y === undefined) { const a = T.at(t.s, t.d); Object.assign(f, { x: a.x, y: a.y, z: a.z, vy: 5.5, th: a.th, r: 0 }); } f.vy -= 15 * dt; const a = T.at(t.s, 0); f.x += (Math.sin(f.th) * f.v + Math.cos(f.th) * f.q * 7) * dt; f.z += (-Math.cos(f.th) * f.v + Math.sin(f.th) * f.q * 7) * dt; f.y += f.vy * dt; f.v *= 1 - dt * .8; const gy = Math.max(T.terrain(f.x, f.z), a.y - 40); if (f.y < gy + .4 && f.vy < 0) { f.y = gy + .4; f.vy *= -.35; } f.r += dt * 5; m.position.set(f.x, f.y + .6, f.z); m.rotation.set(f.r * .5, -f.th + f.r * .6, f.q * f.r * -.9); } else m.visible = false; return; } const a = T.at(t.s, t.d); m.position.set(a.x, a.y, a.z); m.rotation.set(Math.atan(a.grade) * t.dir, -a.th + (t.dir < 0 ? Math.PI : 0), -a.bank * t.dir); });
    if (s.av && this.mode === 'run') { const av = s.av, g = s.s - av.s, n = g < 260 ? 7 : 2; for (let k = 0; k < n; k++) { const q = Math.random(), d = (Math.random() - .5) * (T.hw * 2 + 26), a = T.at(Math.max(4, av.s - Math.random() * 26 + (Math.abs(d) > T.hw ? 14 : 0)), d); this.parts.add(a.x, a.y + 1 + q * 7, a.z, Math.sin(a.th) * av.v * .8, 2 + Math.random() * 4, -Math.cos(a.th) * av.v * .8, { life: 1.1 + Math.random() * .7, s0: 2.5, s1: 7 + q * 5, col: [.9, .94, 1], al: .8, drag: .7, g: -1 }); } this.shake = Math.max(this.shake, clamp(1 - g / 90) * .35); }
    this.flash = damp(this.flash || 0, 0, 6, dt); this.post.fin.uniforms.flash.value = Math.min(.5, this.flash);
  }
  carUpdate(dt) {
    const s = this.sim, c = this.car, P = this.pose, a = this.T.at(s.s, s.d, {}), run = this.mode !== 'menu'; this.gr = damp(this.gr, s.air ? clamp(s.vy / Math.max(s.v, 12) * .5, -.25, .25) : a.grade, s.air ? 2.5 : 14, dt); const yaw = -(s.dir + s.slip); c.group.position.set(s.x, s.y, s.z); c.group.rotation.set(Math.atan(this.gr), yaw, s.air ? 0 : -a.bank * Math.cos(s.dir - a.th), 'YXZ'); c.group.visible = !(s.state === 'dead' && s.why === 'avalanche') && !(s.inv > 0 && run && Math.sin(this.t * 34) > .45);
    const acc = dt > 0 ? clamp((s.v - (this.pv ?? s.v)) / dt, -22, 14) : 0; this.pv = s.v; const lat = s.w * s.v, tp = -acc * .0032 * -1 * 1, tr = clamp(lat * .0036, -.09, .09); if (dt > 0) { const sp = (k, t, st, d) => { P['v' + k] += ((t - P[k]) * st - P['v' + k] * d) * dt; P[k] += P['v' + k] * dt; }; sp('p', clamp(tp, -.05, .04), 130, 13); sp('r', tr, 110, 11); sp('h', 0, 190, 12); }
    P.h = clamp(P.h, -.12, .16); c.body.rotation.set(P.p + (run ? 0 : 0), 0, P.r); c.body.position.y = P.h + (s.air ? .05 : 0) + (run && s.v > 5 ? Math.sin(this.t * 61) * .0025 : 0); P.spin += s.v / c.r * dt; for (const w of c.wheels) { w.spin.rotation.x = -P.spin; w.piv.rotation.y = w.front ? clamp(-s.steer * .42 + (s.drift ? s.steer * .75 : 0), -.55, .55) : 0; w.piv.position.y = w.y - (s.air ? .09 : 0) + P.h * -.0; }
    c.mats.ledR.emissiveIntensity = (this.mode === 'run' && this.inp.brake) ? 7 : 2.4; this.sh.visible = !s.air; const b = s.boost && this.mode === 'run'; for (const f of this.fl) { f.visible = b; f.material.uniforms.k.value = 1; f.material.uniforms.t.value = this.t; }
    if (this.head) { const f = tmp.set(Math.sin(s.dir), 0, -Math.cos(s.dir)); this.head.position.set(s.x + f.x * 1.9, s.y + 1.15, s.z + f.z * 1.9); this.head.target.position.set(s.x + f.x * 32, s.y + 32 * a.grade - .3, s.z + f.z * 32); this.head.target.updateMatrixWorld(); }
  }
  particles(dt) {
    const s = this.sim, P = this.parts, c = this.car, run = this.mode === 'run' || this.mode === 'fin'; if (run && !s.air && s.state === 'run') {
      const i = s.a.i, snowy = this.st.snow > .3, edge = Math.abs(s.d) > this.T.hw - 1.4, ice = this.T.ice[i], sl = Math.abs(s.slip), rx = Math.cos(s.dir + s.slip), rz = Math.sin(s.dir + s.slip), bx = -Math.sin(s.dir + s.slip) * c.L * .3, bz = Math.cos(s.dir + s.slip) * c.L * .3;
      for (const q of [-1, 1]) { const x = s.x + bx + rx * q * c.W * .41, z = s.z + bz + rz * q * c.W * .41, r = (s.drift ? 30 : 0) + (edge && s.v > 12 ? 26 : 0) + (snowy && s.v > 15 ? 9 : 0) + (ice > .4 ? 8 : 0); if (Math.random() < r * dt) P.add(x, s.y + .15, z, Math.sin(s.dir) * s.v * .45 + (Math.random() - .5) * 2, .8 + Math.random() * 2, -Math.cos(s.dir) * s.v * .45 + (Math.random() - .5) * 2, { life: .6 + Math.random() * .6, s0: .25, s1: 1.5 + (s.drift ? 1 : 0), col: snowy || edge && this.st.snow > -.2 ? [.92, .95, 1] : [.68, .67, .66], al: s.drift ? .42 : .34, g: -.4 }); this.skids.mark(q, x, s.y + .03 + q * s.W * .4 * Math.tan(s.a.bank || 0) * 0 + .015, z, rx, rz, (s.drift || (this.inp.brake && s.v > 8) || sl > .3) && ice < .5 ? clamp(.4 + sl) : 0); }
      if (s.scrape) for (let k = 0; k < 2; k++) P.add(s.x + rx * s.scrape * c.W * .5, s.y + .55, s.z + rz * s.scrape * c.W * .5, Math.sin(s.dir) * s.v * .6 + (Math.random() - .5) * 5, 1 + Math.random() * 4, -Math.cos(s.dir) * s.v * .6 + (Math.random() - .5) * 5, { life: .3 + Math.random() * .3, s0: .05, s1: .02, col: [6, 2.8, .7], al: 1, g: 12, drag: .4, glow: 1 });
      if (s.hull < 35 && Math.random() < dt * 24) P.add(s.x + Math.sin(s.dir) * c.L * .35, s.y + .9, s.z - Math.cos(s.dir) * c.L * .35, Math.sin(s.dir) * s.v * .7, 2.2, -Math.cos(s.dir) * s.v * .7, { life: .9, s0: .25, s1: 1.5, col: [.13, .13, .14], al: .5 });
    } else if (s.air) this.skids.last = {}; P.update(dt); this.deb.update(dt);
    if (this.snow) { const u = this.snow.u, w = s.wind || 0, th = s.a.th || 0, st = this.st.storm; u.c.value.copy(this.cam.position); u.t.value = this.t; const side = 6 + w * 13; u.w.value.set(st ? Math.cos(th) * side : 1.2, st ? -5.5 : -1.7, st ? Math.sin(th) * side : .6); u.vel.value.set(Math.sin(s.dir) * s.v, 0, -Math.cos(s.dir) * s.v).multiplyScalar(st ? .55 : .35); }
  }
  camera(dt, snap) {
    const s = this.sim, c = this.cam, T = this.T, pos = tmp, port = this.port, k = snap ? 1e3 : 1, D = snap ? 1 : dt; let fov = 60;
    if (this.mode === 'menu' || this.mode === 'load') { // park hâlinde sergileme turu
      this.menuT = (this.menuT || 0) + dt; const g = this.garage, a = g ? 2.45 + (this.orb || 0) + Math.sin(this.menuT * .22) * .35 : 2.62 + Math.sin(this.menuT * .11) * .42 + (this.orb || 0), r = (g ? 6.1 : 6.6) * (port ? 1.5 : 1) * (this.car.L / 4.5) ** .6, h = g ? 1.5 : 1.15; const th = s.dir + Math.PI - a; pos.set(s.x + Math.sin(th) * r, s.y + h, s.z - Math.cos(th) * r); const gy = T.terrain(pos.x, pos.z); pos.y = Math.max(pos.y, gy + .9); this.camP.lerp(pos, 1 - Math.exp(-5 * k * D)); c.position.copy(this.camP); const rt = port ? 0 : g ? .55 : 1.35; this.look.lerp(pos.set(s.x + Math.cos(th) * rt, s.y + (port ? (g ? .2 : -.1) : .95), s.z + Math.sin(th) * rt), 1 - Math.exp(-6 * k * D)); c.lookAt(this.look); fov = port ? 52 : 42; this.fov = fov;
    } else if (this.mode === 'intro') { const f = clamp(this.introT / 3.4), e = f * f * (3 - 2 * f), a = T.at(s.s + lerp(190, 0, e), 0), th = a.th + lerp(-.9, 0, e), r = lerp(46, 6.4, e), h = lerp(30, 2.4, e); c.position.set(a.x - Math.sin(th) * r, Math.max(a.y + h, T.terrain(a.x - Math.sin(th) * r, a.z + Math.cos(th) * r) + 2.5), a.z + Math.cos(th) * r); const b = T.at(s.s + lerp(420, 14, e), 0); c.lookAt(b.x, b.y + lerp(26, 1.2, e), b.z); this.camYaw = s.dir; this.camP.copy(c.position); fov = lerp(50, 62, e); this.fov = fov;
    } else if (this.mode === 'fin' && this.won !== undefined && this.finT > .5) { const a = s.dir + 2.5 + this.finT * .16, r = port ? 8.5 : 7; pos.set(s.x + Math.sin(a) * r, s.y + 1.6 + this.finT * .25, s.z - Math.cos(a) * r); pos.y = Math.max(pos.y, T.terrain(pos.x, pos.z) + 1); this.camP.lerp(pos, 1 - Math.exp(-2.6 * dt)); c.position.copy(this.camP); c.lookAt(s.x, s.y + 1, s.z); fov = port ? 68 : 52;
    } else {
      const dead = s.state === 'dead' && s.why === 'fall'; this.camYaw += wrap(s.dir + s.slip * .28 - this.camYaw) * (1 - Math.exp(-(s.drift ? 5 : 7.5) * k * D)); this.cg = damp(this.cg || 0, clamp(this.gr, -.2, .25), snap ? 99 : 5, D || 1); this.kick = damp(this.kick || 0, 0, 1.6, dt); const cy = this.camYaw, r = (5.7 + s.v * .012 + (s.boost ? .7 : 0)) * (port ? 1.22 : 1) + this.car.L * .12, h = (port ? 2.9 : 2.15) + this.car.spec.b.top[4][1] * .32;
      if (!dead) { pos.set(s.x - Math.sin(cy) * r, s.y + h - this.cg * r * .8, s.z + Math.cos(cy) * r); this.camP.x = pos.x; this.camP.z = pos.z; this.camP.y = snap ? pos.y : damp(this.camP.y, pos.y, 16, dt); } const rd = T.at(s.s - r, 0), gy = T.gap[rd.i] ? -999 : rd.y + .9; this.camP.y = Math.max(this.camP.y, gy); c.position.copy(this.camP);
      if (this.shake > .01 || s.boost || s.v > 40) { const q = this.shake * .22 + (s.boost ? .018 : 0) + clamp((s.v - 40) / 60) * .012, t = this.t * 31; c.position.x += noise(t, 1) * q; c.position.y += noise(t, 7) * q; c.position.z += noise(t, 13) * q; } this.shake = damp(this.shake, 0, 4.2, dt); c.lookAt(s.x + Math.sin(cy) * 9, s.y + (port ? 1.6 : 1.45) + this.cg * 8, s.z - Math.cos(cy) * 9); c.rotateZ(clamp(-s.w * s.v * .0016, -.045, .045)); fov = (port ? 74 : 60) + Math.min(16, s.v * .17) + (s.boost ? 9 : 0);
    }
    this.fov = snap ? fov : damp(this.fov, fov, 4.5, dt); c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const u = this.post.fin.uniforms, B = this.mode === 'run' ? clamp((s.v - 34) / 90) * .10 + (s.boost ? .13 : 0) : 0; this.bl = damp(this.bl || 0, B, 5, dt); u.blur.value = this.bl; u.time.value = this.t % 10; u.ex.value = damp(u.ex.value, (this.st.night ? 1.55 : this.st.storm ? 1.1 : [1.25, 1.35, 1.1, 1.3, 1, 1.25, 1, 1.08, 1.25, 1.15][this.idx]) * (this.T.tun[s.a.i || 0] === 1 && !this.st.night ? 1.7 : 1), snap ? 99 : 2.2, D || 1);
  }
  render() { this.r.info.reset(); this.post.render(this.world.scene, this.cam); }
}
