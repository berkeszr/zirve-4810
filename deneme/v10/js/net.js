// Çevrimiçi: sıralama, hayalet ve canlı oda. Anahtar herkese açık türdendir; yetki sunucudaki işlevlerdedir.
const URL_ = 'https://prmsavuyrglzwzitobky.supabase.co', KEY_ = 'sb_publishable_2NIHyy-0VAl82n1fIMylzQ_7qruNWGy';
export const SITE = 'https://berkeszr.github.io/zirve-4810/';
import { CG } from './platform.js';
export const online = self === top || CG; // gömülü önizlemede ağ kapalıdır
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };
export const cleanName = n => String(n ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 24) || t('Player');

export async function rpc(fn, args) {
  if (!online) throw new Error('kapali'); const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY_, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: c.signal }); const j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.message || 'ag'); return j; }
  catch (e) { throw new Error(e.name === 'AbortError' || e instanceof TypeError ? 'ag' : e.message); } finally { clearTimeout(t); }
}
export const ERR = () => ({ kod_yok: t('That code is wrong or has expired.'), ag: t('Could not connect. Check your internet.'), ad: t('That name won’t work. Try 3 to 14 letters.'), oda_yok: t('No room with that code.'), dolu: t('The room is full.'), kimlik: t('Your profile was not found. Pick your nickname again.'), hizli: '', kapali: t('Online play only works on the game’s web address.') });

// isimsiz sayaçlar: yalnızca olay adları gider, kişi ya da cihaz bilgisi gitmez
const src = CG ? 'cg' : globalThis.location?.hostname === 'zirve.oyun.local' ? 'app' : 'web'; let cq = [], ct = 0;
const flush = () => { clearTimeout(ct); ct = 0; if (!cq.length) return; const k = cq.splice(0, 20); fetch(`${URL_}/rest/v1/rpc/z_count`, { method: 'POST', keepalive: true, headers: { apikey: KEY_, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_src: src, p_keys: k }) }).catch(() => { }); if (cq.length) flush(); };
export const count = k => { if (!online || globalThis.location?.protocol !== 'https:') return; cq.push(k); ct ||= setTimeout(flush, 5000); };
globalThis.addEventListener?.('pagehide', flush); globalThis.document?.addEventListener('visibilitychange', () => document.hidden && flush());

let client;
export class Room { // Supabase Realtime üstünde en çok 4 kişilik oda
  constructor(code, me, on) { this.code = code; this.me = me; this.on = on; this.peers = new Map(); this.acc = 0; this.seen = {}; }
  async join() {
    const { RealtimeClient } = await import('../vendor/realtime.js'); client ||= new RealtimeClient(URL_.replace('https', 'wss') + '/realtime/v1', { params: { apikey: KEY_ } });
    const ch = this.ch = client.channel('oda:' + this.code, { config: { broadcast: { self: false, ack: false }, presence: { key: String(this.me.s) } } });
    ch.on('presence', { event: 'sync' }, () => this.sync()); for (const e of ['p', 'e']) ch.on('broadcast', { event: e }, m => this.alive && this.on[e]?.(m.payload || {}));
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('ag')), 9000); ch.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(t); this.alive = true; ch.track(this.me); ok(); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { clearTimeout(t); no(new Error('ag')); } }); });
  }
  sync() { const st = this.ch.presenceState(), m = new Map(); for (const k in st) { const p = st[k][st[k].length - 1]; if (!p) continue; const s = num(k, 0, 30000) | 0; m.set(s, { s, n: cleanName(p.n), c: num(p.c, 0, 99) | 0, k: num(p.k, 0, 0xffffff) | 0 }); } this.peers = m; this.on.peers?.(); }
  list() { return [...this.peers.values()].sort((a, b) => a.s - b.s); }
  get host() { const l = this.list(); return !l.length || l[0].s === this.me.s; }
  send(event, payload) { if (this.alive) this.ch.send({ type: 'broadcast', event, payload }).catch?.(() => { }); }
  hz() { return [0, 0, 5, 4, 3][Math.min(4, this.peers.size)]; } // ücretsiz plan: saniyede 100 mesaj
  leave() { this.alive = false; if (this.ch) { this.ch.unsubscribe(); client.removeChannel?.(this.ch); this.ch = null; } }
}
// Konum paketi: [sıra, s, d, v, kayma, bayrak] + kurucuda botlar
const F = q => (q.nit ? 1 : 0) | (q.drift ? 2 : 0) | (q.out > 0 ? 4 : 0), row = (id, q) => [id, Math.round(q.s * 10), Math.round(q.d * 50), Math.round(q.v * 10), Math.round(q.slip * 50), F(q)];
export const pack = (seat, me, bots) => { const a = row(seat, me); for (const b of bots) a.push(...row(b.id, b)); return a; };
export const unpack = a => { const o = []; if (Array.isArray(a) && a.length <= 60) for (let i = 0; i + 5 < a.length; i += 6) { const f = num(a[i + 5], 0, 7) | 0; o.push({ id: num(a[i], -9, 30000) | 0, s: num(a[i + 1], 0, 90000) / 10, d: num(a[i + 2], -600, 600) / 50, v: num(a[i + 3], 0, 1400) / 10, slip: num(a[i + 4], -60, 60) / 50, nit: !!(f & 1), drift: !!(f & 2), out: !!(f & 4) }); } return o; };
// Hayalet: 0,4 sn'de bir [s, d, kayma]; farklar 36 tabanında
export const GDT = .4;
export const encGhost = r => { let p = 0; return r.map(q => { const s = Math.round(q[0] * 5), o = `${(s - p).toString(36)},${Math.round(q[1] * 20).toString(36)},${Math.round(q[2] * 30).toString(36)}`; p = s; return o; }).join(';').slice(0, 9000); };
export const decGhost = t => { let p = 0; const o = []; for (const x of String(t || '').split(';').slice(0, 2400)) { const a = x.split(',').map(v => parseInt(v, 36)); if (a.length < 3 || a.some(v => !Number.isFinite(v))) break; p += a[0]; o.push([num(p / 5, 0, 9000), num(a[1] / 20, -12, 12), num(a[2] / 30, -1.2, 1.2)]); } return o; };
