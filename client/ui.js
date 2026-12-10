// HUD, ovládání myší a klávesnicí, příkazová karta, minimapa, panely (technologie, planety/flotily, diplomacie).
import { TILE, DEFS, TYPE_LIST, TYPE_IDX, TECHS, RACES, BIOMES, RES, RES_COLORS, PLAYER_COLORS } from '../shared/data.js';
import { S, camFor, defOf, me, isAlly, isEnemy, sendCmd, selEnts, ownCountOn, orbitShips, teamColor } from './state.js';
import { R, toWorld, toScreen, clampCam } from './render.js';
import { bakedUnit } from './sprites_units.js';
import { buildingArt, unitArt, onSpritesReady } from './pixel/game.js';
import { biomeAtlas } from './sprites_world.js';
import { newCanvas } from './px.js';
import { t, L } from './i18n.js';
import { Audio } from './audio.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const H = { menuCb: null, cardMenu: 'main', lastCard: '', toasts: [], keys: {}, lastClick: 0, mmCache: {} };
const nm = d => d.n[L.lang === 'en' ? 1 : 0];
const fmt = n => Math.floor(n).toLocaleString('en').replace(/,/g, ' ');

// ---------------------------------------------------------------- ikony
const icons = new Map();
function iconFor(key, size = 44) {
  const k = key + size; let c = icons.get(k); if (c) return c;
  const d = DEFS[key], cv = newCanvas(size, size), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; const team = teamColor(S.pid);
  const src = d.k === 'b' ? buildingArt(key, team).cv : d.k === 'u' ? unitArt(key, team, d.race === 'terran' ? 0 : .8, d.race === 'terran' ? 0 : .8, 0).cv : bakedUnit(key, team, 'body', 0, 0);
  if (src) { const sc = Math.min(size / src.width, size / src.height, 3); const w = src.width * sc, h = src.height * sc; g.imageSmoothingEnabled = sc < 1; g.imageSmoothingQuality = 'high'; g.drawImage(src, (size - w) / 2, (size - h) / 2, w, h); }
  icons.set(k, cv); return cv;
}
export function resetIcons() { icons.clear(); }
onSpritesReady(() => { icons.clear(); H.lastCard = ''; });

// ---------------------------------------------------------------- toasty
export function toast(msg, kind = '') { const box = $('toasts'); const d = el('div', 'toast ' + kind, msg); box.appendChild(d); setTimeout(() => d.classList.add('out'), 3800); setTimeout(() => d.remove(), 4400); while (box.children.length > 6) box.firstChild.remove(); }
export function chatLine(from, text, color, sys) { S.chat.push({ from, text, color, sys }); const log = $('chatlog'); const d = el('div', 'cl' + (sys ? ' sys' : '')); d.innerHTML = (from && !sys ? `<b style="color:${color != null ? PLAYER_COLORS[color % 16] : '#fff'}">${from}:</b> ` : '') + text.replace(/</g, '&lt;'); log.appendChild(d); log.scrollTop = 9999; setTimeout(() => d.classList.add('old'), 9000); while (log.children.length > 40) log.firstChild.remove(); }

// ---------------------------------------------------------------- pick
function pickAt(sx, sy, filter) {
  const w = toWorld(sx, sy); let best = null, bs = 1e9;
  for (const e of S.ents.values()) {
    if (e.layer !== S.view) continue; const d = e.def; let sc = null;
    if (d.k === 'u') { const dd = Math.hypot(e.rx - w.x, e.ry - w.y - (d.fly ? -18 : 0)); if (dd < d.r + 5) sc = dd; }
    else if (d.k === 's') { const lim = S.view === -1 ? d.size * .5 : 40, dd = Math.hypot(e.rx - w.x, e.ry - w.y); if (dd < lim) sc = dd - 5; }
    else if (d.k === 'b') { const hg = { hq: 30, housing: 20, power: 24, depot: 16, barracks: 20, factory: 26, lab: 22, spaceport: 22, turret: 12, radar: 14, orbital: 30 }[d.role] || 18; if (w.x > e.x - d.w * 16 && w.x < e.x + d.w * 16 && w.y > e.y - d.h * 16 - hg && w.y < e.y + d.h * 16) sc = 60; }
    else if (d.k === 'n') { const dd = Math.hypot(e.x - w.x, e.y - 8 - w.y); if (dd < 24) sc = 90 + dd; }
    if (sc !== null && (!filter || filter(e)) && sc < bs) { bs = sc; best = e; }
  }
  return best;
}
function planetAt(sx, sy) { const w = toWorld(sx, sy); for (const p of S.planets) if (Math.hypot(p.x - w.x, p.y - w.y) < p.r + 8) return p; return null; }

// ---------------------------------------------------------------- výběr
export function select(ids, add) { S.sel = add ? [...new Set([...S.sel, ...ids])] : ids; H.cardMenu = 'main'; refreshHUD(true); if (ids.length) { const e = S.ents.get(ids[0]); if (e) Audio.fx('ack', e.def.race); } }
function boxSelect(x0, y0, x1, y1, add) {
  const a = toWorld(Math.min(x0, x1), Math.min(y0, y1)), b = toWorld(Math.max(x0, x1), Math.max(y0, y1)); const pick = [];
  for (const e of S.ents.values()) { if (e.layer !== S.view || e.owner !== S.pid) continue; const d = e.def; if (d.k === 'n') continue; if (e.rx > a.x && e.rx < b.x && e.ry > a.y && e.ry < b.y) pick.push(e); }
  const units = pick.filter(e => e.def.k !== 'b'); const arr = units.length ? units : pick.slice(0, 1);
  select(arr.map(e => e.id), add);
}
function selectSameType(e) { const ids = []; const tl = e.owner; for (const o of S.ents.values()) if (o.owner === tl && o.ti === e.ti && o.layer === e.layer) { const s = toScreen(o.rx, o.ry); if (s.x > 0 && s.x < R.W && s.y > 0 && s.y < R.H) ids.push(o.id); } select(ids, false); }

// ---------------------------------------------------------------- příkazy z myši
function worldPos(sx, sy) { return toWorld(sx, sy); }
function issueRight(sx, sy, amove) {
  const sel = selEnts(); if (!sel.length) return; const w = worldPos(sx, sy);
  const target = pickAt(sx, sy, e => e.def.k !== undefined);
  const bld = sel.filter(e => e.def.k === 'b'), ground = sel.filter(e => e.def.k === 'u'), space = sel.filter(e => e.def.k === 's' && e.layer === -1), landed = sel.filter(e => e.def.k === 's' && e.layer >= 0);
  let did = false;
  if (S.view === -1) {
    const pl = planetAt(sx, sy);
    if (space.length) {
      const landers = space.filter(e => e.def.canLand), others = space.filter(e => !e.def.canLand);
      if (target && target.def.k === 's' && isEnemy(target.owner)) { sendCmd({ c: 'attack', ids: space.map(e => e.id), tid: target.id }); did = true; }
      else if (pl) {
        if (landers.length) sendCmd({ c: 'land', ids: landers.map(e => e.id), p: pl.id }); // přistání s vyložením
        if (others.length) { const a = Math.atan2(others[0].y - pl.y, others[0].x - pl.x); sendCmd({ c: 'move', ids: others.map(e => e.id), x: pl.x + Math.cos(a) * (pl.r + 140), y: pl.y + Math.sin(a) * (pl.r + 140), mode: 'amove' }); }
        did = true; flashPing(w.x, w.y); toast((L.lang === 'en' ? 'Heading to ' : 'Směr ') + pl.name);
      } else { sendCmd({ c: 'move', ids: space.map(e => e.id), x: w.x, y: w.y, mode: amove ? 'amove' : 'move' }); did = true; }
    }
  } else {
    // oběžná dráha → přistání na povrch / bombardování
    if (space.length) {
      if (target && isEnemy(target.owner) && target.def.k !== 'n') { sendCmd({ c: 'attack', ids: space.map(e => e.id), tid: target.id }); did = true; }
      else { const landers = space.filter(e => e.def.canLand); if (landers.length) { sendCmd({ c: 'land', ids: landers.map(e => e.id), p: S.view, lx: w.x, ly: w.y }); did = true; toast(t('land') + '…'); } }
    }
    if (ground.length) {
      if (target && isEnemy(target.owner) && target.def.k !== 'n') sendCmd({ c: 'attack', ids: ground.map(e => e.id), tid: target.id });
      else if (target && target.def.k === 'n') { const wk = ground.filter(e => e.def.worker); if (wk.length) sendCmd({ c: 'gather', ids: wk.map(e => e.id), nid: target.id }); const rest = ground.filter(e => !e.def.worker); if (rest.length) sendCmd({ c: 'move', ids: rest.map(e => e.id), x: w.x, y: w.y, mode: 'move' }); }
      else if (target && target.def.k === 's' && isAlly(target.owner) && target.fl & 8) sendCmd({ c: 'board', ids: ground.map(e => e.id), tid: target.id });
      else if (target && target.def.k === 'b' && target.owner === S.pid && target.fl & 4) sendCmd({ c: 'assist', ids: ground.map(e => e.id), bid: target.id });
      else sendCmd({ c: 'move', ids: ground.map(e => e.id), x: w.x, y: w.y, mode: amove ? 'amove' : 'move' });
      did = true;
    }
    if (bld.length && !ground.length && !space.length) { sendCmd({ c: 'rally', bid: 0, x: 0, y: 0 }); for (const b of bld) sendCmd({ c: 'rally', bid: b.id, x: w.x, y: w.y }); did = true; flashPing(w.x, w.y); }
  }
  if (did) { pingAt(w.x, w.y, target && isEnemy(target.owner) ? '255,80,80' : '90,255,140'); const e = sel[0]; Audio.fx('ack', e.def.race); }
}
function pingAt(x, y, c) { R.parts.push({ layer: S.view, x, y, vx: 0, vy: 0, life: .5, max: .5, type: 'ring', size: S.view === -1 ? 60 : 22, c }); }
function flashPing(x, y) { pingAt(x, y, '120,200,255'); }

function leftClickCmd(sx, sy) {
  const m = S.ui.cmdMode, sel = selEnts(), w = worldPos(sx, sy); if (!m) return false;
  S.ui.cmdMode = null; document.body.classList.remove('cmd');
  const target = pickAt(sx, sy, e => e.def.k !== 'n');
  const ids = sel.filter(e => e.def.k !== 'b').map(e => e.id);
  if (m === 'attack') { if (target && isEnemy(target.owner)) sendCmd({ c: 'attack', ids, tid: target.id }); else sendCmd({ c: 'move', ids, x: w.x, y: w.y, mode: 'amove' }); }
  else if (m === 'move') sendCmd({ c: 'move', ids, x: w.x, y: w.y, mode: 'move' });
  else if (m === 'patrol') sendCmd({ c: 'move', ids, x: w.x, y: w.y, mode: 'patrol' });
  else if (m === 'land') {
    const ships = sel.filter(e => e.def.canLand && e.layer === -1).map(e => e.id);
    if (S.view === -1) { const pl = planetAt(sx, sy); if (pl) sendCmd({ c: 'land', ids: ships, p: pl.id }); } else sendCmd({ c: 'land', ids: ships, p: S.view, lx: w.x, ly: w.y });
  } else if (m === 'rally') for (const b of sel.filter(e => e.def.k === 'b')) sendCmd({ c: 'rally', bid: b.id, x: w.x, y: w.y });
  pingAt(w.x, w.y, '255,220,100'); return true;
}

// ---------------------------------------------------------------- vstup
export function initInput() {
  const cv = R.cv, ui = S.ui;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('mousedown', e => {
    Audio.init(); ui.mouse = { x: e.clientX, y: e.clientY };
    if (e.button === 0) {
      if (ui.placing) { if (ui.placing.ok) { const ws = selEnts().filter(x => x.def.worker).map(x => x.id); sendCmd({ c: 'build', ids: ws, type: ui.placing.key, tx: ui.placing.tx, ty: ui.placing.ty }); Audio.fx('build', 'x'); if (!e.shiftKey) { ui.placing = null; } } else toast(t('err_place_blocked'), 'err'); return; }
      if (leftClickCmd(e.clientX, e.clientY)) return;
      ui.drag = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, active: false };
    } else if (e.button === 2) { if (ui.placing || ui.cmdMode) { ui.placing = null; ui.cmdMode = null; document.body.classList.remove('cmd'); return; } issueRight(e.clientX, e.clientY, false); }
    else if (e.button === 1) { ui.pan = { x: e.clientX, y: e.clientY }; e.preventDefault(); }
  });
  window.addEventListener('mousemove', e => {
    ui.mouse = { x: e.clientX, y: e.clientY }; ui.overCv = e.target === cv;
    if (ui.drag) { ui.drag.x1 = e.clientX; ui.drag.y1 = e.clientY; if (Math.hypot(ui.drag.x1 - ui.drag.x0, ui.drag.y1 - ui.drag.y0) > 6) ui.drag.active = true; }
    if (ui.pan) { const c = camFor(S.view); c.x -= (e.clientX - ui.pan.x) / c.z; c.y -= (e.clientY - ui.pan.y) / c.z; ui.pan = { x: e.clientX, y: e.clientY }; }
    if (e.target === cv) { const h = pickAt(e.clientX, e.clientY); ui.hoverId = h ? h.id : 0; ui.hoverPlanet = S.view === -1 ? (planetAt(e.clientX, e.clientY)?.id ?? -1) : -1; cv.style.cursor = ui.cmdMode || ui.placing ? 'crosshair' : (h && isEnemy(h.owner) && selEnts().length ? 'crosshair' : 'default'); }
  });
  window.addEventListener('mouseup', e => {
    if (e.button === 1) ui.pan = null;
    if (e.button !== 0 || !ui.drag) return; const d = ui.drag; ui.drag = null;
    if (d.active) boxSelect(d.x0, d.y0, d.x1, d.y1, e.shiftKey);
    else {
      const now = performance.now(), dbl = now - H.lastClick < 320; H.lastClick = now;
      const h = pickAt(d.x0, d.y0, x => x.def.k !== 'n');
      if (h) { if (dbl && h.owner === S.pid && h.def.k !== 'b') selectSameType(h); else if (h.owner === S.pid || true) select([h.id], e.shiftKey); }
      else if (S.view === -1) { const pl = planetAt(d.x0, d.y0); if (pl && dbl) setView(pl.id); else if (!e.shiftKey) select([], false); }
      else if (!e.shiftKey) select([], false);
    }
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const c = camFor(S.view), before = toWorld(e.clientX, e.clientY); c.z *= e.deltaY < 0 ? 1.12 : 1 / 1.12; clampCam(); const after = toWorld(e.clientX, e.clientY); c.x += before.x - after.x; c.y += before.y - after.y; }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { chatSend(); } if (e.key === 'Escape') { e.target.blur(); $('chatbox').classList.remove('open'); } return; }
    const k = e.key.toLowerCase(); H.keys[k] = true;
    if (!S.info) return;
    if (k === 'tab') { e.preventDefault(); setView(S.view === -1 ? S.lastPlanet : -1); return; }
    if (k === 'escape') { if (ui.placing || ui.cmdMode) { ui.placing = null; ui.cmdMode = null; document.body.classList.remove('cmd'); } else if (H.cardMenu !== 'main') { H.cardMenu = 'main'; refreshHUD(true); } else if (document.querySelector('.modal.open')) closeModals(); else H.menuCb && H.menuCb('pause'); return; }
    if (k === 'enter') { $('chatbox').classList.add('open'); $('chatin').focus(); e.preventDefault(); return; }
    if (k === 't') return openModal('tech'); if (k === 'g') return openModal('planets'); if (k === 'k' && false) return;
    if (/^[0-9]$/.test(k)) { const n = +k; if (e.ctrlKey) { S.groups[n] = [...S.sel]; toast(`#${n}`); e.preventDefault(); } else if (S.groups[n]) { const ids = S.groups[n].filter(id => S.ents.has(id)); select(ids, e.shiftKey); const f = S.ents.get(ids[0]); if (f) { if (f.layer !== S.view && (e.altKey || H.keys['alt'] || true)) { setView(f.layer); } const c = camFor(S.view); if (dblTap(n)) { c.x = f.x; c.y = f.y; } } } return; }
    if (k === ' ') { e.preventDefault(); if (S.alertPos) { setView(S.alertPos.l); const c = camFor(S.view); c.x = S.alertPos.x; c.y = S.alertPos.y; } return; }
    if (k === 'home') { const hq = [...S.ents.values()].find(x => x.owner === S.pid && x.def.role === 'hq'); if (hq) { setView(hq.layer); const c = camFor(S.view); c.x = hq.x; c.y = hq.y; } return; }
    // karta příkazů – klávesové zkratky
    const b = H.cardBtns && H.cardBtns.find(x => x.key === k && !x.dis); if (b && !e.ctrlKey) { b.run(); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { H.keys[e.key.toLowerCase()] = false; });
  const stopMove = () => { ui.overCv = false; ui.mouse = { x: -100, y: -100 }; for (const k in H.keys) H.keys[k] = false; ui.pan = null; };
  document.documentElement.addEventListener('mouseleave', stopMove); window.addEventListener('blur', stopMove);
  let lastT = {}; window.dblTapStore = lastT;
}
function dblTap(n) { const now = performance.now(), l = window.dblTapStore[n] || 0; window.dblTapStore[n] = now; return now - l < 400; }
export function setView(v) { if (v === S.view) return; if (S.view >= 0) S.lastPlanet = S.view; S.view = v; if (v >= 0) S.lastPlanet = v; S.ui.placing = null; S.ui.cmdMode = null; S.fogDirty = true; H.cardMenu = 'main'; refreshHUD(true); document.body.classList.toggle('inspace', v === -1); Audio.fx('click', 'x'); }
export function camUpdate(dt) {
  const c = camFor(S.view), k = H.keys, sp = 900 / c.z * dt * (k.shift ? 2 : 1), mx = S.ui.mouse.x, my = S.ui.mouse.y;
  let dx = 0, dy = 0;
  if (k['arrowleft'] || k.a) dx -= 1; if (k['arrowright'] || k.d) dx += 1; if (k['arrowup'] || k.w) dy -= 1; if (k['arrowdown'] || k.s) dy += 1;
  if (S.ui.overCv && !S.ui.drag && !S.ui.pan && !document.querySelector('.modal.open') && document.hasFocus()) { if (mx >= 0 && mx < 5) dx -= 1; if (mx > R.W - 6) dx += 1; if (my >= 0 && my < 5) dy -= 1; if (my > R.H - 6) dy += 1; }
  c.x += dx * sp; c.y += dy * sp;
}

// ---------------------------------------------------------------- HUD stavba
export function buildHUD() {
  const root = $('hud'); root.innerHTML = `
  <div id="top"><div id="racebadge"></div><div id="res"></div><div id="eraTag"></div><div id="clock">00:00</div><button id="bChat" class="ib" title="Chat (Enter)">💬</button><button id="bPlan" class="ib" title="G">🪐</button><button id="bTech" class="ib" title="T">🔬</button><button id="bDipl" class="ib" title="Diplomacie / obchod">🤝</button><button id="bMenu" class="ib" title="Esc">⚙</button></div>
  <div id="galmini"><canvas id="galcv" width="230" height="140"></canvas><div id="viewtabs"></div></div>
  <div id="toasts"></div><div id="chatlog"></div><div id="chatbox"><input id="chatin" maxlength="180" placeholder="Chat (Tab: tým)"></div>
  <div id="orbit"><div class="otitle"></div><div id="orbitlist"></div></div>
  <div id="bottom">
    <div id="mmwrap"><canvas id="mm" width="200" height="200"></canvas><div class="mmbtns"><button id="mmSpace" class="ib" title="Tab">🌌</button><button id="mmHome" class="ib" title="Home">🏠</button></div></div>
    <div id="selpanel"></div>
    <div id="cardwrap"><div id="cardtabs"></div><div id="card"></div></div>
  </div>
  <div id="hint"></div>
  <div class="modal" id="modal"><div class="mbox"><button class="mclose" id="mclose">✕</button><div id="mcontent"></div></div></div>`;
  $('bMenu').onclick = () => H.menuCb && H.menuCb('pause'); $('bTech').onclick = () => openModal('tech'); $('bPlan').onclick = () => openModal('planets'); $('bDipl').onclick = () => openModal('dipl'); $('bChat').onclick = () => { $('chatbox').classList.add('open'); $('chatin').focus(); };
  $('mclose').onclick = closeModals; $('mmSpace').onclick = () => setView(S.view === -1 ? S.lastPlanet : -1); $('mmHome').onclick = () => { const hq = [...S.ents.values()].find(x => x.owner === S.pid && x.def.role === 'hq'); if (hq) { setView(hq.layer); const c = camFor(S.view); c.x = hq.x; c.y = hq.y; } };
  $('hint').textContent = t('hint');
  const mm = $('mm'); const mmDown = e => { const r = mm.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; const [ww, hh] = worldSize(); const c = camFor(S.view); if (e.button === 2 || e.buttons === 2) { const sel = selEnts(); if (!sel.length) return; const wx = fx * ww, wy = fy * hh; const ids = sel.filter(x => x.def.k !== 'b' && x.layer === S.view).map(x => x.id); sendCmd({ c: 'move', ids, x: wx, y: wy, mode: 'move' }); } else { c.x = fx * ww; c.y = fy * hh; } };
  mm.onmousedown = e => { e.preventDefault(); mmDown(e); mm.onmousemove = ev => { if (ev.buttons === 1) mmDown(ev); }; }; mm.oncontextmenu = e => e.preventDefault();
  $('galcv').onmousedown = e => { const r = $('galcv').getBoundingClientRect(), fx = (e.clientX - r.left) / r.width * S.space.W, fy = (e.clientY - r.top) / r.height * S.space.H; let best = -1, bd = 1e9; for (const p of S.planets) { const d = Math.hypot(p.x - fx, p.y - fy); if (d < bd) { bd = d; best = p.id; } } if (bd < 400) setView(best); else { setView(-1); const c = camFor(-1); c.x = fx; c.y = fy; } };
  $('chatin').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { chatSend(); } else if (e.key === 'Escape') { $('chatin').blur(); $('chatbox').classList.remove('open'); } };
  document.body.classList.toggle('inspace', S.view === -1);
}
function worldSize() { return S.view === -1 ? [S.space.W, S.space.H] : [S.planets[S.view].w * TILE, S.planets[S.view].h * TILE]; }
export let onChat = null; export function setChatHandler(f) { onChat = f; }
function chatSend() { const i = $('chatin'), v = i.value.trim(); i.value = ''; $('chatbox').classList.remove('open'); i.blur(); if (v && onChat) onChat(v); }

// ---------------------------------------------------------------- aktualizace HUD
let lastRefresh = 0;
export function refreshHUD(force) {
  const now = performance.now(); if (!force && now - lastRefresh < 150) return; lastRefresh = now; if (!S.snap) return;
  const s = S.snap, race = RACES[me().race], lang = L.lang;
  $('racebadge').innerHTML = `<span class="dot" style="background:${teamColor(S.pid)}"></span>${race.n[lang === 'en' ? 1 : 0]} <small>${me().name}</small>`;
  const labs = lang === 'en' ? race.labelsEn : race.labels, rr = s.res;
  const pw = s.pw, pwOk = pw[0] >= pw[1];
  $('res').innerHTML = RES.map((r, n) => `<div class="chip r${n}" title="${labs[n]}"><i></i>${fmt(rr[r])}</div>`).join('') + `<div class="chip en ${pwOk ? '' : 'bad'}" title="${t('energy')}"><i></i>${Math.floor(pw[0])}/${Math.ceil(pw[1])}</div><div class="chip pop ${s.pop[0] >= s.pop[1] ? 'bad' : ''}" title="${t('pop')}"><i></i>${s.pop[0]} / ${s.pop[1]}</div>`;
  $('eraTag').textContent = `${t('era')} ${s.era} · ${t('eras')[s.era - 1]}`;
  const sec = Math.floor(s.tick / 20); $('clock').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  // záložky pohledů
  const vt = $('viewtabs'); let h = `<button class="vt ${S.view === -1 ? 'on' : ''}" data-v="-1">🌌 ${t('space')}</button>`;
  for (const p of S.planets) { const c = ownCountOn(p.id); const known = c.u + c.b + c.s > 0; if (!known && !p.vis.some(v => v)) continue; h += `<button class="vt ${S.view === p.id ? 'on' : ''}" data-v="${p.id}" title="${p.name}"><i style="background:${BIOMES[p.biome].g[0]}"></i>${p.name}${c.u + c.s ? ` <b>${c.u + c.s}</b>` : ''}</button>`; }
  if (vt.dataset.h !== h) { vt.innerHTML = h; vt.dataset.h = h; vt.querySelectorAll('button').forEach(b => b.onclick = () => setView(+b.dataset.v)); }
  drawGalMini();
  // oznámení
  for (const n of S.notes.splice(0)) handleNote(n);
  buildOrbit(); buildSel(); buildCard();
}
function handleNote(n) {
  if (n.k === 'attack') { toast('⚠ ' + t('under_attack'), 'warn'); S.alertPos = n; Audio.fx('alert', 'x'); }
  else if (n.k === 'crate' || n.k === 'meteor') { toast(`${n.k === 'crate' ? '📦' : '☄'} ${t(n.k)} – ${S.planets[n.l].name} (${t('jump')})`, n.k === 'crate' ? 'ok' : 'warn'); S.alertPos = n; Audio.fx(n.k === 'crate' ? 'done' : 'alert', 'x'); }
  else if (n.k === 'loot') { toast(`📦 ${t('loot')}: +${n.amt} ${t(n.res)}`, 'ok'); Audio.fx('done', 'x'); }
  else if (n.k === 'rank') { toast(`${'★'.repeat(n.r)} ${t('promoted')}`, 'ok'); Audio.fx('done', 'x'); }
  else if (n.k === 'err') { toast(t('err_' + n.m) || n.m, 'err'); Audio.fx('alert', 'x'); }
  else if (n.k === 'landed') toast('🛬 ' + t('landed_ok') + ' – ' + S.planets[n.l].name, 'ok');
  else if (n.k === 'colony') toast('🌍 ' + t('colony_ok'), 'ok');
  else if (n.k === 'built') { Audio.fx('done', 'x'); }
  else if (n.k === 'trained') { }
  else if (n.k === 'researched') { toast('🔬 ' + (TECHS[n.id].n[L.lang === 'en' ? 1 : 0]), 'ok'); Audio.fx('done', 'x'); }
  else if (n.k === 'offer') toast(`🤝 ${S.info.players[n.from].name} ${t('offer')}`, 'ok');
  else if (n.k === 'allied') toast('🤝 ' + t('allied'), 'ok');
}
function drawGalMini() {
  const cv = $('galcv'), g = cv.getContext('2d'), sx = cv.width / S.space.W, sy = cv.height / S.space.H; g.fillStyle = '#030617'; g.fillRect(0, 0, cv.width, cv.height);
  const gr = g.createRadialGradient(115, 70, 5, 115, 70, 110); gr.addColorStop(0, 'rgba(120,60,200,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = 'rgba(120,170,255,.25)'; g.lineWidth = 1; g.beginPath(); S.planets.forEach((p, i) => { if (i === 0) g.moveTo(p.x * sx, p.y * sy); else g.lineTo(p.x * sx, p.y * sy); }); g.stroke();
  for (const p of S.planets) { const own = S.snap.planetsOwned[p.id] || []; g.fillStyle = BIOMES[p.biome].g[0]; g.beginPath(); g.arc(p.x * sx, p.y * sy, 6, 0, 6.3); g.fill(); g.strokeStyle = own.length ? teamColor(own[0]) : '#556'; g.lineWidth = 2; g.beginPath(); g.arc(p.x * sx, p.y * sy, 8, 0, 6.3); g.stroke(); if (S.view === p.id) { g.strokeStyle = '#fff'; g.strokeRect(p.x * sx - 11, p.y * sy - 11, 22, 22); } }
  for (const e of S.ents.values()) if (e.layer === -1 && isAlly(e.owner)) { g.fillStyle = teamColor(e.owner); g.fillRect(e.x * sx - 1, e.y * sy - 1, 3, 3); }
  for (const e of S.ents.values()) if (e.layer === -1 && !isAlly(e.owner)) { g.fillStyle = teamColor(e.owner); g.fillRect(e.x * sx - 1, e.y * sy - 1, 3, 3); }
  if (S.view === -1) { const c = camFor(-1); const w = R.W / c.z * sx, h = R.H / c.z * sy; g.strokeStyle = '#ffd23b'; g.strokeRect(c.x * sx - w / 2, c.y * sy - h / 2, w, h); }
}
// ---------------------------------------------------------------- minimapa
export function drawMinimap() {
  if (!S.info) return; const cv = $('mm'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width; g.imageSmoothingEnabled = false;
  g.fillStyle = '#04070f'; g.fillRect(0, 0, W, W);
  if (S.view === -1) {
    const sx = W / S.space.W, sy = W / S.space.H; g.fillStyle = '#050818'; g.fillRect(0, 0, W, W);
    for (const p of S.planets) { g.fillStyle = BIOMES[p.biome].g[0]; g.beginPath(); g.arc(p.x * sx, p.y * sy, p.r * sx, 0, 6.3); g.fill(); }
    for (const e of S.ents.values()) if (e.layer === -1) { g.fillStyle = teamColor(e.owner); const s = Math.max(2, e.def.size * sx * .7); g.fillRect(e.x * sx - s / 2, e.y * sy - s / 2, s, s); }
    const sv = S.spaceVis; g.fillStyle = 'rgba(0,0,10,.5)'; for (let y = 0; y < S.shw; y++) for (let x = 0; x < S.scw; x++) if (sv[y * S.scw + x] === 0) g.fillRect(x * S.spaceCell * sx, y * S.spaceCell * sy, S.spaceCell * sx + 1, S.spaceCell * sy + 1);
    const c = camFor(-1), w = R.W / c.z * sx, h = R.H / c.z * sy; g.strokeStyle = '#fff'; g.strokeRect(c.x * sx - w / 2, c.y * sy - h / 2, w, h); return;
  }
  const p = S.planets[S.view]; let m = H.mmCache[S.view];
  if (!m) { m = newCanvas(p.w, p.h); const mg = m.getContext('2d'), B = BIOMES[p.biome], cols = [B.g[0], B.r[0], B.sh[0], B.dp[0], B.fo[0], B.rk[0]]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { mg.fillStyle = cols[p.tiles[y * p.w + x]]; mg.fillRect(x, y, 1, 1); } H.mmCache[S.view] = m; }
  g.drawImage(m, 0, 0, W, W); const sc = W / (p.w * TILE);
  const vis = p.vis; if (p.fogCanvas) g.drawImage(p.fogCanvas, 0, 0, W, W);
  for (const e of S.ents.values()) { if (e.layer !== S.view) continue; const d = e.def; if (d.k === 'n') { if (vis[((e.y / TILE) | 0) * p.w + ((e.x / TILE) | 0)] > 0) { g.fillStyle = RES_COLORS[RES.indexOf(d.res)]; g.fillRect(e.x * sc - 1, e.y * sc - 1, 2, 2); } continue; } g.fillStyle = teamColor(e.owner); const s = d.k === 'b' ? Math.max(3, d.w * 32 * sc) : 2.5; g.fillRect(e.x * sc - s / 2, e.y * sc - s / 2, s, s); }
  for (const e of S.mem.values()) if (e.layer === S.view && e.def.k === 'b' && !S.ents.has(e.id)) { g.fillStyle = teamColor(e.owner); g.globalAlpha = .6; g.fillRect(e.x * sc - 2, e.y * sc - 2, 4, 4); g.globalAlpha = 1; }
  const blink = Math.floor(performance.now() / 300) & 1;
  for (const [, l, x, y] of S.snap?.cr || []) if (l === S.view) { g.fillStyle = blink ? '#ffe040' : '#fff'; g.fillRect(x * sc - 3, y * sc - 3, 6, 6); }
  for (const [l, x, y, r] of S.snap?.mt || []) if (l === S.view) { g.strokeStyle = blink ? '#ff5030' : '#ffb080'; g.lineWidth = 2; g.beginPath(); g.arc(x * sc, y * sc, Math.max(4, r * sc), 0, 6.3); g.stroke(); }
  const c = camFor(S.view), w = R.W / c.z * sc, h = R.H / c.z * sc; g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(c.x * sc - w / 2, c.y * sc - h / 2, w, h);
}
// ---------------------------------------------------------------- orbitální pruh
function buildOrbit() {
  const box = $('orbit'); if (S.view < 0) { box.style.display = 'none'; return; }
  const ships = orbitShips(S.view).filter(e => true); box.style.display = ships.length ? 'block' : 'none'; if (!ships.length) return;
  box.querySelector('.otitle').textContent = '🛰 ' + t('orbitships') + ' (' + ships.length + ')';
  const groups = new Map(); for (const e of ships) { const g = groups.get(e.ti) || []; g.push(e); groups.set(e.ti, g); }
  const key = [...groups].map(([k, g]) => k + ':' + g.length + ':' + g.filter(e => S.sel.includes(e.id)).length).join('|'); const list = $('orbitlist'); if (list.dataset.k === key) return; list.dataset.k = key; list.innerHTML = '';
  for (const [ti, g] of groups) { const d = DEFS[TYPE_LIST[ti]], b = el('button', 'ochip' + (g.every(e => S.sel.includes(e.id)) ? ' on' : '')); b.appendChild(iconFor(TYPE_LIST[ti], 36)); b.appendChild(el('span', '', `${g.length}`)); b.title = nm(d); b.onclick = e => select(g.map(x => x.id), e.shiftKey); list.appendChild(b); }
  const all = el('button', 'ochip all', 'ALL'); all.onclick = () => select(ships.map(x => x.id)); list.appendChild(all);
}
// ---------------------------------------------------------------- panel výběru
function buildSel() {
  const box = $('selpanel'), sel = selEnts(); const key = sel.map(e => `${e.id}:${Math.ceil(e.hp / 10)}:${(e.ex?.cg?.length) || 0}:${e.fl & 4}:${e.fl >> 8}:${e.ex?.q ? e.ex.q.map(i => i[0] + '.' + Math.floor(i[1] * 20) + '.' + i[2]).join('/') : ''}:${e.ex?.rs ? Math.floor(e.ex.rs[1] * 20) : ''}`).join(',') + S.view + S.snap.era; if (box.dataset.k === key) return; box.dataset.k = key; box.innerHTML = '';
  if (!sel.length) { box.innerHTML = `<div class="empty">${t('nothing')}<br><small>${L.lang === 'en' ? 'Tab switches between space and planets – selected units stay selected.' : 'Tab přepíná mezi vesmírem a planetou – výběr zůstává zachován.'}</small></div>`; return; }
  const first = sel[0], d = first.def;
  const port = el('div', 'portrait'); const pc = newCanvas(96, 96); const g = pc.getContext('2d'); g.imageSmoothingEnabled = false; const ic = iconFor(TYPE_LIST[first.ti], 48); g.drawImage(ic, 0, 0, 96, 96); port.appendChild(pc); box.appendChild(port);
  const info = el('div', 'sinfo'); const hp = sel.reduce((s, e) => s + e.hp, 0), mhp = sel.reduce((s, e) => s + e.def.hp, 0), sh = sel.reduce((s, e) => s + e.sh, 0), msh = sel.reduce((s, e) => s + (e.def.sh || 0), 0);
  const where = first.layer === -1 ? '🌌 ' + t('space') : '🪐 ' + S.planets[first.layer].name;
  info.innerHTML = `<h3>${sel.length > 1 ? `${sel.length}× ` : ''}${nm(d)} <small>${where}</small></h3><div class="bar hp"><span style="width:${hp / mhp * 100}%"></span><b>${Math.ceil(hp)} / ${mhp}</b></div>${msh ? `<div class="bar sh"><span style="width:${sh / msh * 100}%"></span><b>${Math.ceil(sh)} / ${msh}</b></div>` : ''}<p>${statLine(first)}</p>`;
  box.appendChild(info);
  if (sel.length > 1) { const grid = el('div', 'sgrid'); const gr = new Map(); for (const e of sel) gr.set(e.ti, (gr.get(e.ti) || 0) + 1); for (const [ti, n] of gr) { const c = el('div', 'sg'); c.appendChild(iconFor(TYPE_LIST[ti], 32)); c.appendChild(el('b', '', n)); c.onclick = () => select(sel.filter(e => e.ti === ti).map(e => e.id)); grid.appendChild(c); } box.appendChild(grid); }
  else if (first.ex && first.ex.cg) { const grid = el('div', 'sgrid'); const lab = el('div', 'cgl', t('cargo') + ` ${first.ex.cg.length}`); grid.appendChild(lab); for (const [ti, f] of first.ex.cg) { const c = el('div', 'sg'); c.appendChild(iconFor(TYPE_LIST[ti], 32)); grid.appendChild(c); } box.appendChild(grid); }
  else if (d.k === 'b' && first.ex && first.ex.q) { const q = first.ex.q; const grid = el('div', 'sgrid'); if (first.ex.rs) { const c = el('div', 'sg res'); c.innerHTML = `🔬<i style="width:${first.ex.rs[1] * 100}%"></i>`; c.title = TECHS[first.ex.rs[0]].n[L.lang === 'en' ? 1 : 0]; c.onclick = () => sendCmd({ c: 'cancel', bid: first.id, res: 1 }); grid.appendChild(c); } q.forEach((it, i) => { const c = el('div', 'sg' + (it[2] ? '' : ' wait')); c.appendChild(iconFor(TYPE_LIST[it[0]], 32)); if (i === 0) c.appendChild(el('i', '', '')), c.lastChild.style.width = (it[1] * 100) + '%'; c.title = it[2] ? '' : t('blocked'); c.onclick = () => sendCmd({ c: 'cancel', bid: first.id, i }); grid.appendChild(c); }); box.appendChild(grid); }
}
function statLine(e) {
  const d = e.def; if (d.k === 'b') { const own = S.snap; return `${t('pop')} +${d.pop || 0} · ${t('energy')} ${d.power > 0 ? '+' : ''}${Math.round(d.power || 0)}` + (e.fl & 4 ? ` · ${Math.round((e.ex?.pr || 0) * 100)}%` : ''); }
  const w = d.w; let s = `⚔ ${w ? Math.round(w.dmg * (w.n || 1) / w.cd * 10) / 10 + ' dps' : '–'} · 🛡 ${d.ar} · ⏱ ${Math.round(d.spd)}`; if (w) s += ` · ◎ ${Math.round(w.rng)}`; if (d.cap) s += ` · 📦 ${d.cap}`; const rank = (e.fl >> 8) & 3; if (rank) s += ` · ${'★'.repeat(rank)} ${t('veteran')} (+${rank * 15}% ⚔, +${rank * 10}% 🛡)`; return s;
}
// ---------------------------------------------------------------- příkazová karta
function btn(o) { return o; }
function buildCard() {
  const sel = selEnts(), tabs = $('cardtabs'), card = $('card'); const cards = computeCard(sel); const key = JSON.stringify(cards.map(b => [b.id, b.dis ? 1 : 0, b.badge || ''])) + H.cardMenu + S.snap.era + RES.map(r => Math.floor(S.snap.res[r] / 5)).join('.') + (S.ui.cmdMode || '');
  H.cardBtns = cards; if (H.lastCard === key) return; H.lastCard = key; card.innerHTML = '';
  cards.forEach(b => { const d = el('button', 'cb' + (b.dis ? ' dis' : '') + (b.on ? ' on' : '')); if (b.icon) d.appendChild(iconFor(b.icon, 40)); else d.appendChild(el('span', 'glyph', b.glyph || '')); if (b.key) d.appendChild(el('kbd', '', b.key.toUpperCase())); if (b.badge) d.appendChild(el('em', '', b.badge)); d.onclick = () => { if (!b.dis) { b.run(); Audio.fx('click', 'x'); } else if (b.why) toast(b.why, 'err'); }; d.onmouseenter = () => showTip(d, b); d.onmouseleave = hideTip; card.appendChild(d); });
  tabs.innerHTML = ''; if (H.cardMenu !== 'main') { const back = el('button', 'tab on', '◀ ' + t('back')); back.onclick = () => { H.cardMenu = 'main'; refreshHUD(true); }; tabs.appendChild(back); }
  else { const c = sel.length ? sel[0].def : null; const tabsInfo = c && c.k === 'b' ? ['🏭', '🔬'] : c && c.worker ? ['🛠'] : []; }
}
function showTip(anchor, b) { let tip = $('tip'); if (!tip) { tip = el('div'); tip.id = 'tip'; document.body.appendChild(tip); } tip.innerHTML = b.tip || ''; tip.style.display = 'block'; const r = anchor.getBoundingClientRect(); tip.style.left = Math.min(window.innerWidth - 270, r.left) + 'px'; tip.style.top = (r.top - tip.offsetHeight - 8) + 'px'; }
function hideTip() { const tip = $('tip'); if (tip) tip.style.display = 'none'; }
function costStr(c) { return RES.filter(r => c[r]).map((r, i) => `<span class="c${RES.indexOf(r)}">${c[r]}</span>`).join(' '); }
function tipFor(key) { const d = DEFS[key]; let s = `<b>${nm(d)}</b><br>${t('cost')}: ${costStr(d.c)} · ${t('time')}: ${Math.round(d.time)}s`; if (d.pop) s += ` · ${t('popcost')} ${d.pop}`; if (d.era > S.snap.era) s += `<br><span class="bad">${t('era_lock')} ${d.era}</span>`; if (d.w) s += `<br>⚔ ${Math.round(d.w.dmg * (d.w.n || 1) / d.w.cd * 10) / 10} dps · ◎ ${Math.round(d.w.rng)} · 🛡 ${d.ar} · ❤ ${d.hp}${d.sh ? ' · ◈ ' + d.sh : ''}`; else if (d.k !== 'b') s += `<br>❤ ${d.hp}${d.cap ? ' · 📦 ' + d.cap : ''}`; return s; }
const KEYS = 'qrtyuiozvnjk';
function computeCard(sel) {
  const out = []; const pid = S.pid, snap = S.snap, race = me().race;
  if (!sel.length) return out;
  const afford = c => RES.every(r => !c[r] || snap.res[r] >= c[r]);
  const common = (list) => {
    const ids = list.map(e => e.id), mobile = list.filter(e => e.def.k !== 'b' && !(e.def.k === 's' && e.layer >= 0));
    if (!mobile.length) return;
    const mk = (id, key, glyph, tipKey, run, extra = {}) => out.push({ id, key, glyph, tip: `<b>${t(tipKey)}</b> [${key.toUpperCase()}]`, run, ...extra });
    mk('move', 'm', '✥', 'move', () => { S.ui.cmdMode = 'move'; document.body.classList.add('cmd'); });
    mk('stop', 'x', '■', 'stop', () => sendCmd({ c: 'stop', ids: mobile.map(e => e.id) }));
    mk('hold', 'h', '⛨', 'hold', () => sendCmd({ c: 'hold', ids: mobile.map(e => e.id) }));
    if (mobile.some(e => e.def.w)) mk('attack', 'f', '⌖', 'attack', () => { S.ui.cmdMode = 'attack'; document.body.classList.add('cmd'); });
    mk('patrol', 'p', '↻', 'patrol', () => { S.ui.cmdMode = 'patrol'; document.body.classList.add('cmd'); });
  };
  const bl = sel.filter(e => e.def.k === 'b' && !(e.fl & 4));
  const wk = sel.filter(e => e.def.worker);
  const ships = sel.filter(e => e.def.k === 's');
  const boost = sel.filter(e => e.def.boost);
  if (bl.length && !sel.some(e => e.def.k !== 'b')) {
    const b = bl[0], d = b.def; let i = 0;
    const k = () => KEYS[i++];
    for (const key of [...(d.prod || []), ...(d.prodShip || [])]) { const td = DEFS[key]; const locked = td.era > snap.era, ok = afford(td.c); const kk = k(); out.push({ id: 'p' + key, key: kk, icon: key, dis: locked || !ok, why: locked ? `${t('era_lock')} ${td.era}` : t('err_res'), tip: tipFor(key), run: () => { for (const bb of bl.length > 1 ? [bl.reduce((a, c) => (a.ex?.q?.length ?? 9) <= (c.ex?.q?.length ?? 9) ? a : c)] : [b]) sendCmd({ c: 'produce', bid: bb.id, type: key }); }, badge: td.era > 1 ? 'E' + td.era : '' }); }
    if (d.research) { const busy = !!b.ex?.rs; for (const [tid, tech] of Object.entries(TECHS)) { if (tech.at !== d.role) continue; const done = tech.kind === 'era' ? snap.era >= tech.lvl : snap.up[tech.up] >= tech.lvl; if (done) continue; const avail = tech.kind === 'era' ? tech.lvl === snap.era + 1 : (snap.up[tech.up] === tech.lvl - 1 && snap.era >= tech.era); if (!avail) continue; const kk = k(); const ok = afford(tech.c) && !busy; out.push({ id: 'r' + tid, key: kk, glyph: tech.kind === 'era' ? '★' : '⚙', dis: !ok, why: busy ? t('research') + '…' : t('err_res'), tip: `<b>${tech.n[L.lang === 'en' ? 1 : 0]}</b><br>${t('cost')}: ${costStr(tech.c)} · ${t('time')}: ${tech.time}s`, run: () => sendCmd({ c: 'research', bid: b.id, tech: tid }), badge: tech.kind === 'era' ? 'E' + tech.lvl : '' }); } }
    out.push({ id: 'rally', key: 'y', glyph: '⚑', tip: `<b>Rally</b> [Y]`, run: () => { S.ui.cmdMode = 'rally'; document.body.classList.add('cmd'); } });
    return out;
  }
  common(sel);
  if (wk.length && H.cardMenu === 'main') { out.push({ id: 'build', key: 'b', glyph: '🏗', tip: `<b>${t('build')}</b> [B]`, run: () => { H.cardMenu = 'build'; refreshHUD(true); } }); }
  if (wk.length && H.cardMenu === 'build') {
    out.length = 0; let i = 0; for (const key of Object.keys(DEFS)) { const d = DEFS[key]; if (d.k !== 'b' || d.race !== race) continue; const locked = d.era > snap.era, ok = afford(d.c); out.push({ id: 'b' + key, key: KEYS[i++], icon: key, dis: locked || !ok || S.view < 0, why: locked ? `${t('era_lock')} ${d.era}` : t('err_res'), tip: tipFor(key) + (d.power ? `<br>${t('energy')}: ${d.power > 0 ? '+' : ''}${Math.round(d.power)}` : ''), run: () => { if (S.view < 0) return; S.ui.placing = { key }; H.cardMenu = 'main'; refreshHUD(true); }, badge: d.era > 1 ? 'E' + d.era : '' }); }
    return out;
  }
  if (boost.length && snap.up.racial >= 1) out.push({ id: 'boost', key: 'q', glyph: '⚡', tip: `<b>${RACES[race].mods.boost[L.lang === 'en' ? 1 : 0]}</b> [Q]`, run: () => sendCmd({ c: 'ability', ids: boost.map(e => e.id) }) });
  // lodě
  const landable = ships.filter(e => e.def.canLand && e.layer === -1), landed = ships.filter(e => e.layer >= 0 && (e.fl & 8) && !(e.fl & 128)), cs = ships.filter(e => e.def.colony && e.layer >= 0 && (e.fl & 8));
  if (landable.length) out.push({ id: 'land', key: 'l', glyph: '🛬', tip: `<b>${t('land')}</b> [L]<br><small>${L.lang === 'en' ? 'Then click a planet (space view) or a spot on the surface (planet view)' : 'Pak klikni na planetu (vesmír) nebo místo na povrchu (planeta)'}</small>`, run: () => { S.ui.cmdMode = 'land'; document.body.classList.add('cmd'); } });
  if (landed.length) { out.push({ id: 'takeoff', key: 'e', glyph: '🛫', tip: `<b>${t('takeoff')}</b> [E]`, run: () => sendCmd({ c: 'takeoff', ids: landed.map(e => e.id) }) }); const tr = landed.filter(e => e.def.cap); if (tr.length) { out.push({ id: 'loadnear', key: 'z', glyph: '⇪', tip: `<b>${t('loadnear')}</b> [Z]`, run: () => tr.forEach(e => sendCmd({ c: 'loadnear', tid: e.id })) }); out.push({ id: 'unload', key: 'o', glyph: '⇩', tip: `<b>${t('unload')}</b> [O]`, run: () => tr.forEach(e => sendCmd({ c: 'unload', id: e.id })), dis: !tr.some(e => e.ex?.cg) }); } }
  if (cs.length) out.push({ id: 'colonize', key: 'c', glyph: '🏛', tip: `<b>${t('colonize')}</b> [C]`, run: () => sendCmd({ c: 'colonize', id: cs[0].id }) });
  return out;
}
// ---------------------------------------------------------------- modály
export function closeModals() { $('modal').classList.remove('open'); H.modal = null; }
export function openModal(kind) { H.modal = kind; $('modal').classList.add('open'); renderModal(); }
export function renderModal() {
  if (!H.modal || !S.snap) return; const c = $('mcontent'), race = me().race, snap = S.snap;
  if (H.modal === 'tech') {
    let h = `<h2>${t('techtree')} — ${RACES[race].n[L.lang === 'en' ? 1 : 0]}</h2><div class="eras">`;
    for (let e = 1; e <= 5; e++) {
      const tech = TECHS['era' + e]; const units = Object.keys(DEFS).filter(k => DEFS[k].race === race && DEFS[k].era === e);
      h += `<div class="era ${snap.era >= e ? 'done' : snap.era + 1 === e ? 'next' : ''}"><h4>${e}. ${t('eras')[e - 1]}</h4><div class="eicons">${units.map(k => `<span class="ei" title="${nm(DEFS[k])}" data-k="${k}"></span>`).join('')}</div>${tech ? `<button class="tb" data-t="era${e}" ${snap.era + 1 !== e ? 'disabled' : ''}>★ ${t('research')} ${costStr(tech.c)}</button>` : '<small>✔</small>'}</div>`;
    }
    h += `</div><h3>${t('research')}</h3><div class="ups">`;
    for (const [id, tech] of Object.entries(TECHS)) if (tech.kind === 'up') { const done = snap.up[tech.up] >= tech.lvl, avail = snap.up[tech.up] === tech.lvl - 1 && snap.era >= tech.era; h += `<button class="tb ${done ? 'done' : ''}" data-t="${id}" ${!avail ? 'disabled' : ''}>${tech.n[L.lang === 'en' ? 1 : 0]}<br><small>${done ? '✔' : costStr(tech.c) + ' · ' + tech.time + 's'}</small></button>`; }
    c.innerHTML = h + '</div>';
    c.querySelectorAll('.ei').forEach(s => s.appendChild(iconFor(s.dataset.k, 36)));
    c.querySelectorAll('.tb').forEach(b => b.onclick = () => { const tech = TECHS[b.dataset.t]; const bld = [...S.ents.values()].find(e => e.owner === S.pid && e.def.role === tech.at && !(e.fl & 4) && !(e.ex && e.ex.rs)); if (bld) sendCmd({ c: 'research', bid: bld.id, tech: b.dataset.t }); else toast(L.lang === 'en' ? 'No free building' : 'Chybí volná budova', 'err'); });
  } else if (H.modal === 'planets') {
    let h = `<h2>${t('planets')} & ${t('fleets')}</h2><div class="plist">`;
    for (const p of S.planets) { const cn = ownCountOn(p.id), own = snap.planetsOwned[p.id] || []; const orb = orbitShips(p.id).length; h += `<div class="prow"><i class="pico" style="background:${BIOMES[p.biome].g[0]}"></i><div><b>${p.name}</b> <small>${BIOMES[p.biome].n[L.lang === 'en' ? 1 : 0]}</small><br>${own.map(o => `<span class="own" style="background:${teamColor(o)}"></span>`).join('')} 🏗 ${cn.b} · 👤 ${cn.u} · 🚀 ${cn.s} · 🛰 ${orb}</div><button class="tb" data-v="${p.id}">${t('planet')} ▶</button></div>`; }
    h += `</div><h3>${t('fleets')}</h3><div class="flist">`;
    const ships = [...S.ents.values()].filter(e => e.owner === S.pid && e.def.k === 's'); if (!ships.length) h += `<small>–</small>`;
    const groups = new Map(); for (const e of ships) { const loc = e.layer === -1 ? (S.planets.find(p => Math.hypot(p.x - e.x, p.y - e.y) < p.r + 300)?.name || t('space')) : '🛬 ' + S.planets[e.layer].name; const k = loc; (groups.get(k) || groups.set(k, []).get(k)).push(e); }
    for (const [loc, g] of groups) h += `<div class="frow"><b>${loc}</b> ${g.length}× <button class="tb" data-sel="${g.map(e => e.id).join(',')}" data-lay="${g[0].layer}">${L.lang === 'en' ? 'Select' : 'Vybrat'}</button><br>${g.map(e => `<span class="ei" data-k="${TYPE_LIST[e.ti]}"></span>`).join('')}</div>`;
    c.innerHTML = h + '</div>'; c.querySelectorAll('.ei').forEach(s => s.appendChild(iconFor(s.dataset.k, 28)));
    c.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { setView(+b.dataset.v); closeModals(); });
    c.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { const ids = b.dataset.sel.split(',').map(Number); S.sel = ids; const lay = +b.dataset.lay; setView(lay); const f = S.ents.get(ids[0]); if (f) { const cc = camFor(S.view); cc.x = f.x; cc.y = f.y; } closeModals(); refreshHUD(true); });
  } else if (H.modal === 'dipl') {
    let h = `<h2>${t('diplomacy')} & ${t('trade')}</h2><table class="dt"><tr><th></th><th>${t('team')}</th><th>${t('kills')}</th><th>${t('lost')}</th><th>${t('era')}</th><th></th></tr>`;
    S.info.players.forEach(p => { if (p.id === S.pid) return; const al = snap.ally[S.pid][p.id], alive = snap.alive[p.id], st = snap.stats[p.id]; const offered = snap.offers.find(o => o.from === p.id && o.to === S.pid), sent = snap.offers.find(o => o.from === S.pid && o.to === p.id); h += `<tr><td><i class="own" style="background:${teamColor(p.id)}"></i>${p.name} ${p.ai ? '🤖' : ''}</td><td>${al ? '🤝' : '⚔'}</td><td>${st[0]}</td><td>${st[1]}</td><td>${st[3]}</td><td>${!alive ? t('dead') : al ? `<button class="tb" data-a="give" data-p="${p.id}">${t('give')} 200 ${t('iron')}</button> <button class="tb" data-a="brk" data-p="${p.id}">${t('brk')}</button>` : offered ? `<button class="tb" data-a="accept" data-p="${p.id}">${t('accept')}</button>` : sent ? '…' : `<button class="tb" data-a="propose" data-p="${p.id}">${t('propose')}</button>`}</td></tr>`; });
    h += `</table><h3>${t('exchange')}</h3><div class="ex">`; for (const [a, b] of [['iron', 'crystal'], ['iron', 'fuel'], ['crystal', 'iron'], ['crystal', 'fuel'], ['fuel', 'iron'], ['fuel', 'crystal'], ['iron', 'gold'], ['iron', 'ame'], ['gold', 'iron'], ['ame', 'iron']]) h += `<button class="tb" data-x="${a}:${b}">${t(a)} → ${t(b)}</button>`; h += '</div>';
    c.innerHTML = h;
    c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const to = +b.dataset.p, a = b.dataset.a; if (a === 'give') sendCmd({ c: 'give', to, res: { iron: 200 } }); else sendCmd({ c: 'dipl', to, act: a === 'brk' ? 'break' : a }); setTimeout(renderModal, 300); });
    c.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const [f, to] = b.dataset.x.split(':'); sendCmd({ c: 'trade', from: f, to, amt: 100 }); });
  } else if (H.modal === 'stats') { }
}
export function showGameOver(win, stats) {
  const m = $('modal'); m.classList.add('open'); H.modal = 'over';
  $('mcontent').innerHTML = `<h1 class="${win ? 'win' : 'lose'}">${win ? t('victory') : t('defeat')}</h1><table class="dt"><tr><th></th><th>${t('kills')}</th><th>${t('lost')}</th><th>${t('era')}</th></tr>${S.info.players.map(p => `<tr><td><i class="own" style="background:${teamColor(p.id)}"></i>${p.name}</td><td>${S.snap.stats[p.id][0]}</td><td>${S.snap.stats[p.id][1]}</td><td>${S.snap.stats[p.id][3]}</td></tr>`).join('')}</table><button class="big" id="goBack">${t('back')}</button>`;
  $('mclose').style.display = 'none'; $('goBack').onclick = () => { $('mclose').style.display = ''; H.menuCb && H.menuCb('quit'); };
}
