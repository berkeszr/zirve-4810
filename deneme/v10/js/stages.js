// 5 harita: güzergâh, hava, ışık ve zorluklar
import { t, num } from './i18n.js';
const mk = (n, h, tip, o) => ({ get name() { return t(n); }, get hint() { return t(h); }, get tip() { return t(tip); }, ...o });
export const MAPS = [
  mk('Alpine Pass', 'Sunset rain, wet road and fallen logs', 'Hold the drift through a corner, then let go for a free turbo.', { lv: 1, vl: 1, ex: 1.5, rain: 1, wet: 1, neon: 1, vol: 1, rim: .5, sat: .9, grade: [[.012, .010, .024], [1.05, .98, .91]], trees: 1.25, from: 1240, to: 2060, seed: 23, len: 3200, rMin: 54, hair: 1, hw: 6.6, snow: -.32,
    sky: { sunAz: 24, sunEl: 13, sun: 0xffa95c, sunI: 3.4, top: 0x34384c, hor: 0xb08a74, glow: 0xffa257, amb: .72, fog: 0x77675f, fogD: .0010, cloud: .78 }, slabs: 3, traffic: 8, oncoming: 2, logs: 5, ice: 3, tunnels: 1, gaps: 1, bridges: 1 }),
  mk('Palm Coast', 'Cliff road above the sea', 'The sea is on the left. Keep right when you are not sure.', { lv: 2, vl: 0, ex: 1.12, kerb: 1, lamps: 1, rim: .4, vol: .25, grade: [[.008, .010, .016], [1.03, 1, .97]], coast: 1, sea: -7, flora: 'palm', trees: .62, from: 10, to: 190, seed: 61, len: 3400, rMin: 66, hair: 0, hw: 6.9, snow: -3, wet: .1, green: 1,
    sky: { sunAz: -36, sunEl: 19, sun: 0xffe6b4, sunI: 4.3, top: 0x2f78c8, hor: 0xd9e6e6, glow: 0xffdfa0, amb: 1.0, fog: 0xc9dade, fogD: .00055, cloud: .55 }, traffic: 9, oncoming: 3, cones: 3, rocks: 2, gaps: 1, bridges: 1 }),
  mk('Red Canyon', 'Desert heat, boulders and jumps', 'Hit nitro before the ramp. Slow cars fall.', { lv: 4, vl: 3, ex: 1.15, neon: 1, kerb: 1, vol: .35, haze: 1, sat: 1.06, rim: .45, grade: [[.012, .008, .018], [1.05, .99, .93]], sand: 1, snow: -3, flora: 'cactus', trees: .16, from: 900, to: 1380, seed: 313, len: 3500, rMin: 78, hair: 1, hw: 7,
    sky: { sunAz: 32, sunEl: 17, sun: 0xffc98a, sunI: 4.1, top: 0x4a74a8, hor: 0xf0b880, glow: 0xffb866, amb: .85, fog: 0xd9a070, fogD: .0008, cloud: .5 }, traffic: 7, oncoming: 2, boulders: 6, rocks: 4, gaps: 2, tunnels: 1 }),
  mk('Volcano Night', 'Lava, darkness and falling rocks', 'When the warning shows, watch the mountain side.', { lv: 6, vl: 9, ex: 1.6, neon: 1, wet: .8, embers: 1, vol: .9, rim: .35, grade: [[.016, .004, .010], [1.07, .98, .95]], lava: 1, snow: -3, flora: 'dead', trees: .2, night: true, from: 1500, to: 2140, seed: 245, len: 3700, rMin: 84, hair: 1, hw: 7.1,
    sky: { sunAz: -30, sunEl: 26, sun: 0xff9a6a, sunI: .9, top: 0x0a0710, hor: 0x4a1a14, glow: 0xff5a24, amb: .62, fog: 0x2a1214, fogD: .0009, cloud: .5, stars: .5 }, traffic: 6, oncoming: 2, boulders: 8, rocks: 5, gaps: 2, tunnels: 2, trucks: 1 }),
  mk('Aurora Ice', 'Glacier ice and an avalanche behind you', 'Don’t stop. The avalanche takes slow cars.', { lv: 7, vl: 4, ex: 1.6, neon: 1, wet: .9, vol: .9, rim: .3, snow: 1.1, trees: .5, night: true, glacier: .8, from: 2900, to: 3700, seed: 279, len: 3800, rMin: 92, hair: 0, hw: 7.2,
    sky: { sunAz: -40, sunEl: 34, sun: 0xa8e0ff, sunI: 1, top: 0x04142a, hor: 0x1b4a5e, glow: 0x5fe0b0, amb: .6, fog: 0x12323f, fogD: .0008, cloud: .1, stars: 1, aurora: 1 }, traffic: 6, oncoming: 1, ice: 7, slabs: 6, drifts: 3, gaps: 1, avalanche: 1, wind: 1 })
];
export const STAGES = [...MAPS];
// Her haritanın üç görevi
export const MISSIONS = [[['drift', 500], ['coin', 25], ['first', 1]], [['near', 5], ['chain', 4000], ['first', 1]], [['air', 2], ['take', 2], ['first', 1]], [['drift', 1100], ['hull', 50], ['first', 1]], [['chain', 8000], ['take', 2], ['first', 1]], [['drift', 700], ['coin', 30], ['first', 1]]];
const MT = { drift: n => t('Drift {0} m in total', n), chain: n => t('Score {0} in one drift chain', num(n)), take: n => t('Knock out {0} cars with nitro', n), near: n => t('Make {0} near misses', n), coin: n => t('Collect {0} coins', n), crash: () => t('Finish without crashing'), first: () => t('Win the race'), air: n => t('Spend {0} seconds in the air', n), hull: n => t('Finish with {0}% health left', n) };
export const missionText = m => MT[m[0]](m[1]);
export const missionOk = (m, s, end) => { const t = s.stats, [k, n] = m; return k === 'drift' ? t.drift >= n : k === 'chain' ? t.chain >= n : k === 'take' ? t.takedown >= n : k === 'near' ? t.near >= n : k === 'coin' ? t.coin >= n : k === 'air' ? t.airSum >= n : !end ? false : k === 'crash' ? t.crash === 0 : k === 'first' ? s.place === 1 : s.hull >= n; };
export const RIVALS = [['Cem', 0xf2f2f2, 3], ['Elif', 0x18a0c9, 1], ['Rıza', 0xe8b90c, 0], ['Defne', 0xd4487f, 2], ['Kaan', 0x2f9e44, -1], ['Zeyno', 0xf0691e, -2], ['Baran', 0x5b4bd6, -3]]; // ad, renk, araba farkı
export const RACERS = RIVALS.length + 1;
export const LEAGUES = [['Bronze', '#d08a4e'], ['Silver', '#c9d6e2'], ['Gold', '#ffc531']];

// Aylık etkinlik: bir haritanın bu aya özel yeni parkuru (listenin sonunda)
const now = new Date(), M = now.getFullYear() * 12 + now.getMonth(); export const MONTH = String(M);
export const makeEvent = m => { const b = MAPS[(m + 2) % 5]; return Object.defineProperties({ ...b, ev: 1, seed: 211 + m % 24 * 17, len: 3200, avalanche: 0 }, { name: { get: () => b.name }, hint: { get: () => b.hint }, tip: { get: () => t('A new track every month. It disappears when the month ends.') } }); };
export const EV = MAPS.length; STAGES.push(makeEvent(M));
export const level = i => STAGES[i].lv;
