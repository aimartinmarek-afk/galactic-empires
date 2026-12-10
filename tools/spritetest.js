// Vygeneruje všechny sprity hry v Node a změří čas (kontrola chyb).  node tools/spritetest.js
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }; } }) };
const G = await import('../client/pixel/game.js');
const { DEFS, TYPE_LIST, BIOMES } = await import('../shared/data.js');
let n = 0, slow = [], bad = [];
const t0 = performance.now();
for (const key of TYPE_LIST) {
  const d = DEFS[key], s = performance.now();
  try {
    if (d.k === 'b') { const a = G.buildingArt(key, '#3a8cff'); if (!(a.w > 0)) bad.push(key); if (d.role === 'turret') G.turretArt(key, '#3a8cff', 1); n++; }
    else if (d.k === 'u') { for (let dir = 0; dir < 8; dir++) for (let f = 0; f < 4; f++) { const a = G.unitArt(key, '#ff4a4a', dir / 8 * 6.283, dir / 8 * 6.283, f); if (!(a.w > 0)) bad.push(key + dir); n++; } }
  } catch (e) { bad.push(key + ': ' + e.message); }
  const ms = performance.now() - s; if (ms > 120) slow.push(`${key} ${ms | 0} ms`);
}
for (const b of Object.keys(BIOMES)) for (const k of ['rock', 'forest']) if (G.usesPixelDeco(b, k)) { G.decoArt(b, k, 2); n++; }
for (const r of ['iron', 'crystal', 'fuel']) { G.nodeArt(r, 1); n++; }
const { paintChunk } = await import('../client/pixel/terrain.js');
const s = performance.now(); paintChunk({ w: 32, h: 32, id: 0, biome: 'green', tiles: new Uint8Array(1024) }, 0, 0);
console.log('blok terénu', (performance.now() - s) | 0, 'ms');
console.log('spritů', n, 'za', ((performance.now() - t0) / 1000).toFixed(1), 's');
console.log('pomalé:', slow.join(', ') || '-'); console.log('chyby:', bad.join('\n') || '-');
