import { Game } from '../shared/sim.js';
import { DEFS } from '../shared/data.js';
const start = process.argv[2] || 'normal', mins = +(process.argv[3] || 8), races = (process.argv[4] || 'terran,xeno').split(',');
const players = races.map((r, i) => ({ name: 'AI' + i, race: r, ai: 'hard', team: i, color: i, biome: ['green', 'lava', 'ice', 'desert'][i % 4] }));
const g = new Game({ seed: 7, players, start, speed: 1 });
const t0 = Date.now();
for (let t = 0; t < mins * 60 * 20; t++) {
  g.step(); g.events.length = 0;
  if (t % 1200 === 0) {
    const row = g.players.map(p => { const c = { u: 0, s: 0, b: 0 }; for (const e of g.ents.values()) if (e.owner === p.id) c[e.k]++; return `${p.race}[era${p.era} pop${p.popUsed}/${p.popCap} fe${Math.round(p.res.iron)} u${c.u} s${c.s} b${c.b} k${p.st.kills}]`; });
    console.log((t / 1200) + 'm', row.join(' '), 'ents', g.ents.size);
  }
  if (g.over) { console.log('OVER', JSON.stringify(g.over)); break; }
}
console.log('ms', Date.now() - t0, 'ticks', g.tick);
