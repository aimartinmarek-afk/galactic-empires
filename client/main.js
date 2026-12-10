// Menu, lobby, síť, hlavní smyčka.
import { RACES, RACE_LIST, BIOMES, BIOME_LIST, PLAYER_COLORS } from '../shared/data.js';
import { S, startLocal, stopAll, initWorld, applySnapshot, saveGame, loadSave, sendCmd, teamColor } from './state.js';
import { initRender, frame, R } from './render.js';
import { buildHUD, initInput, camUpdate, refreshHUD, drawMinimap, H, toast, chatLine, setChatHandler, showGameOver, closeModals, renderModal, resetIcons } from './ui.js';
import { t, L, setLang } from './i18n.js';
import { Audio } from './audio.js';

const $ = id => document.getElementById(id);
const menu = $('menu');
let net = { ws: null, token: localStorage.getItem('ge_token') || '', name: localStorage.getItem('ge_name') || 'Commander', room: null, rooms: [], pid: -1 };
let cfg = { race: 'terran', biome: 'green', ais: [{ race: 'xeno', diff: 'normal', biome: 'lava' }], start: 'normal', speed: 1, seed: (Math.random() * 99999) | 0 };
let inGame = false, paused = false;

initRender($('game')); buildHUD(); initInput();
setChatHandler(txt => { if (S.mode === 'net') { net.ws.send(JSON.stringify({ t: 'chat', text: txt, team: txt.startsWith('/t ') ? true : false })); } else chatLine(S.info.players[S.pid].name, txt, S.info.players[S.pid].color); });
H.menuCb = a => { if (a === 'pause') { if (menu.classList.contains('overlay')) { menu.classList.remove('open', 'overlay'); menu.innerHTML = ''; S.paused = false; } else showPause(); } else if (a === 'quit') quitToMenu(); };

// ---------------------------------------------------------------- pomocné UI
const raceCard = (r, sel, attr) => { const R_ = RACES[r], l = L.lang === 'en' ? 1 : 0; return `<div class="rcard ${sel ? 'on' : ''}" ${attr}="${r}" style="--c:${R_.pal.accent}"><h4>${R_.n[l]}</h4><p>${R_.d[l]}</p><small>＋ ${R_.adv[l]}<br>－ ${R_.dis[l]}</small></div>`; };
const biomeOpts = sel => BIOME_LIST.map(b => `<option value="${b}" ${sel === b ? 'selected' : ''}>${BIOMES[b].n[L.lang === 'en' ? 1 : 0]}</option>`).join('');
function show(html) { menu.classList.add('open'); menu.innerHTML = `<div class="mpanel">${html}</div>`; document.body.classList.add('inmenu'); }
function hideMenu() { menu.classList.remove('open'); menu.innerHTML = ''; document.body.classList.remove('inmenu'); }

// ---------------------------------------------------------------- hlavní menu
function mainMenu() {
  inGame = false; document.body.classList.remove('ingame'); stopAll();
  show(`<h1 class="logo">GALACTIC<br>EMPIRES</h1><p class="sub">${t('sub')}</p>
  <button class="big" id="mSingle">${t('single')}</button><button class="big" id="mMulti">${t('multi')}</button>${loadSave() ? `<button class="big" id="mLoad">${t('load')}</button>` : ''}<button class="big" id="mSet">${t('settings')}</button>
  <p class="foot">${t('hint')}</p>`);
  $('mSingle').onclick = singleMenu; $('mMulti').onclick = multiMenu; $('mSet').onclick = () => settingsMenu(mainMenu); if ($('mLoad')) $('mLoad').onclick = () => { Audio.init(); startFromSave(); };
}
function settingsMenu(back) {
  show(`<h2>${t('settings')}</h2><label>${t('language')} <select id="sLang"><option value="cs" ${L.lang === 'cs' ? 'selected' : ''}>Čeština</option><option value="en" ${L.lang === 'en' ? 'selected' : ''}>English</option></select></label>
  <label>${t('volume')} <input type="range" id="sVol" min="0" max="1" step=".05" value="${Audio.vol}"></label><label>${t('music')} <input type="range" id="sMus" min="0" max="1" step=".05" value="${Audio.mus}"></label>
  <button class="big" id="sFull">${t('fullscreen')}</button><button class="big" id="sBack">${t('back')}</button>`);
  $('sLang').onchange = e => { setLang(e.target.value); buildHUD(); settingsMenu(back); }; $('sVol').oninput = e => { Audio.init(); Audio.setVol(+e.target.value); }; $('sMus').oninput = e => { Audio.init(); Audio.setMus(+e.target.value); };
  $('sFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }; $('sBack').onclick = back;
}
// ---------------------------------------------------------------- singleplayer
function singleMenu() {
  const l = L.lang === 'en' ? 1 : 0;
  const draw = () => {
    show(`<h2>${t('single')}</h2><div class="cols"><div><h3>${t('race')}</h3><div class="rcards">${RACE_LIST.map(r => raceCard(r, cfg.race === r, 'data-r')).join('')}</div>
    <h3>${t('planet')}</h3><select id="cBiome">${biomeOpts(cfg.biome)}</select></div>
    <div><h3>${t('opponents')}</h3><div id="ais">${cfg.ais.map((a, i) => `<div class="airow"><select data-ar="${i}">${RACE_LIST.map(r => `<option value="${r}" ${a.race === r ? 'selected' : ''}>${RACES[r].n[l]}</option>`).join('')}</select><select data-ab="${i}">${biomeOpts(a.biome)}</select><select data-ad="${i}">${['easy', 'normal', 'hard'].map(d => `<option value="${d}" ${a.diff === d ? 'selected' : ''}>${t(d)}</option>`).join('')}</select><button class="x" data-rm="${i}">✕</button></div>`).join('')}</div>
    <button class="sm" id="addAi" ${cfg.ais.length >= 7 ? 'disabled' : ''}>＋ ${t('addai')}</button>
    <label>${t('startMode')} <select id="cStart">${['normal', 'rich', 'sandbox'].map(s => `<option value="${s}" ${cfg.start === s ? 'selected' : ''}>${t('preset_' + s)}</option>`).join('')}</select></label>
    <label>${t('speed')} <select id="cSpeed">${[1, 2, 3].map(s => `<option value="${s}" ${cfg.speed === s ? 'selected' : ''}>×${s}</option>`).join('')}</select></label></div></div>
    <button class="big" id="cGo">${t('start')}</button><button class="big sec" id="cBack">${t('back')}</button>`);
    document.querySelectorAll('[data-r]').forEach(c => c.onclick = () => { cfg.race = c.dataset.r; draw(); });
    $('cBiome').onchange = e => cfg.biome = e.target.value; $('cStart').onchange = e => cfg.start = e.target.value; $('cSpeed').onchange = e => cfg.speed = +e.target.value;
    document.querySelectorAll('[data-ar]').forEach(s => s.onchange = () => cfg.ais[+s.dataset.ar].race = s.value); document.querySelectorAll('[data-ab]').forEach(s => s.onchange = () => cfg.ais[+s.dataset.ab].biome = s.value); document.querySelectorAll('[data-ad]').forEach(s => s.onchange = () => cfg.ais[+s.dataset.ad].diff = s.value);
    document.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (cfg.ais.length > 1) { cfg.ais.splice(+b.dataset.rm, 1); draw(); } });
    $('addAi').onclick = () => { cfg.ais.push({ race: RACE_LIST[(cfg.ais.length + 1) % RACE_LIST.length], diff: 'normal', biome: BIOME_LIST[(cfg.ais.length * 3 + 1) % 10] }); draw(); };
    $('cBack').onclick = mainMenu; $('cGo').onclick = () => { Audio.init(); startSingle(); };
  };
  draw();
}
function startSingle() {
  const players = [{ name: net.name, race: cfg.race, color: 0, team: 0, biome: cfg.biome }, ...cfg.ais.map((a, i) => ({ name: 'AI ' + (i + 1) + ' (' + RACES[a.race].n[L.lang === 'en' ? 1 : 0] + ')', race: a.race, color: i + 1, team: i + 1, ai: a.diff, biome: a.biome }))];
  startLocal({ v: 2, fun: 1, seed: (Math.random() * 1e6) | 0, players, start: cfg.start, speed: 1 }); S.speed = cfg.speed; beginGame();
}
function startFromSave() { const sv = loadSave(); if (!sv) return toast(t('nosave')); show(`<h2>${t('load')}</h2><p class="sub">… ${Math.round(sv.tick / 20)}s</p>`); setTimeout(() => { startLocal(sv.setup, { tick: sv.tick, log: sv.log }); beginGame(); toast(t('loaded'), 'ok'); }, 60); }
function beginGame() { resetIcons(); hideMenu(); buildHUD(); document.body.classList.add('ingame'); inGame = true; paused = false; S.paused = false; S.overShown = false; closeModals(); const mc = $('mclose'); if (mc) mc.style.display = ''; refreshHUD(true); toast(t('hint')); }
function quitToMenu() { stopAll(); if (net.ws && net.room) { net.ws.send(JSON.stringify({ t: 'leave' })); net.room = null; } S.info = null; mainMenu(); }
function showPause() {
  if (!inGame) return; S.paused = S.mode === 'local'; menu.classList.add('open', 'overlay'); menu.innerHTML = `<div class="mpanel small"><h2>${t('title')}</h2><button class="big" id="pRes">${t('resume')}</button>${S.mode === 'local' ? `<button class="big" id="pSave">${t('save')}</button>` : ''}<button class="big" id="pSet">${t('settings')}</button><button class="big" id="pSur">${t('surrender')}</button><button class="big sec" id="pQuit">${t('quit')}</button></div>`;
  const close = () => { menu.classList.remove('open', 'overlay'); menu.innerHTML = ''; S.paused = false; };
  $('pRes').onclick = close; if ($('pSave')) $('pSave').onclick = () => { saveGame(); toast(t('saved'), 'ok'); close(); }; $('pSet').onclick = () => settingsMenu(() => { close(); showPause(); }); $('pSur').onclick = () => { sendCmd({ c: 'surrender' }); close(); }; $('pQuit').onclick = () => { close(); quitToMenu(); };
}
// ---------------------------------------------------------------- multiplayer
function connect(cb) {
  if (net.ws && net.ws.readyState === 1) return cb && cb();
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); net.ws = ws; S.ws = ws;
  ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', name: net.name, token: net.token })); cb && cb(); };
  ws.onclose = () => { if (inGame && S.mode === 'net') { toast('⚠ Disconnected – reconnecting…', 'err'); setTimeout(() => connect(), 1500); } };
  ws.onmessage = ev => { try { onNet(JSON.parse(ev.data)); } catch (e) { console.error('[GE net]', e); (window.__geErrs = window.__geErrs || []).push('net: ' + e.message); } };
}
function onNet(m) {
  switch (m.t) {
    case 'welcome': net.token = m.token; localStorage.setItem('ge_token', m.token); break;
    case 'rooms': net.rooms = m.list; if (!inGame && !net.room && menu.dataset.screen === 'rooms') fillRooms(); break;
    case 'lobby': net.room = m.room; if (!inGame) lobbyMenu(); break;
    case 'error': toast({ badpw: 'Wrong password', full: 'Room full', started: 'Game already started' }[m.m] || m.m, 'err'); break;
    case 'start': stopLoopSingle(); S.mode = 'net'; S.ws = net.ws; initWorld(m.info, m.pid); net.room = net.room || {}; beginGame(); break;
    case 'snap': if (S.info) { applySnapshot(m.s); } break;
    case 'chat': { const lg = $('lcLog'); if (lg && !inGame) { const d = document.createElement('div'); d.textContent = (m.sys ? '' : m.from + ': ') + m.text; lg.appendChild(d); lg.scrollTop = 9999; } else chatLine(m.from, m.text, m.color, m.sys); break; }
    case 'closed': net.room = null; if (inGame) quitToMenu(); else roomsMenu(); break;
  }
}
function stopLoopSingle() { }
function multiMenu() {
  show(`<h2>${t('multi')}</h2><label>${t('name')} <input id="nName" value="${net.name}" maxlength="20"></label><p class="sub">${location.host || 'localhost'}</p><button class="big" id="nGo">${t('connect')}</button><button class="big sec" id="nBack">${t('back')}</button>`);
  $('nBack').onclick = mainMenu; $('nGo').onclick = () => { net.name = $('nName').value || 'Commander'; localStorage.setItem('ge_name', net.name); Audio.init(); connect(roomsMenu); };
}
function fillRooms() {
  const box = $('roomList'); if (!box) return;
  box.innerHTML = net.rooms.length ? net.rooms.map(r => `<div class="room"><b>${r.name.replace(/</g, '&lt;')}</b> ${r.priv ? '🔒' : ''}<span>${r.players}/${r.max}${r.started ? ' ▶' : ''}</span><button class="sm" data-j="${r.id}" ${r.started ? 'disabled' : ''}>${t('join')}</button></div>`).join('') : '<p class="sub">–</p>';
  box.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { const r = net.rooms.find(x => x.id === +b.dataset.j); let pw = ''; if (r && r.priv) pw = prompt('Password') || ''; net.ws.send(JSON.stringify({ t: 'join', id: +b.dataset.j, pw })); });
}
function roomsMenu() {
  show(`<h2>${t('rooms')}</h2><div class="rooms" id="roomList"></div>
  <div class="airow"><input id="rName" placeholder="${t('create')}" value="${net.name.replace(/"/g, '')}'s game"><input id="rPw" placeholder="${t('priv')}"><button class="sm" id="rCreate">${t('create')}</button></div><button class="big sec" id="rBack">${t('back')}</button>`);
  menu.dataset.screen = 'rooms'; fillRooms();
  $('rBack').onclick = () => { menu.dataset.screen = ''; if (net.ws) { try { net.ws.onclose = null; net.ws.close(); } catch { } net.ws = null; } mainMenu(); };
  $('rCreate').onclick = () => { net.ws.send(JSON.stringify({ t: 'create', name: $('rName').value, pw: $('rPw').value, max: 8 })); };
}
function lobbyMenu() {
  menu.dataset.screen = 'lobby'; const r = net.room, l = L.lang === 'en' ? 1 : 0, mei = r.slots.findIndex(s => s.name === net.name && !s.ai), host = r.host === mei;
  const me = r.slots[mei] || {};
  show(`<h2>${t('lobby')}: ${r.name}</h2><div class="slots">${r.slots.map((s, i) => `<div class="slot"><i class="own" style="background:${PLAYER_COLORS[s.color]}"></i><b>${s.name}</b>${i === r.host ? ' 👑' : ''}
    <select data-sr="${i}" ${(i === mei || (host && s.ai)) ? '' : 'disabled'}>${RACE_LIST.map(x => `<option value="${x}" ${s.race === x ? 'selected' : ''}>${RACES[x].n[l]}</option>`).join('')}</select>
    <select data-sb="${i}" ${(i === mei || (host && s.ai)) ? '' : 'disabled'}>${biomeOpts(s.biome)}</select>
    <select data-st="${i}" ${(i === mei || (host && s.ai)) ? '' : 'disabled'}>${Array.from({ length: 16 }, (_, k) => `<option value="${k}" ${s.team === k ? 'selected' : ''}>${t('team')} ${k + 1}</option>`).join('')}</select>
    <select data-sc="${i}" ${(i === mei || (host && s.ai)) ? '' : 'disabled'}>${PLAYER_COLORS.map((c, k) => `<option value="${k}" ${s.color === k ? 'selected' : ''}>■ ${k + 1}</option>`).join('')}</select>
    ${s.ai ? `<select data-sd="${i}" ${host ? '' : 'disabled'}>${['easy', 'normal', 'hard'].map(d => `<option value="${d}" ${s.ai === d ? 'selected' : ''}>${t(d)}</option>`).join('')}</select>` : ''}${host && i !== mei ? `<button class="x" data-k="${i}">✕</button>` : ''}</div>`).join('')}</div>
  ${host ? `<div class="airow"><button class="sm" id="lAi">＋ ${t('addai')}</button><label>${t('startMode')} <select id="lStart">${['normal', 'rich', 'sandbox'].map(s => `<option value="${s}" ${r.settings.start === s ? 'selected' : ''}>${t('preset_' + s)}</option>`).join('')}</select></label><label>${t('speed')} <select id="lSpeed">${[1, 2, 3].map(s => `<option value="${s}" ${r.settings.speed === s ? 'selected' : ''}>×${s}</option>`).join('')}</select></label><label>${t('neutral')} <select id="lNeu">${[2, 3, 4, 5, 6, 8].map(s => `<option value="${s}" ${r.settings.neutral === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>` : ''}
  <div class="lchat"><div id="lcLog"></div><input id="lcIn" placeholder="${t('chat')}"></div>
  ${host ? `<button class="big" id="lStartBtn">${t('ready')}</button>` : ''}<button class="big sec" id="lLeave">${t('leave')}</button>`);
  const send = o => net.ws.send(JSON.stringify(o));
  document.querySelectorAll('[data-sr]').forEach(s => s.onchange = () => send({ t: 'slot', i: +s.dataset.sr, race: s.value })); document.querySelectorAll('[data-sb]').forEach(s => s.onchange = () => send({ t: 'slot', i: +s.dataset.sb, biome: s.value }));
  document.querySelectorAll('[data-st]').forEach(s => s.onchange = () => send({ t: 'slot', i: +s.dataset.st, team: +s.value })); document.querySelectorAll('[data-sc]').forEach(s => s.onchange = () => send({ t: 'slot', i: +s.dataset.sc, color: +s.value })); document.querySelectorAll('[data-sd]').forEach(s => s.onchange = () => send({ t: 'slot', i: +s.dataset.sd, ai: s.value }));
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => send({ t: 'kick', i: +b.dataset.k }));
  if (host) { $('lAi').onclick = () => send({ t: 'addai' }); $('lStart').onchange = e => send({ t: 'settings', start: e.target.value }); $('lSpeed').onchange = e => send({ t: 'settings', speed: +e.target.value }); $('lNeu').onchange = e => send({ t: 'settings', neutral: +e.target.value }); $('lStartBtn').onclick = () => send({ t: 'start' }); }
  $('lLeave').onclick = () => { send({ t: 'leave' }); net.room = null; roomsMenu(); }; $('lcIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.value) { send({ t: 'chat', text: e.target.value }); e.target.value = ''; } };
}
// ---------------------------------------------------------------- smyčka
let last = performance.now(), lastMM = 0;
const errCount = {};
function guard(name, f) { try { f(); } catch (e) { const k = name + e.message; errCount[k] = (errCount[k] || 0) + 1; if (errCount[k] <= 3) { console.error('[GE ' + name + ']', e); window.__geErrs = (window.__geErrs || []); window.__geErrs.push(name + ': ' + e.message + ' @ ' + ((e.stack || '').split('\n')[1] || '').trim()); } if (errCount[k] === 1 && name !== 'hud') toast('⚠ ' + name + ': ' + e.message, 'err'); } }
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!(inGame && S.info)) return;
  guard('cam', () => camUpdate(dt)); guard('render', () => frame(dt)); guard('hud', () => refreshHUD());
  if (now - lastMM > 90) { lastMM = now; guard('minimap', drawMinimap); }
  guard('modal', () => { if (H.modal === 'planets' || H.modal === 'dipl') { if (now - (H.lastModal || 0) > 700) { renderModal(); H.lastModal = now; } } });
  guard('over', () => {
    if (S.over && !S.overShown) { S.overShown = true; const win = S.snap.alive[S.pid] && S.over.team === S.info.players[S.pid].team; showGameOver(win); }
    if (S.snap && !S.snap.alive[S.pid] && !S.overShown && !S.deadShown) { S.deadShown = true; toast(t('defeat'), 'err'); }
  });
}
window.addEventListener('contextmenu', e => e.preventDefault());
window.GE = { S, R, sendCmd }; // pro ladění
requestAnimationFrame(loop);
mainMenu();
