// Yarış sonu videosu: en iyi an yeniden çizilirken küçük bir video dosyasına yazılır
const TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const type = () => typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : TYPES.find(m => MediaRecorder.isTypeSupported(m)) || null;
export function record(G, au, title, sub) {
  return new Promise((ok, no) => {
    const src = G.canvas, port = innerWidth < innerHeight, W = port ? 720 : 1280, H = port ? 1280 : 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { alpha: false }), mt = type(), st = cv.captureStream(30); let snd = null;
    if (au.c && au.out) try { snd = au.c.createMediaStreamDestination(); au.out.connect(snd); for (const a of snd.stream.getAudioTracks()) st.addTrack(a); } catch { snd = null; }
    const chunks = [], rec = new MediaRecorder(st, { mimeType: mt, videoBitsPerSecond: 6e6 }), end = () => { if (snd) try { au.out.disconnect(snd); } catch { } st.getTracks().forEach(q => q.stop()); };
    rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.onerror = () => { end(); no(new Error('rec')); }; rec.onstop = () => { end(); const m = mt.split(';')[0]; ok(new File(chunks, 'zirve-4810.' + (m === 'video/mp4' ? 'mp4' : 'webm'), { type: m })); };
    const font = (w, s) => x.font = `${w} ${s}px "Saira Condensed","Arial Narrow",sans-serif`;
    const frame = () => {
      const k = Math.max(W / src.width, H / src.height), w = src.width * k, h = src.height * k; x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); const g = x.createLinearGradient(0, H - 190, 0, H); g.addColorStop(0, 'rgba(6,18,33,0)'); g.addColorStop(1, 'rgba(6,18,33,.82)'); x.fillStyle = g; x.fillRect(0, H - 190, W, 190);
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; font(900, 58); x.fillText(title, 42, H - 72); font(700, 32); x.fillStyle = '#ffc531'; x.fillText(sub, 42, H - 32); font(900, 40); x.textAlign = 'right'; x.fillStyle = '#fff'; x.fillText('ZIRVE 4810', W - 42, H - 36); x.textAlign = 'left';
    };
    if (!G.replay(7.5, frame, () => setTimeout(() => rec.stop(), 120))) { end(); return no(new Error('kisa')); } rec.start(500);
  });
}
