import { Game } from '../shared/sim.js';
const g = new Game({ seed: 7, players:[{name:'a',race:'terran',ai:'hard',team:0,color:0,biome:'green'},{name:'b',race:'xeno',ai:'hard',team:1,color:1,biome:'lava'}], start:'normal' });
const p=g.planets[0]; console.log(p.w,p.h,p.spawn);
let t=Date.now(); g.getField(0,40,40); console.log('field ms',Date.now()-t);
t=Date.now(); g.getField(0,41,40); console.log('field ms',Date.now()-t);
