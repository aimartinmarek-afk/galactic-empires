// Sprity z dodaných obrázků (client/img). Dokud se nenačtou, hra použije kreslené náhrady.
import { DEFS } from '../../shared/data.js';
import { setGround } from './terrain.js';

const images = new Map();
let manifest = null;
export const state = { ready: false };
const waiting = [];
export const onSpritesReady = fn => state.ready ? fn() : waiting.push(fn);

async function load() {
  manifest = await (await fetch('img/manifest.json')).json();
  const one = name => new Promise(done => { const im = new Image(); im.onload = () => { images.set(name, im); done(); }; im.onerror = done; im.src = `img/${name}.png`; });
  for (const extra of ['anim', 'frames', 'walk', 'crystals', 'krys', 'cycles', 'dirs']) Object.assign(manifest, await (await fetch(`img/${extra}.json`)).json());
  await Promise.all([...Object.keys(manifest), 'ground'].map(one));
  const g = images.get('ground');
  if (g) { const cv = canvas(g.width, g.height), c = cv.getContext('2d'); c.drawImage(g, 0, 0); setGround(c.getImageData(0, 0, g.width, g.height)); }
  state.ready = true; waiting.splice(0).forEach(fn => fn());
}
if (typeof window !== 'undefined' && typeof Image !== 'undefined') load().catch(e => console.warn('sprity se nenačetly', e));

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// zmenšení po polovinách, aby jemné detaily neblikaly
function resample(src, width) {
  let cur = src, w = src.width, h = src.height;
  const target = Math.min(w, Math.max(8, Math.round(width)));
  for (;;) {
    const nw = Math.max(target, Math.ceil(w / 2)), nh = Math.max(1, Math.round(h * nw / w));
    const cv = canvas(nw, nh), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, nw, nh);
    cur = cv; w = nw; h = nh; if (nw <= target) return cv;
  }
}
const mirror = src => { const cv = canvas(src.width, src.height), g = cv.getContext('2d'); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return cv; };

// modré panely Terranů dostanou barvu hráče
function teamTint(src, team) {
  const n = parseInt(team.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], max = Math.max(...c);
  if (c[2] === max && c[2] - c[0] > 60 && c[1] < 190) return src; // modrý hráč: původní barvy
  const cv = canvas(src.width, src.height), g = cv.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    if (b > r + 55 && b > gg + 15) { const light = b / 255, sat = Math.min(1, (b - r) / 160); for (let k = 0; k < 3; k++) { const v = c[k] * light * 1.1 + Math.max(0, light - .72) * 420; d[i + k] = d[i + k] * (1 - sat) + v * sat; } }
  }
  g.putImageData(im, 0, 0); return cv;
}

const cache = new Map();
const memo = (id, fn) => { let v = cache.get(id); if (!v) cache.set(id, v = fn()); return v; };

// ---------------------------------------------------------------- budovy
const GUN_FACE = { terran_b_turret: 1, mek_b_turret: 1, xeno_b_turret: 1, terran_b_orbital: 1, mek_b_orbital: -1, xeno_b_orbital: 1 };
export function imageBuilding(key, team) {
  const im = images.get(key); if (!state.ready || !im) return null;
  const d = DEFS[key], tint = d.race === 'terran' ? team : '';
  return memo(`b|${key}|${tint}`, () => {
    const ratio = im.height / im.width;
    const w = Math.min(d.w * 32 * 1.32, d.h * 32 * 1.8 / ratio), h = w * ratio, k0 = w / im.width;
    let cv = resample(im, w * 2.4); if (tint) cv = teamTint(cv, tint);
    return { cv, k: w / cv.width, w, h, image: true, turret: false, face: GUN_FACE[key] || 0, topY: d.role === 'turret' || d.role === 'orbital' ? h * .74 : 0, vents: (manifest[key].vents || []).map(([x, y]) => [x * k0, y * k0]) };
  });
}

// ---------------------------------------------------------------- jednotky
const SIZE = { worker: 35, inf1: 35, inf2: 38, sniper: 42, heavy: 41, support: 36, scout: 42, tank1: 52, tank2: 66, arty: 60, walker: 84, air1: 68 };
const LEFT = new Set(['mek_worker', 'mek_air1', 'xeno_worker', 'xeno_inf1', 'xeno_inf2', 'xeno_heavy', 'xeno_sniper', 'xeno_scout', 'xeno_tank1', 'xeno_tank2', 'xeno_arty', 'xeno_walker', 'xeno_air1']);
export function imageUnit(key, team, face, anim) {
  const d = DEFS[key];
  // ve hře (ne v ikonách) mají pěchota a drobní tvorové opravdové fáze chůze a lehká pěchota i střelby
  if (anim && anim.s) { const a = walkUnit(key, d, team, face, anim); if (a) return a; }
  const im = images.get(key); if (!state.ready || !im) return null;
  const tint = d.race === 'terran' ? team : '', flip = Math.cos(face) * (LEFT.has(key) ? -1 : 1) < -0.05;
  const base = memo(`u|${key}|${tint}`, () => {
    let size = SIZE[d.role] || 32;
    if (key === 'xeno_walker') size = 104; else if (key === 'xeno_air1') size = 88; else if (key === 'xeno_worker') size = 30;
    const k = size / Math.max(im.width, im.height * 1.05), w = im.width * k, h = im.height * k;
    let cv = resample(im, w * 2.6); if (tint) cv = teamTint(cv, tint);
    return { cv, w, h };
  });
  const cv = flip ? memo(`m|${key}|${tint}`, () => mirror(base.cv)) : base.cv;
  return { cv, k: base.w / cv.width, w: base.w, h: base.h, ox: -base.w / 2, oy: -base.h + d.r * .38, image: true };
}

// ---------------------------------------------------------------- příroda a suroviny
function nature(name, width) {
  const im = images.get(name); if (!state.ready || !im) return null;
  return memo(`n|${name}|${width}`, () => { const cv = resample(im, width * 2.4), h = width * im.height / im.width; return { cv, k: width / cv.width, w: width, h }; });
}
export function imageDeco(biome, kind, v) {
  if (kind === 'rock') return nature('rock' + (v & 3), [52, 50, 44, 46][v & 3]);
  if (!['green', 'jungle', 'ocean'].includes(biome)) return null;
  const k = biome === 'jungle' ? 1.2 : 1;
  return nature(['n_pine1', 'n_pine2', 'n_pine3', 'n_tree'][v & 3], Math.round([34, 38, 36, 50][v & 3] * k));
}
export function imageNode(type, v, amount = 1000) {
  const stage = amount < 300 ? 0 : amount < 650 ? 1 : 2, art = nature(`node_${type}_${stage}`, [34, 46, type === 'fuel' ? 58 : 54][stage]);
  return art && { ...art, image: true };
}

// ---------------------------------------------------------------- snímky chůze, střelby a pádu
const ANIM_H = { inf1: 34, walker: 80 };
const height = d => ANIM_H[d.role] * (d.race === 'xeno' && d.role === 'inf1' ? .9 : 1);
function frame(name, team, flip) {
  const im = images.get(name);
  const base = team ? memo(`f|${name}|${team}`, () => { const cv = canvas(im.width, im.height); cv.getContext('2d').drawImage(im, 0, 0); return teamTint(cv, team); }) : im;
  return flip ? memo(`fm|${name}|${team}`, () => mirror(base)) : base;
}
// výška (nebo u nízkých tvorů šířka) ve světových pixelech
const WALK_H = { worker: 34, inf1: 36, sniper: 36, heavy: 41, inf2: 39 };
// Krystalidi: [rozměr, 'w' = podle šířky / 'h' = podle výšky]
const KRYS = { worker: [43, 'h'], inf1: [45, 'h'], sniper: [47, 'h'], heavy: [50, 'h'], support: [50, 'h'], inf2: [46, 'h'], scout: [54, 'w'], walker: [94, 'h'], air1: [76, 'w'], tank1: [58, 'w'], tank2: [70, 'w'] };
// osm směrů od východu po směru hodin: [uložený směr J, JV, V, SV, S; zrcadlit]
const OCTANT = [[2, 0], [1, 0], [0, 0], [1, 1], [2, 1], [3, 1], [4, 0], [3, 0]];
// totéž pro terranskou pěchotu (podle výšky)
const DIRS = { terran_inf1: [41, 'h'], terran_inf2: [42, 'h'], terran_sniper: [42, 'h'], terran_heavy: [47, 'h'], terran_support: [40, 'h'] };
function dirUnit(key, d, team, face, anim) {
  const ref = manifest[`dir_${key}_2_0`];
  if (!ref) return null;
  const [dir, flip] = OCTANT[((Math.round(face / (Math.PI / 4)) % 8) + 8) % 8], count = manifest[`dir_${key}_${dir}_0`].n;
  const name = `dir_${key}_${dir}_${anim.s === 'walk' ? anim.i % count : 0}`, m = manifest[name];
  if (!images.get(name)) return null;
  const [size, by] = DIRS[key] || KRYS[d.role], k = size / (by === 'w' ? ref.w : ref.h), w = m.w * k, h = m.h * k, ax = m.ax * k;
  return { cv: frame(name, d.race === 'terran' ? team : '', !!flip), k, w, h, ox: -(flip ? w - ax : ax), oy: -h - m.dy * k + d.r * .38, image: true, animated: anim.s === 'walk' };
}
function walkUnit(key, d, team, face, anim) {
  if (!state.ready) return null;
  const turned = dirUnit(key, d, team, face, anim); if (turned) return turned;
  const tint = d.race === 'terran' ? team : '', flip = Math.cos(face) * (LEFT.has(key) ? -1 : 1) < -0.05;
  const first = images.get(`walk_${key}_0`) && manifest[`walk_${key}_0`];
  const shot = `an_${key}_fire${anim.i % 4}`, base = `an_${key}_fire0`;
  // střelba lehké pěchoty (staré xeno snímky vypadají jako jiný tvor, ti se jen trhnou)
  const firing = anim.s === 'fire' && d.role === 'inf1' && d.race !== 'xeno' && images.get(shot) && images.get(base);
  if (!firing && !first) return null;
  let name = shot, k = firing ? WALK_H.inf1 * (d.race === 'krys' ? 1.05 : .94) / manifest[base].h : 0;
  if (!firing) {
    const count = first.n || (manifest[`walk_${key}_7`] ? 8 : 7), own = d.race === 'krys' && KRYS[d.role];
    name = `walk_${key}_${anim.s === 'walk' ? anim.i % count : 0}`;
    k = own ? own[0] / (own[1] === 'w' ? first.w : first.h) : key === 'xeno_worker' ? 32 / first.w : d.role === 'scout' ? 44 / first.w : WALK_H[d.role] / first.h;
  }
  const m = manifest[name], w = m.w * k, h = m.h * k, ax = m.ax * k;
  return { cv: frame(name, tint, flip), k, w, h, ox: -(flip ? w - ax : ax), oy: -h - (m.dy || 0) * k + d.r * .38, image: true, animated: firing || anim.s === 'walk' };
}

export const fireArt = i => { const im = images.get(`fire_${i}`); return state.ready && im || null; };

// ---------------------------------------------------------------- animace: stavba, trosky, padlí
function exact(name, width) {
  const im = images.get(name); if (!state.ready || !im) return null;
  return memo(`a|${name}|${width}`, () => ({ cv: im, w: width, h: width * im.height / im.width }));
}
export const stageCount = race => race === 'mek' ? 3 : 4;
// některé budovy mají vlastní fáze stavby; width = šířka hotové budovy
export function ownStage(key, prog, width) {
  if (!state.ready || !images.get(`stage_${key}_0`)) return null;
  const i = Math.max(0, Math.min(6, Math.floor(prog * 7))), name = `stage_${key}_${i}`;
  return exact(name, Math.round(width * manifest[name].w / manifest[key].w));
}
export const stageArt = (race, i, width) => exact(`stage_${race}_${i}`, width);
export const rubbleArt = (race, width) => exact(`rubble_${race}`, width);
export function corpseArt(key, age = 99) {
  const d = DEFS[key]; if (!d || !state.ready) return null;
  // pád po snímcích: pěchota a mechy padají, tanky nejdřív hoří
  const tank = ['tank1', 'tank2', 'arty'].includes(d.role);
  const name = tank ? `an_${d.race}_tank_die${age < 4 ? 0 : 1}` : `an_${d.race}_${d.role}_die${d.role === 'walker' ? (age < .5 ? 0 : age < 2.5 ? 1 : 2) : age < .18 ? 0 : age < .38 ? 1 : 2}`;
  if (images.get(name)) {
    const m = manifest[name];
    const k = tank ? (SIZE[d.role] || 50) * .95 / m.w : height(d) / manifest[`an_${d.race}_${d.role}_walk0`].h;
    return exact(name, m.w * k);
  }
  const size = key === 'xeno_walker' ? 96 : key === 'xeno_air1' ? 70 : (SIZE[d.role] || 32) * (d.r < 14 ? .85 : .95);
  return exact(`dead_${d.race}_${d.role}`, size);
}

// ---------------------------------------------------------------- planety ve vesmíru: 12 snímků otáčení
const PLANET = { green: 'earth', jungle: 'earth', ocean: 'earth', desert: 'desert', lava: 'lava', ice: 'ice', toxic: 'alien', crystal: 'alien' };
export const planetStrip = biome => state.ready && images.get('planet_' + PLANET[biome]) || null;
