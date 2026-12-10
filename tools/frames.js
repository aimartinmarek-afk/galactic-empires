// Animační snímky jednotek (n21), ložiska surovin (n19) a otáčející se planety (n20). node tools/frames.js
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';

const list = {};
const save = (name, im, extra) => { writePng(`client/img/${name}.png`, im); list[name] = { w: im.w, h: im.h, ...extra }; };
const solid = (src, x, y) => src.d[(y * src.w + x) * 4 + 3] > 115;
// souvislé úseky, ve kterých test něco najde
function runs(from, to, test, join = 0) {
  const out = [];
  for (let i = from; i < to; i++) if (test(i)) { const last = out[out.length - 1]; if (last && i - last[1] <= join + 1) last[1] = i; else out.push([i, i]); }
  return out;
}

// ---------- jednotky: průhledné pozadí, řady snímků
const a = readPng('art/vstup/n21.png');
const any = (x0, x1, y) => { for (let x = x0; x < x1; x++) if (solid(a, x, y)) return true; return false; };
const bands = runs(0, a.h, y => any(0, 540, y)).filter(([t, b]) => b - t > 12);
console.log('řad', bands.length, bands.map(b => b.join('-')).join(' '));
function frames(row, ranges) {
  const [t, b] = bands[row];
  const cols = runs(0, 540, x => { for (let y = t; y <= b; y++) if (solid(a, x, y)) return true; return false; }).filter(([l, r]) => r - l > 5);
  // slité snímky (střela sahá k sousedovi) rozdělit v nejprázdnějším sloupci
  const typical = cols.map(([l, r]) => r - l).sort((p, q) => p - q)[cols.length >> 1];
  const ink = x => { let n = 0; for (let y = t; y <= b; y++) if (solid(a, x, y)) n++; return n; };
  const split = ([l, r]) => {
    if (r - l < typical * 1.9) return [[l, r]];
    let at = l + typical; for (let x = l + Math.round(typical * .75); x <= l + Math.round(typical * 1.5); x++) if (ink(x) < ink(at)) at = x;
    return [[l, at - 1], ...split([at + 1, r])];
  };
  // samostatný výtrysk patří k předchozímu snímku
  const joined = [];
  for (const c of cols.flatMap(split)) { const last = joined[joined.length - 1]; if (last && c[1] - c[0] < typical * .62 && c[0] - last[1] < 9) last[1] = c[1]; else joined.push([...c]); }
  return (ranges || joined).map(([l, r]) => {
    let top = b, bottom = t;
    for (let y = t; y <= b; y++) if (any(l, r + 1, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
    const out = image(r - l + 1, bottom - top + 1);
    let sum = 0, n = 0;
    for (let y = top; y <= bottom; y++) for (let x = l; x <= r; x++) if (solid(a, x, y)) {
      const i = (y * a.w + x) * 4, j = ((y - top) * out.w + x - l) * 4;
      out.d[j] = a.d[i]; out.d[j + 1] = a.d[i + 1]; out.d[j + 2] = a.d[i + 2]; out.d[j + 3] = a.d[i + 3] > 200 ? 255 : a.d[i + 3];
      if (y < top + out.h * .3) { sum += x - l; n++; } // kotva podle hlavy, aby snímky neposkakovaly
    }
    return { im: out, ax: Math.round(sum / Math.max(1, n)) };
  });
}
const put = (name, f) => save(name, f.im, { ax: f.ax });
['terran', 'mek', 'xeno'].forEach((race, r) => {
  const walk = frames(r * 5), attack = frames(r * 5 + 1), tank = frames(r * 5 + 2), giant = frames(r * 5 + 4);
  console.log(race, 'snímků', walk.length, attack.length, tank.length, giant.length);
  walk.slice(0, 8).forEach((f, i) => put(`an_${race}_inf1_walk${i}`, f));
  // u xenomorfů sahají výtrysky k sousedům, proto jsou hranice zadané ručně
  const fire = race === 'xeno' ? frames(r * 5 + 1, [[230, 284], [285, 311], [317, 351], [386, 431]]) : attack.slice(6, 10);
  fire.forEach((f, i) => put(`an_${race}_inf1_fire${i}`, f));
  walk.slice(-3).forEach((f, i) => put(`an_${race}_inf1_die${i}`, f));
  giant.slice(0, 4).forEach((f, i) => put(`an_${race}_walker_walk${i}`, f));
  [giant[4], giant[5]].forEach((f, i) => put(`an_${race}_walker_fire${i}`, f));
  giant.slice(-3).forEach((f, i) => put(`an_${race}_walker_die${i}`, f));
  tank.slice(-2).forEach((f, i) => put(`an_${race}_tank_die${i}`, f));
});

// ---------- ložiska: bílé pozadí
const n = readPng('art/vstup/n19.png');
const around = (i, w, h) => { const x = i % w, y = (i / w) | 0, out = []; if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (y) out.push(i - w); if (y < h - 1) out.push(i + w); return out; };
function deposit(x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, px = i => ((y0 + ((i / w) | 0)) * n.w + x0 + (i % w)) * 4;
  const light = i => { const j = px(i), lo = Math.min(n.d[j], n.d[j + 1], n.d[j + 2]), hi = Math.max(n.d[j], n.d[j + 1], n.d[j + 2]); return lo > 185 && hi - lo < 75; };
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if ((!x || !y || x === w - 1 || y === h - 1) && light(i)) { bg[i] = 1; q.push(i); } }
  for (let k = 0; k < q.length; k++) for (const j of around(q[k], w, h)) if (!bg[j] && light(j)) { bg[j] = 1; q.push(j); }
  // jen velké souvislé části, odřezky sousedů pryč
  const seen = new Uint8Array(w * h), parts = [];
  for (let i = 0; i < w * h; i++) { if (bg[i] || seen[i]) continue; const p = [i]; seen[i] = 1; for (let k = 0; k < p.length; k++) for (const j of around(p[k], w, h)) if (!bg[j] && !seen[j]) { seen[j] = 1; p.push(j); } parts.push(p); }
  const big = Math.max(...parts.map(p => p.length)), keep = parts.filter(p => p.length > big * .08);
  let l = w, r = 0, t = h, b = 0;
  for (const p of keep) for (const i of p) { l = Math.min(l, i % w); r = Math.max(r, i % w); t = Math.min(t, (i / w) | 0); b = Math.max(b, (i / w) | 0); }
  const out = image(r - l + 1, b - t + 1);
  for (const p of keep) for (const i of p) { const x = i % w - l, y = ((i / w) | 0) - t; paste(out, n, x, y, x0 + (i % w), y0 + ((i / w) | 0), 1, 1); }
  return out;
}
const NODES = {
  crystal: [[8, 66, 86, 128], [88, 52, 200, 136], [210, 32, 350, 136]],
  iron: [[732, 66, 814, 132], [814, 44, 950, 132], [954, 36, 1118, 134]],
  fuel: [[928, 384, 990, 440], [996, 370, 1100, 442], [800, 598, 952, 714]],
};
for (const [type, boxes] of Object.entries(NODES)) boxes.forEach((box, i) => save(`node_${type}_${i}`, deposit(...box)));

// ---------- planety: pás 12 snímků otáčení
const p = readPng('art/vstup/n20.png'), S = 100;
['earth', 'desert', 'alien', 'ice', 'lava'].forEach((name, row) => {
  const strip = image(S * 12, S), cy = [50, 154, 259, 363, 469][row];
  for (let f = 0; f < 12; f++) {
    // střed koule podle skutečných pixelů
    const guess = Math.round(117 + f * 115.5);
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (let y = cy - 52; y <= cy + 52; y++) for (let x = guess - 56; x <= guess + 56; x++) if (y >= 0 && x >= 0 && x < p.w && p.d[(y * p.w + x) * 4 + 3] > 200) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const mx = (l + r) / 2, my = (t + b) / 2, rad = Math.min(r - l, b - t) / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x + .5 - S / 2) / (S / 2 - 1), dy = (y + .5 - S / 2) / (S / 2 - 1), dist = Math.hypot(dx, dy);
      if (dist > 1) continue;
      const sx = Math.round(mx + dx * rad), sy = Math.round(my + dy * rad), i = (sy * p.w + sx) * 4, j = (y * strip.w + f * S + x) * 4;
      strip.d[j] = p.d[i]; strip.d[j + 1] = p.d[i + 1]; strip.d[j + 2] = p.d[i + 2]; strip.d[j + 3] = dist > .97 ? 190 : 255;
    }
  }
  save(`planet_${name}`, strip);
});
writeFileSync('client/img/frames.json', JSON.stringify(list));

const names = Object.keys(list).filter(k => !k.startsWith('planet')), CW = 110, cols = 14, sheet = image(CW * cols, CW * Math.ceil(names.length / cols));
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
names.forEach((nm, i) => { const s = readPng(`client/img/${nm}.png`), k = Math.min(104 / s.w, 104 / s.h, 2); paste(sheet, s, (i % cols) * CW + 3, Math.floor(i / cols) * CW + 3, 0, 0, s.w, s.h, k); });
writePng('art/sheet_frames.png', sheet);
console.log(Object.keys(list).length, 'obrázků');
