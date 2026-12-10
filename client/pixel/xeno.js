// Budovy Xenomorfů: živé tvary stejného stylu jako úl.
import { Art, P, hash } from './core.js';
import { hive } from './units.js';

const X = P.xeno, C = P.chitin, G = P.glow;
const at = a => v => v.map(Math.round);

function roots(a, cx, by, r, seed) {
  for (let i = 0; i < 12; i++) {
    let an = i / 12 * 6.283 + seed, x = cx + Math.cos(an) * r * .6, y = by + Math.sin(an) * r * .26;
    for (let k = 0; k < 5; k++) { an += (hash(i, k, seed) - .5) * .7; const nx = x + Math.cos(an) * r * .13, ny = y + Math.sin(an) * r * .07; a.line(x, y, nx, ny, C[2], k < 2 ? 3 : 2); a.line(x, y - 1, nx, ny - 1, C[4]); x = nx; y = ny; }
  }
}
function sac(a, x, y, r) { a.sculpt([[Math.round(x), Math.round(y), r, r + 1, 0]], X, { max: 5 }); a.ell(Math.round(x), Math.round(y), Math.max(1, r - 3), Math.max(1, r - 2), G[3]); a.px(x - 2, y - 2, G[6]); }
const horn = (a, bx, by, mx, my, tx, ty, w) => a.part(t => {
  let q;
  for (let i = 0; i <= 14; i++) { const u = i / 14, x = bx * (1 - u) ** 2 + 2 * mx * u * (1 - u) + tx * u * u, y = by * (1 - u) ** 2 + 2 * my * u * (1 - u) + ty * u * u, th = Math.max(1, Math.round(w * (1 - u) + 1)); if (q) { t.line(q[0], q[1], x, y, C[3], th); t.line(q[0] - (th >> 1), q[1], x - (th >> 1), y, u > .6 ? X[4] : C[5]); } q = [x, y]; }
}, C[0]);

export function nest() {
  const a = new Art(150, 130), cx = 75, by = 100;
  roots(a, cx, by, 52, 3);
  a.sculpt([[cx, by - 6, 50, 22, 0], [cx - 24, by - 12, 22, 18, 4], [cx + 22, by - 14, 24, 20, 4]], C, { bump: 6, seed: 3 });
  for (const [dx, dy, r] of [[-26, -26, 13], [0, -36, 17], [27, -24, 13], [-12, -12, 10], [15, -10, 11], [36, -6, 8], [-38, -6, 8]]) sac(a, cx + dx, by + dy, r);
  return a;
}
export function bloom() {
  const a = new Art(150, 150), cx = 75, by = 124;
  roots(a, cx, by, 48, 5);
  for (let i = 0; i < 7; i++) { const an = 3.4 + i / 6 * 2.6; horn(a, cx + Math.cos(an) * 14, by - 22, cx + Math.cos(an) * 58, by - 34 + Math.sin(an) * 20, cx + Math.cos(an) * 46, by - 78 + Math.sin(an) * 26, 15); }
  a.sculpt([[cx, by - 10, 30, 20, 0], [cx, by - 28, 22, 18, 3]], X, { bump: 4, seed: 5, max: 5 });
  a.part(t => { t.ell(cx, by - 46, 18, 18, G[2]); t.ell(cx - 2, by - 48, 13, 13, G[3]); t.ell(cx - 5, by - 51, 7, 7, G[5]); t.ell(cx - 7, by - 53, 2, 2, G[6]); }, C[0]);
  for (const s of [-1, 1]) horn(a, cx + s * 18, by - 4, cx + s * 52, by - 20, cx + s * 30, by - 58, 13);
  return a;
}
export function pit() {
  const a = new Art(180, 130), cx = 90, by = 94;
  roots(a, cx, by, 66, 7);
  a.sculpt(Array.from({ length: 14 }, (_, i) => at(a)([cx + Math.cos(i / 14 * 6.283) * 50, by - 8 + Math.sin(i / 14 * 6.283) * 22, 17, 12 + hash(i, 7) * 5, Math.sin(i / 14 * 6.283) * 6])), C, { bump: 5, seed: 7 });
  a.ell(cx, by - 10, 36, 15, G[0]); a.ell(cx, by - 9, 31, 12, G[1]); a.ell(cx - 3, by - 10, 22, 8, G[2]); a.ell(cx - 8, by - 12, 9, 3, G[4]);
  for (let i = 0; i < 7; i++) sac(a, cx + (hash(i, 9) - .5) * 52, by - 10 + (hash(i, 10) - .5) * 14, 4 + (hash(i, 11) * 3 | 0));
  for (const s of [-1, 1]) horn(a, cx + s * 52, by - 4, cx + s * 78, by - 40, cx + s * 40, by - 60, 12);
  return a;
}
export function spire() {
  const a = new Art(220, 220), cx = 110, by = 190;
  roots(a, cx, by, 84, 9);
  for (const s of [-1, 1]) horn(a, cx + s * 62, by - 6, cx + s * 96, by - 90, cx + s * 22, by - 130, 22);
  a.sculpt([[cx, by - 14, 70, 28, 0], [cx, by - 40, 40, 34, 4], [cx, by - 74, 27, 34, 6], [cx, by - 108, 19, 30, 8], [cx, by - 138, 12, 24, 10]], X, { bump: 6, seed: 9, max: 5 });
  for (let i = 0; i < 5; i++) { a.ell(cx, by - 40 - i * 26, 8 - i, 4, C[0]); a.ell(cx, by - 40 - i * 26, 6 - i, 3, G[3]); a.px(cx - 2, by - 41 - i * 26, G[6]); }
  for (const s of [-1, 1]) { horn(a, cx + s * 20, by - 140, cx + s * 40, by - 168, cx + s * 8, by - 182, 8); horn(a, cx + s * 36, by + 2, cx + s * 70, by - 30, cx + s * 44, by - 62, 14); }
  for (const [dx, dy] of [[-40, -8], [-22, 4], [24, 2], [44, -10]]) sac(a, cx + dx, by + dy, 8);
  return a;
}
export function crawlerBase() {
  const a = new Art(100, 90), cx = 50, by = 70;
  roots(a, cx, by, 34, 11);
  a.sculpt([[cx, by - 8, 30, 16, 0], [cx, by - 20, 18, 14, 4]], C, { bump: 4, seed: 11 });
  for (const s of [-1, 1]) horn(a, cx + s * 20, by - 4, cx + s * 40, by - 22, cx + s * 22, by - 38, 9);
  return a;
}
export function sporeStalk() {
  const a = new Art(110, 170), cx = 55, by = 146;
  roots(a, cx, by, 34, 13);
  a.sculpt([[cx, by - 8, 24, 14, 0], ...Array.from({ length: 16 }, (_, i) => [Math.round(cx + Math.sin(i / 3.4) * 7), by - 16 - i * 5, 7, 7, 1])], C, { bump: 2, seed: 13 });
  a.sculpt([[cx - 7, by - 106, 24, 20, 0]], X, { bump: 5, seed: 14, max: 5 });
  a.part(t => { t.ell(cx - 7, by - 104, 10, 11, G[2]); t.ell(cx - 9, by - 106, 6, 7, G[4]); t.ell(cx - 11, by - 108, 2, 2, G[6]); }, C[0]);
  for (let i = 0; i < 6; i++) sac(a, cx - 7 + Math.cos(i) * 26, by - 106 + Math.sin(i * 1.7) * 20, 4);
  return a;
}
export function sporeCannon() {
  const a = new Art(200, 200), cx = 96, by = 170;
  roots(a, cx, by, 70, 15);
  a.sculpt([[cx, by - 16, 58, 30, 0], [cx - 14, by - 36, 34, 28, 4]], C, { bump: 6, seed: 15 });
  a.sculpt(Array.from({ length: 12 }, (_, i) => [Math.round(cx - 8 + i * 5.4), Math.round(by - 52 - i * 7), 22 - i, 22 - i, 8 + i]), X, { bump: 4, seed: 16, max: 5 });
  a.part(t => { t.ell(cx + 54, by - 132, 14, 12, C[0]); t.ell(cx + 54, by - 132, 10, 8, G[2]); t.ell(cx + 51, by - 135, 5, 4, G[5]); }, C[0]);
  for (let i = 0; i < 6; i++) sac(a, cx - 44 + i * 18, by - 10 + (i % 2) * 8, 8);
  for (const s of [-1, 1]) horn(a, cx + s * 48, by - 8, cx + s * 80, by - 50, cx + s * 42, by - 76, 15);
  return a;
}
export const hiveMain = () => hive(62, 5);
export const warren = () => hive(40, 9);
export const brood = () => hive(52, 13);
