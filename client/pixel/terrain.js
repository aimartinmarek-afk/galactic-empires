// Realistický terén po blocích 8×8 dlaždic (256×256 px) pro libovolný biom.
import { hex, hash, vnoise } from './core.js';
import { BIOMES, T } from '../../shared/data.js';

export const CHUNK = 8;
// textura povrchu z dodaného obrázku + odstín podle planety
let ground = null;
export const setGround = data => { ground = data; };
const TINT = { green: [1, 1, 1], jungle: [.9, 1, .85], ocean: [1, 1, 1], desert: [1.42, 1.22, .86], lava: [1, .62, .56], dark: [.62, .64, .84], mech: [.8, .9, 1.02], crystal: [.9, .78, 1.3], toxic: [.86, 1.1, .72], ice: [1.5, 1.72, 2] };
const GRASSY = ['green', 'jungle', 'ocean'];
const soil = (wx, wy, tint) => {
  const x = Math.floor(wx / .72) % ground.width, y = Math.floor(wy / .72) % ground.height, i = (y * ground.width + x) * 4, d = ground.data;
  return [Math.min(255, d[i] * tint[0]), Math.min(255, d[i + 1] * tint[1]), Math.min(255, d[i + 2] * tint[2])];
};
const fb = (x, y, s) => (vnoise(x, y, s) + vnoise(x * 2.3, y * 2.3, s + 1) * .5) / 1.5;
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const vivid = (c, k = 1.28, f = 1.04) => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return c.map(v => Math.max(0, Math.min(255, (l + (v - l) * k) * f))); };
const ramp = cols => t => { t = Math.max(0, Math.min(.999, t)) * (cols.length - 1); const i = t | 0; return mix(cols[i], cols[i + 1], t - i); };

const cache = new Map();
function ramps(id) {
  let r = cache.get(id); if (r) return r;
  const B = BIOMES[id], c = list => { const v = list.map(h => vivid(hex(h))).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); return ramp([mix(v[0], [0, 0, 0], .36), ...v, mix(v[v.length - 1], [255, 250, 170], .26)]); };
  r = { ground: c(B.g), rough: c(B.r), shallow: c(B.sh), deep: c(B.dp), blades: ['tree', 'bigtree', 'palm', 'fungus'].includes(B.deco) && B.liquid !== 'ice', B };
  cache.set(id, r); return r;
}

// vrací RGBA data bloku (cx, cy) planety p
export function paintChunk(p, cx, cy) {
  const N = CHUNK * 32, data = new Uint8ClampedArray(N * N * 4), R = ramps(p.biome), seed = p.id * 77 + 5, tiles = p.tiles;
  const tile = (x, y) => { x = Math.max(0, Math.min(p.w - 1, x)); y = Math.max(0, Math.min(p.h - 1, y)); return tiles[y * p.w + x]; };
  const wet = t => t === T.SHALLOW || t === T.DEEP;
  const ox = cx * N, oy = cy * N;
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = ox + x, wy = oy + y;
    const jx = wx + (fb(wx / 21, wy / 21, seed) - .5) * 26, jy = wy + (fb(wx / 21, wy / 21, seed + 9) - .5) * 26;
    const tx = Math.floor(jx / 32), ty = Math.floor(jy / 32), t = tile(tx, ty), grain = hash(wx, wy, seed) - .5;
    const n = fb(wx / 120, wy / 90, seed + 2) * .6 + fb(wx / 28, wy / 22, seed + 3) * .28 + vnoise(wx / 7, wy / 6, seed + 4) * .12;
    let c;
    if (wet(t)) {
      const rip = fb(wx / 15, wy / 4, seed + 5) - .5;
      // hloubka se plynule prolíná mezi středy dlaždic
      const gx = jx / 32 - .5, gy = jy / 32 - .5, ix = Math.floor(gx), iy = Math.floor(gy), u = gx - ix, v = gy - iy, dp = (a, b) => tile(a, b) === T.DEEP ? 1 : 0;
      const depth = dp(ix, iy) * (1 - u) * (1 - v) + dp(ix + 1, iy) * u * (1 - v) + dp(ix, iy + 1) * (1 - u) * v + dp(ix + 1, iy + 1) * u * v;
      const tone = (n - .25) * 1.6 + rip * .5 + grain * .08;
      c = mix(R.shallow(tone), R.deep(tone), Math.max(0, Math.min(1, depth * 1.3 - .1)));
      // vzdálenost ke břehu → pěna a mělčina
      let shore = 9; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [7, 0], [-7, 0], [0, 7], [0, -7]]) if (!wet(tile(Math.floor((jx + dx) / 32), Math.floor((jy + dy) / 32)))) shore = Math.min(shore, Math.abs(dx + dy));
      if (shore <= 3 && hash(wx >> 1, wy >> 1, seed + 6) > .35) c = mix(c, [225, 232, 215], R.B.liquid === 'water' ? .6 : .25); else if (shore <= 7) c = mix(c, [255, 255, 235], .12);
      if (rip > .2 && R.B.liquid !== 'lava') c = mix(c, [220, 238, 245], (rip - .2) * 1.7);
    } else {
      const rough = t === T.ROUGH || t === T.ROCK;
      c = (rough ? R.rough : R.ground)((n - .28) * 2.2 + grain * .22);
      if (!rough) { const patch = fb(wx / 62, wy / 48, seed + 7); if (patch > .64) c = mix(c, R.rough((n - .3) * 2 + grain * .4), Math.min(1, (patch - .64) * 9)); }
      if (ground) {
        const tint = TINT[p.biome] || TINT.green;
        if (!GRASSY.includes(p.biome)) c = soil(wx, wy, tint);
        else {
          const bare = fb(wx / 70, wy / 54, seed + 7), k = rough ? 1 : Math.max(0, Math.min(1, (bare - .56) * 9));
          if (k > 0) c = mix(c, soil(wx, wy, tint), k);
        }
      }
      if (t === T.FOREST) c = mix(c, [14, 22, 14], .22);
      // temný břeh nad vodou
      if (wet(tile(Math.floor(jx / 32), Math.floor((jy + 6) / 32)))) c = mix(c, [20, 14, 8], .45); else if (wet(tile(Math.floor(jx / 32), Math.floor((jy + 11) / 32)))) c = mix(c, [255, 235, 190], .12);
    }
    // skalní útes: pevnina přesahuje dolů do vody
    if (wet(t) && R.B.liquid !== 'lava') {
      const high = 20 + vnoise(wx / 9, 3, seed + 12) * 14;
      let drop = 0; for (let k = 2; k <= high; k += 2) if (!wet(tile(tx, Math.floor((jy - k) / 32)))) { drop = k; break; }
      if (drop) {
        const col = fb(wx / 6, wy / 26, seed + 13), strata = (wy + (vnoise(wx / 11, 1, seed) * 6 | 0)) % 9;
        let rock = mix([62, 52, 46], [158, 134, 104], Math.max(0, Math.min(1, (col - .3) * 2.4 + grain * .5)));
        if (vnoise(wx / 3.2, wy / 17, seed + 14) < .3) rock = mix(rock, [26, 20, 20], .65);
        if (strata === 0) rock = mix(rock, [30, 24, 22], .45); else if (strata === 1) rock = mix(rock, [232, 208, 164], .3);
        c = mix(rock, [30, 28, 40], drop / high * .55);
        if (drop <= 4) c = mix(R.ground(.8 + grain), [230, 240, 120], .15);
      } else if (!wet(tile(tx, Math.floor((jy - high - 6) / 32)))) c = mix(c, [238, 250, 255], hash(wx >> 1, wy >> 1, seed + 15) > .45 ? .7 : .2);
    }
    put(x, y, [Math.round(c[0] / 5) * 5, Math.round(c[1] / 5) * 5, Math.round(c[2] / 5) * 5]);
  }
  // stébla, kamínky, praskliny
  const at = (x, y) => { const i = (y * N + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  for (let i = 0; i < (ground && !GRASSY.includes(p.biome) ? 0 : R.blades ? 2600 : 700); i++) {
    const x = hash(i, cx, cy + seed) * N | 0, y = hash(i, cy, cx + seed + 1) * N | 0, t = tile(Math.floor((ox + x) / 32), Math.floor((oy + y) / 32)); if (wet(t) || y < 4) continue;
    const base = at(x, y);
    if (R.blades && i % 6) { const len = 2 + (hash(i, 3, cx) * 3 | 0), lean = (hash(i, 4, cy) * 3 | 0) - 1; for (let k = 0; k < len; k++) put(x + (k > len / 2 ? lean : 0), y - k, base.map(v => v * (k === 0 ? .74 : 1.17 + (k === len - 1 ? .1 : 0)))); }
    else { const w = 1 + (hash(i, 5, cx) * 3 | 0); for (let k = 0; k <= w; k++) { put(x + k, y, base.map(v => v * .72)); put(x + k, y + 1, base.map(v => v * .6)); if (k < w) put(x + k, y - 1, base.map(v => v * 1.34 + 8)); } }
  }
  // trsy trávy a kvítky na úrodných planetách
  if (R.blades) for (let i = 0; i < 90; i++) {
    const x = 4 + hash(i, cx + 31, cy + seed) * (N - 8) | 0, y = 6 + hash(i, cy + 17, cx + seed) * (N - 10) | 0, t = tile(Math.floor((ox + x) / 32), Math.floor((oy + y) / 32));
    if (t !== T.GROUND && t !== T.FOREST) continue;
    const base = at(x, y);
    if (i % 4) for (let k = 0; k < 14; k++) { const dx = (hash(i, k, 5) * 7 | 0) - 3, dy = (hash(i, k, 6) * 3 | 0), len = 2 + (hash(i, k, 7) * 4 | 0); for (let j = 0; j < len; j++) put(x + dx, y + dy - j, base.map(v => v * (j === 0 ? .55 : .8 + j * .17))); }
    else { const col = [[250, 236, 120], [244, 244, 250], [214, 128, 232]][i % 3]; for (let k = 0; k < 4; k++) { const dx = (hash(i, k, 8) * 10 | 0) - 5, dy = (hash(i, k, 9) * 6 | 0) - 3; put(x + dx, y + dy, col); put(x + dx + 1, y + dy, col); put(x + dx, y + dy + 1, base.map(v => v * .6)); } }
  }
  return data;
}
