// Vykreslování: planetární mapy (terén, budovy, jednotky, mlha, světla, počasí) a vesmírná mapa; efekty a částice.
import { TILE, DEFS, TYPE_LIST, BIOMES, T, RACES, TPASS, RES, RES_COLORS } from '../shared/data.js';
import { S, camFor, defOf, isAlly, isEnemy, teamColor } from './state.js';
import { bakedUnit, unitSprite, FRAMES } from './sprites_units.js';
import { biomeAtlas, decoSprite, planetSprite, spaceBackground, asteroidSprite } from './sprites_world.js';
import { silhouette, newCanvas, hex, h2 } from './px.js';
import { Audio } from './audio.js';
import { buildingArt, turretArt, unitArt, decoArt, usesPixelDeco, nodeArt, chunkCanvas, terrainBudget, CHUNK, onSpritesReady, stageCount, stageArt, fireArt, ownStage, rubbleArt, corpseArt, planetStrip } from './pixel/game.js';
import { paveTile, creepBlob, flag, boomFrame, puff, BOOM_FRAMES } from './pixel/decor.js';

export const R = { cv: null, ctx: null, W: 0, H: 0, time: 0, parts: [], projs: [], decals: [], tracks: [], rings: [], lightCv: null, shadowCache: new WeakMap(), fogImg: null, spaceFog: null, shake: 0, snow: [], hover: null, minimapDirty: 0 };
S.ui = S.ui || { drag: null, placing: null, cmdMode: null, hoverId: 0, mouse: { x: -100, y: -100 } };

export function initRender(canvas) {
  onSpritesReady(() => { R.shadowCache = new WeakMap(); });
  R.cv = canvas; R.ctx = canvas.getContext('2d', { alpha: false });
  const rs = () => { R.W = canvas.width = window.innerWidth; R.H = canvas.height = window.innerHeight; R.lightCv = newCanvas(Math.ceil(R.W / 2), Math.ceil(R.H / 2)); };
  rs(); window.addEventListener('resize', rs);
  for (let i = 0; i < 160; i++) R.snow.push({ x: Math.random(), y: Math.random(), s: .4 + Math.random(), v: .05 + Math.random() * .12 });
}
export const toWorld = (sx, sy) => { const c = camFor(S.view); return { x: (sx - R.W / 2) / c.z + c.x, y: (sy - R.H / 2) / c.z + c.y }; };
export const toScreen = (x, y) => { const c = camFor(S.view); return { x: (x - c.x) * c.z + R.W / 2, y: (y - c.y) * c.z + R.H / 2 }; };
export function clampCam() {
  const c = camFor(S.view);
  if (S.view === -1) { c.z = Math.max(.12, Math.min(1.6, c.z)); c.x = Math.max(0, Math.min(S.space.W, c.x)); c.y = Math.max(0, Math.min(S.space.H, c.y)); }
  else { const p = S.planets[S.view]; c.z = Math.max(.35, Math.min(3.2, c.z)); c.x = Math.max(0, Math.min(p.w * TILE, c.x)); c.y = Math.max(0, Math.min(p.h * TILE, c.y)); }
}
const glowCache = new Map();
function glowSprite(rgb) { let c = glowCache.get(rgb); if (!c) { c = newCanvas(64, 64); const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowCache.set(rgb, c); } return c; }
function glow(ctx, x, y, r, rgb, a) { ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
const shadowOf = cv => { let s = R.shadowCache.get(cv); if (!s) { s = silhouette(cv, 'rgba(0,0,0,.45)'); R.shadowCache.set(cv, s); } return s; };
const dirIdx = a => (((Math.round(a / 6.2832 * 16)) % 16) + 16) % 16;
const teamOf = o => teamColor(o);

// ---------------------------------------------------------------- hlavní smyčka
export function frame(dt) {
  R.time += dt; const ctx = R.ctx; ctx.imageSmoothingEnabled = false; ctx.imageSmoothingQuality = 'high'; clampCam();
  processEvents(dt);
  if (S.view === -1) drawSpace(ctx, dt); else drawPlanet(ctx, dt);
  drawOverlayUI(ctx);
}

// ---------------------------------------------------------------- planeta
function drawPlanet(ctx, dt) {
  const p = S.planets[S.view], B = BIOMES[p.biome], c = camFor(S.view), z = c.z, atlas = biomeAtlas(p.biome);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, R.W, R.H);
  const sh = R.shake > 0.1 ? (Math.random() - .5) * R.shake : 0; R.shake *= .88;
  ctx.setTransform(z, 0, 0, z, R.W / 2 - c.x * z + sh, R.H / 2 - c.y * z + sh);
  const x0 = Math.max(0, Math.floor((c.x - R.W / 2 / z) / TILE) - 1), x1 = Math.min(p.w - 1, Math.ceil((c.x + R.W / 2 / z) / TILE) + 1), y0 = Math.max(0, Math.floor((c.y - R.H / 2 / z) / TILE) - 1), y1 = Math.min(p.h - 1, Math.ceil((c.y + R.H / 2 / z) / TILE) + 3);
  const tiles = p.tiles, vis = p.vis, fr = Math.floor(R.time * 3), draws = [];
  const lava = B.liquid === 'lava';
  // terén po blocích; než se blok vykreslí, použije se jednoduchá dlaždice
  terrainBudget(24);
  const CP = CHUNK * TILE;
  for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor(y1 / CHUNK); cy++) for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor(x1 / CHUNK); cx++) {
    const cv = chunkCanvas(p, cx, cy), w = Math.min(CHUNK, p.w - cx * CHUNK) * TILE, h = Math.min(CHUNK, p.h - cy * CHUNK) * TILE;
    if (cv) { ctx.drawImage(cv, 0, 0, w, h, cx * CP, cy * CP, w + .6, h + .6); continue; }
    for (let y = cy * CHUNK; y < Math.min(p.h, (cy + 1) * CHUNK); y++) for (let x = cx * CHUNK; x < Math.min(p.w, (cx + 1) * CHUNK); x++) { const t = tiles[y * p.w + x], row = t === T.ROUGH || t === T.ROCK ? 1 : t === T.SHALLOW ? 2 : t === T.DEEP ? 3 : 0; ctx.drawImage(atlas.cv, ((x * 7 + y * 13) & 3) * 32, row * 32, 32, 32, x * TILE, y * TILE, 33, 33); }
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * p.w + x, t = tiles[i]; if (!vis[i]) continue;
    if (t === T.FOREST || t === T.ROCK) draws.push({ y: y * TILE + TILE - ((x * 13 + y * 7) % 9), kind: 'deco', x: x * TILE + 16 + ((x * 11 + y * 5) % 13) - 6, tile: t, v: (x * 31 + y * 17) & 3, dim: vis[i] === 1 });
    if (t === T.FOREST && (x + y * 3) % 4 === 1) draws.push({ y: y * TILE + 8, kind: 'deco', x: x * TILE + 24 + ((y * 7) % 7), tile: t, v: (x * 3 + y) & 3, dim: vis[i] === 1 });
    if (t === T.FOREST && (x + y) % 2 === 0) draws.push({ y: y * TILE + 17, kind: 'deco', x: x * TILE + 2 + ((x * 5) % 9), tile: t, v: (x + y * 3) & 3, dim: vis[i] === 1 });
  }
  // lávové záře (aditivní)
  if (lava || B.liquid === 'acid') { ctx.globalCompositeOperation = 'lighter'; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * p.w + x; if (vis[i] && (tiles[i] === T.SHALLOW || tiles[i] === T.DEEP)) { const a = .05 + .05 * Math.sin(R.time * 2 + x * .7 + y * .5); ctx.fillStyle = lava ? `rgba(255,${90 + (tiles[i] === 3 ? 40 : 0)},10,${a})` : `rgba(120,255,40,${a * .7})`; ctx.fillRect(x * TILE - 6, y * TILE - 6, 44, 44); } } ctx.globalCompositeOperation = 'source-over'; }
  // sběr entit
  const inView = (x, y, m = 120) => x > c.x - R.W / 2 / z - m && x < c.x + R.W / 2 / z + m && y > c.y - R.H / 2 / z - m && y < c.y + R.H / 2 / z + m;
  const present = new Set();
  for (const e of S.ents.values()) { if (e.layer !== S.view) continue; present.add(e.id); if (!inView(e.rx, e.ry)) continue; stepEnt(e, dt); draws.push({ y: e.def.k === 'b' ? e.y + e.def.h * 16 : e.ry + (e.def.fly ? 30 : e.def.r * .5), kind: 'ent', e }); }
  for (const e of S.mem.values()) { if (e.layer !== S.view || present.has(e.id) || !inView(e.x, e.y)) continue; draws.push({ y: e.def.k === 'b' ? e.y + e.def.h * 16 : e.y, kind: 'ghost', e }); }
  drawBases(ctx, p, x0, y0, x1, y1);
  // stíny
  for (const d of draws) if (d.kind === 'ent') drawShadow(ctx, d.e);
  drawTracks(ctx, inView);
  for (const d of R.decals) if (d.layer === S.view && inView(d.x, d.y)) drawDecal(ctx, d);
  drawEvents(ctx);
  draws.sort((a, b) => a.y - b.y);
  const light = [];
  for (const d of draws) {
    if (d.kind === 'deco') { const kind = d.tile === T.FOREST ? 'forest' : 'rock'; ctx.globalAlpha = d.dim ? .7 : 1;
      if (usesPixelDeco(p.biome, kind)) { const a = decoArt(p.biome, kind, d.v); softShadow(ctx, d.x + a.w * .16, d.y - 1, a.w * .46, a.w * .17); ctx.imageSmoothingEnabled = z * a.k < 1; ctx.drawImage(a.cv, d.x - a.w / 2, d.y - a.h + 4, a.w, a.h); ctx.imageSmoothingEnabled = false; }
      else { const cv = decoSprite(p.biome, kind, d.v); ctx.drawImage(cv, d.x - cv.width / 2, d.y - cv.height + 6); }
      ctx.globalAlpha = 1; if (B.deco === 'glowcap' || B.deco === 'crystal') light.push([d.x, d.y - 20, 40, B.deco === 'crystal' ? '150,120,255' : '60,200,255', .35]); }
    else if (d.kind === 'ent') drawEnt(ctx, d.e, light); else drawGhost(ctx, d.e);
  }
  // projektily, částice
  drawFx(ctx, S.view, light);
  // mlha války
  drawFog(ctx, p);
  // atmosféra
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  { const sg = ctx.createLinearGradient(0, 0, R.W * .7, R.H); sg.addColorStop(0, 'rgba(255,236,190,.10)'); sg.addColorStop(.5, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(10,20,60,.1)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, R.W, R.H); }
  if (B.tint[3] > 0) { ctx.fillStyle = `rgba(${B.tint[0]},${B.tint[1]},${B.tint[2]},${B.tint[3]})`; ctx.fillRect(0, 0, R.W, R.H); }
  if (B.dark) drawDarkness(ctx, light, c, z, .62); else if (lava) drawDarkness(ctx, light, c, z, .22);
  weather(ctx, p, B, dt);
  // vignette
  const g = ctx.createRadialGradient(R.W / 2, R.H / 2, R.H * .45, R.W / 2, R.H / 2, R.H * .95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.24)'); ctx.fillStyle = g; ctx.fillRect(0, 0, R.W, R.H);
}
// dlážděné základny kolem budov a sliz kolem úlů
function drawBases(ctx, p, x0, y0, x1, y1) {
  const paved = new Map(), creep = new Set();
  const add = e => {
    if (e.layer !== S.view || e.def.k !== 'b') return;
    const d = e.def, tx = Math.round(e.x / TILE - d.w / 2), ty = Math.round(e.y / TILE - d.h / 2), m = d.race === 'xeno' ? 2 : 1;
    if (tx > x1 + 4 || ty > y1 + 4 || tx + d.w < x0 - 4 || ty + d.h < y0 - 4) return;
    for (let y = ty - m; y < ty + d.h + m; y++) for (let x = tx - m; x < tx + d.w + m; x++) {
      if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue;
      const i = y * p.w + x, t = p.tiles[i]; if (!p.vis[i] || t === T.SHALLOW || t === T.DEEP || t === T.FOREST || t === T.ROCK) continue;
      if (d.race === 'xeno') creep.add(i); else paved.set(i, d.race);
    }
  };
  for (const e of S.ents.values()) add(e);
  for (const e of S.mem.values()) if (!S.ents.has(e.id)) add(e);
  for (const i of creep) { const x = i % p.w, y = (i / p.w) | 0; ctx.drawImage(creepBlob((x * 7 + y * 13) % 29 === 1 ? 1 : 2 + (x * 3 + y * 5) % 6), x * TILE - 20 + ((x * 29 + y * 11) % 25) - 12, y * TILE - 12 + ((y * 23 + x * 7) % 19) - 9); }
  for (const [i, race] of paved) {
    const x = i % p.w, y = (i / p.w) | 0;
    const edges = (paved.has(i - p.w) ? 0 : 1) | (paved.has(i + 1) ? 0 : 2) | (paved.has(i + p.w) ? 0 : 4) | (paved.has(i - 1) ? 0 : 8);
    ctx.drawImage(paveTile(race, x & 3, y & 3, edges), x * TILE, y * TILE, TILE + .5, TILE + .5);
  }
}
function drawDarkness(ctx, light, c, z, a) {
  const lc = R.lightCv, l = lc.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, lc.width, lc.height); l.fillStyle = `rgba(4,8,22,${a})`; l.fillRect(0, 0, lc.width, lc.height); l.globalCompositeOperation = 'destination-out';
  const hole = glowSprite('0,0,0'), ls = light.length > 70 ? light.filter((_, i) => i % Math.ceil(light.length / 70) === 0) : light, vis = [];
  for (const L_ of ls) { const [x, y, r, col, k] = L_, sx = (x - c.x) * z + R.W / 2, sy = (y - c.y) * z + R.H / 2, rr = r * z * 2.2; if (sx + rr < 0 || sy + rr < 0 || sx - rr > R.W || sy - rr > R.H) continue; vis.push([sx, sy, r, col, k]); l.globalAlpha = Math.min(1, k * 1.8); l.drawImage(hole, sx * .5 - rr * .5, sy * .5 - rr * .5, rr, rr); }
  l.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(lc, 0, 0, R.W, R.H); ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'lighter';
  for (const [sx, sy, r, col, k] of vis) { const rr = r * z * 1.3; glow(ctx, sx, sy, rr, col, k * .35); }
  ctx.globalCompositeOperation = 'source-over';
}
function weather(ctx, p, B, dt) {
  if (B.storm === 'snow' || (B.storm === 'sand' && p.storm)) {
    const sand = B.storm === 'sand';
    if (sand) { ctx.fillStyle = `rgba(210,160,80,${.22 + Math.sin(R.time) * .04})`; ctx.fillRect(0, 0, R.W, R.H); }
    ctx.fillStyle = sand ? 'rgba(240,200,120,.55)' : 'rgba(255,255,255,.8)';
    for (const f of R.snow) { f.x += (sand ? .9 : .02) * dt * (1 + f.s); f.y += (sand ? .05 : f.v) * dt * 4; if (f.x > 1) f.x = 0; if (f.y > 1) { f.y = 0; f.x = Math.random(); } const sx = f.x * R.W, sy = f.y * R.H; if (sand) ctx.fillRect(sx, sy, 14 * f.s, 1.2); else ctx.fillRect(sx, sy, f.s * 2, f.s * 2); }
  } else if (B.id === undefined && (p.biome === 'green' || p.biome === 'jungle' || p.biome === 'ocean')) { // stíny mraků
    ctx.fillStyle = 'rgba(0,10,30,.07)'; for (let i = 0; i < 4; i++) { const x = ((R.time * 14 + i * 520) % (R.W + 600)) - 300, y = (i * 233 + Math.sin(R.time * .1 + i) * 40) % R.H; ctx.beginPath(); ctx.ellipse(x, y, 280, 120, .3, 0, 6.3); ctx.fill(); }
  }
}
function drawFog(ctx, p) {
  if (!p.fogCanvas) { p.fogCanvas = newCanvas(p.w, p.h); p.fogImg = p.fogCanvas.getContext('2d').createImageData(p.w, p.h); p.fogDirtyOwn = true; }
  if (S.fogDirty || p.fogDirtyOwn) { const d = p.fogImg.data; for (let i = 0; i < p.vis.length; i++) { const v = p.vis[i]; d[i * 4] = 2; d[i * 4 + 1] = 4; d[i * 4 + 2] = 10; d[i * 4 + 3] = v === 2 ? 0 : v === 1 ? 105 : 245; } p.fogCanvas.getContext('2d').putImageData(p.fogImg, 0, 0); p.fogDirtyOwn = false; }
  const c = camFor(S.view), hw = R.W / 2 / c.z, hh = R.H / 2 / c.z, fx0 = Math.max(0, Math.floor((c.x - hw) / TILE) - 1), fy0 = Math.max(0, Math.floor((c.y - hh) / TILE) - 1), fx1 = Math.min(p.w, Math.ceil((c.x + hw) / TILE) + 2), fy1 = Math.min(p.h, Math.ceil((c.y + hh) / TILE) + 2);
  if (fx1 > fx0 && fy1 > fy0) { ctx.imageSmoothingEnabled = true; ctx.drawImage(p.fogCanvas, fx0, fy0, fx1 - fx0, fy1 - fy0, fx0 * TILE, fy0 * TILE, (fx1 - fx0) * TILE, (fy1 - fy0) * TILE); ctx.imageSmoothingEnabled = false; }
}
// ---------------------------------------------------------------- entity
function stepEnt(e, dt) {
  const k = Math.min(1, dt * 12), d = Math.hypot(e.x - e.rx, e.y - e.ry);
  if (d > 220) { e.rx = e.x; e.ry = e.y; } else { e.rx += (e.x - e.rx) * k; e.ry += (e.y - e.ry) * k; }
  let da = ((e.face - e.rface + 9.4248) % 6.2832) - 3.1416; e.rface += da * Math.min(1, dt * 14);
  let dt2 = ((e.tf - (e.rtf || 0) + 9.4248) % 6.2832) - 3.1416; e.rtf = (e.rtf || 0) + dt2 * Math.min(1, dt * 16);
  if (e.fl & 1) e.anim += dt * (e.def.k === 'u' ? 8 : 0); else if (e.def.k === 'u') e.anim += 0;
  // trosky/kouř z poškození
  const hpf = e.hp / e.def.hp;
  if ((e.def.k === 'b' || e.def.k === 's') && hpf < .55 && Math.random() < dt * (e.def.k === 'b' ? 5 : 3) * (1.2 - hpf)) { const w = e.def.k === 'b' ? e.def.w * 12 : (e.def.size || 40) * .3; part({ layer: e.layer, x: e.rx + (Math.random() - .5) * w * 2, y: e.ry + (Math.random() - .5) * w - (e.def.k === 'b' ? 12 : 0), vx: (Math.random() - .5) * 8, vy: -16 - Math.random() * 12, life: 1.4, max: 1.4, type: hpf < .3 ? 'fire' : 'smoke', size: 7 + Math.random() * 6 }); }
  else if (e.def.k === 'u' && hpf < .35 && Math.random() < dt * 2) part({ layer: e.layer, x: e.rx, y: e.ry - 4, vx: 0, vy: -14, life: .9, max: .9, type: 'smoke', size: 4 });
  if (e.def.k === 'b' && !(e.fl & 4) && e.ex && e.ex.q && e.ex.q.length && Math.random() < dt * 2 && (e.def.role === 'factory' || e.def.role === 'hq')) part({ layer: e.layer, x: e.x + e.def.w * 8, y: e.y - e.def.h * 16 - 8, vx: 4, vy: -14, life: 2, max: 2, type: 'smoke', size: 5, c: 'rgba(210,210,215' });
}
function softShadow(ctx, x, y, rx, ry, a = .34) { ctx.fillStyle = `rgba(6,10,18,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.3); ctx.fill(); }
const artOf = e => {
  const d = e.def, moving = e.fl & 1 || (d.fly && d.k === 'u'), firing = e.fl & 2;
  const rate = d.role === 'walker' ? 6 : 13;
  const anim = firing ? { s: 'fire', i: Math.floor(R.time * 9 + e.id) } : moving ? { s: 'walk', i: Math.floor(R.time * rate + e.id) } : { s: 'idle', i: 0 };
  return unitArt(TYPE_LIST[e.ti], teamOf(e.owner), firing ? e.rtf : e.rface, e.rtf || 0, anim);
};
const groundY = e => e.ry + e.def.r * .4;
function drawShadow(ctx, e) {
  const d = e.def;
  if (d.k === 'b') { const w = d.w * TILE, bottom = e.y + d.h * 16; softShadow(ctx, e.x + w * .16, bottom - d.h * 13, w * .62, d.h * 14, .3); ctx.strokeStyle = teamOf(e.owner); ctx.globalAlpha = .55; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, bottom - d.h * 8, w * .6, d.h * 11, 0, 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1; return; }
  if (d.k === 'n' || S.view === -1) return;
  if (d.k === 's') { softShadow(ctx, e.rx + 14, e.ry + 22, d.size * .35, d.size * .16); return; }
  const a = artOf(e);
  if (d.fly) softShadow(ctx, e.rx + 12, groundY(e) + 8, a.w * .3, a.w * .13, .3);
  else softShadow(ctx, e.rx + a.w * .1, groundY(e), Math.max(7, a.w * .38), Math.max(3, a.w * .15));
}
function drawEnt(ctx, e, light) {
  const d = e.def;
  if (d.k === 'n') { const a = nodeArt(d.res, e.id & 3, e.ex?.[0]), sc = a.image ? 1 : .55 + .45 * Math.min(1, (e.ex?.[0] || 0) / 600); ctx.imageSmoothingEnabled = camFor(S.view).z * a.k * sc < 1; ctx.drawImage(a.cv, e.x - a.w * sc / 2, e.y - a.h * sc + 14, a.w * sc, a.h * sc); ctx.imageSmoothingEnabled = false; if (d.res === 'fuel' && Math.random() < .08) part({ layer: e.layer, x: e.x, y: e.y - 2, vx: 0, vy: -16, life: 1.5, max: 1.5, type: 'smoke', size: 5, c: 'rgba(160,230,70' }); if (d.res === 'crystal') light.push([e.x, e.y - 8, 30, '90,200,255', .3]); return; }
  if (d.k === 'b') return drawBuilding(ctx, e, light, false);
  const key = TYPE_LIST[e.ti], team = teamOf(e.owner);
  const sel = S.sel.includes(e.id);
  if (sel || S.ui.hoverId === e.id) drawRing(ctx, e, sel);
  const fy = d.fly && d.k === 'u' ? -18 : 0;
  if (d.k === 's') { // loď na povrchu (přistání / vzlet)
    const tr = e.fl & 128; let sc = 1, yo = 0; if (tr) { sc = 1 + Math.sin(R.time * 3) * .02; yo = -20 - Math.abs(Math.sin(R.time * 2)) * 8; }
    const cv = bakedUnit(key, team, 'body', 12, 0); ctx.save(); ctx.translate(e.rx, e.ry + yo); ctx.scale(.62, .62); ctx.drawImage(cv, -cv.width / 2, -cv.height / 2); ctx.restore();
    if (tr) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, e.rx, e.ry + 10, 70, '255,160,70', .6); ctx.globalCompositeOperation = 'source-over'; }
    barOf(ctx, e, e.rx, e.ry - 30, 40); if (e.ex && e.ex.cg) cargoPips(ctx, e); light.push([e.rx, e.ry, 60, '255,200,120', .3]); return;
  }
  const a = artOf(e), gy = groundY(e) + fy;
  // barevný kroužek majitele pod nohama
  if (!d.fly) { ctx.strokeStyle = team; ctx.globalAlpha = .55; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(e.rx, groundY(e), d.r * .85, d.r * .45, 0, 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1; }
  ctx.imageSmoothingEnabled = camFor(S.view).z * a.k < 1;
  if (a.image) drawMoving(ctx, e, a, gy); else ctx.drawImage(a.cv, e.rx + a.ox, gy + a.oy, a.w, a.h);
  ctx.imageSmoothingEnabled = false;
  if (e.fl & 16) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,220,100,.25)'; ctx.beginPath(); ctx.arc(e.rx, e.ry, d.r + 4, 0, 6.3); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  if (d.fly && d.k === 'u') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,200,255,.35)'; ctx.beginPath(); ctx.arc(e.rx - Math.cos(e.rface) * 12, e.ry - Math.sin(e.rface) * 12 + fy, 3, 0, 6.3); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  if (e.fl & 2) { const a = e.rtf, mx = e.rx + Math.cos(a) * (d.r + 8), my = e.ry + Math.sin(a) * (d.r + 8) + fy; light.push([mx, my, 40, '255,190,90', .4]); ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, 14, '255,180,80', .95); if (Math.random() < .6) { ctx.strokeStyle = 'rgba(255,236,170,.95)'; ctx.lineWidth = 2; ctx.beginPath(); for (const [da, len] of [[0, 13], [.8, 6], [-.8, 6]]) { ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(a + da) * len, my + Math.sin(a + da) * len); } ctx.stroke(); ctx.lineWidth = 1; } ctx.globalCompositeOperation = 'source-over'; }
  if (e.fl & 32 && e.ex) { ctx.fillStyle = RES_COLORS[RES.indexOf(e.ex.ct)] || '#fff'; ctx.fillRect(e.rx - 3, e.ry - d.r - 8, 6, 5); ctx.strokeStyle = '#000'; ctx.strokeRect(e.rx - 3, e.ry - d.r - 8, 6, 5); }
  if (e.fl & 64 && Math.random() < .2) part({ layer: e.layer, x: e.rx + Math.cos(e.rface) * 14, y: e.ry + Math.sin(e.rface) * 14, vx: (Math.random() - .5) * 40, vy: -20 - Math.random() * 20, life: .4, max: .4, type: 'spark', size: 2 });
  if (e.fl & 1 && !d.fly && Math.random() < .15 && d.r > 14) part({ layer: e.layer, x: e.rx - Math.cos(e.rface) * d.r * .8, y: e.ry - Math.sin(e.rface) * d.r * .8 + 4, vx: 0, vy: -4, life: .8, max: .8, type: 'dust', size: 5 });
  if (e.hp < d.hp || sel) barOf(ctx, e, e.rx, Math.min(e.ry - d.r - 10 + fy, gy + a.oy - 5), Math.max(20, d.r * 2));
  const rank = (e.fl >> 8) & 3; if (rank) drawRank(ctx, e.rx, Math.min(e.ry - d.r - 14 + fy, gy + a.oy - 9), rank);
  if (e.fl & 1 && !d.fly && d.race !== 'xeno' && (d.art === 'tracked' || d.role === 'scout' && d.race === 'terran') && (!e.trackAt || Math.hypot(e.rx - e.trackAt[0], e.ry - e.trackAt[1]) > 7)) {
    e.trackAt = [e.rx, e.ry]; R.tracks.push({ layer: e.layer, x: e.rx, y: groundY(e) - 2, a: e.rface, w: d.r * .55, t: R.time }); if (R.tracks.length > 900) R.tracks.splice(0, 100);
  }
}
// chůze, jízda, let a zpětný ráz dopočítané z jediného obrázku
function drawMoving(ctx, e, a, gy) {
  const d = e.def, moving = e.fl & 1, style = d.art, t = R.time * 11 + e.id;
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1;
  if (a.animated) { ctx.drawImage(a.cv, e.rx + a.ox, gy + a.oy, a.w, a.h); return; } // má vlastní snímky
  if (d.fly) { dy = Math.sin(R.time * 3 + e.id) * 2.2; rot = Math.sin(R.time * 2 + e.id) * .04; if (d.race === 'xeno') sy = 1 + Math.sin(t) * .09; }
  else if (moving) {
    if (d.race === 'xeno') { sx = 1 + Math.sin(t * 1.4) * .07; sy = 1 - Math.sin(t * 1.4) * .07; dy = -Math.abs(Math.sin(t * .7)) * 1.4; }
    else if (style === 'tracked' || d.role === 'scout' && d.race === 'terran') dy = Math.sin(t * 2.4) * .6;
    else { const step = d.role === 'walker' ? t * .55 : t; dy = -Math.abs(Math.sin(step)) * (d.role === 'walker' ? 4 : 2.6); rot = Math.sin(step) * (d.role === 'walker' ? .05 : .09); }
  } else if (d.race === 'xeno') sy = 1 + Math.sin(R.time * 2.5 + e.id) * .025; // dýchání
  if (e.fl & 2) { const kick = Math.max(0, Math.sin(R.time * 24 + e.id)), back = Math.cos(e.rtf) < 0 ? 1 : -1; if (d.w && d.w.ty === 'melee') { dx -= back * kick * 5; rot -= back * kick * .12; } else { dx += back * kick * 2.4; rot += back * kick * .04; } }
  ctx.save(); ctx.translate(e.rx + dx, gy + dy); ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(a.cv, a.ox, a.oy, a.w, a.h); ctx.restore();
}
function drawRank(ctx, x, y, rank) {
  ctx.fillStyle = '#ffd23c'; ctx.strokeStyle = '#3a2400'; ctx.lineWidth = .8;
  for (let n = 0; n < rank; n++) {
    const cx = x + (n - (rank - 1) / 2) * 8; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -1.5708 + i * .62832, r = i % 2 ? 1.8 : 4.2; ctx.lineTo(cx + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.lineWidth = 1;
}
function drawTracks(ctx, inView) {
  ctx.fillStyle = '#14100c';
  for (const m of R.tracks) {
    const age = R.time - m.t; if (m.layer !== S.view || age > 18 || !inView(m.x, m.y)) continue;
    const nx = -Math.sin(m.a), ny = Math.cos(m.a) * .6; ctx.globalAlpha = .34 * Math.min(1, (18 - age) / 6);
    for (const side of [-1, 1]) { ctx.save(); ctx.translate(m.x + nx * m.w * side, m.y + ny * m.w * side); ctx.rotate(m.a); ctx.fillRect(-4, -1.5, 6, 3); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
}
// zásobovací bedny a varování před meteority
function drawEvents(ctx) {
  for (const [, l, x, y] of S.snap?.cr || []) {
    if (l !== S.view) continue;
    const pulse = .5 + .5 * Math.sin(R.time * 4);
    const beam = ctx.createLinearGradient(0, y - 120, 0, y); beam.addColorStop(0, 'rgba(255,220,90,0)'); beam.addColorStop(1, `rgba(255,220,90,${.3 + .25 * pulse})`);
    ctx.fillStyle = beam; ctx.fillRect(x - 7, y - 120, 14, 118);
    softShadow(ctx, x + 3, y + 7, 17, 7, .4);
    ctx.fillStyle = '#2a2418'; ctx.fillRect(x - 13, y - 14, 26, 21);
    ctx.fillStyle = '#a8762c'; ctx.fillRect(x - 11, y - 12, 22, 17); ctx.fillStyle = '#d7a548'; ctx.fillRect(x - 11, y - 12, 22, 5);
    ctx.fillStyle = '#3c4250'; ctx.fillRect(x - 11, y - 4, 22, 3); ctx.fillRect(x - 2, y - 12, 4, 17);
    ctx.fillStyle = pulse > .5 ? '#fff4b0' : '#ffb020'; ctx.fillRect(x - 2, y - 17, 4, 4);
    ctx.strokeStyle = `rgba(255,220,90,${1 - (R.time % 1)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + 2, 18 + (R.time % 1) * 22, 9 + (R.time % 1) * 11, 0, 0, 6.3); ctx.stroke(); ctx.lineWidth = 1;
  }
  for (const [l, x, y, r, left] of S.snap?.mt || []) {
    if (l !== S.view) continue;
    ctx.fillStyle = `rgba(255,60,30,${.1 + .08 * Math.sin(R.time * 10)})`; ctx.strokeStyle = 'rgba(255,90,50,.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.setLineDash([14, 10]); ctx.lineDashOffset = -R.time * 30; ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    if (left > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☄ ' + Math.ceil(left / 20), x, y); ctx.textAlign = 'start'; }
  }
}
function barOf(ctx, e, x, y, w) {
  const d = e.def, f = Math.max(0, e.hp / d.hp); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, (d.sh ? 6 : 4)); ctx.fillStyle = isAlly(e.owner) ? (f > .5 ? '#3ddc5a' : f > .25 ? '#e8c43a' : '#e84a3a') : '#e84a3a'; ctx.fillRect(x - w / 2, y, w * f, 3);
  if (d.sh) { ctx.fillStyle = '#4ab4ff'; ctx.fillRect(x - w / 2, y + 3, w * Math.min(1, e.sh / d.sh), 2); }
}
function cargoPips(ctx, e) { e.ex.cg.forEach((c, i) => { ctx.fillStyle = '#7ad0ff'; ctx.fillRect(e.rx - 18 + i * 4, e.ry + 34, 3, 4); }); }
function drawRing(ctx, e, sel) {
  const d = e.def, r = d.k === 'b' ? Math.max(d.w, d.h) * 17 : (d.k === 's' ? 40 : d.r + 5); ctx.strokeStyle = sel ? (isAlly(e.owner) ? '#5dff8a' : '#ff5a5a') : 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6; ctx.beginPath();
  if (d.k === 'b') ctx.rect(e.x - d.w * 16 - 2, e.y - d.h * 16 - 2 - 0, d.w * 32 + 4, d.h * 32 + 4); else ctx.ellipse(e.rx, e.ry + 3, r, r * .6, 0, 0, 6.3); ctx.stroke(); ctx.lineWidth = 1;
}
// ---------- poškozené a hořící budovy ----------
const damagedCache = new WeakMap();
const noise01 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// očazená budova s dírami a prasklinami; level 1 = poškozená, 2 = těžce
function damagedImage(src, level) {
  let per = damagedCache.get(src); if (!per) damagedCache.set(src, per = []);
  if (per[level]) return per[level];
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(30,18,10,${level === 1 ? .16 : .34})`; g.fillRect(0, 0, W, H);
  for (let i = 0; i < level * 5; i++) { // spáleniny
    const x = W * (.12 + noise01(i, 1) * .76), y = H * (.2 + noise01(i, 2) * .68), r = W * (.05 + noise01(i, 3) * .08);
    const burn = g.createRadialGradient(x, y, 0, x, y, r); burn.addColorStop(0, 'rgba(8,5,3,.85)'); burn.addColorStop(1, 'rgba(8,5,3,0)');
    g.fillStyle = burn; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgba(10,6,4,.85)'; g.lineWidth = Math.max(1, W / 110);
  for (let i = 0; i < level * 3; i++) { // praskliny
    let x = W * (.2 + noise01(i, 4) * .6), y = H * (.25 + noise01(i, 5) * .5); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (noise01(i, k + 6) - .5) * W * .13; y += H * .02 + noise01(i, k + 11) * H * .05; g.lineTo(x, y); }
    g.stroke();
  }
  if (level === 2) { // ulámané kusy nahoře
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 4; i++) { const x = W * (.15 + noise01(i, 20) * .7), y = H * (.04 + noise01(i, 21) * .26), r = W * (.05 + noise01(i, 22) * .06); g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, q = r * (.6 + noise01(i, k + 23) * .8); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  }
  return per[level] = cv;
}
const damageOf = e => { const f = e.hp / e.def.hp; return (e.fl & 4) || f >= .66 ? 0 : f >= .33 ? 1 : 2; };
function drawFires(ctx, e, s, bottom, level, light) {
  const spots = level === 1 ? 2 : 4;
  for (let i = 0; i < spots; i++) {
    const im = fireArt(level === 1 ? i % 2 : (i + 1) % 4); if (!im) return;
    const x = e.x + (noise01(e.id, i) - .5) * s.w * .6, y = bottom - s.h * (.14 + noise01(e.id, i + 9) * .5);
    const beat = Math.floor(R.time * 9 + i * 1.7), w = Math.max(14, s.w * (level === 1 ? .15 : .2)) * (1 + Math.sin(R.time * 11 + i * 2) * .08), h = w * im.height / im.width * (1 + (beat % 3) * .05);
    ctx.save(); ctx.translate(x, y); if (beat & 1) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, -w / 2, -h * .92, w, h); ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 4, w * .8, '255,140,40', .22 + .1 * Math.sin(R.time * 13 + i)); ctx.globalCompositeOperation = 'source-over';
    if (Math.random() < .035 * level) part({ layer: e.layer, x, y: y - h * .8, vx: 6 + Math.random() * 8, vy: -20 - Math.random() * 10, life: 2.4, max: 2.4, type: 'puff', size: 6 + level * 2, v: Math.random() * 4 | 0 });
  }
  light.push([e.x, e.y, 60 + level * 25, '255,140,50', .35]);
}

function drawBuilding(ctx, e, light, ghost) {
  const d = e.def, key = TYPE_LIST[e.ti], team = teamOf(e.owner), s = buildingArt(key, team), bottom = e.y + d.h * 16 + 3, x = e.x - s.w / 2, y = bottom - s.h;
  const building = e.fl & 4, prog = e.ex?.pr ?? 1;
  if (!ghost && (S.sel.includes(e.id) || S.ui.hoverId === e.id)) drawRing(ctx, e, S.sel.includes(e.id));
  ctx.save(); if (ghost) ctx.globalAlpha = .6; ctx.imageSmoothingEnabled = camFor(S.view).z * s.k < 1;
  const stages = stageCount(d.race), rise = .72, site = building && s.image && stageArt(d.race, 0, 1);
  const mine = building && s.image && ownStage(key, prog, s.w);
  if (mine) {
    ctx.imageSmoothingEnabled = true; ctx.drawImage(mine.cv, e.x - mine.w / 2, bottom - mine.h, mine.w, mine.h);
    if (Math.random() < .25) part({ layer: e.layer, x: e.x + (Math.random() - .5) * mine.w * .8, y: bottom - Math.random() * mine.h, vx: (Math.random() - .5) * 50, vy: -20, life: .35, max: .35, type: 'spark', size: 2, c: '150,200,255' });
  } else if (site) {
    const i = Math.min(stages - 1, Math.floor(prog / rise * stages)), st = stageArt(d.race, i, Math.round(d.w * 32 * 1.15));
    ctx.imageSmoothingEnabled = true; ctx.drawImage(st.cv, e.x - st.w / 2, bottom - st.h, st.w, st.h);
    const grow = (prog - rise) / (1 - rise);
    if (grow > 0) { const vis = Math.max(2, Math.floor(s.cv.height * grow)); ctx.drawImage(s.cv, 0, s.cv.height - vis, s.cv.width, vis, x, bottom - vis * s.k, s.w, vis * s.k); }
    if (Math.random() < .25) part({ layer: e.layer, x: e.x + (Math.random() - .5) * st.w * .8, y: bottom - Math.random() * st.h, vx: (Math.random() - .5) * 50, vy: -20, life: .35, max: .35, type: 'spark', size: 2, c: d.race === 'xeno' ? '170,255,80' : undefined });
  } else if (building) {
    if (d.auto) { const sc = .35 + .65 * prog; ctx.drawImage(s.cv, e.x - s.w * sc / 2, bottom - s.h * sc, s.w * sc, s.h * sc); }
    else {
      const vis = Math.max(2, Math.floor(s.cv.height * prog)), top = bottom - vis * s.k;
      ctx.drawImage(s.cv, 0, s.cv.height - vis, s.cv.width, vis, x, top, s.w, vis * s.k);
      ctx.strokeStyle = 'rgba(255,180,60,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, bottom); ctx.lineTo(x, top); ctx.lineTo(x + s.w, top); ctx.lineTo(x + s.w, bottom); ctx.stroke();
      if (Math.random() < .3) part({ layer: e.layer, x: e.x + (Math.random() - .5) * s.w, y: top, vx: (Math.random() - .5) * 60, vy: -20, life: .35, max: .35, type: 'spark', size: 2 });
    }
  } else {
    const hurt = ghost ? 0 : damageOf(e), cv = hurt ? damagedImage(s.cv, hurt) : s.cv;
    if (s.face && Math.cos(e.rtf || 0) * s.face < -0.1) { ctx.translate(e.x, 0); ctx.scale(-1, 1); ctx.drawImage(cv, -s.w / 2, y, s.w, s.h); }
    else ctx.drawImage(cv, x, y, s.w, s.h);
  }
  if (!building && !ghost) {
    if (!s.image && d.role === 'hq' && d.race !== 'xeno') for (const side of [-1, 1]) { const cv = flag(team, Math.floor(R.time * 6 + e.id + side) & 3); ctx.drawImage(cv, e.x + side * (d.w * 16 + 4) - 4, bottom - 54); }
    for (const [vx, vy] of s.vents) if (Math.random() < .07) part({ layer: e.layer, x: x + vx, y: y + vy - 3, vx: 5 + Math.random() * 6, vy: -17 - Math.random() * 7, life: 2.6, max: 2.6, type: 'puff', size: 6, light: 1, v: Math.random() * 4 | 0 });
  }
  const gunY = bottom - s.topY;
  if (s.turret && !building) { const t = turretArt(key, team, e.rtf || 0), k = .62, sink = d.race === 'terran' ? 14 : 8; ctx.drawImage(t.cv, e.x - t.ax * k, gunY - (t.ay - sink) * k, t.cv.width * k, t.cv.height * k); }
  ctx.restore();
  if (!ghost && damageOf(e)) drawFires(ctx, e, s, bottom, damageOf(e), light);
  if (!building && !ghost) {
    const style = RACES[d.race].style, tc = hex(team), rgbT = `${tc[0]},${tc[1]},${tc[2]}`;
    const prod = e.ex && e.ex.q && e.ex.q.length, blink = Math.sin(R.time * 6) > 0;
    if (d.race === 'xeno' && (prod || d.role === 'power') && Math.random() < .05) part({ layer: e.layer, x: e.x + (Math.random() - .5) * s.w * .4, y: y + s.h * .25, vx: 3, vy: -14, life: 2, max: 2, type: 'smoke', size: 5, c: 'rgba(150,230,60' });
    if (prod) { light.push([e.x, e.y, 70, style === 'organic' ? '200,120,255' : '255,190,90', .4]); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = blink ? 'rgba(255,220,100,.9)' : 'rgba(255,120,40,.5)'; ctx.fillRect(x + 6, y + s.h * .35, 4, 4); ctx.globalCompositeOperation = 'source-over'; }
    if (d.role === 'power' || d.role === 'orbital' || d.role === 'hq') { light.push([e.x, e.y - 10, 90, rgbT, .35]); ctx.globalCompositeOperation = 'lighter'; glow(ctx, e.x, y + s.h * .3, 26, rgbT, .16 + .07 * Math.sin(R.time * 4 + e.id)); ctx.globalCompositeOperation = 'source-over'; }
    if (e.fl & 2) { const a = e.rtf, mx = e.x + Math.cos(a) * 24, my = gunY - 6 + Math.sin(a) * 15; ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, 14, '255,200,110', .95); ctx.globalCompositeOperation = 'source-over'; }
  }
  if (e.hp < d.hp || S.sel.includes(e.id) || building) { const w = d.w * 28, f = e.hp / d.hp, yb = y - 6; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(e.x - w / 2 - 1, yb - 1, w + 2, 5); ctx.fillStyle = building ? '#ffb83a' : isAlly(e.owner) ? (f > .5 ? '#3ddc5a' : f > .25 ? '#e8c43a' : '#e84a3a') : '#e84a3a'; ctx.fillRect(e.x - w / 2, yb, w * (building ? prog : f), 3); }
}
function drawGhost(ctx, e) { if (e.def.k === 'b') drawBuilding(ctx, e, [], true); else if (e.def.k === 'n') { const a = nodeArt(e.def.res, e.id & 3, e.ex?.[0]); ctx.globalAlpha = .75; ctx.drawImage(a.cv, e.x - a.w * .3, e.y - a.h * .6 + 14, a.w * .6, a.h * .6); ctx.globalAlpha = 1; } }

// ---------------------------------------------------------------- vesmír
function drawSpace(ctx, dt) {
  const c = camFor(-1), z = c.z, bg = spaceBackground();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, R.W, R.H);
  // nebula (parallax)
  const nz = 2.6 + z * .5; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = .9; const nw = 512 * nz, ox = (-c.x * .05 * z) % nw, oy = (-c.y * .05 * z) % nw;
  for (let x = ox - nw; x < R.W; x += nw) for (let y = oy - nw; y < R.H; y += nw) ctx.drawImage(bg.neb, x, y, nw, nw); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
  [[.06, 1.4], [.14, 1.1], [.3, 1]].forEach(([par, sc], i) => { const w = 512 * sc, ox = (-c.x * par * z) % w, oy = (-c.y * par * z) % w; for (let x = ox - w; x < R.W; x += w) for (let y = oy - w; y < R.H; y += w) ctx.drawImage(bg.stars[i], x, y, w, w); });
  for (let i = 0; i < 7; i++) { const gx = (h2(i, 1, 5) * 3000 - c.x * .03 * z) % (R.W + 200), gy = (h2(i, 2, 5) * 2000 - c.y * .03 * z) % (R.H + 200); ctx.globalAlpha = .55; ctx.drawImage(bg.gal, Math.abs(gx), Math.abs(gy), 40 + h2(i, 3) * 40, 25 + h2(i, 4) * 20); ctx.globalAlpha = 1; }
  const sh = R.shake > 0.1 ? (Math.random() - .5) * R.shake : 0; R.shake *= .9;
  ctx.setTransform(z, 0, 0, z, R.W / 2 - c.x * z + sh, R.H / 2 - c.y * z + sh);
  ctx.strokeStyle = 'rgba(90,140,255,.12)'; ctx.lineWidth = 2 / z; ctx.strokeRect(0, 0, S.space.W, S.space.H);
  // asteroidy
  for (let i = 0; i < S.space.rocks.length; i++) { const a = S.space.rocks[i], cv = asteroidSprite(i & 3), r = a.a + R.time * a.v; ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(r); ctx.scale(a.s / 20, a.s / 20); ctx.drawImage(cv, -20, -20); ctx.restore(); }
  drawSpaceFog(ctx);
  for (const p of S.planets) drawSpacePlanet(ctx, p, z);
  // lodě
  const arr = []; for (const e of S.ents.values()) if (e.layer === -1) { stepEnt(e, dt); arr.push(e); }
  arr.sort((a, b) => a.def.r - b.def.r);
  const light = [];
  for (const e of arr) drawShip(ctx, e, z);
  drawFx(ctx, -1, light);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const p of S.planets) { const s = toScreen(p.x, p.y), own = S.snap?.planetsOwned[p.id] || []; ctx.font = '600 13px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(p.name, s.x + 1, s.y + p.r * z + 22); ctx.fillStyle = '#dfe9ff'; ctx.fillText(p.name, s.x, s.y + p.r * z + 21); own.forEach((o, i) => { ctx.fillStyle = teamOf(o); ctx.fillRect(s.x - own.length * 6 + i * 12, s.y + p.r * z + 28, 10, 5); }); }
  const g = ctx.createRadialGradient(R.W / 2, R.H / 2, R.H * .5, R.W / 2, R.H / 2, R.H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, R.W, R.H);
}
function drawSpacePlanet(ctx, p, z) {
  const sp = planetSprite(p.biome, p.seed % 97), B = BIOMES[p.biome], R_ = p.r;
  // atmosférická záře
  const g = ctx.createRadialGradient(p.x, p.y, R_ * .9, p.x, p.y, R_ * 1.35); const a = hex(B.atm); g.addColorStop(0, `rgba(${a[0]},${a[1]},${a[2]},.35)`); g.addColorStop(1, `rgba(${a[0]},${a[1]},${a[2]},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R_ * 1.4, 0, 6.3); ctx.fill();
  const strip = planetStrip(p.biome);
  if (strip) { // dvě sousední fáze se prolínají, aby otáčení neposkakovalo
    const turn = R.time * 1.1 + p.id * 3, f = Math.floor(turn) % 12;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(strip, f * 100, 0, 100, 100, p.x - R_, p.y - R_, R_ * 2, R_ * 2);
    ctx.globalAlpha = turn % 1; ctx.drawImage(strip, (f + 1) % 12 * 100, 0, 100, 100, p.x - R_, p.y - R_, R_ * 2, R_ * 2); ctx.globalAlpha = 1;
  } else {
  ctx.imageSmoothingEnabled = true; ctx.drawImage(sp.base, p.x - R_, p.y - R_, R_ * 2, R_ * 2);
  ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, R_ * .995, 0, 6.3); ctx.clip(); ctx.translate(p.x, p.y); ctx.rotate(R.time * .012 + p.id); ctx.globalAlpha = .75; ctx.drawImage(sp.clouds, -R_, -R_, R_ * 2, R_ * 2); ctx.restore();
  // terminátor
  const sh = ctx.createRadialGradient(p.x - R_ * .45, p.y - R_ * .4, R_ * .5, p.x, p.y, R_ * 1.05); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.7, 'rgba(0,0,10,.15)'); sh.addColorStop(1, 'rgba(0,0,10,.7)'); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(p.x, p.y, R_, 0, 6.3); ctx.fill(); ctx.imageSmoothingEnabled = false;
  }
  ctx.imageSmoothingEnabled = false;
  // oběžná dráha
  ctx.strokeStyle = 'rgba(120,180,255,.16)'; ctx.lineWidth = 1.5 / z; ctx.setLineDash([8 / z, 10 / z]); ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 110, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  // oběžnice (měsíce)
  for (const m of S.space.moons) if (m.planet === p.id) { const an = m.a + R.time * m.sp, mx = p.x + Math.cos(an) * m.d, my = p.y + Math.sin(an) * m.d * .6; const mg = ctx.createRadialGradient(mx - m.r * .3, my - m.r * .3, 1, mx, my, m.r); mg.addColorStop(0, '#d8d4cc'); mg.addColorStop(1, '#3a3834'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, m.r, 0, 6.3); ctx.fill(); }
  if (S.ui.hoverPlanet === p.id) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2 / z; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6, 0, 6.3); ctx.stroke(); }
}
function drawShip(ctx, e, z) {
  const d = e.def, key = TYPE_LIST[e.ti], team = teamOf(e.owner), sp = unitSprite(key), sel = S.sel.includes(e.id), px = d.size * z;
  if (sel || S.ui.hoverId === e.id) { ctx.strokeStyle = sel ? (isAlly(e.owner) ? '#5dff8a' : '#ff5a5a') : 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6 / z; ctx.beginPath(); ctx.arc(e.rx, e.ry, d.size * .55 + 6 / z, 0, 6.3); ctx.stroke(); }
  if (px < 11) { // ikona v dálce
    ctx.save(); ctx.translate(e.rx, e.ry); ctx.rotate(e.rface); const s = 7 / z; ctx.fillStyle = team; ctx.strokeStyle = '#000'; ctx.lineWidth = 1 / z; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s, s * .7); ctx.lineTo(-s * .6, 0); ctx.lineTo(-s, -s * .7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); return;
  }
  const cv = bakedUnit(key, team, 'body', dirIdx(e.rface), 0);
  // stín
  ctx.drawImage(shadowOf(cv), e.rx - cv.width / 2 + 6, e.ry - cv.height / 2 + 8);
  ctx.drawImage(cv, Math.round(e.rx - cv.width / 2), Math.round(e.ry - cv.height / 2));
  const cs = Math.cos(e.rface), sn = Math.sin(e.rface);
  // věže
  if (sp.mounts) for (const [mx, my, r] of sp.mounts) { const wx = e.rx + mx * cs - my * sn, wy = e.ry + mx * sn + my * cs; const a = (e.fl & 2 || e.tf !== e.face) ? e.rtf : e.rface; ctx.strokeStyle = '#1a1e26'; ctx.lineWidth = Math.max(1.4, r * .5); ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * r * 2.4, wy + Math.sin(a) * r * 2.4); ctx.stroke(); ctx.strokeStyle = RACES[d.race].pal.metal; ctx.lineWidth = Math.max(.8, r * .25); ctx.stroke(); }
  // motory
  ctx.globalCompositeOperation = 'lighter';
  const mv = (e.fl & 1) ? 1 : .35;
  for (const [ex, ey, r] of sp.engines || []) { const wx = e.rx + ex * cs - ey * sn, wy = e.ry + ex * sn + ey * cs, len = r * (3 + mv * 6) * (.8 + Math.random() * .4); const gr = ctx.createRadialGradient(wx, wy, 0, wx, wy, len); const col = d.race === 'xeno' ? '170,255,80' : d.race === 'mek' ? '70,255,190' : '110,190,255'; gr.addColorStop(0, `rgba(${col},.95)`); gr.addColorStop(.35, `rgba(${col},.4)`); gr.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gr; ctx.save(); ctx.translate(wx, wy); ctx.rotate(e.rface); ctx.scale(1.6, .6); ctx.translate(-wx, -wy); ctx.beginPath(); ctx.arc(wx - len * .5, wy, len, 0, 6.3); ctx.fill(); ctx.restore(); if ((e.fl & 1) && Math.random() < .25) part({ layer: -1, x: wx, y: wy, vx: -cs * 30, vy: -sn * 30, life: .6, max: .6, type: 'glow', size: r * 1.2, c: col }); }
  if (e.fl & 2) { const mx = e.rx + Math.cos(e.rtf) * d.size * .4, my = e.ry + Math.sin(e.rtf) * d.size * .4; glow(ctx, mx, my, 18, '255,200,110', .85); }
  ctx.globalCompositeOperation = 'source-over';
  // štít
  if (d.sh && e.sh > 0 && R.time - (e.hitT || -9) < 0) { }
  if (d.sh && e.sh < d.sh * .98 && e.sh > 0 && (e.hurtFlash || 0) > 0) { }
  const f = e.hp / d.hp; if (f < .6 && Math.random() < .08) part({ layer: -1, x: e.rx + (Math.random() - .5) * d.size * .5, y: e.ry + (Math.random() - .5) * d.size * .3, vx: 0, vy: 0, life: 1.2, max: 1.2, type: f < .3 ? 'fire' : 'smoke', size: 5 + d.size * .05 });
  if (e.hp < d.hp || e.sh < d.sh || sel) { const w = Math.max(28, d.size * .8) , yb = e.ry - d.size * .5 - 10 / z; const k = 1 / Math.max(.5, z); ctx.save(); ctx.translate(e.rx, yb); ctx.scale(k, k); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(-w / 2 - 1, -1, w + 2, 7); ctx.fillStyle = isAlly(e.owner) ? '#3ddc5a' : '#e84a3a'; ctx.fillRect(-w / 2, 0, w * Math.max(0, f), 3); if (d.sh) { ctx.fillStyle = '#4ab4ff'; ctx.fillRect(-w / 2, 3.5, w * Math.min(1, e.sh / d.sh), 2.5); } ctx.restore(); }
  if (e.ex && e.ex.cg) { ctx.fillStyle = '#7ad0ff'; for (let i = 0; i < e.ex.cg.length; i++) ctx.fillRect(e.rx - 20 + i * 4 / 1, e.ry + d.size * .5 + 4, 3, 3); }
}
function drawSpaceFog(ctx) {
  if (!S.spaceFogCv) { S.spaceFogCv = newCanvas(S.scw, S.shw); S.spaceFogImg = S.spaceFogCv.getContext('2d').createImageData(S.scw, S.shw); S.fogDirty = true; }
  if (S.fogDirty) { const d = S.spaceFogImg.data, v = S.spaceVis; for (let i = 0; i < v.length; i++) { d[i * 4] = 0; d[i * 4 + 1] = 2; d[i * 4 + 2] = 12; d[i * 4 + 3] = v[i] === 2 ? 0 : v[i] === 1 ? 70 : 150; } S.spaceFogCv.getContext('2d').putImageData(S.spaceFogImg, 0, 0); }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(S.spaceFogCv, 0, 0, S.scw * S.spaceCell, S.shw * S.spaceCell); ctx.imageSmoothingEnabled = false;
}

// ---------------------------------------------------------------- efekty
export function part(p) { if (R.parts.length < 1800) R.parts.push(p); }
const FXC = { tracer: '255,210,120', pbolt: '90,255,190', spine: '230,255,140', rocket: '255,170,70', torpedo: '255,120,60', shell: '255,200,120', arc: '255,200,120', laser: '255,90,90', laserG: '90,255,170', beam: '120,255,200', plasma: '90,255,200', plasmaS: '120,220,255', plasmaArc: '90,255,200', acid: '170,255,60', acidS: '170,255,60', bile: '170,255,60', flame: '255,140,40', sniper: '255,255,200', orbital: '255,180,100', ion: '90,255,200', sporeO: '190,255,70', claw: '255,255,255', repair: '90,255,190', heal: '255,120,170', spineS: '230,255,140', sporeT: '190,255,70' };
function processEvents(dt) {
  const q = S.fxq; S.fxq = [];
  for (const ev of q) {
    if (ev.e === 'elim') continue;
    const onScreen = ev.l === S.view;
    if (!onScreen) { if (ev.e === 'shot' || ev.e === 'die') Audio.battle = Math.min(1, Audio.battle + .004); continue; }
    if (ev.e === 'shot') {
      const col = FXC[ev.fx] || '255,220,150', dx = ev.b[0] - ev.a[0], dy = ev.b[1] - ev.a[1], dist = Math.hypot(dx, dy), beam = ['beam', 'laser', 'laserG', 'repair', 'heal', 'spineS', 'claw'].includes(ev.fx);
      const big = ['orbital', 'ion', 'sporeO'].includes(ev.fx);
      const race = S.ents.get(ev.s)?.def?.race || 'terran';
      for (let i = 0; i < Math.min(ev.n || 1, 4); i++) {
        const ox = (Math.random() - .5) * 8, oy = (Math.random() - .5) * 8;
        if (ev.fx === 'claw') { part({ layer: ev.l, x: ev.b[0], y: ev.b[1], vx: 0, vy: 0, life: .18, max: .18, type: 'slash', size: 14, a: Math.atan2(dy, dx) }); }
        else if (beam || big) R.projs.push({ layer: ev.l, x0: ev.a[0] + ox, y0: ev.a[1] + oy, x1: ev.b[0], y1: ev.b[1], t: 0, dur: big ? .7 : (ev.fx === 'heal' || ev.fx === 'repair' ? .25 : .13), kind: big ? 'bigbeam' : 'beam', c: col, w: big ? 14 : ev.fx === 'beam' ? 2.5 : 2 });
        else { const sp = ev.sp || 600, dur = Math.max(.05, dist / sp) + i * .05; R.projs.push({ layer: ev.l, x0: ev.a[0] + ox, y0: ev.a[1] + oy, x1: ev.b[0] + ox, y1: ev.b[1] + oy, t: -i * .05, dur, kind: ['arc', 'plasmaArc', 'bile', 'siege'].includes(ev.fx) ? 'lob' : ev.fx, c: col, sp }); }
      }
      if (!ev.heal) { part({ layer: ev.l, x: ev.a[0], y: ev.a[1], vx: 0, vy: 0, life: .1, max: .1, type: 'glow', size: ev.fx === 'plasmaS' ? 14 : 8, c: col }); }
      Audio.battle = Math.min(1, Audio.battle + .006);
      if ((ev.fx === 'tracer' || ev.fx === 'sniper') && race === 'terran') { const back = dx > 0 ? -1 : 1; part({ layer: ev.l, x: ev.a[0], y: ev.a[1] - 12, vx: back * (30 + Math.random() * 40), vy: -60 - Math.random() * 40, life: .5, max: .5, type: 'spark', size: 2, c: '255,205,90' }); }
      if (inViewW(ev.a[0], ev.a[1])) Audio.fx(ev.fx, race);
    } else if (ev.e === 'meteor') {
      R.projs.push({ layer: ev.l, x0: ev.x - 150, y0: ev.y - 340, x1: ev.x, y1: ev.y, t: 0, dur: .22, kind: 'bigbeam', c: '255,150,60', w: 9 });
      part({ layer: ev.l, x: ev.x, y: ev.y - 6, vx: 0, vy: -4, life: .7, max: .7, type: 'boom', size: 74 });
      for (let i = 0; i < 10; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 130; part({ layer: ev.l, x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: .8, max: .8, type: i % 2 ? 'fire' : 'debris', size: 5, c: '90,70,60' }); }
      R.decals.push({ layer: ev.l, x: ev.x, y: ev.y, kind: 'crater', r: 26, life: 100 }); R.shake = Math.max(R.shake, 6); if (inViewW(ev.x, ev.y)) Audio.fx('boom', 'x', 2.5);
    } else if (ev.e === 'rank') {
      part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .9, max: .9, type: 'ring', size: 40, c: '255,210,60' });
      for (let i = 0; i < 12; i++) part({ layer: ev.l, x: ev.x + (Math.random() - .5) * 24, y: ev.y, vx: 0, vy: -50 - Math.random() * 60, life: .8, max: .8, type: 'spark', size: 2, c: '255,220,90' });
    } else if (ev.e === 'loot') {
      part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .6, max: .6, type: 'ring', size: 54, c: '255,220,90' });
      for (let i = 0; i < 16; i++) part({ layer: ev.l, x: ev.x, y: ev.y - 8, vx: (Math.random() - .5) * 150, vy: -80 - Math.random() * 90, life: .8, max: .8, type: 'spark', size: 3, c: '255,215,80' });
    } else if (ev.e === 'hit') {
      const col = FXC[ev.fx] || '255,200,120', sz = ev.s ? 10 + ev.s * .3 : 6;
      part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .22, max: .22, type: 'glow', size: sz * 1.8, c: col });
      for (let i = 0; i < (ev.s ? 8 : 3); i++) { const a = Math.random() * 6.3, v = 40 + Math.random() * 90; part({ layer: ev.l, x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: .4, max: .4, type: 'spark', size: 2, c: col }); }
      if (ev.s) { part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .55, max: .55, type: 'boom', size: 24 + ev.s * .8 }); part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: -10, life: .9, max: .9, type: 'smoke', size: ev.s * .3 }); R.decals.push({ layer: ev.l, x: ev.x, y: ev.y, kind: ev.fx === 'acid' || ev.fx === 'bile' ? 'acid' : ev.s >= 18 ? 'crater' : 'scorch', r: 8 + ev.s * .25, life: ev.s >= 18 ? 70 : 25 }); if (ev.s > 30) R.shake = Math.max(R.shake, 2); }
      if (['acid', 'bile', 'acidS'].includes(ev.fx)) R.decals.push({ layer: ev.l, x: ev.x, y: ev.y, kind: 'acid', r: 8, life: 14 });
      if (inViewW(ev.x, ev.y)) Audio.fx('hit', 'x');
    } else if (ev.e === 'die') {
      const z = ev.z || 1; if (ev.l === -1) { part({ layer: -1, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .9, max: .9, type: 'ring', size: 30 + z * 40 }); }
      part({ layer: ev.l, x: ev.x, y: ev.y, vx: 0, vy: 0, life: .45, max: .45, type: 'glow', size: 16 + z * 18, c: '255,200,110' });
      for (let i = 0; i < Math.min(5, Math.ceil(z)); i++) part({ layer: ev.l, x: ev.x + (i ? (Math.random() - .5) * 28 * z : 0), y: ev.y - 6 + (i ? (Math.random() - .5) * 18 * z : 0), vx: 0, vy: -6, life: .7 + i * .09, max: .7, type: 'boom', size: 34 + Math.min(z, 4) * 13 });
      for (let i = 0; i < 2 + Math.min(z, 4); i++) part({ layer: ev.l, x: ev.x + (Math.random() - .5) * 18 * z, y: ev.y - 8, vx: 6 + Math.random() * 10, vy: -16 - Math.random() * 14, life: 2.4, max: 2.4, type: 'puff', size: 7 + z * 2, v: Math.random() * 4 | 0 });
      const n = Math.min(40, 8 + z * 8); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (30 + Math.random() * 110) * Math.sqrt(z); part({ layer: ev.l, x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, life: .6 + Math.random() * .8, max: 1.2, type: i % 3 ? 'fire' : 'debris', size: 3 + Math.random() * 4 * Math.sqrt(z), c: '70,70,80' }); }
      for (let i = 0; i < 4 + z * 2; i++) part({ layer: ev.l, x: ev.x + (Math.random() - .5) * 20 * z, y: ev.y + (Math.random() - .5) * 14 * z, vx: (Math.random() - .5) * 14, vy: -14 - Math.random() * 14, life: 1.8, max: 1.8, type: 'smoke', size: 8 + z * 5 });
      if (ev.l >= 0) { const key = TYPE_LIST[ev.t]; if (ev.k === 'b') R.decals.push({ layer: ev.l, x: ev.x, y: ev.y, kind: 'rubble', key, r: 20 + z * 9, life: 90 }); else if (ev.k === 'u') R.decals.push({ layer: ev.l, x: ev.x, y: ev.y, kind: /xeno/.test(key) ? 'goo' : 'wreck', key, r: 6 + z * 5, life: 40, a: ev.f }); }
      if (z > 1.5) R.shake = Math.max(R.shake, 4 + z); if (inViewW(ev.x, ev.y)) Audio.fx('boom', 'x', z);
      Audio.battle = Math.min(1, Audio.battle + .02);
    } else if (ev.e === 'fx') {
      const x = ev.x, y = ev.y;
      if (ev.fx === 'warp') { part({ layer: ev.l, x, y, vx: 0, vy: 0, life: .8, max: .8, type: 'ring', size: 90, c: '150,220,255' }); part({ layer: ev.l, x, y, vx: 0, vy: 0, life: .4, max: .4, type: 'glow', size: 70, c: '200,240,255' }); Audio.fx('warp', 'x'); }
      else if (ev.fx === 'land') { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.3; part({ layer: ev.l, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 30, life: 1.6, max: 1.6, type: 'dust', size: 16 }); } part({ layer: ev.l, x, y, vx: 0, vy: 0, life: .6, max: .6, type: 'ring', size: 90, c: '255,210,150' }); R.shake = Math.max(R.shake, 3); Audio.fx('land', 'x'); }
      else if (ev.fx === 'spawn') { part({ layer: ev.l, x, y, vx: 0, vy: 0, life: .35, max: .35, type: 'glow', size: 24, c: '180,230,255' }); Audio.fx('click', 'x'); }
      else if (ev.fx === 'beam') part({ layer: ev.l, x, y, vx: 0, vy: -30, life: .5, max: .5, type: 'glow', size: 14, c: '150,220,255' });
      else if (ev.fx === 'boost') part({ layer: ev.l, x, y, vx: 0, vy: 0, life: .5, max: .5, type: 'ring', size: 30, c: '255,220,100' });
    }
  }
  // projektily
  for (let i = R.projs.length - 1; i >= 0; i--) { const p = R.projs[i]; p.t += dt; if (p.t >= p.dur) R.projs.splice(i, 1); }
  for (let i = R.parts.length - 1; i >= 0; i--) { const p = R.parts[i]; p.life -= dt; if (p.life <= 0) { R.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.type === 'debris' || p.type === 'fire' && p.vy > -30) p.vy += 90 * dt; if (p.type === 'spark') p.vy += 120 * dt; }
  for (let i = R.decals.length - 1; i >= 0; i--) { R.decals[i].life -= dt; if (R.decals[i].life <= 0) R.decals.splice(i, 1); }
  if (R.decals.length > 400) R.decals.splice(0, R.decals.length - 400);
}
function inViewW(x, y) { const s = toScreen(x, y); return s.x > -100 && s.x < R.W + 100 && s.y > -100 && s.y < R.H + 100; }
function drawDecal(ctx, d) {
  const a = Math.min(1, d.life / 8) * .7; ctx.globalAlpha = a;
  if (d.key) {
    const def = DEFS[d.key];
    const art = d.kind === 'rubble' ? rubbleArt(def.race, Math.round(def.w * 32 * 1.1)) : corpseArt(d.key, 40 - d.life);
    if (art) {
      ctx.globalAlpha = Math.min(1, d.life / 8); ctx.imageSmoothingEnabled = true;
      const base = d.kind === 'rubble' ? def.h * 14 : def.r * .5;
      ctx.save(); ctx.translate(d.x, d.y + base); if (d.kind !== 'rubble' && Math.cos(d.a || 0) < 0) ctx.scale(-1, 1); ctx.drawImage(art.cv, -art.w / 2, -art.h, art.w, art.h); ctx.restore();
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; return;
    }
  }
  if (d.kind === 'crater') {
    ctx.globalAlpha = Math.min(1, d.life / 10) * .9;
    // nepravidelný okraj a kamínky okolo, tvar daný polohou
    const rnd = i => { const v = Math.sin(d.x * 12.9898 + d.y * 78.233 + i * 37.7) * 43758.5453; return v - Math.floor(v); };
    const hole = (r, y, color, seed) => { ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, q = r * (.78 + rnd(i + seed) * .4); ctx.lineTo(d.x + Math.cos(a) * q, d.y + y + Math.sin(a) * q * .6); } ctx.closePath(); ctx.fill(); };
    hole(d.r * 1.15, 0, 'rgba(30,20,12,.3)', 0); hole(d.r * .8, 0, 'rgba(128,102,76,.7)', 20); hole(d.r * .62, 1, 'rgba(52,37,26,.85)', 40); hole(d.r * .34, 3, 'rgba(24,16,11,.8)', 60);
    for (let i = 0; i < 7; i++) { const a = rnd(i + 80) * 6.283, q = d.r * (.8 + rnd(i + 90) * .7); ctx.fillStyle = i % 2 ? '#6a5848' : '#8a7864'; ctx.fillRect(d.x + Math.cos(a) * q, d.y + Math.sin(a) * q * .6, 2 + (i % 3), 2); }
  }
  else if (d.kind === 'scorch') { ctx.fillStyle = '#0a0a0c'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * .7, 0, 0, 6.3); ctx.fill(); }
  else if (d.kind === 'acid') { ctx.fillStyle = '#7acc20'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * .6, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#c8ff60'; ctx.fillRect(d.x - 1, d.y - 1, 2, 2); }
  else if (d.kind === 'goo') { ctx.fillStyle = '#4a1a40'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * .6, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#8acc30'; ctx.fillRect(d.x - 2, d.y - 1, 3, 2); }
  else if (d.kind === 'wreck') { ctx.fillStyle = '#17181c'; ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a || 0); ctx.fillRect(-d.r, -d.r * .6, d.r * 2, d.r * 1.2); ctx.fillStyle = '#3a3c44'; ctx.fillRect(-d.r * .6, -d.r * .4, d.r, d.r * .5); ctx.restore(); }
  else if (d.kind === 'rubble') { ctx.fillStyle = '#26262a'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * .7, 0, 0, 6.3); ctx.fill(); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#4a4a52' : '#1a1a1e'; ctx.fillRect(d.x + Math.cos(i * 2.3) * d.r * .6, d.y + Math.sin(i * 2.3) * d.r * .4, 4, 3); } }
  ctx.globalAlpha = 1;
}
function drawFx(ctx, layer, light) {
  // projektily
  for (const p of R.projs) {
    if (p.layer !== layer || p.t < 0) continue; const k = Math.min(1, p.t / p.dur), x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k, ang = Math.atan2(p.y1 - p.y0, p.x1 - p.x0);
    ctx.globalCompositeOperation = 'lighter';
    if (p.kind === 'beam' || p.kind === 'bigbeam') { const f = 1 - k; ctx.strokeStyle = `rgba(${p.c},${.9 * f + .1})`; ctx.lineWidth = p.w * (p.kind === 'bigbeam' ? Math.sin(k * 3.14) + .3 : f + .3); ctx.beginPath(); ctx.moveTo(p.x0, p.y0); ctx.lineTo(p.x1, p.y1); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${.7 * f})`; ctx.lineWidth = Math.max(1, p.w * .35); ctx.stroke(); light.push([p.x1, p.y1, 40, p.c, .3 * f]); }
    else if (p.kind === 'lob') { const hh = Math.sin(k * 3.14) * Math.min(140, Math.hypot(p.x1 - p.x0, p.y1 - p.y0) * .4); const yy = y - hh; ctx.fillStyle = `rgba(${p.c},.95)`; ctx.beginPath(); ctx.arc(x, yy, 3.5, 0, 6.3); ctx.fill(); ctx.fillStyle = `rgba(${p.c},.25)`; ctx.beginPath(); ctx.arc(x, yy, 8, 0, 6.3); ctx.fill(); if (Math.random() < .5) part({ layer, x, y: yy, vx: 0, vy: 0, life: .5, max: .5, type: 'smoke', size: 4 }); light.push([x, yy, 40, p.c, .3]); }
    else if (p.kind === 'rocket' || p.kind === 'torpedo' || p.kind === 'sporeT') { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#ddd'; ctx.globalCompositeOperation = 'source-over'; ctx.fillRect(-4, -1.5, 8, 3); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(-6, 0, 0, -6, 0, 9); g.addColorStop(0, `rgba(${p.c},.9)`); g.addColorStop(1, `rgba(${p.c},0)`); ctx.fillStyle = g; ctx.fillRect(-16, -9, 20, 18); ctx.restore(); if (Math.random() < .8) part({ layer, x: x - Math.cos(ang) * 5, y: y - Math.sin(ang) * 5, vx: 0, vy: -4, life: .7, max: .7, type: 'smoke', size: 3.5, c: 'rgba(200,200,200' }); light.push([x, y, 30, p.c, .3]); }
    else if (p.kind === 'flame') { for (let i = 0; i < 3; i++) part({ layer, x, y, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, life: .4, max: .4, type: 'fire', size: 5 + k * 9 }); }
    else if (p.kind === 'plasma' || p.kind === 'plasmaS' || p.kind === 'acid' || p.kind === 'acidS' || p.kind === 'bile') { const r = p.kind === 'plasmaS' ? 6 : 4; glow(ctx, x, y, r * 3, p.c, .95); glow(ctx, x, y, r * 1.2, '255,255,255', .9); light.push([x, y, 36, p.c, .3]); }
    else { const L = p.kind === 'sniper' ? 46 : 22; glow(ctx, x, y, 9, p.c, .9); ctx.strokeStyle = `rgba(${p.c},.95)`; ctx.lineWidth = p.kind === 'sniper' ? 3 : 2.4; ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .8; ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  // částice
  for (const p of R.parts) {
    if (p.layer !== layer) continue; const k = p.life / p.max;
    if (p.type === 'boom') { if (p.life <= p.max) { const s = p.size; ctx.globalAlpha = Math.min(1, k * 3); ctx.drawImage(boomFrame(Math.min(BOOM_FRAMES - 1, (1 - k) * BOOM_FRAMES | 0)), p.x - s / 2, p.y - s / 2, s, s); ctx.globalAlpha = 1; light.push([p.x, p.y, s * 1.4, '255,170,70', k * .4]); } }
    else if (p.type === 'puff') { const s = p.size * (3.4 - k * 2); ctx.globalAlpha = Math.min(.82, k * 1.3); ctx.drawImage(puff(p.light ? 1 : 0, p.v), p.x - s / 2, p.y - s / 2, s, s); ctx.globalAlpha = 1; }
    else if (p.type === 'smoke') { ctx.fillStyle = `${p.c || 'rgba(60,60,66'},${k * .5})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - k * .6), 0, 6.3); ctx.fill(); }
    else if (p.type === 'dust') { ctx.fillStyle = `rgba(170,150,120,${k * .35})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.5 - k * .5), 0, 6.3); ctx.fill(); }
    else if (p.type === 'fire') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, p.size * 1.6, `255,${Math.floor((180 * k + 40) / 20) * 20},60`, k); ctx.globalCompositeOperation = 'source-over'; light.push([p.x, p.y, p.size * 3, '255,150,60', k * .25]); }
    else if (p.type === 'glow') { ctx.globalCompositeOperation = 'lighter'; const c = p.c || '255,200,120'; glow(ctx, p.x, p.y, p.size, c, k); glow(ctx, p.x, p.y, p.size * .4, '255,255,255', k); ctx.globalCompositeOperation = 'source-over'; light.push([p.x, p.y, p.size * 2.5, c, k * .45]); }
    else if (p.type === 'spark') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${p.c || '255,210,120'},${k})`; ctx.fillRect(p.x, p.y, 2, 2); ctx.globalCompositeOperation = 'source-over'; }
    else if (p.type === 'debris') { ctx.fillStyle = `rgba(${p.c || '60,60,66'},${Math.min(1, k * 2)})`; ctx.fillRect(p.x, p.y, p.size * .6, p.size * .6); }
    else if (p.type === 'ring') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${p.c || '255,220,160'},${k * .8})`; ctx.lineWidth = 2 + 3 * k; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k) + 4, 0, 6.3); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
    else if (p.type === 'slash') { ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * .6, p.a - 1 + (1 - k) * 2, p.a + .3 + (1 - k) * 2); ctx.stroke(); }
  }
}
// ---------------------------------------------------------------- UI překryv (výběr, stavění)
function drawOverlayUI(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const u = S.ui;
  if (u.drag && u.drag.active) { const d = u.drag; ctx.strokeStyle = '#5dff8a'; ctx.fillStyle = 'rgba(93,255,138,.1)'; const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0); ctx.fillRect(x, y, w, h); ctx.strokeRect(x + .5, y + .5, w, h); }
  if (u.placing && S.view >= 0) { // duch budovy
    const d = DEFS[u.placing.key], w = toWorld(u.mouse.x, u.mouse.y), tx = Math.floor(w.x / TILE - d.w / 2 + .5), ty = Math.floor(w.y / TILE - d.h / 2 + .5), p = S.planets[S.view], c = camFor(S.view), z = c.z;
    u.placing.tx = tx; u.placing.ty = ty; let ok = true;
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const i = (ty + y) * p.w + tx + x; const t = p.tiles[i]; const bad = tx + x < 1 || ty + y < 1 || tx + x >= p.w - 1 || ty + y >= p.h - 1 || t === T.DEEP || t === T.SHALLOW || t === T.FOREST || t === T.ROCK || blockedClient(tx + x, ty + y); if (bad) ok = false; const s = toScreen((tx + x) * TILE, (ty + y) * TILE); ctx.fillStyle = bad ? 'rgba(255,60,60,.4)' : 'rgba(60,255,120,.3)'; ctx.fillRect(s.x, s.y, TILE * z, TILE * z); }
    u.placing.ok = ok; const a = buildingArt(u.placing.key, teamOf(S.pid)), sp = toScreen(tx * TILE + d.w * 16 - a.w / 2, (ty + d.h) * TILE + 3 - a.h); ctx.globalAlpha = .65; ctx.drawImage(a.cv, sp.x, sp.y, a.w * z, a.h * z); ctx.globalAlpha = 1;
  }
}
function blockedClient(tx, ty) { for (const e of S.ents.values()) { if (e.layer !== S.view) continue; const d = e.def; if (d.k === 'b') { if (tx >= ((e.x / TILE) - d.w / 2) && tx < ((e.x / TILE) + d.w / 2) && ty >= ((e.y / TILE) - d.h / 2) && ty < ((e.y / TILE) + d.h / 2)) return true; } else if (d.k === 'n') { if (Math.floor(e.x / TILE) === tx && Math.floor(e.y / TILE) === ty) return true; } } for (const e of S.mem.values()) { if (e.layer !== S.view) continue; const d = e.def; if (d.k === 'b' && tx >= ((e.x / TILE) - d.w / 2) && tx < ((e.x / TILE) + d.w / 2) && ty >= ((e.y / TILE) - d.h / 2) && ty < ((e.y / TILE) + d.h / 2)) return true; } return false; }
