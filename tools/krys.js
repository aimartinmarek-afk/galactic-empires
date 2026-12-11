// Krystalidi z velkých archů: jednotky s chůzí, budovy, fáze stavby, trosky. node tools/krys.js
// Archy mají skutečnou průhlednost, okraje proto zůstávají hladké.
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { mask, parts } from './cutlib.js';

const list = {}, cuts = [];
const open = n => readPng(`art/vstup/k_${n}.png`);
const solid = { alpha: 130, light: 255, solid: 255 };

// výřez dílů i s měkkým lemem kolem nich
function soft(src, x0, y0, w, h, group) {
  const keep = new Uint8Array(w * h);
  for (const p of group) for (const i of p.px) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = i % w + dx, y = ((i / w) | 0) + dy; if (x >= 0 && y >= 0 && x < w && y < h) keep[y * w + x] = 1; }
  let l = w, r = 0, t = h, b = 0;
  for (let i = 0; i < w * h; i++) { if (!keep[i] || src.d[((y0 + ((i / w) | 0)) * src.w + x0 + i % w) * 4 + 3] <= 24) { keep[i] = 0; continue; } l = Math.min(l, i % w); r = Math.max(r, i % w); t = Math.min(t, (i / w) | 0); b = Math.max(b, (i / w) | 0); }
  const im = image(r - l + 1, b - t + 1);
  for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (keep[y * w + x]) { const p = ((y0 + y) * src.w + x0 + x) * 4; im.d.set(src.d.subarray(p, p + 4), ((y - t) * im.w + x - l) * 4); }
  return { im, l: x0 + l, b: y0 + b };
}
const save = (name, im, extra = {}) => { writePng(`client/img/${name}.png`, im); list[name] = { w: im.w, h: im.h, ax: Math.round(im.w / 2), ...extra }; cuts.push(im); };
function one(src, x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, all = parts(mask(src, x0, y0, w, h, solid), w, h), big = Math.max(...all.map(p => p.px.length));
  return soft(src, x0, y0, w, h, all.filter(p => p.px.length > Math.max(12, big * .02))).im;
}
// n snímků v řadě: n největších dílů, drobnosti k nejbližšímu
function row(src, x0, y0, x1, y1, n) {
  const w = x1 - x0, h = y1 - y0, all = parts(mask(src, x0, y0, w, h, solid), w, h);
  const main = all.slice().sort((a, b) => b.px.length - a.px.length).slice(0, n).sort((a, b) => a.l - b.l), groups = main.map(m => [m]);
  for (const p of all) {
    if (main.includes(p) || p.px.length < 8) continue;
    let best = -1, bd = 1e9; const mid = (p.l + p.r) / 2;
    main.forEach((m, i) => { const d = Math.abs((m.l + m.r) / 2 - mid); if (d < bd) { bd = d; best = i; } });
    groups[best].push(p);
  }
  return groups.map(g => soft(src, x0, y0, w, h, g));
}

// ---------- chůze po osmi snímcích ----------
const walk = open('chuze');
const WALK = { inf1: [0, 0], sniper: [0, 1], scout: [0, 2], worker: [0, 3], air1: [0, 4], heavy: [1, 0], support: [1, 1], inf2: [1, 2], walker: [1, 3] };
const ROWS = [[0, 98], [98, 195], [195, 282], [282, 384], [384, 492]];
for (const [role, [side, r]] of Object.entries(WALK)) {
  const frames = row(walk, side * 752, ROWS[r][0], side ? 1500 : 752, ROWS[r][1], 8);
  // společná kotva: pravidelná mřížka sloupců a společná země
  const mids = frames.map(f => f.l + f.im.w / 2), pitch = (mids[7] - mids[0]) / 7, c0 = mids.reduce((s, m, i) => s + m - i * pitch, 0) / 8;
  const ground = Math.max(...frames.map(f => f.b));
  frames.forEach((f, i) => save(`walk_krys_${role}_${i}`, f.im, { ax: Math.round(c0 + i * pitch - f.l), dy: ground - f.b }));
  save(`krys_${role}`, frames[0].im);
}
// ---------- vozidla ----------
const cat = open('katalog');
save('krys_tank1', one(cat, 4, 318, 112, 390));
save('krys_tank2', one(cat, 112, 318, 224, 390));
save('krys_arty', one(cat, 462, 314, 560, 390));

// ---------- fáze stavby čtyř budov, poslední snímek je hotová budova ----------
const site = open('stavba');
const BUILT = { hq: [0, 196], factory: [196, 354], depot: [354, 496], power: [496, 668] };
const generic = [];
for (const [role, [a, b]] of Object.entries(BUILT)) {
  const frames = row(site, 0, a, 2000, b, 8);
  frames.slice(0, 7).forEach((f, i) => save(`stage_krys_b_${role}_${i}`, f.im));
  save(`krys_b_${role}`, frames[7].im);
  generic.push(frames);
}
// ostatní budovy rostou z obecných fází
[[2, 0], [2, 1], [1, 2], [0, 2]].forEach(([r, i], n) => save(`stage_krys_${n}`, generic[r][i].im));
// ---------- ostatní budovy ----------
const houses = open('budovy');
const B = { barracks: [622, 596, 790, 740], housing: [498, 200, 694, 340], lab: [696, 192, 912, 342], spaceport: [708, 6, 930, 194], orbital: [524, 22, 694, 194], turret: [2, 462, 142, 590], radar: [818, 462, 930, 590] };
for (const role in B) save(`krys_b_${role}`, one(houses, ...B[role]));
save('rubble_krys', one(open('trosky'), 922, 6, 1122, 140));

writeFileSync('client/img/krys.json', JSON.stringify(list));
const cols = 8, cw = 300, ch = 180, sheet = image(cols * cw, Math.ceil(cuts.length / cols) * ch);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
cuts.forEach((im, i) => paste(sheet, im, (i % cols) * cw + 4, Math.floor(i / cols) * ch + 4, 0, 0, im.w, im.h));
writePng('art/sheet_krys.png', sheet);
console.log(cuts.length, Object.entries(list).filter(([n]) => /^krys/.test(n)).map(([n, m]) => `${n} ${m.w}x${m.h}`).join(' | '));
