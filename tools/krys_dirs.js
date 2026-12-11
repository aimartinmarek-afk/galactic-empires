// Chůze Krystalidů do osmi směrů. node tools/krys_dirs.js (až po tools/krys.js)
// Uloží pět směrů (J, JV, V, SV, S), západní si hra zrcadlí.
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { mask, parts } from './cutlib.js';

// arch, sloupců, a pro každý směr [řada, zrcadlit, kolik snímků]
const SHEETS = {
  inf1: ['voj', 8, [[0], [1, 1], [2], [3], [4]]],
  scout: ['zvire', 10, [[0], [7, 1], [2], [5, 1], [4]]],
  worker: ['delnik', 9, [[0], [1, 1], [2], [7, 1], [4]]],
  tank1: ['brouk', 8, [[0], [1, 1], [2, 1], [7, 1], [4]]],
  tank2: ['tank', 8, [[0], [3], [6], [1], [4]]],
  air1: ['letoun', 8, [[0], [1, 1], [2, 1], [7, 1, 4], [4]]],
};
const list = JSON.parse(readFileSync('client/img/krys.json')), cuts = [];
const mirror = im => { const o = image(im.w, im.h); for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) o.d.set(im.d.subarray((y * im.w + x) * 4, (y * im.w + x) * 4 + 4), (y * im.w + im.w - 1 - x) * 4); return o; };

for (const [role, [name, cols, dirs]] of Object.entries(SHEETS)) {
  const src = readPng(`art/vstup/s_${name}.png`);
  // bílý opar kolem postav pryč (letoun ho má hustší)
  const lo = name === 'letoun' ? 140 : 80;
  for (let i = 0; i < src.d.length; i += 4) {
    const a = src.d[i + 3], r = src.d[i], g = src.d[i + 1], b = src.d[i + 2];
    const haze = a < 252 && Math.min(r, g, b) > 185 && Math.max(r, g, b) - Math.min(r, g, b) < 45;
    src.d[i + 3] = haze || a <= lo ? 0 : Math.round((a - lo) * 255 / (255 - lo));
  }
  const cw = src.w / cols, ch = src.h / 8, cells = Array.from({ length: 8 }, () => Array.from({ length: cols }, () => []));
  for (const p of parts(mask(src, 0, 0, src.w, src.h, { alpha: 60, light: 255, solid: 255 }), src.w, src.h)) {
    if (p.px.length < 12) continue;
    let sx = 0, sy = 0; for (const i of p.px) { sx += i % src.w; sy += (i / src.w) | 0; }
    cells[Math.min(7, sy / p.px.length / ch | 0)][Math.min(cols - 1, sx / p.px.length / cw | 0)].push(p);
  }
  dirs.forEach(([row, flip, count = cols], d) => {
    const frames = cells[row].slice(0, count).map((group, i) => {
      if (!group.length) throw new Error(`${name}: prázdné pole ${row}/${i}`);
      let l = src.w, r = 0, t = src.h, b = 0;
      for (const p of group) for (const q of p.px) { const x = q % src.w, y = (q / src.w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
      const im = image(r - l + 1, b - t + 1);
      for (const p of group) for (const q of p.px) { const x = q % src.w, y = (q / src.w) | 0; im.d.set(src.d.subarray(q * 4, q * 4 + 4), ((y - t) * im.w + x - l) * 4); }
      return { im, l, b };
    });
    const offs = frames.map((f, i) => f.l + f.im.w / 2 - (i + .5) * cw), mid = offs.reduce((s, v) => s + v, 0) / offs.length, ground = Math.max(...frames.map(f => f.b));
    frames.forEach((f, i) => {
      let ax = Math.round((i + .5) * cw + mid - f.l), im = f.im;
      if (flip) { im = mirror(im); ax = im.w - ax; }
      const key = `dir_krys_${role}_${d}_${i}`;
      writePng(`client/img/${key}.png`, im);
      list[key] = { w: im.w, h: im.h, ax, dy: ground - f.b, ...(i ? {} : { n: count }) };
      cuts.push([d, i, role, im]);
      if (d === 1 && !i) { writePng(`client/img/krys_${role}.png`, im); list[`krys_${role}`] = { w: im.w, h: im.h, ax: Math.round(im.w / 2) }; }
    });
  });
  for (let i = 0; i < 8; i++) { delete list[`walk_krys_${role}_${i}`]; if (existsSync(`client/img/walk_krys_${role}_${i}.png`)) rmSync(`client/img/walk_krys_${role}_${i}.png`); }
}
writeFileSync('client/img/krys.json', JSON.stringify(list));

const roles = Object.keys(SHEETS), cell = 140, sheet = image(10 * cell, roles.length * 5 * cell);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
for (const [d, i, role, im] of cuts) paste(sheet, im, i * cell + 2, (roles.indexOf(role) * 5 + d) * cell + 2, 0, 0, im.w, im.h);
writePng('art/sheet_smery.png', sheet);
console.log(cuts.length, 'snímků');
