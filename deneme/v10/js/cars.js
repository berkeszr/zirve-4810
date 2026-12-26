// 10 özgün araba: ölçüler, sürüş değerleri ve detaylar
import * as THREE from '../vendor/three.js';
import { t } from './i18n.js';
import { CarBuilder, buildWheel, rp, box, ellipse } from './carbuilder.js';
import { lerp, rng } from './util.js';
import { EXTRA } from './cars2.js';

const mir = p => [...p, ...p.slice().reverse().map(a => [-a[0], a[1], a[2]])];

export const CARS = [
{ // 1
  get name() { return t('Rustbucket 82'); }, get kind() { return t('Old hatchback'); }, color: 0x8d9a5b, hp: 62, top: 140, acc: 3.9, grip: 13, tough: 1.35, nitro: .75, finish: 'old', rustic: true, sound: 'old',
  b: { L: 3.72, W: 1.56, r: .285, tF: .68, tR: 3.0, boxy: 3.2, tum: .3, tuck: .05, shoulder: .03, crease: .012, flare: .012, hoodSq: 1.8, archK: 1.16, noseBulge: .02, tailBulge: .02,
    top: [[0, .74], [.1, .8], [.95, .9], [1.02, .915], [1.52, 1.35], [1.8, 1.4], [2.95, 1.385], [3.2, 1.34], [3.56, .96], [3.72, .9]],
    belt: [[0, .7], [.2, .77], [1.0, .86], [3.4, .88], [3.72, .84]], bottom: [[0, .33], [.3, .25], [3.4, .25], [3.72, .34]],
    plan: [[0, .86], [.1, .95], [.5, 1], [3.2, 1], [3.6, .96], [3.72, .9]] },
  wheel: { r: .285, w: .17, rim: .66, style: 'steel' },
  detail(b) {
    b.arches({ mat: 'black', w: .022, off: .006 });
    b.glass({ ws: [1.09, 1.52], rs: [3.24, 3.5], side: { t0: 1.24, t1: 3.36 }, pillars: [[2.2, .06, .02], [2.95, .035]], topGap: .085, trim: 'black' });
    b.door(1.2, 2.2, { handle: 'chrome' }); b.line('side', [[.08, .56], [3.66, .57]], 'black', .03);
    b.line('top', [[-.66, .99], [.66, .99]], 'gap', .008, { mirror: false }); b.line('side', [[.12, .77], [1.0, .84]], 'gap', .007);
    b.patch('front', box(-.62, .55, .62, .72, .02), 'black', .006, { mirror: false }); b.mesh('front', box(-.36, .565, .36, .705), { step: .03, bars: 'h', mat: 'chrome', w: .006, off: .012, mirror: false });
    b.patch('front', ellipse(.5, .635, .083), 'chrome', .012, { edge: .01 }); b.patch('front', ellipse(.5, .635, .07), 'lens', .018); b.patch('front', ellipse(.5, .635, .035), 'ledF', .021);
    b.rbox('chrome', 1.5, .085, .07, 0, .44, -.045, .02); b.rbox('black', 1.52, .03, .08, 0, .44, -.05, .01);
    b.patch('front', box(.52, .5, .66, .535, .01), 'amber', .012);
    b.rbox('chrome', 1.5, .085, .07, 0, .46, 3.79, .02); b.rbox('black', 1.52, .03, .08, 0, .46, 3.795, .01);
    b.patch('rear', box(.44, .6, .67, .78, .015), 'black', .006); b.patch('rear', box(.455, .7, .655, .765, .01), 'ledR', .014, { edge: .01 }); b.patch('rear', box(.455, .655, .655, .692, .01), 'amber', .014); b.patch('rear', box(.455, .615, .655, .648, .01), 'white', .014);
    b.plate('34 DAĞ 01', .67); b.line('rear', [[-.6, .56], [-.6, .84]], 'gap', .007); b.line('rear', [[-.68, .56], [.68, .56]], 'gap', .008, { mirror: false });
    b.mirrors(1.36, .92, { mat: 'black', w: .15, h: .1, out: .09 }); b.exhaust(.45, .27, .026, { mirror: false, t: 3.7 });
    b.patch('side', rp([[1.23, .3], [2.17, .3], [2.19, .8], [1.22, .8]], .03), 'odd', .003, { arch: true });
    for (const [t, y, r] of [[.42, .72, .05], [2.62, .42, .07], [2.5, .36, .05], [3.35, .47, .06], [1.35, .33, .06], [1.6, .3, .04]]) b.patch('side', ellipse(t, y, r * 1.4, r, 9), 'rust', .0045, { arch: true });
    // tavan bagajı, valiz ve kayaklar
    for (const t of [1.95, 2.85]) { b.rbox('black', 1.16, .025, .03, 0, 1.45, t); b.rbox('black', .02, .07, .03, .55, 1.42, t, .005, true); }
    b.rbox('leather', .62, .17, .72, -.2, 1.55, 2.4, .03); for (const t of [2.2, 2.6]) b.rbox('black', .635, .175, .03, -.2, 1.55, t, .03);
    for (const x of [.28, .38]) { b.rbox('red', .07, .014, 1.65, x, 1.47, 2.4, .005); b.rbox('red', .07, .014, .16, x, 1.5, 1.52, .005, false, .4); }
    b.tube('black', [[.6, .9, 1.0], [.62, 1.2, 1.06], [.63, 1.5, 1.14]], .005);
  } },
{ // 2
  get name() { return t('Highland Wagon'); }, get kind() { return t('Family wagon'); }, color: 0x1f5f8b, hp: 96, top: 154, acc: 4.4, grip: 14, tough: 1.25, nitro: .85, finish: 'solid', sound: 'old',
  b: { L: 4.45, W: 1.72, r: .31, tF: .86, tR: 3.52, boxy: 2.4, tum: .32, tuck: .07, shoulder: .04, crease: .014, flare: .018, hoodSq: 1, noseBulge: .05, tailBulge: .02,
    top: [[0, .7], [.12, .78], [1.2, .95], [1.28, .965], [1.95, 1.4], [2.3, 1.46], [3.7, 1.43], [4.0, 1.38], [4.3, 1.0], [4.45, .92]],
    belt: [[0, .64], [.25, .75], [1.25, .89], [4.0, .94], [4.45, .88]], bottom: [[0, .3], [.3, .22], [4.1, .23], [4.45, .34]],
    plan: [[0, .74], [.12, .9], [.55, 1], [3.9, 1], [4.32, .95], [4.45, .86]] },
  wheel: { r: .31, w: .2, rim: .68, style: 'multi' },
  detail(b) {
    b.arches({ mat: 'paint', w: .018, off: .008 });
    b.glass({ ws: [1.36, 1.94], rs: [4.04, 4.27], side: { t0: 1.56, t1: 4.1 }, pillars: [[2.42, .06, .02], [3.42, .06, .02]] });
    b.door(1.5, 2.44, { handle: 'paint' }); b.door(2.46, 3.4, { handle: 'paint' }); b.line('side', [[.8, .53], [3.9, .55]], 'black', .045, { arch: true });
    b.line('top', [[-.7, 1.24], [.7, 1.24]], 'gap', .008, { mirror: false });
    b.patch('front', rp(mir([[.3, .56], [.34, .68]]), .03), 'black', .008, { mirror: false }); b.mesh('front', rp(mir([[.3, .56], [.34, .68]]), .03), { step: .026, bars: 'h', mat: 'chrome', w: .007, mirror: false });
    const hl = rp([[.37, .56], [.7, .6], [.74, .69], [.39, .69]], .03); b.patch('front', hl, 'lens', .009, { edge: .006 }); b.patch('front', ellipse(.46, .63, .038), 'ledF', .013); b.patch('front', ellipse(.58, .64, .034), 'ledF', .013); b.patch('front', box(.66, .62, .73, .68, .01), 'amber', .013);
    b.patch('front', rp(mir([[.52, .31], [.58, .42]]), .03), 'black', .008, { mirror: false }); b.mesh('front', rp(mir([[.52, .31], [.58, .42]]), .03), { step: .035, bars: 'h', mirror: false }); b.patch('front', ellipse(.66, .37, .045), 'lens', .012);
    b.patch('rear', rp([[.6, .72], [.79, .7], [.76, 1.1], [.66, 1.12]], .03), 'black', .006); b.patch('rear', rp([[.62, .9], [.775, .88], [.75, 1.08], [.67, 1.1]], .025), 'ledR', .012, { edge: .008 }); b.patch('rear', rp([[.615, .8], [.78, .78], [.777, .86], [.62, .88]], .02), 'amber', .012); b.patch('rear', rp([[.612, .735], [.78, .72], [.78, .765], [.615, .785]], .015), 'white', .012);
    b.patch('rear', box(-.8, .4, .8, .56, .03), 'black', .014, { mirror: false }); b.plate('06 KAR 02', .76); b.line('rear', [[-.58, .6], [.58, .6]], 'gap', .008, { mirror: false }); b.line('rear', [[.6, .6], [.62, 1.14]], 'gap', .008);
    b.patch('rear', box(-.32, .86, .32, .885, .01), 'chrome', .012, { mirror: false });
    b.mirrors(1.72, .98, {}); b.exhaust(.52, .31, .032, { mirror: false, t: 4.47 });
    b.tube('chrome', [[.58, 1.43, 2.2], [.6, 1.5, 2.35], [.6, 1.51, 3.1], [.59, 1.49, 3.8], [.57, 1.41, 3.95]], .014, true); for (const t of [2.6, 3.5]) b.rbox('black', 1.24, .025, .045, 0, 1.515, t, .008);
    // tavan kutusu
    const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = v => Math.sign(v) * Math.abs(v) ** .5; p.setXYZ(i, q(p.getX(i)) * .33, q(p.getY(i)) * .15, q(p.getZ(i)) * .86); } g.computeVertexNormals(); b.geo('black', g, -.14, 1.68, 3.0);
  } },
{ // 3
  get name() { return t('Rota GT'); }, get kind() { return t('Hot hatch'); }, color: 0xd01f1f, hp: 185, top: 186, acc: 5.4, grip: 16, tough: 1.1, nitro: 1, finish: 'metal', sound: 'turbo',
  b: { L: 4.12, W: 1.8, r: .33, tF: .84, tR: 3.42, boxy: 1.7, tum: .42, tuck: .08, shoulder: .06, crease: .02, scoop: .03, flare: .035, noseBulge: .06, tailBulge: .03,
    top: [[0, .62], [.14, .74], [1.0, .93], [1.1, .955], [1.9, 1.37], [2.3, 1.43], [3.2, 1.39], [3.62, 1.31], [3.95, 1.0], [4.12, .9]],
    belt: [[0, .58], [.3, .73], [1.1, .89], [3.4, .97], [4.12, .88]], bottom: [[0, .22], [.3, .16], [3.8, .18], [4.12, .3]],
    plan: [[0, .66], [.1, .83], [.35, .95], [.8, 1], [3.5, 1], [3.95, .92], [4.12, .8]] },
  wheel: { r: .33, w: .23, rim: .76, style: 'five' }, caliper: 0xffc400,
  detail(b) {
    b.arches({ mat: 'black', w: .025, off: .01 });
    b.glass({ ws: [1.2, 1.92], rs: [3.66, 3.93], side: { t0: 1.42, t1: 3.62, kick: t => t > 3 ? (t - 3) ** 2 * .22 : 0 }, pillars: [[2.36, .06, .03]] });
    b.door(1.38, 2.42); b.line('top', [[-.72, 1.06], [.72, 1.06]], 'gap', .008, { mirror: false }); b.line('top', [[.34, .2], [.44, 1.04]], 'gap', .006);
    b.patch('side', rp([[1.22, .17], [3.0, .17], [3.0, .24], [1.22, .22]], .01), 'black', .02, { edge: .02 });
    b.patch('front', rp(mir([[.4, .54], [.44, .6]]), .02), 'gloss', .008, { mirror: false }); b.line('front', [[-.42, .535], [.42, .535]], 'red2', .012, { mirror: false, off: .014 });
    const hl = rp([[.4, .53], [.68, .58], [.74, .68], [.6, .67], [.42, .6]], .02); b.patch('front', hl, 'lens', .01, { edge: .008 }); b.line('front', [[.43, .545], [.67, .592], [.72, .665]], 'ledF', .014, { off: .016 }); b.patch('front', ellipse(.55, .605, .026), 'ledF', .016);
    const gr = rp(mir([[.42, .24], [.54, .3], [.46, .45]]), .03); b.patch('front', gr, 'gloss', .008, { mirror: false }); b.mesh('front', gr, { step: .03, mirror: false });
    b.patch('front', rp([[.58, .27], [.74, .3], [.72, .43], [.6, .4]], .03), 'gloss', .008); b.patch('front', ellipse(.665, .35, .035), 'ledF', .014); b.splitter('black', .165);
    b.patch('rear', rp([[.38, .88], [.74, .84], [.72, 1.0], [.6, 1.03], [.4, .98]], .025), 'redglass', .01, { edge: .008 }); b.line('rear', [[.41, .9], [.71, .865], [.69, .985]], 'ledR', .018, { off: .017 });
    b.patch('rear', rp(mir([[.55, .28], [.72, .34], [.66, .47]]), .03), 'gloss', .01, { mirror: false }); for (const x of [-.3, -.1, .1, .3]) b.rbox('black', .014, .12, .2, x, .33, 4.04, .004);
    b.plate('35 GT 03', .74); b.line('rear', [[-.62, .56], [.62, .56]], 'gap', .008, { mirror: false }); b.line('rear', [[.36, .56], [.39, 1.02]], 'gap', .007);
    b.exhaust(.46, .33, .052, {}); b.wing({ t: 3.6, y: 1.33, w: 1.1, chord: .3, thick: .04, mat: 'paint', posts: 0, end: 0, angle: -.05 }); b.rbox('ledR', .3, .014, .012, 0, 1.31, 3.757, .004); b.mirrors(1.55, .97, { mat: 'gloss' });
  } },
{ // 4
  get name() { return t('Bull Pickup'); }, get kind() { return t('Off-road pickup'); }, color: 0xe07a12, hp: 240, top: 178, acc: 5.7, grip: 15.5, tough: 1.8, nitro: 1, finish: 'metal', sound: 'v8',
  b: { L: 5.3, W: 1.98, r: .43, tF: 1.02, tR: 4.18, boxy: 2.6, tum: .3, tuck: .04, shoulder: .04, crease: .02, scoop: .03, flare: .05, hoodSq: 1.9, archK: 1.18, noseBulge: .04, tailBulge: .015,
    top: [[0, 1.02], [.1, 1.12], [1.45, 1.24], [1.52, 1.25], [2.1, 1.8], [2.4, 1.86], [3.2, 1.85], [3.36, 1.78], [3.5, 1.22], [3.55, 1.2], [5.3, 1.2]],
    belt: [[0, .98], [.2, 1.08], [1.5, 1.17], [5.3, 1.2]], bottom: [[0, .62], [.35, .5], [4.8, .52], [5.3, .66]],
    plan: [[0, .84], [.12, .94], [.5, 1], [5.1, 1], [5.3, .97]] },
  wheel: { r: .43, w: .3, rim: .56, style: 'off', knob: .012 },
  detail(b) {
    b.arches({ mat: 'black', w: .1, off: .035 });
    b.glass({ ws: [1.6, 2.08], rs: [3.4, 3.47], side: { t0: 1.76, t1: 3.36 }, pillars: [[2.56, .07, .01]], rear: 'rear', topGap: .09, rsk: .82 });
    b.door(1.68, 2.58, { handle: 'black' }); b.door(2.6, 3.42, { handle: 'black' }); b.line('side', [[3.53, .7], [3.53, 1.2]], 'gap', .012);
    // kasa
    b.patch('top', box(-.8, 3.62, .8, 5.18, .04), 'dark', .004, { mirror: false }); b.rbox('black', .1, .05, 1.76, .89, 1.215, 4.42, .015, true); b.rbox('black', 1.88, .05, .1, 0, 1.215, 5.27, .015);
    b.tube('black', [[.8, 1.2, 4.1], [.78, 1.6, 3.8], [.7, 1.86, 3.62], [0, 1.9, 3.6], [-.7, 1.86, 3.62], [-.78, 1.6, 3.8], [-.8, 1.2, 4.1]], .035, false, 8);
    b.geo('rubber', new THREE.TorusGeometry(.31, .115, 12, 28), 0, 1.4, 4.55, 1.2); b.geo('rim', new THREE.CylinderGeometry(.2, .2, .1, 20), 0, 1.4, 4.55, 1.2 + Math.PI / 2);
    b.rbox('black', 1.2, .07, .1, 0, 1.87, 2.25, .02); for (const x of [-.45, -.15, .15, .45]) { b.cyl('black', .085, .085, .07, x, 1.91, 2.17); b.cyl('ledF', .07, .07, .01, x, 1.91, 2.13); }
    const gr = rp(mir([[.52, .78], [.58, 1.02]]), .04); b.patch('front', gr, 'black', .02, { mirror: false, edge: .02 }); b.mesh('front', gr, { step: .06, bars: 'h', w: .022, off: .035, mirror: false, mat: 'gloss' }); b.patch('front', box(-.2, .87, .2, .93, .02), 'chrome', .045, { mirror: false });
    const hl = rp([[.6, .82], [.9, .84], [.9, 1.02], [.62, 1.02]], .03); b.patch('front', hl, 'lens', .012, { edge: .01 }); b.line('front', [[.64, .85], [.64, .99], [.87, .99]], 'ledF', .02, { off: .02 }); b.patch('front', box(.71, .87, .85, .94, .015), 'ledF', .02);
    b.rbox('black', 1.92, .2, .2, 0, .62, -.06, .04); b.rbox('chrome', .8, .05, .03, 0, .56, -.17, .01, false); b.tube('black', [[.42, .6, -.12], [.42, .95, -.16], [0, .98, -.18], [-.42, .95, -.16], [-.42, .6, -.12]], .032, false, 8); for (const x of [.68]) b.patch('front', ellipse(x, .63, .05), 'lens', .19);
    b.patch('rear', rp([[.76, .8], [.94, .8], [.94, 1.14], [.76, 1.14]], .025), 'redglass', .012, { edge: .01 }); b.line('rear', [[.79, .84], [.79, 1.1], [.91, 1.1]], 'ledR', .024, { off: .02 }); b.patch('rear', box(.79, .82, .91, .88, .01), 'white', .02);
    b.line('rear', [[-.73, .74], [.73, .74]], 'gap', .01, { mirror: false }); b.line('rear', [[.73, .74], [.73, 1.18]], 'gap', .01); b.patch('rear', box(-.42, .95, .42, 1.09, .02), 'black', .008, { mirror: false });
    b.rbox('black', 1.9, .17, .2, 0, .66, 5.35, .03); b.plate('25 BOĞA 4', .84); b.exhaust(.62, .53, .05, { mirror: false, t: 5.4 });
    b.rbox('black', .12, .05, 1.9, .99, .5, 2.6, .02, true); b.mirrors(1.9, 1.24, { mat: 'black', w: .24, h: .22, out: .17 });
    b.tube('black', [[.94, 1.05, 1.35], [.93, 1.28, 1.6], [.82, 1.72, 2.02], [.79, 1.9, 2.1]], .035, false, 8); b.rbox('black', .1, .1, .12, .79, 1.93, 2.09, .02);
    b.patch('top', rp(mir([[.3, .35], [.34, 1.1]]), .08), 'black', .012, { mirror: false, edge: .012 });
  } },
{ // 5
  get name() { return t('Bora 4x4'); }, get kind() { return t('Luxury SUV'); }, color: 0x0f3d2e, hp: 340, top: 214, acc: 6.6, grip: 17, tough: 1.5, nitro: 1.05, finish: 'metal', sound: 'v8',
  b: { L: 4.85, W: 1.98, r: .4, tF: .94, tR: 3.86, boxy: 2, tum: .36, tuck: .06, shoulder: .05, crease: .02, scoop: .035, flare: .035, hoodSq: .8, noseBulge: .05, tailBulge: .03,
    top: [[0, .86], [.12, .99], [1.35, 1.13], [1.45, 1.15], [2.15, 1.62], [2.6, 1.69], [3.7, 1.64], [4.25, 1.55], [4.66, 1.14], [4.85, 1.02]],
    belt: [[0, .8], [.3, .97], [1.45, 1.08], [3.8, 1.12], [4.85, 1.0]], bottom: [[0, .38], [.35, .3], [4.4, .32], [4.85, .46]],
    plan: [[0, .72], [.12, .88], [.45, .98], [.9, 1], [4.2, 1], [4.7, .93], [4.85, .82]] },
  wheel: { r: .4, w: .27, rim: .72, style: 'y' }, caliper: 0xc9a227,
  detail(b) {
    b.arches({ mat: 'gloss', w: .045, off: .016 });
    b.glass({ ws: [1.54, 2.16], rs: [4.32, 4.62], side: { t0: 1.74, t1: 4.36, kick: t => t > 3.7 ? (t - 3.7) ** 2 * .3 : 0 }, pillars: [[2.68, .06, .03], [3.66, .06, .03]] });
    b.door(1.7, 2.7); b.door(2.72, 3.66, {}); b.patch('side', rp([[1.45, .31], [3.35, .32], [3.35, .43], [1.45, .4]], .02), 'gloss', .018, { edge: .015 }); b.line('side', [[1.6, .46], [3.2, .48]], 'chrome', .012, { off: .02 });
    b.line('top', [[-.82, 1.4], [.82, 1.4]], 'gap', .008, { mirror: false }); b.line('top', [[.3, .25], [.42, 1.38]], 'gap', .006);
    const gr = rp(mir([[.34, .52], [.5, .62], [.42, .86]]), .04); b.patch('front', gr, 'chrome', .01, { mirror: false }); const g2 = gr.map(p => [p[0] * .95, .69 + (p[1] - .69) * .92]); b.patch('front', g2, 'gloss', .018, { mirror: false }); b.mesh('front', g2, { step: .05, bars: 'v', w: .02, mat: 'chrome', off: .026, mirror: false });
    const hl = rp([[.5, .72], [.8, .77], [.84, .85], [.51, .83]], .02); b.patch('front', hl, 'lens', .012, { edge: .01 }); b.line('front', [[.52, .82], [.82, .842]], 'ledF', .014, { off: .02 }); for (const x of [.58, .66, .74]) b.patch('front', ellipse(x, .785, .017), 'ledF', .02);
    b.patch('front', rp([[.56, .44], [.8, .48], [.82, .62], [.62, .56]], .03), 'gloss', .01); b.line('front', [[.62, .5], [.79, .52]], 'ledF', .012, { off: .018 }); b.patch('front', rp(mir([[.6, .37], [.62, .43]]), .02), 'chrome', .02, { mirror: false });
    b.patch('rear', rp(mir([[.84, .94], [.8, 1.03], [.4, 1.04]]), .02), 'redglass', .012, { mirror: false, edge: .01 }); b.line('rear', [[-.8, .985], [.8, .985]], 'ledR', .02, { off: .02, mirror: false }); b.line('rear', [[.6, .955], [.815, .955]], 'ledR', .012, { off: .02 }); b.line('rear', [[.6, 1.015], [.785, 1.015]], 'ledR', .012, { off: .02 });
    b.patch('rear', rp(mir([[.7, .47], [.78, .52], [.74, .66]]), .03), 'gloss', .012, { mirror: false }); b.patch('rear', box(-.5, .48, .5, .54, .02), 'chrome', .022, { mirror: false }); b.plate('16 BORA 5', .82); b.line('rear', [[-.74, .7], [.74, .7]], 'gap', .008, { mirror: false });
    b.exhaust(.6, .53, .055, { ry: .038 }); b.wing({ t: 4.3, y: 1.545, w: 1.2, chord: .34, thick: .04, mat: 'paint', posts: 0, end: 0, angle: -.04 });
    b.tube('chrome', [[.68, 1.57, 2.4], [.69, 1.64, 2.55], [.69, 1.655, 3.1], [.67, 1.62, 3.9], [.65, 1.55, 4.05]], .016, true); b.mirrors(1.86, 1.16, { w: .23, h: .16 });
  } },
{ // 6
  get name() { return t('Rally R6'); }, get kind() { return t('Mountain rally car'); }, color: 0xf2f4f7, hp: 420, top: 228, acc: 7.8, grip: 19, tough: 1.4, nitro: 1.1, finish: 'solid', sound: 'turbo', livery: 0x0b57d0,
  b: { L: 4.4, W: 1.92, r: .34, tF: .9, tR: 3.52, boxy: 1.8, tum: .4, tuck: .06, shoulder: .06, crease: .02, scoop: .04, flare: .075, noseBulge: .06, tailBulge: .03,
    top: [[0, .62], [.14, .74], [1.15, .92], [1.25, .945], [2.0, 1.34], [2.4, 1.41], [3.0, 1.38], [3.72, 1.06], [3.95, 1.01], [4.4, .97]],
    belt: [[0, .58], [.3, .72], [1.2, .88], [3.6, .95], [4.4, .93]], bottom: [[0, .22], [.3, .17], [4.0, .19], [4.4, .34]],
    plan: [[0, .7], [.1, .86], [.35, .95], [.8, .98], [3.7, 1], [4.2, .95], [4.4, .84]] },
  wheel: { r: .34, w: .25, rim: .74, style: 'multi' }, rimColor: 0xf5f5f5, caliper: 0xd11212,
  detail(b) {
    b.arches({ mat: 'paint', w: .05, off: .022 });
    b.glass({ ws: [1.32, 2.02], rs: [3.06, 3.64], side: { t0: 1.54, t1: 3.42 }, pillars: [[2.36, .06, .02], [3.02, .05, .05]] });
    b.door(1.52, 2.38, { handle: 'black' }); b.door(2.4, 3.12, { handle: 'black' }); b.line('top', [[-.76, 1.2], [.76, 1.2]], 'gap', .008, { mirror: false });
    // yarış kaplaması
    b.patch('side', [[.55, .28], [1.5, .28], [2.35, .9], [1.9, .9]], 'livery', .0025, { arch: true }); b.patch('side', [[1.62, .28], [1.8, .28], [2.65, .9], [2.47, .9]], 'red', .0025, { arch: true }); b.patch('side', [[1.95, .28], [2.05, .28], [2.9, .9], [2.8, .9]], 'livery', .0025, { arch: true });
    b.patch('side', ellipse(3.05, .64, .17, .17), 'white', .004); b.number = { t: 3.05, y: .64, text: '6' };
    b.patch('top', [[-.34, .2], [-.1, .2], [-.12, 1.18], [-.4, 1.18]], 'livery', .003, { mirror: false }); b.patch('top', [[-.04, .2], [.06, .2], [.06, 1.18], [-.05, 1.18]], 'red', .003, { mirror: false }); b.patch('top', [[-.4, 2.1], [-.12, 2.1], [-.12, 2.95], [-.4, 2.95]], 'livery', .003, { mirror: false }); b.patch('top', [[-.05, 2.1], [.06, 2.1], [.06, 2.95], [-.05, 2.95]], 'red', .003, { mirror: false });
    b.rbox('black', .34, .07, .3, 0, 1.44, 2.25, .02); b.patch('top', rp([[.2, .5], [.5, .5], [.44, .72], [.24, .72]], .02), 'black', .008);
    // projektörler
    b.rbox('black', 1.05, .04, .08, 0, .585, -.03, .01); for (const x of [.16, .42]) { b.cyl('black', .09, .08, .09, x, .67, -.04, 'z', true); b.cyl('ledF', .078, .078, .01, x, .67, -.088, 'z', true); }
    const hl = rp([[.4, .52], [.7, .57], [.77, .69], [.6, .69], [.42, .6]], .02); b.patch('front', hl, 'lens', .01, { edge: .008 }); b.line('front', [[.44, .54], [.69, .585], [.745, .675]], 'ledF', .014, { off: .016 });
    const gr = rp(mir([[.56, .23], [.7, .3], [.6, .46]]), .03); b.patch('front', gr, 'gloss', .008, { mirror: false }); b.mesh('front', gr, { step: .04, mirror: false }); b.splitter('carbon', .17, .05);
    b.patch('side', rp([[1.3, .18], [3.05, .18], [3.05, .27], [1.3, .24]], .01), 'carbon', .03, { edge: .03 });
    b.patch('rear', rp([[.46, .8], [.82, .78], [.8, .93], [.48, .92]], .025), 'redglass', .01, { edge: .008 }); b.line('rear', [[.49, .9], [.77, .905], [.785, .81], [.5, .825]], 'ledR', .018, { off: .017 });
    b.patch('rear', rp(mir([[.6, .3], [.8, .36], [.74, .52]]), .03), 'carbon', .012, { mirror: false }); for (const x of [-.36, -.18, 0, .18, .36]) b.rbox('carbon', .014, .15, .26, x, .33, 4.3, .004);
    b.plate('61 RALLİ 6', .68); b.exhaust(.2, .36, .055, { mirror: false }); b.wing({ t: 4.18, y: 1.34, w: 1.62, chord: .34, thick: .045, posts: .42, end: .24, angle: -.18 });
    for (const x of [.72]) for (const t of [1.0, 3.62]) b.rbox('red', .02, .28, .2, x + .1, .2, t + (t < 2 ? .34 : .34), .004, true); b.mirrors(1.66, .97, { mat: 'livery' }); b.tube('black', [[0, 1.38, 2.8], [0, 1.6, 2.95], [0, 1.8, 3.1]], .005);
  } },
{ // 7
  get name() { return t('Storm Coupe'); }, get kind() { return t('V8 sports coupe'); }, color: 0x5a1fb0, hp: 560, top: 262, acc: 8.8, grip: 19.5, tough: 1.2, nitro: 1.15, finish: 'metal', sound: 'v8',
  b: { L: 4.72, W: 1.96, r: .355, tF: .98, tR: 3.72, boxy: 1.35, tum: .46, tuck: .08, shoulder: .08, crease: .025, scoop: .05, flare: .06, noseBulge: .07, tailBulge: .04,
    top: [[0, .58], [.14, .7], [1.5, .9], [1.62, .93], [2.35, 1.27], [2.75, 1.33], [3.15, 1.3], [4.1, .98], [4.45, .96], [4.72, .93]],
    belt: [[0, .54], [.35, .72], [1.0, .84], [1.7, .87], [3.0, .9], [3.75, .97], [4.72, .88]], bottom: [[0, .2], [.3, .13], [4.3, .15], [4.72, .32]],
    plan: [[0, .64], [.1, .82], [.35, .94], [.9, .99], [2.3, .97], [3.7, 1], [4.4, .95], [4.62, .86], [4.72, .78]] },
  wheel: { r: .355, w: .29, rim: .78, style: 'five' }, rimColor: 0x23252a, caliper: 0xff7a00,
  detail(b) {
    b.arches({ mat: 'paint', w: .02, off: .008 });
    b.glass({ ws: [1.74, 2.38], rs: [3.2, 3.98], side: { t0: 2.0, t1: 3.62, kick: t => t > 3 ? (t - 3) ** 2 * .1 : 0 }, pillars: [[2.98, .04, .05]], rsk: .86 });
    b.door(1.98, 3.0, { handle: 'gloss' }); b.line('top', [[-.8, 1.62], [.8, 1.62]], 'gap', .008, { mirror: false }); b.line('top', [[.24, .3], [.4, 1.6]], 'gap', .006);
    b.patch('top', rp([[.16, .85], [.36, .85], [.32, 1.3], [.2, 1.3]], .03), 'carbon', .006); for (let i = 0; i < 4; i++) b.line('top', [[.19, .93 + i * .09], [.34, .93 + i * .09]], 'gap', .025, { off: .01 });
    b.patch('side', rp([[1.42, .34], [1.6, .5], [1.6, .66], [1.46, .7], [1.4, .55]], .03), 'gloss', .008); b.line('side', [[1.45, .5], [1.58, .53]], 'chrome', .012, { off: .014 });
    b.patch('side', rp([[1.45, .13], [3.2, .13], [3.25, .27], [3.15, .23], [1.45, .19]], .01), 'carbon', .028, { edge: .028 });
    const gr = rp(mir([[.42, .2], [.6, .27], [.52, .44]]), .04); b.patch('front', gr, 'gloss', .008, { mirror: false }); b.mesh('front', gr, { step: .035, mirror: false, mat: 'chrome', w: .005 }); b.patch('front', rp([[.62, .22], [.8, .27], [.8, .4], [.68, .4]], .03), 'gloss', .008); b.splitter('carbon', .13, .035);
    const hl = rp([[.42, .53], [.76, .6], [.84, .69], [.62, .66]], .015); b.patch('front', hl, 'lens', .01, { edge: .008 }); b.line('front', [[.45, .543], [.75, .61], [.815, .68]], 'ledF', .012, { off: .016 }); for (const x of [.6, .68]) b.patch('front', ellipse(x, .615 + (x - .6) * .22, .014), 'ledF', .016);
    b.patch('rear', rp(mir([[.8, .76], [.86, .86], [.4, .88]]), .02), 'gloss', .008, { mirror: false }); for (const k of [0, 1, 2]) b.line('rear', [[.38 + k * .16, .785], [.42 + k * .16, .855], [.52 + k * .16, .855], [.48 + k * .16, .785], [.38 + k * .16, .785]], 'ledR', .013, { off: .016 });
    b.patch('rear', rp(mir([[.56, .2], [.82, .28], [.76, .48], [.4, .5]]), .03), 'carbon', .012, { mirror: false }); for (const x of [-.3, -.1, .1, .3]) b.rbox('carbon', .014, .14, .3, x, .29, 4.56, .004);
    b.plate('07 FIRTINA', .64); for (const x of [.56, .68]) b.exhaust(x, .35, .05); b.wing({ t: 4.5, y: 1.1, w: 1.5, chord: .24, thick: .03, posts: .5, end: .05, angle: -.14 }); b.mirrors(2.06, .95, { mat: 'carbon', w: .2, h: .11 });
  } },
{ // 8
  get name() { return t('Volta E'); }, get kind() { return t('Electric GT'); }, color: 0x0fb5c9, hp: 780, top: 280, acc: 10.6, grip: 20.5, tough: 1.15, nitro: 1.2, finish: 'pearl', sound: 'ev',
  b: { L: 4.68, W: 1.98, r: .36, tF: .86, tR: 3.82, boxy: 1.1, tum: .42, tuck: .07, shoulder: .08, crease: .012, scoop: .05, flare: .05, noseBulge: .09, tailBulge: .03,
    top: [[0, .56], [.16, .69], [1.0, .86], [1.15, .9], [2.05, 1.24], [2.5, 1.29], [3.1, 1.24], [4.2, .97], [4.5, .96], [4.68, .95]],
    belt: [[0, .52], [.35, .72], [.9, .82], [1.6, .85], [3.1, .9], [3.85, .95], [4.68, .9]], bottom: [[0, .2], [.3, .13], [4.3, .15], [4.68, .34]],
    plan: [[0, .6], [.1, .8], [.35, .94], [.85, .99], [2.3, .96], [3.8, 1], [4.4, .94], [4.6, .86], [4.68, .8]] },
  wheel: { r: .36, w: .28, rim: .8, style: 'aero' }, rimColor: 0x31363d, caliper: 0x0fb5c9,
  detail(b) {
    b.arches({ mat: 'gloss', w: .018, off: .007 });
    b.glass({ ws: [1.24, 2.08], rs: [2.55, 4.05], side: { t0: 1.6, t1: 3.62 }, pillars: [[2.72, .035, .05]], rsk: .86 }); b.patch('top', [[-.5, 2.12], [.5, 2.12], [.5, 2.55], [-.5, 2.55]], 'glass', .005, { mirror: false });
    b.door(1.62, 2.75, { handle: null }); b.line('side', [[2.45, .8], [2.62, .8]], 'chrome', .014); b.line('top', [[-.78, 1.1], [.78, 1.1]], 'gap', .007, { mirror: false });
    b.patch('side', rp([[1.3, .13], [3.35, .13], [3.35, .24], [1.3, .2]], .01), 'gloss', .02, { edge: .02 }); b.line('side', [[1.4, .225], [3.3, .25]], 'neon', .01, { off: .026 });
    b.line('front', [[-.72, .6], [-.5, .575], [.5, .575], [.72, .6]], 'ledF', .016, { off: .012, mirror: false }); const hl = rp([[.5, .47], [.74, .51], [.78, .58], [.52, .55]], .015); b.patch('front', hl, 'lens', .01); for (const x of [.56, .63, .7]) b.patch('front', box(x, .5 + (x - .56) * .15, x + .045, .53 + (x - .56) * .15, .006), 'ledF', .015);
    b.patch('front', rp(mir([[.6, .2], [.76, .25], [.66, .34]]), .03), 'gloss', .008, { mirror: false }); b.line('front', [[.62, .27], [.72, .33]], 'neon', .01, { off: .014 }); b.patch('front', ellipse(0, .5, .04), 'neon', .012, { mirror: false });
    b.patch('rear', rp(mir([[.84, .78], [.86, .88]]), .02), 'gloss', .008, { mirror: false }); b.line('rear', [[-.83, .83], [.83, .83]], 'ledR', .024, { off: .016, mirror: false }); b.line('rear', [[.83, .83], [.84, .7], [.76, .62]], 'ledR', .014, { off: .012 });
    b.patch('rear', rp(mir([[.6, .22], [.82, .3], [.72, .46]]), .03), 'gloss', .012, { mirror: false }); for (const x of [-.45, -.27, -.09, .09, .27, .45]) b.rbox('gloss', .014, .13, .28, x, .31, 4.56, .004); b.line('rear', [[-.58, .45], [.58, .45]], 'neon', .01, { off: .018, mirror: false });
    b.plate('08 VOLTA', .6); b.wing({ t: 4.56, y: .99, w: 1.56, chord: .18, thick: .02, mat: 'gloss', posts: 0, end: 0, angle: -.2 }); b.mirrors(1.78, .92, { mat: 'gloss', w: .18, h: .07 }); b.tips = [[.4, .3, 4.72], [-.4, .3, 4.72]];
  } },
{ // 9
  get name() { return t('Falcon GTX'); }, get kind() { return t('Supercar'); }, color: 0xffb400, hp: 880, top: 318, acc: 11.6, grip: 22, tough: 1.1, nitro: 1.25, finish: 'pearl', sound: 'v12',
  b: { L: 4.6, W: 2.04, r: .36, tF: .94, tR: 3.68, archK: 1.08, boxy: 1.1, tum: .5, tuck: .09, shoulder: .09, crease: .03, scoop: .09, flare: .06, noseBulge: .1, tailBulge: .03,
    top: [[0, .46], [.16, .56], [.9, .74], [1.15, .8], [2.0, 1.13], [2.3, 1.16], [2.75, 1.12], [3.6, .94], [4.2, .9], [4.6, .87]],
    belt: [[0, .42], [.3, .6], [.94, .83], [1.5, .77], [2.6, .84], [3.6, .95], [4.2, .92], [4.6, .84]], bottom: [[0, .16], [.3, .11], [4.2, .13], [4.6, .36]],
    plan: [[0, .56], [.1, .78], [.35, .93], [.9, .98], [2.1, .93], [3.5, 1], [4.3, .97], [4.5, .92], [4.6, .86]] },
  wheel: { r: .36, w: .32, rim: .8, style: 'y' }, rimColor: 0x1b1d21, caliper: 0xffb400,
  detail(b) {
    b.arches({ mat: 'carbon', w: .02, off: .01 });
    b.glass({ ws: [1.2, 2.02], side: { t0: 1.52, t1: 2.98 }, pillars: [[2.5, .035, -.06]], topGap: .06 });
    b.door(1.5, 2.56, { handle: null }); b.line('top', [[-.62, .98], [0, 1.08], [.62, .98]], 'gap', .007, { mirror: false });
    // motor kapağı
    b.patch('top', rp(mir([[.5, 2.62], [.62, 3.5], [.42, 3.9]]), .05), 'gloss', .006, { mirror: false }); for (let i = 0; i < 5; i++) b.rbox('carbon', 1.02 - i * .03, .02, .13, 0, b.maps.top(0, 2.78 + i * .22) + .03, 2.78 + i * .22, .006, false, -.28);
    // yan hava girişi
    b.patch('side', rp([[2.5, .36], [3.02, .42], [3.16, .74], [2.98, .76], [2.7, .58]], .04), 'gloss', .008); b.line('side', [[2.62, .42], [2.98, .7]], 'carbon', .03, { off: .02 });
    b.patch('side', rp([[1.4, .11], [3.15, .12], [3.2, .3], [3.1, .24], [1.4, .18]], .01), 'carbon', .04, { edge: .04 });
    b.patch('top', rp([[.32, .32], [.56, .4], [.6, .74], [.4, .62]], .04), 'gloss', .005); b.mesh('top', rp([[.32, .32], [.56, .4], [.6, .74], [.4, .62]], .04), { step: .05, bars: 'h', mat: 'carbon', off: .01 });
    const hl = rp([[.46, .47], [.72, .52], [.86, .66], [.74, .64], [.5, .53]], .012); b.patch('front', hl, 'lens', .01, { edge: .008 }); b.line('front', [[.49, .485], [.71, .53], [.835, .65]], 'ledF', .014, { off: .016 }); b.line('front', [[.6, .505], [.62, .55]], 'ledF', .012, { off: .016 });
    b.patch('front', rp([[.3, .19], [.76, .22], [.82, .4], [.56, .36], [.36, .3]], .03), 'gloss', .01); b.line('front', [[.38, .25], [.76, .32]], 'carbon', .025, { off: .03 }); b.splitter('carbon', .1, .04); b.rbox('carbon', .014, .1, .2, .9, .2, .34, .003, true);
    b.patch('rear', rp(mir([[.9, .66], [.92, .84]]), .02), 'gloss', .008, { mirror: false }); b.mesh('rear', box(-.5, .67, .5, .83), { step: .04, mat: 'carbon', mirror: false }); b.line('rear', [[.54, .81], [.88, .82], [.8, .75], [.88, .69], [.6, .69]], 'ledR', .018, { off: .018 });
    b.patch('rear', rp(mir([[.6, .18], [.9, .32], [.84, .52], [.3, .5]]), .03), 'carbon', .014, { mirror: false }); for (const x of [-.48, -.29, -.1, .1, .29, .48]) b.rbox('carbon', .014, .19, .34, x, .3, 4.45, .004);
    b.plate('09 ATMACA', .58); for (const x of [.12]) b.exhaust(x, .43, .065); b.wing({ t: 4.36, y: 1.22, w: 1.78, chord: .32, thick: .035, posts: .5, end: .2, angle: -.16 }); b.mirrors(1.7, .84, { mat: 'carbon', w: .22, h: .09, out: .2 });
  } },
{ // 10
  get name() { return t('Zirve X'); }, get kind() { return t('Hypercar'); }, color: 0x0a0d14, hp: 1500, top: 372, acc: 13.6, grip: 24.5, tough: 1.15, nitro: 1.4, finish: 'pearl', sound: 'v12', accent: 0xff3b1f,
  b: { L: 4.75, W: 2.08, r: .37, tF: .96, tR: 3.78, archK: 1.08, boxy: 1.0, tum: .55, tuck: .1, shoulder: .1, crease: .035, scoop: .13, flare: .075, noseBulge: .12, tailBulge: .02,
    top: [[0, .42], [.16, .51], [.85, .68], [1.0, .73], [1.95, 1.09], [2.25, 1.12], [2.7, 1.09], [3.6, .92], [4.3, .86], [4.75, .82]],
    belt: [[0, .38], [.3, .58], [.96, .86], [1.5, .74], [2.6, .8], [3.75, .97], [4.3, .92], [4.75, .82]], bottom: [[0, .14], [.3, .09], [4.2, .11], [4.75, .4]],
    plan: [[0, .5], [.1, .74], [.35, .93], [.95, .99], [2.1, .9], [3.6, 1], [4.4, .97], [4.65, .92], [4.75, .86]] },
  wheel: { r: .37, w: .33, rim: .82, style: 'turbine' }, rimColor: 0x15171b, caliper: 0xff3b1f,
  detail(b) {
    b.arches({ mat: 'carbon', w: .025, off: .012 });
    b.glass({ ws: [1.06, 1.98], side: { t0: 1.38, t1: 2.92 }, pillars: [], topGap: .055, wsk: .93 });
    b.door(1.42, 2.5, { handle: null });
    b.patch('top', rp(mir([[.42, 2.5], [.6, 3.4], [.44, 4.0]]), .05), 'gloss', .006, { mirror: false }); for (let i = 0; i < 6; i++) b.rbox('carbon', .98 - i * .03, .018, .12, 0, b.maps.top(0, 2.72 + i * .2) + .03, 2.72 + i * .2, .005, false, -.3);
    b.rbox('carbon', .02, .26, 1.5, 0, 1.03, 3.55, .006, false, .09); b.rbox('gloss', .34, .1, .36, 0, 1.14, 2.4, .03);
    b.patch('side', rp([[2.3, .26], [3.0, .36], [3.2, .8], [2.96, .82], [2.6, .56]], .04), 'gloss', .008); b.line('side', [[2.46, .34], [3.0, .78]], 'accent', .022, { off: .02 }); b.line('side', [[2.62, .36], [3.08, .74]], 'carbon', .03, { off: .02 });
    b.patch('side', rp([[1.42, .09], [3.24, .1], [3.3, .32], [3.16, .24], [1.42, .16]], .01), 'carbon', .05, { edge: .05 }); b.line('side', [[1.46, .165], [3.14, .235]], 'accent', .012, { off: .055 });
    b.patch('top', rp([[.3, .3], [.6, .42], [.64, .8], [.36, .66]], .04), 'gloss', .005); b.line('top', [[.3, .3], [.36, .68], [.3, 1.0]], 'accent', .014, { off: .008 }); b.line('top', [[.12, 2.02], [.12, 2.42]], 'accent', .014, { off: .008 });
    const hl = rp([[.4, .44], [.7, .49], [.9, .7], [.76, .67], [.46, .5]], .01); b.patch('front', hl, 'lens', .01, { edge: .008 }); for (let i = 0; i < 4; i++) b.line('front', [[.47 + i * .09, .465 + i * .018 + (i > 2 ? .02 : 0)], [.53 + i * .09, .5 + i * .03 + (i > 2 ? .02 : 0)]], 'ledF', .022, { off: .016 });
    b.patch('front', rp([[.16, .17], [.76, .19], [.86, .42], [.6, .38], [.3, .3]], .03), 'gloss', .01); b.line('front', [[.26, .22], [.8, .33]], 'accent', .014, { off: .03 }); b.splitter('carbon', .08, .055); b.rbox('carbon', .014, .13, .26, .9, .2, .33, .003, true); b.rbox('carbon', .22, .014, .16, .9, .28, .34, .004, true, 0, 0, .1);
    b.patch('rear', rp(mir([[.92, .6], [.95, .83]]), .02), 'gloss', .008, { mirror: false }); b.mesh('rear', box(-.88, .62, .88, .74), { step: .045, mat: 'carbon', mirror: false }); b.line('rear', [[-.92, .79], [-.5, .77], [.5, .77], [.92, .79]], 'ledR', .022, { off: .018, mirror: false }); b.line('rear', [[.92, .79], [.94, .64], [.8, .6]], 'ledR', .014, { off: .014 }); b.line('rear', [[0, .77], [0, .66]], 'ledR', .014, { off: .02, mirror: false });
    b.patch('rear', rp(mir([[.5, .16], [.92, .34], [.88, .54], [.2, .54]]), .03), 'carbon', .014, { mirror: false }); for (const x of [-.64, -.46, -.28, .28, .46, .64]) b.rbox('carbon', .014, .24, .42, x, .29, 4.56, .004); b.rbox('ledR', .05, .12, .012, 0, .3, 4.76, .006);
    b.plate('10 ZİRVE X', .5); for (const x of [.15]) b.exhaust(x, .42, .07); b.wing({ t: 4.5, y: 1.2, w: 1.92, chord: .36, thick: .035, posts: .46, end: .28, angle: -.17 }); b.rbox('accent', 1.92, .012, .03, 0, 1.255, 4.675, .003); b.mirrors(1.56, .8, { mat: 'carbon', w: .22, h: .08, out: .22 });
  } }
];
CARS.push(...EXTRA);
// güç sırası ve sınıf: rakip seçimi ve mağaza bunu kullanır
const power = c => c.top / 380 + c.acc / 14 + c.grip / 26; export const ORDER = CARS.map((_, i) => i).sort((a, b) => power(CARS[a]) - power(CARS[b])), RANK = ORDER.reduce((o, c, r) => (o[c] = r, o), []);
export const CLASS = ['D', 'C', 'B', 'A', 'S'], classOf = i => CLASS[Math.min(4, Math.floor(RANK[i] / CARS.length * 5))];
const PR = [0, 2500, 4500, 7000, 9500, 13000, 17000, 22000, 27000, 33000, 40000, 48000, 57000, 67000, 78000, 90000, 104000, 120000, 140000, 165000, 195000, 235000, 290000]; export const PRICE = CARS.map((_, i) => PR[RANK[i]]);

// Trafik araçları
export const TRUCK = { b: { L: 6.6, W: 2.3, r: .48, tF: 1.15, tR: 5.2, boxy: 6, tum: .06, tuck: .02, shoulder: .01, crease: 0, hoodSq: 5, noseBulge: .03, tailBulge: .01, archK: 1.12,
    top: [[0, 2.3], [.12, 2.5], [2.0, 2.62], [2.08, 2.6], [2.14, 1.0], [2.3, .98], [6.6, .98]], belt: [[0, 1.4], [2.0, 1.4], [2.1, .95], [6.6, .95]], bottom: [[0, .5], [6.6, .55]], plan: [[0, .92], [.15, .98], [.3, 1], [6.6, 1]] },
  wheel: { r: .48, w: .34, rim: .6, style: 'steel' }, color: 0xf28c0f, finish: 'solid',
  detail(b) {
    b.arches({ w: .05 }); b.patch('front', box(-.98, 1.45, .98, 2.2, .06), 'glass', .01, { mirror: false }); b.patch('side', box(.35, 1.45, 1.6, 2.2, .06), 'glass', .01); b.door(.28, 1.7, { y0: .75 });
    b.rbox('grey', 2.4, 1.25, 4.3, 0, 1.72, 4.4, .05); for (let i = 0; i < 6; i++) b.rbox('dark', 2.43, 1.2, .05, 0, 1.72, 2.6 + i * .72, .02); b.rbox('white', 2.2, .3, 4.1, 0, 2.38, 4.4, .12);
    for (let i = 0; i < 9; i++) b.rbox(i % 2 ? 'red' : 'white', .27, .16, .03, -1.08 + i * .27, 1.2, 6.58, .004); b.patch('rear', box(.8, .7, 1.08, .86, .02), 'ledR', .02); b.rbox('ledR', .28, .16, .03, .95, .78, 6.62, .01, true);
    for (const x of [.8]) { b.cyl('black', .08, .1, .1, x, 2.7, .6, 'y', true); b.cyl('amber2', .075, .075, .14, x, 2.78, .6, 'y', true, 14); }
    b.patch('front', box(.75, .8, 1.02, .98, .03), 'ledF', .02);
    // kar küreği
    const g = new THREE.CylinderGeometry(.75, .75, 3.1, 24, 1, true, 2.2, 1.5); g.rotateZ(Math.PI / 2); b.geo('yellow', g, 0, .72, .1, 0, .12);
  } };

// ---------- malzemeler ----------
let shared;
export function mats() {
  if (shared) return shared;
  const S = (color, rough, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: THREE.DoubleSide, ...o });
  const E = (c, i) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: i, roughness: .3, side: THREE.DoubleSide });
  return shared = {
    glass: new THREE.MeshPhysicalMaterial({ color: 0x05080c, roughness: .04, metalness: .1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5, side: THREE.DoubleSide }),
    gloss: S(0x0a0a0c, .16, .2), black: S(0x141416, .62), dark: S(0x050506, .95), gap: S(0x030303, .9), chrome: S(0xe8ecf0, .12, 1), carbon: S(0x15171a, .3, .35),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x3b444d, roughness: .08, metalness: .75, clearcoat: 1, side: THREE.DoubleSide }), redglass: new THREE.MeshPhysicalMaterial({ color: 0x4a0205, roughness: .1, clearcoat: 1, side: THREE.DoubleSide }),
    ledF: E(0xdfeeff, 5), ledR: E(0xff0206, 2.6), amber: S(0xff8a00, .25), amber2: E(0xff8a00, 5), neon: E(0x19f0ff, 3), white: S(0xf2f2f2, .35), red: S(0xc81414, .35), red2: S(0xff2a1a, .3), leather: S(0x6b3d1e, .7), rust: S(0x6b3312, .95), grey: S(0x6b7178, .7), yellow: S(0xf2b40a, .5, .2),
    rubber: S(0x101011, .88), rimin: S(0x08080a, .7, .4), disc: S(0x8d9298, .3, .9)
  };
}
export const RIM = { value: new THREE.Color(0, 0, 0) }; // kenar ışığı: haritanın güneş rengi
const RIMF = 'float rm = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2); outgoingLight += uRim * rm * (.35 + .65 * smoothstep(-.2, .7, inverseTransformDirection(normal, viewMatrix).y));';
const FIN = { old: [.62, .0, .12, .6], solid: [.4, .0, 1, .06], metal: [.32, .55, 1, .04], pearl: [.26, .65, 1, .025] };
// canlı yansıma + açıya göre derinleşen boya + ince metal pul
function gloss(m, flake) {
  const R = m.userData.refl = { value: null }, K = m.userData.rk = { value: 0 }; let last = null; m.onBeforeRender = () => { K.value = R.value ? 1 : 0; };
  m.onBeforeCompile = s => { s.uniforms.uRef = R; s.uniforms.uRk = K; s.uniforms.uRim = RIM; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vOn; uniform samplerCube uRef; uniform vec3 uRim; uniform float uRk; float hh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); ${flake ? 'diffuseColor.rgb *= mix(.42, 1.12, smoothstep(.0, .75, nv)); float fk = hh(floor(vOb * 420.0)); diffuseColor.rgb *= 1.0 + (fk - .5) * .2 * (1.0 - smoothstep(3.0, 9.0, length(vViewPosition)));' : ''} }`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat ub = smoothstep(-.80, -.93, normalize(vOn).y) * step(vOb.y, .5); diffuseColor.rgb *= 1.0 - .93 * ub;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nclearcoatSpecularIndirect *= 1.0 - uRk;')
      .replace('#include <opaque_fragment>', `${flake ? 'float gd = length(vViewPosition), g1 = hh(floor(vOb * 430.0) + 3.0), g2 = hh(floor(vOb * 430.0) + 9.0); float tw = step(.93, g1) * step(.45, fract(g2 + dot(normalize(vViewPosition), vec3(3.1, 5.3, 2.7)))); outgoingLight *= 1.0 + .75 * tw * (1.0 - smoothstep(3.5, 8.5, gd)) * (1.0 - ub);' : ''} { ${RIMF} } if (uRk > .5) { vec3 vd = normalize(vViewPosition), rv = inverseTransformDirection(reflect(-vd, normal), viewMatrix); float f = .045 + .955 * pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 4.2); vec3 rc = min(textureLod(uRef, rv, .6).rgb, vec3(9.0)); outgoingLight += rc * f * (1.0 - ub) * ${flake ? '1.0' : '1.25'}; }
        #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'gloss' + flake; return m;
}
export const under = m => { m.onBeforeCompile = s => { s.uniforms.uRim = RIM; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUb = vec2(normal.y, position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; varying vec2 vUb;').replace('#include <opaque_fragment>', `{ ${RIMF} }\n#include <opaque_fragment>`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - .93 * smoothstep(-.80, -.93, vUb.x) * step(vUb.y, .5);'); }; m.customProgramCacheKey = () => 'under'; return m; };
function paintMat(color, fin, live) {
  const [r, m, c, cr] = FIN[fin] || FIN.solid;
  const M = new THREE.MeshPhysicalMaterial({ color, roughness: r, metalness: m, clearcoat: c, clearcoatRoughness: cr, side: THREE.DoubleSide, envMapIntensity: .85 }); return live ? gloss(M, 1) : M;
}
const toGeo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setIndex(o.i); return g; };

function textTex(text, w, h, bg, fg, font) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  if (bg === '#fff') { x.fillStyle = '#1246b5'; x.fillRect(0, 0, w * .09, h); x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(2, 2, w - 4, h - 4); }
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w * (bg === '#fff' ? .54 : .5), h * .54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const cache = new Map();
// Araba nesnesi: { group, body, wheels[4], tips, brake }
export function buildCar(spec, { q = 1, color, key } = {}) {
  key ??= (spec.name || 'truck') + q;
  let c = cache.get(key);
  if (!c) {
    const b = new CarBuilder(spec.b, q); spec.detail(b);
    c = { geos: {}, wheel: {}, tips: b.tips || [], plates: b.plates || [], number: b.number, L: spec.b.L, nx: b.number ? b.maps.side(b.number.t, b.number.y) : 0 };
    for (const m in b.acc) { const g = toGeo(b.acc[m]); g.translate(0, 0, -spec.b.L / 2); c.geos[m] = g; }
    const W = buildWheel(spec.wheel);
    for (const m in W) { let n = 0; for (const g of W[m]) n += g.attributes.position.count; const p = new Float32Array(n * 3), nn = new Float32Array(n * 3); let o = 0; for (const g of W[m]) { p.set(g.attributes.position.array, o); nn.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.rotateZ(-Math.PI / 2); c.wheel[m] = g; }
    cache.set(key, c);
  }
  const M = { ...mats() }, col = color ?? spec.color;
  M.paint = paintMat(col, spec.finish, q === 1 && spec.finish !== 'old'); if (q === 1) M.glass = gloss(M.glass.clone(), 0); M.livery = paintMat(spec.livery ?? 0x222222, 'solid'); M.odd = paintMat(0x7a8f9a, 'old');
  M.accent = new THREE.MeshStandardMaterial({ color: spec.accent ?? 0x9aa0a6, emissive: spec.accent ?? 0, emissiveIntensity: spec.accent ? .5 : 0, roughness: .3, metalness: .3, side: THREE.DoubleSide });
  M.rim = new THREE.MeshStandardMaterial({ color: spec.rimColor ?? 0xb9bec4, roughness: .24, metalness: .92, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  M.caliper = new THREE.MeshStandardMaterial({ color: spec.caliper ?? 0x555555, roughness: .4, side: THREE.DoubleSide }); M.ledR = M.ledR.clone(); M.ledF = M.ledF.clone();
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  for (const m in c.geos) { const me = new THREE.Mesh(c.geos[m], M[m]); me.castShadow = m === 'paint' || m === 'glass' || m === 'black' || m === 'carbon' || m === 'grey'; me.receiveShadow = m === 'paint'; me.name = m; body.add(me); }
  for (const p of c.plates) { const me = new THREE.Mesh(new THREE.PlaneGeometry(.52, .112), new THREE.MeshStandardMaterial({ map: textTex(p.text, 512, 112, '#fff', '#111', '800 84px "Saira Condensed", Arial Narrow, sans-serif'), roughness: .5 })); me.position.set(0, p.y, p.z - c.L / 2 + .022); body.add(me); }
  if (c.number) for (const s of [1, -1]) { const me = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshBasicMaterial({ map: textTex(c.number.text, 128, 128, null, '#111', '900 120px "Saira Condensed", sans-serif'), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); me.position.set((c.nx + .02) * s, c.number.y, c.number.t - c.L / 2); me.rotation.y = s * Math.PI / 2; body.add(me); }
  const wheels = [], hw = spec.b.W / 2;
  for (const [t, front] of [[spec.b.tF, true], [spec.b.tR, false]]) for (const s of [1, -1]) {
    const piv = new THREE.Group(), spin = new THREE.Group(); piv.position.set(s * (hw - spec.wheel.w * .5 + (spec.b.flare || 0) * .55 - .012), spec.b.r, t - c.L / 2); piv.rotation.order = 'YXZ';
    for (const m in c.wheel) { const me = new THREE.Mesh(c.wheel[m], M[m]); if (s < 0) me.rotation.y = Math.PI; me.castShadow = m === 'rubber'; (m === 'caliper' ? piv : spin).add(me); }
    piv.add(spin); group.add(piv); wheels.push({ piv, spin, front, s, y: spec.b.r });
  }
  return { group, body, wheels, mats: M, tips: c.tips.map(p => new THREE.Vector3(p[0], p[1], p[2] - c.L / 2)), L: c.L, W: spec.b.W, r: spec.b.r, spec };
}

// ---------- hasar: gövde çarpılan yerden ezilir ----------
import { noise } from './util.js';
export class Dents {
  constructor(car) {
    this.car = car; this.g = []; this.pl = []; car.mats.paint.vertexColors = true; const has = new Set();
    for (const m of car.body.children) { if (!m.isMesh || !m.geometry.attributes.normal) continue; if (m.geometry.type === 'PlaneGeometry') { this.pl.push({ m, p: m.position.clone() }); continue; } if (!m.name) continue; const g = m.geometry = m.geometry.clone(), n = g.attributes.position.count, e = { g, p0: g.attributes.position.array.slice(), n0: g.attributes.normal.array.slice(), c: null }; if (m.name === 'paint') { e.c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(e.c, 3)); } this.g.push(e); }
    this.dirty = false;
  }
  // p: araba koordinatında temas noktası, d: içe doğru yön, depth: metre, r: yarıçap
  hit(p, d, depth, r) {
    const l = Math.hypot(...d) || 1, D = [d[0] / l, d[1] / l, d[2] / l], sd = Math.random() * 50; this.dirty = true;
    const w = (x, y, z) => { const a = (x - p[0]) / r, b = (y - p[1]) / (r * .8), c = (z - p[2]) / r, q = a * a + b * b + c * c; if (q >= 1) return 0; const f = (1 - q) * (1 - q); return depth * f * (1 + .55 * noise(x * 3.1 + sd, z * 3.1 + y * 2.6) + .13 * noise(y * 7.5 + sd, (x + z) * 7)); };
    for (const e of this.g) {
      const P = e.g.attributes.position.array, N = e.g.attributes.normal.array, h = .012; let ch = false;
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i], y = P[i + 1], z = P[i + 2]; if (Math.abs(x - p[0]) > r || Math.abs(z - p[2]) > r || Math.abs(y - p[1]) > r) continue; const u = w(x, y, z); if (u === 0) continue; ch = true;
        const gx = (w(x + h, y, z) - u) / h, gy = (w(x, y + h, z) - u) / h, gz = (w(x, y, z + h) - u) / h; let nx = x + D[0] * u, ny = y + D[1] * u, nz = z + D[2] * u; const ox = e.p0[i], oy = e.p0[i + 1], oz = e.p0[i + 2], m = Math.hypot(nx - ox, ny - oy, nz - oz), k = m > .3 ? .3 / m : 1; P[i] = ox + (nx - ox) * k; P[i + 1] = oy + (ny - oy) * k; P[i + 2] = oz + (nz - oz) * k;
        const dn = N[i] * D[0] + N[i + 1] * D[1] + N[i + 2] * D[2], q = dn / Math.max(.35, 1 + D[0] * gx + D[1] * gy + D[2] * gz); let a = N[i] - gx * q, b = N[i + 1] - gy * q, c = N[i + 2] - gz * q; const s = Math.hypot(a, b, c) || 1; N[i] = a / s; N[i + 1] = b / s; N[i + 2] = c / s;
        if (e.c) { const t = u / .15 + noise(x * 15 + sd, z * 4 + y * 22) * .6; if (t > .95) { const v = t > 1.3 ? .22 : .55; for (let j = 0; j < 3; j++) e.c[i + j] = Math.min(e.c[i + j], v); } }
      }
      if (ch) { e.g.attributes.position.needsUpdate = e.g.attributes.normal.needsUpdate = true; if (e.c) e.g.attributes.color.needsUpdate = true; }
    }
    for (const q of this.pl) { const o = q.m.position, u = Math.min(.2, w(o.x, o.y, o.z)); o.x += D[0] * u; o.y += D[1] * u; o.z += D[2] * u; if (u > .03) q.m.rotation.z += (Math.random() - .5) * .25; }
  }
  repair(k = 1) { if (!this.dirty) return; for (const e of this.g) { const P = e.g.attributes.position.array, N = e.g.attributes.normal.array; for (let i = 0; i < P.length; i++) { P[i] += (e.p0[i] - P[i]) * k; N[i] += (e.n0[i] - N[i]) * k; if (e.c) e.c[i] += (1 - e.c[i]) * k; } e.g.attributes.position.needsUpdate = e.g.attributes.normal.needsUpdate = true; if (e.c) e.g.attributes.color.needsUpdate = true; } for (const q of this.pl) { q.m.position.lerp(q.p, k); q.m.rotation.z *= 1 - k; } if (k >= 1) this.dirty = false; }
  dispose() { for (const e of this.g) e.g.dispose(); }
}
