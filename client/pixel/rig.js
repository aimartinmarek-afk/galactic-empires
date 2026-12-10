// Jednotky skládané na rovině terénu: stejné pixelové tvary, ale v 8 směrech a s animací.
import { Art, P, hash } from './core.js';
import { M, T } from './mek.js';

const S = P.steel, B = P.blue, D = P.slate, X = P.xeno, C = P.chitin, G = P.glow;
const SQ = .62;

// vytvoří „scénu“ jedné jednotky; f = dopředu, s = doprava, z = výška
function rig(size, ang) {
  const a = new Art(size, size), cx = size / 2, cy = Math.round(size * .66), ca = Math.cos(ang), sa = Math.sin(ang), jobs = [];
  const pr = (f, s, z = 0) => { const x = f * ca - s * sa, y = f * sa + s * ca; return [cx + x, cy + y * SQ - z, y]; };
  const R = {
    a, pr,
    // zaoblený díl
    ball(pal, f, s, z, r, rz = r * .8, o) { const [x, y, dp] = pr(f, s, z); jobs.push([dp + z * .35, () => a.sculpt([[x, y, r, rz, 0]], pal, o)]); },
    // článkovaná končetina / trup z řady koulí
    limb(pal, p0, p1, r0, r1, o) {
      const A = pr(...p0), Bq = pr(...p1), n = Math.max(2, Math.ceil(Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) / 1.2)), bl = [];
      for (let i = 0; i <= n; i++) { const t = i / n, r = Math.max(1, r0 + (r1 - r0) * t); bl.push([A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t, r, r, (Bq[2] - A[2]) * t]); }
      jobs.push([(A[2] + Bq[2]) / 2 + (p0[2] + p1[2]) * .17, () => a.sculpt(bl, pal, o)]);
    },
    // hranatý díl: půdorys v (f,s), vytažený od z0 do z1
    slab(pal, pts, z0, z1, o = {}) {
      const base = pts.map(([f, s]) => pr(f, s, z0)), top = pts.map(([f, s]) => pr(f, s, z1));
      const depth = base.reduce((v, p) => v + p[2], 0) / pts.length + (z0 + z1) * .5 + (o.bias || 0);
      jobs.push([depth, () => a.part(t => {
        const mx = base.reduce((v, p) => v + p[0], 0) / base.length, my = base.reduce((v, p) => v + p[1], 0) / base.length;
        const faces = base.map((p, i) => ({ i, j: (i + 1) % base.length })).filter(({ i, j }) => (base[i][1] + base[j][1]) / 2 > my - .5).sort((u, v) => base[u.i][1] + base[u.j][1] - base[v.i][1] - base[v.j][1]);
        for (const { i, j } of faces) {
          const side = ((base[i][0] + base[j][0]) / 2 - mx) / (Math.abs(base[i][0] - base[j][0]) + Math.abs(base[i][1] - base[j][1]) + 6);
          t.poly([base[i], base[j], top[j], top[i]], pal[side < -.12 ? 4 : side < .22 ? 3 : 2]);
          t.line(top[i][0], top[i][1] + 1, top[j][0], top[j][1] + 1, pal[side < 0 ? 5 : 4]);
        }
        t.poly(top, o.top || pal[5]);
        for (let i = 0; i < top.length; i++) { const j = (i + 1) % top.length; t.line(top[i][0], top[i][1], top[j][0], top[j][1], (top[i][1] + top[j][1]) / 2 < my - (z1 - z0) ? pal[6] : pal[4]); }
      }, pal[0])]);
    },
    box(pal, f, s, len, wid, z0, z1, o) { R.slab(pal, [[f + len / 2, s - wid / 2], [f + len / 2, s + wid / 2], [f - len / 2, s + wid / 2], [f - len / 2, s - wid / 2]], z0, z1, o); },
    rod(pal, p0, p1, th) { const A = pr(...p0), Bq = pr(...p1); jobs.push([(A[2] + Bq[2]) / 2 + (p0[2] + p1[2]) * .5, () => a.part(t => { t.line(A[0], A[1], Bq[0], Bq[1], pal[3], th); t.line(A[0], A[1] - (th >> 1), Bq[0], Bq[1] - (th >> 1), pal[6]); }, pal[0])]); },
    dot(c, f, s, z, r = 1, bias = 3) { const [x, y, dp] = pr(f, s, z); jobs.push([dp + z * .35 + bias, () => { if (r <= 1) { a.rect(Math.round(x), Math.round(y), 2, 2, c[4]); a.px(x, y, c[6]); } else { a.ell(Math.round(x), Math.round(y), r, r, c[3]); a.px(x - 1, y - 1, c[6]); } }]); },
    done() { jobs.sort((u, v) => u[0] - v[0]); for (const [, fn] of jobs) fn(); return Object.assign(a, { anchor: { x: cx, y: cy } }); },
  };
  return R;
}
const swing = (frame, i) => [0, 1, 0, -1][(frame + i * 2) % 4];

// ---------------------------------------------------------------- Terrané
function wheels(R, list, z, r) { for (const [f, s] of list) { R.ball(D, f, s, z, r, r); R.dot(S, f, s + Math.sign(s) * 1.5, z, 1, 1); } }
function treads(R, len, off, h) {
  for (const s of [-off, off]) { R.box(D, 0, s, len, 7, 0, h, { top: D[3] }); for (let i = 0; i < 5; i++) R.ball(D, -len / 2 + 4 + i * (len - 8) / 4, s + Math.sign(s) * 3.5, h * .45, 3.4, 3.4); }
}
export const terran = {
  scout(ang) { const R = rig(60, ang); wheels(R, [[10, -10], [10, 10], [-10, -10], [-10, 10]], 5, 5); R.box(S, 0, 0, 28, 15, 5, 11); R.box(S, -3, 0, 13, 13, 11, 18, { top: B[3] }); R.box(B, 10, 0, 7, 11, 11, 13); R.rod(D, [-4, 0, 20], [10, 0, 20], 3); R.dot(P.gold, 14, -5, 9); R.dot(P.gold, 14, 5, 9); return R.done(); },
  tank(ang, turretAng, o) {
    const { len = 38, wid = 12, gun = 24, big = 0, arty = 0 } = o, R = rig(100, ang);
    treads(R, len, wid, 9); R.box(S, 0, 0, len - 4, wid * 2 - 6, 5, 13); R.box(B, -len * .28, 0, len * .18, wid * 1.4, 13, 14.5);
    const body = R.done(), T_ = rig(100, turretAng);
    if (arty) { T_.box(S, -5, 0, 18, 16, 14, 22); T_.rod(S, [0, 0, 22], [gun, 0, 36], 5); T_.box(B, -9, 0, 8, 14, 22, 25); }
    else {
      T_.box(S, -2, 0, 18 + big * 4, 15 + big * 4, 14, 22 + big); T_.box(B, -3, 0, 10, 10 + big * 3, 22 + big, 25 + big);
      for (const s of big ? [-3, 3] : [0]) { T_.rod(S, [6, s, 19], [gun, s, 19], 4); T_.box(D, gun, s, 4, 5, 16.5, 21.5); }
      T_.rod(D, [-8, -5, 22], [-10, -6, 36], 1);
    }
    body.blit(T_.done(), 0, 0);
    return body;
  },
  turret(ang) { const R = rig(100, ang); R.box(S, -2, 0, 20, 18, 14, 24); R.box(B, -4, 0, 11, 12, 24, 28); for (const s of [-4, 4]) { R.rod(S, [6, s, 20], [30, s, 20], 4); R.box(D, 30, s, 5, 5, 17.5, 22.5); } R.rod(D, [-10, -6, 24], [-12, -7, 38], 1); return R.done(); },
  walker(ang, frame) {
    const R = rig(110, ang);
    for (const [s, i] of [[-13, 0], [13, 1]]) { const k = swing(frame, i) * 7; R.limb(S, [0, s, 36], [k + 6, s * 1.25, 20], 6, 5); R.limb(D, [k + 6, s * 1.25, 20], [k, s * 1.25, 3], 4.5, 3.5); R.box(S, k + 2, s * 1.25, 14, 9, 0, 5); R.dot(B, k + 8, s * 1.25, 20, 2); }
    R.box(D, 0, 0, 14, 18, 32, 40); R.box(S, 0, 0, 22, 28, 40, 58); R.box(B, -1, 0, 14, 18, 58, 62); R.box(B, 11, 0, 3, 14, 46, 54);
    for (const s of [-18, 18]) { R.box(S, 0, s, 14, 10, 46, 56, { top: B[4] }); R.rod(S, [4, s, 50], [24, s, 50], 5); R.dot(P.fire, 24, s, 50, 1); }
    R.rod(D, [-8, 6, 60], [-10, 7, 74], 1);
    return R.done();
  },
  gunship(ang, frame) {
    const R = rig(86, ang);
    R.slab(S, [[8, -6], [-4, -26], [-12, -26], [-10, -6]], 12, 14.5); R.slab(S, [[8, 6], [-4, 26], [-12, 26], [-10, 6]], 12, 14.5);
    R.limb(S, [-18, 0, 15], [8, 0, 15], 4.5, 8); R.limb(S, [8, 0, 15], [24, 0, 13], 8, 3); R.ball(B, 13, 0, 20, 5, 4);
    R.slab(B, [[-14, -1.5], [-22, -1.5], [-24, 1.5], [-18, 1.5]], 17, 29);
    for (const s of [-15, 15]) { R.limb(S, [-9, s, 11], [4, s, 11], 3.5, 3.5); R.dot(P.fire, -11, s, 11, 2); R.box(B, -8, s * 1.7, 7, 3, 14.5, 16); }
    return R.done();
  },
};
// pěšáci: ručně kreslený voják + výbava podle role (doleva zrcadlený)
const TROOP = [
  '.....kkk', '....kHHhk', '....khhmvk', '....khmvVk', '....kmmmkk', '.....kdk', '...kkmmmkk', '..kykLHhhhk', '.kmmkBLhhmmk', '.kmdkbBmmmkk', '.kddkhmmdkhhk', '.kdykmmddkhmk', '.kkkkmdkkkkkk', '....kddk', '....kyydk',
];
const LEGS = [
  ['....khmmmmk', '....khmkmmk', '...khmk.kmmk', '...khmk.kmmk', '...kHhk..khhk', '...kmdk..kmdk', '...kmdk..kmdk', '..kmmdk..kmdk', '..kddddk.kdddk', '..kkkkkk.kkkkk'],
  ['....khmmmmk', '....khmmmmk', '....khmkmmk', '....khmkmmk', '....kHhkhhk', '....kmdkmdk', '....kmdkmdk', '....kmdkmdk', '...kddddkdddk', '...kkkkkkkkkk'],
];
export function trooper(role, frame, left) {
  const a = new Art(36, 34), x = 7, y = 6;
  const map = { k: '#101216', H: '#e0e2d8', h: '#aeb2a4', m: '#7c8274', d: '#474c44', v: '#e0a03c', V: '#ffe0a0', B: B[3], L: B[5], b: B[1], y: '#8a7448' };
  if (role === 'support') Object.assign(map, { H: '#f4f6f4', h: '#d4dad8', m: '#a0a8a8' });
  if (role === 'worker') Object.assign(map, { H: '#ffd870', h: '#e0a830', m: '#a87820', d: '#644410', v: B[5], V: B[6] });
  a.stamp(TROOP, x, y, map); a.stamp(LEGS[frame % 4 === 1 || frame % 4 === 3 ? 1 : 0], x, y + TROOP.length, map);
  const gun = (pts, pal) => a.part(t => { for (const [px, py, w, h, c] of pts) t.rect(x + px, y + py, w, h, pal[c]); }, D[0]);
  if (role === 'inf1') gun([[8, 11, 12, 2, 4], [8, 13, 4, 2, 3], [20, 11, 2, 1, 6]], D);
  else if (role === 'inf2') { gun([[3, 4, 17, 4, 3], [3, 4, 17, 1, 5], [19, 3, 3, 6, 2]], S); a.rect(x + 21, y + 5, 2, 2, P.red[4]); }
  else if (role === 'sniper') { gun([[8, 12, 19, 1, 5], [8, 13, 5, 2, 3], [13, 10, 6, 2, 4]], S); a.px(x + 18, y + 10, P.red[5]); }
  else if (role === 'heavy') { gun([[8, 10, 13, 5, 3], [8, 10, 13, 1, 5], [21, 11, 4, 1, 5], [21, 13, 4, 1, 5], [-1, 6, 5, 11, 2]], S); a.part(t => t.rect(x + 1, y + 6, 6, 4, B[3]), D[0]); }
  else if (role === 'support') { gun([[9, 11, 5, 5, 6]], S); a.rect(x + 11, y + 12, 1, 3, P.red[3]); a.rect(x + 10, y + 13, 3, 1, P.red[3]); }
  else { gun([[9, 11, 9, 2, 3], [17, 9, 3, 6, 5]], S); }
  if (left) a.flip();
  return Object.assign(a, { anchor: { x: left ? 36 - x - 7 : x + 7, y: y + TROOP.length + 9 } });
}

// ---------------------------------------------------------------- Mekanoidi
function mlegs(R, n, hipF, hipS, reach, z, th, frame) {
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const f = n === 1 ? 0 : hipF - i * (2 * hipF / (n - 1)), k = swing(frame, i + (s > 0 ? 1 : 0)) * 3.5;
    const knee = [f * 1.5 + k, s * (hipS + reach * .65), z + 5], foot = [f * 1.8 + k, s * (hipS + reach), 1];
    R.limb(M, [f, s * hipS, z], knee, th, th * .75); R.limb(M, knee, foot, th * .75, th * .45); R.dot(T, knee[0], knee[1], knee[2], 1);
  }
}
export const mek = {
  drone(ang, frame, big = 0) {
    const R = rig(48, ang), z = 12 + [0, 1, 0, -1][frame % 4];
    for (const s of [-1, 1]) R.slab(M, [[2, s * 6], [-3, s * (15 + big * 2)], [-8, s * (14 + big * 2)], [-4, s * 5]], z, z + 2);
    R.ball(M, 0, 0, z, 8 + big, 7 + big); R.dot(T, 6 + big, 0, z, 3); R.dot(T, -4, -13, z + 2); R.dot(T, -4, 13, z + 2);
    return R.done();
  },
  worker(ang, frame) { const R = rig(48, ang); mlegs(R, 2, 6, 5, 6, 9, 2.2, frame); R.ball(M, 0, 0, 12, 8, 7); R.dot(T, 7, 0, 13, 2); for (const s of [-5, 5]) R.limb(M, [4, s, 9], [14, s, 6], 2, 1.5); R.dot(P.gold, 15, -5, 6); R.dot(P.gold, 15, 5, 6); return R.done(); },
  robot(ang, frame, role) {
    const R = rig(56, ang), heavy = role === 'heavy';
    for (const [s, i] of [[-4, 0], [4, 1]]) { const k = swing(frame, i) * 4; R.limb(M, [0, s, 13], [k + 2, s * 1.2, 7], 2.6, 2.2); R.limb(M, [k + 2, s * 1.2, 7], [k, s * 1.2, 1], 2.2, 1.8); R.box(M, k + 1, s * 1.2, 6, 4, 0, 2); }
    R.ball(M, 0, 0, 18, heavy ? 8 : 6, heavy ? 8 : 7); R.ball(M, 1, 0, 28, 4, 4); R.dot(T, 5, 0, 28, 1); R.dot(T, 6, 0, 19, 1);
    for (const s of [-1, 1]) R.ball(M, 0, s * (heavy ? 9 : 7), 23, heavy ? 4.5 : 3, heavy ? 4 : 3);
    if (role === 'sniper') R.rod(M, [-2, 7, 21], [22, 7, 21], 2); else if (role === 'inf2') { R.box(M, 2, -8, 12, 6, 25, 31); R.dot(T, 9, -8, 28, 1); } else if (role === 'support') { R.rod(M, [0, 7, 20], [10, 7, 20], 3); R.dot(T, 12, 7, 20, 3); } else R.rod(M, [1, 7, 20], [14, 7, 20], heavy ? 5 : 3);
    if (role === 'inf1') R.rod(M, [1, -7, 20], [10, -7, 20], 3);
    return R.done();
  },
  hover(ang, turretAng) {
    const R = rig(86, ang);
    R.slab(M, [[24, -6], [24, 6], [12, 16], [-18, 16], [-24, 8], [-24, -8], [-18, -16], [12, -16]], 6, 13);
    for (const s of [-12, 12]) for (const f of [-14, 12]) R.dot(T, f, s, 4, 3, -8);
    const body = R.done(), U = rig(86, turretAng);
    U.ball(M, -2, 0, 17, 11, 8); U.rod(M, [6, -4, 19], [26, -3, 19], 3); U.rod(M, [6, 4, 19], [26, 3, 19], 3); U.dot(T, 28, 0, 19, 3); U.dot(T, -3, 0, 25, 2);
    body.blit(U.done(), 0, 0); return body;
  },
  spider(ang, frame, arty) {
    const R = rig(100, ang); mlegs(R, 3, 12, 9, 16, 16, 3.4, frame);
    R.ball(M, -6, 0, 19, 14, 11); R.ball(M, 10, 0, 17, 9, 8); R.dot(T, 18, -3, 18, 2); R.dot(T, 18, 3, 18, 2); R.dot(T, -8, 0, 30, 3);
    if (arty) { R.rod(M, [-8, 0, 28], [20, 0, 48], 6); R.dot(T, 21, 0, 49, 3); } else for (const s of [-7, 7]) { R.rod(M, [-6, s, 27], [20, s, 27], 4); R.dot(T, 22, s, 27, 2); }
    return R.done();
  },
  titan(ang, frame) {
    const R = rig(120, ang);
    for (const [s, i] of [[-14, 0], [14, 1]]) { const k = swing(frame, i) * 8; R.limb(M, [0, s, 40], [k - 8, s * 1.3, 24], 8, 6); R.limb(M, [k - 8, s * 1.3, 24], [k, s * 1.3, 3], 6, 4); R.box(M, k + 2, s * 1.3, 15, 10, 0, 5); R.dot(T, k - 8, s * 1.55, 24, 3); }
    R.ball(M, 0, 0, 48, 19, 16); R.ball(M, 4, 0, 64, 10, 8); R.dot(T, 13, 0, 65, 4); R.dot(T, 18, 0, 48, 5);
    for (const s of [-24, 24]) { R.ball(M, 0, s, 56, 10, 9); R.rod(M, [2, s, 52], [28, s, 50], 7); R.dot(T, 31, s, 50, 3); }
    return R.done();
  },
};

// ---------------------------------------------------------------- Xenomorfové
function xlegs(R, n, f0, f1, side, reach, z, th, frame) {
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const f = n === 1 ? f0 : f0 + (f1 - f0) * i / (n - 1), k = swing(frame, i + (s > 0 ? 1 : 0)) * 3;
    const knee = [f * 1.35 + k, s * (side + reach * .55), z + reach * .55], foot = [f * 1.7 + k, s * (side + reach), 0];
    R.limb(C, [f, s * side, z], knee, th, th * .8, { max: 5 }); R.limb(X, knee, foot, th * .75, 1, { max: 5 });
  }
}
function sacs(R, list, r) { for (const [f, s, z] of list) R.dot(G, f, s, z, r, 6); }
export const xeno = {
  larva(ang, frame) { const R = rig(44, ang); for (let i = 0; i < 5; i++) { const w = Math.sin(frame * 1.57 + i) * 1.6; R.ball(i % 2 ? C : X, 8 - i * 4.4, w, 4, 5.6 - i * .6, 4.8 - i * .5); } R.limb(C, [11, -3, 4], [15, -2, 1], 1.5, 1); R.limb(C, [11, 3, 4], [15, 2, 1], 1.5, 1); sacs(R, [[8, -2, 8], [8, 2, 8]], 1); return R.done(); },
  // lovec: nízký, rychlý, se srpovitými předními končetinami
  beast(ang, frame, k = 1) {
    const R = rig(Math.round(58 * k), ang); xlegs(R, 2, 3 * k, -9 * k, 4 * k, 7 * k, 9 * k, 2.4 * k, frame);
    R.limb(X, [-10 * k, 0, 10 * k], [3 * k, 0, 12 * k], 5 * k, 7 * k, { max: 5 }); R.limb(C, [-10 * k, 0, 10 * k], [-20 * k, 0, 6 * k], 4 * k, 1);
    R.ball(X, 11 * k, 0, 13 * k, 5 * k, 4.5 * k, { max: 5 });
    for (const s of [-1, 1]) { R.limb(C, [6 * k, s * 5 * k, 12 * k], [14 * k, s * 8 * k, 14 * k], 2.4 * k, 1.8 * k); R.limb(X, [14 * k, s * 8 * k, 14 * k], [21 * k, s * 3 * k, 3 * k], 2 * k, 1); }
    sacs(R, [[-7 * k, 0, 17 * k], [-1 * k, 0, 19 * k]], k > 1.2 ? 3 : 2); sacs(R, [[15 * k, -2.5 * k, 14 * k], [15 * k, 2.5 * k, 14 * k]], 1);
    return R.done();
  },
  // střelec: vzpřímená hruď, nafouklý zadek
  bug(ang, frame, kind = 'inf2') {
    const k = kind === 'arty' ? 1.35 : 1, R = rig(Math.round(62 * k), ang);
    xlegs(R, 3, 5 * k, -9 * k, 4 * k, 8 * k, 8 * k, 2 * k, frame);
    R.ball(X, -10 * k, 0, 12 * k, 9 * k, 8 * k, { max: 5 }); R.ball(C, 0, 0, 11 * k, 6 * k, 5 * k); R.limb(C, [2 * k, 0, 12 * k], [9 * k, 0, 19 * k], 4 * k, 3.5 * k); R.ball(X, 11 * k, 0, 21 * k, 4.5 * k, 4 * k, { max: 5 });
    sacs(R, [[14 * k, -2, 22 * k], [14 * k, 2, 22 * k]], 1);
    if (kind === 'sniper') R.limb(C, [-12 * k, 0, 19 * k], [10 * k, 0, 32 * k], 3, 1);
    else if (kind === 'support') sacs(R, [[-13, 0, 21], [-7, -5, 18], [-7, 5, 18], [-16, -4, 17], [-16, 4, 17]], 3);
    else if (kind === 'arty') { R.limb(X, [-8 * k, 0, 16 * k], [-2 * k, 0, 30 * k], 6 * k, 4 * k); sacs(R, [[-2 * k, 0, 32 * k]], 4); }
    else sacs(R, [[-10, 0, 21], [-13, -4, 18], [-13, 4, 18]], 2);
    return R.done();
  },
  beetle(ang, frame) {
    const R = rig(64, ang); xlegs(R, 3, 8, -10, 7, 8, 7, 2.8, frame);
    R.ball(X, -5, 0, 13, 14, 11, { max: 5 }); R.limb(C, [-14, 0, 20], [4, 0, 22], 4, 6); R.ball(C, 11, 0, 11, 8, 7); R.ball(X, 17, 0, 9, 5, 4, { max: 5 });
    for (const s of [-1, 1]) R.limb(C, [18, s * 3, 9], [27, s * 6, 7], 3, 1);
    sacs(R, [[-11, 0, 25], [-3, 0, 27]], 2); sacs(R, [[21, -3, 11], [21, 3, 11]], 1);
    return R.done();
  },
  worm(ang, frame) {
    const R = rig(100, ang);
    for (let i = 8; i >= 0; i--) { const f = 20 - i * 6.5, w = Math.sin(frame * 1.57 + i * .9) * 4, z = i < 3 ? 22 - i * 6 : 6; R.ball(i % 2 ? C : X, f, w, z, 11 - i * .75, 10 - i * .7, { max: 5 }); if (i % 2 === 0 && i > 1) R.dot(G, f, w, z + 10 - i * .7, 1, 8); }
    R.dot(C, 30, 0, 22, 6, 8); R.dot(G, 31, 0, 22, 3, 9);
    for (const [s, z] of [[-7, 27], [7, 27], [-6, 15], [6, 15]]) R.limb(C, [26, s * .8, z], [34, s * .35, 22], 2.5, 1);
    return R.done();
  },
  behemoth(ang, frame) {
    const R = rig(128, ang); xlegs(R, 2, 12, -14, 14, 16, 26, 6.5, frame);
    R.ball(X, -12, 0, 36, 24, 19, { max: 5, bump: 4 }); R.ball(C, 10, 0, 32, 16, 14, { bump: 3 }); R.ball(X, 27, 0, 30, 11, 10, { max: 5 });
    for (const s of [-1, 1]) { R.limb(C, [31, s * 7, 26], [44, s * 13, 22], 5, 3); R.limb(X, [44, s * 13, 22], [50, s * 4, 14], 3, 1); R.limb(C, [4, s * 12, 46], [-4, s * 18, 62], 5, 1.5); R.limb(C, [-16, s * 11, 50], [-28, s * 16, 62], 5, 1.5); }
    sacs(R, [[-22, 0, 54], [-12, 0, 57], [-2, 0, 52]], 4); sacs(R, [[36, -5, 35], [36, 5, 35]], 2);
    return R.done();
  },
  flyer(ang, frame) {
    const R = rig(72, ang), flap = frame % 2 ? 7 : -2;
    for (const s of [-1, 1]) { R.slab(C, [[4, s * 3], [2, s * 24], [-8, s * 20], [-6, s * 3]], 16 + flap * .4, 17 + flap * .4, { top: X[2] }); R.limb(X, [3, s * 3, 17], [0, s * 26, 17 + flap], 3, 1, { max: 5 }); }
    R.limb(X, [-6, 0, 15], [9, 0, 15], 6, 5, { max: 5 }); R.limb(C, [-6, 0, 15], [-22, 0, 11], 4, 1); sacs(R, [[-2, 0, 22]], 3); sacs(R, [[13, -2, 16], [13, 2, 16]], 1);
    return R.done();
  },
};
