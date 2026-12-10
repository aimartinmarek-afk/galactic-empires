// Procedurální generování planet a galaxie (deterministické ze seedu).
import { T, BIOMES, TILE } from './data.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function hash2(x, y, s = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function smooth(t) { return t * t * (3 - 2 * t); }
export function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
export function fbm(x, y, s, o = 4) { let v = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= .5; f *= 2; } return v / n; }

export function genPlanet(id, biomeKey, seed, size, home) {
  const B = BIOMES[biomeKey], rnd = mulberry(seed * 7919 + id * 104729), w = size, h = size;
  const tiles = new Uint8Array(w * h), cover = null;
  const fs = .06 + rnd() * .02, s1 = seed + id * 31, s2 = s1 + 999, s3 = s1 + 1999;
  // pozice startu
  const ang = rnd() * Math.PI * 2, sr = w * .27;
  const spawn = home ? { x: Math.round(w / 2 + Math.cos(ang) * sr), y: Math.round(h / 2 + Math.sin(ang) * sr) } : null;
  const clear = [];
  if (spawn) clear.push({ x: spawn.x, y: spawn.y, r: 12 });
  const nodes = [];
  // pozice nalezišť
  function cluster(type, cx, cy, count, amt, spread) {
    clear.push({ x: cx, y: cy, r: spread + 3 });
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.283, d = rnd() * spread + 1.5;
      nodes.push({ type, x: Math.round(cx + Math.cos(a) * d), y: Math.round(cy + Math.sin(a) * d), amount: Math.round(amt * (.75 + rnd() * .5)) });
    }
  }
  const mult = { iron: B.ore, crystal: B.cry, fuel: B.fuel, gold: 1, ame: 1 };
  const place = (cx, cy, dMin, dMax, type, count, amt, spread) => {
    const a = rnd() * 6.283, d = dMin + rnd() * (dMax - dMin);
    cluster(type, Math.max(5, Math.min(w - 6, Math.round(cx + Math.cos(a) * d))), Math.max(5, Math.min(h - 6, Math.round(cy + Math.sin(a) * d))), count, amt * mult[type], spread);
  };
  if (spawn) {
    place(spawn.x, spawn.y, 9, 11, 'iron', 8, 1000, 3);
    place(spawn.x, spawn.y, 13, 16, 'crystal', 6, 700, 3);
    place(spawn.x, spawn.y, 15, 18, 'fuel', 3, 900, 2);
    place(spawn.x, spawn.y, 20, 26, 'iron', 7, 1100, 3);
    place(spawn.x, spawn.y, 14, 19, 'gold', 4, 700, 2);
    place(spawn.x, spawn.y, 16, 21, 'ame', 4, 650, 2);
  }
  const extra = home ? 9 : 10;
  for (let i = 0; i < extra; i++) {
    const t = ['gold', 'ame', 'iron', 'crystal', 'fuel', 'iron', 'crystal'][i % 7];
    const cx = 8 + Math.floor(rnd() * (w - 16)), cy = 8 + Math.floor(rnd() * (h - 16));
    if (spawn && Math.hypot(cx - spawn.x, cy - spawn.y) < 18) continue;
    cluster(t, cx, cy, 4 + Math.floor(rnd() * 4), (home ? 1000 : 1500) * mult[t], 3);
  }
  const E = new Float32Array(w * h), M = new Float32Array(w * h), R = new Float32Array(w * h), K = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    E[i] = fbm(x * fs, y * fs, s1, 4); M[i] = fbm(x * fs * 1.4 + 50, y * fs * 1.4 + 50, s2, 3); R[i] = fbm(x * fs * 2.2, y * fs * 2.2, s3, 3); K[i] = fbm(x * fs * 1.7 + 200, y * fs * 1.7 + 90, s3 + 5, 3);
  }
  const q = (arr, f) => { const c = Float32Array.from(arr).sort(); return c[Math.max(0, Math.min(c.length - 1, Math.floor(c.length * f)))]; };
  const lakeT = q(E, B.lake * .62), deepT = q(E, B.lake * .62 * .55), rockT = q(K, 1 - B.rock * .75), forT = q(M, 1 - B.forest * .6), rouT = q(R, 1 - B.rough * .5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    let t = T.GROUND;
    if (R[i] > rouT) t = T.ROUGH;
    if (B.forest > 0 && M[i] > forT) t = T.FOREST;
    if (E[i] < lakeT) t = E[i] < deepT ? T.DEEP : T.SHALLOW;
    else if (K[i] > rockT) t = T.ROCK;
    if (edge < 2) t = T.ROCK;
    tiles[i] = t;
  }
  // vyčistit okolí startu a nalezišť
  for (const c of clear) for (let y = -c.r; y <= c.r; y++) for (let x = -c.r; x <= c.r; x++) {
    const tx = c.x + x, ty = c.y + y; if (tx < 2 || ty < 2 || tx >= w - 2 || ty >= h - 2) continue;
    const d = Math.hypot(x, y); if (d > c.r) continue;
    const cur = tiles[ty * w + tx];
    if (d < c.r - 2.5 || cur === T.DEEP || cur === T.ROCK || cur === T.SHALLOW) tiles[ty * w + tx] = (d < c.r - 2.5) ? T.GROUND : (hash2(tx, ty, seed) > .5 ? T.GROUND : T.ROUGH);
  }
  // koridor od startu ke středu (aby mapa byla propojená)
  if (spawn) {
    let x = spawn.x, y = spawn.y; const tx = w >> 1, ty = h >> 1;
    for (let i = 0; i < w * 2 && (Math.abs(x - tx) > 1 || Math.abs(y - ty) > 1); i++) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (y + dy) * w + x + dx; if (tiles[k] === T.DEEP || tiles[k] === T.ROCK) tiles[k] = T.SHALLOW; }
      if (Math.abs(x - tx) > Math.abs(y - ty)) x += Math.sign(tx - x); else y += Math.sign(ty - y);
    }
  }
  // flood-fill z počátku – odstranit nedosažitelné oblasti (nody jen v dosažitelné části)
  const reach = new Uint8Array(w * h);
  const sx = spawn ? spawn.x : w >> 1, sy = spawn ? spawn.y : h >> 1;
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const k = (sy + y) * w + sx + x; if (tiles[k] === T.DEEP || tiles[k] === T.ROCK) tiles[k] = T.GROUND; }
  const st = [sy * w + sx]; reach[st[0]] = 1;
  while (st.length) {
    const k = st.pop(), x = k % w, y = (k / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nk = ny * w + nx; if (reach[nk] || tiles[nk] === T.DEEP || tiles[nk] === T.ROCK) continue; reach[nk] = 1; st.push(nk);
    }
  }
  const okNodes = [];
  const used = new Set();
  for (const n of nodes) {
    const k = n.y * w + n.x;
    if (n.x < 2 || n.y < 2 || n.x >= w - 2 || n.y >= h - 2 || used.has(k)) continue;
    if (tiles[k] === T.DEEP || tiles[k] === T.ROCK || tiles[k] === T.SHALLOW) tiles[k] = T.GROUND;
    if (!reach[k]) continue;
    used.add(k); okNodes.push(n);
  }
  // nedosažitelné oblasti zalít skálou (jen vizuálně uzavřené kapsy)
  for (let i = 0; i < w * h; i++) if (!reach[i] && tiles[i] !== T.DEEP && tiles[i] !== T.ROCK) tiles[i] = (hash2(i, 1, seed) > .5 ? T.ROCK : T.SHALLOW);
  return { id, biome: biomeKey, w, h, tiles, nodes: okNodes, spawn, seed: seed + id };
}

const PLANET_NAMES = ['Aurelia', 'Kharos', 'Veyra', 'Tessarion', 'Nyx', 'Orrin', 'Solace', 'Drakon', 'Eos', 'Halcyon', 'Mirax', 'Zephyr', 'Cinder', 'Talos', 'Vanta', 'Elysium', 'Ravenna', 'Ostara', 'Pyra', 'Lumen', 'Borea', 'Cygnus', 'Atlas', 'Helion'];

// Rozložení planet ve vesmíru: domovské planety na kruhu, neutrální uvnitř.
export function genGalaxy(seed, homes, neutralCount) {
  const rnd = mulberry(seed * 31337 + 7);
  const n = homes.length;
  const W = 4800 + n * 350, H = 3200 + n * 250;
  const planets = [];
  const names = PLANET_NAMES.slice().sort(() => rnd() - .5);
  const cx = W / 2, cy = H / 2, rx = W * .36, ry = H * .36;
  const homeSize = n > 4 ? 80 : 96;
  const a0 = rnd() * 6.283;
  homes.forEach((b, i) => {
    const a = a0 + i / n * 6.283;
    planets.push({ biome: b, home: true, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, r: 150, size: homeSize });
  });
  const pool = Object.keys(BIOMES);
  for (let i = 0; i < neutralCount; i++) {
    let x, y, tries = 0;
    do {
      const a = rnd() * 6.283, d = rnd() * .85;
      x = cx + Math.cos(a) * rx * d; y = cy + Math.sin(a) * ry * d; tries++;
    } while (tries < 60 && planets.some(p => Math.hypot(p.x - x, p.y - y) < 520));
    planets.push({ biome: pool[Math.floor(rnd() * pool.length)], home: false, x, y, r: 95 + rnd() * 50, size: 80 });
  }
  planets.forEach((p, i) => { p.name = names[i % names.length]; });
  const rocks = []; // asteroidy (vizuální + překážky nejsou)
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, rr = .55 + rnd() * .08; rocks.push({ x: cx + Math.cos(a) * rx * rr * 1.45, y: cy + Math.sin(a) * ry * rr * 1.45, s: 6 + rnd() * 18, a: rnd() * 6.283, v: (rnd() - .5) * .4 }); }
  const moons = planets.map((p, i) => ({ planet: i, a: rnd() * 6.283, d: p.r + 120 + rnd() * 60, r: 14 + rnd() * 10, sp: .04 + rnd() * .05 }));
  return { W, H, planets, rocks, moons };
}
export { TILE };
