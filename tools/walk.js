// Fáze chůze pěchoty a drobných tvorů z archu art/vstup/chuze.png. node tools/walk.js
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';

const src = readPng('art/vstup/chuze.png'), { d } = src;
const around = (i, w, h) => { const x = i % w, y = (i / w) | 0, out = []; if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (y) out.push(i - w); if (y < h - 1) out.push(i + w); return out; };
const ROW = { worker: 129, inf1: 193, sniper: 318, heavy: 381, inf2: 443, scout: 502 };
const X = { terran: [166, 578], mek: [758, 1172], xeno: [1344, 1766] };
const UNITS = ['terran_worker', 'terran_inf1', 'terran_sniper', 'terran_heavy', 'terran_inf2', 'mek_inf1', 'mek_sniper', 'mek_heavy', 'mek_inf2', 'mek_scout', 'xeno_worker', 'xeno_inf1', 'xeno_sniper', 'xeno_heavy', 'xeno_inf2', 'xeno_scout'];

function strip(x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, px = i => ((y0 + ((i / w) | 0)) * src.w + x0 + (i % w)) * 4;
  const min = i => Math.min(d[px(i)], d[px(i) + 1], d[px(i) + 2]), max = i => Math.max(d[px(i)], d[px(i) + 1], d[px(i) + 2]);
  const light = i => min(i) > 188 && max(i) - min(i) < 34;
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if ((!x || !y || x === w - 1 || y === h - 1) && light(i)) { bg[i] = 1; q.push(i); } }
  for (let a = 0; a < q.length; a++) for (const j of around(q[a], w, h)) if (!bg[j] && light(j)) { bg[j] = 1; q.push(j); }
  for (let i = 0; i < w * h; i++) if (!bg[i] && min(i) > 236) bg[i] = 1;
  const seen = new Uint8Array(w * h), parts = [];
  for (let i = 0; i < w * h; i++) {
    if (bg[i] || seen[i]) continue;
    const p = { px: [i], l: w, r: 0 }; seen[i] = 1;
    for (let a = 0; a < p.px.length; a++) { const u = p.px[a]; p.l = Math.min(p.l, u % w); p.r = Math.max(p.r, u % w); for (const j of around(u, w, h)) if (!bg[j] && !seen[j]) { seen[j] = 1; p.px.push(j); } }
    parts.push(p);
  }
  // sedm největších dílů jsou snímky, drobky se přidají k nejbližšímu
  const main = parts.slice().sort((a, b) => b.px.length - a.px.length).slice(0, 7).sort((a, b) => a.l - b.l);
  for (const p of parts) {
    if (main.includes(p) || p.px.length < 6) continue;
    let best = null, bd = 6;
    for (const m of main) { const gap = Math.max(0, m.l - p.r, p.l - m.r); if (gap < bd) { bd = gap; best = m; } }
    if (best) (best.extra ||= []).push(p);
  }
  return main.map(m => {
    const all = [m, ...(m.extra || [])].flatMap(p => p.px);
    let l = w, r = 0, t = h, b = 0;
    for (const i of all) { l = Math.min(l, i % w); r = Math.max(r, i % w); t = Math.min(t, (i / w) | 0); b = Math.max(b, (i / w) | 0); }
    const out = image(r - l + 1, b - t + 1);
    let sum = 0, n = 0;
    for (const i of all) {
      const x = i % w - l, y = ((i / w) | 0) - t;
      paste(out, src, x, y, x0 + (i % w), y0 + ((i / w) | 0), 1, 1);
      if (y < out.h * .45) { sum += x; n++; } // kotva podle trupu
    }
    return { im: out, ax: Math.round(sum / Math.max(1, n)) };
  });
}

const list = {};
const sheet = image(8 * 80, UNITS.length * 70);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
UNITS.forEach((key, row) => {
  const [race, role] = key.split('_'), cy = ROW[role];
  const frames = strip(X[race][0], cy - 29, X[race][1], cy + 29);
  console.log(key, frames.map(f => `${f.im.w}x${f.im.h}`).join(' '));
  frames.forEach((f, i) => { const name = `walk_${key}_${i}`; writePng(`client/img/${name}.png`, f.im); list[name] = { w: f.im.w, h: f.im.h, ax: f.ax }; paste(sheet, f.im, i * 80 + 4, row * 70 + 4, 0, 0, f.im.w, f.im.h); });
});
writeFileSync('client/img/walk.json', JSON.stringify(list));
writePng('art/sheet_walk.png', sheet);
