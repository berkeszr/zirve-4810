// Ortak matematik: tohumlu rastgele sayı, gürültü, eğri yardımcıları
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{
  const r = rng(1337), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
}
// Perlin gürültüsü, yaklaşık [-1, 1]. per verilirse o periyotla döşenir.
export function noise(x, y, per = 0) {
  let xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  let x1 = xi + 1, y1 = yi + 1;
  if (per) { xi = ((xi % per) + per) % per; yi = ((yi % per) + per) % per; x1 = (xi + 1) % per; y1 = (yi + 1) % per; }
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = P[(P[xi & 255] + yi) & 255], b = P[(P[x1 & 255] + yi) & 255];
  const c = P[(P[xi & 255] + y1) & 255], d = P[(P[x1 & 255] + y1) & 255];
  const n0 = GX[a] * xf + GY[a] * yf, n1 = GX[b] * (xf - 1) + GY[b] * yf;
  const n2 = GX[c] * xf + GY[c] * (yf - 1), n3 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
  const m = n0 + (n1 - n0) * u;
  return (m + (n2 + (n3 - n2) * u - m) * v) * 1.5;
}
export function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; }
export function ridged(x, y, o = 5) {
  let s = 0, a = .5, prev = 1;
  for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n *= n; s += n * a * prev; prev = n; x = x * 2.07 + 31.7; y = y * 2.07 + 11.3; a *= .5; }
  return s;
}
// Monoton kübik eğri: [[x, y], ...]
export function curve(pts) {
  const n = pts.length, m = new Array(n).fill(0), dl = [];
  for (let i = 0; i < n - 1; i++) dl.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = dl[0]; m[n - 1] = dl[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : 2 * dl[i - 1] * dl[i] / (dl[i - 1] + dl[i]);
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
