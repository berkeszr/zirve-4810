// 10 aşama: güzergâh, hava, ışık ve zorluklar
import { t, num } from './i18n.js';
export const STAGES = [
  { get name() { return t('Village Road'); }, trees: 0.75, from: 1240, to: 1480, seed: 11, len: 2400, rMin: 46, hair: 0, hw: 6.3, snow: -.35, get hint() { return t('Tight corners, slow traffic'); }, get tip() { return t('Don’t trust the old brakes. Slow down before the corner.'); },
    sky: { sunAz: -50, sunEl: 32, sun: 0xfff1d6, sunI: 3.6, top: 0x2f74c8, hor: 0xbcdcf2, glow: 0xffe9c4, amb: 1.0, fog: 0xb9d3e8, fogD: .00042, cloud: .42 },
    slabs: 3, traffic: 7, oncoming: 0, cones: 2 },
  { get name() { return t('Pine Forest'); }, trees: 1.5, from: 1480, to: 1790, seed: 23, len: 2800, rMin: 52, hair: 1, hw: 6.3, snow: .05, get hint() { return t('Fallen logs and a hairpin'); }, get tip() { return t('Pick the open side of the logs early.'); },
    sky: { sunAz: 62, sunEl: 17, sun: 0xffc98a, sunI: 3.9, top: 0x3a6fb0, hor: 0xf2d3ab, glow: 0xffb469, amb: .85, fog: 0xe0c7ab, fogD: .0007, cloud: .5 },
    slabs: 4, traffic: 7, oncoming: 2, logs: 6 },
  { get name() { return t('Ice Bends'); }, trees: 1, from: 1790, to: 2120, seed: 37, len: 3100, rMin: 62, hair: 1, hw: 6.5, snow: .5, get hint() { return t('Icy road'); }, get tip() { return t('Steer gently on ice.'); },
    sky: { sunAz: -35, sunEl: 40, sun: 0xffffff, sunI: 3.5, top: 0x1f69c9, hor: 0xcfe6f7, glow: 0xffffff, amb: 1.05, fog: 0xc7dff0, fogD: .00045, cloud: .3 },
    slabs: 5, traffic: 8, oncoming: 3, ice: 9 },
  { get name() { return t('Rockfall'); }, trees: 0.55, from: 2120, to: 2470, seed: 41, len: 3300, rMin: 68, hair: 1, hw: 6.7, snow: .35, get hint() { return t('Boulders rolling off the slope'); }, get tip() { return t('When the warning shows, watch the mountain side.'); },
    sky: { sunAz: 75, sunEl: 24, sun: 0xffe2b4, sunI: 3.8, top: 0x3b7cc4, hor: 0xe6dccb, glow: 0xffd9a0, amb: .9, fog: 0xd2d3d2, fogD: .0005, cloud: .55 },
    slabs: 4, traffic: 7, oncoming: 3, rocks: 7, boulders: 9 },
  { get name() { return t('Night Tunnel'); }, trees: 0.7, from: 2470, to: 2810, seed: 59, len: 3600, rMin: 80, hair: 1, hw: 6.7, snow: .6, night: true, get hint() { return t('Darkness, tunnels and snowplows'); }, get tip() { return t('Don’t drive faster than your headlights can see.'); },
    sky: { sunAz: -40, sunEl: 34, sun: 0x9db8ff, sunI: .85, top: 0x050d24, hor: 0x1d3a5e, glow: 0x6b8fd0, amb: .5, fog: 0x122844, fogD: .0009, cloud: .2, stars: 1, aurora: 1 },
    slabs: 4, traffic: 11, oncoming: 5, trucks: 1, ice: 3, tunnels: 3 },
  { get name() { return t('Broken Bridges'); }, trees: 0.4, from: 2810, to: 3180, seed: 67, len: 3900, rMin: 95, hair: 0, hw: 6.9, snow: .65, get hint() { return t('Jumps over missing road'); }, get tip() { return t('Hit nitro before the ramp. Slow cars fall.'); },
    sky: { sunAz: 28, sunEl: 9, sun: 0xff9a55, sunI: 4.2, top: 0x35528f, hor: 0xffb27a, glow: 0xff7a3a, amb: .8, fog: 0xe5a988, fogD: .00055, cloud: .6 },
    slabs: 4, traffic: 7, oncoming: 3, gaps: 3, bridges: 2, ice: 2 },
  { get name() { return t('Blizzard'); }, trees: 0.5, from: 3180, to: 3560, seed: 73, len: 3900, rMin: 105, hair: 1, hw: 6.9, snow: 1, storm: 1, get hint() { return t('Almost no visibility, side wind'); }, get tip() { return t('Follow the red snow poles and steer into the wind.'); },
    sky: { sunAz: -20, sunEl: 30, sun: 0xdfe8f2, sunI: 1.3, top: 0x8296ab, hor: 0xb4c2d0, glow: 0xd9e2ea, amb: 1.15, fog: 0xaebccb, fogD: .0062, cloud: 1 },
    slabs: 8, traffic: 8, oncoming: 3, trucks: 1, rocks: 4, drifts: 6, wind: 1 },
  { get name() { return t('Avalanche Pass'); }, trees: 0.16, from: 3560, to: 3960, seed: 83, len: 4200, rMin: 112, hair: 0, hw: 7.1, snow: 1, get hint() { return t('An avalanche is chasing you'); }, get tip() { return t('Don’t stop. The avalanche takes slow cars.'); },
    sky: { sunAz: 48, sunEl: 44, sun: 0xffffff, sunI: 3.7, top: 0x1559b8, hor: 0xb9dcf5, glow: 0xffffff, amb: 1.05, fog: 0xbfdaf0, fogD: .0005, cloud: .35 },
    slabs: 9, traffic: 5, oncoming: 0, rocks: 6, drifts: 6, avalanche: 1, gaps: 1, tunnels: 1 },
  { get name() { return t('Glacier Gaps'); }, trees: 0, from: 3960, to: 4370, seed: 97, len: 4500, rMin: 118, hair: 1, hw: 7.3, snow: 1.2, glacier: 1, get hint() { return t('Gaps, ice and rocks'); }, get tip() { return t('Keep it straight on the ice before a gap.'); },
    sky: { sunAz: -62, sunEl: 8, sun: 0xffb3a0, sunI: 3.1, top: 0x2a3a86, hor: 0xd9a6c2, glow: 0xff9d8a, amb: .95, fog: 0xa99cc4, fogD: .00062, cloud: .45, stars: .35 },
    slabs: 7, traffic: 5, oncoming: 2, rocks: 5, boulders: 6, ice: 9, gaps: 3, wind: 1 },
  { get name() { return t('The Summit'); }, trees: 0, from: 4370, to: 4810, seed: 109, len: 5100, rMin: 118, hair: 1, hw: 7.3, snow: 1.2, get hint() { return t('Everything at once'); }, get tip() { return t('The last climb. The flag is waiting for you.'); },
    sky: { sunAz: 12, sunEl: 7, sun: 0xffc07a, sunI: 4.6, top: 0x24529e, hor: 0xffd3a1, glow: 0xffa24d, amb: .95, fog: 0xf0c9a8, fogD: .00042, cloud: .7 },
    slabs: 8, traffic: 6, oncoming: 3, rocks: 5, boulders: 7, ice: 6, gaps: 3, drifts: 3, wind: 1, tunnels: 1, bridges: 1 }
];

// Her aşamanın üç görevi
export const MISSIONS = [
  [['drift', 400], ['coin', 20], ['first', 1]], [['chain', 2500], ['near', 3], ['first', 1]], [['drift', 900], ['crash', 0], ['first', 1]], [['take', 2], ['coin', 35], ['first', 1]], [['near', 6], ['chain', 5000], ['first', 1]],
  [['air', 3], ['take', 2], ['first', 1]], [['drift', 1200], ['hull', 50], ['first', 1]], [['chain', 8000], ['crash', 0], ['first', 1]], [['take', 3], ['drift', 1500], ['first', 1]], [['chain', 12000], ['coin', 50], ['first', 1]]
];
const MT = { drift: n => t('Drift {0} m in total', n), chain: n => t('Score {0} in one drift chain', num(n)), take: n => t('Knock out {0} cars with nitro', n), near: n => t('Make {0} near misses', n), coin: n => t('Collect {0} coins', n), crash: () => t('Finish without crashing'), first: () => t('Win the race'), air: n => t('Spend {0} seconds in the air', n), hull: n => t('Finish with {0}% health left', n) };
export const missionText = m => MT[m[0]](m[1]);
export const missionOk = (m, s, end) => { const t = s.stats, [k, n] = m; return k === 'drift' ? t.drift >= n : k === 'chain' ? t.chain >= n : k === 'take' ? t.takedown >= n : k === 'near' ? t.near >= n : k === 'coin' ? t.coin >= n : k === 'air' ? t.airSum >= n : !end ? false : k === 'crash' ? t.crash === 0 : k === 'first' ? s.place === 1 : s.hull >= n; };
export const RIVALS = [['Cem', 0xf2f2f2, 1], ['Elif', 0x18a0c9, 0], ['Rıza', 0xe8b90c, 0], ['Defne', 0xd4487f, 1], ['Kaan', 0x2f9e44, 0], ['Zeyno', 0xf0691e, -1], ['Baran', 0x5b4bd6, -1]]; // ad, renk, araba farkı
export const RACERS = RIVALS.length + 1;
export const LEAGUES = [['Bronze', '#d08a4e'], ['Silver', '#c9d6e2'], ['Gold', '#ffc531']];

// Aylık etkinlik: her ay yeni parkur, 11. sıradaki özel aşama
const THEMES = [
  { n: 'Volcano Night', h: 'Lava, darkness and falling rocks', o: { lava: 1, snow: -3, trees: 0, night: true, rMin: 74, boulders: 7, rocks: 5, gaps: 1, sky: { sunAz: -30, sunEl: 26, sun: 0xff9a6a, sunI: .9, top: 0x0a0710, hor: 0x4a1a14, glow: 0xff5a24, amb: .62, fog: 0x2a1214, fogD: .0009, cloud: .5, stars: .5 } } },
  { n: 'Golden Ridge', h: 'Fast corners at sunset', o: { snow: -.3, trees: 1.3, rMin: 88, logs: 3, gaps: 1, sky: { sunAz: 34, sunEl: 11, sun: 0xffa45c, sunI: 4.4, top: 0x35528f, hor: 0xffc08a, glow: 0xff8a3a, amb: .85, fog: 0xe8b48c, fogD: .0005, cloud: .5 } } },
  { n: 'Aurora Ice', h: 'Ice under the northern lights', o: { snow: 1.1, trees: .5, night: true, glacier: .8, rMin: 84, ice: 9, slabs: 5, drifts: 3, sky: { sunAz: -40, sunEl: 34, sun: 0xa8e0ff, sunI: 1, top: 0x04142a, hor: 0x1b4a5e, glow: 0x5fe0b0, amb: .6, fog: 0x12323f, fogD: .0008, cloud: .1, stars: 1, aurora: 1 } } },
  { n: 'Red Canyon', h: 'Desert heat, boulders and jumps', o: { sand: 1, snow: -3, trees: 0, rMin: 78, boulders: 6, rocks: 5, gaps: 2, sky: { sunAz: 40, sunEl: 36, sun: 0xfff0d0, sunI: 4, top: 0x2f78c4, hor: 0xf0d2a8, glow: 0xffd9a0, amb: 1, fog: 0xe4c199, fogD: .0005, cloud: .18 } } }
];
const now = new Date(), M = now.getFullYear() * 12 + now.getMonth(); export const MONTH = String(M);
export const makeEvent = (m, lv = 5) => { const T = THEMES[m % 4]; return { ev: 1, lv, get name() { return t(T.n); }, get hint() { return t(T.h); }, get tip() { return t('A new track every month. It disappears when the month ends.'); }, from: 1200, to: 1620, seed: 211 + m % 24 * 17, len: 3500, hair: 1, hw: 7, traffic: 7, oncoming: 2, ...T.o }; };
export const EV = 10; STAGES.push(makeEvent(M)); MISSIONS.push([['drift', 700], ['coin', 30], ['first', 1]]);
export const level = i => i === EV ? STAGES[EV].lv : i;
