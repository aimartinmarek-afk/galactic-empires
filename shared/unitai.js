// Chování entit: pohyb, boj, těžba, stavba, výroba, lodě, přistání.
import { TILE, DT, TSPEED, TPASS, DEFS, TYPE_IDX, TECHS, RES } from './data.js';
import { veteranHeal } from './events.js';

const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function turn(a, b, max) { const d = angDiff(a, b); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const CARRY = { iron: 10, crystal: 8, fuel: 8, gold: 8, ame: 8 };

export function updateEntity(g, e) {
  const d = g.def(e);
  if (e.k === 'n') return;
  if (e.k === 'b') return updateBuilding(g, e, d);
  // společné: regenerace
  if (e.hp < e.mhp && d.regen && g.tick - e.hurt > 80) e.hp = Math.min(e.mhp, e.hp + e.mhp * d.regen * DT);
  if (d.sh && e.sh < d.sh && g.tick - e.hurt > 80) e.sh = Math.min(d.sh, e.sh + d.sh * (d.race === 'krys' && g.players[e.owner]?.up.racial ? .18 : .06) * DT);
  if (e.cd > 0) e.cd -= DT;
  veteranHeal(g, e);
  if (e.boostT > 0) e.boostT -= DT; if (e.boostCd > 0) e.boostCd -= DT;
  if (e.k === 's') return updateShip(g, e, d);
  updateGround(g, e, d);
}

// ---------- zbraně a cílení ----------
function targetClass(g, e) {
  const d = g.def(e);
  if (e.k === 'b') return 'g';
  if (e.k === 's') return e.layer < 0 ? 's' : 'g';
  return d.fly ? 'a' : 'g';
}
function canHit(g, a, d, t) {
  const w = d.w; if (!w) return false;
  if (t.k === 'n' || t.dead || t.trans > 0) return false;
  if (w.orbit) return t.layer < 0 && t.k === 's';
  const c = targetClass(g, t);
  if (a.layer === t.layer) { if (c === 'g') return !!w.g || (w.s && t.k === 's' && t.landed); if (c === 'a') return !!w.a; if (c === 's') return !!w.s; return false; }
  // bombardování z oběžné dráhy
  if (a.layer < 0 && t.layer >= 0 && w.b) return c === 'g' && g.orbitOf(a.x, a.y) === t.layer;
  return false;
}
function rangeTo(g, a, d, t) {
  if (d.w.orbit) { const p = g.planets[a.layer]; return Math.hypot(p.x - t.x, p.y - t.y) - (p.r + 360); }
  if (a.layer !== t.layer) return 0;
  const tr = t.k === 'b' ? Math.max(g.def(t).w, g.def(t).h) * 14 : g.def(t).r;
  return dist(a, t) - tr * .8 - d.r * .3;
}
function findTarget(g, a, d, range, ground = true) {
  let best = null, bs = 1e12;
  const consider = (t) => {
    if (t.dead || !g.hostile(a.owner, t.owner)) return;
    if (!canHit(g, a, d, t)) return;
    const dd = a.layer === t.layer ? rangeTo(g, a, d, t) : 0;
    if (dd > range) return;
    if (!g.seen(a.owner, t)) return;
    const td = g.def(t);
    let sc = dd + (td.w ? 0 : 140) + (t.k === 'b' && !td.w ? 120 : 0);
    if (t.k === 'u' && td.worker) sc += 60;
    if (sc < bs) { bs = sc; best = t; }
  };
  if (d.w.orbit) { for (const t of g.ents.values()) if (t.layer < 0 && t.k === 's') { const p = g.planets[a.layer]; if (Math.hypot(p.x - t.x, p.y - t.y) < p.r + 360) consider(t); } return best; }
  g.near(a.layer, a.x, a.y, range + 120, consider);
  return best;
}
function fire(g, a, d, t) {
  const w = d.w, owner = g.players[a.owner];
  let rof = 1, dm = 1;
  if (a.boostT > 0) rof *= 1.4;
  if (owner) { dm *= 1 + owner.up.weap * .12; if (a.k === 'b') rof *= owner.pf; if (owner.up.racial && d.race === 'mek') rof *= 1.08; }
  a.cd = w.cd / rof;
  a.shotT = g.tick;
  const tx = t.x, ty = t.y;
  a.tf = Math.atan2(ty - a.y, tx - a.x);
  const dd = Math.hypot(tx - a.x, ty - a.y), delay = w.sp > 0 ? Math.ceil(dd / w.sp * 20) : 0;
  const bomb = a.layer !== t.layer;
  for (let i = 0; i < (w.n || 1); i++) {
    g.schedule(delay + (i ? 1 : 0), { sid: a.id, tid: t.id, dmg: w.dmg * dm, ty: w.ty, splash: w.splash, owner: a.owner, layer: t.layer, x: tx, y: ty, fx: w.fx, mult: bomb ? .6 : 1 });
  }
  const ev = { e: 'shot', l: a.layer, a: [Math.round(a.x), Math.round(a.y)], b: [Math.round(tx), Math.round(ty)], fx: w.fx, s: a.id, n: w.n || 1, ti: a.ti, sp: w.sp };
  if (bomb) { ev.l = t.layer; ev.a = [Math.round(tx + (g.rng() - .5) * 400), Math.round(ty - 900)]; ev.orb = 1; }
  g.events.push(ev);
}

// ---------- pozemní jednotky ----------
function updateGround(g, u, d) {
  const o = u.o; u.mv = 0;
  const own = g.players[u.owner];
  // uvnitř zablokované dlaždice? vytlačit
  if (!d.fly && !g.walkableXY(u.layer, u.x, u.y) && g.tick % 5 === 0) { const s = g.freeSpot(u.layer, u.x, u.y); u.x = s.x; u.y = s.y; }
  // nebezpečný terén
  if (g.tick % 10 === 0 && !d.fly) { const pl = g.planets[u.layer]; if (pl.tiles[((u.y / TILE) | 0) * pl.w + ((u.x / TILE) | 0)] === 2) { const hz = { lava: 1, toxic: 1 }[pl.biome]; if (hz && !(d.race === 'xeno' && pl.biome === 'toxic')) g.damage(u, 2, 'flame', null, -1, 1); } }
  // léčení / opravy
  if (d.heal && g.tick % 5 === 0) {
    let best = null, bd = 1e9; g.near(u.layer, u.x, u.y, 260, t => { if (t === u || t.dead || t.owner !== u.owner || t.hp >= t.mhp || t.k === 'n') return; if (t.k === 'b' && !d.repairs) return; if (t.k === 's') return; const dd = dist(u, t); if (dd < bd) { bd = dd; best = t; } });
    if (best) {
      u.healT = best.id;
      if (bd > 80) { if (o.t === 'idle') steer(g, u, d, best.x, best.y, 60); }
      else { best.hp = Math.min(best.mhp, best.hp + d.heal * DT * 5); u.shotT = g.tick; u.tf = Math.atan2(best.y - u.y, best.x - u.x); g.events.push({ e: 'shot', l: u.layer, a: [Math.round(u.x), Math.round(u.y)], b: [Math.round(best.x), Math.round(best.y)], fx: d.race === 'mek' ? 'repair' : 'heal', s: u.id, n: 1, ti: u.ti, sp: 0, heal: 1 }); }
    }
  }
  const w = d.w, range = w ? w.rng : 0;
  const stopAt = w ? Math.max(20, range * .85) : 20;
  switch (o.t) {
    case 'idle': {
      if (w) {
        let t = u.tgt && g.ents.get(u.tgt); if (!t || t.dead || !canHit(g, u, d, t) || rangeTo(g, u, d, t) > range + 6) { t = null; u.tgt = 0; }
        if (!t && g.tick % 5 === (u.id % 5)) { t = findTarget(g, u, d, d.worker ? range : Math.max(range, d.sight * TILE * .8)); if (t) u.tgt = t.id; }
        if (t) {
          const rr = rangeTo(g, u, d, t);
          if (rr > range * .95 && !d.worker && !(u.chase > 90)) { u.chase = (u.chase || 0) + 1; steer(g, u, d, t.x, t.y, 0, true); }
          else { aim(u, t); if (u.cd <= 0 && rr <= range) fire(g, u, d, t); }
        } else u.chase = 0;
      }
      break;
    }
    case 'hold': { if (w) { let t = u.tgt && g.ents.get(u.tgt); if (!t || t.dead || !canHit(g, u, d, t) || rangeTo(g, u, d, t) > range) { t = findTarget(g, u, d, range); u.tgt = t ? t.id : 0; } if (t) { aim(u, t); if (u.cd <= 0) fire(g, u, d, t); } } break; }
    case 'move': case 'amove': case 'patrol': {
      const att = o.t !== 'move';
      let t = null;
      if (w) { t = u.tgt && g.ents.get(u.tgt); if (!t || t.dead || !canHit(g, u, d, t) || rangeTo(g, u, d, t) > (att ? Math.max(range, d.sight * TILE * .8) : range)) { t = null; u.tgt = 0; } if (!t && g.tick % 4 === (u.id % 4)) { t = findTarget(g, u, d, att ? Math.max(range, d.sight * TILE * .8) : range); if (t) u.tgt = t.id; } }
      if (t && att && !d.worker) {
        const rr = rangeTo(g, u, d, t);
        if (rr > range * .9) steer(g, u, d, t.x, t.y, 0, true); else { aim(u, t); if (u.cd <= 0) fire(g, u, d, t); }
      } else {
        if (t && !att) { aim(u, t); if (u.cd <= 0 && rangeTo(g, u, d, t) <= range) fire(g, u, d, t); }
        const arrived = steer(g, u, d, o.x, o.y, 14);
        if (arrived || u.stuck > 30) {
          if (o.t === 'patrol' && arrived) { const nx = o.x0, ny = o.y0; o.x0 = o.x; o.y0 = o.y; o.x = nx; o.y = ny; u.stuck = 0; }
          else { u.o = { t: 'idle' }; u.stuck = 0; }
        }
      }
      break;
    }
    case 'attack': {
      const t = g.ents.get(o.tid);
      if (!t || t.dead || !g.hostile(u.owner, t.owner) || !g.seen(u.owner, t) && dist(u, t) > d.sight * TILE * 1.5) { u.o = { t: 'idle' }; break; }
      if (!w || !canHit(g, u, d, t)) { u.o = { t: 'idle' }; break; }
      const rr = rangeTo(g, u, d, t);
      if (rr > range * .9) steer(g, u, d, t.x, t.y, 0, true); else { aim(u, t); if (u.cd <= 0) fire(g, u, d, t); }
      break;
    }
    case 'gather': return gather(g, u, d);
    case 'build': return doBuild(g, u, d);
    case 'board': return doBoard(g, u, d);
  }
  separate(g, u, d);
  u.anim += u.mv ? DT * 6 : 0;
}
function aim(u, t) { u.tf = Math.atan2(t.y - u.y, t.x - u.x); }

// pohyb po pole směrů, vrací true při příchodu
function steer(g, u, d, gx, gy, stop, chase) {
  const dx = gx - u.x, dy = gy - u.y, dd = Math.hypot(dx, dy);
  if (dd <= stop) return true;
  let tx = gx, ty = gy;
  if (!d.fly && !g.los(u.layer, u.x, u.y, gx, gy)) { const n = g.fieldNext(u.layer, u.x, u.y, gx, gy); if (n) { tx = n.x; ty = n.y; } }
  const a = Math.atan2(ty - u.y, tx - u.x);
  u.face = turn(u.face, a, 9 * DT);
  const own = g.players[u.owner];
  let sp = d.spd * (d.fly ? 1 : TSPEED[g.tileAt(u.layer, u.x, u.y)] || .5) * (1 + (own ? own.up.log * .06 : 0)) * (u.boostT > 0 ? 1.4 : 1);
  if (d.race === 'xeno' && own && own.up.racial) sp *= 1.1;
  const step = Math.min(sp * DT, Math.max(0, dd - stop * .5));
  const ex = Math.cos(a) * step, ey = Math.sin(a) * step;
  const ox = u.x, oy = u.y;
  if (d.fly) { u.x += ex; u.y += ey; }
  else {
    if (g.walkableXY(u.layer, u.x + ex, u.y + ey) || !g.walkableXY(u.layer, u.x, u.y)) { u.x += ex; u.y += ey; }
    else if (g.walkableXY(u.layer, u.x + ex, u.y)) u.x += ex;
    else if (g.walkableXY(u.layer, u.x, u.y + ey)) u.y += ey;
  }
  const moved = Math.hypot(u.x - ox, u.y - oy);
  u.mv = moved > 0 ? 1 : 0;
  if (moved < step * .3) u.stuck++; else u.stuck = Math.max(0, u.stuck - 2);
  return false;
}
function separate(g, u, d) {
  let px = 0, py = 0; const r = d.r;
  g.near(u.layer, u.x, u.y, r * 2 + 30, n => {
    if (n === u || n.k !== 'u' || n.dead) return; const nd = g.def(n);
    if (!!nd.fly !== !!d.fly) return;
    const dx = u.x - n.x, dy = u.y - n.y, dd = Math.hypot(dx, dy) || .01, mn = (r + nd.r) * .85;
    if (dd < mn) { const k = (mn - dd) / dd * (u.o.t === 'idle' ? .55 : .35); px += dx * k; py += dy * k; }
  });
  if (px || py) { const m = Math.hypot(px, py), c = Math.min(m, 3) / m; const nx = u.x + px * c, ny = u.y + py * c; if (d.fly || g.walkableXY(u.layer, nx, ny)) { u.x = nx; u.y = ny; } }
}

// ---------- těžba ----------
function gather(g, u, d) {
  const gs = u.g; if (!gs) { u.o = { t: 'idle' }; return; }
  const own = g.players[u.owner];
  if (gs.st === 0) {
    let nd = g.ents.get(gs.nid);
    if (!nd) { // najít nejbližší nález stejného typu
      let best = null, bd = 1e9; for (const e of g.ents.values()) if (e.k === 'n' && e.layer === u.layer && DEFS[e.t].res === gs.ct) { const dd = dist(u, e); if (dd < bd && dd < 30 * TILE) { bd = dd; best = e; } }
      if (!best) { u.o = { t: 'idle' }; u.g = null; return; } gs.nid = best.id; nd = best;
    }
    if (gs.carry > 0) { gs.st = 2; return; }
    if (steer(g, u, d, nd.x, nd.y, 22 + d.r)) { gs.st = 1; gs.t = 2.4 / (1 + own.up.eco * .3); u.face = Math.atan2(nd.y - u.y, nd.x - u.x); }
    else if (u.stuck > 60) { u.stuck = 0; gs.t = 0; gs.st = 1; }
  } else if (gs.st === 1) {
    const nd = g.ents.get(gs.nid); if (!nd) { gs.st = 0; return; }
    gs.t -= DT;
    if (gs.t <= 0) {
      const take = Math.min(CARRY[gs.ct] + own.up.eco * 3, nd.amount); nd.amount -= take; gs.carry = take;
      if (nd.amount <= 0) g.removeEnt(nd);
      gs.st = 2;
    }
  } else if (gs.st === 2) {
    let best = null, bd = 1e9;
    for (const e of g.ents.values()) if (e.k === 'b' && e.owner === u.owner && e.layer === u.layer && e.built && g.def(e).drop) { const dd = dist(u, e); if (dd < bd) { bd = dd; best = e; } }
    if (!best) { u.o = { t: 'idle' }; return; }
    const bd2 = g.def(best), stop = Math.max(bd2.w, bd2.h) * 16 + d.r + 10;
    if (steer(g, u, d, best.x, best.y, stop)) {
      const amt = gs.carry * own.bonus; own.res[gs.ct] += amt; own.st.gathered += gs.carry; gs.carry = 0; gs.st = 0;
    } else if (u.stuck > 60) { u.stuck = 0; own.res[gs.ct] += gs.carry * own.bonus; gs.carry = 0; gs.st = 0; }
  }
  separate(g, u, d); u.anim += u.mv ? DT * 6 : 0;
}
// ---------- stavba ----------
function doBuild(g, u, d) {
  const b = g.ents.get(u.o.bid);
  if (!b || b.dead || b.built) { u.o = { t: 'idle' }; return; }
  const bd = g.def(b), stop = Math.max(bd.w, bd.h) * 16 + d.r + 6;
  if (!steer(g, u, d, b.x, b.y, stop)) { if (u.stuck > 80) { u.o = { t: 'idle' }; } separate(g, u, d); return; }
  u.face = Math.atan2(b.y - u.y, b.x - u.x); u.working = g.tick; u.shotT = g.tick;
  const own = g.players[u.owner];
  b.prog = Math.min(1, b.prog + DT / bd.time * (own.bonus > 1 ? 1.15 : 1) * (d.race === 'mek' ? 1.1 : 1)); b.hp = Math.min(bd.hp, bd.hp * (.1 + .9 * b.prog)); b.lastBuild = g.tick;
}
// ---------- nástup do lodi ----------
function doBoard(g, u, d) {
  const t = g.ents.get(u.o.tid);
  if (!t || t.dead || !t.landed || t.trans > 0) { u.o = { t: 'idle' }; return; }
  const td = g.def(t);
  if (steer(g, u, d, t.x, t.y, td.r + d.r)) {
    const room = td.cap - t.cargo.reduce((s, x) => s + DEFS[x.t].pop, 0);
    if (room >= d.pop) { g.ents.delete(u.id); u.layer = -2; t.cargo.push(u); g.events.push({ e: 'fx', l: t.layer, x: Math.round(u.x), y: Math.round(u.y), fx: 'beam' }); }
    else u.o = { t: 'idle' };
  } else separate(g, u, d);
  u.anim += u.mv ? DT * 6 : 0;
}

// ---------- lodě ----------
function updateShip(g, s, d) {
  const o = s.o; s.mv = 0;
  if (s.trans > 0) { s.trans -= DT; if (s.trans <= 0) { s.trans = 0; if (o.t === 'takeoff') { // vzlet
        const p = g.planets[s.layer], a = g.rng() * TAU; s.layer = -1; s.landed = false; s.x = p.x + Math.cos(a) * (p.r + 110); s.y = p.y + Math.sin(a) * (p.r + 110); s.face = a; s.o = { t: 'idle' }; g.events.push({ e: 'fx', l: -1, x: Math.round(s.x), y: Math.round(s.y), fx: 'warp' }); }
      else if (o.t === 'landing') { s.landed = true; s.o = { t: 'idle' }; if (o.unload && s.cargo.length) g.unloadShip(s); } }
    return;
  }
  if (s.landed) { const w = d.w; return; }
  const w = d.w, range = w ? w.rng : 0;
  const own = g.players[s.owner];
  const attackish = o.t === 'amove' || o.t === 'attack';
  // cílení
  let t = null;
  if (w) {
    t = s.tgt && g.ents.get(s.tgt);
    const reach = w.orbit ? 99999 : Math.max(range, 400);
    if (!t || t.dead || !canHit(g, s, d, t) || (t.layer === s.layer && rangeTo(g, s, d, t) > (attackish || o.t === 'idle' ? reach : range))) { t = null; s.tgt = 0; }
    if (!t && g.tick % 5 === (s.id % 5)) {
      t = findTarget(g, s, d, o.t === 'move' || o.t === 'land' ? range : Math.max(range * 1.2, 360));
      // bombardování planet jen v rozkazu útoku
      if (t && t.layer !== s.layer && !attackish) t = null;
      if (!t && attackish && w.b) { const pl = g.orbitOf(s.x, s.y); if (pl >= 0) { let best = null, bs = 1e9; const P = g.planets[pl]; g.near(pl, P.w * 16, P.h * 16, P.w * 40, e => { if (e.dead || e.k === 'n' || !g.hostile(s.owner, e.owner) || !canHit(g, s, d, e) || !g.seen(s.owner, e)) return; const sc = (g.def(e).w ? 0 : 500) + Math.hypot(e.x - s.x, e.y - s.y) * .01; if (sc < bs) { bs = sc; best = e; } }); t = best; } }
      if (t) s.tgt = t.id;
    }
  }
  switch (o.t) {
    case 'idle': case 'hold':
      if (t && t.layer === s.layer) {
        const rr = rangeTo(g, s, d, t);
        if (rr > range * .95 && o.t === 'idle' && !w.orbit) sail(g, s, d, t.x, t.y, range * .8); else { s.tf = Math.atan2(t.y - s.y, t.x - s.x); if (s.cd <= 0 && rr <= range) fire(g, s, d, t); }
      }
      break;
    case 'move': case 'amove': case 'patrol': {
      if (t && attackish && t.layer === s.layer && rangeTo(g, s, d, t) > range * .9) { sail(g, s, d, t.x, t.y, range * .8); }
      else if (t && attackish) { s.tf = Math.atan2(t.y - s.y, t.x - s.x); if (s.cd <= 0 && (t.layer !== s.layer || rangeTo(g, s, d, t) <= range)) fire(g, s, d, t); if (t.layer !== s.layer) { /* na orbitě pálí – letí dál */ } }
      else {
        if (t && t.layer === s.layer && rangeTo(g, s, d, t) <= range) { s.tf = Math.atan2(t.y - s.y, t.x - s.x); if (s.cd <= 0) fire(g, s, d, t); }
        if (sail(g, s, d, o.x, o.y, 20)) { if (o.t === 'patrol') { const nx = o.x0, ny = o.y0; o.x0 = o.x; o.y0 = o.y; o.x = nx; o.y = ny; } else s.o = { t: 'idle' }; }
      }
      break;
    }
    case 'attack': {
      const tg = g.ents.get(o.tid);
      if (!tg || tg.dead || !canHit(g, s, d, tg) || (!g.seen(s.owner, tg))) { s.o = { t: 'idle' }; break; }
      if (tg.layer !== s.layer) { // bombardování: letět na oběžnou dráhu planety
        const pl = g.planets[tg.layer];
        if (g.orbitOf(s.x, s.y) !== pl.id) { const a = Math.atan2(s.y - pl.y, s.x - pl.x); sail(g, s, d, pl.x + Math.cos(a) * (pl.r + 140), pl.y + Math.sin(a) * (pl.r + 140), 20); }
        else { s.tf = Math.atan2(pl.y - s.y, pl.x - s.x); if (s.cd <= 0) fire(g, s, d, tg); }
      } else {
        const rr = rangeTo(g, s, d, tg);
        if (rr > range * .9) sail(g, s, d, tg.x, tg.y, range * .8); else { s.tf = Math.atan2(tg.y - s.y, tg.x - s.x); if (s.cd <= 0) fire(g, s, d, tg); }
      }
      break;
    }
    case 'land': {
      const p = g.planets[o.p];
      const dd = Math.hypot(p.x - s.x, p.y - s.y);
      if (dd > p.r + 70) {
        sail(g, s, d, p.x + (s.x - p.x) / dd * (p.r + 40), p.y + (s.y - p.y) / dd * (p.r + 40), 10);
      } else { // sestup
        let lx, ly;
        if (o.lx != null) { lx = o.lx; ly = o.ly; }
        else {
          let mine = null; for (const e of g.ents.values()) if (e.k === 'b' && e.layer === p.id && e.owner === s.owner && e.built) { if (!mine || g.def(e).role === 'spaceport') mine = e; }
          if (mine) { const sp = g.openSpot(p.id, mine.x + 4 * TILE, mine.y + 5 * TILE, 2); if (sp) { lx = sp.x + TILE; ly = sp.y + TILE; } }
          if (lx == null) { const a = Math.atan2(s.y - p.y, s.x - p.x), cx = p.w * TILE / 2 + Math.cos(a) * p.w * TILE * .38, cy = p.h * TILE / 2 + Math.sin(a) * p.h * TILE * .38; const sp = g.openSpot(p.id, cx, cy, 2); if (sp) { lx = sp.x + TILE; ly = sp.y + TILE; } else { lx = cx; ly = cy; } }
        }
        const sp = g.openSpot(p.id, lx - TILE, ly - TILE, 2) || { x: lx - TILE, y: ly - TILE };
        s.layer = p.id; s.x = sp.x + TILE; s.y = sp.y + TILE; s.trans = 2.6; s.landed = false; s.o = { t: 'landing', unload: o.unload }; s.face = -Math.PI / 2;
        g.events.push({ e: 'fx', l: p.id, x: Math.round(s.x), y: Math.round(s.y), fx: 'land' });
        g.note(s.owner, { k: 'landed', l: p.id });
      }
      break;
    }
  }
  if (!s.landed) shipSeparate(g, s, d);
}
// plavba ve vesmíru s plynulým otáčením
function sail(g, s, d, gx, gy, stop) {
  const dx = gx - s.x, dy = gy - s.y, dd = Math.hypot(dx, dy);
  if (dd <= stop) return true;
  const a = Math.atan2(dy, dx), turnRate = Math.max(.7, 3.2 - d.r / 45);
  s.face = turn(s.face, a, turnRate * DT);
  const al = Math.cos(angDiff(s.face, a)); const own = g.players[s.owner];
  const sp = d.spd * (1 + (own ? own.up.log * .06 : 0)) * Math.max(.25, al);
  const step = Math.min(sp * DT, dd - stop * .5);
  s.x += Math.cos(s.face) * step; s.y += Math.sin(s.face) * step; s.mv = 1;
  return false;
}
function shipSeparate(g, s, d) {
  let px = 0, py = 0;
  g.near(-1, s.x, s.y, d.r * 2 + 60, n => { if (n === s || n.k !== 's' || n.dead) return; const nd = g.def(n); const dx = s.x - n.x, dy = s.y - n.y, dd = Math.hypot(dx, dy) || .01, mn = (d.r + nd.r) * .8; if (dd < mn) { const k = (mn - dd) / dd * .3; px += dx * k; py += dy * k; } });
  if (px || py) { const m = Math.hypot(px, py), c = Math.min(m, 4) / m; s.x += px * c; s.y += py * c; }
  s.x = Math.max(30, Math.min(g.space.W - 30, s.x)); s.y = Math.max(30, Math.min(g.space.H - 30, s.y));
}

// ---------- budovy ----------
function updateBuilding(g, b, d) {
  const own = g.players[b.owner];
  if (!b.built) {
    if (d.auto) { b.prog = Math.min(1, b.prog + DT / d.time); b.hp = Math.min(d.hp, d.hp * (.1 + .9 * b.prog)); }
    if (b.prog >= 1) { g.finishBuilding(b); g.note(b.owner, { k: 'built', t: b.ti, l: b.layer }); }
    return;
  }
  if (b.hp < b.mhp && d.regen && g.tick - b.hurt > 80) b.hp = Math.min(b.mhp, b.hp + b.mhp * d.regen * DT);
  if (b.cd > 0) b.cd -= DT;
  const pf = own ? own.pf : 1;
  // výroba
  if (b.queue.length) {
    const q = b.queue[0], td = DEFS[q.t];
    if (!q.res) { if (own.popUsed + td.pop <= own.popCap) { q.res = true; g.recalc(); } else if (g.tick % 100 === 0) g.note(b.owner, { k: 'err', m: 'pop' }); }
    if (q.res) {
      q.left -= DT * pf * (own.bonus > 1 ? 1.1 : 1);
      if (q.left <= 0) {
        b.queue.shift(); q.res = false;
        const ship = td.k === 's';
        let e;
        if (ship) { const p = g.planets[b.layer], a = g.rng() * TAU; e = g.spawn(q.t, b.owner, -1, p.x + Math.cos(a) * (p.r + 100), p.y + Math.sin(a) * (p.r + 100), { face: a }); g.events.push({ e: 'fx', l: -1, x: Math.round(e.x), y: Math.round(e.y), fx: 'warp' }); }
        else {
          const rx = b.rally ? b.rally.x : b.x, ry = b.rally ? b.rally.y : b.y + d.h * 16 + 30;
          const a = Math.atan2(ry - b.y, rx - b.x), rr = Math.max(d.w, d.h) * 16 + 20;
          const pos = g.freeSpot(b.layer, b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr);
          e = g.spawn(q.t, b.owner, b.layer, pos.x, pos.y, { face: a });
          if (b.rally) { e.o = { t: td.worker ? 'move' : 'amove', x: b.rally.x, y: b.rally.y }; if (td.worker) { const nd = nearestNode(g, b.layer, b.rally.x, b.rally.y, 3 * TILE); if (nd) { e.o = { t: 'gather' }; e.g = { st: 0, nid: nd.id, ct: DEFS[nd.t].res, carry: 0, t: 0 }; } } }
          else if (td.worker) { const nd = nearestNode(g, b.layer, b.x, b.y, 40 * TILE, 'iron'); if (nd) { e.o = { t: 'gather' }; e.g = { st: 0, nid: nd.id, ct: DEFS[nd.t].res, carry: 0, t: 0 }; } }
        }
        g.events.push({ e: 'fx', l: e.layer, x: Math.round(e.x), y: Math.round(e.y), fx: 'spawn' });
        g.note(b.owner, { k: 'trained', t: e.ti, l: b.layer }); g.recalc();
      }
    }
  }
  if (b.res) {
    b.res.left -= DT * pf;
    if (b.res.left <= 0) {
      const t = TECHS[b.res.id]; b.res = null;
      if (t.kind === 'era') own.era = t.lvl; else own.up[t.up] = t.lvl;
      g.note(b.owner, { k: 'researched', id: Object.keys(TECHS).find(k => TECHS[k] === t) });
      if (t.up === 'arm' || t.up === 'racial') { /* efekty počítány za běhu */ }
    }
  }
  // věže
  if (d.w) {
    const w = d.w; let t = b.tgt && g.ents.get(b.tgt);
    if (!t || t.dead || !canHit(g, b, d, t) || rangeTo(g, b, d, t) > w.rng) { t = null; b.tgt = 0; }
    if (!t && g.tick % 4 === (b.id % 4)) { t = findTarget(g, b, d, w.orbit ? 9999 : w.rng); if (t) b.tgt = t.id; }
    if (t) { b.tf = Math.atan2(t.y - b.y, t.x - b.x); if (b.cd <= 0) { fire(g, b, d, t); if (w.orbit) { const p = g.planets[b.layer]; const ev = g.events[g.events.length - 1]; ev.l = -1; ev.a = [Math.round(p.x), Math.round(p.y)]; ev.ob = 1; } } }
  }
}
function nearestNode(g, layer, x, y, maxd, type) {
  let best = null, bd = maxd || 1e9;
  for (const e of g.ents.values()) if (e.k === 'n' && e.layer === layer && (!type || DEFS[e.t].res === type)) { const dd = Math.hypot(e.x - x, e.y - y); if (dd < bd) { bd = dd; best = e; } }
  return best;
}
