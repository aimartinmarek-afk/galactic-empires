// Vyřízne fáze stavby a trosky budov (animace.png), vraky jednotek a léčitele (animace2.png). node tools/anim.js
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';

const src = readPng('art/vstup/animace.png'), { d } = src;
const around = (i, w, h) => { const x = i % w, y = (i / w) | 0, out = []; if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (y) out.push(i - w); if (y < h - 1) out.push(i + w); return out; };

// výřez obdélníku bez bílého pozadí, oříznutý na obsah
function cut(x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, px = i => ((y0 + ((i / w) | 0)) * src.w + x0 + (i % w)) * 4;
  const min = i => Math.min(d[px(i)], d[px(i) + 1], d[px(i) + 2]), max = i => Math.max(d[px(i)], d[px(i) + 1], d[px(i) + 2]);
  const light = i => min(i) > 205 && max(i) - min(i) < 40;
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if ((!x || !y || x === w - 1 || y === h - 1) && light(i)) { bg[i] = 1; q.push(i); } }
  for (let a = 0; a < q.length; a++) for (const j of around(q[a], w, h)) if (!bg[j] && light(j)) { bg[j] = 1; q.push(j); }
  for (let i = 0; i < w * h; i++) if (!bg[i] && min(i) > 238) bg[i] = 1; // bílé díry uvnitř prstenců
  const seen = new Uint8Array(w * h), parts = [];
  for (let i = 0; i < w * h; i++) {
    if (bg[i] || seen[i]) continue;
    const p = [i]; seen[i] = 1;
    for (let a = 0; a < p.length; a++) for (const j of around(p[a], w, h)) if (!bg[j] && !seen[j]) { seen[j] = 1; p.push(j); }
    parts.push(p);
  }
  const keep = parts.filter(p => p.length >= 10 && new Set(p.map(i => i % w)).size > 3); // bez tenkých čar
  let l = w, r = 0, t = h, b = 0;
  for (const p of keep) for (const i of p) { l = Math.min(l, i % w); r = Math.max(r, i % w); t = Math.min(t, (i / w) | 0); b = Math.max(b, (i / w) | 0); }
  const out = image(r - l + 1, b - t + 1);
  for (const p of keep) for (const i of p) paste(out, src, i % w - l, ((i / w) | 0) - t, x0 + (i % w), y0 + ((i / w) | 0), 1, 1);
  return out;
}
const list = {};
const save = (name, im) => { writePng(`client/img/${name}.png`, im); list[name] = { w: im.w, h: im.h }; };

// fáze stavby
const STAGE_X = [[150, 230], [252, 336], [354, 440], [462, 556]];
const ROW = { terran: [42, 118], mek: [128, 190], xeno: [196, 264] };
for (const [race, [y0, y1]] of Object.entries(ROW)) STAGE_X.slice(0, race === 'mek' ? 3 : 4).forEach(([x0, x1], i) => save(`stage_${race}_${i}`, cut(x0, y0, x1, y1)));
// trosky budov
for (const [race, [y0, y1]] of Object.entries({ terran: [58, 118], mek: [134, 188], xeno: [206, 258] })) save(`rubble_${race}`, cut(1434, y0, 1526, y1));

// ---------- vraky, padlí a léčitel z druhého archu: tmavé rozmazané pozadí, ostré sprity
const dark = readPng('art/vstup/animace2.png');
function cutSharp(x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, at = (x, y) => ((y0 + y) * dark.w + x0 + x) * 4;
  const edge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y); let g = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = at(x + a, y + b); g = Math.max(g, Math.abs(dark.d[i] - dark.d[j]) + Math.abs(dark.d[i + 1] - dark.d[j + 1]) + Math.abs(dark.d[i + 2] - dark.d[j + 2])); }
    edge[y * w + x] = g;
  }
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if (!x || !y || x === w - 1 || y === h - 1) { bg[i] = 1; q.push(i); } }
  for (let a = 0; a < q.length; a++) for (const j of around(q[a], w, h)) if (!bg[j] && edge[j] < 52) { bg[j] = 1; q.push(j); }
  // lem v barvě pozadí pryč
  const dull = i => { const j = at(i % w, (i / w) | 0), r = dark.d[j], g = dark.d[j + 1], b = dark.d[j + 2]; return Math.max(r, g, b) < 88 && Math.max(r, g, b) - Math.min(r, g, b) < 28; };
  for (let pass = 0; pass < 2; pass++) { const fr = []; for (let i = 0; i < w * h; i++) if (!bg[i] && dull(i) && around(i, w, h).some(j => bg[j])) fr.push(i); for (const i of fr) bg[i] = 1; }
  const seen = new Uint8Array(w * h), parts = [];
  for (let i = 0; i < w * h; i++) {
    if (bg[i] || seen[i]) continue;
    const p = [i]; seen[i] = 1;
    for (let a = 0; a < p.length; a++) for (const j of around(p[a], w, h)) if (!bg[j] && !seen[j]) { seen[j] = 1; p.push(j); }
    parts.push(p);
  }
  const big = Math.max(...parts.map(p => p.length)), keep = parts.filter(p => p.length >= Math.max(14, big * .06));
  let l = w, r = 0, t = h, b = 0;
  for (const p of keep) for (const i of p) { l = Math.min(l, i % w); r = Math.max(r, i % w); t = Math.min(t, (i / w) | 0); b = Math.max(b, (i / w) | 0); }
  const out = image(r - l + 1, b - t + 1);
  for (const p of keep) for (const i of p) paste(out, dark, i % w - l, ((i / w) | 0) - t, x0 + (i % w), y0 + ((i / w) | 0), 1, 1);
  return out;
}
const human = ['worker', 'inf1', 'heavy', 'sniper', 'inf2', 'support', 'scout', 'tank1', 'tank2', 'arty', 'walker', 'air1'];
const bugs = ['worker', 'inf1', 'heavy', 'inf2', 'sniper', 'support', 'scout', 'tank1', 'tank2', 'arty', 'walker', 'air1'];
const WRECKS = [
  ['terran', human, [114, 221, 325, 438, 553, 665, 778, 900, 1022, 1155, 1282, 1409, 1528], 478, 529],
  ['mek', human, [114, 221, 326, 440, 556, 668, 781, 903, 1021, 1157, 1285, 1412, 1528], 694, 739],
  ['xeno', bugs, [114, 221, 328, 443, 558, 669, 781, 901, 1022, 1150, 1277, 1405, 1528], 946, 1000],
];
for (const [race, roles, col, y0, y1] of WRECKS) roles.forEach((role, i) => save(`dead_${race}_${role}`, cutSharp(col[i] + 4, y0, col[i + 1] - 4, y1)));
// xenomorfí léčitel
save('xeno_support', cutSharp(674, 817, 776, 879));
writeFileSync('client/img/anim.json', JSON.stringify(list));

const names = Object.keys(list), CW = 130, cols = 12, sheet = image(CW * cols, CW * Math.ceil(names.length / cols));
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
names.forEach((n, i) => { const s = readPng(`client/img/${n}.png`), k = Math.min(124 / s.w, 124 / s.h, 3); paste(sheet, s, (i % cols) * CW + 3, Math.floor(i / cols) * CW + 3, 0, 0, s.w, s.h, k); });
writePng('art/sheet_anim.png', sheet);
console.log(names.length, 'obrázků');
