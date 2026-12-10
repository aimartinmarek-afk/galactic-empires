// Jádro simulace – běží na serveru (multiplayer) nebo lokálně v prohlížeči (singleplayer).
import { TILE, TPS, DT, RES, T, TPASS, TSPEED, TBUILD, TCOVER, DMG, DEFS, TYPE_LIST, TYPE_IDX, TECHS, RACES, RACE_LIST, START_PRESETS, BIOMES } from './data.js';
import { genPlanet, genGalaxy, mulberry } from './mapgen.js';
import { updateEntity } from './unitai.js';
import { AI } from './ai.js';
import { reward, stepEvents } from './events.js';

const CELL = 96, SCELL = 64;
export const orbitReach = p => p.r + 300;

export class Game {
  constructor(setup) {
    this.setup = setup; this.tick = 0; this.rng = mulberry(setup.seed || 1);
    const preset = START_PRESETS[setup.start || 'normal'];
    this.speed = setup.speed || 1; this.over = null;
    this.fun = !!setup.fun; this.crates = []; this.meteors = []; this.eventAt = 1400;
    this.players = setup.players.map((p, i) => ({
      id: i, name: p.name, race: p.race, color: p.color ?? i, team: p.team ?? i, ai: p.ai || null, biome: p.biome, human: !p.ai,
      res: { ...preset.res }, era: preset.era, up: { weap: 0, arm: 0, log: 0, eco: 0, racial: 0 }, popCap: 0, popUsed: 0, pwProd: 0, pwUse: 0, pf: 1, alive: true,
      st: { kills: 0, lost: 0, built: 0, gathered: 0, planets: 1 }, notes: [], bonus: p.ai ? ({ easy: .8, normal: 1, hard: 1.3 }[p.ai] || 1) : 1, connected: true,
    }));
    const n = this.players.length;
    this.ally = this.players.map(a => this.players.map(b => a.team === b.team));
    this.offers = []; // diplomatické nabídky
    const homes = this.players.map(p => p.biome);
    const gal = genGalaxy(setup.seed || 1, homes, setup.neutral ?? Math.max(3, Math.min(8, n + 1)));
    this.space = { W: gal.W, H: gal.H, rocks: gal.rocks, moons: gal.moons };
    this.planets = gal.planets.map((gp, i) => {
      const m = genPlanet(i, gp.biome, setup.seed || 1, gp.size, gp.home);
      return { ...m, x: gp.x, y: gp.y, r: gp.r, name: gp.name, blocked: new Uint8Array(m.w * m.h), blockVer: 0, storm: 0, stormT: 60 + Math.floor(this.rng() * 120), fields: new Map(), home: gp.home };
    });
    this.ents = new Map(); this.nextId = 1; this.events = []; this.pend = new Map(); this.grids = new Map();
    this.layers = [-1, ...this.planets.map((_, i) => i)];
    // vis: [pid][layer+1]
    this.vis = this.players.map(() => this.layers.map(l => l < 0 ? new Uint8Array(Math.ceil(gal.W / SCELL) * Math.ceil(gal.H / SCELL)) : new Uint8Array(this.planets[l].w * this.planets[l].h)));
    this.scw = Math.ceil(gal.W / SCELL);
    for (const pl of this.planets) for (const nd of pl.nodes) { const e = this.spawn('node_' + nd.type, -1, pl.id, (nd.x + .5) * TILE, (nd.y + .5) * TILE); e.amount = nd.amount; e.max = nd.amount; pl.blocked[nd.y * pl.w + nd.x] = 1; }
    // startovní základny
    this.players.forEach((p, i) => {
      const pl = this.planets[i], sp = pl.spawn, race = p.race;
      const hq = this.spawn(`${race}_b_hq`, i, i, 0, 0, { tx: sp.x - 2, ty: sp.y - 2 }); this.finishBuilding(hq);
      const dirs = Math.max(1, preset.workers);
      for (let k = 0; k < dirs; k++) { const a = k / dirs * 6.283; const pos = this.freeSpot(i, (sp.x + .5) * TILE + Math.cos(a) * 110, (sp.y + .5) * TILE + Math.sin(a) * 110, 14); const w = this.spawn(`${race}_worker`, i, i, pos.x, pos.y); let bn = null, bd = 1e9; for (const n of this.ents.values()) if (n.k === 'n' && n.layer === i && n.t === 'node_iron') { const dd = Math.hypot(n.x - w.x, n.y - w.y); if (dd < bd) { bd = dd; bn = n; } } if (bn) { w.o = { t: 'gather' }; w.g = { st: 0, nid: bn.id, ct: 'iron', carry: 0, t: 0 }; } }
      if (preset.era >= 3) {
        const mk = (role, ox, oy) => { const b = this.spawn(`${race}_b_${role}`, i, i, 0, 0, { tx: sp.x + ox, ty: sp.y + oy }); this.finishBuilding(b); };
        mk('housing', 6, -3); mk('power', 6, 0); mk('barracks', -9, 3); mk('lab', -9, -3); mk('spaceport', -3, 6);
      }
    });
    this.recalc(); this.updateVis(true);
    this.ais = this.players.filter(p => p.ai).map(p => new AI(this, p.id));
  }

  // ---------- pomocné ----------
  def(e) { return DEFS[TYPE_LIST[e.ti]]; }
  spawn(key, owner, layer, x, y, o = {}) {
    const d = DEFS[key], id = this.nextId++;
    const e = { id, t: key, ti: TYPE_IDX[key], k: d.k, owner, layer, x, y, face: o.face ?? this.rng() * 6.283, tf: 0, hp: d.hp, mhp: d.hp, sh: d.sh || 0, hurt: -999, cd: 0, o: { t: 'idle' }, flags: 0, shotT: -99 };
    if (d.k === 'b') {
      e.tx = o.tx; e.ty = o.ty; e.x = (e.tx + d.w / 2) * TILE; e.y = (e.ty + d.h / 2) * TILE; e.built = false; e.prog = 0; e.queue = []; e.res = null; e.rally = null; e.hp = o.built ? d.hp : Math.max(1, d.hp * .1);
      const pl = this.planets[layer]; for (let yy = 0; yy < d.h; yy++) for (let xx = 0; xx < d.w; xx++) pl.blocked[(e.ty + yy) * pl.w + e.tx + xx] = 1; pl.blockVer++;
    } else if (d.k === 'u') { e.mv = 0; e.stuck = 0; e.anim = 0; }
    else if (d.k === 's') { e.cargo = []; e.landed = false; e.trans = 0; }
    if (d.sh) e.sh = d.sh;
    this.ents.set(id, e); return e;
  }
  finishBuilding(b) {
    const d = this.def(b); b.built = true; b.prog = 1; b.hp = d.hp; b.cdb = 0;
    if (d.race && b.owner >= 0) this.players[b.owner].st.built++;
    this.recalc();
  }
  removeEnt(e) {
    this.ents.delete(e.id);
    if (e.k === 'b') { const d = this.def(e), pl = this.planets[e.layer]; for (let yy = 0; yy < d.h; yy++) for (let xx = 0; xx < d.w; xx++) pl.blocked[(e.ty + yy) * pl.w + e.tx + xx] = 0; pl.blockVer++; }
    if (e.k === 'n') { const pl = this.planets[e.layer]; pl.blocked[((e.y / TILE) | 0) * pl.w + ((e.x / TILE) | 0)] = 0; pl.blockVer++; }
  }
  ally_(a, b) { return a === b || (a >= 0 && b >= 0 && this.ally[a][b] && this.ally[b][a]); }
  hostile(a, b) { return a >= 0 && b >= 0 && !this.ally_(a, b); }
  tileAt(layer, x, y) { const p = this.planets[layer]; const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 0 || ty < 0 || tx >= p.w || ty >= p.h) return T.ROCK; return p.tiles[ty * p.w + tx]; }
  walkable(layer, tx, ty) { const p = this.planets[layer]; if (tx < 0 || ty < 0 || tx >= p.w || ty >= p.h) return false; const i = ty * p.w + tx; return TPASS[p.tiles[i]] === 1 && !p.blocked[i]; }
  walkableXY(layer, x, y) { return this.walkable(layer, Math.floor(x / TILE), Math.floor(y / TILE)); }
  orbitOf(x, y) { let best = -1, bd = 1e9; for (const p of this.planets) { const d = Math.hypot(p.x - x, p.y - y); if (d < orbitReach(p) && d < bd) { bd = d; best = p.id; } } return best; }
  freeSpot(layer, x, y, r = 12, avoidUnits = false) {
    const p = this.planets[layer];
    const tx0 = Math.floor(x / TILE), ty0 = Math.floor(y / TILE);
    for (let rad = 0; rad < 14; rad++) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
      if (this.walkable(layer, tx0 + dx, ty0 + dy)) return rad === 0 ? { x, y } : { x: (tx0 + dx + .5) * TILE + (this.rng() - .5) * 10, y: (ty0 + dy + .5) * TILE + (this.rng() - .5) * 10 };
    }
    return { x, y };
  }
  openSpot(layer, x, y, half = 2) { // volná plocha (2*half)^2 pro přistání
    const tx0 = Math.floor(x / TILE), ty0 = Math.floor(y / TILE);
    for (let rad = 0; rad < 40; rad++) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
      let ok = true;
      for (let yy = -half; yy < half && ok; yy++) for (let xx = -half; xx < half; xx++) if (!this.walkable(layer, tx0 + dx + xx, ty0 + dy + yy)) { ok = false; break; }
      if (ok) return { x: (tx0 + dx) * TILE, y: (ty0 + dy) * TILE };
    }
    return null;
  }
  // ---------- prostorové dělení ----------
  buildGrids() {
    this.grids.clear();
    for (const e of this.ents.values()) {
      if (e.k === 'n') continue;
      let g = this.grids.get(e.layer); if (!g) { g = new Map(); this.grids.set(e.layer, g); }
      const cs = e.layer < 0 ? 256 : CELL, key = ((e.x / cs) | 0) * 4096 + ((e.y / cs) | 0);
      let a = g.get(key); if (!a) { a = []; g.set(key, a); } a.push(e);
    }
  }
  near(layer, x, y, r, fn) {
    const g = this.grids.get(layer); if (!g) return;
    const cs = layer < 0 ? 256 : CELL, x0 = Math.max(0, ((x - r) / cs) | 0), x1 = ((x + r) / cs) | 0, y0 = Math.max(0, ((y - r) / cs) | 0), y1 = ((y + r) / cs) | 0;
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = g.get(cx * 4096 + cy); if (a) for (let i = 0; i < a.length; i++) fn(a[i]); }
  }
  // ---------- viditelnost ----------
  seen(pid, e) {
    if (e.owner === pid || this.ally_(e.owner, pid)) return true;
    const v = this.vis[pid][e.layer + 1];
    if (e.layer < 0) return v[((e.y / SCELL) | 0) * this.scw + ((e.x / SCELL) | 0)] === 2;
    const p = this.planets[e.layer]; return v[Math.min(p.h - 1, (e.y / TILE) | 0) * p.w + Math.min(p.w - 1, (e.x / TILE) | 0)] === 2;
  }
  updateVis(force) {
    if (!force && this.tick % 4) return;
    for (const pl of this.players) {
      const pid = pl.id, vs = this.vis[pid];
      for (const v of vs) for (let i = 0; i < v.length; i++) if (v[i] === 2) v[i] = 1;
      for (const e of this.ents.values()) {
        if (e.k === 'n' || e.layer === -2) continue;
        if (e.owner !== pid && !this.ally_(e.owner, pid)) continue;
        const d = this.def(e);
        if (e.k === 'b' && !e.built) continue;
        const storm = e.layer >= 0 && this.planets[e.layer].storm ? .65 : 1;
        if (e.layer < 0) {
          const v = vs[0], R = (d.sight || 600) / SCELL, cx = e.x / SCELL, cy = e.y / SCELL, H = Math.ceil(this.space.H / SCELL);
          for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(this.scw - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) v[y * this.scw + x] = 2;
        } else {
          const p = this.planets[e.layer], v = vs[e.layer + 1], R = (e.k === 'b' ? d.sight : d.sight) * storm, cx = e.x / TILE, cy = e.y / TILE;
          for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(p.h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(p.w - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) v[y * p.w + x] = 2;
        }
      }
      // planety vlastněné hráčem vidí svou oběžnou dráhu
      const sp = vs[0];
      for (const p of this.planets) {
        if (!this.hasBuilding(pid, p.id) && !this.planetAllied(pid, p.id)) continue;
        const R = (p.r + 700) / SCELL, cx = p.x / SCELL, cy = p.y / SCELL, H = Math.ceil(this.space.H / SCELL);
        for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(this.scw - 1, cx + R); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) sp[y * this.scw + x] = 2;
      }
    }
  }
  hasBuilding(pid, layer) { for (const e of this.ents.values()) if (e.k === 'b' && e.owner === pid && e.layer === layer && e.built) return true; return false; }
  planetAllied(pid, layer) { for (const e of this.ents.values()) if (e.k === 'b' && e.layer === layer && e.built && e.owner !== pid && this.ally_(e.owner, pid)) return true; return false; }
  // ---------- pole směrů (flow field) ----------
  getField(layer, tx, ty) {
    const p = this.planets[layer];
    const key = ty * p.w + tx;
    let f = p.fields.get(key);
    if (f && f.ver === p.blockVer) return f.d;
    if (f) p.fields.delete(key);
    const W = p.w, Hh = p.h, N = W * Hh, d = new Float64Array(N).fill(1e9);
    const hk = new Float64Array(N * 9), hv = new Int32Array(N * 9); let hn = 0;
    const push = (c, i) => { let k = hn++; while (k > 0) { const pa = (k - 1) >> 1; if (hk[pa] <= c) break; hk[k] = hk[pa]; hv[k] = hv[pa]; k = pa; } hk[k] = c; hv[k] = i; };
    let pc = 0, pi = 0;
    const pop = () => { pc = hk[0]; pi = hv[0]; hn--; if (hn > 0) { const c = hk[hn], v = hv[hn]; let k = 0; for (;;) { let l = k * 2 + 1; if (l >= hn) break; if (l + 1 < hn && hk[l + 1] < hk[l]) l++; if (hk[l] >= c) break; hk[k] = hk[l]; hv[k] = hv[l]; k = l; } hk[k] = c; hv[k] = v; } };
    const pass = new Uint8Array(N); for (let i = 0; i < N; i++) pass[i] = TPASS[p.tiles[i]] === 1 && !p.blocked[i] ? 1 : 0;
    const cost = new Float64Array(N); for (let i = 0; i < N; i++) cost[i] = 1 / (TSPEED[p.tiles[i]] || 1);
    const walk = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && pass[y * W + x] === 1;
    if (walk(tx, ty)) { d[key] = 0; push(0, key); }
    else for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (walk(tx + dx, ty + dy)) { const i = (ty + dy) * W + tx + dx, c = Math.hypot(dx, dy) * .5; if (c < d[i]) { d[i] = c; push(c, i); } }
    while (hn > 0) {
      pop(); const c = pc, i = pi; if (c > d[i]) continue;
      const x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const ni = ny * W + nx; if (!pass[ni]) continue;
        if (dx && dy && (!pass[y * W + nx] || !pass[ny * W + x])) continue;
        const nc = c + (dx && dy ? 1.414 : 1) * cost[ni];
        if (nc < d[ni]) { d[ni] = nc; push(nc, ni); }
      }
    }
    if (p.fields.size > 90) p.fields.delete(p.fields.keys().next().value);
    p.fields.set(key, { ver: p.blockVer, d });
    return d;
  }
  fieldNext(layer, x, y, gx, gy) {
    const p = this.planets[layer], W = p.w;
    const d = this.getField(layer, Math.max(0, Math.min(W - 1, Math.floor(gx / TILE))), Math.max(0, Math.min(p.h - 1, Math.floor(gy / TILE))));
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= W || ty >= p.h) return null;
    let best = d[ty * W + tx], bx = -1, by = -1;
    if (best >= 1e8) { // jsme v neprůchozí buňce – najít sousední průchozí
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= p.h) continue; const v = d[ny * W + nx]; if (v < best) { best = v; bx = nx; by = ny; } }
    } else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= p.h) continue;
      if (dx && dy && (!this.walkable(layer, tx + dx, ty) || !this.walkable(layer, tx, ty + dy))) continue;
      const v = d[ny * W + nx]; if (v < best) { best = v; bx = nx; by = ny; }
    }
    if (bx < 0) return null;
    return { x: (bx + .5) * TILE, y: (by + .5) * TILE };
  }
  los(layer, x0, y0, x1, y1) {
    const p = this.planets[layer];
    const dist = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(dist / (TILE * .5));
    for (let i = 1; i < n; i++) { const t = i / n, tx = Math.floor((x0 + (x1 - x0) * t) / TILE), ty = Math.floor((y0 + (y1 - y0) * t) / TILE); if (!this.walkable(layer, tx, ty)) return false; }
    return true;
  }
  // ---------- poškození ----------
  stats(e) { const p = this.players[e.owner]; return p || null; }
  armorOf(e) { const d = this.def(e), p = e.owner >= 0 ? this.players[e.owner] : null; return d.ar + (p ? p.up.arm * 1.6 : 0); }
  damage(tg, dmg, wty, src, srcOwner, mult = 1) {
    const d = this.def(tg); if (!d || tg.k === 'n') return;
    if (tg.k === 'b' && !tg.built && tg.prog < 1) { /* rozestavěné budovy jsou zranitelné */ }
    if (tg.k === 's' && tg.trans > 0) return;
    const at = d.at, m = (DMG[wty] && DMG[wty][at]) ?? 1;
    let cover = 0; if (tg.k === 'u' && tg.layer >= 0 && !d.fly) cover = TCOVER[this.tileAt(tg.layer, tg.x, tg.y)];
    const ar = this.armorOf(tg);
    let v = dmg * m * mult * (1 - cover) * (100 / (100 + ar * 9));
    // veteráni: víc ublíží a víc vydrží
    const by = src ? this.ents.get(src) : null; if (by && by.rank) v *= 1 + by.rank * .15; if (tg.rank) v *= 1 - tg.rank * .1;
    if (v < 1) v = 1;
    tg.hurt = this.tick;
    if (tg.sh > 0) { if (tg.sh >= v) { tg.sh -= v; return; } v -= tg.sh; tg.sh = 0; }
    tg.hp -= v;
    if (tg.owner >= 0 && srcOwner >= 0 && tg.k !== 'b') this.alert(tg.owner, tg);
    else if (tg.owner >= 0 && tg.k === 'b') this.alert(tg.owner, tg);
    if (tg.hp <= 0) this.kill(tg, srcOwner, src);
  }
  alert(pid, e) { const p = this.players[pid]; if (!p || p.human === false) return; if (this.tick - (p.lastAlert || -999) > 200) { p.lastAlert = this.tick; p.notes.push({ k: 'attack', l: e.layer, x: Math.round(e.x), y: Math.round(e.y) }); } }
  kill(e, by, killer) {
    if (e.dead) return; e.dead = true;
    if (this.fun && killer) reward(this, killer, e);
    const d = this.def(e);
    if (e.owner >= 0) this.players[e.owner].st.lost++;
    if (by >= 0 && by !== e.owner) this.players[by].st.kills++;
    const big = e.k === 'b' ? (d.w + d.h) / 2 : (d.size || d.r) / 14;
    this.events.push({ e: 'die', l: e.layer, x: Math.round(e.x), y: Math.round(e.y), t: e.ti, o: e.owner, f: +e.face.toFixed(2), z: +big.toFixed(1), k: e.k });
    // náklad
    if (e.cargo && e.cargo.length) {
      if (e.layer >= 0) for (const c of e.cargo) { const pos = this.freeSpot(e.layer, e.x + (this.rng() - .5) * 80, e.y + (this.rng() - .5) * 80); c.x = pos.x; c.y = pos.y; c.layer = e.layer; c.o = { t: 'idle' }; this.ents.set(c.id, c); }
      e.cargo = [];
    }
    this.removeEnt(e); e.hp = 0;
    if (e.k === 'b') { this.recalc(); }
  }
  recalc() {
    for (const p of this.players) { p.popCap = 0; p.popUsed = 0; p.pwProd = 0; p.pwUse = 0; }
    const add = (e) => {
      const d = this.def(e), p = this.players[e.owner]; if (!p) return;
      if (e.k === 'b') { if (e.built) { p.popCap += d.pop; if (d.power > 0) p.pwProd += d.power; else p.pwUse -= d.power; } for (const q of e.queue) if (q.res) p.popUsed += DEFS[q.t].pop; }
      else { p.popUsed += d.pop; if (e.cargo) for (const c of e.cargo) p.popUsed += DEFS[c.t].pop; }
    };
    for (const e of this.ents.values()) if (e.owner >= 0) add(e);
    for (const p of this.players) { p.popCap = Math.min(200, p.popCap); p.pf = p.pwUse <= p.pwProd || p.pwUse === 0 ? 1 : Math.max(.35, p.pwProd / p.pwUse); }
  }
  note(pid, n) { const p = this.players[pid]; if (p && p.human) p.notes.push(n); }
  // ---------- nábor / cena ----------
  canAfford(p, c) { for (const k in c) if ((p.res[k] || 0) < c[k]) return false; return true; }
  pay(p, c, sign = 1) { for (const k in c) p.res[k] = (p.res[k] || 0) - c[k] * sign; }
  // ---------- hlavní tik ----------
  step() {
    this.tick++;
    this.buildGrids();
    for (const ai of this.ais) ai.think();
    if (this.fun) stepEvents(this);
    // bouře
    if (this.tick % 20 === 0) for (const p of this.planets) { const B = BIOMES[p.biome]; if (!B.storm) continue; p.stormT--; if (p.stormT <= 0) { p.storm = p.storm ? 0 : 1; p.stormT = p.storm ? 25 + Math.floor(this.rng() * 20) : 70 + Math.floor(this.rng() * 90); } }
    const list = [...this.ents.values()];
    for (const e of list) { if (e.dead) continue; updateEntity(this, e); }
    // zpožděné zásahy
    const pend = this.pend.get(this.tick);
    if (pend) { this.pend.delete(this.tick); for (const im of pend) this.applyImpact(im); }
    if (this.tick % 10 === 0) this.recalc();
    this.updateVis();
    if (this.tick % 20 === 0) this.checkVictory();
    if (this.tick % 40 === 0) this.offers = this.offers.filter(o => this.tick - o.t < 1200);
  }
  schedule(delayTicks, im) { const t = this.tick + Math.max(0, delayTicks); let a = this.pend.get(t); if (!a) { a = []; this.pend.set(t, a); } a.push(im); }
  applyImpact(im) {
    const tg = this.ents.get(im.tid);
    this.events.push({ e: 'hit', l: im.layer, x: Math.round(tg ? tg.x : im.x), y: Math.round(tg ? tg.y : im.y), fx: im.fx, s: im.splash });
    if (im.splash > 0) {
      const cx = tg ? tg.x : im.x, cy = tg ? tg.y : im.y;
      this.near(im.layer, cx, cy, im.splash + 40, e => {
        if (e.dead || !this.hostile(im.owner, e.owner) || e.k === 'n') return;
        const dd = Math.hypot(e.x - cx, e.y - cy) - (e.k === 'b' ? 20 : this.def(e).r * .5); if (dd > im.splash) return;
        this.damage(e, im.dmg * (1 - Math.max(0, dd) / im.splash * .55), im.ty, im.sid, im.owner, im.mult);
      });
    } else if (tg && !tg.dead && tg.layer === im.layer) this.damage(tg, im.dmg, im.ty, im.sid, im.owner, im.mult);
  }
  checkVictory() {
    if (this.over) return;
    for (const p of this.players) {
      if (!p.alive) continue;
      let has = false;
      for (const e of this.ents.values()) if (e.owner === p.id && (e.k === 'b' || (e.k === 's' && DEFS[e.t].colony))) { has = true; break; }
      if (!has) {
        p.alive = false; this.events.push({ e: 'elim', p: p.id });
        for (const e of [...this.ents.values()]) if (e.owner === p.id) this.kill(e, -1);
      }
    }
    const alive = this.players.filter(p => p.alive);
    const teams = new Set(alive.map(p => p.team));
    if (teams.size <= 1 && this.players.length > 1) this.over = { team: alive.length ? alive[0].team : -1, tick: this.tick, players: alive.map(p => p.id) };
  }
  // ---------- příkazy ----------
  own(pid, id) { const e = this.ents.get(id); return e && e.owner === pid && !e.dead ? e : null; }
  command(pid, c) {
    const p = this.players[pid]; if (!p || !p.alive || this.over) return false;
    const fn = this['cmd_' + c.c]; if (!fn) return false;
    try { return fn.call(this, p, c) !== false; } catch (err) { console.error('cmd error', c, err); return false; }
  }
  units(pid, ids) { const r = []; for (const id of ids || []) { const e = this.own(pid, id); if (e && (e.k === 'u' || e.k === 's')) r.push(e); } return r; }
  formation(list, cx, cy, layer) {
    const n = list.length; if (n === 1) return [{ x: cx, y: cy }];
    const maxr = Math.max(...list.map(e => this.def(e).r)); const sp = layer < 0 ? Math.max(60, maxr * 2.2) : Math.max(26, maxr * 2.1);
    const slots = []; const cols = Math.ceil(Math.sqrt(n * 1.2));
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols; slots.push({ x: cx + (c - (cols - 1) / 2) * sp, y: cy + (r - (Math.ceil(n / cols) - 1) / 2) * sp }); }
    // seřadit sloty od středu ven a jednotky podle vzdálenosti
    slots.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    return slots;
  }
  cmd_move(p, c) {
    const list = this.units(p.id, c.ids).filter(e => e.layer === (c.layer ?? e.layer)); if (!list.length) return false;
    const layer = list[0].layer; const mode = c.mode || 'move';
    const groups = new Map(); for (const e of list) { const g = groups.get(e.layer) || []; g.push(e); groups.set(e.layer, g); }
    for (const [ly, ls] of groups) {
      ls.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      const slots = this.formation(ls, c.x, c.y, ly);
      ls.forEach((e, i) => {
        let { x, y } = slots[i];
        if (ly >= 0) { const pl = this.planets[ly]; x = Math.max(TILE * 2, Math.min((pl.w - 2) * TILE, x)); y = Math.max(TILE * 2, Math.min((pl.h - 2) * TILE, y)); const d = this.def(e); if (!d.fly) { const s = this.freeSpot(ly, x, y); x = s.x; y = s.y; } }
        else { x = Math.max(60, Math.min(this.space.W - 60, x)); y = Math.max(60, Math.min(this.space.H - 60, y)); }
        if (e.k === 's' && e.landed) return;
        e.o = { t: mode === 'patrol' ? 'patrol' : mode === 'amove' ? 'amove' : 'move', x, y, x0: e.x, y0: e.y, dir: 1 };
        if (e.k === 'u') e.g = null;
      });
    }
    return true;
  }
  cmd_attack(p, c) {
    const t = this.ents.get(c.tid); if (!t || t.k === 'n' || !this.hostile(p.id, t.owner)) return false;
    let any = false;
    for (const e of this.units(p.id, c.ids)) { const d = this.def(e); if (!d.w) continue; if (e.k === 's' && e.landed) continue; e.o = { t: 'attack', tid: t.id }; any = true; }
    return any;
  }
  cmd_stop(p, c) { for (const e of this.units(p.id, c.ids)) { if (e.k === 's' && e.landed) continue; e.o = { t: 'idle' }; e.g = null; } }
  cmd_hold(p, c) { for (const e of this.units(p.id, c.ids)) e.o = { t: 'hold' }; }
  cmd_gather(p, c) {
    const nd = this.ents.get(c.nid); if (!nd || nd.k !== 'n') return false;
    for (const e of this.units(p.id, c.ids)) { const d = this.def(e); if (!d.worker || e.layer !== nd.layer) continue; e.o = { t: 'gather' }; e.g = { st: 0, nid: nd.id, ct: DEFS[nd.t].res, carry: 0, t: 0 }; }
  }
  canPlace(p, key, tx, ty) {
    const d = DEFS[key]; if (!d || d.k !== 'b' || d.race !== p.race || d.era > p.era) return 'era';
    return null;
  }
  placeCheck(pid, layer, key, tx, ty) {
    const d = DEFS[key], pl = this.planets[layer], p = this.players[pid];
    if (d.era > p.era || d.race !== p.race) return 'tech';
    if (tx < 1 || ty < 1 || tx + d.w > pl.w - 1 || ty + d.h > pl.h - 1) return 'bounds';
    let explored = false;
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
      const i = (ty + y) * pl.w + tx + x;
      if (!TBUILD[pl.tiles[i]] || pl.blocked[i]) return 'blocked';
      if (this.vis[pid][layer + 1][i] > 0) explored = true;
    }
    if (!explored) return 'unexplored';
    for (const e of this.ents.values()) if (e.layer === layer && e.k === 'u' && e.owner !== pid && this.hostile(pid, e.owner)) { if (e.x > tx * TILE && e.x < (tx + d.w) * TILE && e.y > ty * TILE && e.y < (ty + d.h) * TILE) return 'enemy'; }
    if (d.role !== 'hq') { // musí být blízko vlastní budovy
      let near = false; const cx = tx + d.w / 2, cy = ty + d.h / 2;
      for (const e of this.ents.values()) if (e.k === 'b' && e.owner === pid && e.layer === layer && e.built && Math.hypot(e.x / TILE - cx, e.y / TILE - cy) < 20) { near = true; break; }
      if (!near) return 'range';
    }
    return null;
  }
  cmd_build(p, c) {
    const wk = this.units(p.id, c.ids).filter(e => this.def(e).worker); if (!wk.length) return false;
    const key = c.type; const d = DEFS[key]; if (!d || d.k !== 'b') return false;
    const layer = wk[0].layer; if (layer < 0) return false;
    const err = this.placeCheck(p.id, layer, key, c.tx, c.ty);
    if (err) { this.note(p.id, { k: 'err', m: 'place_' + err }); return false; }
    if (!this.canAfford(p, d.c)) { this.note(p.id, { k: 'err', m: 'res' }); return false; }
    this.pay(p, d.c);
    const b = this.spawn(key, p.id, layer, 0, 0, { tx: c.tx, ty: c.ty });
    const dr = this.def(wk[0]);
    if (d.auto) { // Xeno: dělník se promění v budovu
      const w = wk[0]; this.removeEnt(w); b.auto = true;
      for (const o of wk.slice(1)) o.o = { t: 'idle' };
    } else for (const w of wk) { w.o = { t: 'build', bid: b.id }; w.g = null; }
    this.recalc(); return true;
  }
  cmd_assist(p, c) { const b = this.own(p.id, c.bid); if (!b || b.k !== 'b' || b.built) return false; for (const w of this.units(p.id, c.ids)) if (this.def(w).worker && w.layer === b.layer) { w.o = { t: 'build', bid: b.id }; w.g = null; } }
  cmd_produce(p, c) {
    const b = this.own(p.id, c.bid); if (!b || b.k !== 'b' || !b.built) return false;
    const d = this.def(b), td = DEFS[c.type]; if (!td) return false;
    if (!((d.prod && d.prod.includes(c.type)) || (d.prodShip && d.prodShip.includes(c.type)))) return false;
    if (td.era > p.era) return false; if (b.queue.length >= 6) return false;
    if (!this.canAfford(p, td.c)) { this.note(p.id, { k: 'err', m: 'res' }); return false; }
    this.pay(p, td.c); b.queue.push({ t: c.type, left: td.time, total: td.time, res: false }); return true;
  }
  cmd_cancel(p, c) {
    const b = this.own(p.id, c.bid); if (!b || b.k !== 'b') return false;
    if (c.res) { if (b.res) { this.pay(p, TECHS[b.res.id].c, -1); b.res = null; } return true; }
    const q = b.queue[c.i]; if (!q) return false; this.pay(p, DEFS[q.t].c, -1); b.queue.splice(c.i, 1); this.recalc(); return true;
  }
  cmd_research(p, c) {
    const b = this.own(p.id, c.bid); if (!b || b.k !== 'b' || !b.built || b.res) return false;
    const t = TECHS[c.tech]; if (!t) return false; const d = this.def(b);
    if (t.at !== d.role) return false;
    if (t.kind === 'era' && t.lvl !== p.era + 1) return false;
    if (t.kind === 'up') { if (p.up[t.up] >= t.lvl || p.up[t.up] !== t.lvl - 1) return false; if (p.era < t.era) return false; }
    for (const e of this.ents.values()) if (e.owner === p.id && e.k === 'b' && e.res && e.res.id === c.tech) return false;
    if (!this.canAfford(p, t.c)) { this.note(p.id, { k: 'err', m: 'res' }); return false; }
    this.pay(p, t.c); b.res = { id: c.tech, left: t.time, total: t.time }; return true;
  }
  cmd_rally(p, c) { const b = this.own(p.id, c.bid); if (b && b.k === 'b') b.rally = { x: c.x, y: c.y }; }
  cmd_board(p, c) {
    const t = this.own(p.id, c.tid); if (!t || t.k !== 's' || !t.landed) return false;
    for (const e of this.units(p.id, c.ids)) if (e.k === 'u' && e.layer === t.layer && !this.def(e).fly) { e.o = { t: 'board', tid: t.id }; e.g = null; }
  }
  cmd_loadnear(p, c) {
    const t = this.own(p.id, c.tid); if (!t || t.k !== 's' || !t.landed) return false;
    const d = this.def(t); let room = d.cap - t.cargo.reduce((s, x) => s + DEFS[x.t].pop, 0);
    const cand = []; this.near(t.layer, t.x, t.y, 12 * TILE, e => { if (e.owner === p.id && e.k === 'u' && !DEFS[e.t].fly && e.o.t !== 'board') cand.push(e); });
    cand.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
    for (const e of cand) { const pp = this.def(e).pop; if (pp <= room) { room -= pp; e.o = { t: 'board', tid: t.id }; e.g = null; } }
  }
  unloadShip(t) {
    const out = []; const d = this.def(t);
    t.cargo.forEach((c, i) => {
      const a = i / Math.max(1, t.cargo.length) * 6.283, rr = d.r + 24 + (i % 3) * 14;
      const pos = this.freeSpot(t.layer, t.x + Math.cos(a) * rr, t.y + Math.sin(a) * rr);
      c.x = pos.x; c.y = pos.y; c.layer = t.layer; c.o = { t: 'idle' }; this.ents.set(c.id, c); out.push(c);
    });
    t.cargo = []; this.recalc(); return out;
  }
  cmd_unload(p, c) { const t = this.own(p.id, c.id); if (!t || t.k !== 's' || !t.landed || !t.cargo.length) return false; this.unloadShip(t); }
  cmd_takeoff(p, c) {
    for (const e of this.units(p.id, c.ids)) if (e.k === 's' && e.landed && e.trans <= 0) { e.trans = 2.6; e.o = { t: 'takeoff' }; }
  }
  cmd_land(p, c) {
    const pl = this.planets[c.p]; if (!pl) return false;
    for (const e of this.units(p.id, c.ids)) {
      const d = this.def(e); if (e.k !== 's' || !d.canLand || e.landed) continue;
      e.o = { t: 'land', p: c.p, lx: c.lx, ly: c.ly, unload: c.unload !== false };
    }
  }
  cmd_colonize(p, c) {
    const s = this.own(p.id, c.id); if (!s || s.k !== 's' || !s.landed || !this.def(s).colony || s.trans > 0) return false;
    const key = `${p.race}_b_hq`, d = DEFS[key], pl = this.planets[s.layer];
    const spot = this.openSpot(s.layer, s.x - 2 * TILE, s.y - 2 * TILE, 2);
    let tx = spot ? Math.round(spot.x / TILE) : -1, ty = spot ? Math.round(spot.y / TILE) : -1;
    let ok = !!spot; for (let y = 0; y < d.h && ok; y++) for (let x = 0; x < d.w; x++) { const i = (ty + y) * pl.w + tx + x; if (!TBUILD[pl.tiles[i]] || pl.blocked[i]) { ok = false; break; } }
    if (!ok) { // zkus širší okolí
      ok = false; const o = this.openSpot(s.layer, s.x, s.y, 3); if (o) { tx = Math.round(o.x / TILE) - 1; ty = Math.round(o.y / TILE) - 1; ok = true; for (let y = 0; y < d.h && ok; y++) for (let x = 0; x < d.w; x++) { const i = (ty + y) * pl.w + tx + x; if (!TBUILD[pl.tiles[i]] || pl.blocked[i]) { ok = false; break; } } }
    }
    for (const e of this.ents.values()) if (e.k === 'b' && e.layer === s.layer && this.hostile(p.id, e.owner) && Math.hypot(e.x - s.x, e.y - s.y) < 12 * TILE) ok = false;
    if (!ok) { this.note(p.id, { k: 'err', m: 'colonize' }); return false; }
    const cargo = s.cargo; s.cargo = []; this.kill(s, -1); this.players[p.id].st.lost--;
    const hq = this.spawn(key, p.id, pl.id, 0, 0, { tx, ty }); this.finishBuilding(hq); hq.hp = d.hp * .6;
    for (let i = 0; i < 3; i++) { const pos = this.freeSpot(pl.id, hq.x + Math.cos(i * 2.1) * 110, hq.y + Math.sin(i * 2.1) * 110); this.spawn(`${p.race}_worker`, p.id, pl.id, pos.x, pos.y); }
    this.note(p.id, { k: 'colony', l: pl.id });
    this.recalc(); return true;
  }
  cmd_ability(p, c) {
    for (const e of this.units(p.id, c.ids)) {
      const d = this.def(e); if (!d.boost || e.k !== 'u') continue; if (p.up.racial < 1) continue;
      if ((e.boostCd || 0) > 0 || e.hp < e.mhp * .25) continue;
      e.boostT = 8; e.boostCd = 22; e.hp -= e.mhp * .08;
      this.events.push({ e: 'fx', l: e.layer, x: Math.round(e.x), y: Math.round(e.y), fx: 'boost' });
    }
  }
  cmd_dipl(p, c) {
    const to = this.players[c.to]; if (!to || to.id === p.id || !to.alive) return false;
    if (c.act === 'propose') { if (this.ally[p.id][to.id]) return false; this.offers = this.offers.filter(o => !(o.from === p.id && o.to === to.id)); this.offers.push({ from: p.id, to: to.id, t: this.tick }); this.note(to.id, { k: 'offer', from: p.id });
      if (to.ai) { const ok = this.rng() < .35; if (ok) this.cmd_dipl(to, { act: 'accept', to: p.id }); } }
    else if (c.act === 'accept') { const o = this.offers.find(o => o.from === to.id && o.to === p.id); if (!o) return false; this.offers = this.offers.filter(x => x !== o); this.ally[p.id][to.id] = this.ally[to.id][p.id] = true; this.note(p.id, { k: 'allied', p: to.id }); this.note(to.id, { k: 'allied', p: p.id }); }
    else if (c.act === 'decline') { this.offers = this.offers.filter(o => !(o.from === to.id && o.to === p.id)); }
    else if (c.act === 'break') { if (p.team === to.team && this.setup.teamsLocked) return false; this.ally[p.id][to.id] = this.ally[to.id][p.id] = false; this.note(to.id, { k: 'broke', p: p.id }); }
    return true;
  }
  cmd_give(p, c) {
    const to = this.players[c.to]; if (!to || !this.ally_(p.id, to.id) || to.id === p.id) return false;
    for (const k of RES) { const v = Math.max(0, Math.min(p.res[k], Math.floor(c.res?.[k] || 0))); p.res[k] -= v; to.res[k] += v; }
    this.note(to.id, { k: 'gift', from: p.id });
  }
  cmd_trade(p, c) { // směna na galaktickém trhu 100 : 70
    if (!RES.includes(c.from) || !RES.includes(c.to) || c.from === c.to) return false;
    const a = Math.min(Math.floor(c.amt || 100), Math.floor(p.res[c.from])); if (a < 10) return false;
    p.res[c.from] -= a; p.res[c.to] += Math.floor(a * .7);
  }
  cmd_surrender(p) { for (const e of [...this.ents.values()]) if (e.owner === p.id && e.k === 'b') this.kill(e, -1); }

  // ---------- snímek pro hráče ----------
  snapshot(pid, full) {
    const p = this.players[pid]; const ents = [];
    for (const e of this.ents.values()) {
      if (e.layer === -2) continue;
      const mine = e.owner === pid || this.ally_(e.owner, pid);
      if (!mine) {
        if (e.k === 'n') { const v = this.vis[pid][e.layer + 1], pl = this.planets[e.layer]; if (v[((e.y / TILE) | 0) * pl.w + ((e.x / TILE) | 0)] !== 2) continue; }
        else if (!this.seen(pid, e)) continue;
      }
      let fl = e.flags | 0;
      if (this.tick - e.shotT < 5) fl |= 2;
      if (e.k === 'b' && !e.built) fl |= 4;
      if (e.landed) fl |= 8; if (e.trans > 0) fl |= 128; if (e.boostT > 0) fl |= 16;
      if (e.g && e.g.carry > 0) fl |= 32; if (e.g && e.g.st === 1) fl |= 64;
      if (e.mv) fl |= 1;
      if (e.rank) fl |= e.rank << 8;
      let ex = null;
      if (e.k === 'n') ex = [Math.round(e.amount)];
      else if (e.k === 'b') { ex = { pr: +e.prog.toFixed(3) }; if (e.owner === pid) { ex.q = e.queue.map(q => [TYPE_IDX[q.t], +(1 - q.left / q.total).toFixed(2), q.res ? 1 : 0]); if (e.res) ex.rs = [e.res.id, +(1 - e.res.left / e.res.total).toFixed(2)]; if (e.rally) ex.rl = [Math.round(e.rally.x), Math.round(e.rally.y)]; } }
      else if (e.k === 's') { if (e.cargo.length) ex = { cg: e.cargo.map(c => [TYPE_IDX[c.t], +(c.hp / c.mhp).toFixed(2)]) }; }
      else if (e.g && e.g.carry > 0) ex = { ct: e.g.ct };
      ents.push([e.id, e.ti, e.owner, e.layer, Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10, +e.face.toFixed(2), Math.ceil(e.hp), Math.ceil(e.sh), fl, +(e.tf || 0).toFixed(2), ex]);
    }
    const evs = [];
    for (const ev of this.events) {
      if (ev.e === 'elim') { evs.push(ev); continue; }
      if (ev.l < 0) { const v = this.vis[pid][0]; if (v[((ev.y / SCELL) | 0) * this.scw + ((ev.x / SCELL) | 0)] === 2 || (ev.a && v[((ev.a[1] / SCELL) | 0) * this.scw + ((ev.a[0] / SCELL) | 0)] === 2)) evs.push(ev); }
      else { const pl = this.planets[ev.l], v = this.vis[pid][ev.l + 1]; const tx = Math.max(0, Math.min(pl.w - 1, ((ev.x ?? ev.a[0]) / TILE) | 0)), ty = Math.max(0, Math.min(pl.h - 1, ((ev.y ?? ev.a[1]) / TILE) | 0)); if (v[ty * pl.w + tx] === 2) evs.push(ev); }
    }
    const notes = p.notes; p.notes = [];
    return {
      tick: this.tick, res: p.res, era: p.era, up: p.up, pop: [p.popUsed, p.popCap], pw: [p.pwProd, p.pwUse], alive: this.players.map(q => q.alive), ally: this.ally, offers: this.offers.filter(o => o.to === pid || o.from === pid),
      storm: this.planets.map(q => q.storm), ents, ev: evs, notes, over: this.over,
      cr: this.crates.map(c => [c.id, c.l, c.x, c.y]), mt: this.meteors.map(m => [m.l, m.x, m.y, m.r, Math.max(0, m.at - this.tick)]),
      stats: this.players.map(q => [q.st.kills, q.st.lost, q.st.built, q.era, q.popUsed]), planetsOwned: this.planets.map(pl => { const o = new Set(); for (const e of this.ents.values()) if (e.k === 'b' && e.layer === pl.id && e.built) o.add(e.owner); return [...o]; }),
    };
  }
  clearEvents() { this.events.length = 0; }
  // statické informace pro klienta
  staticInfo() {
    return {
      seed: this.setup.seed, players: this.players.map(p => ({ id: p.id, name: p.name, race: p.race, color: p.color, team: p.team, ai: p.ai, biome: p.biome })),
      planets: this.planets.map(p => ({ id: p.id, biome: p.biome, w: p.w, h: p.h, x: p.x, y: p.y, r: p.r, name: p.name, seed: p.seed, tiles: Buffer_b64(p.tiles) })),
      space: { W: this.space.W, H: this.space.H, rocks: this.space.rocks, moons: this.space.moons },
    };
  }
}
function Buffer_b64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return typeof btoa === 'function' ? btoa(s) : Buffer.from(u8).toString('base64'); }
export function decodeTiles(b64) { const s = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary'); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
