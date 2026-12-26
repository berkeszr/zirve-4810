// Pist: yol çizgisi, yükseklik, tehlikeler ve arazi yüksekliği (çizimden bağımsız)
import { rng, clamp, lerp, smooth, noise, fbm, ridged } from './util.js';
export const DS = 2;

export class Track {
  constructor(st, idx = 0) {
    this.st = st; this.idx = idx; this.hw = st.hw; const R = this.R = rng(st.seed * 7919);
    this.L = st.len; const n = this.n = Math.ceil((st.len + 420) / DS); // bitişten sonra kaçış yolu
    this.start = 40; this.finish = st.len;
    for (const k of ['x', 'y', 'z', 'th', 'k', 'grade', 'bank', 'side', 'clear']) this[k] = new Float32Array(n);
    this.bridge = new Uint8Array(n); this.gap = new Uint8Array(n); this.ice = new Float32Array(n); this.tun = new Uint8Array(n); this.railL = new Uint8Array(n); this.railR = new Uint8Array(n);
    this.layout(R); this.features(R); this.heights(R); this.obstacles(R);
  }
  layout(R) {
    const { n, st } = this, k = new Float32Array(n), free = this.free = []; let th = 0, i = 55, dir = R() < .5 ? 1 : -1, hair = st.hair ? [.42, .74].slice(0, st.hair + (st.len > 2500 ? 1 : 0)) : [];
    const seg = (len, c) => { const m = Math.round(len / DS); for (let j = 0; j < m && i < n; j++) k[i++] = c; th += c * len; };
    while (i < n - 230) {
      const p = i / (this.L / DS);
      if (hair.length && p > hair[0]) { // saç tokası: iki keskin dönüş
        hair.shift(); const r = Math.max(46, st.rMin * .52), a = 1.36 * dir;
        seg(Math.abs(a - th) * r * 1.35, Math.sign(a - th) / (r * 1.35)); seg(120, 0); seg(2.72 * r, -dir / r); seg(150, 0); seg(1.3 * r * 1.3, dir / (r * 1.3)); seg(70, 0); dir = -dir; continue;
      }
      if (R() < .14) { const s0 = i; seg(70 + R() * 90, 0); free.push([s0, i]); }
      else {
        const r = st.rMin * (.95 + R() * 1.05), a = .55 + R() * .85; let t = dir * a;
        if (Math.abs(th + t) > 1.15) t = Math.abs(th) < .2 ? dir * 1.1 : -Math.sign(th) * (Math.abs(th) + .25 + R() * .5);
        seg(Math.abs(t) * r, Math.sign(t) / r); seg(6 + R() * 22, 0); dir = R() < .85 ? -Math.sign(t) : Math.sign(t);
      }
    }
    const e = Math.abs(th) * 160; if (e > 6) seg(e, -Math.sign(th) / 160);
    // eğriliği yumuşat (klotoid)
    let a = k; for (let it = 0; it < 3; it++) { const b = new Float32Array(n), w = 5; let s = 0; for (let j = -w; j < n; j++) { if (j + w < n) s += a[j + w]; if (j - w - 1 >= 0) s -= a[j - w - 1]; if (j >= 0) b[j] = s / (2 * w + 1); } a = b; }
    this.k.set(a); this.integrate();
  }
  integrate() {
    const { n, st } = this, a = this.k; let x = 0, z = 0, th = 0;
    for (let j = 0; j < n; j++) { this.th[j] = th; this.x[j] = x; this.z[j] = z; th += a[j] * DS; x += Math.sin(th) * DS; z -= Math.cos(th) * DS; }
    if (st.coast) for (let j = 0; j < n; j++) this.side[j] = .78 + .16 * noise(j * .01, st.seed); else for (let j = 0; j < n; j++) this.side[j] = clamp(Math.sin(this.th[j]) * 1.5 * (Math.abs(Math.sin(this.th[j])) > .8 ? 1.3 : 1) + noise(j * .006, st.seed) * 2.4, -1, 1);
    for (let it = 0; it < 6; it++) for (let j = 1; j < n - 1; j++) this.side[j] = (this.side[j - 1] + this.side[j] * 2 + this.side[j + 1]) / 4;
  }
  straight(R, len, from, to, used) { // düz ve boş bir aralık bul
    const m = Math.round(len / DS); let best = -1, bv = 1e9;
    for (let t = 0; t < 400; t++) {
      const a = Math.round(lerp(from, to, R()) * this.L / DS); if (used.some(u => a < u[1] + 70 && a + m > u[0] - 70)) continue;
      let v = 0; for (let j = a - 50; j < a + m + 25; j += 3) v = Math.max(v, Math.abs(this.k[j] || 0)); if (v < bv) { bv = v; best = a; }
    }
    if (best >= 0) used.push([best, best + m]); return best;
  }
  features(R) {
    const { st, n } = this, used = this.used = []; this.gorges = []; this.jumps = []; this.tunnels = [];
    const G = st.gaps || 0, B = st.bridges || 0, T = st.tunnels || 0;
    for (let i = 0; i < G; i++) { const len = 20 + this.idx * .9 + i * 2, a = this.straight(R, len + 190, .16 + i * .8 / G, .1 + (i + 1) * .8 / G, used); if (a < 0) continue;
      const g0 = a + 75, m = Math.round(len / DS), g1 = g0 + m; this.jumps.push({ i0: g0, i1: g1 });
      for (let j = g0; j < g1; j++) this.gap[j] = 1; for (let j = g0 - 10; j < g1 + 8; j++) this.bridge[j] = 1; this.gorges.push({ i: (g0 + g1) >> 1, hl: len / 2 + 17 }); for (let j = g0 - 48; j < g1 + 34; j++) this.k[j] = 0; }
    if (G) this.integrate();
    for (let i = 0; i < B; i++) { const a = this.straight(R, 120, .1 + i * .8 / B, .05 + (i + 1) * .8 / B, used); if (a < 0) continue; for (let j = a; j < a + 60; j++) this.bridge[j] = 1; this.gorges.push({ i: a + 30, hl: 58 }); }
    for (let i = 0; i < T; i++) { const len = 170 + R() * 110, a = this.straight(R, len, .14 + i * .76 / T, .1 + (i + 1) * .76 / T, used); if (a < 0) continue; const m = Math.round(len / DS), open = st.tunnels === 1 ? 0 : i % 2; for (let j = a; j < a + m; j++) this.tun[j] = open ? 2 : 1; this.tunnels.push({ i0: a, i1: a + m, open }); }
    for (const t of this.tunnels) for (let j = t.i0 - 25; j < t.i1 + 25; j++) { const w = smooth(t.i0 - 25, t.i0, j) * (1 - smooth(t.i1, t.i1 + 25, j)); this.side[j] = lerp(this.side[j], t.open ? Math.sign(this.side[(t.i0 + t.i1) >> 1]) * .9 : 0, w); }
    for (const g of this.gorges) { const r = Math.ceil(g.hl / DS) + 6; for (let j = g.i - r; j < g.i + r; j++) this.side[j] *= .15; }
    // korkuluk: virajların dışı ve köprüler hep korkuluklu; bazı uçurum kenarları açık
    for (let j = 0; j < n; j++) {
      const s = this.side[j], op = this.idx >= 3 && Math.abs(this.k[j]) < 1 / 260 && noise(j * .02, 5 + st.seed) > .22 && !this.used.some(u => j > u[0] - 60 && j < u[1] + 60);
      this.railL[j] = s < -.25 ? 2 : op && s > .35 ? 0 : 1; this.railR[j] = s > .25 ? 2 : op && s < -.35 ? 0 : 1;
      if (this.bridge[j]) this.railL[j] = this.railR[j] = 1; if (this.tun[j]) this.railL[j] = this.railR[j] = 2; if (this.gap[j]) this.railL[j] = this.railR[j] = 0;
    }
  }
  heights(R) {
    const { n, st } = this, climb = (st.to - st.from) * .82, base = climb / this.L; let s = 0; const g = new Float32Array(n);
    for (let j = 0; j < n; j++) { const p = j * DS; let v = base * (1 + .55 * noise(p * .0045, st.seed + 2) + .35 * noise(p * .013, st.seed + 8)); v *= smooth(0, 90, p) * (1 - .85 * smooth(this.L - 40, this.L + 60, p)); v *= 1 - .35 * smooth(1 / 90, 1 / 50, Math.abs(this.k[j])); g[j] = v; s += v * DS; }
    const f = climb / s; let y = 0; for (let j = 0; j < n; j++) { this.y[j] = y; y += Math.max(.005, g[j] * f) * DS; }
    for (const a of this.jumps) { // rampa ve alçak iniş
      for (let j = a.i0 - 11; j < a.i0; j++) this.y[j] += 2.3 * ((j - a.i0 + 11) / 10) ** 1.7;
      const y0 = this.y[a.i0 - 12]; for (let j = a.i0; j < a.i1 + 45; j++) { const w = 1 - smooth(a.i1 + 6, a.i1 + 45, j); this.y[j] = lerp(this.y[j], Math.min(this.y[j], y0 + .4), w); }
    }
    for (let j = 0; j < n; j++) { this.grade[j] = (this.y[Math.min(n - 1, j + 1)] - this.y[Math.max(0, j - 1)]) / (2 * DS); this.grade[j] = clamp(this.grade[j], -.2, .45); this.bank[j] = clamp(-this.k[j] * 7.5, -.085, .085); }
    for (const a of this.jumps) this.grade[a.i0 - 1] = this.grade[a.i0 - 2];
    // hızlı arama ağı + seyrek noktalar
    this.cell = 40; this.hash = new Map(); this.sp = [];
    for (let j = 0; j < n; j++) { const key = Math.floor(this.x[j] / 40) * 4096 + Math.floor(this.z[j] / 40); let a = this.hash.get(key); if (!a) this.hash.set(key, a = []); a.push(j); }
    for (let j = 0; j < n; j += 12) this.sp.push(j);
    for (let j = 0; j < n; j++) { let c = 400; for (const q of this.sp) if (Math.abs(q - j) > 75) c = Math.min(c, Math.hypot(this.x[q] - this.x[j], this.z[q] - this.z[j])); this.clear[j] = c; }
    const sp = this.sp, m = sp.length; this.S = { x: new Float32Array(m), z: new Float32Array(m), y: new Float32Array(m), s: new Float32Array(m), rx: new Float32Array(m), rz: new Float32Array(m), c: new Float32Array(m) };
    sp.forEach((j, i) => { this.S.x[i] = this.x[j]; this.S.z[i] = this.z[j]; this.S.y[i] = this.y[j]; this.S.s[i] = this.side[j]; this.S.rx[i] = Math.cos(this.th[j]); this.S.rz[i] = Math.sin(this.th[j]); this.S.c[i] = clamp((this.clear[j] - 40) / 190, .1, 1); });
    for (const g of this.gorges) { g.x = this.x[g.i]; g.z = this.z[g.i]; g.dx = Math.sin(this.th[g.i]); g.dz = -Math.cos(this.th[g.i]); }
    const e = n - 1; this.peak = { x: this.x[e] + (st.coast ? 1500 : 260), z: this.z[e] - 1750, h: this.y[e] + (this.idx === 9 ? 520 : st.coast ? 700 : 1500 - this.idx * 95) };
  }
  // (s) için örnek; d yanal mesafe (sağ +)
  at(s, d = 0, o = {}) {
    const f = clamp(s / DS, 0, this.n - 1.001), i = f | 0, t = f - i, x = lerp(this.x[i], this.x[i + 1], t), z = lerp(this.z[i], this.z[i + 1], t), th = lerp(this.th[i], this.th[i + 1], t);
    o.th = th; o.bank = lerp(this.bank[i], this.bank[i + 1], t); o.k = lerp(this.k[i], this.k[i + 1], t); o.grade = lerp(this.grade[i], this.grade[i + 1], t);
    o.x = x + Math.cos(th) * d; o.z = z + Math.sin(th) * d; o.y = lerp(this.y[i], this.y[i + 1], t) + d * Math.tan(o.bank) * 1; o.i = i; return o;
  }
  // yakın noktayı bul: { s, d }
  project(x, z, hint) {
    let i = clamp(Math.round(hint / DS), 1, this.n - 2), best = 1e9, bi = i;
    for (let j = Math.max(0, i - 14); j < Math.min(this.n, i + 15); j++) { const q = (this.x[j] - x) ** 2 + (this.z[j] - z) ** 2; if (q < best) { best = q; bi = j; } }
    const th = this.th[bi], dx = x - this.x[bi], dz = z - this.z[bi];
    return { s: bi * DS + dx * Math.sin(th) - dz * Math.cos(th), d: dx * Math.cos(th) + dz * Math.sin(th), i: bi };
  }
  // Arazi yüksekliği. out.d = yola uzaklık
  terrain(x, z, out) {
    const S = this.S, m = S.x.length; let W = 0, H = 0, Q = 0, C = 0, md = 1e12, mi = 0;
    for (let i = 0; i < m; i++) { const dx = x - S.x[i], dz = z - S.z[i], q = dx * dx + dz * dz; if (q < md) { md = q; mi = i; } const w = 1 / ((q + 160) * (q + 160)), l = (dx * S.rx[i] + dz * S.rz[i]) / Math.sqrt(q + 30); W += w; H += w * S.y[i]; Q += w * S.s[i] * l; C += w * S.c[i]; }
    H /= W; Q /= W; C /= W; let d = Math.sqrt(md), ry = 0, near = -1;
    if (d < 75) {
      let b = 1e9, j0 = this.sp[mi]; for (let j = Math.max(0, j0 - 14); j < Math.min(this.n, j0 + 15); j++) { const q = (x - this.x[j]) ** 2 + (z - this.z[j]) ** 2; if (q < b) { b = q; near = j; } }
      const th = this.th[near], a = (x - this.x[near]) * Math.sin(th) - (z - this.z[near]) * Math.cos(th), l = (x - this.x[near]) * Math.cos(th) + (z - this.z[near]) * Math.sin(th);
      d = Math.min(Math.hypot(Math.max(0, Math.abs(a) - 1), l), d); ry = this.y[near] + this.grade[near] * clamp(a, -2, 2) + clamp(l, -this.hw, this.hw) * Math.tan(this.bank[near]);
    }
    // yamaç / uçurum profili
    const nz = fbm(x * .02, z * .02, 3), up = Math.max(0, Q), dn = Math.max(0, -Q);
    let h = H + up * C * (30 * (1 - Math.exp(-Math.max(0, d - 9) / 12)) + .95 * Math.min(d, 380)) * (1 + nz * .45) - dn * C * (24 * (1 - Math.exp(-Math.max(0, d - 6) / 13)) + .85 * Math.min(d, 330)) * (1 + nz * .3);
    h += nz * 5 * smooth(8, 60, d) + (ridged(x * .011 + 3, z * .011, 4) - .45) * 26 * C * smooth(12, 90, d) * (.35 + Math.abs(Q));
    if (d > 60) {
      const a = smooth(60, 420, d) * 120 + smooth(300, 2000, d) * 980;
      if (this.st.coast) h -= smooth(16, 170, d) * smooth(.02, .3, dn) * 46; h += (this.st.coast ? 1 - smooth(-.04, .3, dn) : 1) * (ridged(x * .00095 + this.st.seed, z * .00095, 5) - .34) * a;
      const px = x - this.peak.x, pz = z - this.peak.z, r = Math.hypot(px, pz);
      if (r < 2600) { // zirve: kıvrımlı, asimetrik dört sırtlı sivri dağ
        const wx = px + noise(px * .0016, pz * .0016 + 7) * 330, wz = pz + noise(px * .0016 + 5, pz * .0016) * 330, wr = Math.hypot(wx, wz), an = Math.atan2(wz, wx);
        const rg = Math.abs(Math.cos(an * 2 + .9 + noise(wr * .0011, 3) * .8)), e = clamp(1 - wr / (820 + 1150 * rg ** 1.6)), sm = Math.hypot(wx + 420, wz + 160), e2 = clamp(1 - sm / 900);
        const rough = ridged(x * .0032, z * .0032, 6) - .42, sh = e * (.42 + .58 * e) + e2 * .13, p = H + (this.peak.h - H) * Math.min(1, sh) + rough * 520 * smooth(0, .3, e) * (1 - .82 * smooth(.55, 1, e));
        h = lerp(h, Math.max(h, p), smooth(70, 330, d));
      }
    }
    for (const g of this.gorges) { const dx = x - g.x, dz = z - g.z, a = Math.abs(dx * g.dx + dz * g.dz), l = Math.abs(dx * g.dz - dz * g.dx); if (l < 420 && a < g.hl * 1.5) h -= (62 + nz * 14) * (1 - smooth(g.hl * .55, g.hl * 1.02 + l * .06, a)) * (1 - smooth(260, 420, l)); }
    if (near >= 0) {
      const br = this.bridge[near]; let e = 1 - smooth(this.hw + 2.6, this.hw + 13, d);
      if (br) e = 0; else for (const g of this.gorges) { const q = Math.abs(near - g.i) * DS; if (q < g.hl + 8) e *= smooth(g.hl - 13, g.hl, q); }
      h = lerp(h, ry - .55, e);
      if (br) h = Math.min(h, ry - 6);
    }
    if (out) { out.d = d; out.near = near; out.q = Q; } return h;
  }
  obstacles(R) {
    const { st, hw } = this, O = this.obs = [], P = this.pick = [], from = 230, to = this.L - 130;
    const inFeat = s => this.jumps.some(j => s > j.i0 * DS - 170 && s < j.i1 * DS + 110), taken = [];
    const place = (min, tun = true) => { for (let t = 0; t < 200; t++) { const s = lerp(from, to, R()); if (inFeat(s) || (!tun && (this.tun[(s / DS) | 0] || this.bridge[(s / DS) | 0])) || taken.some(q => Math.abs(q - s) < min)) continue; taken.push(s); return s; } return -1; };
    const lane = () => (R() < .5 ? -1 : 1) * hw * .5;
    for (let i = 0; i < (st.logs || 0); i++) { const s = place(110, false); if (s < 0) continue; const q = R() < .5 ? -1 : 1; O.push({ t: 'log', s, d: q * hw * .52, hl: .55, hd: hw * .5, q }); }
    for (let i = 0; i < (st.rocks || 0); i++) { const s = place(100, false); if (s < 0) continue; const d = lane() * (.6 + R() * .8), r = .8 + R() * .55; O.push({ t: 'rock', s, d, hl: r, hd: r, r }); }
    for (let i = 0; i < (st.drifts || 0); i++) { const s = place(90, false); if (s < 0) continue; const q = R() < .5 ? -1 : 1; O.push({ t: 'drift', s, d: q * hw * .62, hl: 7, hd: hw * .4, q }); }
    for (let i = 0; i < (st.cones || 0); i++) { const s = place(160, false); if (s < 0) continue; const q = R() < .5 ? -1 : 1; for (let j = 0; j < 9; j++) O.push({ t: 'cone', s: s + j * 5, d: q * lerp(hw - .3, .6, Math.min(1, j / 5)), hl: .3, hd: .3 }); O.push({ t: 'block', s: s + 48, d: q * hw * .5, hl: .35, hd: hw * .42, q }); }
    for (let i = 0; i < (st.ice || 0); i++) { const s = place(70, false); if (s < 0) continue; const m = 14 + (R() * 14 | 0); for (let j = 0; j < m; j++) { const q = ((s / DS) | 0) + j; if (!this.gap[q]) this.ice[q] = Math.min(1, Math.min(j, m - j) / 3); } }
    this.bould = []; for (let i = 0; i < (st.boulders || 0); i++) { const s = place(130, false); if (s < 0) continue; const j = (s / DS) | 0, q = this.side[j] >= 0 ? 1 : -1; const c = 1 + (R() * 2 | 0); for (let k = 0; k < c; k++) this.bould.push({ s: s + k * 9 + R() * 4, q, r: .95 + R() * .7, delay: k * .55, v: 6.5 + R() * 3 }); }
    this.traffic = []; for (let i = 0; i < st.traffic; i++) { const s = 170 + (this.L - 300) * (i + .3 + R() * .5) / st.traffic, on = i < 0 ? 0 : (i % Math.max(1, Math.round(st.traffic / Math.max(1, st.oncoming || .001))) === 1 && st.oncoming); this.traffic.push({ s, dir: on ? -1 : 1, d: (on ? -1 : 1) * hw * .48, v: (on ? 11 : 9 + this.idx * .9) + R() * 4, kind: st.trucks && R() < .5 ? 'truck' : ['0', '1', '3', '4'][(R() * 4) | 0] }); }
    this.winds = []; if (st.wind) for (let s = 380; s < this.L - 200; s += 330 + R() * 160) if (!inFeat(s) && !inFeat(s + 130)) this.winds.push({ s0: s, s1: s + 120, f: R() < .5 ? -1 : 1 });
    for (let s = 200, i = 0; s < this.L - 80; s += 170 + R() * 90, i++) P.push({ t: i % 4 === 3 ? 'fix' : 'nitro', s, d: [-.55, 0, .55][(R() * 3) | 0] * hw });
    // yukarıdan düşen kar kütleleri ve altınlar
    this.slabs = []; for (let i = 0; i < (st.slabs || 0); i++) { const s = place(85, false); if (s > 0) this.slabs.push({ s, r: 1.5 + R() * .6, aim: R() < .35 + this.idx * .06, d: (R() * 2 - 1) * hw * .6 }); }
    this.coins = []; for (let s = 130, d = 0; s < this.L - 90; s += 95 + R() * 85) { d = (R() * 2 - 1) * hw * .6; const e = clamp(d + (R() * 2 - 1) * hw * .8, -hw * .7, hw * .7); for (let k = 0; k < 6; k++) { const q = s + k * 6.5, j = (q / DS) | 0; if (!this.gap[j]) this.coins.push({ s: q, d: lerp(d, e, smooth(0, 5, k)) }); } }
    for (const j of this.jumps) P.push({ t: 'nitro', s: j.i0 * DS - 130, d: 0 });
  }
}
