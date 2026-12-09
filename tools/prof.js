import { Game } from '../shared/sim.js';
const t0=Date.now();
const g = new Game({ seed: 7, players:[{name:'a',race:'terran',ai:'hard',team:0,color:0,biome:'green'},{name:'b',race:'xeno',ai:'hard',team:1,color:1,biome:'lava'}], start:'normal' });
console.log('init ms', Date.now()-t0, 'ents', g.ents.size);
for(let i=0;i<5;i++){const t=Date.now(); for(let k=0;k<20;k++){g.step();g.events.length=0;} console.log('20 ticks ms',Date.now()-t, g.ents.size);}
