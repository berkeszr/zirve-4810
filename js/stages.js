// 10 aşama: güzergâh, hava, ışık ve zorluklar
export const STAGES = [
  { name: 'Köy Yolu', trees: 0.75, from: 1240, to: 1480, seed: 11, len: 2400, rMin: 46, hair: 0, hw: 6.3, snow: -.35, hint: 'Keskin virajlar, ağır araçlar', tip: 'Külüstürün frenine güvenme: viraja girmeden yavaşla.',
    sky: { sunAz: -50, sunEl: 32, sun: 0xfff1d6, sunI: 3.6, top: 0x2f74c8, hor: 0xbcdcf2, glow: 0xffe9c4, amb: 1.0, fog: 0xb9d3e8, fogD: .00042, cloud: .42 },
    slabs: 3, traffic: 7, oncoming: 0, cones: 2 },
  { name: 'Çam Ormanı', trees: 1.5, from: 1480, to: 1790, seed: 23, len: 2800, rMin: 52, hair: 1, hw: 6.3, snow: .05, hint: 'Devrilmiş kütükler, saç tokası viraj', tip: 'Kütüklerin açık kalan tarafını erken seç.',
    sky: { sunAz: 62, sunEl: 17, sun: 0xffc98a, sunI: 3.9, top: 0x3a6fb0, hor: 0xf2d3ab, glow: 0xffb469, amb: .85, fog: 0xe0c7ab, fogD: .0007, cloud: .5 },
    slabs: 4, traffic: 7, oncoming: 2, logs: 6 },
  { name: 'Buz Virajları', trees: 1, from: 1790, to: 2120, seed: 37, len: 3100, rMin: 62, hair: 1, hw: 6.5, snow: .5, hint: 'Buzlu zemin', tip: 'Buzun üstünde ani direksiyon kırma, yumuşak dön.',
    sky: { sunAz: -35, sunEl: 40, sun: 0xffffff, sunI: 3.5, top: 0x1f69c9, hor: 0xcfe6f7, glow: 0xffffff, amb: 1.05, fog: 0xc7dff0, fogD: .00045, cloud: .3 },
    slabs: 5, traffic: 8, oncoming: 3, ice: 9 },
  { name: 'Taş Yağmuru', trees: 0.55, from: 2120, to: 2470, seed: 41, len: 3300, rMin: 68, hair: 1, hw: 6.7, snow: .35, hint: 'Yamaçtan yuvarlanan kayalar', tip: 'Uyarı çıkınca gözünü dağ tarafından ayırma.',
    sky: { sunAz: 75, sunEl: 24, sun: 0xffe2b4, sunI: 3.8, top: 0x3b7cc4, hor: 0xe6dccb, glow: 0xffd9a0, amb: .9, fog: 0xd2d3d2, fogD: .0005, cloud: .55 },
    slabs: 4, traffic: 7, oncoming: 3, rocks: 7, boulders: 9 },
  { name: 'Gece Tüneli', trees: 0.7, from: 2470, to: 2810, seed: 59, len: 3600, rMin: 80, hair: 1, hw: 6.7, snow: .6, night: true, hint: 'Karanlık, tünel ve kar küreme araçları', tip: 'Farların gösterdiğinden hızlı gitme.',
    sky: { sunAz: -40, sunEl: 34, sun: 0x9db8ff, sunI: .85, top: 0x050d24, hor: 0x1d3a5e, glow: 0x6b8fd0, amb: .5, fog: 0x122844, fogD: .0009, cloud: .2, stars: 1, aurora: 1 },
    slabs: 4, traffic: 11, oncoming: 5, trucks: 1, ice: 3, tunnels: 3 },
  { name: 'Kırık Köprüler', trees: 0.4, from: 2810, to: 3180, seed: 67, len: 3900, rMin: 95, hair: 0, hw: 6.9, snow: .65, hint: 'Boşluktan atlayışlar', tip: 'Rampadan önce nitroyu aç. Yavaş giden düşer.',
    sky: { sunAz: 28, sunEl: 9, sun: 0xff9a55, sunI: 4.2, top: 0x35528f, hor: 0xffb27a, glow: 0xff7a3a, amb: .8, fog: 0xe5a988, fogD: .00055, cloud: .6 },
    slabs: 4, traffic: 7, oncoming: 3, gaps: 3, bridges: 2, ice: 2 },
  { name: 'Kar Fırtınası', trees: 0.5, from: 3180, to: 3560, seed: 73, len: 3900, rMin: 105, hair: 1, hw: 6.9, snow: 1, storm: 1, hint: 'Sıfıra yakın görüş, yan rüzgâr', tip: 'Kırmızı kar direklerini takip et, rüzgâra karşı direksiyon ver.',
    sky: { sunAz: -20, sunEl: 30, sun: 0xdfe8f2, sunI: 1.3, top: 0x8296ab, hor: 0xb4c2d0, glow: 0xd9e2ea, amb: 1.15, fog: 0xaebccb, fogD: .0062, cloud: 1 },
    slabs: 8, traffic: 8, oncoming: 3, trucks: 1, rocks: 4, drifts: 6, wind: 1 },
  { name: 'Çığ Boğazı', trees: 0.16, from: 3560, to: 3960, seed: 83, len: 4200, rMin: 112, hair: 0, hw: 7.1, snow: 1, hint: 'Peşinde çığ var', tip: 'Durma. Çığ yavaşlayanı yutar.',
    sky: { sunAz: 48, sunEl: 44, sun: 0xffffff, sunI: 3.7, top: 0x1559b8, hor: 0xb9dcf5, glow: 0xffffff, amb: 1.05, fog: 0xbfdaf0, fogD: .0005, cloud: .35 },
    slabs: 9, traffic: 5, oncoming: 0, rocks: 6, drifts: 6, avalanche: 1, gaps: 1, tunnels: 1 },
  { name: 'Buzul Yarıkları', trees: 0, from: 3960, to: 4370, seed: 97, len: 4500, rMin: 118, hair: 1, hw: 7.3, snow: 1.2, glacier: 1, hint: 'Yarıklar, buz ve kayalar', tip: 'Yarıktan önce buzda kayma: hızını düz tut.',
    sky: { sunAz: -62, sunEl: 8, sun: 0xffb3a0, sunI: 3.1, top: 0x2a3a86, hor: 0xd9a6c2, glow: 0xff9d8a, amb: .95, fog: 0xa99cc4, fogD: .00062, cloud: .45, stars: .35 },
    slabs: 7, traffic: 5, oncoming: 2, rocks: 5, boulders: 6, ice: 9, gaps: 3, wind: 1 },
  { name: 'Zirve', trees: 0, from: 4370, to: 4810, seed: 109, len: 5100, rMin: 118, hair: 1, hw: 7.3, snow: 1.2, hint: 'Hepsi bir arada', tip: 'Son tırmanış. Bayrak seni bekliyor.',
    sky: { sunAz: 12, sunEl: 7, sun: 0xffc07a, sunI: 4.6, top: 0x24529e, hor: 0xffd3a1, glow: 0xffa24d, amb: .95, fog: 0xf0c9a8, fogD: .00042, cloud: .7 },
    slabs: 8, traffic: 6, oncoming: 3, rocks: 5, boulders: 7, ice: 6, gaps: 3, drifts: 3, wind: 1, tunnels: 1, bridges: 1 }
];

// Her aşamanın üç görevi
export const MISSIONS = [
  [['drift', 400], ['coin', 20], ['first', 1]], [['chain', 2500], ['near', 3], ['first', 1]], [['drift', 900], ['crash', 0], ['first', 1]], [['take', 2], ['coin', 35], ['first', 1]], [['near', 6], ['chain', 5000], ['first', 1]],
  [['air', 3], ['take', 2], ['first', 1]], [['drift', 1200], ['hull', 50], ['first', 1]], [['chain', 8000], ['crash', 0], ['first', 1]], [['take', 3], ['drift', 1500], ['first', 1]], [['chain', 12000], ['coin', 50], ['first', 1]]
];
const MT = { drift: n => `Toplam ${n} m drift yap`, chain: n => `Tek zincirde ${n.toLocaleString('tr')} drift puanı`, take: n => `Nitroyla ${n} araç devir`, near: n => `${n} kez kıl payı geç`, coin: n => `${n} altın topla`, crash: () => 'Hiç kaza yapmadan bitir', first: () => 'Yarışı birinci bitir', air: n => `Toplam ${n} saniye havada kal`, hull: n => `Aracın en az %${n} sağlam bitsin` };
export const missionText = m => MT[m[0]](m[1]);
export const missionOk = (m, s, end) => { const t = s.stats, [k, n] = m; return k === 'drift' ? t.drift >= n : k === 'chain' ? t.chain >= n : k === 'take' ? t.takedown >= n : k === 'near' ? t.near >= n : k === 'coin' ? t.coin >= n : k === 'air' ? t.airSum >= n : !end ? false : k === 'crash' ? t.crash === 0 : k === 'first' ? s.place === 1 : s.hull >= n; };
export const RIVALS = [['Cem', 0xf2f2f2, 1], ['Elif', 0x18a0c9, 0], ['Rıza', 0xe8b90c, 0], ['Defne', 0xd4487f, 1], ['Kaan', 0x2f9e44, 0], ['Zeyno', 0xf0691e, -1], ['Baran', 0x5b4bd6, -1]]; // ad, renk, araba farkı
export const RACERS = RIVALS.length + 1;
export const LEAGUES = [['Bronz', '#d08a4e'], ['Gümüş', '#c9d6e2'], ['Altın', '#ffc531']];
