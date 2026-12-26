// Sürüş fiziği ve oyun kuralları (çizimden bağımsız; Node'da da test edilir)
import { clamp, lerp, damp } from './util.js';
import { DS } from './track.js';
const G = 17, SL = 1.3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Sim {
  constructor(track, car, race = false, lig = 0, count = 7, live = null) {
    this.live = live; this.wall = 0; this.rec = []; this.recT = 0; // live: { slot, peers: [{ id, slot }], bots: [{ id, slot }], host }
    this.T = track; this.c = car; this.W = car.b.W; this.L = car.b.L; this.ev = []; this.a = {}; this.b = {};
    this.vmax = car.top / 3.6; this.time = 0; this.nitro = .35; this.hull = 100; this.state = 'grid'; this.stats = { drift: 0, air: 0, near: 0, crash: 0, takedown: 0, maxV: 0 };
    this.obs = track.obs.map(o => ({ ...o })); this.pick = track.pick.map(o => ({ ...o })); this.bould = track.bould.map(o => ({ ...o, on: 0 })); this.traffic = track.traffic.map(o => ({ ...o, y: 0 }));
    this.coins = track.coins.map(o => ({ ...o })); this.slabs = track.slabs.map(o => ({ ...o, on: 0 })); this.zone = { f: 0, b: 0, l: 0, r: 0 }; Object.assign(this.stats, { coin: 0, chain: 0, airSum: 0, driftPts: 0 }); this.chain = 0; this.mult = 1; this.link = 0; this.dT = 0; this.mini = 0; this.hold = 0; this.place_ = 1; this.bumpT = 0;
    this.lig = lig; const lv = this.lv = Math.min(1, track.idx / 12 + lig * .3); // bot ustalığı 0..1
    this.riv = race ? Array.from({ length: count }, (_, i) => { const g = count - 1 - i, row = (g + 1) >> 1; return { i, s: track.start + row * 8.5, d: (g % 2 ? 1 : -1) * track.hw * .42, td: (g % 2 ? 1 : -1) * track.hw * .42, v: 0, slip: 0, out: 0, p: .965 - i * lerp(.024, .012, lv), y: 0, t: i * .03, nb: 5 + i * 1.7, nt: 0, ag: i % 3 === 0 }; }) : [];
    const grid = g => ({ s: track.start + (g >> 1) * 8.5, d: (g % 2 ? -1 : 1) * track.hw * .42 });
    if (live) this.riv = [...live.peers.map(p => ({ ...p, peer: 1, remote: 1 })), ...live.bots.map(p => ({ ...p, remote: live.host ? 0 : 1 }))].map((p, i) => { const g = grid(p.slot), k = Math.max(0, i - live.peers.length); return { ...p, i, ...g, td: g.d, v: 0, slip: 0, out: 0, p: .965 - k * lerp(.03, .016, lv), y: 0, t: i * .03, nb: 5 + i * 1.7, nt: 0, ag: i % 3 === 0, R: { s: g.s, d: g.d, v: 0, slip: 0, age: 0 } }; }); if (race) { this.base = race === true ? car : race; this.profile(); } this.ease = 1;
    this.wind = 0; this.inv = 0; this.steer = 0; this.w = 0; this.slip = 0; this.drift = false; { const g = live ? grid(live.slot) : { s: track.start, d: race ? track.hw * .42 : 0 }; this.put(g.s, g.d, 0); }
    if (track.st.avalanche) this.av = { s: -150, v: 0 };
  }
  put(s, d, v) { const a = this.T.at(s, d, this.a); Object.assign(this, { s, d, v, x: a.x, z: a.z, y: a.y, gy: a.y, vy: 0, air: false, airT: 0, dir: a.th, slip: 0, w: 0, drift: false, scrape: 0 }); }
  profile() { // rakiplerin güvenli hız eğrisi
    const T = this.T, c = this.base, n = T.n, v = this.vp = new Float32Array(n), vm = c.top / 3.6; for (let j = 0; j < n; j++) v[j] = Math.min(vm * .97, Math.sqrt(c.grip * (T.ice[j] ? .6 : 1) * 1.08 / (Math.abs(T.k[j]) + 1e-5)));
    for (let j = n - 2; j >= 0; j--) v[j] = Math.min(v[j], Math.sqrt(v[j + 1] ** 2 + 2 * c.grip * .62 * DS)); let u = 5; for (let j = (T.start / DS) | 0; j < n; j++) { u = Math.min(v[j], Math.sqrt(u * u + 2 * DS * Math.max(.4, (c.acc + 1.1) * (1 - (u / vm) ** 1.7) - T.grade[j] * 4.9))); v[j] = u; }
  }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  go() { this.state = 'run'; }
  crash(why) {
    if (this.state !== 'run') return; this.state = 'dead'; this.deadT = 1.7; this.why = why; this.stats.crash++; this.emit('crash', { why, v: this.v });
  }
  // side: f ön, b arka, l sol, r sağ
  hurt(n, side = 'f') { if (this.inv > 0) return; const q = n / this.c.tough; this.zone[side] = Math.min(1, this.zone[side] + q / 45); this.hull -= q; if (this.hull <= 0) { this.hull = 0; this.crash('wreck'); } }
  respawn() {
    let s = this.s - 14; for (const j of this.T.jumps) if (s > j.i0 * DS - 190 && s < j.i1 * DS + 12) s = j.i0 * DS - 200;
    s = Math.max(this.T.start, s); for (const o of this.obs) if (!o.hit && Math.abs(o.s - s - 20) < 32) o.hit = 'gone';
    for (const t of this.traffic) if (Math.abs(t.s - s) < 45) t.out = 9;
    this.put(s, 0, Math.min(this.vmax * .5, 30)); if (this.why !== 'fall') { this.hull = 100; for (const k in this.zone) this.zone[k] = 0; } else this.hull = Math.max(this.hull, 60); this.chain = 0; this.mult = 1; this.link = 0; this.mini = 0; this.inv = 2.2; this.state = 'run'; this.nitro = Math.max(this.nitro, .5); if (this.av) this.av.s = Math.min(this.av.s, s - 170); this.emit('respawn');
  }
  step(dt, inp) {
    const T = this.T, c = this.c; if (this.state !== 'grid') this.wall += dt;
    if (this.state === 'grid' || this.state === 'done') { if (this.state === 'done') this.coast(dt); return; }
    this.time += dt; if ((this.recT -= dt) <= 0) { this.recT += .4; this.rec.push([this.s, this.d, this.slip]); }
    if (this.state === 'dead') { this.deadT -= dt; this.v = damp(this.v, 0, 2.5, dt); if (this.why === 'fall') { this.vy -= G * dt; this.y += this.vy * dt; this.x += Math.sin(this.dir) * this.v * dt; this.z -= Math.cos(this.dir) * this.v * dt; } if (this.deadT <= 0) this.respawn(); this.world(dt); return; }
    this.inv = Math.max(0, this.inv - dt);
    const a = T.at(this.s, this.d, this.a), i = a.i, ice = this.air ? 0 : T.ice[i], rel = wrap(this.dir - a.th);
    // güç
    const boost = this.boost = !!inp.nitro && this.nitro > 0 && inp.gas > 0; if (boost) { if (!this.wasBoost) this.emit('nitro'); this.nitro = Math.max(0, this.nitro - .27 / c.nitro * dt); } this.wasBoost = boost; this.mini = Math.max(0, this.mini - dt); const mt = this.mini > 0;
    const vt = this.vmax * (boost ? 1.17 : mt ? 1.08 : 1) * (1 - this.zone.f * .07) + (boost ? 6 : 0), grip = c.grip * lerp(1, .45, ice) * (T.st.storm ? .92 : 1);
    if (!this.air) {
      let acc = (c.acc + (boost ? 5.5 + c.acc * .5 : 0) + (mt ? 6.5 : 0)) * (inp.gas || 0) * (1 - (this.v / vt) ** 1.7); if (this.v > vt) acc = -(this.v - vt) * .9;
      acc -= a.grade * 9.8 * .5 + (inp.gas ? 0 : 1.2 + this.v * .05);
      if (inp.brake && !this.drift) acc -= grip * .95; if (this.drift) acc -= .5 + (inp.brake ? 1.2 : 0);
      acc -= Math.abs(this.steer) * this.v * .025; this.v = Math.max(inp.brake ? 0 : 1.5, this.v + acc * dt);
    }
    // direksiyon ve drift
    this.steer = damp(this.steer, inp.steer, this.drift ? 6 : Math.abs(inp.steer) > Math.abs(this.steer) ? 7 : 11, dt);
    const S = this.steer, kv = a.k * this.v; this.hold = Math.abs(S) > .72 && this.v > 17 && !this.air ? this.hold + dt : 0;
    if (!this.drift && !this.air && this.v > 11 && ((inp.brake && Math.abs(S) > .16) || this.hold > .42)) { this.drift = true; this.dT = 0; this.weak = 0; if (this.link <= 0) { this.chain = 0; this.mult = 1; } this.dSign = Math.sign(S); this.emit('drift'); }
    const max = Math.min(grip / Math.max(this.v, 4), this.v / 8.5), as = clamp(kv * (this.drift ? .8 : .62), -max * .85, max * .85);
    let w = S * max * (this.drift ? 1.22 : 1) + as - clamp(rel, -.3, .3) * (this.drift ? 1.1 : 1.7) * (1 - Math.min(1, Math.abs(S) * 1.6)) + (this.zone.r - this.zone.l) * .05 * max; { const o = this.d / (T.hw - this.W * .3), out = o * rel; if (Math.abs(o) > .5 && out > 0 && (o > 0 ? T.railR : T.railL)[i]) w -= Math.sign(o) * max * clamp((Math.abs(o) - .5) * 2.2) * clamp(Math.abs(rel) * 5) * 1.05; } // kenarda yola döndüren yardım
    w = clamp(w, -max * 1.7, max * 1.7);
    this.w = damp(this.w, this.air ? 0 : w, ice ? lerp(12, 3.2, ice) : 13, dt); this.dir += this.w * dt;
    const sT = this.drift ? clamp(S * (inp.brake ? .72 : .58) + clamp(kv * .5, -.24, .24), -.8, .8) : S * (.05 + ice * .3); this.slip = damp(this.slip, sT, this.drift ? 4.6 : 6, dt);
    if (this.drift) {
      const q = Math.abs(this.slip), sg = Math.sign(this.slip); this.dT += dt; if (q > .16 && sg !== this.dSign) { this.dSign = sg; this.mult = Math.min(8, this.mult + 1); this.emit('swing'); } this.weak = q < .13 ? this.weak + dt : 0;
      this.nitro = Math.min(1, this.nitro + .34 * q * c.nitro * dt); this.stats.drift += this.v * dt; this.chain += this.v * q * 11 * this.mult * dt; if (((this.dT + dt) / 2.2 | 0) > (this.dT / 2.2 | 0)) this.mult = Math.min(8, this.mult + 1);
      if (this.weak > .3 || this.v < 9 || this.air) { this.drift = false; this.link = 1.5; if (this.dT > .9 && this.v > 9) { this.mini = Math.min(1.5, .35 + this.dT * .3); this.emit('turbo', { p: this.mini }); } }
    } else if (this.link > 0 && !this.air) { this.link -= dt; if (this.link <= 0) this.bank(); }
    // rüzgâr
    let wf = 0; for (const q of T.winds) if (this.s > q.s0 && this.s < q.s1) wf = q.f; this.wind = damp(this.wind, wf, 2.5, dt);
    this.shv = damp(this.shv || 0, 0, 3.4, dt); const px = this.wind * 2.5 * (this.air ? 1.3 : 1) + this.shv;
    this.x += (Math.sin(this.dir) * this.v + Math.cos(a.th) * px) * dt; this.z += (-Math.cos(this.dir) * this.v + Math.sin(a.th) * px) * dt;
    const p = T.project(this.x, this.z, this.s); this.s = p.s; this.d = p.d;
    this.vertical(dt); if (this.state !== 'run') return this.world(dt); this.edges(dt); this.hits(dt); this.world(dt);
    this.stats.maxV = Math.max(this.stats.maxV, this.v);
    if (this.s >= T.finish && this.state === 'run') { if (this.chain) this.bank(); this.place_ = this.rank(); this.wall0 = this.wall; this.state = 'done'; this.emit('finish'); }
  }
  bank() { const n = Math.round(this.chain); this.link = 0; if (n > 80) { this.stats.chain = Math.max(this.stats.chain, n); this.stats.driftPts += n; this.emit('bank', { n }); } this.chain = 0; this.mult = 1; }
  rank() { return 1 + this.riv.filter(q => q.fin ? q.fin < this.wall : q.s > this.s).length; }
  // ağdan gelen konum
  remote(p) { const q = this.riv.find(q => q.id === p.id); if (!q || (!q.peer && this.live.host)) return; q.remote = 1; Object.assign(q.R, { s: p.s, d: p.d, v: p.v, slip: p.slip, age: 0 }); q.nit = p.nit; q.drift = p.drift; if (p.out && !q.out) { q.out = 2; q.sp = 1; } if (Math.abs(p.s - q.s) > 60) { q.s = p.s; q.d = p.d; } }
  knock() { if (this.state !== 'run' || this.inv > 0) return false; this.v *= .5; this.drift = false; this.chain = 0; this.nitro = Math.max(0, this.nitro - .1); this.zone.b = Math.min(1, this.zone.b + .25); this.hull = Math.max(8, this.hull - 12); this.emit('bump', { f: 16, x: Math.random() - .5, rear: true }); return true; }
  get place() { return this.place_; } set place(v) { this.place_ = v; }
  coast(dt) { const a = this.T.at(this.s, this.d, this.a); this.v = damp(this.v, 0, .9, dt); this.dir = damp(this.dir, a.th - this.d * .01, 4, dt); this.x += Math.sin(this.dir) * this.v * dt; this.z -= Math.cos(this.dir) * this.v * dt; const p = this.T.project(this.x, this.z, this.s); this.s = p.s; this.d = p.d; this.y = this.T.at(this.s, this.d, this.a).y; this.slip = damp(this.slip, this.v > 6 ? .5 : .9, 1.2, dt); this.steer = damp(this.steer, 0, 5, dt); this.air = false; this.boost = false; this.drift = false; this.world(dt); }
  vertical(dt) {
    const T = this.T, a = T.at(this.s, this.d, this.a), gap = T.gap[a.i], gy = gap ? -1e4 : a.y;
    this.vy -= G * dt; const ny = this.y + this.vy * dt;
    if (this.air) {
      this.y = ny; this.airT += dt;
      if (this.y <= gy) { if (gy - this.y > 1.25) { this.v *= .2; this.vy = 0; return this.crash('fall'); } const hit = -this.vy; this.y = gy; this.air = false; if (this.airT > .18) { this.emit('land', { hit, dur: this.airT }); this.stats.air = Math.max(this.stats.air, this.airT); this.stats.airSum += this.airT; if (this.airT > .5) this.nitro = Math.min(1, this.nitro + .15); if (hit > 13) this.hurt((hit - 13) * 2); } this.vy = this.lvy = 0; this.airT = 0; }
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
    this.dir = a.th + (rel * q > 0 ? -q * Math.min(.05, Math.abs(rel) * .25) : rel); this.v = Math.max(3, this.v * (1 - Math.min(.55, imp * .028)) - 5 * dt); this.scrape = q; if (imp > 5) { this.drift = false; this.chain *= .5; this.mult = 1; if (this.chain) this.link = 1.2; }
    if (imp > 3) { const fr = Math.abs(rel) > .42; this.emit('wall', { imp, q, fr }); this.hurt(Math.max(0, imp - 5) * (fr ? 1.25 : .7), fr ? 'f' : q > 0 ? 'r' : 'l'); if (fr) this.zone[q > 0 ? 'r' : 'l'] = Math.min(1, this.zone[q > 0 ? 'r' : 'l'] + imp * .012); }
  }
  hits(dt) {
    const T = this.T, high = this.y - T.at(this.s, this.d, this.a).y, ov = (o, hl, hd) => Math.abs(this.s - o.s) < hl + this.L / 2 && Math.abs(this.d - o.d) < hd + this.W / 2 - .12;
    for (const o of this.obs) {
      if (o.hit || Math.abs(o.s - this.s) > 20 || high > 1.3 || !ov(o, o.hl, o.hd)) continue;
      if (o.t === 'drift') { this.v = Math.max(9, this.v - this.v * 1.5 * dt); if (!o.snd) { o.snd = 1; this.emit('snow', { o }); } continue; }
      if (o.t === 'cone') { o.hit = { v: this.v }; this.v *= .99; this.emit('cone', { o }); continue; }
      if (this.inv > 0) continue; o.hit = { v: this.v }; const v = this.v; this.v *= this.boost ? .62 : .32; this.emit('smash', { o, v, x: o.d - this.d }); this.hurt(8 + v * (this.boost ? .35 : .75));
    }
    for (const o of this.bould) if (o.on === 1 && !o.hit && ov(o, o.r * .8, o.r * .8) && high < o.r * 1.6 && this.inv <= 0) { o.hit = 1; const v = this.v; this.v *= .4; const sd = Math.abs(o.d - this.d) > this.W * .42 ? (o.d > this.d ? 'r' : 'l') : 'f'; this.emit('smash', { o: { ...o, t: 'boulder' }, v, x: o.d - this.d, sd }); this.hurt(16 + v * .5, sd); }
    for (const t of this.traffic) {
      if (t.out || Math.abs(t.s - this.s) > 30) continue; const hl = t.kind === 'truck' ? 3.3 : 2.1, hw = t.kind === 'truck' ? 1.25 : .9, dv = this.v - t.v * t.dir;
      if (high < 1.4 && ov(t, hl, hw) && this.inv <= 0) {
        if (this.boost && t.kind !== 'truck') { t.out = 1e-3; t.fl = { v: this.v, q: Math.sign(t.d - this.d) || 1 }; this.v *= .94; this.nitro = Math.min(1, this.nitro + .12); this.stats.takedown++; this.emit('takedown', { o: t, v: dv }); this.hurt(3); }
        else { t.out = 1e-3; t.fl = { v: this.v * .7, q: Math.sign(t.d - this.d) || 1 }; if (t.kind === 'truck') t.fl.v *= .3; this.v = Math.max(5, Math.min(this.v, Math.max(t.v * t.dir, this.v * .42))); const sd = Math.abs(t.s - this.s) < hl * .9 ? (t.d > this.d ? 'r' : 'l') : 'f'; this.emit('smash', { o: { ...t, t: 'car' }, v: dv, x: t.d - this.d, sd }); this.hurt(4 + dv * .62, sd); }
      } else if (!t.near && (this.s - t.s) > 0 && (this.s - t.s) < 6 && dv > 9 && Math.abs(this.d - t.d) < hw + this.W / 2 + 1.0) { t.near = 1; this.nitro = Math.min(1, this.nitro + .1); this.stats.near++; this.emit('near'); }
    }
    for (const o of this.pick) if (!o.got && Math.abs(o.s - this.s) < 3 && Math.abs(o.d - this.d) < 2.1 && high < 2.4) { o.got = 1; if (o.t === 'nitro') this.nitro = Math.min(1, this.nitro + .34); else { this.hull = Math.min(100, this.hull + 45); for (const k in this.zone) this.zone[k] *= .35; } this.emit('pick', { o }); }
    for (const o of this.coins) if (!o.got && Math.abs(o.s - this.s) < 2.8 && Math.abs(o.d - this.d) < 1.7 && high < 2.4) { o.got = 1; this.stats.coin++; this.emit('coin', { o }); }
    for (const o of this.slabs) if (o.on === 2 && !o.hit && this.inv <= 0 && high < 1.6 && Math.abs(o.s - this.s) < o.r + this.L * .42 && Math.abs(o.d - this.d) < o.r * .85 + this.W * .42) { o.hit = 1; const v = this.v; this.v *= this.boost ? .75 : .5; this.emit('smash', { o: { ...o, t: 'snowball' }, v, x: o.d - this.d }); this.hurt(6 + v * .32); }
    for (const q of this.riv) this.contact(q, high);
  }
  // araba araba: yandan bindirme iter ve savurur, arkadan vurma hız aktarır, nitro ya da duvar devirir
  knockOut(q, sg, v, mine) { q.out = 3.4; q.sp = sg; q.flip = 1; q.vd = sg * clamp(Math.abs(v) * .35 + 2, 2, 7); if (mine) { this.nitro = Math.min(1, this.nitro + .2); this.stats.takedown++; this.emit('takedown', { o: q, v, riv: 1 }); } else this.emit('rivcrash', { o: q }); }
  contact(q, high) {
    if (q.out || q.s > this.T.L + 150 || high > 1.4 || this.inv > 0 || this.time < 1.2) return; const ds = q.s - this.s, dd = q.d - this.d, sg = Math.sign(dd) || 1; if (Math.abs(ds) > 4.3 || Math.abs(dd) > 1.85) return; const dv = this.v - q.v, side = Math.abs(ds) < 3.4 && Math.abs(dd) > .95;
    const a = this.T.at(this.s, 0, this.b), vl = Math.sin(wrap(this.dir - a.th)) * this.v + (this.shv || 0), close = (vl - (q.ld || 0)) * sg; // yanal kapanma hızı
    if ((this.boost || this.mini > 0) && ds > -2 && (dv > 3 || side) && this.state === 'run') { this.v *= .97; this.knockOut(q, sg, Math.max(Math.abs(dv), 8), true); this.hurt(3, side ? (sg > 0 ? 'r' : 'l') : 'f'); return; }
    if (side) {
      const p = 1.86 - Math.abs(dd), k = clamp(close, 0, 14); q.d += sg * p * .6; this.x -= Math.cos(a.th) * sg * p * .4; this.z -= Math.sin(a.th) * sg * p * .4; q.td = q.d + sg * 1.2;
      if (this.time > this.bumpT) { q.vd = (q.vd || 0) + sg * (1.6 + k * .85); q.by = this.time; q.yaw = sg * Math.min(.3, .06 + k * .025) * (ds > 0 ? 1 : -1); this.shv = clamp((this.shv || 0) - sg * (1 + k * .4 + Math.max(0, -(q.ld || 0) * sg) * .6), -6, 6); this.dir -= sg * Math.min(.05, .008 + k * .004); }
    } else if (ds > 0) { if (dv > 0) { q.v += dv * .55 + 1; this.v -= dv * .5; q.by = this.time; if (dv > 15 && this.state === 'run') { this.knockOut(q, sg, dv, true); this.hurt(dv * .45, 'f'); return; } if (dv > 5) { q.vd = (q.vd || 0) + sg * dv * .22; q.yaw = -sg * Math.min(.35, dv * .025); } } } else if (dv < 0) { q.v += dv * .6; this.v = Math.min(this.vmax * 1.1, this.v - dv * .3); if (dv < -5) this.shv = clamp((this.shv || 0) - sg * dv * -.12, -4, 4); }
    if (this.time > this.bumpT) { this.bumpT = this.time + .4; const f = Math.abs(dv) * .8 + (side ? 4 + Math.abs(close) : 0); this.emit('bump', { f, x: dd, side, rear: ds < 0, o: q }); if (f > 6) this.hurt(f * .28, side ? (sg > 0 ? 'r' : 'l') : ds > 0 ? 'f' : 'b'); }
  }
  // rakipler kendi arasında da çarpışır
  pack(dt) {
    const T = this.T, R = this.riv, lim = T.hw - .75;
    for (let i = 0; i < R.length; i++) { const q = R[i]; if (q.remote) continue; for (let j = i + 1; j < R.length; j++) { const o = R[j]; if (q.out || o.out || q.s > T.L || o.remote) continue; const ds = o.s - q.s, dd = o.d - q.d; if (Math.abs(ds) > 4.2 || Math.abs(dd) > 1.8) continue; const sg = Math.sign(dd) || (i % 2 ? 1 : -1), dv = q.v - o.v, side = Math.abs(ds) < 3.3 && Math.abs(dd) > .9;
        if (side) { const p = (1.82 - Math.abs(dd)) * .5; q.d -= sg * p; o.d += sg * p; if (this.time > (q.bt || 0)) { q.vd = (q.vd || 0) - sg * 1.7; o.vd = (o.vd || 0) + sg * 1.7; q.yaw = sg * .1; o.yaw = -sg * .1; } } else { const F = ds > 0 ? q : o, B = ds > 0 ? o : q, d = F.v - B.v; if (d > 0) { F.v -= d * .5; B.v += d * .45; if (F.nt > 0 && d > 9 && this.time > 6) this.knockOut(B, sg, d, false); } }
        if (this.time > (q.bt || 0)) { q.bt = this.time + .5; this.emit('rivbump', { o: q, f: Math.abs(dv) + (side ? 4 : 0) }); } } }
    for (const q of R) { if (q.remote) continue; if (q.vd) { q.d += q.vd * dt; q.vd = damp(q.vd, 0, q.out ? 1.1 : 2.4, dt); if (Math.abs(q.vd) < .05) q.vd = 0; } if (q.yaw) { q.yaw = damp(q.yaw, 0, 3.2, dt); if (Math.abs(q.yaw) < .004) q.yaw = 0; }
      if (Math.abs(q.d) > lim) { const sg = Math.sign(q.d); if (!q.out && (q.vd || 0) * sg > 3.4 && q.v > 12) this.knockOut(q, -sg, q.vd * 2, this.time - (q.by ?? -9) < 1.5); else if (q.vd) q.vd *= -.35; q.d = sg * lim; } q.ld = dt > 0 ? (q.d - (q.pd ?? q.d)) / dt : 0; q.pd = q.d; }
  }
  rivals(dt) {
    const T = this.T, lv = this.lv; for (const q of this.riv) {
      if (this.state === 'grid') continue; if (!q.fin && q.s >= T.finish) q.fin = this.wall;
      if (q.remote) { // başka telefondaki araç: son bilinen hızla ilerlet, yumuşakça düzelt
        const r = q.R; r.age += dt; if (!q.peer && r.age > 2) { q.remote = 0; q.v = r.v; } else { if (r.age > 1.2) r.v = damp(r.v, 0, .8, dt); r.s += r.v * dt; q.v = r.v; q.s = Math.min(T.L + 260, Math.max(q.s, q.s + r.v * dt + (r.s - q.s) * Math.min(1, dt * 3.5))); q.d = damp(q.d, r.d, 5, dt); q.slip = damp(q.slip, r.slip, 6, dt); if (q.out > 0) q.out = Math.max(0, q.out - dt); this.rivY(q); continue; }
      }
      if (q.out > 0) { q.out -= dt; q.v = damp(q.v, 4, 1.3, dt); if (q.out <= 0) { q.out = 0; q.flip = 0; q.vd = 0; q.d = clamp(q.d, -T.hw * .5, T.hw * .5); } }
      const j = clamp((q.s / DS) | 0, 1, T.n - 8), g = q.s - this.s, rb = g > 0 ? 1 - clamp((g - 10 - lv * 25) / 200, 0, lerp(.36, .15, lv)) : 1 + clamp((-g - 30) / 300, 0, .11); let vt = this.vp[j + 2] * q.p * (.79 + T.idx * .0125 + this.lig * .065) * this.ease * rb;
      // nitro: ustalaştıkça daha sık ve düzlükte
      if ((q.nb -= dt) <= 0 && !q.out && this.time > 3) { let st = true; for (let k = 4; k < 44; k += 5) if (Math.abs(T.k[Math.min(T.n - 1, j + k)]) > 1 / 170) st = false; if (st) { q.nt = 1.1 + lv; q.nb = lerp(11, 5, lv) + q.i * .5; } else q.nb = .5; } q.nt = Math.max(0, q.nt - dt); if (q.nt > 0) vt = Math.min(vt * 1.13, vt + 9); if (q.s > T.L) vt *= Math.max(0, 1 - (q.s - T.L - 40 - q.i * 25) / 90);
      if (!q.out) q.v += clamp(vt - q.v, -15 * dt, (this.base.acc * 1.15 + 2 + (q.nt > 0 ? 5 : 0)) * dt); q.s = Math.min(T.L + 260, q.s + Math.max(0, q.v) * dt);
      if ((q.t -= dt) <= 0 && !q.out) { q.t = .16; let b = 1e9; for (let n = -3; n <= 3; n++) { const d = n / 3 * (T.hw - 1.5); let f = Math.abs(d - q.d) * .3 + Math.abs(d + clamp(T.k[j + 10] * 300, -1, 1) * -2) * .12; const chk = (s, od, r, w, look = q.v * 1.7 + 12) => { const e = s - q.s; if (e > -4 && e < look && Math.abs(od - d) < r + 1.25) f += w * (1.4 - e / look); };
          for (const o of this.obs) if (!o.hit) chk(o.s, o.d, o.hd, 9); for (const o of this.slabs) if (o.on && !o.hit) chk(o.s, o.d, o.r, 9); for (const t of this.traffic) if (!t.out) chk(t.s, t.d, 1.1, 8, t.dir < 0 ? 75 : 34); for (const o of this.riv) if (o !== q) chk(o.s, o.d, 1, 4, 14); const al = Math.abs(q.s - this.s); if (q.ag && lv > .12 && al < 5 && Math.abs(q.d - this.d) < 5 && this.time > (q.rm || 9)) { f += Math.abs(d - this.d) * 1.6; q.ram = 1; } else if (this.s > q.s) chk(this.s, this.d, 1, 4, 16); else if (q.ag && lv > .25 && q.s - this.s < 26) f += Math.abs(d - this.d) * .5 * lv; // usta botlar önünü kapatır
          if (f < b) { b = f; q.td = d; } } if (q.ram) { q.ram = 0; q.rt = (q.rt || 0) + .16; if (q.rt > 1.4) { q.rt = 0; q.rm = this.time + lerp(9, 4, lv); } } }
      q.d += clamp((q.td - q.d) * 2.4, -5.5, 5.5) * dt * Math.min(1, q.v / 8) * lerp(.75, 1.15, lv); q.slip = damp(q.slip, clamp(T.k[j] * q.v * .8 + (q.td - q.d) * .03, -.5, .5), 4, dt); q.drift = Math.abs(q.slip) > .2 && q.v > 14; q.nit = !q.out && q.nt > 0 && q.v > 12;
      if (!q.out) for (const o of this.slabs) if (o.on === 2 && !o.hit && Math.abs(o.s - q.s) < o.r + 2 && Math.abs(o.d - q.d) < o.r + .6) { o.hit = 1; q.out = 2.2; q.sp = 1; this.emit('rivhit', { o, g: q.s - this.s }); }
      this.rivY(q);
    }
  }
  rivY(q) {
    { const T = this.T, j = clamp((q.s / DS) | 0, 1, T.n - 8), m = T.jumps.find(m => j >= m.i0 - 1 && j < m.i1 + 3), a = T.at(q.s, q.d, this.b); q.y = a.y; q.gr = a.grade; if (m) { const f = clamp((q.s / DS - m.i0 + 1) / (m.i1 + 4 - m.i0)); q.y = lerp(T.y[m.i0 - 1], T.y[m.i1 + 3], f) + 4 * f * (1 - f) * 2.4; q.gr = .1 - f * .25; }
    }
  }
  world(dt) { // trafik, kayalar, çığ
    const T = this.T;
    for (const t of this.traffic) {
      if (t.out) { t.out += dt; continue; } const g = t.s - this.s; if (g > 420 || g < -120) continue;
      let v = t.v; if (t.dir > 0) for (const o of this.obs) if (!o.hit && o.t !== 'cone' && o.s - t.s > 0 && o.s - t.s < 26 && Math.abs(o.d - t.d) < o.hd + 1) { t.d = damp(t.d, -t.d0 || (t.d0 = t.d, -t.d), 1.2, dt); v *= .6; }
      const j = clamp((t.s / DS) | 0, 0, T.n - 40); let near = false; for (let k = 0; k < 24; k++) if (T.gap[j + k * t.dir]) near = true; if (near) { t.out = 9; continue; } // boşluğa gelen araç yoldan çekilir
      t.s += v * t.dir * dt; if (t.s > T.L + 200 || t.s < 20) t.out = 9;
    }
    this.rivals(dt); if (this.state !== 'grid') this.pack(dt); if (this.state === 'run') this.place_ = this.rank();
    for (const o of this.slabs) {
      if (!o.on) { const g = o.s - this.s; if (g > 0 && g < this.v * SL + 9 && this.v > 9 && this.state === 'run') { o.on = 1; o.t = 0; if (o.aim) o.d = clamp(this.d, -T.hw * .7, T.hw * .7); this.emit('slab', { o }); } }
      else if (o.on === 1 && (o.t += dt) >= SL - .12) { o.on = 2; this.emit('slabhit', { o, g: o.s - this.s }); }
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
    for (const o of sim.slabs) if (o.on && !o.hit) chk(o.s, o.d, o.r + .3, 13); for (const q of sim.riv) if (!q.out && q.v < v + 2) chk(q.s, q.d, 1.1, 6);
    for (const p of sim.pick) if (!p.got && p.s > sim.s && p.s - sim.s < 60 && Math.abs(p.d - d) < 1.4) cost -= .8; return cost; };
  for (let q = -6; q <= 6; q++) { const d = q / 6 * (T.hw - 1.1), f = free(d); if (f < bs) { bs = f; td = d; } }
  const la = Math.max(9, v * .55), t = T.at(sim.s + la, td, {}), want = Math.atan2(t.x - sim.x, -(t.z - sim.z)); inp.steer = clamp(wrap(want - sim.dir) * 5.5, -1, 1);
  const jump = T.jumps.some(j => sim.s > j.i0 * DS - 170 && sim.s < j.i0 * DS); if (v > lim * 1.02 && !jump) { inp.gas = 0; inp.brake = v > lim * 1.1 && Math.abs(sim.steer) < .14; }
  inp.nitro = jump || (sim.nitro > .3 && lim > v * 1.25) || (sim.wasBoost && lim > v * 1.1); return inp;
}
