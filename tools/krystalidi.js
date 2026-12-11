// Ložiska zlata a ametystu, padlí a vraky Krystalidů a plameny na budovách. Zbytek rasy řeže tools/krys.js.
import { writeFileSync } from 'node:fs';
import { readPng, writePng, image, paste } from './png.js';
import { item, strip } from './cutlib.js';

const list = {}, cuts = [];
const save = (name, f) => { writePng(`client/img/${name}.png`, f.im); list[name] = { w: f.im.w, h: f.im.h, ax: f.ax }; cuts.push([name, f.im]); };

const ev = readPng('art/vstup/udalosti.png');
[[648, 700], [702, 752], [752, 818]].forEach(([a, b], i) => save(`node_gold_${i}`, item(ev, a, 228, b, 287)));
[[362, 422], [424, 518], [523, 622]].forEach(([a, b], i) => save(`node_ame_${i}`, item(ev, a, 228, b, 287)));

// chůze, střelba a pád lehkého bojovníka
const dirs = readPng('art/vstup/smery.png'), clear = { alpha: 200, light: 225, sat: 20 };
// měřítko padlých podle stojícího bojovníka
save('an_krys_inf1_walk0', strip(dirs, 600, 574, 905, 622, 5, clear)[1]);
const dead = strip(dirs, 918, 576, 1118, 626, 4, clear);
dead.slice(1).forEach((f, i) => save(`an_krys_inf1_die${i}`, f));
for (const role of ['worker', 'sniper', 'heavy', 'inf2', 'support', 'scout']) save(`dead_krys_${role}`, dead[3]);

// vraky a trosky
const junk = readPng('art/vstup/trosky.png'), soft = { alpha: 215, light: 215, sat: 24 };
save('an_krys_tank_die0', item(junk, 8, 262, 232, 362, soft));
save('an_krys_tank_die1', item(junk, 248, 262, 466, 362, soft));
save('dead_krys_air1', item(junk, 480, 262, 698, 362, soft));
save('dead_krys_walker', item(junk, 712, 262, 946, 362, soft));

// plameny s kouřem na poškozené budovy (od malého po velký)
const field = readPng('art/vstup/bojiste.png'), white = { alpha: 90, light: 200, sat: 28 };
[[316, 346], [348, 386], [388, 431], [434, 480]].forEach(([a2, b], i) => save(`fire_${i}`, item(field, a2, 588, b, 646, white)));

writeFileSync('client/img/crystals.json', JSON.stringify(list));
const cols = 8, cw = 150, ch = 140, sheet = image(cols * cw, Math.ceil(cuts.length / cols) * ch);
for (let i = 0; i < sheet.w * sheet.h; i++) sheet.d.set([96, 130, 96, 255], i * 4);
cuts.forEach(([, im], i) => paste(sheet, im, (i % cols) * cw + 4, Math.floor(i / cols) * ch + 4, 0, 0, im.w, im.h));
writePng('art/sheet_krystalidi.png', sheet);
console.log(cuts.map(([n, im]) => `${n} ${im.w}x${im.h}`).join(' | '));
