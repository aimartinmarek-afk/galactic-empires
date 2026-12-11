// Plynulá chůze z boku z hustých archů (48–72 snímků). node tools/cycles.js [info]
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { mask, parts } from './cutlib.js';

const info = process.argv[2] === 'info';
// arch: [sloupců, jednotka]
export const SHEETS = { kanon: [8, 'krys_inf2'], lovec: [10, 'krys_sniper'], stit: [10, 'krys_heavy'] };
const COUNT = 12; // snímků na jeden krokový cyklus

function frames(name, cols) {
  const src = readPng(`art/vstup/c_${name}.png`);
  // poloprůhledný bílý závoj pozadí pryč
  const veil = name === 'marine' || name === 'lovec';
  for (let i = 0; i < src.d.length; i += 4) {
    const r = src.d[i], g = src.d[i + 1], b = src.d[i + 2];
    if (src.d[i + 3] < 252 && Math.min(r, g, b) > 190 && Math.max(r, g, b) - Math.min(r, g, b) < 40) src.d[i + 3] = 0;
  }
  const bg = mask(src, 0, 0, src.w, src.h, { alpha: veil ? 200 : 110, light: 222, sat: 18, solid: 244 });
  const cw = src.w / cols, ch = src.h / 6, cells = Array.from({ length: 6 * cols }, () => []);
  for (const p of parts(bg, src.w, src.h)) {
    if (p.px.length < 12) continue;
    let sx = 0, sy = 0; for (const i of p.px) { sx += i % src.w; sy += (i / src.w) | 0; }
    const c = Math.min(cols - 1, sx / p.px.length / cw | 0), r = Math.min(5, sy / p.px.length / ch | 0);
    cells[r * cols + c].push(p);
  }
  const empty = cells.flatMap((g, i) => g.length ? [] : [i]); if (empty.length) console.log(name, 'prázdná pole', empty.join(','));
  return cells.filter(g => g.length).map((group, n) => {
    const main = group.reduce((a, b) => b.px.length > a.px.length ? b : a);
    const box = p => { let l = 1e9, r = 0, t = 1e9, b = 0; for (const q of p.px) { const x = q % src.w, y = (q / src.w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } return { l, r, t, b }; };
    const m = box(main);
    // čísla snímků stojí vedle postavy, ty se nepřibalí
    const keep = group.filter(p => { if (p === main) return true; const o = box(p); return o.l >= m.l - 3 && o.r <= m.r + 3 && o.t >= m.t - 3 && o.b <= m.b + 3; });
    const im = image(m.r - m.l + 1, m.b - m.t + 1);
    for (const p of keep) for (const q of p.px) {
      const x = q % src.w - m.l, y = ((q / src.w) | 0) - m.t;
      if (x >= 0 && y >= 0 && x < im.w && y < im.h) { im.d.set(src.d.subarray(q * 4, q * 4 + 4), (y * im.w + x) * 4); im.d[(y * im.w + x) * 4 + 3] = 255; }
    }
    // malé dírky uvnitř postavy (odlesky na zbroji) zaplnit
    for (const hole of parts(Uint8Array.from({ length: im.w * im.h }, (_, i) => im.d[i * 4 + 3] ? 1 : 0), im.w, im.h)) {
      if (hole.px.length > 40 || hole.px.some(i => i % im.w === 0 || i % im.w === im.w - 1 || i < im.w || i >= im.w * (im.h - 1))) continue;
      for (const i of hole.px) { const q = ((m.t + (i / im.w | 0)) * src.w + m.l + i % im.w) * 4; im.d.set([src.d[q], src.d[q + 1], src.d[q + 2], 255], i * 4); }
    }
    // kotva podle trupu (horní polovina), ta se mezi kroky nehýbe
    let sum = 0, cnt = 0; for (let y = 0; y < im.h * .5; y++) for (let x = 0; x < im.w; x++) if (im.d[(y * im.w + x) * 4 + 3]) { sum += x; cnt++; }
    return { im, ax: Math.round(sum / cnt), n };
  });
}
// silueta nohou pro porovnání snímků
function legs(f) {
  const v = new Float32Array(64 * 28), { im, ax } = f;
  for (let y = 0; y < 28; y++) for (let x = 0; x < 64; x++) {
    const sx = Math.round(ax + (x - 32) * im.h / 70), sy = Math.round(im.h * .58 + y * im.h * .42 / 28);
    if (sx >= 0 && sy >= 0 && sx < im.w && sy < im.h) { const p = (sy * im.w + sx) * 4; if (im.d[p + 3]) v[y * 64 + x] = .4 + (im.d[p] + im.d[p + 1] + im.d[p + 2]) / 1275; }
  }
  return v;
}
const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s; };

const list = {}, cuts = [];
for (const [name, [cols, key]] of Object.entries(SHEETS)) {
  const F = frames(name, cols), V = F.map(legs), N = F.length;
  // nejlepší smyčka: úsek, jehož konec nejvíc navazuje na začátek a přitom v něm nohy udělají celý krok
  const step = V.slice(1).reduce((s, v, i) => s + dist(v, V[i]), 0) / (N - 1);
  let best = null;
  for (let a = 0; a < N; a++) for (let len = COUNT; len <= Math.min(40, N - a); len++) {
    let swing = 0; for (let i = a + 1; i < a + len; i++) swing = Math.max(swing, dist(V[a], V[i]));
    const end = a + len < N ? V[a + len] : null, seam = end ? dist(V[a], end) : dist(V[a], V[a + len - 1]);
    const score = swing / (seam + step) - len * .004;
    if (!best || score > best.score) best = { a, len, score, swing: swing / step, seam: seam / step };
  }
  const pick = Array.from({ length: COUNT }, (_, i) => F[best.a + Math.round(i * best.len / COUNT) % best.len]);
  console.log(name, `od ${best.a} délka ${best.len} rozkmit ${best.swing.toFixed(1)} šev ${best.seam.toFixed(1)}`);
  pick.forEach((f, i) => { cuts.push([name, i, f.im]); if (!info) { writePng(`client/img/walk_${key}_${i}.png`, f.im); list[`walk_${key}_${i}`] = { w: f.im.w, h: f.im.h, ax: f.ax, ...(i ? {} : { n: COUNT }) }; } });
  if (!info && key.startsWith('krys')) { writePng(`client/img/${key}.png`, pick[0].im); }
}

const names = Object.keys(SHEETS), cw = 150, ch = 170, sheet = image(COUNT * cw, names.length * ch);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
for (const [name, i, im] of cuts) paste(sheet, im, i * cw + 2, names.indexOf(name) * ch + 2, 0, 0, im.w, im.h);
writePng('art/sheet_cykly.png', sheet);

if (!info) {
  writeFileSync('client/img/cycles.json', JSON.stringify(list));
  // staré snímky nahrazených jednotek pryč
  for (const file of ['walk', 'krys']) {
    const m = JSON.parse(readFileSync(`client/img/${file}.json`));
    for (const [, key] of Object.values(SHEETS)) {
      for (let i = 0; i < COUNT; i++) delete m[`walk_${key}_${i}`];
      if (file === 'krys' && key.startsWith('krys')) { const im = readPng(`client/img/${key}.png`); m[key] = { w: im.w, h: im.h, ax: Math.round(im.w / 2) }; }
    }
    writeFileSync(`client/img/${file}.json`, JSON.stringify(m));
  }
}
