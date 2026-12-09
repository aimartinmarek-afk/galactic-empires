// Procedurální pixel art: budovy, terén (atlas dlaždic), překážky, suroviny, planety a vesmírné pozadí.
import { Pix, hex, mix, shade, rgb, h2, vn, fbm, newCanvas } from './px.js';
import { RACES, DEFS, BIOMES, T } from '../shared/data.js';

const TEAM = 205;
// ---------------------------------------------------------------- budovy
const HGT = { hq: 30, housing: 20, power: 24, depot: 16, barracks: 20, factory: 26, lab: 22, spaceport: 22, turret: 12, radar: 14, orbital: 30 };
const bcache = new Map();
export function buildingSprite(key) {
  let s = bcache.get(key); if (s) return s;
  const d = DEFS[key], role = d.role, st = RACES[d.race].style, pl = RACES[d.race].pal, hg = HGT[role] || 18;
  const w = d.w * 32, h = d.h * 32, W = w + 8, H = h + hg + 8, p = new Pix(W, H);
  const rx = 4, ry = 4 + 0; // střecha
  const wallCol = st === 'organic' ? mix(pl.hull2, pl.dark, .25) : pl.hull2, roofCol = st === 'organic' ? pl.hull : pl.hull;
  const T_ = (m, o) => p.fill(m, TEAM, { team: true, bevel: 2, ...o });
  // základní kvádr
  const roofM = p.mask(), wallM = p.mask();
  if (st === 'steel') { roofM.rect(rx, ry, w, h); wallM.rect(rx, ry + h, w, hg); }
  else if (st === 'machine') { const c = 6; roofM.poly([[rx + c, ry], [rx + w - c, ry], [rx + w, ry + c], [rx + w, ry + h - c], [rx + w - c, ry + h], [rx + c, ry + h], [rx, ry + h - c], [rx, ry + c]]); wallM.poly([[rx, ry + h - c], [rx + c, ry + h], [rx + w - c, ry + h], [rx + w, ry + h - c], [rx + w, ry + h - c + hg], [rx + w - c, ry + h + hg], [rx + c, ry + h + hg], [rx, ry + h - c + hg]]); }
  else { roofM.ell(rx + w / 2, ry + h / 2, w / 2, h / 2); wallM.rect(rx + w * .06, ry + h / 2, w * .88, hg + h / 2 - 2); wallM.ell(rx + w / 2, ry + h + hg - h * .5 + h * .5 - 2, w / 2 - 1, h / 2 * .8).ell(rx + w / 2, ry + h / 2 + 2, w / 2, h / 2); }
  p.fill(wallM, wallCol, { z: 1, bevel: 4 });
  // okna / panely na stěně
  const wy = ry + h + 4, rows = hg > 22 ? 2 : 1, cols = Math.floor(w / 14);
  if (st !== 'organic') for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const lit = h2(c, r, key.length) > .35; p.drect(rx + 5 + c * 14, wy + r * 11, 8, 6, lit ? (st === 'steel' ? '#ffd27a' : pl.glow) : '#27303c', { em: lit, dz: -.5 }); }
  else for (let c = 0; c < cols; c++) p.fill(p.mask().ell(rx + 10 + c * 14, ry + h + hg * .5, 3, 4), pl.accent, { z: 3, em: true, bevel: 2 });
  p.fill(roofM, roofCol, { z: 4, bevel: st === 'organic' ? 8 : 4, bh: 3, round: st === 'organic' });
  // střešní panelování
  const cx = rx + w / 2, cy = ry + h / 2;
  if (st !== 'organic') { for (let x = 16; x < w - 8; x += 22) p.dline(rx + x, ry + 4, rx + x, ry + h - 4, pl.dark); for (let y = 16; y < h - 8; y += 22) p.dline(rx + 4, ry + y, rx + w - 4, ry + y, pl.dark); }
  else for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, rr = Math.min(w, h) * .38; p.dline(cx, cy, cx + Math.cos(a) * rr * 1.2, cy + Math.sin(a) * rr, pl.accent, { dz: -.6 }); }
  T_(p.mask().rect(rx + 4, ry + 4, 14, 5), { z: 6 });
  const inset = (x, y, ww, hh, col, o = {}) => p.fill(p.mask().rect(rx + x, ry + y, ww, hh), col, { z: 6, bevel: 2, ...o });
  const dome = (x, y, r, col = '#7ad0ff') => { p.fill(p.mask().ell(rx + x, ry + y, r, r), pl.hull2, { z: 7, bevel: 4, round: true }); p.fill(p.mask().ell(rx + x, ry + y, r * .72, r * .72), col, { z: 10, bevel: r * .6, round: true, em: st !== 'steel' }); };
  const pad = (x, y, ww, hh) => { inset(x, y, ww, hh, '#46505e', { z: 5 }); p.dline(rx + x + 4, ry + y + 4, rx + x + ww - 4, ry + y + 4, '#ffcf40', { em: false, dz: .3 }); p.dline(rx + x + 4, ry + y + hh - 4, rx + x + ww - 4, ry + y + hh - 4, '#ffcf40', { dz: .3 }); p.fill(p.mask().ell(rx + x + ww / 2, ry + y + hh / 2, Math.min(ww, hh) * .3, Math.min(ww, hh) * .3), '#2c3440', { z: 5.5, bevel: 2 }); p.px(rx + x + ww / 2, ry + y + hh / 2, '#ffcf40', { em: true }); };
  const chim = (x, y) => { p.fill(p.mask().rect(rx + x, ry + y, 7, 7), pl.dark, { z: 12, bevel: 3 }); p.fill(p.mask().rect(rx + x + 1, ry + y + 1, 5, 5), '#111', { z: 11 }); };
  let top = null;
  switch (role) {
    case 'hq': pad(w * .55, 8, w * .38, h * .4); dome(w * .27, h * .4, 14); dome(w * .27, h * .4, 7, pl.glow); inset(8, h - 22, w * .4, 12, pl.dark); chim(w - 22, h - 22); p.glow(rx + 20, ry + h - 8, 1, pl.accent); for (let i = 0; i < 4; i++) p.glow(rx + w * .62 + i * 12, ry + h * .55, 1, '#ffd27a'); break;
    case 'housing': for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) inset(8 + i * 26, 8 + j * 24, 22, 18, i ^ j ? pl.hull2 : pl.metal, { z: 6 }); for (let i = 0; i < 3; i++) p.glow(rx + 14 + i * 14, ry + h - 6, 1, '#ffd27a'); break;
    case 'power': dome(w / 2, h / 2, 17, st === 'steel' ? '#5ad2ff' : pl.glow); for (let a = 0; a < 6; a++) { const an = a / 6 * 6.283; p.fill(p.mask().rect(rx + w / 2 + Math.cos(an) * 20 - 2, ry + h / 2 + Math.sin(an) * 20 - 2, 4, 4), pl.dark, { z: 8, bevel: 1 }); } break;
    case 'depot': for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { inset(8 + i * 27, 10 + j * 38, 24, 30, [pl.accent, pl.metal, pl.hull2][(i + j) % 3], { z: 7 }); p.dline(rx + 8 + i * 27, ry + 18 + j * 38, rx + 32 + i * 27, ry + 18 + j * 38, pl.dark); } break;
    case 'barracks': inset(10, h - 26, 36, 18, pl.dark, { z: 5 }); inset(14, h - 22, 28, 10, '#1a2230'); for (let i = 0; i < 3; i++) inset(10 + i * 16, 10, 12, 14, pl.metal); chim(w - 18, 10); p.fill(p.mask().rect(rx + w - 12, ry + 8, 2, 20), '#ccd', { z: 8 }); T_(p.mask().rect(rx + w - 10, ry + 8, 8, 5), { z: 9 }); break;
    case 'factory': for (let i = 0; i < 3; i++) inset(8 + i * 30, 8, 26, 30, i % 2 ? pl.hull2 : pl.metal, { z: 6 }); inset(8, h - 28, w - 16, 18, pl.dark); chim(w - 20, 6); chim(w - 34, 6); p.fill(p.mask().rect(rx + 12, ry + 36, w - 24, 3), pl.accent, { z: 8, em: true }); break;
    case 'lab': dome(w * .5, h * .4, 18, '#9ae8ff'); inset(8, h - 24, w - 16, 12, pl.dark); p.fill(p.mask().line(rx + w * .5, ry + h * .4, rx + w * .5 + 12, ry + h * .4 - 14, 2), pl.metal, { z: 14, bevel: 1 }); p.glow(rx + w * .5 + 12, ry + h * .4 - 14, 2, pl.glow); break;
    case 'spaceport': pad(8, 8, w - 16, h - 22); for (let i = 0; i < 6; i++) p.glow(rx + 12 + i * ((w - 24) / 5), ry + h - 8, 1, i % 2 ? '#ff4a4a' : '#ffffff'); p.fill(p.mask().rect(rx + w - 18, ry + 6, 10, h - 20), pl.hull2, { z: 9, bevel: 2 }); p.glow(rx + w - 13, ry + 8, 2, '#ff4a4a'); break;
    case 'turret': p.fill(p.mask().ell(cx, cy, 14, 12), pl.hull2, { z: 6, bevel: 4, round: true }); top = 'gun'; break;
    case 'radar': p.fill(p.mask().ell(cx, cy, 12, 11), pl.hull2, { z: 6, bevel: 4, round: true }); top = 'dish'; break;
    case 'orbital': p.fill(p.mask().ell(cx, cy, 30, 26), pl.dark, { z: 6, bevel: 5, round: true }); p.fill(p.mask().ell(cx, cy, 22, 19), pl.hull2, { z: 9, bevel: 5, round: true }); p.fill(p.mask().ell(cx, cy, 10, 8), pl.glow, { z: 12, em: true, bevel: 4, round: true }); for (let a = 0; a < 8; a++) { const an = a / 8 * 6.283; p.glow(cx + Math.cos(an) * 26, cy + Math.sin(an) * 22, 1, pl.accent); } top = 'orb'; break;
  }
  if (st === 'organic') { for (let i = 0; i < Math.floor(w / 18); i++) { const x = 12 + h2(i, 3, key.length) * (w - 24), y = 10 + h2(i, 9, key.length) * (h - 20); p.fill(p.mask().ell(rx + x, ry + y, 3 + h2(i, 1, 2) * 3, 3 + h2(i, 4, 2) * 3), pl.accent, { z: 9, bevel: 2, round: true, em: h2(i, 2) > .5 }); } }
  if (st === 'machine') { for (let i = 0; i < 6; i++) p.dline(rx + 6, ry + 8 + i * Math.floor(h / 7), rx + w - 6, ry + 8 + i * Math.floor(h / 7), pl.glow, { em: true, dz: 0 }); }
  p.finalize();
  s = { body: p.bake(0, [255, 255, 255], { outline: .2 }), pix: p, W, H, w, h, hg, top: null, topKind: top, teamPix: p };
  bcache.set(key, s); return s;
}
export function buildingBaked(key, teamHex) { const k = key + '|' + teamHex; let c = bcache.get(k); if (c) return c; const s = buildingSprite(key); c = s.pix.bake(0, hex(teamHex), { outline: .2 }); bcache.set(k, c); return c; }
// otočná horní část (věž, radar, hlaveň) – 48x48 směr east
const tcache = new Map();
export function buildingTop(key, teamHex, angle) {
  const d = DEFS[key], pl = RACES[d.race].pal, kind = buildingSprite(key).topKind; if (!kind) return null;
  const q = Math.round(((angle % 6.283) + 6.283) % 6.283 / 6.283 * 16) % 16, k = `${key}|${teamHex}|${q}`; let c = tcache.get(k); if (c) return c;
  const base = `${key}|${kind}`; let pix = tcache.get(base);
  if (!pix) {
    pix = new Pix(kind === 'orb' ? 90 : 56, kind === 'orb' ? 90 : 56); const S = pix.w, o = S / 2;
    if (kind === 'gun') { pix.fill(pix.mask().rect(o, o - 2, 22, 4), pl.dark, { z: 8, bevel: 1 }); pix.fill(pix.mask().rect(o + 16, o - 3, 6, 6), pl.metal, { z: 9, bevel: 2 }); pix.fill(pix.mask().ell(o, o, 9, 8), pl.hull, { z: 8, bevel: 4, round: true }); pix.fill(pix.mask().ell(o - 1, o, 5, 4), TEAM, { z: 10, team: true, bevel: 2 }); pix.px(o + 22, o, pl.glow, { em: true }); }
    else if (kind === 'dish') { pix.fill(pix.mask().ell(o, o, 14, 22), pl.metal, { z: 8, bevel: 6, round: true }); pix.fill(pix.mask().ell(o, o, 9, 17).erase().ell(o + 3, o, 7, 14).draw(), pl.hull2, { z: 7, bevel: 2 }); pix.fill(pix.mask().line(o, o, o + 14, o, 2), pl.dark, { z: 10, bevel: 1 }); pix.glow(o + 14, o, 1, pl.glow); }
    else { pix.fill(pix.mask().rect(o, o - 5, 40, 10), pl.dark, { z: 12, bevel: 3 }); pix.fill(pix.mask().rect(o + 34, o - 6, 8, 12), pl.metal, { z: 13, bevel: 2 }); pix.fill(pix.mask().rect(o + 40, o - 3, 4, 6), pl.glow, { z: 14, em: true }); pix.fill(pix.mask().ell(o, o, 14, 12), pl.hull, { z: 12, bevel: 5, round: true }); pix.fill(pix.mask().ell(o - 2, o, 7, 6), TEAM, { z: 14, team: true, bevel: 2 }); }
    pix.finalize(); tcache.set(base, pix);
  }
  c = pix.bake(q / 16 * 6.283, hex(teamHex)); tcache.set(k, c); return c;
}

// ---------------------------------------------------------------- terén
const TS = 32;
export const atlases = {};
function px(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
function tileGround(ctx, B, v, kind, ox, oy, frame, seed) {
  const cols = kind === 'g' ? B.g : kind === 'r' ? B.r : kind === 'sh' ? B.sh : B.dp;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const gx = ox + x + v * 31, gy = oy + y, n = fbm(gx / 9, gy / 9, seed + (kind === 'r' ? 5 : 0), 3), nn = h2(gx, gy, seed);
    let c = hex(cols[(n * cols.length * .98) | 0 % cols.length] || cols[0]);
    let f = .86 + n * .3 + (nn - .5) * .1;
    if (kind === 'sh' || kind === 'dp') { // kapalina – vlnění
      const wv = Math.sin((gx + frame * 8) * .35 + Math.sin(gy * .3 + frame * .6) * 2) * .5 + Math.sin((gy + frame * 5) * .5 + gx * .1) * .5; f = .85 + n * .25 + wv * .1; if (wv > .75 && kind === 'sh') f += .18;
      if (B.liquid === 'lava') { f = .8 + n * .5 + wv * .22; if (n < .42) c = hex('#2a1008'), f = .9 + nn * .3; }
    }
    px(ctx, x, y, `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`);
  }
  // drobné detaily podle biomu
  const dec = B.deco;
  if (kind === 'g' || kind === 'r') for (let i = 0; i < 14; i++) {
    const x = (h2(i, v, seed + 3) * TS) | 0, y = (h2(i, v + 7, seed + 4) * TS) | 0, r = h2(i, v, seed + 9);
    if (B.liquid === 'lava' && r > .7) { px(ctx, x, y, '#6a2a14'); px(ctx, x + 1, y, '#8a3a1a'); }
    else if (B.liquid === 'ice' || B.liquid === 'ice') { px(ctx, x, y, r > .5 ? '#ffffff' : '#bcd8ea'); }
    else if (dec === 'mesa') { px(ctx, x, y, '#a98450'); px(ctx, x + 1, y, '#e8cf8a'); }
    else if (dec === 'pylon') { if (i % 5 === 0) { ctx.fillStyle = '#3a3f47'; ctx.fillRect(x, y, 3, 1); ctx.fillRect(x, y + 1, 1, 3); } else px(ctx, x, y, '#6c727b'); }
    else if (dec === 'glowcap') { if (r > .78) { px(ctx, x, y, '#3ad8ff'); px(ctx, x + 1, y, '#1a6a9a'); } }
    else if (dec === 'crystal') { if (r > .8) { px(ctx, x, y, '#b88cff'); px(ctx, x, y - 1, '#d8c0ff'); } }
    else { px(ctx, x, y, r > .5 ? shadeStr(cols[0], 1.3) : shadeStr(cols[0], .7)); if (r > .6) px(ctx, x, y - 1, shadeStr(cols[1] || cols[0], 1.2)); }
  }
}
function shadeStr(h, f) { const c = hex(h); return `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`; }
export function biomeAtlas(biome) {
  if (atlases[biome]) return atlases[biome];
  const B = BIOMES[biome], seed = biome.length * 131 + biome.charCodeAt(0), cv = newCanvas(TS * 4, TS * 4), ctx = cv.getContext('2d');
  // řádky: 0 ground, 1 rough, 2 shallow (animovaný), 3 deep (animovaný)
  const rows = ['g', 'r', 'sh', 'dp'];
  for (let r = 0; r < 4; r++) for (let v = 0; v < 4; v++) { const t = newCanvas(TS, TS); tileGround(t.getContext('2d'), B, v, rows[r], 0, 0, v, seed); ctx.drawImage(t, v * TS, r * TS); }
  // světelný (additive) glow pro lávu
  atlases[biome] = { cv, B };
  return atlases[biome];
}
// překážky: les a skály (výška přesahuje dlaždici)
const dcache = new Map();
export function decoSprite(biome, kind, v) {
  const k = `${biome}|${kind}|${v}`; let c = dcache.get(k); if (c) return c;
  const B = BIOMES[biome], W = 56, H = 72, p = new Pix(W, H), cx = W / 2, by = H - 8, rnd = (i) => h2(i, v, biome.length * 7);
  if (kind === 'forest') {
    const col = B.fo, trunk = '#4a3322';
    const type = B.deco;
    const draw = (x, y, s, i) => {
      if (type === 'crystal' || type === 'iceSpire') { const hh = 18 * s, ww = 6 * s; p.fill(p.mask().poly([[x - ww, y], [x - ww * .4, y - hh], [x + ww * .3, y - hh * 1.1], [x + ww, y]]), type === 'crystal' ? ['#7a5aff', '#5ad2ff', '#ff7ad8'][i % 3] : ['#9fd0ea', '#cfe8f5'][i % 2], { z: 4, bevel: 3, em: false }); p.fill(p.mask().poly([[x - 1, y - 2], [x, y - hh * .9], [x + 2, y - 2]]), '#ffffff', { z: 7, bevel: 1, em: type === 'crystal' }); }
      else if (type === 'fungus' || type === 'glowcap') { const hh = 12 * s; p.fill(p.mask().rect(x - 2, y - hh, 4, hh), '#d8c8b0', { z: 3, bevel: 1 }); p.fill(p.mask().ell(x, y - hh, 9 * s, 5.5 * s), col[i % 2], { z: 5, bevel: 4, round: true }); for (let j = 0; j < 4; j++) p.px(x - 6 + j * 4 + (i % 2), y - hh - 1 + (j % 2), type === 'glowcap' ? '#6af4ff' : '#e8ff8a', { em: true, onlyOpaque: true }); }
      else if (type === 'mesa') { const hh = 14 * s; p.fill(p.mask().rect(x - 1.5, y - hh, 3, hh), '#4a7a30', { z: 3, bevel: 1 }); p.fill(p.mask().rect(x - 6, y - hh * .7, 3, 7), '#4a7a30', { z: 3, bevel: 1 }); p.fill(p.mask().rect(x + 3, y - hh * .9, 3, 7), '#4a7a30', { z: 3, bevel: 1 }); p.fill(p.mask().rect(x - 6, y - hh * .7 + 5, 12, 2), '#4a7a30', { z: 3 }); }
      else if (type === 'pylon') { const hh = 16 * s; p.fill(p.mask().rect(x - 5, y - hh, 10, hh), '#4a4f58', { z: 4, bevel: 2 }); p.fill(p.mask().rect(x - 3, y - hh * .6, 6, 2), '#38ffb0', { z: 6, em: true }); p.px(x, y - hh - 1, '#ff4a4a', { em: true }); }
      else if (type === 'spire') { const hh = 14 * s; p.fill(p.mask().poly([[x - 5, y], [x - 2, y - hh], [x + 3, y - hh * .8], [x + 6, y]]), '#2a1a18', { z: 4, bevel: 3 }); p.px(x, y - 4, '#ff7a20', { em: true }); }
      else { // jehličnan / listnatý / palma
        const hh = (type === 'bigtree' ? 30 : 22) * s;
        p.fill(p.mask().rect(x - 2, y - 8, 4, 8), trunk, { z: 2, bevel: 1 });
        if (type === 'palm') { for (let a = 0; a < 6; a++) { const an = a / 6 * 6.283; p.fill(p.mask().line(x, y - 14 * s, x + Math.cos(an) * 12 * s, y - 14 * s + Math.sin(an) * 7 * s + 3, 3), col[a % 2], { z: 5, bevel: 1 }); } }
        else if (B.liquid === 'ice' || type === 'iceSpire') { for (let j = 0; j < 3; j++) p.fill(p.mask().poly([[x - 8 + j * 1.5, y - 6 - j * 6], [x, y - 14 - j * 6 - 4], [x + 8 - j * 1.5, y - 6 - j * 6]]), j % 2 ? '#a8c8d8' : '#b8d4e0', { z: 3 + j, bevel: 3 }); }
        else if (type === 'tree' || type === 'bigtree') { for (let j = 0; j < 3; j++) p.fill(p.mask().poly([[x - 9 * s + j * 2, y - 5 - j * 7 * s], [x, y - 15 * s - j * 7 * s - 3], [x + 9 * s - j * 2, y - 5 - j * 7 * s]]), col[j % 2], { z: 3 + j * 1.5, bevel: 4, bh: 3 }); }
        else p.fill(p.mask().ell(x, y - 14 * s, 9 * s, 10 * s), col[0], { z: 4, bevel: 5, round: true });
      }
    };
    const n = 2 + (rnd(1) > .5 ? 1 : 0); for (let i = 0; i < n; i++) draw(cx - 12 + i * 13 + rnd(i + 3) * 4, by - (i % 2) * 5, .85 + rnd(i) * .5, i);
  } else { // skála
    const col = B.rk; const crystalic = B.deco === 'crystal' || B.deco === 'iceSpire';
    if (crystalic) { for (let i = 0; i < 4; i++) { const x = cx - 14 + i * 9 + rnd(i) * 3, hh = 22 + rnd(i + 4) * 26, ww = 6 + rnd(i) * 4; const cc = B.deco === 'crystal' ? (i % 2 ? '#5ad2ff' : '#8a5aff') : (i % 2 ? '#9fd0ea' : '#d6ecf8'); p.fill(p.mask().poly([[x - ww, by], [x - ww * .5, by - hh * .7], [x, by - hh], [x + ww * .6, by - hh * .6], [x + ww, by]]), cc, { z: 5, bevel: 4, bh: 3 }); p.fill(p.mask().poly([[x - 1, by - 2], [x, by - hh * .8], [x + 2, by - 2]]), '#ffffff', { z: 9, bevel: 1, em: B.deco === 'crystal' }); } }
    else {
      const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = 19 + rnd(i) * 9; pts.push([cx + Math.cos(a) * r * 1.15, by - 18 + Math.sin(a) * r * .85]); }
      p.fill(p.mask().poly(pts), col[0], { z: 3, bevel: 7, bh: 5 });
      const pts2 = pts.map(q => [cx + (q[0] - cx) * .6 - 2, by - 28 + (q[1] - (by - 18)) * .6]); p.fill(p.mask().poly(pts2), col[1], { z: 8, bevel: 5, bh: 4 });
      if (B.liquid === 'lava') for (let i = 0; i < 3; i++) p.dline(cx - 8 + i * 8, by - 4, cx - 4 + i * 8, by - 22, '#ff7a20', { em: true, dz: 0 });
      if (B.deco === 'pylon') { p.fill(p.mask().rect(cx - 3, by - 40, 6, 14), '#5a6068', { z: 10, bevel: 2 }); p.px(cx, by - 41, '#38ffb0', { em: true }); }
    }
  }
  p.finalize(); c = p.bake(0, [255, 255, 255], { outline: .3 }); dcache.set(k, c); return c;
}

// ---------------------------------------------------------------- suroviny
export function nodeSprite(type, v) {
  const k = `n|${type}|${v}`; let c = dcache.get(k); if (c) return c;
  const p = new Pix(44, 44), cx = 22, cy = 28, r = i => h2(i, v, type.length);
  if (type === 'iron') { for (let i = 0; i < 5; i++) { const x = cx - 10 + r(i) * 20, y = cy - 8 + r(i + 5) * 10, s = 6 + r(i + 9) * 6; p.fill(p.mask().poly([[x - s, y + 2], [x - s * .6, y - s * .7], [x + s * .4, y - s], [x + s, y - s * .2], [x + s * .8, y + 3]]), ['#7a6a5a', '#8a7360', '#6a5a4e'][i % 3], { z: 3 + i * .3, bevel: 3 }); p.px(x - 1, y - s * .6, '#ffd8a0', { em: true }); p.px(x + 2, y - s * .3, '#ffb070', { em: true }); } }
  else if (type === 'crystal') { for (let i = 0; i < 5; i++) { const x = cx - 11 + i * 5.5, hh = 12 + r(i) * 14, w = 3.5 + r(i + 3) * 2.5; p.fill(p.mask().poly([[x - w, cy + 4], [x - w * .4, cy - hh * .7], [x, cy - hh], [x + w * .6, cy - hh * .6], [x + w, cy + 4]]), ['#3a9aff', '#5ad2ff', '#8a7aff'][i % 3], { z: 4, bevel: 3, bh: 3, em: false }); p.px(x, cy - hh + 2, '#ffffff', { em: true }); p.dline(x, cy - hh + 2, x, cy, '#bfeaff', { em: true, dz: 0 }); } }
  else { p.fill(p.mask().ell(cx, cy, 12, 7), '#3a4a2a', { z: 2, bevel: 4, round: true }); p.fill(p.mask().ell(cx, cy - 1, 7, 4), '#101810', { z: 1, bevel: 2 }); p.fill(p.mask().ell(cx, cy - 1, 4, 2), '#b8ff4a', { z: 3, em: true }); }
  p.finalize(); c = p.bake(0, [255, 255, 255], { outline: .3 }); dcache.set(k, c); return c;
}

// ---------------------------------------------------------------- planety (pohled z vesmíru)
const pcache = new Map();
export function planetSprite(biome, seed, R = 128) {
  const k = `${biome}|${seed}`; let c = pcache.get(k); if (c) return c;
  const B = BIOMES[biome], S = R * 2, cv = newCanvas(S, S), ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), D = img.data;
  const gc = B.g.map(hex), dc = hex(B.dp[0]), sc = hex(B.sh[0]), rk = hex(B.rk[0]), fo = hex(B.fo[0]);
  const lx = -.55, ly = -.5, lz = .67;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (x + .5 - R) / R, ny = (y + .5 - R) / R, rr = nx * nx + ny * ny; if (rr > 1) continue;
    const nz = Math.sqrt(1 - rr), lon = Math.atan2(nx, nz), lat = Math.asin(ny);
    const u = lon * 2.2 + seed * 3, v = lat * 3.2, e = fbm(u * 1.1, v * 1.3 + 4, seed, 5), m = fbm(u * 2.2 + 9, v * 2.4, seed + 3, 3);
    let col;
    if (e < B.lake * .7 + .12) col = e < B.lake * .5 + .08 ? dc : sc;
    else if (e > .66) col = rk; else if (m > .6 && B.forest > 0) col = fo; else col = gc[(m * 3) | 0 % 3] || gc[0];
    if (B.liquid === 'ice' && Math.abs(lat) > .9 - fbm(u, v, seed, 2) * .3) col = [235, 245, 255];
    let li = Math.max(0, nx * lx + ny * ly + nz * lz); const f = .12 + li * 1.0;
    let r = col[0] * f, g = col[1] * f, b = col[2] * f;
    if (B.liquid === 'lava' && col === dc) { r = col[0] * (.7 + li * .5); g = col[1] * (.7 + li * .5); b = col[2] * .6; }
    const rim = Math.pow(1 - nz, 3) * .9, at = hex(B.atm);
    r += at[0] * rim * (.4 + li); g += at[1] * rim * (.4 + li); b += at[2] * rim * (.4 + li);
    const i = (y * S + x) * 4; D[i] = Math.min(255, r); D[i + 1] = Math.min(255, g); D[i + 2] = Math.min(255, b); D[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // mraky
  const cl = newCanvas(S, S), cx2 = cl.getContext('2d'), ci = cx2.createImageData(S, S), CD = ci.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const nx = (x + .5 - R) / R, ny = (y + .5 - R) / R, rr = nx * nx + ny * ny; if (rr > 1) continue; const nz = Math.sqrt(1 - rr); const a = fbm(Math.atan2(nx, nz) * 3 + seed, Math.asin(ny) * 5, seed + 50, 4); const li = Math.max(0, nx * lx + ny * ly + nz * lz); const al = Math.max(0, a - .55) * 3.5; const i = (y * S + x) * 4; CD[i] = 255; CD[i + 1] = 255; CD[i + 2] = 255; CD[i + 3] = Math.min(220, al * 255 * (.25 + li)); }
  cx2.putImageData(ci, 0, 0);
  c = { base: cv, clouds: cl, R }; pcache.set(k, c); return c;
}
// ---------------------------------------------------------------- vesmírné pozadí
let bg = null;
export function spaceBackground() {
  if (bg) return bg;
  const neb = newCanvas(512, 512), nctx = neb.getContext('2d'), ni = nctx.createImageData(512, 512), ND = ni.data;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const a = fbm(x / 120, y / 120, 11, 5), b = fbm(x / 90 + 30, y / 90, 21, 4), c = fbm(x / 200, y / 200 + 8, 31, 3);
    const i = (y * 512 + x) * 4, t = Math.max(0, a - .45) * 2.2, t2 = Math.max(0, b - .5) * 2;
    ND[i] = 90 * t + 200 * t2 * c; ND[i + 1] = 30 * t + 60 * t2; ND[i + 2] = 150 * t + 120 * t2 * (1 - c); ND[i + 3] = Math.min(190, (t + t2) * 130);
  }
  nctx.putImageData(ni, 0, 0);
  const mkStars = (n, size, seed) => { const c = newCanvas(size, size), x = c.getContext('2d'); for (let i = 0; i < n; i++) { const px = h2(i, 1, seed) * size, py = h2(i, 2, seed) * size, b = h2(i, 3, seed), col = b > .85 ? '#ffd8b0' : b > .6 ? '#bcd4ff' : '#ffffff'; x.globalAlpha = .35 + b * .65; x.fillStyle = col; x.fillRect(px | 0, py | 0, b > .93 ? 2 : 1, b > .93 ? 2 : 1); } return c; };
  const gal = newCanvas(64, 64), g = gal.getContext('2d'); for (let i = 0; i < 400; i++) { const a = i / 400 * 12.5, r = i / 400 * 28, x = 32 + Math.cos(a) * r + (h2(i, 5) - .5) * 5, y = 32 + Math.sin(a) * r * .5 + (h2(i, 6) - .5) * 3; g.fillStyle = `rgba(${180 + h2(i, 1) * 70},${170 + h2(i, 2) * 70},255,${.9 - i / 500})`; g.fillRect(x | 0, y | 0, 1, 1); } g.fillStyle = 'rgba(255,240,200,.9)'; g.fillRect(31, 31, 3, 2);
  bg = { neb, stars: [mkStars(260, 512, 1), mkStars(160, 512, 2), mkStars(90, 512, 3)], gal };
  return bg;
}
export function asteroidSprite(v) { const k = 'ast' + v; let c = dcache.get(k); if (c) return c; const p = new Pix(40, 40), pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = 12 + h2(i, v, 4) * 7; pts.push([20 + Math.cos(a) * r, 20 + Math.sin(a) * r * .85]); } p.fill(p.mask().poly(pts), '#7a7068', { z: 2, bevel: 6, bh: 4 }); for (let i = 0; i < 3; i++) p.fill(p.mask().ell(14 + i * 6, 16 + (i % 2) * 8, 2.5), '#5a524c', { z: 1, bevel: 1 }); p.finalize(); c = p.bake(0, [255, 255, 255]); dcache.set(k, c); return c; }
