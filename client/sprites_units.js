// Procedurální pixel art: pozemní jednotky a vesmírné lodě. Každá rasa a archetyp má vlastní tvar.
import { Pix, hex, mix, shade, h2 } from './px.js';
import { RACES, DEFS } from '../shared/data.js';

const TEAM = 205; // šedá úroveň pro týmovou barvu
const SIZES = { worker: 26, human: 30, robot: 32, wheels: 38, tracked: 46, walker: 78, titan: 88, hover: 46, spider: 56, beast: 38, bug: 36, beetle: 42, worm: 64, behemoth: 84, flyer: 42, drone: 30, larva: 28 };
export const FRAMES = { worker: 4, human: 4, robot: 4, wheels: 3, tracked: 3, walker: 4, titan: 4, hover: 2, spider: 4, beast: 4, bug: 4, beetle: 4, worm: 4, behemoth: 4, flyer: 2, drone: 2, larva: 4 };

function P(race) { return RACES[race].pal; }

// ---------------------------------------------------------------- jednotlivé archetypy
const painters = {
  worker(p, d, f, role) { // Terran – inženýr se svářečkou
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * Math.PI / 2) * 2.2;
    p.fill(p.mask().ell(c - 3 + ph, c - 3, 3, 2), pl.dark, { z: 0, bevel: 2 }); p.fill(p.mask().ell(c - 3 - ph, c + 3, 3, 2), pl.dark, { z: 0, bevel: 2 });
    p.fill(p.mask().ell(c - 1, c, 5, 7), '#c8d0dc', { z: 2, bevel: 3, round: true }); p.fill(p.mask().ell(c - 1, c, 4, 6), '#e8883a', { z: 3.5, bevel: 3, round: true });
    p.fill(p.mask().ell(c + 1, c, 4, 4), '#f0c8a0', { z: 5, bevel: 3, round: true }); p.fill(p.mask().ell(c, c, 4.2, 4.5).erase().ell(c + 1, c, 4, 4).draw().ell(c + 1, c, 0, 0), '#000', { z: 0 });
    const hm = p.mask().ell(c, c, 4.6, 4.8); p.fill(hm, '#ffd23b', { z: 5.5, bevel: 3, round: true });
    p.fill(p.mask().rect(c + 3, c - 1.5, 2, 3), pl.glow, { z: 6, bevel: 1, em: true });
    p.fill(p.mask().line(c + 2, c + 5, c + 9, c + 5, 2), pl.metal, { z: 3, bevel: 1 }); p.fill(p.mask().rect(c + 9, c + 4, 2, 2), '#ff6a20', { z: 3, em: true, bevel: 1 });
    p.fill(p.mask().rect(c - 6, c - 3, 3, 6), '#59687e', { z: 5, bevel: 1 });
  },
  human(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), k = role === 'heavy' ? 1.3 : 1, ph = Math.sin(f * Math.PI / 2) * 2.4 * k;
    p.fill(p.mask().ell(c - 2 + ph, c - 3.5 * k, 3.4 * k, 2.2 * k), pl.dark, { z: 0, bevel: 2 }); p.fill(p.mask().ell(c - 2 - ph, c + 3.5 * k, 3.4 * k, 2.2 * k), pl.dark, { z: 0, bevel: 2 });
    // zbraň
    if (role === 'inf1') { p.fill(p.mask().rect(c + 2, c + 2.5, 13, 3), pl.dark, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c + 11, c + 3, 6, 2), pl.metal, { z: 5.5, bevel: 1 }); p.px(c + 17, c + 4, pl.glow, { em: true }); }
    else if (role === 'sniper') { p.fill(p.mask().rect(c + 1, c + 3, 18, 2), pl.dark, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c + 6, c + 1.5, 5, 2), pl.metal, { z: 6, bevel: 1 }); p.px(c + 19, c + 4, '#ff4040', { em: true }); }
    else if (role === 'inf2') { p.fill(p.mask().rect(c - 8, c - 2.5, 20, 4), '#556070', { z: 6, bevel: 2 }); p.fill(p.mask().rect(c + 11, c - 3, 3, 5), pl.accent, { z: 6, bevel: 1 }); p.fill(p.mask().rect(c - 9, c - 2, 2, 3), pl.dark, { z: 6 }); }
    else if (role === 'heavy') { for (let i = -1; i <= 1; i++) p.fill(p.mask().rect(c + 4, c + 3.5 + i * 1.6, 15, 1.3), pl.metal, { z: 6, bevel: 1 }); p.fill(p.mask().rect(c + 3, c + 1.5, 6, 6), pl.dark, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c - 9, c - 5, 6, 10), pl.hull2, { z: 6, bevel: 2 }); }
    else if (role === 'support') { p.fill(p.mask().rect(c - 8, c - 5, 7, 10), '#e8ecf2', { z: 6, bevel: 2 }); p.fill(p.mask().rect(c - 6.5, c - 1, 4, 2), '#e22', { z: 7 }); p.fill(p.mask().rect(c - 5.5, c - 2.5, 2, 5), '#e22', { z: 7 }); p.fill(p.mask().rect(c + 3, c + 3, 8, 2), pl.metal, { z: 5, bevel: 1 }); p.px(c + 11, c + 4, '#6cf', { em: true }); }
    p.fill(p.mask().ell(c, c, 5.6 * k, 7.6 * k), pl.hull, { z: 2.5, bevel: 4, round: true });
    p.fill(p.mask().ell(c - 1, c, 3.6 * k, 5.2 * k), pl.hull2, { z: 5, bevel: 3, round: true });
    p.fill(p.mask().ell(c, c - 7.4 * k, 3 * k, 2.6 * k), TEAM, { z: 5, bevel: 2, team: true }); p.fill(p.mask().ell(c, c + 7.4 * k, 3 * k, 2.6 * k), TEAM, { z: 5, bevel: 2, team: true });
    p.fill(p.mask().ell(c + 1, c, 4.3 * k, 4.3 * k), pl.metal, { z: 7, bevel: 3, round: true });
    p.fill(p.mask().rect(c + 4 * k, c - 2, 2, 4), pl.glow, { z: 8, em: true }); p.dline(c - 3, c - 2, c - 3, c + 2, pl.dark);
  },
  robot(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), k = role === 'heavy' ? 1.3 : 1, ph = (f % 2 ? 1 : -1) * 2 * (f > 1 ? 1 : .3);
    p.fill(p.mask().rect(c - 5 + ph, c - 6 * k, 8, 3.5 * k), pl.dark, { z: 0, bevel: 1 }); p.fill(p.mask().rect(c - 5 - ph, c + 2.5 * k, 8, 3.5 * k), pl.dark, { z: 0, bevel: 1 });
    // paže se zbraní
    if (role === 'inf1') { p.fill(p.mask().rect(c + 2, c + 3, 12, 3), pl.dark, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c + 12, c + 3.5, 4, 2), pl.glow, { z: 5.5, em: true }); }
    else if (role === 'inf2') { p.fill(p.mask().rect(c - 6, c - 3, 18, 6), '#43524f', { z: 6, bevel: 2 }); for (let i = 0; i < 3; i++) p.fill(p.mask().rect(c + 8, c - 2.5 + i * 2, 5, 1.4), pl.accent, { z: 7, em: true }); }
    else if (role === 'sniper') { p.fill(p.mask().rect(c + 1, c + 3, 20, 2), pl.dark, { z: 5, bevel: 1 }); p.px(c + 21, c + 4, pl.glow, { em: true }); p.fill(p.mask().rect(c + 6, c + 1, 4, 3), pl.glow, { z: 6, em: true }); }
    else if (role === 'heavy') { p.fill(p.mask().rect(c + 3, c + 2, 11, 6), pl.dark, { z: 5, bevel: 2 }); p.fill(p.mask().rect(c + 14, c + 3, 6, 4), '#ff7a2a', { z: 6, em: true }); p.fill(p.mask().rect(c - 8, c - 6, 5, 12), pl.hull2, { z: 6, bevel: 2 }); }
    else if (role === 'support') { p.fill(p.mask().rect(c + 3, c + 3, 10, 3), pl.metal, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c - 8, c - 5, 6, 10), pl.hull2, { z: 6, bevel: 2 }); p.fill(p.mask().rect(c - 7, c - 1, 4, 2), pl.glow, { z: 7, em: true }); p.fill(p.mask().rect(c - 6, c - 2, 2, 4), pl.glow, { z: 7, em: true }); }
    p.fill(p.mask().poly([[c - 6 * k, c - 7 * k], [c + 4 * k, c - 8 * k], [c + 7 * k, c], [c + 4 * k, c + 8 * k], [c - 6 * k, c + 7 * k], [c - 8 * k, c]]), pl.hull, { z: 2.5, bevel: 3 });
    p.fill(p.mask().poly([[c - 4 * k, c - 4 * k], [c + 3 * k, c - 4 * k], [c + 3 * k, c + 4 * k], [c - 4 * k, c + 4 * k]]), pl.hull2, { z: 4.5, bevel: 2 });
    p.fill(p.mask().rect(c - 2, c - 7.5 * k, 5, 3), TEAM, { z: 5, bevel: 1, team: true }); p.fill(p.mask().rect(c - 2, c + 4.5 * k, 5, 3), TEAM, { z: 5, bevel: 1, team: true });
    p.fill(p.mask().rect(c + 2, c - 3, 5, 6), pl.dark, { z: 6, bevel: 2 }); p.fill(p.mask().rect(c + 5, c - 1.2, 2, 2.4), pl.glow, { z: 7, em: true });
    p.fill(p.mask().ell(c - 3, c, 1.8), pl.glow, { z: 6, em: true });
  },
  drone(p, d, f) { // Mek – těžební dron
    const S = p.w, c = S / 2, pl = P(d.race), b = f ? 1 : 0;
    p.fill(p.mask().ell(c, c, 11, 11), pl.dark, { z: 0, bevel: 2 });
    p.fill(p.mask().ell(c, c, 9, 9), pl.hull, { z: 2, bevel: 4, round: true }); p.fill(p.mask().ell(c, c, 6, 6), pl.hull2, { z: 4, bevel: 3, round: true });
    p.fill(p.mask().ell(c, c, 3.2, 3.2), pl.glow, { z: 5, em: true });
    p.fill(p.mask().rect(c + 6, c - 7, 9, 3), pl.metal, { z: 5 - b, bevel: 1 }); p.fill(p.mask().rect(c + 6, c + 4, 9, 3), pl.metal, { z: 5 - b, bevel: 1 });
    p.fill(p.mask().poly([[c + 14, c - 8], [c + 18, c - 4], [c + 14, c - 4]]), pl.accent, { z: 5, em: true }); p.fill(p.mask().poly([[c + 14, c + 8], [c + 18, c + 4], [c + 14, c + 4]]), pl.accent, { z: 5, em: true });
    p.fill(p.mask().ell(c - 6, c - 7, 2.5), TEAM, { z: 4, team: true }); p.fill(p.mask().ell(c - 6, c + 7, 2.5), TEAM, { z: 4, team: true });
  },
  larva(p, d, f) { // Xeno – larva dělník
    const S = p.w, c = S / 2, pl = P(d.race), w = Math.sin(f * 1.57) * 1.6;
    for (let i = 0; i < 4; i++) { const x = c - 9 + i * 5, y = c + Math.sin(i * 1.4 + f * 1.57) * 1.6, r = 4.2 - Math.abs(i - 1.5) * .45; p.fill(p.mask().ell(x, y, r, r * 1.05), i % 2 ? pl.hull : mix(pl.hull, pl.accent, .25), { z: 2, bevel: 3, round: true }); }
    p.fill(p.mask().ell(c + 11, c + w * .5, 4.6, 4), mix(pl.hull2, pl.accent, .2), { z: 3, bevel: 3, round: true });
    p.fill(p.mask().poly([[c + 14, c - 2.5 + w * .5], [c + 19, c - 1.2], [c + 14, c - .6]]), '#d9c8b8', { z: 4, bevel: 1 }); p.fill(p.mask().poly([[c + 14, c + 2.5 + w * .5], [c + 19, c + 1.2], [c + 14, c + .6]]), '#d9c8b8', { z: 4, bevel: 1 });
    p.fill(p.mask().ell(c + 11, c - 2.2 + w * .5, 1.1), pl.glow, { z: 5, em: true }); p.fill(p.mask().ell(c + 11, c + 2.8 + w * .5, 1.1), pl.glow, { z: 5, em: true });
    p.fill(p.mask().ell(c - 2, c, 2, 2.5), TEAM, { z: 4, team: true });
    p.fill(p.mask().ell(c - 6, c + 3, 1.6, 1.2), pl.accent, { z: 3, em: true });
  },
  wheels(p, d, f) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = f * 2;
    for (const [x, y] of [[-10, -9], [0, -9.5], [10, -9], [-10, 9], [0, 9.5], [10, 9]]) { p.fill(p.mask().rect(c + x - 3.2, c + y - 2, 6.4, 4), '#1c1f26', { z: 0, bevel: 2 }); p.dline(c + x - 2 + (ph % 3), c + y - 2, c + x - 2 + (ph % 3), c + y + 1.5, '#444b57', { dz: .5 }); }
    p.fill(p.mask().poly([[c - 15, c - 7], [c + 10, c - 8], [c + 17, c - 3], [c + 17, c + 3], [c + 10, c + 8], [c - 15, c + 7]]), pl.hull, { z: 2.5, bevel: 3 });
    p.fill(p.mask().rect(c - 12, c - 5, 14, 10), pl.hull2, { z: 4.5, bevel: 2 }); p.fill(p.mask().rect(c - 14, c - 6.5, 4, 3), TEAM, { z: 5, team: true }); p.fill(p.mask().rect(c - 14, c + 3.5, 4, 3), TEAM, { z: 5, team: true });
    p.fill(p.mask().poly([[c + 3, c - 4], [c + 11, c - 3], [c + 11, c + 3], [c + 3, c + 4]]), '#7ad0ff', { z: 5, bevel: 1, em: true });
  },
  tracked(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), big = role === 'tank2', ar = role === 'arty', L = big ? 20 : ar ? 19 : 17, W = big ? 14 : ar ? 11 : 11;
    for (const sg of [-1, 1]) {
      p.fill(p.mask().rrect(c - L, c + sg * (W - 1) - (sg < 0 ? 4.5 : 0) - (sg > 0 ? 0 : 0) - 0, L * 2, 9, 3).rect(0, 0, 0, 0), '#20242c', { z: 0, bevel: 3 });
    }
    // pásy – animovaný vzor
    for (const sg of [-1, 1]) for (let x = -L + 2; x < L - 1; x += 3) { const xx = c + x + (f % 3); if (xx < c + L - 2 && xx > c - L + 1) p.dline(xx, c + sg * (W - 1) - (sg < 0 ? 4.5 : 0), xx, c + sg * (W - 1) - (sg < 0 ? 4.5 : 0) + 8, '#3c424e', { dz: .6 }); }
    p.fill(p.mask().poly([[c - L + 2, c - W + 2], [c + L - 5, c - W + 1], [c + L, c - W / 2], [c + L, c + W / 2], [c + L - 5, c + W - 1], [c - L + 2, c + W - 2]]), pl.hull, { z: 3, bevel: 4 });
    p.fill(p.mask().rect(c - L + 4, c - W + 4, L * 2 - 14, W * 2 - 8), pl.hull2, { z: 5, bevel: 2 });
    p.fill(p.mask().rect(c - L + 1, c - 4, 4, 8), TEAM, { z: 5.5, bevel: 1, team: true });
    p.fill(p.mask().rect(c - L + 6, c - W + 2, 5, 2), pl.accent, { z: 5, em: true });
    p.dline(c - 2, c - W + 3, c - 2, c + W - 3, pl.dark); p.dline(c + 5, c - W + 3, c + 5, c + W - 3, pl.dark);
  },
  hover(p, d, f, role) { // Mek – plazmový tank, vznášedlo
    const S = p.w, c = S / 2, pl = P(d.race);
    p.fill(p.mask().ell(c, c, 20, 12), pl.glow, { z: 0, bevel: 1, em: true }); p.fill(p.mask().ell(c, c, 18, 10).erase().ell(c, c, 15, 8).draw(), pl.dark, { z: 0 });
    p.fill(p.mask().poly([[c - 17, c - 8], [c + 4, c - 11], [c + 20, c - 4], [c + 20, c + 4], [c + 4, c + 11], [c - 17, c + 8]]), pl.hull, { z: 3, bevel: 4 });
    p.fill(p.mask().poly([[c - 12, c - 5], [c + 4, c - 7], [c + 13, c - 3], [c + 13, c + 3], [c + 4, c + 7], [c - 12, c + 5]]), pl.hull2, { z: 5, bevel: 3 });
    p.fill(p.mask().rect(c - 16, c - 4, 5, 8), TEAM, { z: 6, team: true, bevel: 1 });
    for (const sg of [-1, 1]) p.fill(p.mask().rect(c - 16, c + sg * 8 - 1.5, 9, 3), pl.glow, { z: 4, em: true });
  },
  spider(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = f % 2, ar = role === 'arty';
    const legs = [[-1, -10, -13], [-1, -2, -14], [-1, 7, -12], [1, -10, 13], [1, -2, 14], [1, 7, 12]];
    legs.forEach(([sg, bx, ty], i) => {
      const lift = ((i + ph + (sg > 0 ? 1 : 0)) % 2) ? 3 : 0; const fx = c + bx + (lift ? 3 : -1), fy = c + ty * 1.55 * Math.sign(ty) * 1 * (1) ;
      const hx = c + bx * .3, hy = c + sg * 5, kx = c + bx + (lift ? 1 : 0), ky = c + sg * 16 - sg * lift * .6, ex = c + bx + 3 * (lift ? 1 : -1) + 1, ey = c + sg * 23;
      p.fill(p.mask().line(hx, hy, kx, ky, 3).line(kx, ky, ex, ey, 2.2), pl.hull2, { z: 1 + (lift ? 1.5 : 0), bevel: 2, round: true });
      p.fill(p.mask().ell(ex, ey, 1.7), pl.metal, { z: 2, bevel: 1 });
    });
    p.fill(p.mask().ell(c, c, 15, 11), pl.dark, { z: 2, bevel: 2 });
    p.fill(p.mask().poly([[c - 14, c - 8], [c + 4, c - 12], [c + 16, c - 5], [c + 16, c + 5], [c + 4, c + 12], [c - 14, c + 8]]), pl.hull, { z: 4, bevel: 4 });
    p.fill(p.mask().ell(c - 2, c, 8, 6.5), pl.hull2, { z: 6, bevel: 3, round: true }); p.fill(p.mask().ell(c - 11, c, 3, 5), TEAM, { z: 6, team: true, bevel: 2 });
    p.fill(p.mask().ell(c + 9, c, 3, 2.5), pl.glow, { z: 7, em: true }); p.fill(p.mask().ell(c - 2, c, 2.4), pl.glow, { z: 8, em: true });
  },
  walker(p, d, f, role) { // Terran Colossus – dvounohý robot (trup)
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * Math.PI / 2) * 6;
    for (const sg of [-1, 1]) { const o = sg * ph; p.fill(p.mask().rrect(c - 10 + o, c + sg * 17 - 5, 26, 10, 3), pl.hull2, { z: 1, bevel: 4 }); p.fill(p.mask().rect(c + 10 + o, c + sg * 17 - 4, 7, 8), pl.dark, { z: 2, bevel: 2 }); p.fill(p.mask().ell(c + o, c + sg * 10, 6, 5), pl.hull, { z: 3, bevel: 4, round: true }); }
    p.fill(p.mask().poly([[c - 22, c - 13], [c + 10, c - 15], [c + 22, c - 6], [c + 22, c + 6], [c + 10, c + 15], [c - 22, c + 13]]), pl.hull, { z: 5, bevel: 5 });
    p.fill(p.mask().poly([[c - 17, c - 8], [c + 8, c - 10], [c + 17, c - 4], [c + 17, c + 4], [c + 8, c + 10], [c - 17, c + 8]]), pl.hull2, { z: 8, bevel: 4 });
    p.fill(p.mask().rect(c - 20, c - 10, 8, 20), pl.dark, { z: 7, bevel: 2 }); p.fill(p.mask().rect(c - 18, c - 6, 4, 12), pl.accent, { z: 8, em: true });
    p.fill(p.mask().rect(c - 6, c - 14, 12, 4), TEAM, { z: 8, bevel: 1, team: true }); p.fill(p.mask().rect(c - 6, c + 10, 12, 4), TEAM, { z: 8, bevel: 1, team: true });
    p.fill(p.mask().rrect(c + 4, c - 6, 14, 12, 3), pl.metal, { z: 10, bevel: 3 }); p.fill(p.mask().rect(c + 14, c - 3, 3, 6), pl.glow, { z: 11, em: true });
  },
  titan(p, d, f, role) { // Mek titán
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * Math.PI / 2) * 6;
    for (const sg of [-1, 1]) { const o = sg * ph; p.fill(p.mask().poly([[c - 14 + o, c + sg * 22 - 6], [c + 20 + o, c + sg * 22 - 5], [c + 24 + o, c + sg * 22], [c + 20 + o, c + sg * 22 + 5], [c - 14 + o, c + sg * 22 + 6]]), pl.hull2, { z: 1, bevel: 4 }); p.fill(p.mask().ell(c + o, c + sg * 13, 7, 6), pl.hull, { z: 3, bevel: 4, round: true }); }
    p.fill(p.mask().poly([[c - 26, c - 14], [c + 8, c - 20], [c + 26, c - 8], [c + 26, c + 8], [c + 8, c + 20], [c - 26, c + 14], [c - 30, c]]), pl.hull, { z: 5, bevel: 6 });
    p.fill(p.mask().poly([[c - 18, c - 9], [c + 6, c - 12], [c + 18, c - 5], [c + 18, c + 5], [c + 6, c + 12], [c - 18, c + 9]]), pl.hull2, { z: 8, bevel: 4 });
    for (const sg of [-1, 1]) { p.fill(p.mask().rect(c - 2, c + sg * 17 - 3, 24, 6), pl.dark, { z: 9, bevel: 2 }); p.fill(p.mask().rect(c + 19, c + sg * 17 - 2, 6, 4), pl.glow, { z: 10, em: true }); p.fill(p.mask().ell(c - 6, c + sg * 18, 3.5), TEAM, { z: 9, team: true, bevel: 2 }); }
    p.fill(p.mask().ell(c - 2, c, 7, 7), pl.dark, { z: 9, bevel: 2 }); p.fill(p.mask().ell(c - 2, c, 4.5, 4.5), pl.glow, { z: 11, em: true }); p.fill(p.mask().rect(c + 8, c - 2, 7, 4), pl.glow, { z: 10, em: true });
  },
  beast(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * 1.57) * 3.2, big = role === 'tank1' ? 1.2 : 1;
    // nohy
    for (const [bx, sg] of [[6, -1], [6, 1], [-6, -1], [-6, 1]]) { const o = ph * (bx > 0 ? 1 : -1) * sg; p.fill(p.mask().line(c + bx, c + sg * 4 * big, c + bx + o, c + sg * 9 * big, 2.6).line(c + bx + o, c + sg * 9 * big, c + bx + o + 3, c + sg * 11 * big, 1.6), pl.hull2, { z: 1, bevel: 2, round: true }); }
    // ocas
    p.fill(p.mask().line(c - 8, c, c - 14, c + Math.sin(f * 1.57) * 3, 3).line(c - 14, c + Math.sin(f * 1.57) * 3, c - 18, c + Math.sin(f * 1.57 + 1) * 4, 1.6), pl.hull2, { z: 1, bevel: 2, round: true });
    p.fill(p.mask().ell(c - 1, c, 11 * big, 5.5 * big), pl.hull, { z: 3, bevel: 4, round: true });
    for (let i = 0; i < 4; i++) p.fill(p.mask().poly([[c - 6 + i * 4, c - 3], [c - 4 + i * 4, c - 8], [c - 2 + i * 4, c - 3]]), pl.accent, { z: 5, bevel: 1 });
    p.fill(p.mask().ell(c - 3, c, 5, 3), mix(pl.hull2, pl.accent, .3), { z: 5, bevel: 2, round: true });
    p.fill(p.mask().poly([[c + 8 * big, c - 4], [c + 17 * big, c - 2], [c + 19 * big, c], [c + 17 * big, c + 2], [c + 8 * big, c + 4]]), mix(pl.hull, '#d9b8c8', .15), { z: 4, bevel: 3 });
    p.fill(p.mask().poly([[c + 17 * big, c - 1], [c + 22 * big, c - 3 + ph * .2], [c + 19 * big, c]]), '#e8dccc', { z: 5, bevel: 1 }); p.fill(p.mask().poly([[c + 17 * big, c + 1], [c + 22 * big, c + 3 - ph * .2], [c + 19 * big, c]]), '#e8dccc', { z: 5, bevel: 1 });
    p.fill(p.mask().ell(c + 12 * big, c - 2.5, 1.1), pl.glow, { z: 6, em: true }); p.fill(p.mask().ell(c + 12 * big, c + 2.5, 1.1), pl.glow, { z: 6, em: true });
    p.fill(p.mask().ell(c - 4, c, 2.2, 2.2), TEAM, { z: 6, team: true });
  },
  bug(p, d, f, role) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * 1.57) * 2.4;
    for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) { const x = c - 4 + i * 5, o = ph * ((i + (sg > 0 ? 1 : 0)) % 2 ? 1 : -1); p.fill(p.mask().line(x, c + sg * 3, x + o, c + sg * 10, 2).line(x + o, c + sg * 10, x + o + 2, c + sg * 14, 1.4), pl.hull2, { z: 1, bevel: 2, round: true }); }
    p.fill(p.mask().ell(c - 8, c, 8, 6.5), mix(pl.hull, pl.accent, .18), { z: 3, bevel: 4, round: true });
    if (role === 'inf2' || role === 'arty') p.fill(p.mask().ell(c - 8, c, 4, 3.5), pl.accent, { z: 5.5, em: true, bevel: 2 });
    p.fill(p.mask().ell(c + 2, c, 6, 5), pl.hull, { z: 4, bevel: 3, round: true });
    p.fill(p.mask().ell(c + 9, c, 4.4, 4), pl.hull2, { z: 5, bevel: 3, round: true });
    p.fill(p.mask().line(c + 11, c - 3, c + 17, c - 5, 2), '#e8dccc', { z: 5, bevel: 1 }); p.fill(p.mask().line(c + 11, c + 3, c + 17, c + 5, 2), '#e8dccc', { z: 5, bevel: 1 });
    if (role === 'sniper') p.fill(p.mask().poly([[c + 12, c - 1], [c + 24, c], [c + 12, c + 1]]), pl.accent, { z: 6, em: true });
    p.fill(p.mask().ell(c + 10, c - 2, 1.1), pl.glow, { z: 6, em: true }); p.fill(p.mask().ell(c + 10, c + 2, 1.1), pl.glow, { z: 6, em: true });
    p.fill(p.mask().ell(c + 1, c, 2.2, 2.6), TEAM, { z: 6, team: true });
    if (role === 'support') { p.fill(p.mask().ell(c - 8, c, 3, 3), '#ffe6f0', { z: 6, em: true }); }
  },
  beetle(p, d, f) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * 1.57) * 2;
    for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) { const x = c - 6 + i * 6, o = ph * ((i + (sg > 0 ? 1 : 0)) % 2 ? 1 : -1); p.fill(p.mask().line(x, c + sg * 6, x + o, c + sg * 13, 2.6).line(x + o, c + sg * 13, x + o + 2, c + sg * 17, 1.8), pl.hull2, { z: 1, bevel: 2, round: true }); }
    p.fill(p.mask().ell(c - 2, c, 15, 13), pl.hull2, { z: 3, bevel: 5, round: true });
    p.fill(p.mask().ell(c - 2, c, 13, 11), pl.hull, { z: 6, bevel: 6, round: true });
    p.dline(c - 14, c, c + 10, c, pl.dark, { dz: -1.2 }); for (const x of [-8, -2, 4]) { p.dline(c + x, c - 10, c + x - 2, c + 10, pl.dark, { dz: -1 }); }
    for (const [x, y] of [[-6, -6], [2, -5], [-6, 6], [2, 5]]) p.fill(p.mask().ell(c + x, c + y, 2.4), mix(pl.hull, pl.accent, .5), { z: 8, bevel: 2, round: true });
    p.fill(p.mask().ell(c - 10, c, 2.6), TEAM, { z: 8, team: true });
    p.fill(p.mask().ell(c + 14, c, 5, 5), pl.hull2, { z: 4, bevel: 3, round: true }); p.fill(p.mask().line(c + 17, c - 3, c + 24, c - 7, 3), '#e8dccc', { z: 5, bevel: 1 }); p.fill(p.mask().line(c + 17, c + 3, c + 24, c + 7, 3), '#e8dccc', { z: 5, bevel: 1 });
    p.fill(p.mask().ell(c + 16, c - 2, 1.2), pl.glow, { z: 6, em: true }); p.fill(p.mask().ell(c + 16, c + 2, 1.2), pl.glow, { z: 6, em: true });
  },
  worm(p, d, f) {
    const S = p.w, c = S / 2, pl = P(d.race);
    for (let i = 7; i >= 0; i--) { const x = c + 22 - i * 6.2, y = c + Math.sin(i * .9 + f * 1.57) * 3.4, r = 6.8 - i * .45; p.fill(p.mask().ell(x, y, r, r), i % 2 ? pl.hull : mix(pl.hull, pl.accent, .2), { z: 2, bevel: 4, round: true }); if (i % 2) p.fill(p.mask().ell(x, y - 1, r * .55, r * .35), pl.accent, { z: 5, em: true, bevel: 1 }); }
    p.fill(p.mask().ell(c + 24, c + Math.sin(f * 1.57) * 0, 7.6, 7), pl.hull2, { z: 3, bevel: 4, round: true });
    p.fill(p.mask().ell(c + 28, c, 4.4, 4.6), '#2a0f18', { z: 3, bevel: 2 });
    for (let a = 0; a < 6; a++) { const an = a / 6 * 6.283; p.fill(p.mask().poly([[c + 28 + Math.cos(an) * 4.6, c + Math.sin(an) * 4.8], [c + 28 + Math.cos(an + .3) * 8, c + Math.sin(an + .3) * 8.6], [c + 28 + Math.cos(an + .6) * 4.6, c + Math.sin(an + .6) * 4.8]]), '#ecdcc8', { z: 5, bevel: 1 }); }
    p.fill(p.mask().ell(c - 6, c + Math.sin(3.6 + f * 1.57) * 3.4, 2.4), TEAM, { z: 6, team: true });
  },
  behemoth(p, d, f) {
    const S = p.w, c = S / 2, pl = P(d.race), ph = Math.sin(f * 1.57) * 5;
    for (const [bx, sg] of [[14, -1], [14, 1], [-12, -1], [-12, 1]]) { const o = ph * (bx > 0 ? 1 : -1) * sg; p.fill(p.mask().line(c + bx, c + sg * 10, c + bx + o, c + sg * 21, 6).line(c + bx + o, c + sg * 21, c + bx + o + 5, c + sg * 26, 4), pl.hull2, { z: 1, bevel: 3, round: true }); p.fill(p.mask().ell(c + bx + o + 5, c + sg * 26, 3), '#e8dccc', { z: 3, bevel: 2 }); }
    p.fill(p.mask().line(c - 22, c, c - 34, c + Math.sin(f * 1.57) * 5, 7).line(c - 34, c + Math.sin(f * 1.57) * 5, c - 40, c + Math.sin(f * 1.57 + 1) * 6, 3), pl.hull2, { z: 2, bevel: 3, round: true });
    p.fill(p.mask().ell(c - 2, c, 26, 16), pl.hull, { z: 4, bevel: 8, round: true });
    p.fill(p.mask().ell(c - 6, c, 18, 10), mix(pl.hull2, pl.accent, .15), { z: 8, bevel: 6, round: true });
    for (let i = 0; i < 6; i++) { const x = c - 18 + i * 6; p.fill(p.mask().poly([[x, c - 9], [x + 3, c - 17], [x + 6, c - 9]]), '#d9c8b8', { z: 9, bevel: 2 }); p.fill(p.mask().poly([[x, c + 9], [x + 3, c + 17], [x + 6, c + 9]]), '#d9c8b8', { z: 9, bevel: 2 }); }
    for (const [x, y] of [[-10, -4], [-4, 4], [2, -3], [-12, 5]]) p.fill(p.mask().ell(c + x, c + y, 3), pl.accent, { z: 11, em: true, bevel: 2 });
    p.fill(p.mask().ell(c + 22, c, 10, 8), pl.hull2, { z: 6, bevel: 4, round: true });
    p.fill(p.mask().poly([[c + 26, c - 6], [c + 38, c - 10], [c + 30, c - 3]]), '#efe4d4', { z: 8, bevel: 1 }); p.fill(p.mask().poly([[c + 26, c + 6], [c + 38, c + 10], [c + 30, c + 3]]), '#efe4d4', { z: 8, bevel: 1 });
    p.fill(p.mask().ell(c + 26, c - 3.6, 1.8), pl.glow, { z: 9, em: true }); p.fill(p.mask().ell(c + 26, c + 3.6, 1.8), pl.glow, { z: 9, em: true });
    p.fill(p.mask().ell(c - 14, c, 4.4), TEAM, { z: 12, team: true, bevel: 2 });
  },
  flyer(p, d, f) {
    const S = p.w, c = S / 2, pl = P(d.race);
    if (d.race === 'xeno') {
      p.fill(p.mask().poly([[c + 8, c], [c - 2, c - 17], [c - 14, c - 12], [c - 8, c - 2], [c - 8, c + 2], [c - 14, c + 12], [c - 2, c + 17]]), mix(pl.hull2, pl.accent, .2), { z: 2, bevel: 4 });
      p.fill(p.mask().ell(c - 1, c, 11, 4.5), pl.hull, { z: 5, bevel: 4, round: true }); p.fill(p.mask().ell(c + 9, c, 4.5, 3.5), pl.hull2, { z: 6, bevel: 3, round: true });
      p.fill(p.mask().ell(c + 10, c - 1.5, 1), pl.glow, { z: 7, em: true }); p.fill(p.mask().ell(c + 10, c + 1.5, 1), pl.glow, { z: 7, em: true });
      for (const sg of [-1, 1]) p.dline(c - 2, c + sg * 3, c - 8, c + sg * 13, pl.dark);
      p.fill(p.mask().ell(c - 4, c, 2), TEAM, { z: 7, team: true });
    } else if (d.race === 'mek') {
      p.fill(p.mask().poly([[c + 16, c], [c - 4, c - 15], [c - 14, c - 13], [c - 8, c], [c - 14, c + 13], [c - 4, c + 15]]), pl.hull, { z: 2, bevel: 4 });
      p.fill(p.mask().poly([[c + 14, c], [c - 2, c - 6], [c - 10, c], [c - 2, c + 6]]), pl.hull2, { z: 5, bevel: 3 });
      p.fill(p.mask().ell(c + 2, c, 3, 3), pl.glow, { z: 7, em: true }); for (const sg of [-1, 1]) { p.fill(p.mask().rect(c - 6, c + sg * 11 - 1, 12, 2), pl.glow, { z: 4, em: true }); p.fill(p.mask().rect(c - 13, c + sg * 11 - 2, 5, 4), TEAM, { z: 4, team: true }); }
      p.fill(p.mask().rect(c - 15, c - 2, 3, 4), pl.glow, { z: 3, em: true });
    } else {
      p.fill(p.mask().poly([[c + 10, c - 2], [c - 4, c - 18], [c - 12, c - 17], [c - 6, c - 3], [c - 8, c], [c - 6, c + 3], [c - 12, c + 17], [c - 4, c + 18], [c + 10, c + 2]]), pl.hull2, { z: 2, bevel: 3 });
      p.fill(p.mask().ell(c, c, 14, 5), pl.hull, { z: 4, bevel: 4, round: true }); p.fill(p.mask().ell(c + 4, c, 6, 3), '#8ad8ff', { z: 7, bevel: 2, em: true });
      p.fill(p.mask().rect(c + 8, c - 7, 8, 2), pl.metal, { z: 5, bevel: 1 }); p.fill(p.mask().rect(c + 8, c + 5, 8, 2), pl.metal, { z: 5, bevel: 1 });
      p.fill(p.mask().rect(c - 12, c - 14, 6, 3), TEAM, { z: 4, team: true }); p.fill(p.mask().rect(c - 12, c + 11, 6, 3), TEAM, { z: 4, team: true });
      p.fill(p.mask().rect(c - 14, c - 2, 3, 4), pl.accent, { z: 4, em: true });
    }
  },
};
// otočné věže vozidel
const turrets = {
  tracked(p, d, role) {
    const S = p.w, c = S / 2, pl = P(d.race), big = role === 'tank2', ar = role === 'arty';
    if (ar) { p.fill(p.mask().rect(c - 2, c - 3, 32, 6), pl.dark, { z: 7, bevel: 2 }); p.fill(p.mask().rect(c + 26, c - 4, 6, 8), pl.metal, { z: 8, bevel: 2 }); p.fill(p.mask().rrect(c - 12, c - 9, 22, 18, 4), pl.hull, { z: 7, bevel: 4 }); p.fill(p.mask().rect(c - 8, c - 6, 12, 12), pl.hull2, { z: 9, bevel: 3 }); p.fill(p.mask().rect(c - 11, c - 8, 3, 4), TEAM, { z: 10, team: true }); return; }
    const bl = big ? 30 : 24;
    p.fill(p.mask().rect(c + 4, c - (big ? 5 : 1.8), bl - 4, 3.6), pl.dark, { z: 7, bevel: 2 }); p.fill(p.mask().rect(c + bl - 6, c - (big ? 6 : 2.6), 6, big ? 5 : 5.2), pl.metal, { z: 8, bevel: 2 }); if (big) { p.fill(p.mask().rect(c + 4, c + 1.4, bl - 4, 3.6), pl.dark, { z: 7, bevel: 2 }); p.fill(p.mask().rect(c + bl - 6, c + .6, 6, 5.2), pl.metal, { z: 8, bevel: 2 }); }
    p.fill(p.mask().ell(c, c, big ? 12 : 10, big ? 10 : 8.5), pl.hull, { z: 6.5, bevel: 5, round: true }); p.fill(p.mask().ell(c - 1, c, big ? 8 : 6.5, big ? 6.5 : 5.5), pl.hull2, { z: 9, bevel: 3, round: true });
    p.fill(p.mask().ell(c - 3, c - 3, 2.2), TEAM, { z: 10, team: true }); p.fill(p.mask().rect(c + 3, c - 1, 4, 2), pl.accent, { z: 10, em: true });
  },
  wheels(p, d) { const S = p.w, c = S / 2, pl = P(d.race); p.fill(p.mask().rect(c, c - 1.5, 17, 3), pl.dark, { z: 7, bevel: 1 }); p.fill(p.mask().ell(c - 1, c, 5, 4.5), pl.hull2, { z: 7, bevel: 3, round: true }); p.px(c + 17, c, pl.glow, { em: true }); },
  hover(p, d) { const S = p.w, c = S / 2, pl = P(d.race); p.fill(p.mask().rect(c + 4, c - 2, 16, 4), pl.dark, { z: 8, bevel: 1 }); p.fill(p.mask().ell(c + 20, c, 3, 3), pl.glow, { z: 9, em: true }); p.fill(p.mask().ell(c, c, 9, 7.5), pl.hull, { z: 8, bevel: 4, round: true }); p.fill(p.mask().ell(c - 1, c, 5.5, 4.5), pl.hull2, { z: 10, bevel: 3, round: true }); p.fill(p.mask().ell(c - 3, c, 2), pl.glow, { z: 11, em: true }); },
  spider(p, d, role) { const S = p.w, c = S / 2, pl = P(d.race), ar = role === 'arty'; if (ar) { p.fill(p.mask().rect(c, c - 2.5, 30, 5), pl.dark, { z: 9, bevel: 2 }); p.fill(p.mask().rect(c + 24, c - 3.5, 6, 7), pl.glow, { z: 10, em: true }); } else { p.fill(p.mask().rect(c + 2, c - 6, 17, 2.4), pl.dark, { z: 9, bevel: 1 }); p.fill(p.mask().rect(c + 2, c + 3.6, 17, 2.4), pl.dark, { z: 9, bevel: 1 }); p.px(c + 19, c - 5, pl.glow, { em: true }); p.px(c + 19, c + 5, pl.glow, { em: true }); } p.fill(p.mask().ell(c, c, 7.5, 6.5), pl.hull, { z: 9, bevel: 4, round: true }); p.fill(p.mask().ell(c, c, 4, 3.5), pl.hull2, { z: 11, bevel: 2, round: true }); },
  walker(p, d) { const S = p.w, c = S / 2, pl = P(d.race); for (const sg of [-1, 1]) { p.fill(p.mask().rect(c + 6, c + sg * 11 - 2.5, 26, 5), pl.dark, { z: 12, bevel: 2 }); p.fill(p.mask().rect(c + 28, c + sg * 11 - 3.5, 6, 7), pl.metal, { z: 13, bevel: 2 }); p.fill(p.mask().rrect(c - 6, c + sg * 11 - 6, 18, 12, 3), pl.hull, { z: 11, bevel: 3 }); p.fill(p.mask().rect(c + 30, c + sg * 11 - 1, 3, 2), pl.glow, { z: 14, em: true }); } p.fill(p.mask().ell(c - 6, c, 6, 5), pl.hull2, { z: 12, bevel: 3, round: true }); p.fill(p.mask().rect(c - 4, c - 2, 6, 4), pl.glow, { z: 14, em: true }); },
  titan(p, d) { const S = p.w, c = S / 2, pl = P(d.race); for (const sg of [-1, 1]) { p.fill(p.mask().rect(c + 6, c + sg * 17 - 3, 28, 6), pl.dark, { z: 12, bevel: 2 }); p.fill(p.mask().rect(c + 30, c + sg * 17 - 4, 7, 8), pl.glow, { z: 13, em: true }); p.fill(p.mask().rrect(c - 8, c + sg * 17 - 7, 20, 14, 4), pl.hull, { z: 11, bevel: 4 }); } },
};
const hasTurret = { tracked: 1, wheels: 1, hover: 1, spider: 1, walker: 1, titan: 1 };

// ---------------------------------------------------------------- lodě
function hullPoly(L, prof, style, c, n = 14) { // profil šířky podél délky: prof(t)=poloviční šířka
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = c - L / 2 + t * L; let w = prof(t); if (style === 'machine') w = Math.round(w / 2) * 2 + (i % 2 ? 0 : 1); top.push([x, c - w]); bot.push([x, c + w]); }
  return top.concat(bot.reverse());
}
function shipPainter(role, race, L) {
  const S = Math.ceil(L + 14), p = new Pix(S, S), c = S / 2, pl = P(race), st = RACES[race].style;
  const mounts = [], engines = [];
  const T = (m, o = {}) => p.fill(m, TEAM, { team: true, bevel: 2, ...o });
  const hull = (prof, z = 3, col = pl.hull) => { const poly = hullPoly(L, prof, st, c); p.fill(p.mask().poly(poly), col, { z, bevel: Math.max(3, L / 14), round: st === 'organic' }); };
  const wid = L * { probe: .35, fighter: .3, bomber: .36, corvette: .22, frigate: .2, cruiser: .2, battleship: .2, transport: .27, colony: .3, flagship: .2 }[role];
  const sm = (t) => Math.sin(t * Math.PI);
  const prof = {
    probe: t => wid * (.2 + .8 * Math.pow(sm(Math.min(1, t * 1.15)), .6)) * (1 - t * .3), fighter: t => wid * .3 * (.4 + sm(t) * .9),
    bomber: t => wid * .5 * (.5 + sm(t) * .5), corvette: t => wid * (t < .85 ? .5 + sm(t) * .5 : 1 - (t - .85) * 6), frigate: t => wid * (t < .9 ? .6 + sm(t) * .4 : 1 - (t - .9) * 8),
    cruiser: t => wid * (t < .9 ? .55 + sm(t) * .45 : 1 - (t - .9) * 8), battleship: t => wid * (t < .92 ? .6 + sm(t) * .4 : 1 - (t - .92) * 10),
    transport: t => wid * (t < .9 ? .85 : 1 - (t - .9) * 9) * (.8 + .2 * sm(t)), colony: t => wid * (.55 + .45 * sm(t)), flagship: t => wid * (t < .92 ? .55 + sm(t) * .45 : 1 - (t - .92) * 9),
  }[role];
  const ex = (x, y, r) => { engines.push([x - c, y - c, r]); p.fill(p.mask().rect(x - r * 1.4, y - r, r * 1.6, r * 2), pl.dark, { z: 2, bevel: 2 }); p.fill(p.mask().rect(x - r * 1.9, y - r * .75, r * .8, r * 1.5), pl.glow, { z: 3, em: true }); };
  const mount = (x, y, r = 3) => { mounts.push([x - c, y - c, r]); p.fill(p.mask().ell(x, y, r, r), pl.metal, { z: 7, bevel: 2, round: true }); };
  // křídla podle role (pod trupem)
  const wing = (x0, x1, span, sweep, col = pl.hull2) => { for (const sg of [-1, 1]) p.fill(p.mask().poly([[x0, c + sg * wid * .2], [x1, c + sg * span], [x1 + sweep, c + sg * span], [x0 + L * .15, c + sg * wid * .2]]), col, { z: 1.5, bevel: 3 }); };
  if (role === 'fighter') wing(c - L * .32, c - L * .1, wid * 1.5, -L * .15);
  if (role === 'bomber') wing(c - L * .3, c + L * .02, wid * 1.1, -L * .2);
  if (role === 'probe') { for (const sg of [-1, 1]) p.fill(p.mask().line(c - L * .1, c + sg * wid * .4, c - L * .3, c + sg * wid * 1.1, 2), pl.metal, { z: 1, bevel: 1 }); }
  if (role === 'corvette') for (const sg of [-1, 1]) p.fill(p.mask().poly([[c - L * .25, c + sg * wid * .5], [c - L * .05, c + sg * wid * 1.3], [c + L * .12, c + sg * wid * 1.3], [c + L * .15, c + sg * wid * .5]]), pl.hull2, { z: 1.5, bevel: 3 });
  if (role === 'frigate' || role === 'cruiser' || role === 'battleship' || role === 'flagship') for (const sg of [-1, 1]) p.fill(p.mask().poly([[c - L * .38, c + sg * wid * .7], [c - L * .22, c + sg * wid * (1.2 + (role === 'battleship' ? .3 : 0))], [c + L * .1, c + sg * wid * 1.05], [c + L * .18, c + sg * wid * .6]]), pl.hull2, { z: 1.5, bevel: 3 });
  hull(prof, 3);
  // vnitřní vrstva (paluba)
  const inner = t => prof(t) * .62;
  p.fill(p.mask().poly(hullPoly(L * .86, inner, st, c, 12).map(q => [q[0] + L * .01, q[1]])), pl.hull2, { z: 6, bevel: Math.max(2, L / 20) });
  // týmové proužky
  T(p.mask().rect(c - L * .3, c - wid * .15, L * .22, wid * .3), { z: 7 });
  if (role !== 'probe' && role !== 'fighter') { T(p.mask().rect(c - L * .1, c - wid * .85, L * .12, 2.6), { z: 7 }); T(p.mask().rect(c - L * .1, c + wid * .85 - 2.6, L * .12, 2.6), { z: 7 }); }
  const panel = () => { const n = Math.floor(L / 12); for (let i = 1; i < n; i++) { const x = c - L / 2 + L * i / n; const w = prof(i / n) * .85; p.dline(x, c - w, x, c + w, pl.dark); } p.dline(c - L * .45, c, c + L * .4, c, pl.dark, { dz: -.4 }); };
  if (st === 'steel') panel();
  if (st === 'machine') { // svítící obvody
    for (let i = 1; i < 6; i++) { const x = c - L / 2 + L * i / 6.5, w = inner(i / 6.5) * .85; p.dline(x, c - w, x + 3, c - w * .4, pl.glow, { em: true, dz: 0 }); p.dline(x, c + w, x + 3, c + w * .4, pl.glow, { em: true, dz: 0 }); }
    p.fill(p.mask().ell(c - L * .02, c, Math.max(3, L * .05), Math.max(3, L * .05)), pl.glow, { z: 9, em: true, bevel: 2 });
  }
  if (st === 'organic') { // žilky, pustuly
    for (let i = 0; i < Math.floor(L / 10); i++) { const x = c - L * .4 + i * (L * .8 / Math.floor(L / 10)), w = inner(i / Math.floor(L / 10) * .9 + .05) * .6 * (i % 2 ? 1 : -1); p.fill(p.mask().ell(x, c + w, Math.max(1.6, L / 40)), pl.accent, { z: 8, em: true, bevel: 2 }); }
    p.dline(c - L * .4, c, c + L * .38, c, pl.accent, { em: false });
  }
  if (st === 'crystal') { // krystalové hroty a zářící jádro
    const n = Math.max(2, Math.floor(L / 22));
    for (let i = 0; i < n; i++) { const x = c - L * .3 + i * (L * .6 / n), w = inner(i / n * .8 + .1); for (const sg of [-1, 1]) p.fill(p.mask().poly([[x, c + sg * w * .3], [x + L * .05, c + sg * (w + L * .05)], [x + L * .09, c + sg * w * .3]]), '#b184f0', { z: 8, bevel: 2 }); }
    p.fill(p.mask().poly([[c - L * .12, c], [c + L * .04, c - wid * .28], [c + L * .2, c], [c + L * .04, c + wid * .28]]), '#58a8e8', { z: 9, bevel: 3 });
  }
  // role-specifické prvky
  if (role === 'probe') { p.fill(p.mask().ell(c + L * .12, c, L * .16, L * .16), pl.dark, { z: 8, bevel: 2 }); p.fill(p.mask().ell(c + L * .12, c, L * .08, L * .08), pl.glow, { z: 9, em: true }); ex(c - L * .32, c, 2.2); }
  else if (role === 'fighter') { p.fill(p.mask().ell(c + L * .12, c, L * .13, wid * .18), '#7ad0ff', { z: 8, bevel: 2, em: st !== 'steel' }); ex(c - L * .36, c - wid * .12, 2.2); ex(c - L * .36, c + wid * .12, 2.2); mounts.push([L * .26, -wid * .18, 1.5], [L * .26, wid * .18, 1.5]); }
  else if (role === 'bomber') { for (const sg of [-1, 1]) { p.fill(p.mask().rrect(c - L * .05, c + sg * wid * .85 - 2, L * .3, 4, 2), pl.dark, { z: 6, bevel: 1 }); p.fill(p.mask().ell(c + L * .27, c + sg * wid * .85, 2, 2), pl.accent, { z: 7, em: true }); } ex(c - L * .38, c - wid * .25, 2.6); ex(c - L * .38, c + wid * .25, 2.6); mounts.push([L * .2, 0, 2]); }
  else if (role === 'corvette') { ex(c - L * .43, c - wid * .35, 2.6); ex(c - L * .43, c + wid * .35, 2.6); mount(c + L * .12, c, 3.4); mount(c - L * .12, c - wid * .6, 2.6); mount(c - L * .12, c + wid * .6, 2.6); p.fill(p.mask().ell(c + L * .3, c, 2.6, 2.6), '#7ad0ff', { z: 8, em: true }); }
  else if (role === 'frigate') { ex(c - L * .46, c - wid * .4, 3); ex(c - L * .46, c + wid * .4, 3); mount(c + L * .15, c, 4); mount(c - L * .05, c, 4); mount(c - L * .12, c - wid * .85, 3); mount(c - L * .12, c + wid * .85, 3); p.fill(p.mask().rect(c + L * .28, c - 3, L * .1, 6), pl.glow, { z: 8, em: true }); }
  else if (role === 'cruiser') { ex(c - L * .47, c - wid * .5, 3.6); ex(c - L * .47, c, 3.6); ex(c - L * .47, c + wid * .5, 3.6); mount(c + L * .2, c, 4.6); mount(c + L * .02, c, 5); mount(c - L * .16, c, 4.6); mount(c + L * .04, c - wid * .9, 3.4); mount(c + L * .04, c + wid * .9, 3.4); p.fill(p.mask().rect(c - L * .28, c - 3, L * .12, 6), pl.dark, { z: 8, bevel: 2 }); p.fill(p.mask().rect(c - L * .27, c - 1.4, L * .1, 2.8), pl.glow, { z: 9, em: true }); }
  else if (role === 'battleship') { for (const k of [-1, 0, 1]) ex(c - L * .48, c + k * wid * .55, 4.4); mount(c + L * .26, c, 5.6); mount(c + L * .1, c, 6); mount(c - L * .06, c, 6); mount(c - L * .22, c, 5.6); for (const sg of [-1, 1]) { mount(c + L * .12, c + sg * wid * .9, 4); mount(c - L * .08, c + sg * wid * .95, 4); } p.fill(p.mask().rrect(c - L * .36, c - wid * .22, L * .12, wid * .44, 3), pl.dark, { z: 10, bevel: 3 }); p.fill(p.mask().rect(c - L * .35, c - wid * .08, L * .1, wid * .16), pl.glow, { z: 11, em: true }); }
  else if (role === 'transport') { p.fill(p.mask().rrect(c - L * .35, c - wid * .55, L * .55, wid * 1.1, 3), pl.hull, { z: 6, bevel: 3 }); for (let i = 0; i < 4; i++) p.dline(c - L * .3 + i * L * .13, c - wid * .5, c - L * .3 + i * L * .13, c + wid * .5, pl.dark); for (const k of [-1, 1]) ex(c - L * .45, c + k * wid * .5, 3.6); p.fill(p.mask().rect(c - L * .12, c - wid * .35, L * .22, wid * .7), pl.dark, { z: 7, bevel: 2 }); p.fill(p.mask().ell(c + L * .32, c, 4, 4), '#7ad0ff', { z: 8, em: true }); p.px(c - L * .1, c, pl.accent, { em: true }); }
  else if (role === 'colony') { p.fill(p.mask().ell(c + L * .02, c, L * .25, L * .25), pl.hull, { z: 6, bevel: 6, round: true }); p.fill(p.mask().ell(c + L * .02, c, L * .16, L * .16), '#7ad0ff', { z: 10, bevel: 5, round: true, em: st !== 'steel' }); for (let a = 0; a < 8; a++) { const an = a / 8 * 6.283; p.px(c + L * .02 + Math.cos(an) * L * .22, c + Math.sin(an) * L * .22, '#fff7c0', { em: true }); } for (const k of [-1, 1]) ex(c - L * .46, c + k * wid * .55, 4); ex(c - L * .46, c, 4); }
  else if (role === 'flagship') { for (const k of [-2, -1, 0, 1, 2]) ex(c - L * .49, c + k * wid * .42, 4.6); for (const x of [.32, .2, .08, -.04, -.16, -.28]) mount(c + L * x, c, 6); for (const sg of [-1, 1]) for (const x of [.18, 0, -.18]) mount(c + L * x, c + sg * wid * .92, 4.4); p.fill(p.mask().rrect(c - L * .42, c - wid * .25, L * .14, wid * .5, 3), pl.dark, { z: 11, bevel: 3 }); p.fill(p.mask().rect(c - L * .4, c - wid * .1, L * .1, wid * .2), pl.glow, { z: 12, em: true }); p.fill(p.mask().rect(c + L * .3, c - 4, L * .16, 8), pl.dark, { z: 10, bevel: 3 }); p.fill(p.mask().rect(c + L * .44, c - 2, L * .04, 4), pl.glow, { z: 11, em: true }); }
  // světla / okna
  if (L > 60) for (let i = 0; i < L / 10; i++) { const x = c - L * .35 + (i * 9.3) % (L * .6), y = c + ((i * 7) % 5 - 2) * wid * .25; p.px(x, y, st === 'steel' ? '#ffe28a' : pl.glow, { em: true, onlyOpaque: true }); }
  p.finalize();
  return { p, S, mounts, engines };
}

// ---------------------------------------------------------------- veřejné API
const cache = new Map();
export function unitSprite(key) {
  let s = cache.get(key); if (s) return s;
  const d = DEFS[key], art = d.art, role = d.role;
  if (d.k === 's') { const r = shipPainter(role, d.race, d.size); s = { kind: 's', S: r.S, body: [r.p], turret: null, frames: 1, mounts: r.mounts, engines: r.engines, size: d.size }; }
  else {
    const S = SIZES[art] || 34, frames = FRAMES[art] || 2, body = [], fn = painters[art];
    for (let f = 0; f < frames; f++) { const p = new Pix(S, S); fn(p, d, f, role); p.finalize(); body.push(p); }
    let turret = null; if (hasTurret[art]) { turret = new Pix(S, S); turrets[art](turret, d, role); turret.finalize(); }
    s = { kind: 'u', S, body, turret, frames, art };
  }
  cache.set(key, s); return s;
}
const baked = new Map();
export function bakedUnit(key, teamHex, layer, dirIndex, frame, ndirs = 16) {
  const k = `${key}|${teamHex}|${layer}|${dirIndex}|${frame}`; let c = baked.get(k); if (c) return c;
  const s = unitSprite(key), pix = layer === 'turret' ? s.turret : s.body[frame % s.body.length]; if (!pix) return null;
  c = pix.bake(dirIndex / ndirs * Math.PI * 2, hex(teamHex)); baked.set(k, c); return c;
}
export function unitDisplayScale(key) { const d = DEFS[key]; return d.k === 's' ? 1 : 1; }
