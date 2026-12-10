// Rozřeže dodané archy (bílé pozadí) na sprity a připraví povrch planety. node tools/sheets.js
import { writeFileSync, mkdirSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';

const B = ['hq', 'housing', 'power', 'depot', 'barracks', 'factory', 'lab', 'spaceport', 'turret', 'radar', 'orbital'];
const SHEETS = [
  ['terran_budovy', 'terran_b_', B],
  ['mek_budovy', 'mek_b_', B],
  ['xeno_budovy', 'xeno_b_', B],
  ['terran_jednotky', 'terran_', ['worker', 'inf1', 'heavy', 'inf2', 'support', 'sniper', 'scout', 'tank1', 'tank2', 'arty', 'walker', 'air1']],
  ['mek_jednotky', 'mek_', ['worker', 'inf1', 'heavy', 'sniper', 'support', 'inf2', 'scout', 'tank1', 'tank2', 'arty', 'walker', 'air1']],
  ['xeno_jednotky', 'xeno_', ['worker', 'inf1', 'inf2', 'heavy', 'sniper', 'scout', 'tank1', 'tank2', 'arty', 'walker', 'air1']],
];
const ROWS = {
  terran_budovy: [4, 4, 3], mek_budovy: [4, 3, 4], xeno_budovy: [4, 4, 3],
  terran_jednotky: [5, 4, 3], mek_jednotky: [5, 5, 2], xeno_jednotky: [5, 4, 2],
};
// ústí komínů v souřadnicích archu
const VENTS = { mek_b_depot: [[1392, 86], [1425, 80]], mek_b_factory: [[652, 424], [706, 410]] };

const around = (i, w, h) => { const x = i % w, y = (i / w) | 0, out = []; if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (y) out.push(i - w); if (y < h - 1) out.push(i + w); return out; };
function components(w, h, test) {
  const label = new Int32Array(w * h), list = [];
  for (let i = 0; i < w * h; i++) {
    if (label[i] || !test(i)) continue;
    const c = { px: [i], l: w, r: 0, t: h, b: 0 }; label[i] = list.length + 1;
    for (let a = 0; a < c.px.length; a++) {
      const u = c.px[a], x = u % w, y = (u / w) | 0; c.l = Math.min(c.l, x); c.r = Math.max(c.r, x); c.t = Math.min(c.t, y); c.b = Math.max(c.b, y);
      for (const j of around(u, w, h)) if (!label[j] && test(j)) { label[j] = list.length + 1; c.px.push(j); }
    }
    list.push(c);
  }
  return list;
}

mkdirSync('client/img', { recursive: true });
const manifest = {}, preview = [];
for (const [file, prefix, roles] of SHEETS) {
  const img = readPng(`art/vstup/${file}.png`), { w, h, d } = img;
  const min = i => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), max = i => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  // pozadí = světlé a málo syté plochy dosažitelné od okraje (včetně stínů a namalovaného kouře)
  const light = i => d[i * 4 + 3] < 150 || (min(i) > 150 && max(i) - min(i) < 50);
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if ((!x || !y || x === w - 1 || y === h - 1) && light(i)) { bg[i] = 1; q.push(i); } }
  for (let a = 0; a < q.length; a++) for (const j of around(q[a], w, h)) if (!bg[j] && light(j)) { bg[j] = 1; q.push(j); }
  // uzavřené bílé díry mezi díly
  for (const c of components(w, h, i => !bg[i] && min(i) > 244)) if (c.px.length > 40) for (const i of c.px) bg[i] = 1;
  // světlý lem po vyříznutí
  for (let pass = 0; pass < 2; pass++) {
    const fr = [];
    for (let i = 0; i < w * h; i++) if (!bg[i] && min(i) > 125 && max(i) - min(i) < 60 && around(i, w, h).some(j => bg[j])) fr.push(i);
    for (const i of fr) bg[i] = 1;
  }
  const parts = components(w, h, i => !bg[i]);
  const rows = ROWS[file], count = rows.reduce((a, b) => a + b);
  const anchors = parts.slice().sort((a, b) => b.px.length - a.px.length).slice(0, count);
  for (const p of parts) {
    if (anchors.includes(p) || p.px.length < 8) continue;
    let best = null, bd = 45;
    for (const a of anchors) { const dx = Math.max(0, a.l - p.r, p.l - a.r), dy = Math.max(0, a.t - p.b, p.t - a.b), v = Math.hypot(dx, dy); if (v < bd) { bd = v; best = a; } }
    if (best) (best.extra ||= []).push(p);
  }
  anchors.sort((a, b) => (a.t + a.b) - (b.t + b.b));
  const ordered = []; let from = 0;
  for (const n of rows) { ordered.push(...anchors.slice(from, from + n).sort((a, b) => a.l - b.l)); from += n; }
  ordered.forEach((a, k) => {
    const all = [a, ...(a.extra || [])];
    const l = Math.min(...all.map(p => p.l)), r = Math.max(...all.map(p => p.r)), t = Math.min(...all.map(p => p.t)), b = Math.max(...all.map(p => p.b));
    const out = image(r - l + 1, b - t + 1);
    for (const p of all) for (const i of p.px) {
      const x = i % w - l, y = ((i / w) | 0) - t, j = (y * out.w + x) * 4;
      out.d[j] = d[i * 4]; out.d[j + 1] = d[i * 4 + 1]; out.d[j + 2] = d[i * 4 + 2];
      out.d[j + 3] = Math.min(d[i * 4 + 3], around(i, w, h).some(n => bg[n]) ? 220 : 255);
    }
    const key = prefix + roles[k];
    writePng(`client/img/${key}.png`, out);
    manifest[key] = { w: out.w, h: out.h };
    if (VENTS[key]) manifest[key].vents = VENTS[key].map(([x, y]) => [x - l, y - t]);
    preview.push([key, out]);
  });
  console.log(file, 'dílů', parts.length, 'spritů', ordered.length, ordered.map((a, k) => `${roles[k]} ${a.r - a.l}x${a.b - a.t}`).join(', '));
}

// ---------- povrch planety: bezešvá dlaždice a skalní útvary
const g = readPng('art/vstup/povrch.png');
{
  const X = 330, Y = 120, W = 768, H = 640, M = 110, out = image(W, H);
  const at = (x, y, c) => g.d[(y * g.w + x) * 4 + c];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // u okraje se prolne s protějším okrajem, takže dlaždice navazuje sama na sebe
    const kx = Math.min(1, x / M), ky = Math.min(1, y / M), j = (y * W + x) * 4;
    for (let c = 0; c < 3; c++) {
      const row = yy => kx < 1 ? at(X + x, Y + yy, c) * kx + at(X + W + x, Y + yy, c) * (1 - kx) : at(X + x, Y + yy, c);
      out.d[j + c] = ky < 1 ? row(y) * ky + row(H + y) * (1 - ky) : row(y);
    }
    out.d[j + 3] = 255;
  }
  writePng('client/img/ground.png', out);
}
// skály: ručně obkreslené útvary z povrchu
const ROCKS = [
  '0,150 10,130 30,100 60,95 90,70 115,45 160,40 190,60 215,70 220,115 250,92 275,92 290,120 285,145 315,150 318,180 300,190 290,215 250,220 215,215 200,240 165,240 135,235 125,265 100,278 70,270 62,235 95,220 60,195 30,190 5,188',
  '1355,640 1395,620 1440,620 1470,640 1470,672 1515,680 1525,712 1525,740 1505,750 1500,790 1465,795 1440,780 1405,790 1385,785 1360,800 1355,830 1325,840 1290,840 1275,822 1295,805 1285,785 1245,810 1215,800 1190,800 1160,795 1160,778 1195,770 1210,755 1245,755 1260,730 1270,708 1300,705 1320,715 1330,690 1345,662',
  '305,1023 310,990 335,940 370,925 395,925 420,925 430,950 450,940 465,950 490,945 500,990 540,1000 545,1023',
  '445,92 470,80 500,70 520,55 560,52 590,60 610,40 640,45 650,75 668,80 668,98 630,100 590,95 580,115 540,122 500,115 460,112',
];
const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
ROCKS.forEach((text, n) => {
  const pts = text.split(' ').map(v => v.split(',').map(Number));
  const l = Math.min(...pts.map(p => p[0])), r = Math.max(...pts.map(p => p[0])), t = Math.min(...pts.map(p => p[1])), b = Math.max(...pts.map(p => p[1]));
  const out = image(r - l + 1, b - t + 1);
  for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (inside(pts, x + .5, y + .5)) paste(out, g, x - l, y - t, x, y, 1, 1);
  const key = 'rock' + n; writePng(`client/img/${key}.png`, out); manifest[key] = { w: out.w, h: out.h }; preview.push([key, out]);
});
for (const key of ['n_pine1', 'n_pine2', 'n_pine3', 'n_tree', 'n_crystal1', 'n_crystal2']) { const s = readPng(`client/img/${key}.png`); manifest[key] = { w: s.w, h: s.h }; }
writeFileSync('client/img/manifest.json', JSON.stringify(manifest));

const CW = 200, CH = 170, cols = 8, sheet = image(CW * cols, CH * Math.ceil(preview.length / cols));
for (let i = 0; i < sheet.w * sheet.h; i++) { const c = (((i % sheet.w) >> 3) + ((i / sheet.w) >> 3)) & 1 ? 120 : 96; sheet.d.set([c, c + 40, c, 255], i * 4); }
preview.forEach(([, s], i) => { const k = Math.min((CW - 6) / s.w, (CH - 6) / s.h); paste(sheet, s, (i % cols) * CW + 3, Math.floor(i / cols) * CH + 3, 0, 0, s.w, s.h, k); });
writePng('art/sheet.png', sheet);
