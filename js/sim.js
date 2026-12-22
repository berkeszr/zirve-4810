// Sürüş fiziği ve oyun kuralları (çizimden bağımsız; Node'da da test edilir)
import { clamp, lerp, damp } from './util.js';
import { DS } from './track.js';
const G = 17, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Sim {
  constructor(track, car) {
    this.T = track; this.c = car; this.W = car.b.W; this.L = car.b.L; this.ev = []; this.a = {}; this.b = {};
    this.vmax = car.top / 3.6; this.time = 0; this.nitro = .35; this.hull = 100; this.state = 'grid'; this.stats = { drift: 0, air: 0, near: 0, crash: 0, takedown: 0, maxV: 0 };
    this.obs = track.obs.map(o => ({ ...o })); this.pick = track.pick.map(o => ({ ...o })); this.bould = track.bould.map(o => ({ ...o, on: 0 })); this.traffic = track.traffic.map(o => ({ ...o, y: 0 }));
    this.wind = 0; this.inv = 0; this.steer = 0; this.w = 0; this.slip = 0; this.drift = false; this.place(track.start, 0, 0);
    if (track.st.avalanche) this.av = { s: -150, v: 0 };
  }
  place(s, d, v) { const a = this.T.at(s, d, this.a); Object.assign(this, { s, d, v, x: a.x, z: a.z, y: a.y, gy: a.y, vy: 0, air: false, airT: 0, dir: a.th, slip: 0, w: 0, drift: false, scrape: 0 }); }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  go() { this.state = 'run'; }
  crash(why) {
    if (this.state !== 'run') return; this.state = 'dead'; this.deadT = 1.7; this.why = why; this.stats.crash++; this.emit('crash', { why, v: this.v });
  }
  hurt(n) { if (this.inv > 0) return; this.hull -= n / this.c.tough; if (this.hull <= 0) { this.hull = 0; this.crash('wreck'); } }
  respawn() {
    let s = this.s - 14; for (const j of this.T.jumps) if (s > j.i0 * DS - 190 && s < j.i1 * DS + 12) s = j.i0 * DS - 200;
    s = Math.max(this.T.start, s); for (const o of this.obs) if (!o.hit && Math.abs(o.s - s - 20) < 32) o.hit = 'gone';
    for (const t of this.traffic) if (Math.abs(t.s - s) < 45) t.out = 9;
    this.place(s, 0, Math.min(this.vmax * .45, 26)); this.hull = Math.max(this.hull, 70); this.inv = 2.2; this.state = 'run'; this.nitro = Math.max(this.nitro, .5); if (this.av) this.av.s = Math.min(this.av.s, s - 170); this.emit('respawn');
  }
  step(dt, inp) {
    const T = this.T, c = this.c;
    if (this.state === 'grid' || this.state === 'done') { if (this.state === 'done') this.coast(dt); return; }
    this.time += dt;
    if (this.state === 'dead') { this.deadT -= dt; this.v = damp(this.v, 0, 2.5, dt); if (this.why === 'fall') { this.vy -= G * dt; this.y += this.vy * dt; this.x += Math.sin(this.dir) * this.v * dt; this.z -= Math.cos(this.dir) * this.v * dt; } if (this.deadT <= 0) this.respawn(); this.world(dt); return; }
    this.inv = Math.max(0, this.inv - dt);
    const a = T.at(this.s, this.d, this.a), i = a.i, ice = this.air ? 0 : T.ice[i], rel = wrap(this.dir - a.th);
    // güç
    const boost = this.boost = !!inp.nitro && this.nitro > 0 && inp.gas > 0; if (boost) { if (!this.wasBoost) this.emit('nitro'); this.nitro = Math.max(0, this.nitro - .27 / c.nitro * dt); } this.wasBoost = boost;
    const vt = this.vmax * (boost ? 1.17 : 1) + (boost ? 6 : 0), grip = c.grip * lerp(1, .45, ice) * (T.st.storm ? .92 : 1);
    if (!this.air) {
      let acc = (c.acc + (boost ? 5.5 + c.acc * .5 : 0)) * (inp.gas || 0) * (1 - (this.v / vt) ** 1.7); if (this.v > vt) acc = -(this.v - vt) * .9;
      acc -= a.grade * 9.8 * .5 + (inp.gas ? 0 : 1.2 + this.v * .05);
      if (inp.brake && !this.drift) acc -= grip * .95; if (this.drift) acc -= 1.6 + (inp.brake ? 2.2 : 0);
      acc -= Math.abs(this.steer) * this.v * .025; this.v = Math.max(inp.brake ? 0 : 1.5, this.v + acc * dt);
    }
    // direksiyon ve drift
    this.steer = damp(this.steer, inp.steer, Math.abs(inp.steer) > Math.abs(this.steer) ? 7 : 11, dt);
    if (!this.drift && inp.brake && Math.abs(this.steer) > .22 && this.v > 14 && !this.air) { this.drift = Math.sign(this.steer); this.emit('drift'); }
    if (this.drift && (this.steer * this.drift < .12 || this.v < 10 || this.air)) this.drift = false;
    const max = Math.min(grip / Math.max(this.v, 4), this.v / 8.5), as = clamp(a.k * this.v * .62, -max * .7, max * .7);
    let w = this.steer * max * (this.drift ? 1.3 : 1) + as * (this.drift ? .6 : 1) - clamp(rel, -.3, .3) * 1.7 * (1 - Math.min(1, Math.abs(this.steer) * 1.6)); w = clamp(w, -max * 1.45, max * 1.45);
    this.w = damp(this.w, this.air ? 0 : w, ice ? lerp(12, 2.6, ice) : 13, dt); this.dir += this.w * dt;
    this.slip = damp(this.slip, this.drift ? this.steer * .52 : this.steer * (.05 + ice * .3), this.drift ? 5 : 6, dt);
    if (this.drift) { this.nitro = Math.min(1, this.nitro + .12 * c.nitro * dt); this.stats.drift += this.v * dt; }
    // rüzgâr
    let wf = 0; for (const q of T.winds) if (this.s > q.s0 && this.s < q.s1) wf = q.f; this.wind = damp(this.wind, wf, 2.5, dt);
    const px = this.wind * 2.5 * (this.air ? 1.3 : 1);
    this.x += (Math.sin(this.dir) * this.v + Math.cos(a.th) * px) * dt; this.z += (-Math.cos(this.dir) * this.v + Math.sin(a.th) * px) * dt;
    const p = T.project(this.x, this.z, this.s); this.s = p.s; this.d = p.d;
    this.vertical(dt); if (this.state !== 'run') return this.world(dt); this.edges(dt); this.hits(dt); this.world(dt);
    this.stats.maxV = Math.max(this.stats.maxV, this.v);
    if (this.s >= T.finish && this.state === 'run') { this.state = 'done'; this.emit('finish'); }
  }
  coast(dt) { const a = this.T.at(this.s, this.d, this.a); this.v = damp(this.v, 0, .9, dt); this.dir = damp(this.dir, a.th - this.d * .01, 4, dt); this.x += Math.sin(this.dir) * this.v * dt; this.z -= Math.cos(this.dir) * this.v * dt; const p = this.T.project(this.x, this.z, this.s); this.s = p.s; this.d = p.d; this.y = this.T.at(this.s, this.d, this.a).y; this.slip = damp(this.slip, this.v > 6 ? .5 : .9, 1.2, dt); this.steer = damp(this.steer, 0, 5, dt); this.air = false; this.boost = false; this.drift = false; this.world(dt); }
  vertical(dt) {
    const T = this.T, a = T.at(this.s, this.d, this.a), gap = T.gap[a.i], gy = gap ? -1e4 : a.y;
    this.vy -= G * dt; const ny = this.y + this.vy * dt;
    if (this.air) {
      this.y = ny; this.airT += dt;
      if (this.y <= gy) { if (gy - this.y > 1.25) { this.v *= .2; this.vy = 0; return this.crash('fall'); } const hit = -this.vy; this.y = gy; this.air = false; if (this.airT > .18) { this.emit('land', { hit, dur: this.airT }); this.stats.air = Math.max(this.stats.air, this.airT); if (this.airT > .5) this.nitro = Math.min(1, this.nitro + .15); if (hit > 13) this.hurt((hit - 13) * 2); } this.vy = this.lvy = 0; this.airT = 0; }
      else if (this.y < a.y - 5) return this.crash('fall');
    } else if (gap || (ny > gy + .05 && this.v > 14)) { this.air = true; this.airT = 0; this.y = ny; if (gap) this.emit('jump'); }
    else { this.vy = clamp((gy - this.y) / dt, -30, 30); if (Math.abs(this.vy - (this.lvy || 0)) > 0) this.vy = this.lvy = lerp(this.lvy || 0, this.vy, .25); this.y = gy; }
  }
  edges(dt) {
    const T = this.T, i = this.a.i, lim = T.hw + .85 - this.W / 2; this.scrape = 0; if (Math.abs(this.d) <= lim) return;
    const q = Math.sign(this.d), rail = q > 0 ? T.railR[i] : T.railL[i];
    if (T.gap[i]) return;
    if (!rail) { if (Math.abs(this.d) > T.hw + 1.7) { this.vy = 1; this.crash('fall'); } return; }
    const a = T.at(this.s, q * lim, this.b), rel = wrap(this.dir - a.th), imp = Math.max(0, Math.sin(rel) * q) * this.v; this.d = q * lim; this.x = a.x; this.z = a.z;
    this.dir = a.th + (rel * q > 0 ? -q * Math.min(.05, Math.abs(rel) * .25) : rel); this.v = Math.max(3, this.v * (1 - Math.min(.55, imp * .028)) - 5 * dt); this.scrape = q; this.drift = false;
    if (imp > 3) { this.emit('wall', { imp, q }); this.hurt((imp - 3) * 1.5); }
  }
  hits(dt) {
    const T = this.T, high = this.y - T.at(this.s, this.d, this.a).y, ov = (o, hl, hd) => Math.abs(this.s - o.s) < hl + this.L / 2 && Math.abs(this.d - o.d) < hd + this.W / 2 - .12;
    for (const o of this.obs) {
      if (o.hit || Math.abs(o.s - this.s) > 20 || high > 1.3 || !ov(o, o.hl, o.hd)) continue;
      if (o.t === 'drift') { this.v = Math.max(9, this.v - this.v * 1.5 * dt); if (!o.snd) { o.snd = 1; this.emit('snow', { o }); } continue; }
      if (o.t === 'cone') { o.hit = { v: this.v }; this.v *= .99; this.emit('cone', { o }); continue; }
      if (this.inv > 0) continue; o.hit = { v: this.v }; const v = this.v; this.v *= this.boost ? .62 : .32; this.emit('smash', { o, v }); this.hurt(8 + v * (this.boost ? .35 : .75));
    }
    for (const o of this.bould) if (o.on === 1 && !o.hit && ov(o, o.r * .8, o.r * .8) && high < o.r * 1.6 && this.inv <= 0) { o.hit = 1; const v = this.v; this.v *= .4; this.emit('smash', { o: { ...o, t: 'boulder' }, v }); this.hurt(16 + v * .5); }
    for (const t of this.traffic) {
      if (t.out || Math.abs(t.s - this.s) > 30) continue; const hl = t.kind === 'truck' ? 3.3 : 2.1, hw = t.kind === 'truck' ? 1.25 : .9, dv = this.v - t.v * t.dir;
      if (high < 1.4 && ov(t, hl, hw) && this.inv <= 0) {
        if (this.boost && t.kind !== 'truck') { t.out = 1e-3; t.fl = { v: this.v, q: Math.sign(t.d - this.d) || 1 }; this.v *= .94; this.nitro = Math.min(1, this.nitro + .12); this.stats.takedown++; this.emit('takedown', { o: t, v: dv }); this.hurt(3); }
        else { t.out = 1e-3; t.fl = { v: this.v * .7, q: Math.sign(t.d - this.d) || 1 }; if (t.kind === 'truck') t.fl.v *= .3; this.v = Math.max(5, Math.min(this.v, Math.max(t.v * t.dir, this.v * .42))); this.emit('smash', { o: { ...t, t: 'car' }, v: dv }); this.hurt(4 + dv * .62); }
      } else if (!t.near && (this.s - t.s) > 0 && (this.s - t.s) < 6 && dv > 9 && Math.abs(this.d - t.d) < hw + this.W / 2 + 1.0) { t.near = 1; this.nitro = Math.min(1, this.nitro + .1); this.stats.near++; this.emit('near'); }
    }
    for (const o of this.pick) if (!o.got && Math.abs(o.s - this.s) < 3 && Math.abs(o.d - this.d) < 2.1 && high < 2.4) { o.got = 1; if (o.t === 'nitro') this.nitro = Math.min(1, this.nitro + .34); else this.hull = Math.min(100, this.hull + 40); this.emit('pick', { o }); }
  }
  world(dt) { // trafik, kayalar, çığ
    const T = this.T;
    for (const t of this.traffic) {
      if (t.out) { t.out += dt; continue; } const g = t.s - this.s; if (g > 420 || g < -120) continue;
      let v = t.v; if (t.dir > 0) for (const o of this.obs) if (!o.hit && o.t !== 'cone' && o.s - t.s > 0 && o.s - t.s < 26 && Math.abs(o.d - t.d) < o.hd + 1) { t.d = damp(t.d, -t.d0 || (t.d0 = t.d, -t.d), 1.2, dt); v *= .6; }
      const j = clamp((t.s / DS) | 0, 0, T.n - 40); let near = false; for (let k = 0; k < 24; k++) if (T.gap[j + k * t.dir]) near = true; if (near) { t.out = 9; continue; } // boşluğa gelen araç yoldan çekilir
      t.s += v * t.dir * dt; if (t.s > T.L + 200 || t.s < 20) t.out = 9;
    }
    for (const o of this.bould) {
      if (!o.on) { const g = o.s - this.s, tt = (T.hw + 17) / o.v + o.delay; if (g > 0 && g < this.v * tt + 8 && g < 330) { o.on = -1; o.wait = o.delay; o.d = o.q * (T.hw + 17); o.roll = 0; this.emit('boulder', { o }); } }
      if (o.on === -1 && (o.wait -= dt) <= 0) o.on = 1;
      if (o.on === 1) { o.d -= o.q * o.v * dt; o.roll += o.v * dt / o.r; if (o.d * o.q < -(T.hw + 30)) o.on = 2; }
    }
    if (this.av && this.state !== 'done') {
      const a = this.av, g = this.s - a.s, base = this.vmax * .52; a.v = clamp(base + (g - 85) * .3, base * .72, this.vmax * .95); if (this.time < 3) a.v = 0; a.s += a.v * dt;
      if (g < 5 && this.state === 'run') { this.crash('avalanche'); }
    }
  }
}

// Deneme sürücüsü: aşamaların bitirilebilirliğini ölçer ve menüde gösteri sürüşü yapar
export function bot(sim, skill = 1) {
  const T = sim.T, c = sim.c, inp = { steer: 0, gas: 1, brake: false, nitro: false }, v = sim.v; let lim = 999;
  for (let q = 0; q < 34; q++) { const d = q * 6 + 4, j = Math.min(T.n - 1, ((sim.s + d) / DS) | 0), k = Math.abs(T.k[j]) + 1e-5, g = c.grip * (T.ice[j] ? .5 : 1) * .82 * skill, vc = Math.sqrt(g / k * 1.15); lim = Math.min(lim, Math.sqrt(vc * vc + 2 * c.grip * .6 * Math.max(0, d - 6))); }
  let td = 0; const look = 30 + v * 1.7; let bs = 1e9;
  const free = d => { let cost = Math.abs(d) * .15 + Math.abs(d - sim.d) * .12; const chk = (s, od, r, w) => { const g = s - sim.s; if (g > -4 && g < look && Math.abs(od - d) < r + sim.W / 2 + .45) cost += w * (1.6 - g / look); };
    for (const o of sim.obs) if (!o.hit) chk(o.s, o.d, o.hd, o.t === 'cone' ? 1 : 12); for (const t of sim.traffic) if (!t.out) { const dv = v - t.v * t.dir, tt = clamp((t.s - sim.s) / Math.max(dv, 1), 0, 6); if (tt < 2.6 && t.s > sim.s - 4) chk(sim.s + Math.max(0, t.s - sim.s) * .7, t.d, 1.1, 12); }
    for (const o of sim.bould) if (o.on && o.on < 2 && !o.hit) { const tt = (o.s - sim.s) / Math.max(v, 5), dd = o.d - o.q * o.v * Math.max(0, tt - (o.on < 0 ? o.wait : 0)); if (tt > 0) chk(o.s, dd, o.r + .7, 14); }
    for (const p of sim.pick) if (!p.got && p.s > sim.s && p.s - sim.s < 60 && Math.abs(p.d - d) < 1.4) cost -= .8; return cost; };
  for (let q = -6; q <= 6; q++) { const d = q / 6 * (T.hw - 1.1), f = free(d); if (f < bs) { bs = f; td = d; } }
  const la = Math.max(9, v * .55), t = T.at(sim.s + la, td, {}), want = Math.atan2(t.x - sim.x, -(t.z - sim.z)); inp.steer = clamp(wrap(want - sim.dir) * 5.5, -1, 1);
  const jump = T.jumps.some(j => sim.s > j.i0 * DS - 170 && sim.s < j.i0 * DS); if (v > lim * 1.02 && !jump) { inp.gas = 0; inp.brake = v > lim * 1.1; if (inp.brake && Math.abs(sim.steer) > .2) inp.brake = false; }
  inp.nitro = jump || (sim.nitro > .3 && lim > v * 1.25) || (sim.wasBoost && lim > v * 1.1); return inp;
}
