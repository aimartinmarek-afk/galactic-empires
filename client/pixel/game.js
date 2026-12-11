// Napojení pixel artu na hru: barvy hráčů, mezipaměť canvasů, měřítko a ukotvení.
import { Art, P, hex, hash } from './core.js';
import * as TB from './buildings.js';
import * as MK from './mek.js';
import * as XB from './xeno.js';
import * as U from './units.js';
import { terran, trooper, mek, xeno } from './rig.js';
import { realistic, soften } from './fx.js';
import { punch } from './decor.js';
import { imageBuilding, imageUnit, imageDeco, imageNode, onSpritesReady, state as sprites } from './sprites.js';
export { onSpritesReady };
export { stageCount, stageArt, rubbleArt, corpseArt, planetStrip, fireArt, ownStage } from './sprites.js';
import { paintChunk, CHUNK } from './terrain.js';
import { DEFS, BIOMES } from '../../shared/data.js';

export { CHUNK };
export const UNIT_K = .9;                       // světových px na pixel artu
export const DIRS = 8;

// týmová barva nahradí modrou (Terrané), tyrkys (Mekanoidi) a záři (Xenomorfové)
const mixc = (a, b, k) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
const teamRamp = h => { const c = hex(h), k = [0, 0, 0], w = [255, 255, 255]; return [mixc(c, k, .78), mixc(c, k, .62), mixc(c, k, .45), mixc(c, k, .24), mixc(c, k, .04), mixc(c, w, .38), mixc(c, w, .82)]; };
function withTeam(race, team, fn) {
  const target = race === 'terran' ? P.blue : race === 'mek' ? MK.T : P.glow, keep = target.slice();
  target.splice(0, 7, ...teamRamp(team));
  try { return fn(); } finally { target.splice(0, 7, ...keep); }
}
const opaque = a => { let l = a.w, r = 0, t = a.h, b = 0; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (a.d[(y * a.w + x) * 4 + 3]) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return { l, r, t, b }; };
function toCanvas(a, box) {
  const w = box.r - box.l + 1, h = box.b - box.t + 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(a.d.subarray(((y + box.t) * a.w + box.l) * 4, ((y + box.t) * a.w + box.l + w) * 4), y * w * 4);
  g.putImageData(im, 0, 0); return cv;
}

// ---------------------------------------------------------------- budovy
const BUILD = {
  terran: { hq: TB.hq, housing: TB.housing, power: TB.reactor, depot: TB.depot, barracks: TB.barracks, factory: TB.factory, lab: TB.lab, spaceport: TB.pad, turret: TB.turretBase, radar: TB.radar, orbital: TB.orbital },
  mek: { hq: MK.core, housing: MK.cluster, power: MK.reactorCore, depot: MK.processor, barracks: MK.foundry, factory: MK.foundry, lab: MK.cluster, spaceport: MK.matrix, turret: MK.turretBaseM, radar: MK.mast, orbital: MK.lance },
  xeno: { hq: XB.hiveMain, housing: XB.nest, power: XB.bloom, depot: XB.pit, barracks: XB.warren, factory: XB.brood, lab: XB.pit, spaceport: XB.spire, turret: XB.crawlerBase, radar: XB.sporeStalk, orbital: XB.sporeCannon },
};
// Krystalidi mají jen dodané obrázky; než se načtou, kreslí se místo nich mekanoidi
const drawn = d => d.race === 'krys' ? { ...d, race: 'mek' } : d;
const bcache = new Map();
export function buildingArt(key, team) {
  const img = imageBuilding(key, team); if (img) return img;
  const id = key + '|' + team; let s = bcache.get(id); if (s) return s;
  const d = drawn(DEFS[key]);
  const a = withTeam(d.race, team, () => { const art = BUILD[d.race][d.role](); return punch(d.race === 'xeno' ? realistic(art, 5, .45) : realistic(art, d.role.length * 7, .7)); });
  const box = opaque(a), cv = toCanvas(a, box);
  const k = Math.min(.72, d.w * 32 * 1.34 / cv.width);
  s = { cv, k, w: cv.width * k, h: cv.height * k, turret: d.role === 'turret', topY: d.role === 'turret' ? ({ terran: 36, mek: 30, xeno: 26 })[d.race] * k : 0 };
  // ústí komínů v pixelech artu → světové px od levého horního rohu spritu
  s.vents = (d.race === 'terran' ? { power: [[82, 70], [114, 94]], factory: [[114, 30], [148, 30]] }[d.role] || [] : []).map(([x, y]) => [(x - box.l) * k, (y - box.t) * k]);
  bcache.set(id, s); return s;
}
const tcache = new Map();
export function turretArt(key, team, angle) {
  const d = drawn(DEFS[key]), q = ((Math.round(angle / 6.2832 * 16) % 16) + 16) % 16, id = `${d.race}|${team}|${q}`; let s = tcache.get(id); if (s) return s;
  const a = withTeam(d.race, team, () => {
    const ang = q / 16 * 6.2832;
    if (d.race === 'terran') return terran.turret(ang);
    return d.race === 'mek' ? mek.drone(ang, 0, 3) : xeno.bug(ang, 0, 'sniper');
  });
  s = { cv: toCanvas(a, { l: 0, r: a.w - 1, t: 0, b: a.h - 1 }), ax: a.anchor ? a.anchor.x : a.w / 2, ay: a.anchor ? a.anchor.y : a.h * .66 };
  tcache.set(id, s); return s;
}

// ---------------------------------------------------------------- jednotky
function drawUnit(d, ang, tang, frame, left) {
  const r = d.role;
  if (d.race === 'terran') {
    if (r === 'worker' || r.startsWith('inf') || r === 'sniper' || r === 'heavy' || r === 'support') return trooper(r, frame, left);
    if (r === 'scout') return terran.scout(ang);
    if (r === 'tank1') return terran.tank(ang, tang, { len: 36, wid: 11, gun: 24 });
    if (r === 'tank2') return terran.tank(ang, tang, { len: 46, wid: 14, gun: 30, big: 1 });
    if (r === 'arty') return terran.tank(ang, tang, { len: 40, wid: 12, gun: 30, arty: 1 });
    if (r === 'walker') return terran.walker(ang, frame);
    return terran.gunship(ang, frame);
  }
  if (d.race === 'mek') {
    if (r === 'worker') return mek.worker(ang, frame);
    if (r === 'scout') return mek.drone(ang, frame, 0);
    if (r === 'air1') return mek.drone(ang, frame, 3);
    if (r === 'tank1') return mek.hover(ang, tang);
    if (r === 'tank2') return mek.spider(ang, frame, 0);
    if (r === 'arty') return mek.spider(ang, frame, 1);
    if (r === 'walker') return mek.titan(ang, frame);
    return mek.robot(ang, frame, r);
  }
  if (r === 'worker') return xeno.larva(ang, frame);
  if (r === 'inf1') return xeno.beast(ang, frame, 1);
  if (r === 'scout') return xeno.beast(ang, frame, .85);
  if (r === 'tank1') return xeno.beast(ang, frame, 1.55);
  if (r === 'heavy') return xeno.beetle(ang, frame);
  if (r === 'tank2') return xeno.worm(ang, frame);
  if (r === 'walker') return xeno.behemoth(ang, frame);
  if (r === 'air1') return xeno.flyer(ang, frame);
  return xeno.bug(ang, frame, r);
}
const ucache = new Map();
const isTrooper = d => d.race === 'terran' && (d.role === 'worker' || d.role.startsWith('inf') || d.role === 'sniper' || d.role === 'heavy' || d.role === 'support');
const hasTurret = d => (d.race === 'terran' && (d.role === 'tank1' || d.role === 'tank2' || d.role === 'arty')) || (d.race === 'mek' && d.role === 'tank1');
export const dirOf = a => ((Math.round(a / 6.2832 * DIRS) % DIRS) + DIRS) % DIRS;
export function unitArt(key, team, face, turretFace, frame) {
  const img = imageUnit(key, team, face, frame); if (img) return img;
  if (typeof frame === 'object') frame = frame.s === 'idle' ? 0 : frame.i;
  const d = drawn(DEFS[key]), troop = isTrooper(d);
  const left = troop && Math.cos(face) < 0;
  const dir = troop ? (left ? 1 : 0) : dirOf(face), tdir = hasTurret(d) ? dirOf(turretFace) : dir, f = frame % 4;
  const id = `${key}|${team}|${dir}|${tdir}|${f}`; let s = ucache.get(id); if (s) return s;
  const a = withTeam(d.race, team, () => { const art = drawUnit(d, dir / DIRS * 6.2832, tdir / DIRS * 6.2832, f, left); return punch(troop ? art : d.race === 'xeno' ? soften(art, .45, .15) : realistic(art, 3, .5)); });
  const an = a.anchor || { x: a.w / 2, y: a.h * .66 };
  const box = opaque(a), cv = toCanvas(a, box);
  const k = troop ? UNIT_K + .06 : UNIT_K;
  // (ox, oy) = levý horní roh vůči bodu na zemi, ve světových px
  s = { cv, k, ox: (box.l - an.x) * k, oy: (box.t - an.y) * k, w: cv.width * k, h: cv.height * k };
  ucache.set(id, s); return s;
}

// ---------------------------------------------------------------- příroda a suroviny
const dcache = new Map();
const wrap = (a, k) => { punch(a, 1.24, 1.12); const box = opaque(a), cv = toCanvas(a, box); return { cv, k, w: cv.width * k, h: cv.height * k }; };
const tinted = (base, color) => { const c = hex(color); return [mixc(c, [0, 0, 0], .72), mixc(c, [0, 0, 0], .52), mixc(c, [0, 0, 0], .32), mixc(c, [0, 0, 0], .14), color, mixc(c, [255, 250, 220], .24), mixc(c, [255, 255, 255], .55)]; };
function withPal(target, ramp, fn) { const keep = target.slice(); target.splice(0, 7, ...ramp); try { return fn(); } finally { target.splice(0, 7, ...keep); } }
export const usesPixelDeco = (biome, kind) => kind === 'rock' ? !['crystal', 'iceSpire'].includes(BIOMES[biome].deco) : ['tree', 'bigtree', 'palm'].includes(BIOMES[biome].deco);
export function decoArt(biome, kind, v) {
  const img = imageDeco(biome, kind, v); if (img) return img;
  const id = `${biome}|${kind}|${v}`; let s = dcache.get(id); if (s) return s;
  const B = BIOMES[biome];
  if (kind === 'rock') s = wrap(withPal(P.rock, tinted(P.rock, mixc(hex(B.rk[1] || B.rk[0]), [24, 24, 20], .28)), () => soften(U.rock(v * 3 + 1, 11 + (v % 3) * 2), .4, .2)), .66);
  else if (B.liquid === 'ice') s = wrap(withPal(P.pine, ['#16222c', '#2c4250', '#456270', '#668692', '#8caab2', '#b8d0d6', '#eef8fa'], () => U.pine(v * 7 + 3, 52 + v * 7)), .85);
  else s = wrap(U.pine(v * 7 + 3, (B.deco === 'bigtree' ? 66 : 50) + v * 7), .82);
  dcache.set(id, s); return s;
}
export function nodeArt(type, v, amount) {
  const img = imageNode(type, v, amount); if (img) return img;
  const id = `n|${type}|${v}`; let s = dcache.get(id); if (s) return s;
  let a;
  if (type === 'crystal') a = U.crystals(v + 1);
  else {
    a = new Art(80, 60);
    if (type === 'iron') {
      a.sculpt([[24, 38, 14, 11, 0], [48, 40, 17, 12, 2], [36, 28, 15, 13, 4], [60, 36, 10, 8, 1], [38, 44, 11, 7, 6]], P.rock, { bump: 9, seed: v + 2 });
      for (let i = 0; i < 26; i++) { const x = 14 + hash(i, v) * 52 | 0, y = 20 + hash(i, v, 2) * 28 | 0; if (a.has(x, y) && a.has(x + 2, y + 1)) { a.rect(x, y, 2, 2, '#c87c40'); a.px(x, y, '#ffd49c'); a.px(x + 2, y + 1, '#6c3c1c'); } }
    } else {
      a.sculpt(Array.from({ length: 9 }, (_, i) => [Math.round(40 + Math.cos(i / 9 * 6.283) * 19), Math.round(36 + Math.sin(i / 9 * 6.283) * 9), 10, 7, Math.sin(i / 9 * 6.283) * 4]), P.slate, { bump: 5, seed: v });
      a.ell(40, 34, 13, 6, '#142408'); a.ell(40, 34, 10, 4, '#4c7c14'); a.ell(38, 33, 6, 2, '#9cdc34'); a.ell(36, 33, 2, 1, '#e8ff9c');
    }
  }
  s = wrap(a, type === 'crystal' ? .6 : .62); dcache.set(id, s); return s;
}

// ---------------------------------------------------------------- terén
// vrací canvas bloku nebo null, pokud na něj v tomto snímku nezbyl čas
let budget = 0;
export function terrainBudget(ms) { budget = ms; }
export function chunkCanvas(p, cx, cy) {
  if (!p.chunks || p.chunkImg !== sprites.ready) { p.chunks = new Map(); p.chunkImg = sprites.ready; }
  const id = cx + ',' + cy; let cv = p.chunks.get(id); if (cv) return cv;
  if (budget <= 0) return null;
  const t0 = performance.now(), N = CHUNK * 32;
  cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), im = g.createImageData(N, N); im.data.set(paintChunk(p, cx, cy)); g.putImageData(im, 0, 0);
  p.chunks.set(id, cv); budget -= performance.now() - t0; return cv;
}
