// Realističtější vzhled: opotřebení materiálu, měkčí vnitřní obrysy, vržené stíny.
import { hash, vnoise } from './core.js';

const lum = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;

// tmavé linky uvnitř tvaru splynou s okolím, obrys siluety zůstane jen jemný
export function soften(a, inner = .55, edge = .22) {
  const { w, h, d } = a, s = d.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!s[i + 3] || lum(s, i) > 52) continue;
    let r = 0, g = 0, b = 0, n = 0, solid = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y * w + X) * 4; if (!s[j + 3]) continue;
      solid++; if (lum(s, j) > 52) { r += s[j]; g += s[j + 1]; b += s[j + 2]; n++; }
    }
    if (!n) continue; const k = solid === 4 ? inner : edge;
    d[i] = s[i] * (1 - k) + r / n * k; d[i + 1] = s[i + 1] * (1 - k) + g / n * k; d[i + 2] = s[i + 2] * (1 - k) + b / n * k;
  }
  return a;
}

// zrno, šmouhy po dešti, rez, ztmavení u země, světlo zleva
export function weather(a, seed = 1, amount = 1) {
  const { w, h, d } = a; let top = h, bot = 0, left = w, right = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { top = Math.min(top, y); bot = Math.max(bot, y); left = Math.min(left, x); right = Math.max(right, x); }
  const bottom = new Int16Array(w); for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (d[(y * w + x) * 4 + 3]) { bottom[x] = y; break; }
  for (let y = top; y <= bot; y++) for (let x = left; x <= right; x++) {
    const i = (y * w + x) * 4; if (!d[i + 3]) continue;
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 205 && g > 140 && b < 150) continue;                       // světla a ohně nešpinit
    const gray = Math.max(r, g, b) - Math.min(r, g, b) < 60 && lum(d, i) > 55;
    let f = 1 + ((vnoise(x / 6, y / 6, seed) - .5) * .16 + (hash(x, y, seed) - .5) * .09) * amount;
    f *= 1.09 - .17 * (y - top) / Math.max(1, bot - top);
    f *= 1.06 - .13 * (x - left) / Math.max(1, right - left);
    const fromBase = bottom[x] - y; if (fromBase < 7) f *= .8 + fromBase * .028;
    if (gray) {
      const streak = vnoise(x / 1.4, y / 17, seed + 3); if (streak > .68) f *= 1 - (streak - .68) * .75 * amount;
      const rust = vnoise(x / 5, y / 9, seed + 9); if (rust > .74 && hash(x, y, seed + 4) > .45) { const k = (rust - .74) * 2.4 * amount; r = r * (1 - k) + 122 * k; g = g * (1 - k) + 82 * k; b = b * (1 - k) + 52 * k; }
      if (fromBase < 12 && hash(x, y, seed + 6) > .5 + fromBase * .04) { r = r * .6 + 40; g = g * .6 + 32; b = b * .6 + 20; }   // bláto
      if (hash(x, y, seed + 8) > .992) f *= 1.3;                          // oděrky
    }
    d[i] = r * f; d[i + 1] = g * f; d[i + 2] = b * f;
  }
  return a;
}
export const realistic = (a, seed, amount) => weather(soften(a), seed, amount);

// stín siluety vržený doprava dolů; vrací masku 0..1
export function castShadow(mask, W, H, art, ox, oy, o = {}) {
  const { w, h, d } = art;
  const mark = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] < v) mask[y * W + x] = v; };
  for (let x = 0; x < w; x++) {
    let bot = -1; for (let y = h - 1; y >= 0; y--) if (d[(y * w + x) * 4 + 3]) { bot = y; break; }
    if (bot < 0) continue;
    for (let y = bot; y >= 0; y--) {
      if (!d[(y * w + x) * 4 + 3]) continue;
      if (o.lift) { mark(ox + x + 16, oy + o.lift + y * .62, .75); mark(ox + x + 17, oy + o.lift + y * .62, .75); continue; }
      const up = bot - y, sx = ox + x + up * .58, sy = oy + bot - up * .2, v = Math.max(.55, 1 - up / 260);
      mark(sx, sy, v); mark(sx + 1, sy, v); mark(sx, sy + 1, v);
    }
    if (!o.lift) for (let k = 1; k <= 3; k++) mark(ox + x, oy + bot + k, 1);   // kontaktní stín
  }
}
export function blur(m, W, H, r) {
  const t = new Float32Array(m.length);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < W; x++) { if (x + r < W) s += m[y * W + x + r]; if (x - r - 1 >= 0) s -= m[y * W + x - r - 1]; if (x >= 0) t[y * W + x] = s / (2 * r + 1); } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += t[(y + r) * W + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * W + x]; if (y >= 0) m[y * W + x] = s / (2 * r + 1); } }
  return m;
}
