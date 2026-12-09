import { Game } from '../shared/sim.js';
const g = new Game({ seed: 7, players:[{name:'a',race:'terran',ai:'hard',team:0,color:0,biome:'green'},{name:'b',race:'xeno',ai:'hard',team:1,color:1,biome:'lava'}], start:'normal' });
let n=0,tt=0; const og=g.getField.bind(g); g.getField=function(l,x,y){const t=process.hrtime.bigint(); const p=this.planets[l]; const had=p.fields.has(y*p.w+x)&&p.fields.get(y*p.w+x).ver===p.blockVer; const r=og(l,x,y); if(!had){n++;tt+=Number(process.hrtime.bigint()-t)/1e6;} return r;};
for(let i=0;i<60;i++){g.step();g.events.length=0; if(i%10==9)console.log(i,'fieldsComputed',n,'ms',tt.toFixed(1),'blockVer',g.planets[0].blockVer);}
