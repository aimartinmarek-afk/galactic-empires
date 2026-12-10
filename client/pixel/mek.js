// Mekanoidi: tmavá ocel, osmiboké stupňované tvary, tyrkysová záře.
import { Art, P, hash } from './core.js';

export const M = ['#0d1315', '#1b2729', '#2b3b3d', '#405456', '#5a716f', '#82988f', '#bccdc2'];
export const T = ['#06241c', '#0b4c3a', '#12805e', '#1cb486', '#3ce4aa', '#96fcd4', '#ecfff6'];

// zkosený osmiboký hranol: (cx,by) střed podstavy, r spodní poloměr, tr horní
function prism(a, cx, by, r, h, tr = r) {
  const ang = i => (i + .5) / 8 * Math.PI * 2;
  const pt = (rad, i, y) => [cx + Math.cos(ang(i)) * rad, y + Math.sin(ang(i)) * rad * .5];
  a.part(t => {
    for (let i = 0; i < 8; i++) {
      const mid = (i + 1) / 8 * Math.PI * 2; if (Math.sin(mid) < -.05) continue;
      const light = -Math.cos(mid), tone = light > .6 ? 5 : light > .1 ? 4 : light > -.4 ? 3 : 2;
      t.poly([pt(r, i, by), pt(r, i + 1, by), pt(tr, i + 1, by - h), pt(tr, i, by - h)], M[tone]);
      t.line(...pt(r, i, by), ...pt(tr, i, by - h), M[Math.min(6, tone + 1)]);
      t.line(...pt(r, i, by), ...pt(r, i + 1, by), M[1]);
    }
    const top = Array.from({ length: 8 }, (_, i) => pt(tr, i, by - h));
    t.poly(top, M[4]);
    t.poly(Array.from({ length: 8 }, (_, i) => pt(tr * .72, i, by - h)), M[3]);
    for (let i = 0; i < 8; i++) t.line(...top[i], ...top[(i + 1) % 8], Math.sin((i + 1) / 8 * Math.PI * 2) > 0 ? M[6] : M[5]);
  }, M[0]);
}
// svítící pruh po obvodu přední strany
function band(a, cx, y, r, th = 2) { for (let x = -r + 2; x <= r - 2; x++) { const dy = Math.round(Math.sqrt(1 - (x / r) ** 2) * r * .46); for (let j = 0; j < th; j++) a.px(cx + x, y + dy + j, T[(Math.abs(x) % 11 < 2) ? 1 : j === 0 ? 5 : 3]); } }
function crystal(a, cx, cy, w, h) {
  a.part(t => { t.poly([[cx, cy - h], [cx - w, cy], [cx, cy + h * .7]], T[4]); t.poly([[cx, cy - h], [cx + w, cy], [cx, cy + h * .7]], T[2]); t.line(cx, cy - h + 1, cx - w + 1, cy, T[6]); t.line(cx, cy - h + 2, cx, cy + h * .6, T[5]); }, T[0]);
}
function ring(a, cx, cy, r, front) {
  for (let i = 0; i < 400; i++) { const an = i / 400 * 6.283, s = Math.sin(an); if ((s > 0) !== front) continue; const x = Math.round(cx + Math.cos(an) * r), y = Math.round(cy + s * r * .36); a.px(x, y - 1, M[6]); a.px(x, y, i % 25 < 8 ? T[4] : M[4]); a.px(x, y + 1, M[2]); a.px(x, y + 2, M[0]); }
}
function slit(a, x, y, w, h) { a.rect(x - 1, y - 1, w + 2, h + 2, M[0]); a.rect(x, y, w, h, T[2]); a.rect(x, y + 1, Math.max(1, w - 1), h - 2, T[4]); a.px(x, y + 1, T[6]); }
// kabel po zemi / mezi díly
function cable(a, p0, p1, p2) { a.part(t => { let q; for (let i = 0; i <= 20; i++) { const u = i / 20, x = p0[0] * (1 - u) ** 2 + 2 * p1[0] * u * (1 - u) + p2[0] * u * u, y = p0[1] * (1 - u) ** 2 + 2 * p1[1] * u * (1 - u) + p2[1] * u * u; if (q) { t.line(q[0], q[1], x, y, M[2], 3); t.line(q[0], q[1] - 1, x, y - 1, M[4]); } q = [x, y]; } }, M[0]); }

export function core() {
  const a = new Art(220, 250), cx = 110, by = 200;
  prism(a, cx, by, 92, 10, 86);
  const buttress = (x, y) => { prism(a, x, y, 17, 28, 11); prism(a, x, y - 28, 9, 10, 6); band(a, x, y - 20, 14); crystal(a, x, y - 50, 5, 10); };
  buttress(cx - 66, by - 30); buttress(cx + 66, by - 30);
  prism(a, cx, by - 12, 62, 34, 50); band(a, cx, by - 30, 56, 3);
  for (const dx of [-34, -20, 14, 28]) slit(a, cx + dx, by - 18 + (Math.abs(dx) < 25 ? 8 : 2), 5, 12);
  a.part(t => t.poly([[cx - 13, by + 17], [cx - 13, by - 2], [cx, by - 12], [cx + 13, by - 2], [cx + 13, by + 17]], M[1]), M[5]);
  a.rect(cx - 8, by - 1, 16, 18, T[1]); a.rect(cx - 6, by + 2, 12, 15, T[3]); a.rect(cx - 3, by + 5, 6, 12, T[5]); a.rect(cx - 1, by - 1, 2, 18, M[1]);
  prism(a, cx, by - 46, 40, 14, 36); prism(a, cx, by - 60, 28, 40, 15); band(a, cx, by - 72, 24);
  for (const dx of [-12, -2, 8]) slit(a, cx + dx, by - 94, 4, 14);
  prism(a, cx, by - 100, 20, 8, 18);
  ring(a, cx, by - 128, 40, false);
  crystal(a, cx, by - 136, 14, 30);
  ring(a, cx, by - 128, 40, true);
  buttress(cx - 68, by + 8); buttress(cx + 68, by + 8);
  cable(a, [cx - 66, by - 40], [cx - 40, by - 20], [cx - 28, by - 54]); cable(a, [cx + 66, by - 40], [cx + 40, by - 20], [cx + 28, by - 54]);
  return a;
}

export function foundry() {
  const a = new Art(170, 160), cx = 85, by = 124;
  prism(a, cx, by, 68, 9, 62);
  prism(a, cx - 36, by - 22, 13, 46, 9); band(a, cx - 36, by - 50, 11); prism(a, cx + 34, by - 24, 13, 38, 9); band(a, cx + 34, by - 46, 11);
  prism(a, cx, by - 8, 50, 22, 43); band(a, cx, by - 20, 47);
  a.sculpt([[cx, by - 40, 36, 22, 0]], M);
  for (const x of [-22, -8, 8, 22]) { for (let j = 0; j < 17; j++) { const y = by - 56 + j + Math.round(x * x / 60); a.px(cx + x * (1 - (1 - j / 17) * .35), y, M[1]); a.px(cx + x * (1 - (1 - j / 17) * .35) + 1, y, M[5]); } }
  ring(a, cx, by - 36, 40, true);
  a.ell(cx, by - 56, 9, 4, M[0]); a.ell(cx, by - 56, 7, 3, T[3]); a.ell(cx - 1, by - 57, 4, 1, T[5]);
  a.part(t => t.poly([[cx - 18, by + 12], [cx - 14, by - 4], [cx + 14, by - 4], [cx + 18, by + 12]], T[1]), M[5]);
  for (let i = 0; i < 4; i++) { a.rect(cx - 13 + i, by - 1 + i * 3, 26 - i * 2, 2, T[2 + (i > 1)]); }
  cable(a, [cx - 36, by - 30], [cx - 60, by - 6], [cx - 66, by + 10]); cable(a, [cx + 34, by - 30], [cx + 62, by - 10], [cx + 60, by + 14]);
  return a;
}

export function pylon() {
  const a = new Art(60, 120), cx = 30, by = 106;
  prism(a, cx, by, 18, 7, 15); prism(a, cx, by - 7, 12, 46, 6); band(a, cx, by - 18, 11); band(a, cx, by - 38, 8);
  prism(a, cx, by - 53, 10, 5, 9); ring(a, cx, by - 74, 15, false); crystal(a, cx, by - 76, 7, 16); ring(a, cx, by - 74, 15, true);
  return a;
}

// čtyřnohý kráčivý stroj (hledí doprava)
export function walker(k = 1) {
  const a = new Art(Math.round(86 * k), Math.round(76 * k)), s = v => Math.round(v * k);
  const limb = (p, q, r0, r1) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * k), out = []; for (let i = 0; i <= n; i++) { const t = i / n, r = (r0 + (r1 - r0) * t) * k; out.push([(p[0] + (q[0] - p[0]) * t) * k, (p[1] + (q[1] - p[1]) * t) * k, r, r, 0]); } return out; };
  const leg = (hip, knee, foot, max) => { a.sculpt(limb(hip, knee, 4.5, 3), M, { max }); a.sculpt(limb(knee, foot, 3, 2), M, { max }); a.sculpt([[s(knee[0]), s(knee[1]), s(4), s(4), 0]], M, { max }); a.rect(s(knee[0]) - 1, s(knee[1]) - 1, 2, 2, T[4]); a.part(t => t.poly([[s(foot[0]) - s(5), s(foot[1]) + s(3)], [s(foot[0]) - s(2), s(foot[1]) - s(1)], [s(foot[0]) + s(3), s(foot[1]) - s(1)], [s(foot[0]) + s(6), s(foot[1]) + s(3)]], M[3]), M[0]); };
  leg([32, 34], [18, 22], [14, 54], 3); leg([54, 32], [70, 20], [72, 52], 3);
  a.sculpt([[s(42), s(33), s(22), s(14), 0], [s(32), s(31), s(14), s(12), 1]], M);
  a.sculpt([[s(40), s(22), s(14), s(8), 3]], M);
  a.rect(s(34), s(20), s(12), s(3), M[0]); a.rect(s(35), s(21), s(10), 1, T[4]);
  a.sculpt([[s(61), s(34), s(10), s(9), 4]], M);
  a.part(t => t.ell(s(66), s(34), s(4), s(4), T[3]), M[0]); a.ell(s(65), s(33), s(2), s(2), T[5]); a.px(s(65), s(33), T[6]);
  a.part(t => { t.line(s(46), s(19), s(74), s(15), M[3], Math.max(3, s(4))); t.line(s(46), s(17), s(74), s(13), M[6]); t.rect(s(72), s(12), s(5), s(6), M[2]); t.px(s(76), s(14), T[5]); }, M[0]);
  for (let i = 0; i < 4; i++) a.rect(s(30 + i * 6), s(39), s(3), 2, T[i % 2 ? 2 : 4]);
  leg([36, 39], [24, 40], [26, 66], 6); leg([52, 39], [64, 38], [60, 68], 6);
  return a;
}

export function drone() {
  const a = new Art(50, 40);
  for (const s of [-1, 1]) a.part(t => t.poly([[25 + s * 8, 17], [25 + s * 22, 10], [25 + s * 20, 18], [25 + s * 9, 23]], M[s < 0 ? 4 : 3]), M[0]);
  a.sculpt([[25, 20, 11, 10, 0]], M);
  a.part(t => t.ell(28, 22, 4, 4, T[3]), M[0]); a.ell(27, 21, 2, 2, T[5]); a.px(27, 21, T[6]);
  for (const s of [-1, 1]) { a.rect(25 + s * 19 - 1, 10, 3, 2, T[4]); }
  return a;
}

export function cluster() {
  const a = new Art(150, 130), cx = 74, by = 100;
  prism(a, cx, by, 58, 8, 53);
  for (const [dx, dy, r] of [[-22, -20, 19], [24, -16, 19], [2, 2, 22]]) { prism(a, cx + dx, by + dy - 4, r, 14, r - 4); band(a, cx + dx, by + dy - 13, r - 2); a.sculpt([[cx + dx, by + dy - 22, r - 6, r - 11, 0]], M); a.ell(cx + dx, by + dy - 30, 4, 2, T[4]); }
  crystal(a, cx, by - 54, 5, 12);
  return a;
}
export function reactorCore() {
  const a = new Art(140, 160), cx = 70, by = 134;
  prism(a, cx, by, 54, 9, 48); prism(a, cx, by - 8, 36, 16, 28); band(a, cx, by - 16, 32, 3);
  for (const dx of [-34, 34]) { prism(a, cx + dx, by - 8, 10, 42, 5); crystal(a, cx + dx, by - 62, 5, 10); }
  ring(a, cx, by - 58, 32, false); a.part(t => { t.ell(cx, by - 56, 19, 19, T[3]); t.ell(cx - 3, by - 59, 13, 13, T[4]); t.ell(cx - 6, by - 62, 6, 6, T[6]); }, T[1]); ring(a, cx, by - 58, 32, true); prism(a, cx, by - 24, 14, 8, 10);
  cable(a, [cx - 34, by - 40], [cx - 24, by - 14], [cx - 8, by - 28]); cable(a, [cx + 34, by - 40], [cx + 24, by - 14], [cx + 8, by - 28]);
  return a;
}
export function processor() {
  const a = new Art(170, 140), cx = 84, by = 108;
  prism(a, cx, by, 66, 9, 60); prism(a, cx - 22, by - 14, 28, 30, 24); band(a, cx - 22, by - 30, 25); slit(a, cx - 30, by - 14, 16, 10);
  for (const [dx, dy] of [[24, -22], [40, 0], [14, 8]]) { prism(a, cx + dx, by + dy - 6, 14, 26, 12); band(a, cx + dx, by + dy - 22, 12); a.ell(cx + dx, by + dy - 32, 6, 3, T[2]); a.ell(cx + dx - 1, by + dy - 33, 3, 1, T[5]); }
  crystal(a, cx - 22, by - 62, 7, 16); cable(a, [cx - 20, by - 40], [cx + 10, by - 54], [cx + 24, by - 52]);
  return a;
}
export function matrix() {
  const a = new Art(240, 170), cx = 120, by = 132;
  prism(a, cx, by, 106, 12, 100); prism(a, cx, by - 11, 76, 5, 72);
  a.ell(cx, by - 18, 54, 26, T[2]); a.ell(cx, by - 18, 49, 23, M[1]); a.ell(cx, by - 18, 26, 12, T[3]); a.ell(cx, by - 18, 21, 10, M[2]); a.ell(cx, by - 18, 7, 3, T[5]);
  for (const [dx, dy] of [[-76, -36], [76, -36], [-76, 18], [76, 18]]) { prism(a, cx + dx, by + dy - 6, 11, 34, 6); band(a, cx + dx, by + dy - 30, 9); crystal(a, cx + dx, by + dy - 52, 4, 9); }
  return a;
}
export function lance() {
  const a = new Art(160, 210), cx = 80, by = 180;
  prism(a, cx, by, 62, 10, 56); prism(a, cx, by - 10, 40, 24, 32); band(a, cx, by - 24, 36, 3); prism(a, cx, by - 34, 22, 70, 7);
  for (const y of [by - 56, by - 80, by - 104]) { ring(a, cx, y, 20 + (y - by + 104) * .24, false); ring(a, cx, y, 20 + (y - by + 104) * .24, true); }
  crystal(a, cx, by - 136, 11, 34);
  for (const dx of [-42, 42]) { prism(a, cx + dx, by - 10, 10, 30, 6); crystal(a, cx + dx, by - 52, 4, 9); }
  return a;
}
export function mast() {
  const a = new Art(100, 160), cx = 50, by = 140;
  prism(a, cx, by, 30, 8, 26); prism(a, cx, by - 8, 14, 20, 10); band(a, cx, by - 20, 12); prism(a, cx, by - 28, 5, 60, 3);
  ring(a, cx, by - 90, 28, false); a.sculpt([[cx, by - 96, 12, 10, 0]], M); a.part(t => t.ell(cx, by - 96, 5, 5, T[4]), M[0]); a.px(cx - 2, by - 98, T[6]); ring(a, cx, by - 90, 28, true);
  return a;
}
export function turretBaseM() { const a = new Art(90, 90), cx = 45, by = 68; prism(a, cx, by, 32, 9, 28); prism(a, cx, by - 9, 19, 18, 12); band(a, cx, by - 20, 16); return a; }
