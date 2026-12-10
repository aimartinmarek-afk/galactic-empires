// Ozdoby scény: dlažba základen, sliz Xenomorfů, vlajky, výbuchy a kouř + zvýraznění spritů.
import { Art, hex, hash, vnoise } from './core.js';

// sytější barvy a tmavý obrys, aby sprity vystoupily z terénu
export function punch(a, sat = 1.22, con = 1.14, outline = true) {
  const d = a.d, w = a.w, h = a.h;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    for (let c = 0; c < 3; c++) d[i + c] = (l + (d[i + c] - l) * sat - 112) * con + 118;
  }
  if (!outline) return a;
  const edge = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 40) continue;
    if (d[i + 7] > 200 || d[i - 1] > 200 || d[i + w * 4 + 3] > 200 || d[i - w * 4 + 3] > 200) edge.push(i);
  }
  for (const i of edge) { d[i] = 12; d[i + 1] = 14; d[i + 2] = 20; d[i + 3] = 190; }
  return a;
}

const canvas = (w, h, paint) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h);
  paint(im.data); g.putImageData(im, 0, 0); return cv;
};
const set = (d, w, x, y, c, a = 255) => { const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };

// ---------------------------------------------------------------- dlažba
const memo = new Map();
const once = (id, fn) => { let v = memo.get(id); if (!v) memo.set(id, v = fn()); return v; };

// nepravidelné ploché kameny na bezešvé ploše 128×128 (4×4 dlaždice)
function flags() {
  return once('flags', () => {
    const N = 128, seeds = [], map = new Int16Array(N * N), gap = new Float32Array(N * N);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) seeds.push([(i + .15 + hash(i, j, 41) * .7) * N / 6, (j + .15 + hash(i, j, 43) * .7) * N / 6]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 1e9, b = 1e9, at = 0;
      const px = x + (vnoise(x / 8, y / 8, 5) - .5) * 5, py = y + (vnoise(x / 8, y / 8, 9) - .5) * 5;
      seeds.forEach(([sx, sy], n) => { let dx = Math.abs(px - sx), dy = Math.abs(py - sy); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy) * 1.25; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; at = n; } else if (d < b) b = d; });
      map[y * N + x] = at; gap[y * N + x] = b - a;
    }
    return { map, gap, N };
  });
}
// dlaždice 32×32 na pozici (u, v) v ploše; edges = bity (1 sever, 2 východ, 4 jih, 8 západ), kde dlažba končí
export function paveTile(race, u, v, edges) {
  return once(`p|${race}|${u}|${v}|${edges}`, () => canvas(32, 32, d => {
    const krys = race === 'krys', mek = race === 'mek' || krys, base = krys ? [104, 88, 138] : mek ? [70, 78, 90] : [152, 138, 124], { map, gap, N } = flags();
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const gx = u * 32 + x, gy = v * 32 + y, i = gy * N + gx, stone = map[i], wx = gx, wy = gy;
      let k = .86 + hash(stone, 7, 3) * .24 + (hash(wx, wy, 1) - .5) * .13 + (vnoise(wx / 5, wy / 5, 3) - .5) * .2;
      const up = map[((gy + N - 2) % N) * N + (gx + N - 2) % N], down = map[((gy + 2) % N) * N + (gx + 2) % N];
      if (gap[i] < 1.5) k *= .6; else if (up !== stone) k *= 1.2; else if (down !== stone) k *= .82;
      let c = base.map(n => n * k);
      if (gap[i] < 1.5 && !mek && vnoise(wx / 9, wy / 9, 17) > .63) c = [92, 112, 48];
      if (mek && gap[i] < 1 && vnoise(wx / 20, wy / 20, 23) > .66) c = krys ? [178, 128, 255] : [64, 220, 200];
      const dist = Math.min(edges & 1 ? y : 99, edges & 2 ? 31 - x : 99, edges & 4 ? 31 - y : 99, edges & 8 ? x : 99);
      let alpha = 255;
      // zaoblené vnější rohy
      for (const [bit, cx, cy] of [[9, x, y], [3, 31 - x, y], [6, 31 - x, 31 - y], [12, x, 31 - y]]) if ((edges & bit) === bit && cx < 20 && cy < 20 && Math.hypot(20 - cx, 20 - cy) > 17 + (vnoise((x + u * 32) / 4, (y + v * 32) / 4, 29) - .5) * 6) alpha = 0;
      if (alpha && dist < 99) {
        const ragged = vnoise((x + u * 32) / 5, (y + v * 32) / 5, 11) * 11;
        if (dist < ragged - 1) alpha = 0; else if (dist < ragged + 1.5) c = c.map(n => n * .62);
      }
      set(d, 32, x, y, c, alpha);
    }
  }));
}

// skvrna slizu 72×56 s žilami a občasnou zelenou kaluží
export function creepBlob(v) {
  return once('c|' + v, () => canvas(72, 56, d => {
    for (let y = 0; y < 56; y++) for (let x = 0; x < 72; x++) {
      const r = Math.hypot((x - 36) / 36, (y - 28) / 28) + (vnoise(x / 9, y / 8, v) - .5) * .7;
      if (r > .96) continue;
      const n = vnoise(x / 13, y / 11, v + 5), vein = Math.abs(vnoise(x / 15, y / 12, v + 9) - .5) < .028;
      const lump = vnoise(x / 6, y / 5, v + 13) - vnoise((x - 2) / 6, (y - 2) / 5, v + 13);
      let c = n > .55 ? [78, 50, 70] : [66, 40, 62];
      c = c.map(k => k * (1 + lump * .9));
      if (vein) c = [104, 56, 96];
      const speck = hash(x, y, v); if (speck > .994) c = [150, 100, 136]; else if (speck < .012) c = [44, 24, 44];
      if (v === 1) { const p = Math.hypot((x - 40) / 13, (y - 30) / 7) + (vnoise(x / 4, y / 4, v + 2) - .5) * .8; if (p < 1) c = p < .45 ? [214, 255, 96] : p < .75 ? [128, 206, 40] : [66, 112, 30]; }
      set(d, 72, x, y, c, r > .82 ? 140 : 232);
    }
  }));
}

// ---------------------------------------------------------------- vlajka
export function flag(team, frame) {
  return once(`f|${team}|${frame}`, () => {
    const c = hex(team), a = new Art(26, 52), k = m => c.map(v => Math.max(0, Math.min(255, v * m)));
    a.rect(3, 4, 2, 46, [96, 100, 112]); a.rect(3, 4, 1, 46, [190, 196, 210]); a.rect(1, 48, 6, 3, [60, 62, 70]); a.rect(2, 1, 4, 3, [232, 190, 80]);
    for (let x = 0; x < 17; x++) {
      const wave = Math.round(Math.sin(x / 3.2 - frame * 1.57) * 1.6 * x / 16), shade = 1 + Math.cos(x / 3.2 - frame * 1.57) * .22 * x / 16;
      for (let y = 0; y < 24; y++) { if (y > 19 && Math.abs(x - 8) < (y - 19) * 2) continue; a.px(5 + x, 6 + y + wave, y < 2 ? [232, 190, 80] : k(shade)); }
      // znak orla / hvězdy
      for (let y = 7; y < 15; y++) if (Math.abs(x - 8) + Math.abs(y - 10) < 4 || (y === 9 && Math.abs(x - 8) < 7)) a.px(5 + x, 6 + y + wave, [236, 240, 250]);
    }
    punch(a, 1, 1);
    return canvas(a.w, a.h, d => d.set(a.d));
  });
}

// ---------------------------------------------------------------- výbuch a kouř
export const BOOM_FRAMES = 12;
export function boomFrame(i) {
  return once('b|' + i, () => canvas(64, 64, d => {
    const t = i / (BOOM_FRAMES - 1), R = 8 + Math.sqrt(t) * 22;
    for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x++) {
      const dx = x - 32, dy = y - 34 + t * 6, an = Math.atan2(dy, dx);
      const lumpy = R * (.72 + vnoise(an * 2.6 + 9, t * 2, 3) * .56 + (vnoise(x / 5, y / 5, i) - .5) * .35);
      const r = Math.hypot(dx, dy) / lumpy; if (r > 1) continue;
      const heat = 1.25 - r * .75 - t * 1.05 + (vnoise(x / 4, y / 4, i + 20) - .5) * .55;
      let c, a = 255;
      if (heat > .85) c = [255, 252, 220]; else if (heat > .62) c = [255, 214, 84]; else if (heat > .4) c = [250, 138, 32]; else if (heat > .18) c = [188, 62, 20]; else if (heat > -.05) c = [88, 40, 28];
      else { c = [52, 48, 52]; a = Math.max(0, 235 * (1 - t) + 20); }
      set(d, 64, x, y, c, a);
    }
    for (let k = 0; k < 22; k++) { const an = hash(k, 1) * 6.28, rr = R * (.9 + hash(k, 2) * .5), x = Math.round(32 + Math.cos(an) * rr), y = Math.round(34 + Math.sin(an) * rr * .8); if (t < .75 && x > 0 && x < 63 && y > 0 && y < 63) for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) set(d, 64, x + ox, y + oy, t < .35 ? [255, 220, 110] : [70, 46, 34]); }
  }));
}
export function puff(light, v) {
  return once(`s|${light}|${v}`, () => canvas(32, 32, d => {
    const base = light ? [214, 218, 224] : [66, 62, 66];
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let best = null;
      for (let k = 0; k < 5; k++) {
        const cx = 16 + (hash(k, v, 1) - .5) * 12, cy = 16 + (hash(k, v, 2) - .5) * 10, rr = 6 + hash(k, v, 3) * 5, q = Math.hypot(x - cx, y - cy) / rr;
        if (q < 1) { const lit = .78 + ((cx - x) + (cy - y)) / rr * .26 + k * .02; if (best === null || k > best.k) best = { k, lit }; }
      }
      if (best) set(d, 32, x, y, base.map(n => n * (Math.round(best.lit * 7) / 7)));
    }
  }));
}
