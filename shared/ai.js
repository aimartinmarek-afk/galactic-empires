// Počítačový protivník: ekonomika, výstavba, výroba, obrana a meziplanetární invaze.
import { TILE, DEFS, TECHS, RES } from './data.js';

const POP_PER_TRANSPORT = 12;
export class AI {
  constructor(g, pid) {
    this.g = g; this.pid = pid; this.p = g.players[pid]; this.diff = this.p.ai || 'normal';
    this.next = 40 + pid * 7; this.inv = { ph: 0, t: 0, ids: [], tp: -1 }; this.comp = 0; this.wave = 0; this.lastAtk = 0;
    this.cfg = { easy: { dt: 36, army: 16, workers: 9, aggr: 1.0 }, normal: { dt: 22, army: 12, workers: 13, aggr: 1.0 }, hard: { dt: 14, army: 9, workers: 17, aggr: 1.0 } }[this.diff] || { dt: 22, army: 12, workers: 13 };
  }
  cmd(c) { return this.g.command(this.pid, c); }
  think() {
    const g = this.g; if (g.tick < this.next || !this.p.alive) return;
    this.next = g.tick + this.cfg.dt;
    // sběr
    const me = this.pid, R = this.p.race;
    const S = this.S = { workers: [], army: [], bld: [], hq: [], ships: [], enemyNear: null, byRole: {}, cons: 0 };
    for (const e of g.ents.values()) {
      if (e.owner !== me) continue;
      const d = g.def(e);
      if (e.k === 'b') { S.bld.push(e); (S.byRole[d.role] ||= []).push(e); if (d.role === 'hq' && e.built) S.hq.push(e); if (!e.built) S.cons++; }
      else if (e.k === 's') S.ships.push(e);
      else if (d.worker) S.workers.push(e); else S.army.push(e);
    }
    if (!S.hq.length && !S.bld.length) return;
    this.home = S.hq[0] ? S.hq[0].layer : (S.bld[0] ? S.bld[0].layer : me);
    this.eco(); this.rebalance(); this.build(); this.train(); this.research(); this.military();
  }
  site(layer, key, near) {
    const g = this.g, d = DEFS[key], pl = g.planets[layer];
    const hq = this.S.hq.find(h => h.layer === layer) || near; if (!hq) return null;
    const cands = [];
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      if (!i && !j) continue;
      const tx = hq.tx + 1 + i * 6 - Math.floor(d.w / 2) + 1, ty = hq.ty + 1 + j * 6 - Math.floor(d.h / 2) + 1;
      cands.push({ tx, ty, k: Math.hypot(i, j) + g.rng() * .8 });
    }
    cands.sort((a, b) => a.k - b.k);
    for (const c of cands) if (!g.placeCheck(this.pid, layer, key, c.tx, c.ty)) return c;
    return null;
  }
  tryBuild(role, layer = this.home) {
    const g = this.g, p = this.p, key = `${p.race}_b_${role}`, d = DEFS[key];
    if (d.era > p.era || !g.canAfford(p, d.c)) return false;
    const ws = this.S.workers.filter(w => w.layer === layer && w.o.t !== 'build' && (!w.g || w.g.carry === 0));
    if (!ws.length) return false;
    const hq = this.S.hq.find(h => h.layer === layer); const s = this.site(layer, key, hq); if (!s) return false;
    ws.sort((a, b) => Math.hypot(a.x - s.tx * TILE, a.y - s.ty * TILE) - Math.hypot(b.x - s.tx * TILE, b.y - s.ty * TILE));
    const ok = this.cmd({ c: 'build', ids: [ws[0].id, ...(d.auto ? [] : [ws[1]?.id].filter(Boolean))], type: key, tx: s.tx, ty: s.ty });
    if (ok) this.S.cons++;
    return ok;
  }
  // chybí na jednotku vzácná surovina? pak se vyrobí obyčejná
  noRare(key) { const c = DEFS[key].c; return (c.gold || 0) > this.p.res.gold || (c.ame || 0) > this.p.res.ame; }
  count(role) { return (this.S.byRole[role] || []).length; }
  eco() {
    const g = this.g, S = this.S, p = this.p;
    // dělníci k nalezištím
    for (const w of S.workers) {
      if (w.o.t !== 'idle') continue;
      const layer = w.layer; if (layer < 0) continue;
      const need = { iron: p.res.iron / 700, crystal: p.res.crystal / 450 * (p.era >= 2 ? .8 : 1.6), fuel: p.res.fuel / 300 * (p.era >= 3 ? .8 : 2.5), gold: p.res.gold / 120 * (p.era >= 2 ? 1 : 6) + .35, ame: p.res.ame / 100 * (p.era >= 2 ? 1 : 6) + .35 };
      const wants = Object.keys(need).map(k => [k, need[k] + (g.rng() - .5) * .3]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      const hq = S.hq.find(h => h.layer === layer) || S.hq[0]; if (!hq || hq.layer !== layer) continue;
      let best = null, bd = 1e9;
      // nejpotřebnější surovina, která je poblíž ještě k mání
      for (const want of wants) {
        for (const e of g.ents.values()) if (e.k === 'n' && e.layer === layer && DEFS[e.t].res === want) { const dd = Math.hypot(e.x - hq.x, e.y - hq.y); if (dd < bd && dd < 34 * TILE) { bd = dd; best = e; } }
        if (best) break;
      }
      if (best) this.cmd({ c: 'gather', ids: [w.id], nid: best.id });
    }
  }
  // každé suroviny se musí někdo věnovat: občas přehodit dělníka od nejobsazenější
  rebalance() {
    const g = this.g, S = this.S, p = this.p;
    if (g.tick < (this.nextBal || 0)) return;
    this.nextBal = g.tick + 200;
    const on = {}; for (const w of S.workers) if (w.o.t === 'gather' && w.g && w.layer === this.home) (on[w.g.ct] ||= []).push(w);
    const hq = S.hq.find(h => h.layer === this.home); if (!hq) return;
    // kolik dělníků která surovina potřebuje; od plných zásob se dělníci vracejí k železu
    const min = { crystal: p.res.crystal < 500 ? 2 : 0, gold: p.era >= 2 && p.res.gold < 200 ? 1 : 0, ame: p.era >= 2 && p.res.ame < 150 ? 1 : 0, fuel: p.era >= 2 && p.res.fuel < 300 ? 2 : 0, iron: 5 };
    for (const [res, cap] of [['gold', 350], ['ame', 300], ['crystal', 700]]) if (p.res[res] > cap && on[res]?.length) {
      let best = null, bd = 34 * TILE;
      for (const e of g.ents.values()) if (e.k === 'n' && e.layer === this.home && DEFS[e.t].res === 'iron') { const dd = Math.hypot(e.x - hq.x, e.y - hq.y); if (dd < bd) { bd = dd; best = e; } }
      if (best) { const w = on[res].pop(); (on.iron ||= []).push(w); this.cmd({ c: 'gather', ids: [w.id], nid: best.id }); }
    }
    for (const res of ['iron', 'crystal', 'fuel', 'gold', 'ame']) {
      if ((on[res]?.length || 0) >= min[res]) continue;
      const from = Object.entries(on).filter(([k]) => k !== res).sort((a, b) => b[1].length - a[1].length)[0]?.[1]; if (!from || from.length < 3) continue;
      let best = null, bd = 34 * TILE;
      for (const e of g.ents.values()) if (e.k === 'n' && e.layer === this.home && DEFS[e.t].res === res) { const dd = Math.hypot(e.x - hq.x, e.y - hq.y); if (dd < bd) { bd = dd; best = e; } }
      if (best) { const w = from.pop(); this.cmd({ c: 'gather', ids: [w.id], nid: best.id }); }
    }
  }
  build() {
    const g = this.g, S = this.S, p = this.p;
    if (!S.hq.length) { // znovu postavit HQ nelze – jen přežití
      return;
    }
    if (S.cons >= 2) return;
    const need = p.popUsed + 6 >= p.popCap;
    const hasPower = DEFS[`${p.race}_b_power`].power > 0 && p.race !== 'xeno';
    if (need && this.count('housing') + 0 < 14 && this.tryBuild('housing')) return;
    if (p.race !== 'xeno' && p.pwUse + 2 > p.pwProd && this.tryBuild('power')) return;
    if (p.race === 'xeno' && p.pwUse > p.pwProd) { /* bez energie */ }
    const nb = this.count('barracks'), nf = this.count('factory'), nl = this.count('lab'), ns = this.count('spaceport');
    if (!nb && this.tryBuild('barracks')) return;
    if (this.count('turret') < 1 && S.workers.length >= 6 && this.tryBuild('turret')) return;
    if (nb < 2 && S.workers.length >= this.cfg.workers - 3 && this.tryBuild('barracks')) return;
    if (p.era >= 2 && !nl && this.tryBuild('lab')) return;
    if (p.era >= 2 && !nf && this.tryBuild('factory')) return;
    if (p.era >= 3 && !ns && this.tryBuild('spaceport')) return;
    if (this.count('turret') < (this.diff === 'easy' ? 2 : 4) && p.res.iron > 350 && this.tryBuild('turret')) return;
    if (p.era >= 2 && this.count('depot') < 1 && p.res.iron > 300 && this.tryBuild('depot')) return;
    if (p.era >= 4 && this.count('orbital') < 1 && this.tryBuild('orbital')) return;
    if (p.era >= 3 && nf < 2 && p.res.iron > 700 && this.tryBuild('factory')) return;
    if (nb < 3 && p.res.iron > 900 && this.tryBuild('barracks')) return;
  }
  train() {
    const g = this.g, p = this.p, S = this.S, R = p.race;
    const q = (b, role, ship) => { const key = ship ? `${R}_s_${role}` : `${R}_${role}`; const d = DEFS[key]; if (!d || d.era > p.era || b.queue.length >= 2 || !g.canAfford(p, d.c)) return false; return this.cmd({ c: 'produce', bid: b.id, type: key }); };
    // dělníci
    const wk = S.workers.length + S.bld.reduce((s, b) => s + b.queue.filter(x => x.t === `${R}_worker`).length, 0);
    for (const hq of S.hq) if (wk < this.cfg.workers * (S.hq.length > 1 ? 1.5 : 1) && hq.queue.length < 2) q(hq, 'worker');
    // rezerva pro budovy
    const reserve = S.cons < 1 && p.res.iron < 160;
    const bar = (S.byRole.barracks || []).filter(b => b.built), fac = (S.byRole.factory || []).filter(b => b.built), sp = (S.byRole.spaceport || []).filter(b => b.built);
    const infL = ['inf1', 'inf1', 'inf2', 'heavy', 'inf1', 'sniper', 'support', 'inf2'], facL = ['tank1', 'scout', 'tank2', 'tank2', 'arty', 'air1', 'walker'];
    const next = TECHS['era' + (p.era + 1)];
    if (next && p.era >= 2 && S.army.length >= this.cfg.army && !g.canAfford(p, next.c) && S.hq.some(h => !h.res)) return;
    for (const b of bar) { const role = infL[(this.comp++) % infL.length]; if (DEFS[`${R}_${role}`].era > p.era || this.noRare(`${R}_${role}`)) q(b, 'inf1'); else q(b, role); }
    for (const b of fac) { const role = facL[(this.comp++) % facL.length]; if (DEFS[`${R}_${role}`].era > p.era || this.noRare(`${R}_${role}`)) q(b, 'tank1'); else q(b, role); }
    // lodě
    const transports = S.ships.filter(s => s.t === `${R}_s_transport`).length;
    const enemyElsewhere = this.targetPlayer() && this.targetLayer() !== this.home;
    for (const b of sp) {
      if (enemyElsewhere && transports + b.queue.filter(x => x.t.endsWith('transport')).length < Math.min(2, 1 + Math.floor(S.army.length / 22))) q(b, 'transport', true);
      else {
        const warL = ['fighter', 'corvette', 'bomber', 'frigate', 'corvette', 'cruiser', 'frigate', 'battleship', 'flagship'];
        const n = S.ships.filter(s => !DEFS[s.t].canLand && DEFS[s.t].w).length; const cap = this.diff === 'easy' ? 4 : this.diff === 'normal' ? 8 : 14;
        if (n < cap) { for (let k = 0; k < warL.length; k++) { const role = warL[(this.comp + k) % warL.length]; if (DEFS[`${R}_s_${role}`].era <= p.era) { if (q(b, role, true)) { this.comp++; break; } } } }
      }
    }
  }
  research() {
    const g = this.g, p = this.p, S = this.S;
    const hq = S.hq.find(h => !h.res); const lab = (S.byRole.lab || []).find(b => b.built && !b.res);
    if (hq) { const nxt = 'era' + (p.era + 1); if (TECHS[nxt] && (S.army.length >= 4 || p.res.iron > 700 || p.era < 2) && g.canAfford(p, TECHS[nxt].c)) this.cmd({ c: 'research', bid: hq.id, tech: nxt }); }
    if (lab) for (const k of ['racial', 'weap', 'arm', 'log', 'eco']) { const lv = (k === 'racial' ? 0 : p.up[k]) + 1; const id = k === 'racial' ? 'racial' : k + lv; if (TECHS[id] && p.up[k] < (k === 'racial' ? 1 : lv) && this.cmd({ c: 'research', bid: lab.id, tech: id })) break; }
  }
  targetPlayer() {
    const g = this.g; let best = null, bd = 1e9;
    for (const q of g.players) if (q.alive && g.hostile(this.pid, q.id)) { const d = Math.hypot(g.planets[q.id].x - g.planets[this.home].x, g.planets[q.id].y - g.planets[this.home].y); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  targetLayer() { const t = this.targetPlayer(); if (!t) return -1; // planeta s nepřátelskými budovami
    let best = -1, bc = 0; const g = this.g; for (const e of g.ents.values()) if (e.k === 'b' && e.owner === t.id) { /* spočti */ }
    const cnt = {}; for (const e of g.ents.values()) if (e.k === 'b' && e.owner === t.id) cnt[e.layer] = (cnt[e.layer] || 0) + 1;
    for (const k in cnt) if (cnt[k] > bc) { bc = cnt[k]; best = +k; } return best; }
  enemyHQSpot(layer) {
    const g = this.g, t = this.targetPlayer(); if (!t) return null;
    let best = null; for (const e of g.ents.values()) if (e.k === 'b' && e.owner === t.id && e.layer === layer) { if (!best || g.def(e).role === 'hq') best = e; }
    return best;
  }
  military() {
    const g = this.g, S = this.S, p = this.p, R = p.race;
    // obrana
    const defenders = S.army.filter(u => u.layer >= 0 && !g.def(u).fly || true);
    let threat = null;
    for (const b of S.bld) { g.near(b.layer, b.x, b.y, 14 * TILE, e => { if (!threat && e.k !== 'n' && g.hostile(this.pid, e.owner) && e.layer >= 0 && g.seen(this.pid, e)) threat = e; }); if (threat) break; }
    if (threat) {
      const ids = S.army.filter(u => u.layer === threat.layer && u.o.t !== 'board').map(u => u.id);
      if (ids.length) this.cmd({ c: 'move', ids, x: threat.x, y: threat.y, mode: 'amove' });
      return;
    }
    // vesmírné bitvy: flotila brání domov / jde bombardovat
    const war = S.ships.filter(s => !DEFS[s.t].canLand && DEFS[s.t].w);
    const tl = this.targetLayer(), tp = this.targetPlayer();
    if (!tp) return;
    const sameLayer = tl === this.home;
    const aggr = g.tick > 20 * 60 * (this.diff === 'easy' ? 6 : this.diff === 'normal' ? 4.5 : 3);
    const armyPop = S.army.reduce((s, u) => s + g.def(u).pop, 0);
    if (sameLayer) {
      if (S.army.length >= this.cfg.army && aggr || S.army.length >= this.cfg.army * 2) {
        const tgt = this.enemyHQSpot(tl); if (tgt) { const ids = S.army.filter(u => u.layer === tl).map(u => u.id); this.cmd({ c: 'move', ids, x: tgt.x, y: tgt.y, mode: 'amove' }); }
      }
      return;
    }
    // --- invaze na jinou planetu ---
    const inv = this.inv, P = g.planets[tl];
    const tps = S.ships.filter(s => s.t === `${R}_s_transport`);
    if (war.length >= (this.diff === 'easy' ? 3 : 4) && aggr && g.tick % 3 === 0) { // flotila k nepřátelské planetě
      const away = war.filter(s => s.layer === -1 && Math.hypot(s.x - P.x, s.y - P.y) > P.r + 400 && s.o.t === 'idle');
      if (away.length >= 3) { const a = Math.atan2(g.planets[this.home].y - P.y, g.planets[this.home].x - P.x); this.cmd({ c: 'move', ids: away.map(s => s.id), x: P.x + Math.cos(a) * (P.r + 180), y: P.y + Math.sin(a) * (P.r + 180), mode: 'amove' }); }
    }
    switch (inv.ph) {
      case 0: // čekání na armádu a transporty
        if (tps.length && S.army.filter(u => u.layer === this.home).length >= Math.max(6, this.cfg.army - 2) && aggr) {
          const homeArmy = S.army.filter(u => u.layer === this.home);
          inv.tp = tps.slice(0, Math.min(tps.length, Math.ceil(homeArmy.length / 8))).map(s => s.id);
          this.cmd({ c: 'land', ids: inv.tp, p: this.home, unload: false }); inv.ph = 1; inv.t = g.tick;
        }
        break;
      case 1: { // přistání na domovské planetě
        const ts = inv.tp.map(id => g.ents.get(id)).filter(Boolean);
        if (!ts.length) { inv.ph = 0; break; }
        if (ts.every(t => t.landed) || g.tick - inv.t > 20 * 60) {
          const homeArmy = S.army.filter(u => u.layer === this.home);
          ts.forEach(t => { if (t.landed) this.cmd({ c: 'loadnear', tid: t.id }); }); inv.ph = 2; inv.t = g.tick;
        }
        break;
      }
      case 2: { // nakládání
        const ts = inv.tp.map(id => g.ents.get(id)).filter(Boolean);
        if (!ts.length) { inv.ph = 0; break; }
        const boarding = S.army.filter(u => u.o.t === 'board').length;
        if ((!boarding && g.tick - inv.t > 60) || g.tick - inv.t > 20 * 30) {
          const cargo = ts.reduce((s, t) => s + t.cargo.length, 0);
          if (cargo >= 4) { this.cmd({ c: 'takeoff', ids: ts.filter(t => t.landed).map(t => t.id) }); inv.ph = 3; inv.t = g.tick; } else { inv.ph = 0; }
        }
        break;
      }
      case 3: { // vzlet a přelet
        const ts = inv.tp.map(id => g.ents.get(id)).filter(Boolean);
        if (!ts.length) { inv.ph = 0; break; }
        if (ts.every(t => t.layer === -1 && !t.trans)) {
          const hq = this.enemyHQSpot(tl); let lx, ly;
          if (hq) { const dx = P.w * TILE / 2 - hq.x, dy = P.h * TILE / 2 - hq.y, dd = Math.hypot(dx, dy) || 1; lx = hq.x + dx / dd * 13 * TILE; ly = hq.y + dy / dd * 13 * TILE; }
          ts.forEach((t, i) => this.cmd({ c: 'land', ids: [t.id], p: tl, lx: lx != null ? lx + i * 4 * TILE : undefined, ly, unload: true }));
          inv.ph = 4; inv.t = g.tick;
        }
        break;
      }
      case 4: { // čekání na vylodění
        const ts = inv.tp.map(id => g.ents.get(id)).filter(Boolean);
        if (!ts.length || ts.every(t => t.layer === tl && t.landed) || g.tick - inv.t > 20 * 120) { inv.ph = 0; inv.t = g.tick; ts.forEach(t => { if (t.landed && !t.cargo.length) this.cmd({ c: 'takeoff', ids: [t.id] }); }); }
        break;
      }
    }
    // armáda na nepřátelské planetě útočí
    const onEnemy = S.army.filter(u => u.layer === tl && u.o.t === 'idle');
    if (onEnemy.length) { const tgt = this.enemyHQSpot(tl); if (tgt) this.cmd({ c: 'move', ids: onEnemy.map(u => u.id), x: tgt.x, y: tgt.y, mode: 'amove' }); }
  }
}
