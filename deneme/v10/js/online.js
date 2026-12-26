// Çevrimiçi ekranlar: takma ad, eşleşme, oda, sıralama, haftalık lig, hayalet
import { STAGES, RIVALS, MONTH, EV } from './stages.js';
import { CARS, ORDER, RANK } from './cars.js';
import { clamp } from './util.js';
import { t, ord } from './i18n.js';
import { CG, user, invite, param } from './platform.js';
import { rpc, Room, online, SITE, ERR, cleanName, pack, unpack, encGhost, decGhost } from './net.js';

export function initOnline({ $, S, save, show, now, ui, au, G, col, home, fmt, money, prize, chest, IC }) {
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), id = () => ({ p_id: S().uid, p_secret: S().key }), on = () => online && S().no, T = n => (n / 1000), err = e => ERR()[e.message] ?? t('Something went wrong. Try again.');
  let tab = 'yaris', bs = 0, room = null, L = null, tick = 0, wait = null, listT = 0; const click = (i, f) => $(i).addEventListener('click', () => { au.start(); au.play('ui'); f(); });
  const hint = (t, bad) => { $('nMsg').textContent = t || ''; $('nMsg').className = bad ? 'bad' : ''; };

  // ---- takma ad ----
  async function setName() {
    const n = $('nName').value.trim(); if (n.length < 3) return hint(ERR().ad, 1); $('nSave').disabled = true;
    try { const s = S(); if (!s.uid) { s.uid = crypto.randomUUID(); s.key = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); save(); } const r = await rpc('z_register', { ...id(), p_name: n }); s.no = r.no; s.name = r.name; save(); hint(''); const w = wait; wait = null; open(); w?.(); }
    catch (e) { if (e.message === 'kimlik') { delete S().uid; save(); } hint(err(e), 1); } $('nSave').disabled = false;
  }
  function open(t) { if (t) tab = t; show('net'); const named = !!S().no; $('nForm').style.display = named ? 'none' : ''; $('nTabs').style.display = $('nBody').style.display = named ? '' : 'none'; $('nWho').textContent = named ? S().name : ''; if (!online) { $('nForm').style.display = 'none'; return hint(ERR().kapali, 1); } if (!named) { if (CG) return auto(); return hint(''); } if (CG && user && !S().cgn) auto(); body(); }
  // CrazyGames'te takma ad sorulmaz: site adı, konuklara rastgele ad
  async function auto() { $('nForm').style.display = 'none'; hint(t('Connecting')); const n = String(user?.username || '').replace(/[^A-Za-z0-9 _.-]/g, '').slice(0, 24); $('nName').value = n.length > 2 ? n : 'Guest ' + (1000 + Math.random() * 9000 | 0); if (user) S().cgn = 1; await setName(); }
  const need = f => { if (S().no) return f(); wait = f; open(); };

  // ---- sekmeler ----
  function body() {
    hint(''); for (const b of $('nTabs').children) b.classList.toggle('on', b.dataset.t === tab); const B = $('nBody');
    if (tab === 'yaris') {
      B.innerHTML = `<div class="nq"><div><h3>${t('Live race')}</h3><p>${t('Up to 4 real players, bots fill the rest. Equal cars, double points.')}</p><button class="btn go" id="nQuick">${t('Find a race')}</button></div><div><h3>${t('With friends')}</h3><p>${t('Create a room and send the code, or type the code you got.')}</p><div class="nr"><input id="nCode" maxlength="5" placeholder="${t('CODE')}" aria-label="${t('Room code')}" autocomplete="off" autocapitalize="characters"><button class="btn dark" id="nJoin">${t('Join')}</button></div><button class="btn dark" id="nMake">${t('Create a room')}</button></div></div>`;
      $('nQuick').onclick = () => { au.start(); au.play('ui'); quick(); }; $('nMake').onclick = () => { au.play('ui'); make(); }; $('nJoin').onclick = () => { au.play('ui'); join($('nCode').value); };
    } else if (tab === 'sira') { B.innerHTML = `<div class="nst"><button class="ib" id="nP" aria-label="${t('Previous map')}">${IC.back}</button><b>${STAGES[bs].name}</b><button class="ib" id="nN" aria-label="${t('Next map')}">${IC.next}</button></div><div id="nList" class="nl"><p>${t('Loading')}</p></div>`; $('nP').onclick = () => { bs = (bs + EV - 1) % EV; body(); }; $('nN').onclick = () => { bs = (bs + 1) % EV; body(); }; board(); }
    else { B.innerHTML = `<p id="nWk"></p><div id="nList" class="nl"><p>${t('Loading')}</p></div>`; week(); }
  }
  const rowsHtml = (r, val, btn) => { const L = r.top || [], out = L.map(q => `<div class="${q.me ? 'me' : ''}"><i>${q.rk | 0}</i><span>${esc(q.name)}</span>${val(q)}${btn ? btn(q) : ''}</div>`); if (r.me && !L.some(q => q.me)) out.push(`<div class="me"><i>${r.me.rk | 0}</i><span>${esc(r.me.name)}</span>${val(r.me)}</div>`); return out.join('') || `<p>${t('Nobody here yet. Be the first!')}</p>`; };
  async function board() {
    const s = bs; try { const r = await rpc('z_board', { p_id: S().uid, p_stage: s }); if (now() !== 'net' || tab !== 'sira' || s !== bs) return; $('nList').innerHTML = rowsHtml(r, q => `<em>${esc(CARS[clamp(q.car | 0, 0, CARS.length - 1)].name)}</em><b>${fmt(T(q.time_ms))}</b>`, q => q.me ? `<button data-s="${q.no | 0}">${t('Challenge')}</button>` : q.g ? `<button data-h="${q.no | 0}">${t('Race')}</button>` : '<u></u>');
      for (const b of $('nList').querySelectorAll('[data-h]')) b.onclick = () => { au.play('ui'); duel(+b.dataset.h, s); }; for (const b of $('nList').querySelectorAll('[data-s]')) b.onclick = () => share({ h: S().no, a: s + 1 }, t('Zirve 4810, {0}: can you beat my ghost?', STAGES[s].name)); }
    catch (e) { if (tab === 'sira') $('nList').innerHTML = `<p>${err(e)}</p>`; }
  }
  async function week() {
    try { const r = await rpc('z_week', { p_id: S().uid }); if (now() !== 'net' || tab !== 'hafta') return; const h = Math.max(1, Math.round(r.ends / 3600)); let gift = ''; if (S().wk !== r.week) { if (r.last && S().wk) { const c = r.last === 1 ? 10000 : r.last <= 3 ? 6000 : r.last <= 10 ? 3000 : r.last <= 50 ? 1500 : 500; S().cash += c; gift = t('You finished {0} last week: +{1} ZC.', ord(r.last), money(c)) + ' '; au.play('win'); } S().wk = r.week; save(); }
      $('nWk').textContent = gift + (h > 48 ? t('Every race gives points, live races give double. Ends in {0} days.', Math.round(h / 24)) : t('Every race gives points, live races give double. Ends in {0} hours.', h)); $('nList').innerHTML = rowsHtml(r, q => `<em>${t('{0} races', q.races | 0)}</em><b>${q.pts | 0} ${t('pts')}</b>`); }
    catch (e) { if (tab === 'hafta') $('nList').innerHTML = `<p>${err(e)}</p>`; }
  }
  async function share(q, text) { const url = CG ? invite(q) : SITE + '?' + new URLSearchParams(q); if (!url) return; if (CG) text = ''; try { if (CG) { await navigator.clipboard.writeText(url); return say(t('Link copied')); } if (navigator.share) await navigator.share({ title: 'Zirve 4810', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); say(t('Link copied')); } } catch (e) { if (e.name !== 'AbortError') say(url); } }
  const say = t => { if (now() === 'lob') $('loMsg').textContent = t; else hint(t); };

  // ---- hayalet ----
  let gt = 0; const lkey = i => 'zirve4810h' + (i === EV ? 'e' + MONTH : i);
  async function ghost(i) {
    const k = ++gt; G.setGhost(null); $('hGh').textContent = ''; if (S().gh === 0) return; let g = null; const ch = S().chal;
    if (online && i < EV) try { g = await rpc('z_ghost', { p_id: S().uid || null, p_stage: i, p_no: ch && ch.a === i ? ch.no : null }); if (!g && ch?.a === i) g = await rpc('z_ghost', { p_id: S().uid || null, p_stage: i, p_no: null }); } catch { }
    if (!g) try { const o = JSON.parse(localStorage.getItem(lkey(i))); if (o) g = { name: t('Your best run'), car: o.c, time_ms: o.t, ghost: o.g }; } catch { }
    if (k !== gt || G.idx !== i || !g) return; const d = { name: g.name === t('Your best run') ? g.name : cleanName(g.name), car: g.car, time_ms: +g.time_ms, S: decGhost(g.ghost) }; if (d.S.length < 6) return; if (['menu'].includes(G.mode)) G.setGhost(d); $('hGh').textContent = t('Ghost: {0}, {1}', d.name, fmt(T(d.time_ms)));
  }
  const duel = (no, a) => { S().chal = { no, a }; save(); S().lig = 0; S().stage = a; save(); home(); };
  async function submit(i, tm, place, live) { // yarış bitince
    const el = $(live ? 'eNet' : 'rNet'); el.textContent = ''; const rec = [...G.sim.rec, [G.T.finish, G.sim.d, 0]], g = encGhost(rec), ms = Math.round(tm * 1000);
    try { const o = JSON.parse(localStorage.getItem(lkey(i))); if (!o || ms < o.t) localStorage.setItem(lkey(i), JSON.stringify({ c: G.ci, t: ms, g })); } catch { }
    if (S().chal?.a === i && G.ghost && ms < G.ghost.time_ms) { el.textContent = t('You beat {0}!', G.ghost.name) + ' '; delete S().chal; save(); }
    if (i === EV) return; if (!on()) { if (online) el.textContent += t('Open Online in the main menu to join the world ranking.'); return; }
    try { const r = await rpc('z_submit', { ...id(), p_stage: i, p_time: ms, p_car: G.ci, p_ghost: g, p_place: place, p_live: live }); el.textContent += t('World rank: {0}. Weekly league: +{1} points', r.rank, r.pts); } catch (e) { if (e.message !== 'hizli') el.textContent += err(e); }
  }

  // ---- oda ----
  const meta = s => ({ s, n: S().name, c: S().car, k: col(S().car) });
  async function enter(r, quickly) {
    room?.leave(); L = { quick: quickly, stage: clamp(r.stage | 0, 0, EV - 1), t0: quickly ? performance.now() + Math.max(3500, r.ms) : 0, ready: false, racing: false }; ui.quiet = true; $('loMsg').textContent = t('Connecting'); $('loCode').textContent = quickly ? t('Quick match') : r.code; show('lob'); draw();
    const R = room = new Room(r.code, meta(r.seat), { p: pos, e: event, peers }); clearInterval(tick); tick = setInterval(beat, 200); const ld = stageLoad(L.stage);
    try { await R.join(); if (room !== R) return R.leave(); if (!quickly && R.peers.size > 4) throw new Error('dolu'); $('loMsg').textContent = ''; } catch (e) { if (room === R) { quit(); open('yaris'); hint(err(e), 1); } return; } await ld;
  }
  async function stageLoad(i) { L.ready = false; const me = L; if (G.idx !== i || !G.world) { await G.load(i, S().car); } if (L !== me || L.stage !== i) return; G.setCar(S().car, col(S().car)); if (G.mode !== 'menu') G.menu(); L.ready = true; draw(); }
  const act = async f => { hint(t('Please wait')); try { await f(); } catch (e) { hint(err(e), 1); if (e.message === 'kimlik') { S().no = 0; save(); open(); } } };
  const quick = () => act(async () => enter(await rpc('z_match', id()), true)), make = () => act(async () => enter(await rpc('z_room', { ...id(), p_stage: Math.min(EV - 1, G.idx | 0) }), false)), join = c => need(() => act(async () => enter(await rpc('z_join', { ...id(), p_code: String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) }), false)));
  function quit() { clearInterval(tick); room?.leave(); room = null; L = null; ui.quiet = false; }
  function peers() {
    if (!room || !L) return; if (!L.racing) { if (!L.quick && room.host && room.peers.size > 1) room.send('e', { t: 'st', i: L.stage }); draw(); return; }
    const g = L.live?.grid; if (g && !g.host && room.host) { g.host = true; for (const q of G.sim.riv) if (!q.peer) q.remote = 0; }
  }
  function draw() {
    if (!L) return; const l = room?.list() || [], me = room?.me.s; $('loWho').innerHTML = [0, 1, 2, 3].map(i => { const p = l[i]; return p ? `<div class="${p.s === me ? 'me' : ''}"><i style="background:#${(p.k & 0xffffff).toString(16).padStart(6, '0')}"></i><b>${esc(p.n)}</b><span>${esc(CARS[Math.min(p.c, CARS.length - 1)].name)}</span></div>` : `<div class="bot"><i></i><b>${t('Empty')}</b><span>${t('A bot will fill in')}</span></div>`; }).join('');
    $('loStage').textContent = STAGES[L.stage].name; const h = !L.quick && room?.host && !L.t0; $('loP').style.visibility = $('loN').style.visibility = h ? '' : 'hidden'; $('loGo').style.display = h ? '' : 'none'; $('loGo').disabled = !L.ready; $('loGo').textContent = L.ready ? t('Start') : t('Loading'); $('loShare').style.display = L.quick ? 'none' : ''; $('loTip').textContent = L.quick ? '' : h ? t('Start when everyone is here.') : L.t0 ? '' : t('The host will start the race.');
  }
  function beat() {
    if (!L || L.racing) return; if (L.t0) { const s = (L.t0 - performance.now()) / 1000; $('loMsg').textContent = s > 0 ? t('Race starts in {0} s', Math.ceil(s)) : t('Preparing the map'); if (s <= 0 && L.ready && room?.alive) start(); }
  }
  function start() {
    const all = room.list().slice(0, 4), me = room.me.s; let mi = all.findIndex(p => p.s === me); if (mi < 0) { all.push({ ...room.me }); mi = all.length - 1; } const ps = all.filter(p => p.s !== me).slice(0, 3), nb = 7 - ps.length, host = room.host;
    const grid = { slot: mi, host, peers: ps.map(p => ({ id: p.s, slot: all.indexOf(p) })), bots: Array.from({ length: nb }, (_, i) => ({ id: -1 - i, slot: all.length + i })) }, roster = [...ps.map(p => [p.n, p.k, Math.min(p.c, CARS.length - 1), 1]), ...RIVALS.slice(0, nb).map(([n, c, o]) => [n, c, ORDER[clamp(RANK[5] + o, 0, ORDER.length - 1)]])]; let acc = 0; const R = room;
    L.racing = true; L.t0 = 0; L.live = { grid, roster, hit: i => R.send('e', { t: 'hit', id: i, n: S().name }), fin: w => R.send('e', { t: 'fin', s: me, w }),
      tick(s, dt) { const hz = R.hz(); if (!hz || (acc += dt) < 1 / hz) return; acc = 0; R.send('p', { a: pack(me, { s: s.s, d: s.d, v: s.state === 'dead' ? 0 : s.v, slip: s.slip, nit: s.boost || s.mini > 0, drift: s.drift, out: 0 }, R.host ? s.riv.filter(q => !q.peer && !q.remote) : []) }); } };
    G.begin(L.live);
  }
  function pos(m) { if (!L?.racing || !G.live || G.mode === 'menu') return; for (const p of unpack(m.a)) if (p.id !== room.me.s) G.sim.remote(p); }
  function event(m) {
    if (!L || !room) return; const ty = m.t;
    if (ty === 'st' && !L.racing && !L.quick) { const i = clamp(m.i | 0, 0, EV - 1); if (i !== L.stage) { L.stage = i; draw(); stageLoad(i); } }
    else if (ty === 'go' && !L.racing && !L.quick) { const i = clamp(m.i | 0, 0, EV - 1); if (i !== L.stage) { L.stage = i; stageLoad(i); } L.t0 = performance.now() + 3000; draw(); }
    else if (ty === 'hit' && L.racing) { if (m.id === room.me.s) { if (G.sim.knock()) ui.toast(t('{0} hit you!', cleanName(m.n)), 'warn'); } else { const q = G.sim.riv.find(q => q.id === m.id); if (q && !q.out) { q.out = 3.4; q.sp = 1; } } }
    else if (ty === 'fin' && L.racing) { const q = G.sim.riv.find(q => q.id === m.s && q.peer), w = +m.w; if (q && w > 15 && w < 900) q.fin = w; }
  }
  // ---- canlı sonuç ----
  function result(place, time, st) {
    const i = G.idx, P = Math.round(prize(place, i) * 1.3), sum = P + st.coin * (5 + i) + Math.min(1500, Math.round(st.driftPts / 30)) + st.takedown * 60; S().cash += sum; const pg = ui.prog?.(place, st, true) || ''; save(); const quickly = L?.quick; $('eTitle').textContent = place === 1 ? t('You won!') : t('You finished {0}', ord(place)); $('eCash').textContent = t('+{0} ZC', money(sum)) + '. ' + pg; $('eAgain').textContent = quickly ? t('New race') : t('Back to the room'); submit(i, time, place, true);
    const list = () => { if (now() !== 'end') return clearInterval(listT); const me = { n: S().name, fin: G.sim.wall0, s: 1e9, me: 1 }, A = [me, ...G.sim.riv.map((q, k) => ({ n: G.live?.roster[k][0], bot: !G.live?.roster[k][3], fin: q.fin, s: q.s }))].sort((a, b) => (a.fin || 1e6 - a.s) - (b.fin || 1e6 - b.s)); $('eList').innerHTML = A.map((q, k) => `<div class="${q.me ? 'me' : q.bot ? 'bot' : ''}"><i>${k + 1}</i><span>${esc(q.n)}</span><b>${q.fin ? fmt(q.fin) : t('racing')}</b></div>`).join(''); };
    $('hud').classList.remove('on'); const go = () => { show('end'); list(); clearInterval(listT); listT = setInterval(list, 500); }; place < 4 ? chest(i, place, go) : go();
  }
  click('eAgain', () => { clearInterval(listT); if (!L || L.quick) { quit(); G.menu(); open('yaris'); quick(); } else { L.racing = false; L.live = null; G.menu(); show('lob'); peers(); draw(); } });
  click('eHome', () => { clearInterval(listT); quit(); home(); });
  click('nBack', () => { hint(''); home(); }); click('nSave', setName); $('nName').addEventListener('keydown', e => { if (e.key === 'Enter') setName(); }); for (const b of $('nTabs').children) b.onclick = () => { tab = b.dataset.t; if (tab === 'sira') bs = Math.min(EV - 1, G.idx | 0); au.play('ui'); body(); };
  click('loBack', () => { quit(); G.menu(); open('yaris'); }); click('loShare', () => share({ oda: room?.code }, t('Join my Zirve 4810 room! Code: {0}', room?.code))); click('loGo', () => { if (!L?.ready || !room) return; room.send('e', { t: 'go', i: L.stage }); L.t0 = performance.now() + 3000; draw(); });
  const turn = d => { if (!room?.host || L.t0) return; L.stage = (L.stage + d + EV) % EV; room.send('e', { t: 'st', i: L.stage }); draw(); clearTimeout(L.lt); L.lt = setTimeout(() => L && stageLoad(L.stage), 500); L.ready = false; draw(); }; click('loP', () => turn(-1)); click('loN', () => turn(1));
  addEventListener('pagehide', () => room?.leave());

  async function forget() { if (!S().no) return; await rpc('z_forget', id()); Object.assign(S(), { no: 0, name: '', uid: '', key: '' }); save(); }
  function link() { // davet bağlantıları
    const u = new URLSearchParams(location.search), q = { get: k => param(k) ?? u.get(k) }, oda = q.get('oda'), h = q.get('h'), a = +q.get('a') - 1; if (!oda && !h) return; history.replaceState(null, '', location.pathname); if (oda) join(oda); else if (+h > 0 && a >= 0 && a < EV) need(() => duel(+h, a | 0));
  }
  return { need, open, ghost, submit, result, quit, link, forget, busy: () => !!L };
}
