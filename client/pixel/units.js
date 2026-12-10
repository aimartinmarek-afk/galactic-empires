// Jednotky, příroda a Xenomorfové.
import { Art, P, hash } from './core.js';
const S = P.steel, B = P.blue, G = P.gold, D = P.slate;

// ---------------------------------------------------------------- voják (ručně po pixelech, 24 px)
const SOLDIER = [
  '.....kkk',
  '....kHHhk',
  '....khhmvk',
  '....khmvVk',
  '....kmmmkk',
  '.....kdk',
  '...kkmmmkk',
  '..kykLHhhhk',
  '.kmmkBLhhmmk',
  '.kmdkbBmmmkk',
  '.kddkhmmdkhhk',
  '.kdykmmddkhmkkkkkk',
  '.kkkkmdkgGGGGGGGGGk',
  '....kddkggggkkkkkk',
  '....kyydkgkgk',
  '....khmmmmk',
  '....khmkmmk',
  '...khmk.kmmk',
  '...khmk.kmmk',
  '...kHhk..khhk',
  '...kmdk..kmdk',
  '...kmdk..kmdk',
  '..kmmdk..kmdk',
  '..kddddk.kdddk',
  '..kddddk.kddddk',
  '..kkkkkk.kkkkkk',
];
const SMAP = { k: '#101216', H: '#e0e2d8', h: '#aeb2a4', m: '#7c8274', d: '#474c44', v: '#e0a03c', V: '#ffe0a0', B: '#2f6cac', L: '#74b0e0', b: '#1c4470', G: '#6a7078', g: '#3a3e46', y: '#8a7448' };
export function soldier(flip = false) { const a = new Art(24, 30); a.stamp(SOLDIER, 2, 2, SMAP, flip); return a; }

// ---------------------------------------------------------------- tank (míří doprava nahoru)
export function tank(flip = false) {
  const a = new Art(130, 100), cx = 38, by = 82;
  const tread = (x, y, front) => {
    const f = a.block(x, y, 10, 60, 13, D);
    if (front) {
      a.face(f, 'R', 2, 1, 56, 11, D[1]);
      for (let u = 4; u <= 50; u += 11) { const [X, Y] = f.R(u + 3, 6); a.part(t => { t.ell(X, Y, 4, 4, D[4]); t.ell(X, Y, 2, 2, S[3]); t.px(X - 1, Y - 1, S[6]); t.px(X, Y, D[0]); }, D[0]); }
    }
    for (let u = 1; u < 58; u += 4) { a.face(f, 'R', u, 11, 2, 2, D[5]); a.face(f, 'R', u, 0, 2, 2, D[4]); }
    for (let u = 1; u < 9; u += 3) a.face(f, 'L', u, 1, 1, 11, D[4]);
  };
  tread(cx - 18, by - 12, false);
  const hull = a.block(cx - 6, by - 9, 24, 52, 13, S);
  a.face(hull, 'L', 5, 4, 14, 5, S[1]); a.face(hull, 'L', 6, 5, 4, 3, G[5]); a.face(hull, 'L', 15, 5, 3, 3, G[5]);
  tread(cx + 6, by, true);
  const fender = a.block(cx + 6, by - 13, 11, 60, 4, S);
  a.face(fender, 'R', 5, 1, 18, 2, B[3]); a.face(fender, 'R', 34, 1, 12, 2, B[3]); a.face(fender, 'R', 52, 1, 3, 2, G[4]);
  const deck = a.block(cx - 2, by - 19, 20, 20, 5, S); for (let i = 3; i < 17; i += 3) a.topQuad(deck, i, 3, 1, 12, D[2]);
  const t = a.block(cx + 18, by - 29, 22, 28, 12, S);
  a.face(t, 'L', 3, 3, 16, 4, B[3]); a.face(t, 'L', 3, 6, 16, 1, B[5]); a.face(t, 'R', 4, 3, 10, 4, B[2]); a.face(t, 'R', 18, 3, 6, 5, S[1]);
  for (let u = 4; u < 26; u += 5) { const [X, Y] = t.R(u, 10); a.px(X, Y, S[5]); }
  const h = a.block(cx + 18, by - 42, 13, 15, 6, S); a.topQuad(h, 2, 2, 9, 11, B[3]); a.topQuad(h, 3, 3, 6, 7, B[4]); a.face(h, 'L', 3, 1, 7, 3, B[5]);
  a.part(q => { const x0 = cx + 40, y0 = by - 46; for (let i = 0; i < 34; i++) { const X = x0 + i, Y = y0 - (i >> 1); q.px(X, Y - 2, S[6]); q.px(X, Y - 1, S[5]); q.px(X, Y, S[3]); q.px(X, Y + 1, S[2]); } q.rect(x0 + 30, y0 - 19, 7, 7, D[4]); q.rect(x0 + 30, y0 - 19, 7, 2, S[4]); q.rect(x0 + 35, y0 - 18, 2, 4, D[0]); q.rect(x0 - 2, y0 - 4, 8, 8, S[2]); }, S[0]);
  a.part(q => { q.line(cx + 8, by - 52, cx + 2, by - 72, D[3]); q.px(cx + 2, by - 73, P.red[4]); q.px(cx + 2, by - 74, P.red[5]); });
  if (flip) a.flip();
  return a;
}
// ---------------------------------------------------------------- těžební vozítko
export function truck() {
  const a = new Art(100, 80), cx = 36, by = 66;
  const wheel = (x, y) => a.part(t => { t.ell(x, y, 8, 8, D[1]); t.ell(x - 1, y, 6, 7, D[3]); t.ell(x - 1, y, 3, 3, S[3]); t.px(x - 2, y - 1, S[6]); }, D[0]);
  wheel(cx - 22, by - 18); wheel(cx + 12, by - 36);
  const body = a.block(cx, by - 8, 26, 44, 14, S); a.face(body, 'R', 3, 8, 38, 3, B[3]); a.face(body, 'L', 4, 4, 18, 5, D[2]); a.face(body, 'L', 5, 5, 4, 3, G[5]); a.face(body, 'L', 16, 5, 4, 3, G[5]);
  const bed = a.block(cx + 18, by - 31, 20, 22, 10, D); a.topQuad(bed, 3, 3, 14, 16, D[0]);
  for (let i = 0; i < 6; i++) { const [x, y] = a.topPt(bed, 5 + hash(i, 1) * 10 | 0, 5 + hash(i, 2) * 10 | 0); a.part(t => t.poly([[x - 3, y], [x, y - 7], [x + 3, y - 1], [x, y + 2]], P.crystal[4]), P.crystal[0]); }
  const cab = a.block(cx - 2, by - 22, 22, 20, 17, S); a.face(cab, 'L', 3, 7, 16, 8, S[0]); a.face(cab, 'L', 4, 8, 14, 6, B[3]); a.face(cab, 'L', 4, 11, 14, 3, B[5]); a.face(cab, 'R', 3, 7, 13, 8, S[0]); a.face(cab, 'R', 4, 8, 11, 6, B[2]); a.topQuad(cab, 3, 3, 16, 14, B[3]);
  wheel(cx - 14, by - 6); wheel(cx + 12, by - 8); wheel(cx + 32, by - 18);
  a.part(t => { t.line(cx + 30, by - 36, cx + 46, by - 52, G[3], 3); t.line(cx + 30, by - 37, cx + 46, by - 53, G[5]); t.line(cx + 46, by - 52, cx + 52, by - 40, G[3], 3); t.poly([[cx + 48, by - 42], [cx + 57, by - 40], [cx + 52, by - 32]], S[4]); }, G[0]);
  return a;
}

// ---------------------------------------------------------------- stíhačka (letí doprava dolů, trysky vlevo nahoře)
export function jet() {
  const a = new Art(130, 100);
  const q = (pts, c, hl, out = S[0]) => a.part(t => { t.poly(pts, c); if (hl) for (let i = 0; i + 1 < hl.length; i++) t.line(...hl[i], ...hl[i + 1], S[6]); }, out);
  // vzdálenější křídlo
  q([[46, 36], [78, 14], [90, 16], [74, 46]], S[3], [[48, 35], [78, 16]]);
  q([[76, 15], [90, 16], [86, 23], [72, 22]], B[3], null, B[0]);
  a.part(t => { t.line(70, 18, 100, 22, D[4], 3); t.line(70, 16, 100, 20, S[5]); }, S[0]);
  // ocasní plochy
  q([[28, 32], [16, 12], [26, 12], [46, 36]], B[3], [[18, 13], [29, 31]], B[0]);
  // trup
  q([[18, 30], [36, 24], [78, 42], [112, 66], [100, 68], [60, 62], [24, 44]], S[4], [[20, 30], [36, 25], [78, 43], [110, 65]]);
  q([[24, 44], [60, 62], [100, 68], [112, 66], [100, 74], [58, 72], [24, 52]], S[2]);
  q([[70, 42], [86, 49], [96, 58], [78, 55]], B[4], [[72, 43], [85, 49]], B[0]);
  a.line(78, 47, 88, 55, B[6]); a.line(76, 47, 80, 51, B[5]);
  q([[34, 32], [66, 45], [62, 51], [32, 39]], B[3], null, B[0]);
  for (let x = 40; x < 64; x += 6) a.rect(x, 36 + ((x - 34) * .42 | 0), 2, 2, B[6]);
  a.line(30, 46, 58, 60, S[1]); a.line(44, 46, 40, 56, S[1]); a.line(66, 56, 62, 66, S[1]);
  // gondoly motorů
  const pod = (x, y) => {
    a.part(t => { for (let i = 0; i < 28; i++) { const X = x + i, Y = y + (i >> 1); t.rect(X, Y - 5, 1, 3, S[5]); t.rect(X, Y - 2, 1, 4, S[3]); t.rect(X, Y + 2, 1, 3, S[2]); } }, S[0]);
    a.part(t => { for (let i = 8; i < 18; i++) t.rect(x + i, y + (i >> 1) - 5, 1, 10, i < 10 ? B[4] : B[3]); }, B[0]);
    a.part(t => { t.ell(x, y, 4, 5, D[3]); t.ell(x - 1, y, 3, 4, P.fire[3]); t.ell(x - 1, y, 1, 2, P.fire[6]); }, D[0]);
  };
  pod(18, 38);
  // bližší křídlo
  q([[40, 52], [66, 62], [44, 88], [30, 86]], S[4], [[40, 53], [30, 85]]);
  q([[34, 76], [52, 79], [44, 88], [30, 86]], B[3], null, B[0]);
  a.part(t => { t.line(28, 85, 62, 92, D[4], 3); t.line(28, 83, 62, 90, S[5]); }, S[0]);
  pod(22, 54);
  return a;
}

// ---------------------------------------------------------------- Xenomorf: bojovník (hledí doleva)
export function bug(k = 1, phase = 0) {
  const W = Math.round(76 * k), H = Math.round(58 * k), a = new Art(W, H), X = P.xeno, C = P.chitin, s = v => Math.round(v * k);
  const th = k > 1.3 ? 5 : k > .9 ? 4 : 3;
  const limb = (p, q, r0, r1, z) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * k / 1.2), out = []; for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t; out.push([(p[0] + (q[0] - p[0]) * t) * k, (p[1] + (q[1] - p[1]) * t) * k, r, r, z]); } return out; };
  const leg = (p0, p1, p2, pal, near) => {
    const R = Math.max(1.6, 2.6 * k);
    a.sculpt([...limb(p0, p1, R * 1.15, R * .8, 0), [p1[0] * k, p1[1] * k, R * 1.25, R * 1.25, 1]], pal, { max: near ? 5 : 3 });
    a.sculpt(limb(p1, p2, R * .85, 1, 0), pal, { max: near ? 5 : 3 });
    a.px(s(p2[0]), s(p2[1]), pal[4]);
  };
  const w = i => (((phase >> i) & 1) ? 3 : -1);
  leg([30, 31], [20 - w(0), 17], [10 - w(0), 38], C); leg([40, 28], [40 + w(1), 10], [30 + w(1), 34], C); leg([48, 29], [62 + w(2), 15], [72 + w(2), 38], C);
  a.sculpt([[s(51), s(28), s(19), s(15), 0], [s(62), s(32), s(11), s(10), 0]], X, { seed: phase, bump: 1.5 * k });
  // hřbet: zaoblené srůstající pláty místo kostěných ostnů
  a.sculpt([0, 1, 2, 3].map(i => [s(43 + i * 6.5), s(19 + i * 2.6), s(6.5 - i * .6), s(6 - i * .6), 5 + i]), C, { bump: 1.2, seed: phase + 2, max: 5, out: C[1] });
  for (let i = 0; i < 3; i++) a.part(t => { const x = 43 + i * 7, y = 16 + i * 2.8; t.poly([[s(x - 3), s(y)], [s(x + 3), s(y - 6 + i)], [s(x + 3), s(y + 1)]], X[2]); t.line(s(x - 2), s(y), s(x + 3), s(y - 5 + i), X[4]); });
  for (let i = 0; i < 3; i++) { const x = s(45 + i * 6.5), y = s(18 + i * 2.8), r = Math.max(1, Math.round((3 - i * .5) * k)); a.ell(x, y, r + 1, r, C[1]); a.ell(x, y, r, Math.max(1, r - 1), P.glow[3]); a.px(x - 1, y - 1, P.glow[6]); }
  a.sculpt([[s(33), s(33), s(12), s(10), 2]], C, { bump: 1 });
  a.sculpt([[s(21), s(33), s(12), s(10), 2], [s(14), s(36), s(7), s(6), 0]], X);
  // oči
  for (const [x, y] of [[15, 31], [21, 30]]) a.part(t => { t.rect(s(x), s(y), 2, 2, P.fire[4]); t.px(s(x), s(y), P.fire[6]); }, P.fire[0]);
  // kusadla
  a.part(t => { t.line(s(13), s(37), s(5), s(40), C[3], Math.max(2, th - 1)); t.line(s(5), s(40), s(6), s(46), C[5]); t.line(s(19), s(39), s(15), s(44), C[3], Math.max(2, th - 1)); t.line(s(15), s(44), s(18), s(48), C[5]); }, C[0]);
  leg([30, 36], [17 + w(1), 29], [8 + w(1), 53], X, true); leg([39, 37], [33 - w(2), 34], [29 - w(2), 55], X, true); leg([49, 36], [62 + w(0), 31], [66 + w(0), 54], X, true);
  return a;
}

// ---------------------------------------------------------------- Xenomorf: úl
export function hive(r, seed = 1) {
  const W = Math.round(r * 3.1), H = Math.round(r * 3), a = new Art(W, H), cx = W >> 1, by = H - Math.round(r * .55), X = P.xeno, C = P.chitin;
  const tendril = (pts, w, pal) => a.part(t => {
    for (let i = 0; i + 1 < pts.length; i++) { const th = Math.max(1, Math.round(w * (1 - i / pts.length))); t.line(...pts[i], ...pts[i + 1], pal[3], th); t.line(pts[i][0], pts[i][1] - (th >> 1), pts[i + 1][0], pts[i + 1][1] - (th >> 1), pal[5]); if (th > 2) t.line(pts[i][0], pts[i][1] + (th >> 1), pts[i + 1][0], pts[i + 1][1] + (th >> 1), pal[1]); }
  }, pal[0]);
  // kořeny po zemi
  for (let i = 0; i < 11; i++) {
    const an = i / 11 * 6.283 + seed, p = [[cx + Math.cos(an) * r * .6, by + Math.sin(an) * r * .2]];
    for (let j = 1; j <= 3; j++) p.push([cx + Math.cos(an + (hash(i, j, seed) - .5) * .5) * r * (.6 + j * .3), by + Math.sin(an + (hash(i, j, seed + 1) - .5) * .5) * r * (.2 + j * .1)]);
    tendril(p, Math.max(3, r / 8 | 0), C);
  }
  const spike = (pts, w) => a.part(t => {
    const [b, m, e] = pts, N = 14; let prev = null;
    for (let i = 0; i <= N; i++) { const u = i / N, x = b[0] * (1 - u) ** 2 + 2 * m[0] * u * (1 - u) + e[0] * u * u, y = b[1] * (1 - u) ** 2 + 2 * m[1] * u * (1 - u) + e[1] * u * u, th = w * (1 - u) + 1; if (prev) { t.line(prev[0], prev[1], x, y, C[3], Math.max(1, Math.round(th))); t.line(prev[0] - th / 2, prev[1], x - th / 2, y, u > .6 ? X[4] : C[4]); t.line(prev[0] + th / 2 - 1, prev[1], x + th / 2 - 1, y, C[1]); } prev = [x, y]; if (i % 4 === 2 && th > 3) t.line(x - th / 2, y, x + th / 2, y + 1, C[1]); }
  }, C[0]);
  for (const s of [-1, 1]) { spike([[cx + s * r * .5, by - r * .8], [cx + s * r * 1.25, by - r * 1.7], [cx + s * r * .35, by - r * 2.2]], r * .17); }
  spike([[cx - r * .1, by - r * 1.2], [cx - r * .35, by - r * 1.8], [cx - r * .05, by - r * 2.05]], r * .12);
  for (const s of [-1, 1]) spike([[cx + s * r * .4, by - r * .1], [cx + s * r * 1.5, by - r * .5], [cx + s * r * 1.05, by - r * 1.25]], r * .24);
  // tělo
  const blobs = [[cx, by - r * .72, r * .9, r * .94, 0], [cx - r * .52, by - r * .35, r * .52, r * .48, r * .2], [cx + r * .55, by - r * .38, r * .5, r * .5, r * .18], [cx - r * .08, by - r * 1.22, r * .55, r * .48, r * .06], [cx + r * .06, by - r * .18, r * .7, r * .36, r * .34]];
  a.sculpt(blobs.map(b => b.map(Math.round)), X, { bump: r / 9, seed, max: 5 });
  // žebrované pláty
  for (const k of [-.68, -.34, .38, .7]) {
    const pts = []; for (let j = 0; j <= 8; j++) { const v = j / 8; pts.push([cx + k * r * Math.sqrt(1 - v * v * .86) + Math.sin(j * 1.7 + seed) * 1.2, by - r * .16 - v * r * 1.45]); }
    tendril(pts, Math.max(3, r / 9 | 0), C);
  }
  // jícen: svislá štěrbina s masitými pysky
  const ox = Math.round(cx + r * .02), oy = Math.round(by - r * .76), or = Math.round(r * .3);
  a.sculpt([[ox - or * .55, oy, or * .75, or * 1.45, r], [ox + or * .55, oy + 1, or * .7, or * 1.38, r], [ox, oy - or * 1.15, or * .8, or * .5, r - 1]], C, { bump: 3.5, seed: seed + 3 });
  for (let y = -or - 2; y <= or + 3; y++) {
    const half = Math.round(or * .52 * Math.sqrt(Math.max(0, 1 - (y / (or + 3)) ** 2)) + Math.sin(y * .6 + seed) * 1.1);
    for (let x = -half; x <= half; x++) { const d = Math.hypot(x / (or * .55), y / (or + 3)) + (hash(x, y, seed) - .5) * .18; a.px(ox + x, oy + y, P.glow[d < .22 ? 6 : d < .4 ? 5 : d < .6 ? 4 : d < .78 ? 3 : d < .92 ? 2 : 1]); }
    a.px(ox - half - 1, oy + y, C[0]); a.px(ox + half + 1, oy + y, C[0]);
    if (y % 4 === 0 && half > 2) { const L = 2 + (hash(y, seed) * half * .7 | 0); for (let k = 0; k < L; k++) { a.px(ox - half + k, oy + y + (k >> 1), C[k === L - 1 ? 6 : 4]); a.px(ox + half - k, oy + y + 2 + (k >> 1), C[k === L - 1 ? 5 : 3]); } }
  }
  // vaky s vajíčky
  const green = ['#0c2a14', '#14501e', '#207a2a', '#38a838', '#64d048', '#a8f070', '#ecffc8'];
  for (let i = 0; i < 11; i++) {
    const x = Math.round(cx + (hash(i, seed) - .5) * r * 1.8), y = Math.round(by - hash(i, seed, 2) * r * .3 + r * .04), rr = Math.max(3, Math.round(r * (.08 + hash(i, seed, 3) * .06)));
    a.sculpt([[x, y, rr, rr + 1, 0]], i % 4 === 0 ? green : X);
    if (i % 4 !== 0) a.px(x - 1, y - 1, P.glow[5]);
  }
  // svítící póry
  for (let i = 0; i < 9; i++) { const x = Math.round(cx + (hash(i, seed, 5) - .5) * r * 1.5), y = Math.round(by - r * (.45 + hash(i, seed, 6) * .9)); if (Math.hypot(x - ox, y - oy) > or + 7 && a.has(x, y)) { a.rect(x, y, 2, 2, P.glow[4]); a.px(x, y, P.glow[6]); a.px(x + 2, y + 1, C[1]); } }
  // nepravidelné masité výrůstky kolem paty, tělo jimi přechází do půdy
  for (let i = 0; i < 9; i++) {
    const an = .15 + i / 8 * 2.84 + (hash(i, seed, 9) - .5) * .3, x = cx + Math.cos(an) * r * .88, y = by - r * .12 + Math.sin(an) * r * (.36 + hash(i, seed, 10) * .14), rr = r * (.1 + hash(i, seed, 11) * .13);
    a.sculpt([[Math.round(x), Math.round(y), Math.round(rr * 1.2), Math.round(rr * .85), 0], [Math.round(x + Math.cos(an) * rr), Math.round(y + rr * .55), Math.round(rr * .7), Math.max(2, Math.round(rr * .4)), 0]], i % 3 ? C : X, { bump: 3, seed: seed + i, max: 4, out: C[1] });
  }
  return a;
}

// ---------------------------------------------------------------- smrk (větve s jehličím)
export function pine(seed, h = 70) {
  const w = Math.round(h * .58), a = new Art(w + 20, h + 14), cx = (w + 20) >> 1, by = h + 8, G_ = P.pine;
  a.part(t => { t.rect(cx - 2, by - h * .3 | 0, 4, (h * .3 | 0) + 1, P.wood[2]); t.rect(cx - 2, by - h * .3 | 0, 1, (h * .3 | 0) + 1, P.wood[4]); t.px(cx - 3, by, P.wood[2]); t.px(cx + 2, by, P.wood[1]); }, P.wood[0]);
  const lean = (hash(seed, 1) - .5) * 3, levels = Math.round(h / 4.2);
  for (let l = 0; l < levels; l++) {
    const f = l / levels, y0 = by - 9 - f * (h - 12), half = (w / 2) * Math.pow(1 - f, .85) + 1.5, x0 = cx + lean * f;
    const branches = 7;
    for (let k = 0; k < branches; k++) {
      const an = (k + hash(l, k, seed) * .9) / branches * 6.283 + l * 2.4, dx = Math.cos(an), dz = Math.sin(an);
      const len = half * (.68 + hash(k, l, seed + 2) * .5), light = -dx * .55 + dz * .1;
      for (let i = 0; i <= len; i++) {
        const t = i / Math.max(1, len), x = x0 + dx * i, y = y0 + dz * i * .3 + t * t * 4.5 - t * 1.5;
        const needles = 1 + Math.round((1 - t) * 2 + hash(i, k, l + seed));
        for (let j = -1; j < needles; j++) {
          const n = hash(x | 0, (y + j) | 0, seed);
          let tone = 2 + (light > .2 ? 1 : light < -.25 ? -1 : 0) + (j < 0 ? 1 : 0) + (t > .65 ? 1 : 0) + (n > .82 ? 1 : n < .22 ? -1 : 0) - (dz < -.4 ? 1 : 0) + (f > .72 ? 1 : 0);
          a.px(x + (n > .5 ? 1 : 0) - (n < .2 ? 1 : 0), y + j, G_[Math.max(1, Math.min(6, tone))]);
        }
        if (t > .8) a.px(x + (dx > 0 ? 1 : -1), y + needles - 1, G_[1]);
      }
    }
  }
  for (let j = 0; j < 7; j++) { a.px(cx + lean, by - h - 3 + j, G_[j < 2 ? 5 : 3]); if (j > 3) { a.px(cx + lean - 1, by - h - 3 + j, G_[4]); a.px(cx + lean + 1, by - h - 3 + j, G_[2]); } }
  return a;
}
export function bush(seed) {
  const a = new Art(34, 26), G_ = P.pine;
  for (let i = 0; i < 150; i++) {
    const an = hash(i, seed) * 6.283, r = Math.sqrt(hash(i, seed, 2)), x = 17 + Math.cos(an) * r * (10 + hash(seed, 3) * 4), y = 15 + Math.sin(an) * r * 6 - (1 - r) * 3;
    const lit = (17 - x) / 14 + (14 - y) / 8 + i / 150 * 1.4, tone = Math.max(1, Math.min(6, Math.round(2.4 + lit + (hash(i, seed, 4) - .5) * 1.6)));
    a.px(x, y, G_[tone]); a.px(x + 1, y, G_[Math.max(1, tone - 1)]); a.px(x, y + 1, G_[Math.max(1, tone - 2)]); if (i % 3 === 0) a.px(x - 1, y - 1, G_[Math.min(6, tone + 1)]);
  }
  return a;
}

// ---------------------------------------------------------------- krystaly
export function crystals(seed) {
  const a = new Art(100, 90), C = P.crystal, cx = 50, by = 76;
  a.sculpt([[cx - 16, by - 1, 15, 8, 0], [cx + 14, by, 17, 8, 0], [cx, by - 5, 18, 9, 2], [cx - 4, by + 6, 12, 5, 4]], P.slate, { bump: 5, seed });
  const shard = (x, y, w, h, lean) => a.part(t => {
    const tx = x + lean, ty = y - h, sx = x + Math.round(lean * .72), sy = y - Math.round(h * .74);
    t.poly([[x - w, y - 3], [sx - w, sy], [tx, ty], [sx - 1, sy + 4], [x - 1, y + 2]], C[4]);
    t.poly([[x - 1, y + 2], [sx - 1, sy + 4], [tx, ty], [sx + w, sy], [x + w, y - 3]], C[2]);
    t.poly([[x + (w >> 1), y - 1], [sx + (w >> 1), sy + 2], [sx + w, sy], [x + w, y - 3]], C[1]);
    t.line(x - w + 1, y - 5, sx - w + 1, sy + 1, C[6]); t.line(sx - w + 1, sy, tx, ty + 1, C[6]); t.line(sx - 1, sy + 4, x - 1, y, C[5]); t.line(sx - 1, sy + 4, tx, ty + 1, C[5]);
    t.line(sx - w + 3, sy + 4, x - w + 3, y - 8, C[5]);
  }, C[0]);
  shard(cx - 11, by - 9, 6, 34, -8); shard(cx + 12, by - 10, 6, 40, 8); shard(cx - 1, by - 8, 8, 58, 2); shard(cx - 21, by - 1, 5, 23, -11); shard(cx + 23, by - 2, 5, 26, 10); shard(cx - 7, by + 3, 5, 25, -4); shard(cx + 9, by + 3, 4, 19, 4); shard(cx + 2, by + 6, 3, 11, 1);
  for (const [x, y] of [[cx - 3, by - 52], [cx + 17, by - 42], [cx - 24, by - 29], [cx - 9, by - 8]]) { a.px(x, y, '#ffffff'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.px(x + dx, y + dy, C[6]); a.px(x - 2, y, C[5]); a.px(x + 2, y, C[5]); }
  return a;
}
export function rock(seed, r = 9) {
  const a = new Art(r * 5, r * 4), cx = r * 2, cy = r * 2;
  const b = [[cx, cy, r, Math.round(r * .8), 0], [cx + Math.round(r * .75), cy + Math.round(r * .25), Math.round(r * .65), Math.round(r * .55), 1], [cx - Math.round(r * .55), cy + Math.round(r * .3), Math.round(r * .55), Math.round(r * .45), 2]];
  a.sculpt(seed % 3 ? b : b.slice(0, 2), P.rock, { bump: r * .8, seed });
  return a;
}
