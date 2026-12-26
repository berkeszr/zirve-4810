// Fotoğraf taraması yüzey kaplamaları (Poly Haven, CC0): tek dizide renk ve normal
import * as THREE from '../vendor/three.js';
import { U } from './shaders.js';
const N = ['grass', 'rock', 'cliff', 'snow', 'asph', 'turf', 'sand'], AVG = [[114, 97, 37], [131, 105, 80], [124, 82, 49], [165, 165, 167], [90, 90, 85], [151, 131, 89], [145, 134, 122]];
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL('../tex/' + u, import.meta.url).href; });
let job, size = 0;
export function loadTex(want) {
  if (job && size >= want) return job; size = want; const S = want, px = S * S * 4;
  return job = (async () => {
    const A = new Uint8Array(px * N.length), B = new Uint8Array(px * N.length), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
    const put = async (f, D, k, avg) => { let d; for (let n = 0; n < 2 && !d; n++) try { const i = await img(f); x.drawImage(i, 0, 0, S, S); d = x.getImageData(0, 0, S, S).data; } catch { } if (d) D.set(d, k * px); else for (let i = 0; i < px; i += 4) { D[k * px + i] = avg[0]; D[k * px + i + 1] = avg[1]; D[k * px + i + 2] = avg[2]; D[k * px + i + 3] = 255; } };
    await Promise.all(N.flatMap((n, k) => [put(n + '.webp', A, k, AVG[k]), put(n + '_n.jpg', B, k, [128, 128, 128])]));
    const mk = (D, srgb) => { const t = new THREE.DataArrayTexture(D, S, S, N.length); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = S > 600 ? 8 : 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; };
    U.uAlb.value?.dispose(); U.uNrm.value?.dispose(); U.uAlb.value = mk(A, true); U.uNrm.value = mk(B, false);
  })();
}
