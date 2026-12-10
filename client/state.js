// Klientský stav hry: příjem snímků (lokální simulace nebo server), mlha války, paměť, příkazy, ukládání.
import { DEFS, TYPE_LIST, TILE, TECHS, RACES, BIOMES } from '../shared/data.js';
import { Game, decodeTiles } from '../shared/sim.js';

export const S = {
  mode: null, info: null, pid: 0, planets: [], space: null, ents: new Map(), mem: new Map(), snap: null, view: -1, lastPlanet: 0, cams: {}, sel: [], groups: {}, ws: null, game: null, log: [], paused: false,
  fxq: [], notes: [], chat: [], t0: 0, over: null, speed: 1, tickRate: 20, lastSnapAt: 0, fogDirty: true, tick: 0, alertPos: null, spaceVis: null, spaceCell: 64, scw: 0, shw: 0,
};
export const defOf = e => DEFS[TYPE_LIST[e.ti]];
export const me = () => S.info.players[S.pid];
export const raceOf = () => RACES[me().race];
export const teamColor = o => { const c = S.info.players[o]; return c ? PLAYER_COLORS_[c.color % PLAYER_COLORS_.length] : '#888'; };
const PLAYER_COLORS_ = ['#3b8cff', '#ff4a4a', '#37d67a', '#ffd23b', '#c45bff', '#ff9a2e', '#2ee6e6', '#ff6fb5', '#a8d83b', '#8f9bb3', '#b5651d', '#ffffff', '#00a86b', '#e0457b', '#5b5bd6', '#d4a017'];
export const isAlly = o => o === S.pid || (o >= 0 && S.snap && S.snap.ally[S.pid][o]);
export const isEnemy = o => o >= 0 && !isAlly(o);

export function initWorld(info, pid) {
  S.info = info; S.pid = pid; S.space = info.space; S.ents.clear(); S.mem.clear(); S.sel = []; S.groups = {}; S.fxq = []; S.notes = []; S.chat = []; S.over = null; S.snap = null; S.tick = 0;
  S.planets = info.planets.map(p => ({ ...p, tiles: decodeTiles(p.tiles), vis: new Uint8Array(p.w * p.h), storm: 0, fogCanvas: null }));
  S.scw = Math.ceil(info.space.W / S.spaceCell); S.shw = Math.ceil(info.space.H / S.spaceCell); S.spaceVis = new Uint8Array(S.scw * S.shw);
  S.view = pid; S.lastPlanet = pid; S.cams = {}; S.fogDirty = true; S.t0 = performance.now();
}
export function camFor(v) {
  let c = S.cams[v]; if (c) return c;
  if (v === -1) { const hp = S.planets[S.pid]; c = { x: hp ? hp.x : S.space.W / 2, y: hp ? hp.y : S.space.H / 2, z: .45 }; }
  else { const p = S.planets[v]; const home = [...S.ents.values()].find(e => e.owner === S.pid && e.layer === v && defOf(e).k === 'b'); c = { x: home ? home.x : p.w * 16, y: home ? home.y : p.h * 16, z: 1.5 }; }
  S.cams[v] = c; return c;
}
// ---------- příjem snímků ----------
export function applySnapshot(s) {
  S.snap = s; S.tick = s.tick; const seen = new Set();
  for (const r of s.ents) {
    const [id, ti, owner, layer, x, y, face, hp, sh, fl, tf, ex] = r; seen.add(id);
    let e = S.ents.get(id);
    if (!e) { e = { id, rx: x, ry: y, rface: face, rtf: tf, born: performance.now(), anim: 0 }; S.ents.set(id, e); }
    if (e.layer !== layer) { e.rx = x; e.ry = y; }
    Object.assign(e, { ti, owner, layer, x, y, face, hp, sh, fl, tf, ex, def: DEFS[TYPE_LIST[ti]] });
    const k = e.def.k; if ((k === 'b' || k === 'n') && owner !== S.pid) S.mem.set(id, e);
  }
  for (const [id, e] of S.ents) if (!seen.has(id)) { S.ents.delete(id); }
  // paměť: zmizelé budovy/suroviny v dohledu odstraň
  for (const p of S.planets) p.storm = s.storm[p.id];
  updateFog();
  for (const [id, e] of S.mem) if (!seen.has(id)) { const p = S.planets[e.layer]; const tx = (e.x / TILE) | 0, ty = (e.y / TILE) | 0; if (p && p.vis[ty * p.w + tx] === 2) S.mem.delete(id); }
  for (const ev of s.ev) { S.fxq.push(ev); if (ev.e === 'die' && ev.k === 'b') S.mem.delete(ev.id); }
  for (const n of s.notes) S.notes.push(n);
  if (s.over && !S.over) S.over = s.over;
  S.sel = S.sel.filter(id => S.ents.has(id) && S.ents.get(id).owner === S.pid);
  S.lastSnapAt = performance.now();
}
export function updateFog() {
  for (const p of S.planets) { const v = p.vis; for (let i = 0; i < v.length; i++) if (v[i] === 2) v[i] = 1; }
  const sv = S.spaceVis; for (let i = 0; i < sv.length; i++) if (sv[i] === 2) sv[i] = 1;
  for (const e of S.ents.values()) {
    if (!isAlly(e.owner) || e.def.k === 'n') continue;
    const d = e.def; if (e.def.k === 'b' && e.fl & 4) continue;
    if (e.layer < 0) { const R = (d.sight || 600) / S.spaceCell, cx = e.x / S.spaceCell, cy = e.y / S.spaceCell; for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(S.shw - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(S.scw - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) sv[y * S.scw + x] = 2; }
    else { const p = S.planets[e.layer], R = (d.sight || 8) * (p.storm ? .65 : 1), cx = e.x / TILE, cy = e.y / TILE; for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(p.h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(p.w - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) p.vis[y * p.w + x] = 2; }
  }
  for (const p of S.planets) { const own = S.snap.planetsOwned[p.id]; if (own && own.some(o => isAlly(o))) { const R = (p.r + 700) / S.spaceCell, cx = p.x / S.spaceCell, cy = p.y / S.spaceCell; for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(S.shw - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(S.scw - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) sv[y * S.scw + x] = 2; } }
  S.fogDirty = true;
}
// ---------- příkazy ----------
export function sendCmd(c) {
  if (S.mode === 'local') { S.log.push({ t: S.game.tick, c }); S.game.command(S.pid, c); }
  else if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify({ t: 'cmd', c }));
}
// ---------- lokální simulace ----------
let loop = null;
export function startLocal(setup, replay) {
  stopAll(); S.mode = 'local'; S.log = []; S.setup = setup;
  S.game = new Game(setup); initWorld(S.game.staticInfo(), 0);
  S.game.snapshot && applySnapshot(S.game.snapshot(0)); S.game.clearEvents();
  if (replay) { const upto = replay.tick; let li = 0; const L = replay.log; while (S.game.tick < upto) { while (li < L.length && L[li].t <= S.game.tick) { S.game.command(0, L[li].c); li++; } S.game.step(); S.game.events.length = 0; } S.log = L.slice(); S.snap = null; applySnapshot(S.game.snapshot(0)); }
  let acc = 0, last = performance.now();
  loop = setInterval(() => {
    const now = performance.now(), dt = Math.min(250, now - last); last = now; if (S.paused || !S.game) return;
    acc += dt * S.speed; let n = 0;
    try { while (acc >= 50 && n < 8) { acc -= 50; S.game.step(); n++; if (S.game.tick % 2 === 0 || S.game.over) { applySnapshot(S.game.snapshot(0)); S.game.clearEvents(); } } } catch (e) { console.error('[GE sim]', e); (window.__geErrs = window.__geErrs || []).push('sim: ' + e.message + ' @ ' + ((e.stack || '').split('\n')[1] || '').trim()); }
    if (acc > 400) acc = 0;
  }, 25);
}
export function stopAll() { if (loop) clearInterval(loop); loop = null; S.game = null; if (S.mode === 'net' && S.ws) { try { S.ws.close(); } catch { } } S.mode = null; }
export function saveGame() { if (S.mode !== 'local') return false; localStorage.setItem('ge_save', JSON.stringify({ setup: S.setup, tick: S.game.tick, log: S.log })); return true; }
export function loadSave() { const r = localStorage.getItem('ge_save'); const sv = r ? JSON.parse(r) : null; return sv && sv.setup.v === 2 ? sv : null; } // starší uložení by se s novými pravidly přehrálo jinak
// ---------- pomocné dotazy ----------
export function selEnts() { return S.sel.map(id => S.ents.get(id)).filter(Boolean); }
export function ownCountOn(layer) { let u = 0, b = 0, s = 0; for (const e of S.ents.values()) if (e.owner === S.pid && e.layer === layer) { const k = e.def.k; if (k === 'u') u++; else if (k === 'b') b++; else s++; } return { u, b, s }; }
export function orbitShips(layer) { const p = S.planets[layer], out = []; for (const e of S.ents.values()) if (e.layer === -1 && e.owner === S.pid && Math.hypot(e.x - p.x, e.y - p.y) < p.r + 300) out.push(e); return out; }
