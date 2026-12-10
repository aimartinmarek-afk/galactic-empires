// Ložiska zlata a ametystu a celá rasa Krystalidů z dodaných archů. node tools/krystalidi.js
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { item, strip } from './cutlib.js';

const list = {}, cuts = [];
const save = (name, f) => { writePng(`client/img/${name}.png`, f.im); list[name] = { w: f.im.w, h: f.im.h, ax: f.ax }; cuts.push([name, f.im]); };

const ev = readPng('art/vstup/udalosti.png');
[[648, 700], [702, 752], [752, 818]].forEach(([a, b], i) => save(`node_gold_${i}`, item(ev, a, 228, b, 287)));
[[362, 422], [424, 518], [523, 622]].forEach(([a, b], i) => save(`node_ame_${i}`, item(ev, a, 228, b, 287)));

// budovy a jednotky z přehledového archu (světlé panely)
const main = readPng('art/vstup/krystalidi.png'), pale = { alpha: 90, light: 206, sat: 34 };
const B = { hq: [405, 24, 578, 136], housing: [588, 48, 692, 126], power: [708, 44, 808, 129], depot: [818, 46, 932, 130],
  barracks: [398, 180, 512, 267], factory: [524, 172, 668, 267], lab: [670, 170, 786, 267], spaceport: [798, 164, 936, 267],
  turret: [448, 316, 524, 379], radar: [588, 303, 664, 379], orbital: [722, 303, 838, 379] };
for (const role in B) save(`krys_b_${role}`, item(main, ...B[role], pale));
const U = { worker: [11, 462, 78, 540], inf1: [254, 462, 318, 540], sniper: [498, 462, 565, 540], heavy: [743, 462, 812, 540], inf2: [997, 462, 1068, 540], support: [1248, 462, 1316, 540],
  scout: [10, 574, 80, 636], tank1: [250, 568, 328, 636], tank2: [499, 566, 582, 636], arty: [739, 566, 814, 636], walker: [996, 560, 1078, 646], air1: [1246, 564, 1338, 628] };
for (const role in U) save(`krys_${role}`, item(main, ...U[role], pale));
// fáze stavby
[[966, 70, 1062, 128], [1098, 50, 1197, 128], [1372, 42, 1488, 128], [1100, 180, 1196, 262]].forEach((r, i) => save(`stage_krys_${i}`, item(main, ...r, pale)));

// chůze, střelba a pád lehkého bojovníka
const dirs = readPng('art/vstup/smery.png'), clear = { alpha: 200, light: 225, sat: 20 };
// (snímky chůze jsou v archu moc drobné, kráčí se s velkým obrázkem)
strip(dirs, 600, 574, 905, 622, 5, clear).slice(1).forEach((f, i) => { save(`an_krys_inf1_fire${i}`, f); if (!i) save('an_krys_inf1_walk0', f); });
const dead = strip(dirs, 918, 576, 1118, 626, 4, clear);
dead.slice(1).forEach((f, i) => save(`an_krys_inf1_die${i}`, f));
for (const role of ['worker', 'sniper', 'heavy', 'inf2', 'support', 'scout']) save(`dead_krys_${role}`, dead[3]);

// vraky a trosky
const junk = readPng('art/vstup/trosky.png'), soft = { alpha: 215, light: 215, sat: 24 };
save('an_krys_tank_die0', item(junk, 8, 262, 232, 362, soft));
save('an_krys_tank_die1', item(junk, 248, 262, 466, 362, soft));
save('dead_krys_air1', item(junk, 480, 262, 698, 362, soft));
save('dead_krys_walker', item(junk, 712, 262, 946, 362, soft));
save('rubble_krys', item(junk, 12, 376, 220, 490, soft));

writeFileSync('client/img/crystals.json', JSON.stringify(list));
const cols = 8, cw = 150, ch = 140, sheet = image(cols * cw, Math.ceil(cuts.length / cols) * ch);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
cuts.forEach(([, im], i) => paste(sheet, im, (i % cols) * cw + 4, Math.floor(i / cols) * ch + 4, 0, 0, im.w, im.h));
writePng('art/sheet_krystalidi.png', sheet);
console.log(cuts.map(([n, im]) => `${n} ${im.w}x${im.h}`).join(' | '));
