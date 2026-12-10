// Společné vyřezávání z archů: pozadí podle průhlednosti nebo světlé barvy, ořez na obsah.
import { image } from './png.js';

const around = (i, w, h) => { const x = i % w, y = (i / w) | 0, out = []; if (x) out.push(i - 1); if (x < w - 1) out.push(i + 1); if (y) out.push(i - w); if (y < h - 1) out.push(i + w); return out; };

// maska pozadí výřezu: průhledné body a světlé body spojené s okrajem
export function mask(src, x0, y0, w, h, { alpha = 190, light = 205, sat = 30, solid = 244 } = {}) {
  const px = i => ((y0 + ((i / w) | 0)) * src.w + x0 + (i % w)) * 4;
  const empty = i => { const p = px(i), d = src.d; if (d[p + 3] < alpha) return true; const lo = Math.min(d[p], d[p + 1], d[p + 2]), hi = Math.max(d[p], d[p + 1], d[p + 2]); return lo > light && hi - lo < sat; };
  const bg = new Uint8Array(w * h), q = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; if ((!x || !y || x === w - 1 || y === h - 1) && empty(i)) { bg[i] = 1; q.push(i); } }
  for (let a = 0; a < q.length; a++) for (const j of around(q[a], w, h)) if (!bg[j] && empty(j)) { bg[j] = 1; q.push(j); }
  for (let i = 0; i < w * h; i++) { const p = px(i), d = src.d; if (d[p + 3] < alpha * .6 || Math.min(d[p], d[p + 1], d[p + 2]) > solid) bg[i] = 1; }
  return bg;
}

export function parts(bg, w, h) {
  const seen = new Uint8Array(w * h), out = [];
  for (let i = 0; i < w * h; i++) {
    if (bg[i] || seen[i]) continue;
    const p = { px: [i], l: w, r: 0, t: h, b: 0 }; seen[i] = 1;
    for (let a = 0; a < p.px.length; a++) { const u = p.px[a], x = u % w, y = (u / w) | 0; p.l = Math.min(p.l, x); p.r = Math.max(p.r, x); p.t = Math.min(p.t, y); p.b = Math.max(p.b, y); for (const j of around(u, w, h)) if (!bg[j] && !seen[j]) { seen[j] = 1; p.px.push(j); } }
    out.push(p);
  }
  return out;
}

// obrázek z vybraných dílů; ax = kotva podle horní části postavy
export function picture(src, x0, y0, w, list) {
  const all = list.flatMap(p => p.px), l = Math.min(...list.map(p => p.l)), r = Math.max(...list.map(p => p.r)), t = Math.min(...list.map(p => p.t)), b = Math.max(...list.map(p => p.b));
  const out = image(r - l + 1, b - t + 1); let sum = 0, n = 0;
  for (const i of all) {
    const x = i % w - l, y = ((i / w) | 0) - t, p = ((y0 + ((i / w) | 0)) * src.w + x0 + (i % w)) * 4, q = (y * out.w + x) * 4;
    out.d[q] = src.d[p]; out.d[q + 1] = src.d[p + 1]; out.d[q + 2] = src.d[p + 2]; out.d[q + 3] = 255;
    if (y < out.h * .45) { sum += x; n++; }
  }
  return { im: out, ax: Math.round(sum / Math.max(1, n)) };
}

// jeden předmět v obdélníku: největší díl a všechno dost velké kolem
export function item(src, x0, y0, x1, y1, opt) {
  const w = x1 - x0, h = y1 - y0, all = parts(mask(src, x0, y0, w, h, opt), w, h);
  const big = Math.max(...all.map(p => p.px.length));
  return picture(src, x0, y0, w, all.filter(p => p.px.length > Math.max(8, big * .03)));
}

// řada n snímků vedle sebe: n největších dílů, drobky (výstřely, jiskry) k nejbližšímu vlevo
export function strip(src, x0, y0, x1, y1, n, opt) {
  const w = x1 - x0, h = y1 - y0, all = parts(mask(src, x0, y0, w, h, opt), w, h);
  const main = all.slice().sort((a, b) => b.px.length - a.px.length).slice(0, n).sort((a, b) => a.l - b.l);
  const groups = main.map(m => [m]);
  for (const p of all) {
    if (main.includes(p) || p.px.length < 6) continue;
    let best = -1, bd = 14;
    main.forEach((m, i) => { const gap = Math.max(0, m.l - p.r, p.l - m.r); if (gap < bd) { bd = gap; best = i; } });
    if (best >= 0) groups[best].push(p);
  }
  return groups.map(g => picture(src, x0, y0, w, g));
}
