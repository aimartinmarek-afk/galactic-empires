// Terranská pěchota do osmi směrů (archy 8 snímků × 8 směrů, bílé pozadí). node tools/dirs8.js
import { readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { mask, parts } from './cutlib.js';

// arch, a řada pro každý směr J, JV, V, SV, S: [řada, zrcadlit]
const USUAL = [[4], [3], [2], [1], [0]];
const SHEETS = {
  terran_inf1: ['v1', USUAL],
  terran_inf2: ['v2', USUAL],
  terran_heavy: ['v3', USUAL],
  terran_sniper: ['v5', USUAL],
  terran_support: ['v4', [[3], [0], [1], [6, 1], [7]]],
};
const N = 8, list = {}, cuts = [];
const mirror = im => { const o = image(im.w, im.h); for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) o.d.set(im.d.subarray((y * im.w + x) * 4, (y * im.w + x) * 4 + 4), (y * im.w + im.w - 1 - x) * 4); return o; };

for (const [key, [name, dirs]] of Object.entries(SHEETS)) {
  const src = readPng(`art/vstup/d_${name}.png`);
  const bg = mask(src, 0, 0, src.w, src.h, { alpha: 150, light: 205, sat: 22, solid: 246 });
  const cw = src.w / N, ch = src.h / N, cells = Array.from({ length: N * N }, () => []);
  for (const p of parts(bg, src.w, src.h)) {
    if (p.px.length < 12) continue;
    let sx = 0, sy = 0; for (const i of p.px) { sx += i % src.w; sy += (i / src.w) | 0; }
    cells[Math.min(N - 1, sy / p.px.length / ch | 0) * N + Math.min(N - 1, sx / p.px.length / cw | 0)].push(p);
  }
  dirs.forEach(([row, flip], d) => {
    const frames = cells.slice(row * N, row * N + N).map((group, col) => {
      if (!group.length) throw new Error(`${name}: prázdné pole ${row}/${col}`);
      let l = src.w, r = 0, t = src.h, b = 0;
      for (const p of group) { l = Math.min(l, p.l); r = Math.max(r, p.r); t = Math.min(t, p.t); b = Math.max(b, p.b); }
      const im = image(r - l + 1, b - t + 1);
      const put = i => { const q = ((t + (i / im.w | 0)) * src.w + l + i % im.w) * 4; im.d.set([src.d[q], src.d[q + 1], src.d[q + 2], 255], i * 4); };
      for (const p of group) for (const q of p.px) put((((q / src.w) | 0) - t) * im.w + q % src.w - l);
      // odlesky uvnitř postavy zaplnit
      for (const hole of parts(Uint8Array.from({ length: im.w * im.h }, (_, i) => im.d[i * 4 + 3] ? 1 : 0), im.w, im.h)) {
        if (hole.px.length <= 40 && hole.l > 0 && hole.t > 0 && hole.r < im.w - 1 && hole.b < im.h - 1) hole.px.forEach(put);
      }
      return { im, l, b };
    });
    const offs = frames.map((f, i) => f.l + f.im.w / 2 - (i + .5) * cw), mid = offs.reduce((s, v) => s + v, 0) / N, ground = Math.max(...frames.map(f => f.b));
    frames.forEach((f, i) => {
      let ax = Math.round((i + .5) * cw + mid - f.l), im = f.im;
      if (flip) { im = mirror(im); ax = im.w - ax; }
      const out = `dir_${key}_${d}_${i}`;
      writePng(`client/img/${out}.png`, im);
      list[out] = { w: im.w, h: im.h, ax, dy: ground - f.b, ...(i ? {} : { n: N }) };
      cuts.push([key, d, i, im]);
    });
  });
}
writeFileSync('client/img/dirs.json', JSON.stringify(list));

// starší chůze z boku už tyto jednotky nepotřebují
const old = new RegExp(`^walk_(${Object.keys(SHEETS).join('|')})_\\d+$`);
for (const file of ['walk', 'cycles']) {
  const m = JSON.parse(readFileSync(`client/img/${file}.json`));
  for (const k of Object.keys(m)) if (old.test(k)) delete m[k];
  writeFileSync(`client/img/${file}.json`, JSON.stringify(m));
}
for (const f of readdirSync('client/img')) if (f.endsWith('.png') && old.test(f.slice(0, -4))) rmSync(`client/img/${f}`);

const keys = Object.keys(SHEETS), cell = 150, sheet = image(N * cell, keys.length * 5 * cell);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
for (const [key, d, i, im] of cuts) paste(sheet, im, i * cell + 2, (keys.indexOf(key) * 5 + d) * cell + 2, 0, 0, Math.min(im.w, cell - 2), Math.min(im.h, cell - 2));
writePng('art/sheet_vojaci.png', sheet);
console.log(cuts.length, 'snímků, největší', Math.max(...cuts.map(c => c[3].w)), 'x', Math.max(...cuts.map(c => c[3].h)));
