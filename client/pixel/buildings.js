// Budovy Terranů. Dveře ≈ 28 px (voják má 24 px).
import { Art, P, hash } from './core.js';
const S = P.steel, B = P.blue, G = P.gold, D = P.slate;

// ---------------------------------------------------------------- detaily
function windows(a, f, side, u, v, n, step, w = 4, h = 6) {
  for (let i = 0; i < n; i++) {
    const U = u + i * step;
    a.face(f, side, U - 1, v - 1, w + 2, h + 2, S[0]);
    a.face(f, side, U, v, w, h, G[3]); a.face(f, side, U, v + h - 3, w, 3, G[4]); a.face(f, side, U, v + h - 1, w, 1, G[6]); a.face(f, side, U + (w >> 1), v, 1, h, G[1]);
    a.face(f, side, U - 1, v - 2, w + 2, 1, side === 'L' ? S[5] : S[4]);
  }
}
function door(a, f, side, u, w, h) {
  a.face(f, side, u - 3, 1, w + 6, h + 4, S[0]);
  a.face(f, side, u - 2, 1, w + 4, h + 3, side === 'L' ? S[5] : S[4]);
  a.face(f, side, u - 1, 1, w + 2, h + 1, S[1]);
  const half = (w - 1) >> 1;
  for (const U of [u, u + w - half]) {
    a.face(f, side, U, 1, half, h - 1, B[2]); a.face(f, side, U, h * .45 | 0, half, h * .55 | 0, B[3]); a.face(f, side, U, h - 4, half, 3, B[4]);
    for (let i = 0; i < half; i++) { const [X, Y] = f[side](U + i, 6 + i); a.px(X, Y, B[5]); a.px(X, Y - 1, B[4]); }
  }
  a.face(f, side, u + (w >> 1), 1, 1, h, S[0]);
  a.face(f, side, u + (w >> 1) - 2, h * .4 | 0, 1, 4, G[4]); a.face(f, side, u + (w >> 1) + 2, h * .4 | 0, 1, 4, G[4]);
  a.face(f, side, u - 1, h + 3, w + 2, 2, B[3]); a.face(f, side, u + 2, h + 3, w - 4, 1, B[6]);
}
function stripe(a, f, side, v, h = 3, u = 2, w) {
  w = w ?? (side === 'L' ? f.a : f.b) - 4; const c = side === 'L' ? [B[4], B[3], B[2]] : [B[3], B[2], B[1]];
  a.face(f, side, u, v, w, h, c[1]); a.face(f, side, u, v + h - 1, w, 1, c[0]); a.face(f, side, u, v - 1, w, 1, S[1]);
}
function panels(a, f, side, step, v0, v1) {
  const len = side === 'L' ? f.a : f.b, dark = side === 'L' ? S[2] : S[1], light = side === 'L' ? S[5] : S[3];
  for (let u = step; u < len - 4; u += step) { a.face(f, side, u, v0, 1, v1 - v0, dark); a.face(f, side, u + 1, v0, 1, v1 - v0, light); }
}
function rivets(a, f, side, v, step = 6) { const len = side === 'L' ? f.a : f.b; for (let u = 3; u < len - 2; u += step) { const [X, Y] = f[side](u, v); a.px(X, Y, side === 'L' ? S[6] : S[5]); a.px(X, Y + 1, S[1]); } }
function grille(a, f, side, u, v, w, h) { a.face(f, side, u - 1, v - 1, w + 2, h + 2, side === 'L' ? S[5] : S[4]); a.face(f, side, u, v, w, h, S[0]); for (let j = 1; j < h; j += 3) a.face(f, side, u + 1, v + j, w - 2, 1, S[3]); }
function hazard(a, f, side, v, h = 4) { const len = side === 'L' ? f.a : f.b; for (let u = 1; u < len - 1; u++) for (let j = 0; j < h; j++) { const [X, Y] = f[side](u, v + j); a.px(X, Y, ((u + j) % 8) < 4 ? G[side === 'L' ? 4 : 3] : S[0]); } }
function ladder(a, f, side, u, v0, v1) { a.face(f, side, u, v0, 1, v1 - v0, S[0]); a.face(f, side, u + 5, v0, 1, v1 - v0, S[0]); for (let v = v0 + 2; v < v1; v += 3) a.face(f, side, u + 1, v, 4, 1, S[5]); }
// zábradlí kolem přední části střechy
function rail(a, f) {
  const { x, y, h, a: la, b: lb } = f, yy = y - h;
  a.line(x - la + 2, yy - la / 2 - 5 + 1, x, yy - 5, S[6]); a.line(x, yy - 5, x + lb - 2, yy - lb / 2 - 5 + 1, S[4]);
  for (let u = 2; u <= la; u += 9) { const X = x - u, Y = yy - Math.floor(u / 2); a.line(X, Y, X, Y - 5, S[1]); a.px(X, Y - 5, S[6]); }
  for (let u = 8; u <= lb; u += 9) { const X = x + u, Y = yy - Math.floor(u / 2); a.line(X, Y, X, Y - 5, S[1]); a.px(X, Y - 5, S[5]); }
}
export function antenna(a, x, y, h) {
  a.part(t => {
    t.line(x, y, x, y - h, S[5]); t.line(x + 1, y, x + 1, y - h * .55 | 0, S[3]);
    for (const [k, w] of [[.42, 4], [.66, 3], [.86, 2]]) { const Y = y - h * k | 0; t.line(x - w, Y, x + w, Y, S[4]); t.px(x - w, Y - 1, S[6]); t.px(x + w, Y - 1, S[6]); }
  }, S[0]);
  a.part(t => { t.rect(x - 1, y - h - 3, 3, 3, P.red[4]); t.px(x - 1, y - h - 3, P.red[6]); }, P.red[0]);
}
function beacon(a, x, y, pal = B) { a.part(t => { t.rect(x - 2, y - 2, 5, 3, D[4]); t.rect(x - 1, y - 6, 3, 4, pal[4]); t.px(x - 1, y - 6, pal[6]); t.px(x - 1, y - 5, pal[6]); t.px(x, y - 7, pal[5]); }, pal[0]); }
function roofUnit(a, x, y, w = 14) { const f = a.block(x, y, w, w, 6, S); for (let i = 3; i < w - 2; i += 3) a.topQuad(f, i, 2, 1, w - 4, S[1]); a.face(f, 'L', 3, 2, w - 6, 2, S[2]); return f; }
function fanUnit(a, x, y) { const f = a.block(x, y, 18, 18, 5, S); a.ell(x, y - 14, 10, 5, S[0]); a.ell(x, y - 14, 8, 4, D[2]); a.line(x - 7, y - 14, x + 7, y - 14, S[3]); a.line(x - 4, y - 17, x + 4, y - 11, S[3]); a.line(x + 4, y - 17, x - 4, y - 11, S[3]); a.ell(x, y - 14, 2, 1, S[5]); return f; }
function drum(a, x, y, r = 7, h = 18) {
  a.cyl(x, y, r, h, S);
  a.part(t => { for (let i = -r; i <= r; i++) { const k = i / r, dy = Math.round(Math.sqrt(1 - k * k) * r / 2); for (const v of [4, h - 6]) t.px(x + i, y - v + dy, i < -r / 3 ? B[5] : i < r / 3 ? B[3] : B[2]), t.px(x + i, y - v + dy + 1, i < 0 ? B[3] : B[1]); } });
  a.ell(x, y - h, 2, 1, S[1]);
}
function crate(a, x, y, pal = P.wood) { const f = a.block(x, y, 10, 10, 8, pal); a.face(f, 'L', 4, 1, 2, 6, pal[2]); a.face(f, 'R', 4, 1, 2, 6, pal[1]); }
function pipe(a, pts, pal = G) {
  a.part(t => {
    for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; if (Math.abs(x1 - x0) < 2) { t.rect(x0 - 1, Math.min(y0, y1), 3, Math.abs(y1 - y0), pal[3]); t.rect(x0 - 1, Math.min(y0, y1), 1, Math.abs(y1 - y0), pal[5]); } else { t.line(x0, y0, x1, y1, pal[3]); t.line(x0, y0 - 1, x1, y1 - 1, pal[5]); t.line(x0, y0 + 1, x1, y1 + 1, pal[2]); } }
    for (const [x, y] of pts) { t.rect(x - 2, y - 2, 5, 4, pal[3]); t.rect(x - 2, y - 2, 5, 1, pal[5]); }
  }, pal[0]);
}
function chimney(a, x, y, r, h) {
  a.cyl(x, y, r + 3, 6, D); a.cyl(x, y - 5, r, h, S);
  for (const k of [.22, .5, .78]) a.cyl(x, y - 5 - Math.round(h * k), r + 1, 4, k === .5 ? B : D);
  a.cyl(x, y - 5 - h, r + 2, 6, S, { cap: S[1], cap2: S[0] });
}
const result = (art, x, y, a, b, h) => Object.assign(art, { foot: { x, y, a, b, h } });

// ---------------------------------------------------------------- velitelské centrum
export function hq() {
  const W = 270, H = 285, a = new Art(W, H), cx = 134, by = 276;
  const base = a.block(cx, by, 124, 124, 8, D, { top: S[2] });
  hazard(a, base, 'L', 2, 3); hazard(a, base, 'R', 2, 3);
  for (let i = 14; i < 120; i += 18) a.topQuad(base, i, 2, 1, 118, S[1]);
  for (let i = 14; i < 120; i += 18) a.topQuad(base, 2, i, 118, 1, S[1]);
  const pylon = (x, y, hh) => {
    a.block(x, y, 18, 18, 5, D);
    const f = a.block(x, y - 5, 16, 16, hh, S); panels(a, f, 'L', 8, 3, hh - 3); a.face(f, 'L', 5, 8, 5, hh - 16, S[0]); a.face(f, 'L', 6, 9, 3, hh - 18, B[3]); a.face(f, 'L', 6, hh - 15, 3, 5, B[5]); stripe(a, f, 'R', hh - 9, 3, 1, 14);
    const c = a.block(x, y - 5 - hh, 18, 18, 8, B); a.topQuad(c, 4, 4, 10, 10, B[6]); a.topQuad(c, 5, 5, 9, 9, B[4]);
    beacon(a, x, y - hh - 20);
  };
  pylon(cx - 88, by - 66, 40); pylon(cx + 88, by - 66, 40);
  // hlavní trup
  const m = a.block(cx, by - 20, 88, 88, 46, S);
  panels(a, m, 'L', 15, 4, 34); panels(a, m, 'R', 15, 4, 34);
  stripe(a, m, 'L', 36, 5); stripe(a, m, 'R', 36, 5); rivets(a, m, 'L', 43); rivets(a, m, 'R', 43);
  windows(a, m, 'L', 8, 22, 3, 10); windows(a, m, 'R', 48, 22, 4, 10); windows(a, m, 'R', 48, 8, 4, 10);
  door(a, m, 'L', 46, 28, 28);
  grille(a, m, 'R', 10, 6, 24, 22); ladder(a, m, 'R', 39, 2, 44);
  windows(a, m, 'L', 8, 8, 3, 10);
  // schody před vchodem
  for (let i = 0; i < 4; i++) { const f = a.block(cx - 26 - i * 4, by - 26 + i * 2 + 4, 36, 4, 7 - i * 2 > 0 ? 7 - i * 2 : 1, S); a.face(f, 'L', 2, 0, 3, 1, G[4]); }
  rail(a, m);
  // druhé patro
  const u = a.block(cx, by - 74, 62, 62, 26, S);
  panels(a, u, 'L', 15, 2, 22); stripe(a, u, 'L', 20, 3); stripe(a, u, 'R', 20, 3);
  for (const U of [8, 24, 40]) { a.face(u, 'L', U - 1, 4, 13, 13, S[0]); a.face(u, 'L', U, 5, 11, 11, B[3]); a.face(u, 'L', U, 11, 11, 5, B[4]); a.face(u, 'L', U + 2, 7, 2, 8, B[6]); a.face(u, 'L', U + 6, 5, 1, 11, B[1]); }
  a.face(u, 'R', 7, 4, 48, 13, S[0]); a.face(u, 'R', 8, 5, 46, 11, B[2]); a.face(u, 'R', 8, 11, 46, 5, B[3]); for (let U = 14; U < 54; U += 8) a.face(u, 'R', U, 5, 1, 11, S[0]); a.face(u, 'R', 10, 13, 12, 1, B[5]);
  rail(a, u);
  // modré pancéřové bloky na rozích
  for (const [x, y] of [[cx - 44, by - 82], [cx + 44, by - 82]]) { const f = a.block(x, y, 22, 22, 16, B); a.face(f, 'L', 5, 4, 12, 8, B[2]); a.face(f, 'L', 6, 5, 10, 6, B[5]); a.face(f, 'L', 6, 5, 10, 2, B[3]); a.topQuad(f, 5, 5, 12, 12, B[4]); }
  // horní plošina
  const t = a.block(cx, by - 104, 40, 40, 11, D, { top: S[3] }); a.face(t, 'L', 3, 3, 34, 4, S[0]); for (let U = 5; U < 36; U += 5) a.face(t, 'L', U, 4, 3, 2, G[4]); stripe(a, t, 'R', 4, 3);
  antenna(a, cx - 36, by - 122, 48); antenna(a, cx + 38, by - 120, 36);
  roofUnit(a, cx - 18, by - 112, 14);
  // centrální věž
  chimney(a, cx, by - 130, 14, 62);
  a.cyl(cx, by - 202, 9, 12, B); a.cyl(cx, by - 214, 11, 4, S); a.cyl(cx, by - 218, 5, 14, S, { tr: 3 });
  a.part(q => { q.line(cx, by - 234, cx, by - 258, S[5]); q.line(cx + 1, by - 234, cx + 1, by - 248, S[3]); }, S[0]); beacon(a, cx, by - 258);
  for (const dx of [-9, -3, 3, 9]) a.rect(cx + dx - 1, by - 209, 2, 4, B[6]);
  fanUnit(a, cx + 24, by - 116);
  // přední věžičky
  pylon(cx - 90, by - 26, 28); pylon(cx + 90, by - 28, 28);
  // zásobníky a potrubí
  drum(a, cx + 26, by - 12, 8, 22); drum(a, cx + 44, by - 21, 8, 22);
  pipe(a, [[cx + 52, by - 36], [cx + 66, by - 43], [cx + 66, by - 62]]);
  crate(a, cx - 58, by - 18); crate(a, cx - 46, by - 12); crate(a, cx - 53, by - 22, S);
  return result(a, cx, by, 124, 124, 70);
}

// ---------------------------------------------------------------- fúzní reaktor
export function reactor() {
  const a = new Art(190, 215), cx = 90, by = 206;
  const base = a.block(cx, by, 74, 84, 6, D, { top: S[2] }); hazard(a, base, 'L', 1, 3);
  const m = a.block(cx, by - 9, 62, 70, 36, S);
  panels(a, m, 'L', 15, 3, 26); stripe(a, m, 'L', 28, 4); stripe(a, m, 'R', 28, 4); rivets(a, m, 'L', 34); rivets(a, m, 'R', 34);
  door(a, m, 'L', 32, 20, 25); windows(a, m, 'L', 8, 12, 2, 10); windows(a, m, 'R', 10, 12, 4, 11); grille(a, m, 'R', 55, 8, 11, 16);
  rail(a, m);
  const r = a.block(cx, by - 47, 52, 60, 9, D, { top: S[3] }); stripe(a, r, 'L', 3, 3); stripe(a, r, 'R', 3, 3);
  chimney(a, cx - 8, by - 82, 11, 54); chimney(a, cx + 24, by - 72, 11, 40);
  roofUnit(a, cx - 28, by - 62, 16);
  const g = a.block(cx + 8, by - 52, 20, 20, 17, B); a.face(g, 'R', 4, 4, 12, 9, B[0]); a.face(g, 'R', 5, 5, 10, 7, G[4]); a.face(g, 'R', 5, 9, 10, 3, G[6]); a.topQuad(g, 5, 5, 10, 10, B[6]);
  pipe(a, [[cx - 54, by - 34], [cx - 54, by - 66], [cx - 34, by - 76], [cx - 18, by - 76]]);
  drum(a, cx + 56, by - 16, 9, 26); drum(a, cx + 72, by - 26, 8, 22);
  crate(a, cx - 44, by - 6, S);
  return result(a, cx, by, 74, 84, 60);
}

// ---------------------------------------------------------------- kasárna
export function barracks() {
  const a = new Art(200, 165), cx = 78, by = 156;
  a.block(cx, by, 66, 98, 5, D, { top: S[2] });
  const m = a.block(cx, by - 7, 54, 86, 32, S);
  panels(a, m, 'R', 17, 3, 22); stripe(a, m, 'L', 25, 4); stripe(a, m, 'R', 25, 4); rivets(a, m, 'R', 30);
  door(a, m, 'L', 17, 22, 24); windows(a, m, 'R', 9, 9, 6, 13, 5, 8);
  const r = a.block(cx, by - 41, 46, 78, 14, S);
  for (let i = 8; i < 72; i += 16) { a.topQuad(r, 4, i, 38, 8, B[3]); a.topQuad(r, 4, i + 6, 38, 2, B[4]); a.topQuad(r, 4, i, 38, 2, B[2]); }
  a.face(r, 'L', 9, 4, 28, 7, S[0]); for (let U = 11; U < 36; U += 6) a.face(r, 'L', U, 5, 4, 5, G[4]);
  grille(a, r, 'R', 12, 3, 20, 7); grille(a, r, 'R', 44, 3, 20, 7);
  rail(a, r);
  roofUnit(a, cx + 18, by - 78, 14);
  a.block(cx - 54, by - 28, 16, 16, 5, D); const tw = a.block(cx - 54, by - 33, 14, 14, 42, S); windows(a, tw, 'L', 5, 28, 1, 6, 4, 7); stripe(a, tw, 'R', 34, 3, 1, 12);
  const cap = a.block(cx - 54, by - 75, 18, 18, 7, B); a.topQuad(cap, 4, 4, 10, 10, B[5]); beacon(a, cx - 54, by - 88);
  antenna(a, cx + 62, by - 82, 36); drum(a, cx + 82, by - 36, 8, 20); crate(a, cx + 34, by - 3); crate(a, cx + 46, by - 9); crate(a, cx + 40, by - 12, S);
  return result(a, cx, by, 66, 98, 55);
}

// ---------------------------------------------------------------- radar
export function radar() {
  const a = new Art(150, 200), cx = 76, by = 190;
  a.block(cx, by, 54, 54, 6, D, { top: S[2] });
  const m = a.block(cx, by - 9, 42, 42, 32, S); stripe(a, m, 'L', 24, 4); stripe(a, m, 'R', 24, 4); windows(a, m, 'L', 8, 9, 3, 11); door(a, m, 'R', 13, 16, 20); rail(a, m);
  const u = a.block(cx, by - 46, 28, 28, 15, S); grille(a, u, 'L', 5, 3, 16, 8); stripe(a, u, 'R', 7, 3);
  a.cyl(cx, by - 68, 7, 30, S); a.cyl(cx, by - 74, 10, 6, D);
  // parabola
  const dx = cx - 4, dy = by - 108;
  a.part(t => { t.ell(dx + 1, dy + 2, 30, 24, S[2]); }, S[0]);
  a.part(t => {
    t.ell(dx, dy, 30, 24, S[6]); t.ell(dx + 1, dy + 1, 27, 22, S[4]); t.ell(dx + 3, dy + 2, 23, 18, S[5]); t.ell(dx + 5, dy + 4, 18, 14, S[4]); t.ell(dx + 6, dy + 5, 10, 8, S[3]); t.ell(dx + 7, dy + 6, 4, 4, S[2]);
    for (let i = 0; i < 10; i++) { const an = i * .628 + .3; t.line(dx + 6, dy + 5, dx + 1 + Math.cos(an) * 27, dy + 1 + Math.sin(an) * 21, S[2]); }
  });
  a.part(t => { t.line(dx + 6, dy + 6, dx - 15, dy - 13, D[4]); t.line(dx + 6, dy + 7, dx - 15, dy - 13, D[2]); t.line(dx - 22, dy + 10, dx - 15, dy - 12, D[3]); t.line(dx + 13, dy - 16, dx - 14, dy - 13, D[3]); }, S[0]);
  a.part(t => { t.rect(dx - 18, dy - 17, 8, 8, B[3]); t.rect(dx - 17, dy - 16, 3, 3, B[6]); }, B[0]);
  drum(a, cx + 38, by - 20, 7, 16); antenna(a, cx - 38, by - 40, 30);
  return result(a, cx, by, 54, 54, 70);
}

// ---------------------------------------------------------------- plošina
export function pad() {
  const a = new Art(220, 140), cx = 110, by = 132;
  const f = a.block(cx, by, 96, 96, 13, S, { top: S[3] });
  for (const s of ['L', 'R']) { a.face(f, s, 4, 3, 88, 6, S[0]); for (let u = 8; u < 88; u += 12) a.face(f, s, u, 4, 6, 4, G[s === 'L' ? 4 : 3]); rivets(a, f, s, 11, 8); }
  a.topQuad(f, 8, 8, 80, 80, D[1]); a.topQuad(f, 10, 10, 76, 76, D[3]);
  for (let i = 28; i < 80; i += 19) { a.topQuad(f, i, 10, 1, 76, D[2]); a.topQuad(f, 10, i, 76, 1, D[2]); }
  const oy = by - 13 - 48;
  a.ell(cx, oy, 52, 26, G[3]); a.ell(cx, oy, 47, 23, D[3]); a.ell(cx, oy, 24, 12, G[2]); a.ell(cx, oy, 20, 10, D[3]);
  for (const [dx, dy] of [[1, .5], [-1, .5]]) { a.line(cx - dx * 38, oy - dy * 38, cx - dx * 12, oy - dy * 12, G[4]); a.line(cx + dx * 38, oy + dy * 38, cx + dx * 12, oy + dy * 12, G[4]); }
  a.ell(cx, oy, 5, 2, G[5]);
  for (const [u, v] of [[3, 3], [3, 85], [85, 3], [85, 85]]) { const [x, y] = a.topPt(f, u + 4, v + 4); a.block(x, y + 4, 8, 8, 7, D); beacon(a, x, y - 5, G); }
  return result(a, cx, by, 96, 96, 14);
}

// ---------------------------------------------------------------- hradba a věž
export function wallTower() {
  const a = new Art(80, 120), cx = 40, by = 110;
  a.block(cx, by, 32, 32, 7, D);
  const m = a.block(cx, by - 7, 28, 28, 26, S);
  panels(a, m, 'R', 9, 3, 16); a.face(m, 'L', 9, 6, 10, 15, S[0]); a.face(m, 'L', 11, 8, 6, 11, B[2]); a.face(m, 'L', 11, 13, 6, 6, B[3]); a.face(m, 'L', 11, 16, 6, 2, B[5]); stripe(a, m, 'R', 18, 4, 2, 24); rivets(a, m, 'L', 4); rivets(a, m, 'R', 4);
  const t = a.block(cx, by - 33, 32, 32, 12, S); a.face(t, 'L', 3, 4, 26, 4, S[0]); for (let u = 5; u < 28; u += 6) a.face(t, 'L', u, 5, 3, 2, G[4]); stripe(a, t, 'R', 6, 3, 2, 28);
  for (const [u, v] of [[8, 30], [30, 8], [8, 8]]) { const [x, y] = a.topPt(t, u, v); a.block(x, y + 3, 8, 8, 7, S); }
  a.cyl(cx, by - 61, 5, 6, D); a.part(q => { q.ell(cx, by - 72, 6, 6, B[3]); q.ell(cx - 1, by - 73, 4, 4, B[4]); q.ell(cx - 2, by - 74, 1, 1, B[6]); }, B[0]); beacon(a, cx, by - 78);
  return result(a, cx, by, 32, 32, 36);
}
// n segmentů po 24 px; stoupá doprava
export function wall(n) {
  const L = n * 24, a = new Art(L + 40, L / 2 + 70), x0 = 18, y0 = L / 2 + 58;
  for (let i = n - 1; i >= 0; i--) {
    const x = x0 + i * 24, y = y0 - i * 12;
    const f = a.block(x, y, 12, 24, 18, S);
    a.face(f, 'R', 3, 13, 18, 2, S[1]); a.face(f, 'R', 9, 3, 6, 8, S[0]); a.face(f, 'R', 10, 4, 4, 6, B[2]); a.face(f, 'R', 10, 8, 4, 2, B[4]);
    const [mx, my] = a.topPt(f, 2, 12); a.block(mx + 2, my + 1, 10, 12, 6, S);
  }
  return Object.assign(a, { anchor: { x: x0, y: y0 } });
}

export function housing() {
  const a = new Art(150, 130), cx = 72, by = 122;
  a.block(cx, by, 56, 62, 5, D, { top: S[2] });
  const m = a.block(cx, by - 6, 46, 52, 22, S); stripe(a, m, 'L', 16, 3); stripe(a, m, 'R', 16, 3); door(a, m, 'L', 15, 14, 15); windows(a, m, 'R', 8, 6, 4, 11);
  const u = a.block(cx, by - 29, 38, 44, 18, S); windows(a, u, 'L', 6, 6, 3, 11); windows(a, u, 'R', 7, 6, 3, 11); stripe(a, u, 'L', 13, 3); stripe(a, u, 'R', 13, 3); rail(a, u);
  a.sculpt([[cx - 2, by - 66, 22, 13, 0]], S); a.sculpt([[cx - 2, by - 74, 9, 6, 8]], B);
  antenna(a, cx + 24, by - 62, 24); drum(a, cx + 46, by - 18, 7, 15); crate(a, cx - 36, by - 4, S);
  return result(a, cx, by, 56, 62, 48);
}
export function depot() {
  const a = new Art(190, 140), cx = 90, by = 132;
  const base = a.block(cx, by, 80, 84, 6, D, { top: S[2] }); hazard(a, base, 'L', 1, 3); hazard(a, base, 'R', 1, 3);
  const m = a.block(cx - 24, by - 26, 44, 50, 26, S); stripe(a, m, 'L', 19, 4); stripe(a, m, 'R', 19, 4); door(a, m, 'L', 14, 18, 17); panels(a, m, 'R', 12, 3, 16);
  const r = a.block(cx - 24, by - 53, 36, 42, 7, S); for (let i = 6; i < 38; i += 10) a.topQuad(r, 4, i, 28, 4, B[3]);
  drum(a, cx + 36, by - 40, 11, 34); drum(a, cx + 56, by - 30, 11, 30); drum(a, cx + 24, by - 24, 9, 22);
  for (const [x, y, p] of [[cx - 20, by - 14, P.wood], [cx - 6, by - 8, S], [cx + 8, by - 14, P.wood], [cx - 10, by - 22, B], [cx + 36, by - 8, P.wood]]) { const f = a.block(x, y, 14, 14, 11, p); a.face(f, 'L', 6, 1, 2, 9, p[2]); a.face(f, 'R', 6, 1, 2, 9, p[1]); }
  pipe(a, [[cx + 36, by - 74], [cx + 10, by - 70], [cx + 2, by - 58]]); antenna(a, cx - 56, by - 54, 22);
  return result(a, cx, by, 80, 84, 40);
}
export function factory() {
  const a = new Art(270, 200), cx = 120, by = 190;
  const base = a.block(cx, by, 104, 132, 6, D, { top: S[2] }); hazard(a, base, 'L', 1, 3);
  chimney(a, cx - 6, by - 110, 11, 50); chimney(a, cx + 28, by - 120, 11, 40);
  const m = a.block(cx, by - 8, 88, 116, 42, S); panels(a, m, 'R', 19, 3, 30); stripe(a, m, 'L', 33, 5); stripe(a, m, 'R', 33, 5); rivets(a, m, 'R', 40);
  a.face(m, 'L', 17, 1, 56, 32, S[0]); a.face(m, 'L', 20, 1, 50, 29, D[1]); for (let v = 4; v < 28; v += 5) a.face(m, 'L', 21, v, 48, 2, D[3]); hazard(a, m, 'L', 31, 2);
  windows(a, m, 'R', 12, 14, 7, 14, 6, 9);
  const r = a.block(cx, by - 51, 76, 104, 10, S); for (let i = 10; i < 96; i += 24) { a.topQuad(r, 5, i, 66, 12, B[3]); a.topQuad(r, 5, i + 10, 66, 2, B[4]); }
  const o = a.block(cx - 40, by - 82, 26, 26, 22, S); windows(a, o, 'L', 5, 7, 2, 10, 6, 9); stripe(a, o, 'R', 15, 3); antenna(a, cx - 40, by - 117, 22);
  roofUnit(a, cx + 30, by - 98, 18); fanUnit(a, cx + 62, by - 100);
  drum(a, cx + 120, by - 66, 9, 24); pipe(a, [[cx + 108, by - 62], [cx + 108, by - 96], [cx + 76, by - 108]]);
  crate(a, cx - 66, by - 10); crate(a, cx - 54, by - 4, S);
  return result(a, cx, by, 104, 132, 60);
}
export function lab() {
  const a = new Art(190, 170), cx = 92, by = 160;
  a.block(cx, by, 74, 78, 6, D, { top: S[2] });
  const m = a.block(cx, by - 8, 62, 66, 26, S); stripe(a, m, 'L', 19, 4); stripe(a, m, 'R', 19, 4); door(a, m, 'L', 22, 18, 18); windows(a, m, 'R', 9, 7, 5, 11, 6, 8); rail(a, m);
  a.cyl(cx + 2, by - 62, 38, 12, S); a.sculpt([[cx + 2, by - 74, 34, 30, 0]], B);
  for (const k of [-.6, 0, .6]) for (let j = 0; j < 28; j++) { const t = j / 28, x = Math.round(cx + 2 + k * 34 * Math.sqrt(1 - t * t)); a.px(x, by - 72 - j, S[2]); a.px(x + 1, by - 72 - j, S[5]); }
  a.cyl(cx + 2, by - 98, 7, 6, S); antenna(a, cx + 2, by - 106, 24);
  drum(a, cx + 56, by - 22, 8, 22); antenna(a, cx - 50, by - 44, 30); pipe(a, [[cx - 50, by - 22], [cx - 50, by - 48], [cx - 30, by - 60]]);
  return result(a, cx, by, 74, 78, 60);
}
export function turretBase() {
  const a = new Art(100, 90), cx = 50, by = 80;
  a.block(cx, by, 36, 36, 6, D); const m = a.block(cx, by - 7, 28, 28, 16, S); stripe(a, m, 'L', 9, 3); stripe(a, m, 'R', 9, 3); rivets(a, m, 'L', 3); rivets(a, m, 'R', 3);
  a.cyl(cx, by - 38, 11, 6, D);
  return result(a, cx, by, 36, 36, 24);
}
export function orbital() {
  const a = new Art(190, 200), cx = 92, by = 190;
  const base = a.block(cx, by, 74, 78, 7, D, { top: S[2] }); hazard(a, base, 'L', 2, 3); hazard(a, base, 'R', 2, 3);
  const m = a.block(cx, by - 9, 60, 64, 26, S); stripe(a, m, 'L', 18, 4); stripe(a, m, 'R', 18, 4); door(a, m, 'L', 22, 16, 15); grille(a, m, 'R', 14, 6, 34, 10);
  a.cyl(cx + 2, by - 62, 32, 18, S); a.cyl(cx + 2, by - 80, 24, 8, D);
  a.part(t => { t.poly([[cx - 14, by - 92], [cx + 6, by - 78], [cx + 66, by - 152], [cx + 52, by - 162]], S[3]); t.line(cx - 12, by - 92, cx + 52, by - 160, S[6], 2); t.line(cx + 4, by - 80, cx + 64, by - 152, S[1], 3); }, S[0]);
  for (const k of [.25, .55, .85]) a.part(t => { const x = cx - 4 + 63 * k, y = by - 85 - 72 * k; t.poly([[x - 12, y - 4], [x - 4, y - 12], [x + 12, y + 4], [x + 4, y + 12]], B[3]); t.line(x - 10, y - 5, x - 4, y - 11, B[6]); }, B[0]);
  a.sculpt([[cx + 60, by - 160, 10, 10, 0]], B); a.sculpt([[cx - 4, by - 80, 18, 15, 0]], S);
  drum(a, cx - 46, by - 24, 8, 22); drum(a, cx + 54, by - 24, 8, 22);
  return result(a, cx, by, 74, 78, 90);
}
