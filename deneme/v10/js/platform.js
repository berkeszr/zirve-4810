// Yayın yeri: kendi sitemiz ya da CrazyGames. SDK yoksa oyun yine çalışır.
const el = globalThis.document?.documentElement;
export const CG = el?.dataset.cg != null, ADS = el?.dataset.ads === '1';
export let sdk = null, user = null;
export async function init() {
  if (!CG || !window.CrazyGames?.SDK) return; const S = window.CrazyGames.SDK;
  try { await Promise.race([S.init(), new Promise((_, no) => setTimeout(() => no(new Error('sdk')), 9000))]); if (S.environment === 'disabled' || S.environment === 'uninitialized') return; sdk = S; } catch { return; }
  try { user = S.user.isUserAccountAvailable ? await S.user.getUser() : null; } catch { }
  try { S.user.addAuthListener(u => { if (u && !user) location.reload(); }); } catch { }
}
const tryy = f => { try { return f(); } catch { return null; } };
// ilerleme kaydı: CrazyGames'te hesaba bağlı veri alanı, dışarıda tarayıcı kaydı
export const store = { get: k => (sdk && tryy(() => sdk.data.getItem(k))) ?? tryy(() => localStorage.getItem(k)), set: (k, v) => { if (sdk) tryy(() => sdk.data.setItem(k, v)); tryy(() => localStorage.setItem(k, v)); } };
let playing = false; export const play = on => { if (sdk && on !== playing) { playing = on; tryy(() => on ? sdk.game.gameplayStart() : sdk.game.gameplayStop()); } };
export const loading = on => sdk && tryy(() => on ? sdk.game.loadingStart() : sdk.game.loadingStop());
export const happy = () => sdk && tryy(() => sdk.game.happytime());
export const invite = p => tryy(() => sdk.game.inviteLink(p)), param = k => sdk && tryy(() => sdk.game.getInviteParam(k)), onMute = f => { if (!sdk) return; f(!!tryy(() => sdk.game.settings.muteAudio)); tryy(() => sdk.game.addSettingsChangeListener(s => f(!!s.muteAudio))); };
export const locale = () => (sdk && tryy(() => sdk.user.systemInfo.locale)) || 'en', device = () => sdk && tryy(() => sdk.user.systemInfo.device.type);
// reklam: istek süresince ekran kilitli, ses yalnızca reklam oynarken kapalı. true = sonuna kadar izlendi
export const ad = (type, mute) => new Promise(ok => {
  if (!sdk || !ADS) return ok(false); const w = document.getElementById('adw'); w.classList.add('on'); let on = false, end = false;
  const fin = r => { if (end) return; end = true; w.classList.remove('on'); if (on) mute(false); ok(r); };
  setTimeout(() => { if (!on) fin(false); }, 12000); try { sdk.ad.requestAd(type, { adStarted: () => { on = true; mute(true); }, adFinished: () => fin(true), adError: () => fin(false) }); } catch { fin(false); }
});
