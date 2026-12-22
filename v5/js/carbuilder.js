// Araba gövdesi üreticisi: kesitlerden kaplanan yüzey + yüzeye yapışan vektör parçalar
import * as THREE from '../vendor/three.js';
import { clamp, smooth, curve, lerp } from './util.js';

const CELL = .012;

// Köşeleri yuvarlatılmış çokgen
export function rp(pts, r = .02, seg = 4) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rr = p[2] ?? r;
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1e-6, db = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1e-6;
    const k = Math.min(rr, da * .48, db * .48);
    const A = [p[0] + (a[0] - p[0]) / da * k, p[1] + (a[1] - p[1]) / da * k], B = [p[0] + (b[0] - p[0]) / db * k, p[1] + (b[1] - p[1]) / db * k];
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, q = 1 - t;
      out.push([q * q * A[0] + 2 * q * t * p[0] + t * t * B[0], q * q * A[1] + 2 * q * t * p[1] + t * t * B[1]]);
    }
  }
  return out;
}
export const box = (x0, y0, x1, y1, r = .02) => rp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
export function ellipse(cx, cy, rx, ry = rx, n = 28) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }

function clipHalf(poly, ax, sign, v) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = sign * (a[ax] - v), db = sign * (b[ax] - v);
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

export class CarBuilder {
  constructor(spec, q = 1) {
    this.s = spec; this.q = q; this.acc = {};
    const s = spec;
    this.T = curve(s.top); this.B = curve(s.belt); this.Y0 = curve(s.bottom); this.PL = curve(s.plan);
    this.hw = s.W / 2;
    this.wheels = [s.tF, s.tR];
    this.Ra = s.r * (s.archK || 1.13);
    this.loft();
  }
  bin(m) { return this.acc[m] || (this.acc[m] = { p: [], n: [], i: [] }); }

  section(t) {
    const s = this.s, w = this.PL(t) * this.hw, y0 = this.Y0(t), b = this.B(t), T = this.T(t), g = T - b;
    const flare = y => {
      let f = 0;
      for (const tw of this.wheels) f += Math.exp(-(((t - tw) / (s.r * 1.25)) ** 2));
      return f * (s.flare || 0) * Math.exp(-(((y - s.r * 1.35) / .26) ** 2));
    };
    const mid = Math.exp(-(((t - (s.tF + s.tR) / 2) / ((s.tR - s.tF) * .33)) ** 4));
    const low = [], up = [];
    for (let i = 0; i <= 24; i++) {
      const k = i / 24, y = y0 + (b - y0) * k;
      let x = w * (1 - (s.tuck ?? .07) * (1 - k) ** 2.4 - (s.shoulder ?? .05) * k ** 5);
      x -= (s.scoop || 0) * mid * Math.exp(-(((k - .42) / .22) ** 2));
      x += (s.crease ?? .012) * mid * Math.max(0, 1 - Math.abs(k - .78) / .1);
      x += flare(y);
      low.push([x, y]);
    }
    const a = low[24][0], n = 2.1 + (s.boxy ?? 1.5) * smooth(.05, .38, g) + (s.hoodSq || 0) * (1 - smooth(.05, .38, g));
    for (let i = 0; i <= 40; i++) {
      const f = i / 40 * Math.PI / 2, c = Math.max(0, Math.cos(f)) ** (2 / n), sn = Math.sin(f) ** (2 / n), y = b + g * sn;
      up.push([i === 40 ? 0 : c * (a - (s.tum ?? .35) * Math.max(0, g) * sn), y]);
    }
    const re = (pts, m) => {
      const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const o = []; let j = 0;
      for (let i = 0; i <= m; i++) { const d = L[L.length - 1] * i / m; while (j < pts.length - 2 && L[j + 1] < d) j++; const k = clamp((d - L[j]) / ((L[j + 1] - L[j]) || 1)); o.push([lerp(pts[j][0], pts[j + 1][0], k), lerp(pts[j][1], pts[j + 1][1], k)]); }
      return o;
    };
    const q = this.q, m1 = Math.round(14 * q), m2 = Math.round(20 * q);
    return [...re(low, m1), ...re(up, m2).slice(1)];
  }
  halfAt(t, y) { // t noktasında, y yüksekliğinde yarım genişlik
    const p = this.section(t); let best = 0;
    for (let i = 1; i < p.length; i++) if ((p[i][1] - y) * (p[i - 1][1] - y) <= 0) { const k = (y - p[i - 1][1]) / ((p[i][1] - p[i - 1][1]) || 1); best = Math.max(best, lerp(p[i - 1][0], p[i][0], clamp(k))); }
    return best;
  }

  loft() {
    const s = this.s, rows = [], N = Math.round(s.L / .06 * this.q), ts = [];
    for (let i = 0; i <= N; i++) { const k = i / N; ts.push(s.L * (k + .045 * Math.sin(-k * Math.PI * 2) * .6)); }
    ts[0] = 0; ts[N] = s.L;
    for (const t of ts) { const p = this.section(t); const w0 = p[0][0], y0 = p[0][1]; rows.push([...p.map(a => [a[0], a[1], t]), ...p.slice(0, -1).reverse().map(a => [-a[0], a[1], t]), ...[-.94, -.5, 0, .5, .94, 1].map(k => [w0 * k, y0 - (Math.abs(k) < 1 ? .012 : 0), t])]); }
    // Burun ve kuyruk kapakları: içe doğru küçülen halkalar
    const cap = (row, dir, bulge) => {
      const ys = row.map(a => a[1]), cy = (Math.min(...ys) + Math.max(...ys)) / 2, out = [];
      for (const k of [.93, .8, .55, .28, 0]) out.push(row.map(a => [a[0] * k, cy + (a[1] - cy) * k, a[2] + dir * bulge * (1 - k ** 2.6)]));
      return out;
    };
    const all = [...cap(rows[0], -1, s.noseBulge ?? .05).reverse(), ...rows, ...cap(rows[N], 1, s.tailBulge ?? .04)];
    const M = rows[0].length, pos = [];
    for (const r of all) for (const p of r) pos.push(p[0], p[1], p[2]);
    const idx = [];
    for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + 1, c = a + M, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.body = { pos, nor: Array.from(g.attributes.normal.array), idx };
    this.maps = {
      side: this.raster(p => [p[2], p[1]], p => p[0], 1, -.15, s.L + .15),
      front: this.raster(p => [p[0], p[1]], p => p[2], -1, -this.hw - .15, this.hw + .15, t => t < s.L * .5),
      rear: this.raster(p => [p[0], p[1]], p => p[2], 1, -this.hw - .15, this.hw + .15, t => t > s.L * .5),
      top: this.raster(p => [p[0], p[2]], p => p[1], 1, -this.hw - .15, this.hw + .15, null, -.15, s.L + .15)
    };
    this.clipBody();
  }
  raster(uv, dep, sign, u0, u1, filt, v0 = 0, v1 = 2.4) {
    const C = CELL * 1.6, W = Math.ceil((u1 - u0) / C), H = Math.ceil((v1 - v0) / C), d = new Float32Array(W * H).fill(NaN);
    const { pos, idx } = this.body, P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    for (let i = 0; i < idx.length; i += 3) {
      const a = P(idx[i]), b = P(idx[i + 1]), c = P(idx[i + 2]);
      if (filt && !filt(a[2])) continue;
      const A = uv(a), B = uv(b), D = uv(c), za = dep(a), zb = dep(b), zc = dep(c);
      const den = (B[1] - D[1]) * (A[0] - D[0]) + (D[0] - B[0]) * (A[1] - D[1]); if (Math.abs(den) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor((Math.min(A[0], B[0], D[0]) - u0) / C)), x1 = Math.min(W - 1, Math.ceil((Math.max(A[0], B[0], D[0]) - u0) / C));
      const y0 = Math.max(0, Math.floor((Math.min(A[1], B[1], D[1]) - v0) / C)), y1 = Math.min(H - 1, Math.ceil((Math.max(A[1], B[1], D[1]) - v0) / C));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = u0 + x * C, py = v0 + y * C, l1 = ((B[1] - D[1]) * (px - D[0]) + (D[0] - B[0]) * (py - D[1])) / den, l2 = ((D[1] - A[1]) * (px - D[0]) + (A[0] - D[0]) * (py - D[1])) / den, l3 = 1 - l1 - l2;
        if (l1 < -.01 || l2 < -.01 || l3 < -.01) continue;
        const z = l1 * za + l2 * zb + l3 * zc, k = y * W + x;
        if (Number.isNaN(d[k]) || sign * (z - d[k]) > 0) d[k] = z;
      }
    }
    for (let it = 0; it < 6; it++) { // kenarları genişlet
      const e = d.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Number.isNaN(d[y * W + x])) { let s = 0, n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && !Number.isNaN(d[Y * W + X])) { s += d[Y * W + X]; n++; } } if (n) e[y * W + x] = s / n; }
      d.set(e);
    }
    return (u, v) => {
      const x = clamp((u - u0) / C, 0, W - 1.001), y = clamp((v - v0) / C, 0, H - 1.001), i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * W + i;
      const a = d[k], b = d[k + 1], c = d[k + W], e = d[k + W + 1], r = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
      if (!Number.isNaN(r)) return r;
      for (const q of [a, b, c, e]) if (!Number.isNaN(q)) return q;
      return NaN;
    };
  }
  arch(t, y, R = this.Ra) { let f = 9; for (const tw of this.wheels) f = Math.min(f, Math.hypot(t - tw, y - this.s.r) - R); return f; }
  clipBody() {
    const { pos, nor, idx } = this.body, o = this.bin('paint'), map = new Map(), lim = this.hw - .5;
    const V = i => { let k = map.get(i); if (k === undefined) { k = o.p.length / 3; o.p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); o.n.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); map.set(i, k); } return k; };
    const cut = new Map(), E = (a, b, fa, fb) => {
      const key = a < b ? a * 1e6 + b : b * 1e6 + a; let k = cut.get(key); if (k !== undefined) return k;
      const t = fa / (fa - fb); k = o.p.length / 3;
      for (let c = 0; c < 3; c++) { o.p.push(lerp(pos[a * 3 + c], pos[b * 3 + c], t)); }
      for (let c = 0; c < 3; c++) o.n.push(lerp(nor[a * 3 + c], nor[b * 3 + c], t));
      cut.set(key, k); return k;
    };
    const F = i => Math.abs(pos[i * 3]) < lim ? 1 : this.arch(pos[i * 3 + 2], pos[i * 3 + 1]);
    for (let i = 0; i < idx.length; i += 3) {
      const v = [idx[i], idx[i + 1], idx[i + 2]], f = v.map(F), out = [];
      if (f.every(x => x < 0)) continue;
      for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (f[j] >= 0) out.push(V(v[j])); if ((f[j] >= 0) !== (f[k] >= 0)) out.push(E(v[j], v[k], f[j], f[k])); }
      for (let j = 1; j < out.length - 1; j++) o.i.push(out[0], out[j], out[j + 1]);
    }
  }
  tri(o, A, B, C, n) { // normal yönüne göre sarım
    const p = o.p, ux = p[B * 3] - p[A * 3], uy = p[B * 3 + 1] - p[A * 3 + 1], uz = p[B * 3 + 2] - p[A * 3 + 2], vx = p[C * 3] - p[A * 3], vy = p[C * 3 + 1] - p[A * 3 + 1], vz = p[C * 3 + 2] - p[A * 3 + 2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    d >= 0 ? o.i.push(A, B, C) : o.i.push(A, C, B);
  }
  point(view, u, v, off, sx) {
    const f = this.maps[view], e = .018, d = f(u, v), du = ((f(u + e, v) - f(u - e, v)) / (2 * e)) || 0, dv = ((f(u, v + e) - f(u, v - e)) / (2 * e)) || 0;
    const L = Math.hypot(du, dv, 1); let n, p;
    if (view === 'side') { n = [1 / L, -dv / L, -du / L]; p = [d, v, u]; }
    else if (view === 'front') { n = [du / L, dv / L, -1 / L]; p = [u, v, d]; }
    else if (view === 'rear') { n = [-du / L, -dv / L, 1 / L]; p = [u, v, d]; }
    else { n = [-du / L, 1 / L, -dv / L]; p = [u, d, v]; }
    return [[(p[0] + n[0] * off) * sx, p[1] + n[1] * off, p[2] + n[2] * off], [n[0] * sx, n[1], n[2]]];
  }
  // Yüzeye yapışan parça. view: side (t,y) | front/rear (x,y) | top (x,t)
  patch(view, poly, mat, off = .006, { mirror = true, cell = .05, edge = 0, arch = false } = {}) {
    const o = this.bin(mat); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; cell /= this.q;
    for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), ny = Math.max(1, Math.ceil((y1 - y0) / cell));
    for (const sx of mirror ? [1, -1] : [1]) {
      for (let i = 0; i < nx; i++) {
        const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, col = clipHalf(clipHalf(poly, 0, 1, a), 0, -1, b);
        if (col.length < 3) continue;
        for (let j = 0; j < ny; j++) {
          const c = clipHalf(clipHalf(col, 1, 1, y0 + (y1 - y0) * j / ny), 1, -1, y0 + (y1 - y0) * (j + 1) / ny);
          if (c.length < 3 || (arch && c.some(p => this.arch(p[0], p[1]) < 0))) continue;
          const base = o.p.length / 3; let nn;
          for (const p of c) { const [q, n] = this.point(view, p[0], p[1], off, sx); o.p.push(...q); o.n.push(...n); nn = n; }
          for (let k = 1; k < c.length - 1; k++) this.tri(o, base, base + k, base + k + 1, nn);
        }
      }
      if (edge) { // kalınlık kenarı
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], [A, n] = this.point(view, a[0], a[1], off, sx), [B] = this.point(view, b[0], b[1], off, sx), [A2] = this.point(view, a[0], a[1], off - edge, sx), [B2] = this.point(view, b[0], b[1], off - edge, sx);
          const k = o.p.length / 3, m = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], c = [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], l = Math.hypot(...c) || 1;
          for (const q of [A, B, A2, B2]) { o.p.push(...q); o.n.push(c[0] / l, c[1] / l, c[2] / l); }
          o.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
      }
    }
    return this;
  }
  // Panel çizgisi
  line(view, pts, mat = 'gap', w = .008, opt = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * .4, ey = dy / l * w * .4;
      this.patch(view, [[a[0] + nx - ex, a[1] + ny - ey], [b[0] + nx + ex, b[1] + ny + ey], [b[0] - nx + ex, b[1] - ny + ey], [a[0] - nx - ex, a[1] - ny - ey]], mat, opt.off ?? .0035, { cell: .07, ...opt });
    }
    return this;
  }
  geo(mat, g, x = 0, y = 0, t = 0, rx = 0, ry = 0, rz = 0, mirror = false) {
    const o = this.bin(mat); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, t));
    const p = g.attributes.position.array, n = g.attributes.normal.array, id = g.index ? g.index.array : null, cnt = p.length / 3;
    for (const sx of mirror ? [1, -1] : [1]) {
      const b = o.p.length / 3;
      for (let i = 0; i < cnt; i++) { o.p.push(p[i * 3] * sx, p[i * 3 + 1], p[i * 3 + 2]); o.n.push(n[i * 3] * sx, n[i * 3 + 1], n[i * 3 + 2]); }
      const m = id ? id.length : cnt;
      for (let i = 0; i < m; i += 3) { const a = id ? id[i] : i, c = id ? id[i + 1] : i + 1, d = id ? id[i + 2] : i + 2; sx > 0 ? o.i.push(b + a, b + c, b + d) : o.i.push(b + a, b + d, b + c); }
    }
    return this;
  }
  rbox(mat, w, h, l, x, y, t, r = .015, mirror = false, rx = 0, ry = 0, rz = 0) {
    const s = new THREE.Shape(rp([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, 3).map(p => new THREE.Vector2(p[0], p[1])));
    const b = Math.min(r, l * .3), g = new THREE.ExtrudeGeometry(s, { depth: l - 2 * b, bevelEnabled: true, bevelSize: 0, bevelOffset: -b * .0, bevelThickness: b, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -l / 2 + b);
    return this.geo(mat, g, x, y, t, rx, ry, rz, mirror);
  }
  splitter(mat, y, ext = .03, len = .9, th = .018) { // burun hattını izleyen ön dudak
    const a = []; for (let i = 0; i <= 14; i++) { const t = len * (i / 14) ** 1.5; a.push([this.PL(t) * this.hw * .97 + ext, -(t - ext - .06 * (1 - i / 14))]); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...a, ...a.slice().reverse().map(p => [-p[0], p[1]])].map(p => new THREE.Vector2(p[0], p[1]))), { depth: th, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); return this.geo(mat, g, 0, y, 0);
  }
  cyl(mat, r0, r1, h, x, y, t, axis = 'z', mirror = false, seg = 24, open = false) {
    const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);
    return this.geo(mat, g, x, y, t, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0, mirror);
  }
  tube(mat, pts, r, mirror = false, seg = 6) {
    return this.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pts.length * 5, r, seg), 0, 0, 0, 0, 0, 0, mirror);
  }

  // ---------- hazır parçalar ----------
  arches({ mat = 'black', w = .04, off = .012, wells = true } = {}) {
    const s = this.s, R = this.Ra;
    for (const tw of this.wheels) {
      const y0 = this.Y0(tw) + .005, a0 = Math.asin(clamp((y0 - s.r) / R, -.95, .95)), n = 36, a = [], well = this.bin('dark');
      for (let i = 0; i <= n; i++) a.push(a0 + (Math.PI - 2 * a0) * i / n);
      if (w) for (let i = 0; i < n; i++) {
        const q = (g, r) => [tw + Math.cos(g) * r, s.r + Math.sin(g) * r];
        this.patch('side', [q(a[i], R - .004), q(a[i], R + w), q(a[i + 1], R + w), q(a[i + 1], R - .004)], mat, off, { cell: .12 });
      }
      if (wells) for (const sx of [1, -1]) for (let i = 0; i < n; i++) {
        const b = well.p.length / 3;
        for (const g of [a[i], a[i + 1]]) {
          const t = tw + Math.cos(g) * R, y = s.r + Math.sin(g) * R, x = (this.maps.side(t, y) || this.hw) + (w ? off : 0);
          for (const X of [x, this.hw - .5]) { well.p.push(X * sx, y, t); well.n.push(0, -Math.sin(g), -Math.cos(g)); }
        }
        well.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    // taban
    this.rbox('dark', s.W * .84, .05, s.L * .9, 0, this.Y0(s.L / 2) + .05, s.L / 2);
    return this;
  }
  glass({ ws, rs, side, sideGap = .028, topGap = .075, pillars = [], rear = 'top', trim = 'gloss', wsk = .9, rsk = .88 }) {
    const s = this.s;
    const cap = (t0, t1, k0, k1, view) => {
      const X = t => { const g = this.T(t) - this.B(t); return this.halfAt(t, this.T(t) - Math.max(.012, g * .16)); };
      const L = [], n = 8;
      for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n); L.push([X(t) * lerp(k0, k1, i / n), view === 'top' ? t : this.T(t)]); }
      const bow = .05 * Math.sign(t0 - t1) * (view === 'top' ? 1 : 0), P = [...L.map(p => [...p])], ctr = [];
      for (let i = 1; i < 6; i++) { const x = P[n][0] * (1 - i / 3); ctr.push([x, P[n][1] + bow * .35 * (1 - (x / P[n][0]) ** 2)]); }
      const bot = []; for (let i = 1; i < 6; i++) { const x = P[0][0] * (-1 + i / 3); bot.push([x, P[0][1] + bow * (1 - (x / P[0][0]) ** 2)]); }
      return [...P, ...ctr, ...P.slice().reverse().map(p => [-p[0], p[1]]), ...bot];
    };
    if (ws) { const a = cap(ws[0], ws[1], wsk, wsk, 'top'); this.patch('top', a, 'glass', .006, { mirror: false, edge: .004 }); const c = a.map(p => [p[0] * 1.035, lerp((ws[0] + ws[1]) / 2, p[1], 1.05)]); this.patch('top', c, trim, .003, { mirror: false }); }
    if (rs) { const a = cap(rs[0], rs[1], rsk, rsk, rear); this.patch(rear, a, 'glass', .006, { mirror: false, edge: .004 }); const cy = a.reduce((q, p) => q + p[1], 0) / a.length; this.patch(rear, a.map(p => [p[0] * 1.04, lerp(cy, p[1], 1.08)]), trim, .003, { mirror: false }); }
    if (side) {
      const mk = (g, t0, t1) => {
        const lo = [], hi = [], n = 26;
        for (let i = 0; i <= n; i++) {
          const t = lerp(t0, t1, i / n), k = side.kick ? side.kick(t) : 0, a = this.B(t) + sideGap - g + k;
          let b = this.T(t) - topGap;
          while (b > a && this.point('side', t, b, 0, 1)[1][0] < .74) b -= .01; // sütun kıvrımına taşma
          b += g;
          if (b - a > .03) { lo.push([t, a]); hi.push([t, b]); }
        }
        return [...lo, ...hi.reverse()];
      };
      this.patch('side', mk(.018, side.t0 - .03, side.t1 + .03), trim, .003);
      this.patch('side', mk(0, side.t0, side.t1), 'glass', .006, { edge: .004 });
      for (const [t, w, lean = 0] of pillars) {
        const y0 = this.B(t) + sideGap - .01 + (side.kick ? side.kick(t) : 0), y1 = this.T(t) - topGap - .012;
        this.patch('side', [[t - w / 2, y0], [t + w / 2, y0], [t + w / 2 + lean, y1], [t - w / 2 + lean, y1]], trim, .009);
      }
    }
    return this;
  }
  door(t0, t1, { lean = .0, y0, y1, handle = 'paint', ht, hy } = {}) {
    const b = t => this.B(t) + .012; y0 ??= this.Y0((t0 + t1) / 2) + .09;
    this.line('side', [[t0, b(t0)], [t0 + .01, lerp(y0, b(t0), .5)], [t0 + .03, y0 + .05], [t0 + .08, y0], [t1 - .1, y0], [t1 - .03, y0 + .06], [t1, lerp(y0, b(t1), .55)], [t1 + lean, b(t1)]], 'gap', .007);
    if (handle) { const h = hy ?? this.B(t1) - .11, a = ht ?? t1 - .27; this.patch('side', box(a - .01, h - .018, a + .17, h + .022, .018), 'gap', .003); this.patch('side', box(a, h - .008, a + .16, h + .016, .011), handle, .022, { edge: .02 }); }
    return this;
  }
  mirrors(t, y, { mat = 'paint', w = .2, h = .13, out = .13, stalk = 'black' } = {}) {
    const x = this.halfAt(t, y), g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = v => Math.sign(v) * Math.abs(v) ** .72; p.setXYZ(i, q(X) * w / 2, q(Y) * h / 2 * (1 - X * .12), Z > 0 ? Z * .02 : q(Z) * .1); }
    g.computeVertexNormals();
    this.geo(mat, g, x + out, y + .06, t, 0, -.12, 0, true);
    this.rbox('chrome', w * .8, h * .74, .006, x + out, y + .06, t + .024, .03, true, 0, -.12, 0);
    this.rbox(stalk, out, .03, .06, x + out * .4, y, t, .01, true, 0, 0, .25);
    return this;
  }
  plate(text, y, view = 'rear') { this.plates = [...(this.plates || []), { text, y, view, z: this.maps[view](0, y) }]; this.patch(view, box(-.27, y - .065, .27, y + .065, .012), 'black', .008, { mirror: false }); return this; }
  exhaust(x, y, r = .045, { t, mirror = true, mat = 'chrome', ry = r } = {}) {
    t ??= this.maps.rear(x, Math.max(y, this.Y0(this.s.L) + .04)) + .015;
    const g = new THREE.LatheGeometry([[r * .86, 0], [r, .012], [r, .16], [r * .86, .16]].map(p => new THREE.Vector2(...p)), 24); g.scale(1, 1, ry / r);
    this.geo(mat, g, x, y, t, -Math.PI / 2, 0, 0, mirror); // ucu geriye
    const d = new THREE.CircleGeometry(r * .88, 20); d.scale(1, ry / r, 1);
    this.geo('dark', d, x, y, t - .03, 0, 0, 0, mirror); this.tips = [...(this.tips || []), ...(mirror ? [[x, y, t], [-x, y, t]] : [[x, y, t]])];
    return this;
  }
  mesh(view, poly, { step = .045, mat = 'gloss', bars = 'x', w = .008, off = .012, mirror = true } = {}) { // ızgara dokusu
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    if (bars !== 'v') for (let y = y0 + step / 2; y < y1; y += step) { const c = clipHalf(clipHalf(poly, 1, 1, y - w / 2), 1, -1, y + w / 2); if (c.length > 2) this.patch(view, c, mat, off, { mirror, cell: .12 }); }
    if (bars !== 'h') for (let x = x0 + step / 2; x < x1; x += step) { const c = clipHalf(clipHalf(poly, 0, 1, x - w / 2), 0, -1, x + w / 2); if (c.length > 2) this.patch(view, c, mat, off, { mirror, cell: .12 }); }
    return this;
  }
  wing({ t, y, w, chord = .3, thick = .035, mat = 'carbon', posts = .35, postMat = 'gloss', end = .16, angle = -.12, base }) {
    const pr = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, X = Math.cos(a) * .5; pr.push(new THREE.Vector2(X * chord, Math.sin(a) * thick * (.5 + .35 * -X))); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pr), { depth: w, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2);
    this.geo(mat, g, 0, y, t, angle, 0, 0);
    if (end) this.rbox(mat, .016, end, chord * 1.1, w / 2, y - end * .15, t, .006, true);
    if (posts) { const b = base ?? this.maps.top(posts, t - chord * .15); this.rbox(postMat, .022, y - b, .13, posts, (y + b) / 2, t - .02, .006, true, .18); }
    return this;
  }
}

// ---------- Jant ve lastik ----------
export function buildWheel(st) {
  const { r, w = .24, rim = .74, style = 'five', knob = 0 } = st, acc = {}, put = (m, g) => (acc[m] ||= []).push(g.index ? g.toNonIndexed() : g);
  const V = a => a.map(p => new THREE.Vector2(p[0], p[1])), R = r * rim, h = w / 2;
  const tire = new THREE.LatheGeometry(V([[R, -h * .82], [R + .012, -h * .95], [(R + r) / 2, -h * 1.04], [r - .022, -h * .95], [r - .005, -h * .78], [r, -h * .5], [r, 0], [r, h * .5], [r - .005, h * .78], [r - .022, h * .95], [(R + r) / 2, h * 1.04], [R + .012, h * .95], [R, h * .82]]), 48);
  put('rubber', tire);
  // diş blokları
  const nb = knob ? 30 : 0;
  for (let i = 0; i < nb; i++) for (const s of [-1, 0, 1]) { const b = new THREE.BoxGeometry(knob * 2, w * .26, r * .12); b.translate(r, s * w * .32, 0); b.rotateY((i + (s ? .5 : 0)) / nb * Math.PI * 2); put('rubber', b); }
  if (!knob) for (const s of [-.45, 0, .45]) { const g = new THREE.TorusGeometry(r + .0005, .006, 4, 48); g.rotateX(Math.PI / 2); g.translate(0, s * h, 0); put('dark', g); }
  put('rim', new THREE.LatheGeometry(V([[R - .03, h * .55], [R - .012, h * .8], [R + .008, h * .97], [R + .014, h * .9], [R + .004, h * .7]]), 48));
  put('rimin', new THREE.LatheGeometry(V([[R - .01, -h * .9], [R - .035, -h * .3], [R - .03, h * .6]]), 40));
  const spoke = (n, f, depth, z, dish) => {
    for (let i = 0; i < n; i++) {
      for (const poly of f(R)) {
        const s = new THREE.Shape(V(poly)), g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1, curveSegments: 2 });
        const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const d = Math.hypot(p.getX(k), p.getY(k)) / R; p.setZ(k, p.getZ(k) - dish * Math.max(0, 1 - d) ** 1.4); }
        g.rotateZ(i / n * Math.PI * 2); g.rotateX(-Math.PI / 2); g.translate(0, z, 0); g.computeVertexNormals(); put('rim', g);
      }
    }
  };
  const bar = (a0, w0, a1, w1, r0, r1) => { const q = (a, r, o) => [Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o]; return [q(a0, r0, -w0), q(a1, r1, -w1), q(a1, r1, w1), q(a0, r0, w0)]; };
  const z = h * .52;
  if (style === 'steel') {
    const d = new THREE.LatheGeometry(V([[0, h * .62], [R * .2, h * .62], [R * .26, h * .5], [R * .6, h * .34], [R * .82, h * .5], [R * .97, h * .55]]), 40); put('rim', d);
    for (let i = 0; i < 8; i++) { const g = new THREE.CircleGeometry(R * .085, 14); g.rotateX(-Math.PI / 2); g.translate(R * .68, h * .4, 0); g.rotateY(i / 8 * Math.PI * 2); put('dark', g); }
  } else if (style === 'five') spoke(5, R => [bar(-.12, .018, -.2, .02, R * .14, R * .97), bar(.12, .018, .2, .02, R * .14, R * .97)], .03, z, .06);
  else if (style === 'multi') spoke(10, R => [bar(0, .014, 0, .012, R * .12, R * .97)], .026, z, .05);
  else if (style === 'y') spoke(6, R => [bar(0, .024, 0, .017, R * .1, R * .56), bar(0, .013, .2, .012, R * .5, R * .97), bar(0, .013, -.2, .012, R * .5, R * .97)], .028, z, .07);
  else if (style === 'star') spoke(5, R => [bar(0, .05, 0, .026, R * .1, R * .97)], .034, z, .05);
  else if (style === 'off') { spoke(6, R => [bar(0, .038, 0, .042, R * .1, R * .97)], .04, z, .03); for (let i = 0; i < 18; i++) { const g = new THREE.CylinderGeometry(.008, .008, .02, 6); g.translate(R * .94, h * .82, 0); g.rotateY(i / 18 * Math.PI * 2); put('dark', g); } }
  else if (style === 'aero') { spoke(5, R => [bar(0, .075, 0, .11, R * .1, R * .97)], .02, z, .02); spoke(5, R => [bar(.63, .006, .63, .01, R * .2, R * .97)], .02, z, .02); }
  else if (style === 'turbine') spoke(14, R => [bar(-.1, .012, .14, .02, R * .16, R * .97)], .02, z, .05);
  if (style !== 'steel') {
    const hub = new THREE.CylinderGeometry(R * .15, R * .19, .05, 24); hub.translate(0, z - .035, 0); put('rim', hub);
    const cap = new THREE.CylinderGeometry(R * .09, R * .09, .02, 20); cap.translate(0, z, 0); put('accent', cap);
    for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(.009, .009, .02, 6); g.translate(R * .14, z - .012, 0); g.rotateY(i / 5 * Math.PI * 2); put('dark', g); }
  }
  // fren diski (dönmez gibi görünür, jantla döner; kaliper ayrı)
  const disc = new THREE.CylinderGeometry(R * .8, R * .8, .022, 40); disc.translate(0, h * .02, 0); put('disc', disc);
  const cal = new THREE.CylinderGeometry(R * .9, R * .9, .07, 12, 1, false, -.45, .9); cal.translate(0, h * .06, 0); acc.caliper = [cal.toNonIndexed()];
  return acc;
}
