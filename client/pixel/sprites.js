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
const LEFT = new Set(['mek_worker', 'mek_air1', 'xeno_worker', 'xeno_inf1', 'xeno_inf2', 'xeno_heavy', 'xeno_sniper', 'xeno_scout', 'xeno_tank1', 'xeno_tank2', 'xeno_arty', 'xeno_walker', 'xeno_air1', 'xeno_support']);
export function imageUnit(key, team, face, frame) {
  const d = DEFS[key];
  // Xenomorfí léčitel nemá vlastní obrázek – je to větší larva
  const source = key === 'xeno_support' ? 'xeno_worker' : key;
  const im = images.get(source); if (!state.ready || !im) return null;
  const tint = d.race === 'terran' ? team : '', flip = Math.cos(face) * (LEFT.has(key) ? -1 : 1) < -0.05;
  const base = memo(`u|${key}|${tint}`, () => {
    let size = SIZE[d.role] || 32;
    if (key === 'xeno_walker') size = 104; else if (key === 'xeno_air1') size = 88; else if (key === 'xeno_worker') size = 30;
    const k = size / Math.max(im.width, im.height * 1.05), w = im.width * k, h = im.height * k;
    let cv = resample(im, w * 2.6); if (tint) cv = teamTint(cv, tint);
    return { cv, w, h };
  });
  const cv = flip ? memo(`m|${key}|${tint}`, () => mirror(base.cv)) : base.cv;
  const bob = frame % 2 ? -1.6 : 0;
  return { cv, k: base.w / cv.width, w: base.w, h: base.h, ox: -base.w / 2, oy: -base.h + d.r * .38 + bob };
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
export const imageNode = (type, v) => type === 'crystal' ? nature(v & 1 ? 'n_crystal1' : 'n_crystal2', 56) : null;
