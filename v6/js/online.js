// Çevrimiçi ekranlar: takma ad, eşleşme, oda, sıralama, haftalık lig, hayalet
import { STAGES, RIVALS } from './stages.js';
import { CARS } from './cars.js';
import { clamp } from './util.js';
import { rpc, Room, online, SITE, ERR, cleanName, pack, unpack, encGhost, decGhost } from './net.js';

export function initOnline({ $, S, save, show, now, ui, au, G, col, home, fmt, money, prize, chest, IC }) {
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), id = () => ({ p_id: S().uid, p_secret: S().key }), on = () => online && S().no, T = n => (n / 1000), err = e => ERR[e.message] ?? 'Bir sorun çıktı, tekrar dene.';
  let tab = 'yaris', bs = 0, room = null, L = null, tick = 0, wait = null, listT = 0; const click = (i, f) => $(i).addEventListener('click', () => { au.start(); au.play('ui'); f(); });
  const hint = (t, bad) => { $('nMsg').textContent = t || ''; $('nMsg').className = bad ? 'bad' : ''; };

  // ---- takma ad ----
  async function setName() {
    const n = $('nName').value.trim(); if (n.length < 3) return hint(ERR.ad, 1); $('nSave').disabled = true;
    try { const s = S(); if (!s.uid) { s.uid = crypto.randomUUID(); s.key = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); save(); } const r = await rpc('z_register', { ...id(), p_name: n }); s.no = r.no; s.name = r.name; save(); hint(''); const w = wait; wait = null; open(); w?.(); }
    catch (e) { if (e.message === 'kimlik') { delete S().uid; save(); } hint(err(e), 1); } $('nSave').disabled = false;
  }
  function open(t) { if (t) tab = t; show('net'); const named = !!S().no; $('nForm').style.display = named ? 'none' : ''; $('nTabs').style.display = $('nBody').style.display = named ? '' : 'none'; $('nWho').textContent = named ? S().name : ''; if (!online) { $('nForm').style.display = 'none'; return hint(ERR.kapali, 1); } if (!named) return hint(''); body(); }
  const need = f => { if (S().no) return f(); wait = f; open(); };

  // ---- sekmeler ----
  function body() {
    hint(''); for (const b of $('nTabs').children) b.classList.toggle('on', b.dataset.t === tab); const B = $('nBody');
    if (tab === 'yaris') {
      B.innerHTML = `<div class="nq"><div><h3>Canlı yarış</h3><p>En çok 4 gerçek oyuncu, kalan yerlerde botlar. Herkes eşit güçte, puan iki kat.</p><button class="btn go" id="nQuick">Hızlı eşleş</button></div><div><h3>Arkadaşınla</h3><p>Oda kur, kodu gönder ya da gelen kodu yaz.</p><div class="nr"><input id="nCode" maxlength="5" placeholder="KOD" aria-label="Oda kodu" autocomplete="off" autocapitalize="characters"><button class="btn dark" id="nJoin">Katıl</button></div><button class="btn dark" id="nMake">Oda kur</button></div></div>`;
      $('nQuick').onclick = () => { au.start(); au.play('ui'); quick(); }; $('nMake').onclick = () => { au.play('ui'); make(); }; $('nJoin').onclick = () => { au.play('ui'); join($('nCode').value); };
    } else if (tab === 'sira') { B.innerHTML = `<div class="nst"><button class="ib" id="nP" aria-label="Önceki aşama">${IC.back}</button><b>${bs + 1}. ${STAGES[bs].name}</b><button class="ib" id="nN" aria-label="Sonraki aşama">${IC.next}</button></div><div id="nList" class="nl"><p>Yükleniyor</p></div>`; $('nP').onclick = () => { bs = (bs + 9) % 10; body(); }; $('nN').onclick = () => { bs = (bs + 1) % 10; body(); }; board(); }
    else { B.innerHTML = '<p id="nWk"></p><div id="nList" class="nl"><p>Yükleniyor</p></div>'; week(); }
  }
  const rowsHtml = (r, val, btn) => { const L = r.top || [], out = L.map(q => `<div class="${q.me ? 'me' : ''}"><i>${q.rk | 0}</i><span>${esc(q.name)}</span>${val(q)}${btn ? btn(q) : ''}</div>`); if (r.me && !L.some(q => q.me)) out.push(`<div class="me"><i>${r.me.rk | 0}</i><span>${esc(r.me.name)}</span>${val(r.me)}</div>`); return out.join('') || '<p>Henüz kimse yok. İlk sen ol!</p>'; };
  async function board() {
    const s = bs; try { const r = await rpc('z_board', { p_id: S().uid, p_stage: s }); if (now() !== 'net' || tab !== 'sira' || s !== bs) return; $('nList').innerHTML = rowsHtml(r, q => `<em>${esc(CARS[clamp(q.car | 0, 0, 9)].name)}</em><b>${fmt(T(q.time_ms))}</b>`, q => q.me ? `<button data-s="${q.no | 0}">Meydan oku</button>` : q.g ? `<button data-h="${q.no | 0}">Yarış</button>` : '<u></u>');
      for (const b of $('nList').querySelectorAll('[data-h]')) b.onclick = () => { au.play('ui'); duel(+b.dataset.h, s); }; for (const b of $('nList').querySelectorAll('[data-s]')) b.onclick = () => share(`${SITE}?h=${S().no}&a=${s + 1}`, `Zirve 4810, ${STAGES[s].name}: hayaletimi geçebilir misin?`); }
    catch (e) { if (tab === 'sira') $('nList').innerHTML = `<p>${err(e)}</p>`; }
  }
  async function week() {
    try { const r = await rpc('z_week', { p_id: S().uid }); if (now() !== 'net' || tab !== 'hafta') return; const h = Math.max(1, Math.round(r.ends / 3600)); let gift = ''; if (S().wk !== r.week) { if (r.last && S().wk) { const c = r.last === 1 ? 10000 : r.last <= 3 ? 6000 : r.last <= 10 ? 3000 : r.last <= 50 ? 1500 : 500; S().cash += c; gift = `Geçen hafta ${r.last}. oldun: +${money(c)} para. `; au.play('win'); } S().wk = r.week; save(); }
      $('nWk').textContent = `${gift}Her yarış puan verir, canlı yarışta iki kat. Bitişe ${h > 48 ? Math.round(h / 24) + ' gün' : h + ' saat'}.`; $('nList').innerHTML = rowsHtml(r, q => `<em>${q.races | 0} yarış</em><b>${q.pts | 0} p</b>`); }
    catch (e) { if (tab === 'hafta') $('nList').innerHTML = `<p>${err(e)}</p>`; }
  }
  async function share(url, text) { try { if (navigator.share) await navigator.share({ title: 'Zirve 4810', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); say('Bağlantı kopyalandı'); } } catch (e) { if (e.name !== 'AbortError') say(url); } }
  const say = t => { if (now() === 'lob') $('loMsg').textContent = t; else hint(t); };

  // ---- hayalet ----
  let gt = 0; const lkey = i => 'zirve4810g' + i;
  async function ghost(i) {
    const k = ++gt; G.setGhost(null); $('hGh').textContent = ''; if (S().gh === 0) return; let g = null; const ch = S().chal;
    if (online) try { g = await rpc('z_ghost', { p_id: S().uid || null, p_stage: i, p_no: ch && ch.a === i ? ch.no : null }); if (!g && ch?.a === i) g = await rpc('z_ghost', { p_id: S().uid || null, p_stage: i, p_no: null }); } catch { }
    if (!g) try { const o = JSON.parse(localStorage.getItem(lkey(i))); if (o) g = { name: 'Kendi rekorun', car: o.c, time_ms: o.t, ghost: o.g }; } catch { }
    if (k !== gt || G.idx !== i || !g) return; const d = { name: g.name === 'Kendi rekorun' ? g.name : cleanName(g.name), car: g.car, time_ms: +g.time_ms, S: decGhost(g.ghost) }; if (d.S.length < 6) return; if (['menu'].includes(G.mode)) G.setGhost(d); $('hGh').textContent = `Hayalet: ${d.name}, ${fmt(T(d.time_ms))}`;
  }
  const duel = (no, a) => { S().chal = { no, a }; save(); if (a > S().open) return hint(`Bu aşama kilitli. Önce ${a}. aşamayı bitir.`, 1); S().lig = 0; S().stage = a; save(); home(); };
  async function submit(i, t, place, live) { // yarış bitince
    const el = $(live ? 'eNet' : 'rNet'); el.textContent = ''; const rec = [...G.sim.rec, [G.T.finish, G.sim.d, 0]], g = encGhost(rec), ms = Math.round(t * 1000);
    try { const o = JSON.parse(localStorage.getItem(lkey(i))); if (!o || ms < o.t) localStorage.setItem(lkey(i), JSON.stringify({ c: G.ci, t: ms, g })); } catch { }
    if (S().chal?.a === i && G.ghost && ms < G.ghost.time_ms) { el.textContent = `${G.ghost.name} geçildi! `; delete S().chal; save(); }
    if (!on()) { if (online) el.textContent += 'Dünya sıralamasına girmek için ana menüden Çevrimiçi\u2019ye gir.'; return; }
    try { const r = await rpc('z_submit', { ...id(), p_stage: i, p_time: ms, p_car: G.ci, p_ghost: g, p_place: place, p_live: live }); el.textContent += `Dünya sıralaması: ${r.rank}. Haftalık lig: +${r.pts} puan`; } catch (e) { if (e.message !== 'hizli') el.textContent += err(e); }
  }

  // ---- oda ----
  const meta = s => ({ s, n: S().name, c: S().car, k: col(S().car) });
  async function enter(r, quickly) {
    room?.leave(); L = { quick: quickly, stage: clamp(r.stage | 0, 0, 9), t0: quickly ? performance.now() + Math.max(3500, r.ms) : 0, ready: false, racing: false }; ui.quiet = true; $('loMsg').textContent = 'Bağlanıyor'; $('loCode').textContent = quickly ? 'Hızlı eşleşme' : r.code; show('lob'); draw();
    const R = room = new Room(r.code, meta(r.seat), { p: pos, e: event, peers }); clearInterval(tick); tick = setInterval(beat, 200); const ld = stageLoad(L.stage);
    try { await R.join(); if (room !== R) return R.leave(); if (!quickly && R.peers.size > 4) throw new Error('dolu'); $('loMsg').textContent = ''; } catch (e) { if (room === R) { quit(); open('yaris'); hint(err(e), 1); } return; } await ld;
  }
  async function stageLoad(i) { L.ready = false; const me = L; if (G.idx !== i || !G.world) { await G.load(i, S().car); } if (L !== me || L.stage !== i) return; G.setCar(S().car, col(S().car)); if (G.mode !== 'menu') G.menu(); L.ready = true; draw(); }
  const act = async f => { hint('Bekle'); try { await f(); } catch (e) { hint(err(e), 1); if (e.message === 'kimlik') { S().no = 0; save(); open(); } } };
  const quick = () => act(async () => enter(await rpc('z_match', id()), true)), make = () => act(async () => enter(await rpc('z_room', { ...id(), p_stage: G.idx | 0 }), false)), join = c => need(() => act(async () => enter(await rpc('z_join', { ...id(), p_code: String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) }), false)));
  function quit() { clearInterval(tick); room?.leave(); room = null; L = null; ui.quiet = false; }
  function peers() {
    if (!room || !L) return; if (!L.racing) { if (!L.quick && room.host && room.peers.size > 1) room.send('e', { t: 'st', i: L.stage }); draw(); return; }
    const g = L.live?.grid; if (g && !g.host && room.host) { g.host = true; for (const q of G.sim.riv) if (!q.peer) q.remote = 0; }
  }
  function draw() {
    if (!L) return; const l = room?.list() || [], me = room?.me.s; $('loWho').innerHTML = [0, 1, 2, 3].map(i => { const p = l[i]; return p ? `<div class="${p.s === me ? 'me' : ''}"><i style="background:#${(p.k & 0xffffff).toString(16).padStart(6, '0')}"></i><b>${esc(p.n)}</b><span>${esc(CARS[p.c].name)}</span></div>` : '<div class="bot"><i></i><b>Boş yer</b><span>Bot doldurur</span></div>'; }).join('');
    $('loStage').textContent = `${L.stage + 1}. ${STAGES[L.stage].name}`; const h = !L.quick && room?.host && !L.t0; $('loP').style.visibility = $('loN').style.visibility = h ? '' : 'hidden'; $('loGo').style.display = h ? '' : 'none'; $('loGo').disabled = !L.ready; $('loGo').textContent = L.ready ? 'Başlat' : 'Yükleniyor'; $('loShare').style.display = L.quick ? 'none' : ''; $('loTip').textContent = L.quick ? '' : h ? 'Herkes gelince başlat.' : L.t0 ? '' : 'Odayı kuran başlatacak.';
  }
  function beat() {
    if (!L || L.racing) return; if (L.t0) { const s = (L.t0 - performance.now()) / 1000; $('loMsg').textContent = s > 0 ? `Yarış ${Math.ceil(s)} saniye sonra` : 'Aşama hazırlanıyor'; if (s <= 0 && L.ready && room?.alive) start(); }
  }
  function start() {
    const all = room.list().slice(0, 4), me = room.me.s; let mi = all.findIndex(p => p.s === me); if (mi < 0) { all.push({ ...room.me }); mi = all.length - 1; } const ps = all.filter(p => p.s !== me).slice(0, 3), nb = 7 - ps.length, host = room.host;
    const grid = { slot: mi, host, peers: ps.map(p => ({ id: p.s, slot: all.indexOf(p) })), bots: Array.from({ length: nb }, (_, i) => ({ id: -1 - i, slot: all.length + i })) }, roster = [...ps.map(p => [p.n, p.k, p.c, 1]), ...RIVALS.slice(0, nb).map(([n, c, o]) => [n, c, clamp(L.stage + o, 0, 9)])]; let acc = 0; const R = room;
    L.racing = true; L.t0 = 0; L.live = { grid, roster, hit: i => R.send('e', { t: 'hit', id: i, n: S().name }), fin: w => R.send('e', { t: 'fin', s: me, w }),
      tick(s, dt) { const hz = R.hz(); if (!hz || (acc += dt) < 1 / hz) return; acc = 0; R.send('p', { a: pack(me, { s: s.s, d: s.d, v: s.state === 'dead' ? 0 : s.v, slip: s.slip, nit: s.boost || s.mini > 0, drift: s.drift, out: 0 }, R.host ? s.riv.filter(q => !q.peer && !q.remote) : []) }); } };
    G.begin(L.live);
  }
  function pos(m) { if (!L?.racing || !G.live || G.mode === 'menu') return; for (const p of unpack(m.a)) if (p.id !== room.me.s) G.sim.remote(p); }
  function event(m) {
    if (!L || !room) return; const t = m.t;
    if (t === 'st' && !L.racing && !L.quick) { const i = clamp(m.i | 0, 0, 9); if (i !== L.stage) { L.stage = i; draw(); stageLoad(i); } }
    else if (t === 'go' && !L.racing && !L.quick) { const i = clamp(m.i | 0, 0, 9); if (i !== L.stage) { L.stage = i; stageLoad(i); } L.t0 = performance.now() + 3000; draw(); }
    else if (t === 'hit' && L.racing) { if (m.id === room.me.s) { if (G.sim.knock()) ui.toast(`${cleanName(m.n)} sana çarptı!`, 'warn'); } else { const q = G.sim.riv.find(q => q.id === m.id); if (q && !q.out) { q.out = 3.4; q.sp = 1; } } }
    else if (t === 'fin' && L.racing) { const q = G.sim.riv.find(q => q.id === m.s && q.peer), w = +m.w; if (q && w > 15 && w < 900) q.fin = w; }
  }
  // ---- canlı sonuç ----
  function result(place, time, st) {
    const i = G.idx, P = Math.round(prize(place, i) * 1.3), sum = P + st.coin * (5 + i) + Math.min(1500, Math.round(st.driftPts / 30)) + st.takedown * 60; S().cash += sum; save(); const quickly = L?.quick; $('eTitle').textContent = place === 1 ? 'Birinci oldun!' : `${place}. oldun`; $('eCash').textContent = `+${money(sum)} para`; $('eAgain').textContent = quickly ? 'Yeni yarış' : 'Odaya dön'; submit(i, time, place, true);
    const list = () => { if (now() !== 'end') return clearInterval(listT); const me = { n: S().name, fin: G.sim.wall0, s: 1e9, me: 1 }, A = [me, ...G.sim.riv.map((q, k) => ({ n: G.live?.roster[k][0], bot: !G.live?.roster[k][3], fin: q.fin, s: q.s }))].sort((a, b) => (a.fin || 1e6 - a.s) - (b.fin || 1e6 - b.s)); $('eList').innerHTML = A.map((q, k) => `<div class="${q.me ? 'me' : q.bot ? 'bot' : ''}"><i>${k + 1}</i><span>${esc(q.n)}</span><b>${q.fin ? fmt(q.fin) : 'yolda'}</b></div>`).join(''); };
    $('hud').classList.remove('on'); const go = () => { show('end'); list(); clearInterval(listT); listT = setInterval(list, 500); }; place < 4 ? chest(i, place, go) : go();
  }
  click('eAgain', () => { clearInterval(listT); if (!L || L.quick) { quit(); G.menu(); open('yaris'); quick(); } else { L.racing = false; L.live = null; G.menu(); show('lob'); peers(); draw(); } });
  click('eHome', () => { clearInterval(listT); quit(); home(); });
  click('nBack', () => { hint(''); home(); }); click('nSave', setName); $('nName').addEventListener('keydown', e => { if (e.key === 'Enter') setName(); }); for (const b of $('nTabs').children) b.onclick = () => { tab = b.dataset.t; if (tab === 'sira') bs = G.idx | 0; au.play('ui'); body(); };
  click('loBack', () => { quit(); G.menu(); open('yaris'); }); click('loShare', () => share(`${SITE}?oda=${room?.code}`, `Zirve 4810 odama gel! Kod: ${room?.code}`)); click('loGo', () => { if (!L?.ready || !room) return; room.send('e', { t: 'go', i: L.stage }); L.t0 = performance.now() + 3000; draw(); });
  const turn = d => { if (!room?.host || L.t0) return; L.stage = (L.stage + d + 10) % 10; room.send('e', { t: 'st', i: L.stage }); draw(); clearTimeout(L.lt); L.lt = setTimeout(() => L && stageLoad(L.stage), 500); L.ready = false; draw(); }; click('loP', () => turn(-1)); click('loN', () => turn(1));
  addEventListener('pagehide', () => room?.leave());

  async function forget() { if (!S().no) return; await rpc('z_forget', id()); Object.assign(S(), { no: 0, name: '', uid: '', key: '' }); save(); }
  function link() { // davet bağlantıları
    const q = new URLSearchParams(location.search), oda = q.get('oda'), h = q.get('h'), a = +q.get('a') - 1; if (!oda && !h) return; history.replaceState(null, '', location.pathname); if (oda) join(oda); else if (+h > 0 && a >= 0 && a < 10) need(() => duel(+h, a | 0));
  }
  return { open, ghost, submit, result, quit, link, forget, busy: () => !!L };
}
