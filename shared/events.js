// Veteráni a události na planetách. Zapnuté jen u her se setup.fun, aby staré uložené hry seděly.
import { TILE, DT } from './data.js';

export const RANK_XP = [3, 8, 16];

// jednotka získá zkušenosti za zničeného nepřítele
export function reward(g, killerId, victim) {
  const k = g.ents.get(killerId);
  if (!k || k.dead || (k.k !== 'u' && k.k !== 's') || !g.hostile(k.owner, victim.owner)) return;
  k.xp = (k.xp || 0) + (victim.k === 'b' ? 3 : Math.max(1, g.def(victim).pop || 1));
  const rank = RANK_XP.filter(n => k.xp >= n).length;
  if (rank > (k.rank || 0)) {
    k.rank = rank;
    g.events.push({ e: 'rank', l: k.layer, x: Math.round(k.x), y: Math.round(k.y), r: rank });
    g.note(k.owner, { k: 'rank', r: rank, l: k.layer, x: Math.round(k.x), y: Math.round(k.y) });
  }
}

// veterán se mimo boj sám léčí
export function veteranHeal(g, e) {
  if (e.rank && e.hp < e.mhp && g.tick - e.hurt > 80) e.hp = Math.min(e.mhp, e.hp + e.mhp * .012 * e.rank * DT);
}

const LOOT = [['iron', 300], ['crystal', 180], ['fuel', 140], ['gold', 150], ['ame', 120]];
const present = (g, layer) => g.players.filter(p => p.alive && [...g.ents.values()].some(e => e.owner === p.id && e.layer === layer));
const tell = (g, layer, note) => { for (const p of present(g, layer)) g.note(p.id, { ...note }); };

function start(g) {
  const owned = [...g.ents.values()].filter(e => e.owner >= 0 && e.layer >= 0 && (e.k === 'u' || e.k === 'b'));
  if (!owned.length) return;
  const near = owned[Math.floor(g.rng() * owned.length)], layer = near.layer, pl = g.planets[layer];
  const clamp = (v, size) => Math.max(TILE * 4, Math.min((size - 4) * TILE, v));
  const crate = g.rng() < .65, a = g.rng() * 6.283, far = crate ? 280 + g.rng() * 260 : g.rng() * 140;
  let x = clamp(near.x + Math.cos(a) * far, pl.w), y = clamp(near.y + Math.sin(a) * far, pl.h);
  if (!crate) { g.meteors.push({ l: layer, x: Math.round(x), y: Math.round(y), r: 190, at: g.tick + 140, left: 10 }); tell(g, layer, { k: 'meteor', l: layer, x: Math.round(x), y: Math.round(y) }); return; }
  const spot = g.freeSpot(layer, x, y); x = Math.round(spot.x); y = Math.round(spot.y);
  const [res, amt] = LOOT[Math.floor(g.rng() * LOOT.length)];
  g.crates.push({ id: g.nextId++, l: layer, x, y, res, amt, until: g.tick + 1800 });
  tell(g, layer, { k: 'crate', l: layer, x, y });
  // počítačoví hráči pro bednu pošlou nejbližšího volného vojáka
  for (const p of g.players) {
    if (!p.ai || !p.alive) continue;
    let best = null, bd = 900;
    for (const e of g.ents.values()) if (e.owner === p.id && e.layer === layer && e.k === 'u' && e.o.t === 'idle') { const d = g.def(e); if (!d.w || d.worker || d.fly) continue; const dd = Math.hypot(e.x - x, e.y - y); if (dd < bd) { bd = dd; best = e; } }
    if (best) g.command(p.id, { c: 'move', ids: [best.id], x, y, layer, mode: 'amove' });
  }
}

export function stepEvents(g) {
  if (g.tick >= g.eventAt) { g.eventAt = g.tick + 1500 + Math.floor(g.rng() * 1200); start(g); }
  // sbírání beden
  if (g.crates.length && g.tick % 4 === 0) g.crates = g.crates.filter(c => {
    let who = null;
    g.near(c.l, c.x, c.y, 70, e => { if (!who && !e.dead && e.k === 'u' && e.owner >= 0 && !g.def(e).fly && Math.hypot(e.x - c.x, e.y - c.y) < 30) who = e; });
    if (!who) return g.tick < c.until;
    g.players[who.owner].res[c.res] += c.amt;
    g.events.push({ e: 'loot', l: c.l, x: c.x, y: c.y });
    g.note(who.owner, { k: 'loot', res: c.res, amt: c.amt });
    return false;
  });
  // meteorický roj: po varování dopadá postupně a zraňuje všechny
  g.meteors = g.meteors.filter(m => {
    if (g.tick < m.at || (g.tick - m.at) % 8) return true;
    const a = g.rng() * 6.283, d = Math.sqrt(g.rng()) * m.r, x = Math.round(m.x + Math.cos(a) * d), y = Math.round(m.y + Math.sin(a) * d);
    g.events.push({ e: 'meteor', l: m.l, x, y });
    const hit = [];
    g.near(m.l, x, y, 130, e => { if (!e.dead && e.k !== 'n' && Math.hypot(e.x - x, e.y - y) < (e.k === 'b' ? g.def(e).w * 16 + 20 : 56)) hit.push(e); });
    for (const e of hit) g.damage(e, 60, 'siege', null, -1);
    return --m.left > 0;
  });
}
