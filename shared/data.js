// Datově řízená definice ras, jednotek, budov, technologií a biomů.
export const TILE = 32, TPS = 20, DT = 1 / TPS;
export const RES = ['iron', 'crystal', 'fuel', 'gold', 'ame'];
export const RES_COLORS = ['#c9a27a', '#5ad2ff', '#b8ff4a', '#ffd23c', '#c46bff'];
export const T = { GROUND: 0, ROUGH: 1, SHALLOW: 2, DEEP: 3, FOREST: 4, ROCK: 5 };
export const TPASS = [1, 1, 1, 0, 1, 0];
export const TSPEED = [1, .78, .55, 0, .62, 0];
export const TBUILD = [1, 1, 0, 0, 0, 0];
export const TCOVER = [0, .05, 0, 0, .28, 0];

export const PLAYER_COLORS = ['#3b8cff', '#ff4a4a', '#37d67a', '#ffd23b', '#c45bff', '#ff9a2e', '#2ee6e6', '#ff6fb5',
  '#a8d83b', '#8f9bb3', '#b5651d', '#ffffff', '#00a86b', '#e0457b', '#5b5bd6', '#d4a017'];

export const DMG = {
  bullet: { light: 1.25, medium: .8, heavy: .5, struct: .4, ship: .5 },
  cannon: { light: .8, medium: 1.1, heavy: 1.2, struct: 1, ship: .8 },
  missile: { light: .8, medium: 1, heavy: 1.1, struct: 1.2, ship: 1.2 },
  energy: { light: 1, medium: 1, heavy: 1, struct: .9, ship: 1 },
  flame: { light: 1.5, medium: 1, heavy: .7, struct: 1.1, ship: .7 },
  acid: { light: 1, medium: 1.1, heavy: 1.3, struct: 1.2, ship: .9 },
  siege: { light: .7, medium: .9, heavy: 1, struct: 1.8, ship: .8 },
  melee: { light: 1.2, medium: 1, heavy: .8, struct: .9, ship: .5 },
};

export const BIOMES = {
  green: { n: ['Zelená planeta', 'Green world'], g: ['#4f8a3a', '#5d9a45', '#44782f'], r: ['#8a7a4a', '#7a6a3e'], sh: ['#3a7fb0', '#4a95c8'], dp: ['#1f4f86', '#26639f'], fo: ['#2a5a24', '#35702d'], rk: ['#7b7f86', '#9a9ea6'], liquid: 'water', deco: 'tree', lake: .27, rock: .12, forest: .3, rough: .3, tint: [255, 245, 220, .0], atm: '#7fc4ff', ore: 1, cry: .8, fuel: 1 },
  lava: { n: ['Lávová planeta', 'Lava world'], g: ['#3a2a28', '#443230', '#30221f'], r: ['#5a3a30', '#6a4638'], sh: ['#7a3010', '#a44412'], dp: ['#ff5a14', '#ff8a1e'], fo: ['#2a1a18', '#3a2420'], rk: ['#1d1514', '#2a1d1b'], liquid: 'lava', deco: 'spire', lake: .24, rock: .17, forest: .0, rough: .35, tint: [255, 120, 40, .07], atm: '#ff7a30', ore: 1.8, cry: .6, fuel: 1.2, hazard: 1.5 },
  ice: { n: ['Ledová planeta', 'Ice world'], g: ['#dbe9f2', '#cfe0ec', '#e6f1f8'], r: ['#b9cfe0', '#a9c3d6'], sh: ['#8ec2de', '#9fd0ea'], dp: ['#2b5f8e', '#336fa3'], fo: ['#9fc2d4', '#b2d0de'], rk: ['#6c8fae', '#86a9c6'], liquid: 'ice', deco: 'iceSpire', lake: .22, rock: .14, forest: .1, rough: .3, tint: [200, 225, 255, .05], atm: '#bfe6ff', ore: .9, cry: 1.7, fuel: .8, storm: 'snow' },
  desert: { n: ['Pouštní planeta', 'Desert world'], g: ['#d9b86a', '#caa95c', '#e3c677'], r: ['#b98d4a', '#a87d40'], sh: ['#a98a50', '#b99a5c'], dp: ['#7a5a2c', '#6a4c24'], fo: ['#7c8a3a', '#8e9c46'], rk: ['#8a5a36', '#a06a40'], liquid: 'tar', deco: 'mesa', lake: .12, rock: .22, forest: .08, rough: .38, tint: [255, 210, 140, .06], atm: '#ffcf8a', ore: 1.1, cry: .8, fuel: 1.5, storm: 'sand' },
  toxic: { n: ['Toxická planeta', 'Toxic world'], g: ['#5a6a3a', '#4f5f33', '#667845'], r: ['#6a5a3a', '#5a4a30'], sh: ['#7fc42a', '#98dc38'], dp: ['#3c8a1c', '#4aa224'], fo: ['#7a2a8a', '#9a3aae'], rk: ['#3a4a2a', '#4a5c34'], liquid: 'acid', deco: 'fungus', lake: .3, rock: .1, forest: .34, rough: .3, tint: [150, 255, 90, .05], atm: '#9aff5a', ore: 1, cry: 1.1, fuel: 1.6, hazard: 1 },
  crystal: { n: ['Krystalová planeta', 'Crystal world'], g: ['#3a3260', '#443a72', '#302a54'], r: ['#52468a', '#60539e'], sh: ['#4a7ad8', '#5e90ee'], dp: ['#24246a', '#2c2c80'], fo: ['#2a2a4a', '#363660'], rk: ['#8a5aff', '#5ad2ff'], liquid: 'water', deco: 'crystal', lake: .16, rock: .24, forest: .0, rough: .32, tint: [170, 150, 255, .06], atm: '#a58aff', ore: .8, cry: 2.2, fuel: 1 },
  ocean: { n: ['Oceánská planeta', 'Ocean world'], g: ['#c6b480', '#b8a672', '#d4c490'], r: ['#9a8a5a', '#8a7a50'], sh: ['#3aa6c8', '#52bcdc'], dp: ['#0e4a8a', '#145ea6'], fo: ['#2f8a4a', '#3a9e56'], rk: ['#6a6a70', '#7e7e86'], liquid: 'water', deco: 'palm', lake: .52, rock: .07, forest: .2, rough: .2, tint: [180, 240, 255, .04], atm: '#7fd8ff', ore: .8, cry: 1, fuel: 1.1 },
  dark: { n: ['Temná planeta', 'Dark world'], g: ['#16202e', '#1a2636', '#121a26'], r: ['#1f2d40', '#263650'], sh: ['#12506a', '#17688a'], dp: ['#0a2a44', '#0c3456'], fo: ['#143a4a', '#1a4a5c'], rk: ['#0c1018', '#121824'], liquid: 'water', deco: 'glowcap', lake: .22, rock: .16, forest: .26, rough: .3, tint: [0, 20, 60, .0], atm: '#2a8aff', ore: 1.1, cry: 1.5, fuel: 1, dark: 1 },
  mech: { n: ['Mechanická planeta', 'Mechanical world'], g: ['#575c63', '#4e5359', '#5f656c'], r: ['#6b6258', '#5d554c'], sh: ['#3a3f46', '#464c54'], dp: ['#1d2127', '#13161a'], fo: ['#4a4f58', '#5a606a'], rk: ['#2c3036', '#383d45'], liquid: 'oil', deco: 'pylon', lake: .14, rock: .22, forest: .15, rough: .4, tint: [190, 200, 215, .03], atm: '#c8d4e8', ore: 2, cry: .8, fuel: 1 },
  jungle: { n: ['Džunglová planeta', 'Jungle world'], g: ['#2f6a2a', '#3a7a30', '#285c24'], r: ['#5a4a2a', '#6a5a34'], sh: ['#2e8a6a', '#3aa07c'], dp: ['#0e5a4a', '#126a58'], fo: ['#175a1f', '#1f7028'], rk: ['#4a4a3a', '#5a5a48'], liquid: 'water', deco: 'bigtree', lake: .2, rock: .08, forest: .52, rough: .25, tint: [140, 255, 150, .04], atm: '#7affb0', ore: 1, cry: 1, fuel: 1.2 },
};
export const BIOME_LIST = Object.keys(BIOMES);

// ---------------- Rasy ----------------
export const RACES = {
  terran: { id: 'terran', n: ['Terrané', 'Terrans'], style: 'steel',
    d: ['Lidské impérium: univerzální armáda a silná obrana. Drahé, ale odolné.', 'Human empire: versatile army and strong defense. Costly but sturdy.'],
    adv: ['Univerzálnost, silné obranné věže', 'Versatile, strong defensive towers'], dis: ['Vysoká spotřeba surovin', 'High resource consumption'],
    labels: ['Železo', 'Krystaly', 'Palivo', 'Zlato', 'Ametyst'], labelsEn: ['Iron', 'Crystals', 'Fuel', 'Gold', 'Amethyst'],
    pal: { hull: '#7e8ea6', hull2: '#56657c', dark: '#2a3342', accent: '#ff9a3a', glow: '#5ad2ff', metal: '#a9b6c8' },
    mods: { cost: 1.12, time: 1, hp: 1, dmg: 1, spd: 1, regen: 0, power: 1, tur: 1.35, bhp: 1.25, boost: ['Stim', 'Stim'] } },
  mek: { id: 'mek', n: ['Mekanoidi', 'Mekanoids'], style: 'machine',
    d: ['Strojová civilizace: automatická výroba a opravy, ale extrémní spotřeba energie.', 'Machine civilization: automated production and repair, but extreme power use.'],
    adv: ['Rychlá výroba, samoopravy, bez populace jídla', 'Fast production, self-repair'], dis: ['Extrémní spotřeba energie', 'Extreme power demand'],
    labels: ['Kov', 'Jádra', 'Palivo', 'Zlato', 'Ametyst'], labelsEn: ['Metal', 'Cores', 'Fuel', 'Gold', 'Amethyst'],
    pal: { hull: '#5d7a74', hull2: '#3c5550', dark: '#16221f', accent: '#38ffb0', glow: '#38ffb0', metal: '#9ab8b0' },
    mods: { cost: 1, time: .78, hp: .92, dmg: 1.05, spd: 1, regen: .008, power: 2.2, tur: 1, bhp: 1, boost: ['Přetaktování', 'Overclock'] } },
  xeno: { id: 'xeno', n: ['Xenomorfové', 'Xenomorphs'], style: 'organic',
    d: ['Biologický roj: levní, rychlí a regenerující se tvorové. Budovy rostou jako živé organismy.', 'Biological swarm: cheap, fast, regenerating creatures. Buildings grow as living organisms.'],
    adv: ['Rychlé množení, regenerace, rostoucí budovy', 'Fast spawning, regeneration, growing buildings'], dis: ['Slabší základní jednotky', 'Weaker basic units'],
    labels: ['Biomasa', 'Minerály', 'Plyn', 'Zlato', 'Ametyst'], labelsEn: ['Biomass', 'Minerals', 'Gas', 'Gold', 'Amethyst'],
    pal: { hull: '#8a5a7a', hull2: '#5c3a58', dark: '#26142a', accent: '#b8ff3a', glow: '#b8ff3a', metal: '#c9a0b8' },
    mods: { cost: .72, time: .55, hp: .85, dmg: .92, spd: 1.12, regen: .016, power: 0, tur: 1, bhp: .9, boost: ['Zuřivost', 'Frenzy'] } },
  krys: { id: 'krys', n: ['Krystalidi', 'Crystallids'], style: 'crystal',
    d: ['Živé krystaly: jednotky chrání energetický štít, budovy a obrana jsou velmi pevné. Drahé a pomalejší.', 'Living crystals: units are protected by energy shields, buildings and defences are very sturdy. Costly and slower.'],
    adv: ['Štíty na jednotkách, pevné budovy a věže', 'Unit shields, sturdy buildings and towers'], dis: ['Drahé a pomalé', 'Costly and slow'],
    labels: ['Ruda', 'Krystaly', 'Palivo', 'Zlato', 'Ametyst'], labelsEn: ['Ore', 'Crystals', 'Fuel', 'Gold', 'Amethyst'],
    pal: { hull: '#8f6ac8', hull2: '#5f4494', dark: '#251a40', accent: '#d9b45a', glow: '#8ad8ff', metal: '#d8c8a0' },
    mods: { cost: 1.12, time: 1.1, hp: .95, dmg: 1.06, spd: .95, regen: 0, power: .8, tur: 1.25, bhp: 1.2, shield: .28, boost: ['Rezonance', 'Resonance'] } },
};
export const RACE_LIST = Object.keys(RACES);

// ---------------- Role: pozemní jednotky ----------------
// w: zbraň {ty,dmg,cd,rng,sp,fx,splash,g,a,s,n} ; c: cena
const UR = {
  worker: { era: 1, hp: 45, ar: 0, at: 'light', spd: 92, r: 11, sight: 8, c: { iron: 50 }, time: 8, pop: 1, w: { ty: 'melee', dmg: 4, cd: 1.2, rng: 24, sp: 0, fx: 'claw', g: 1 }, worker: 1, art: 'worker' },
  inf1: { era: 1, hp: 55, ar: 0, at: 'light', spd: 86, r: 10, sight: 9, c: { iron: 60 }, time: 8, pop: 1, w: { ty: 'bullet', dmg: 7, cd: .62, rng: 160, sp: 900, fx: 'tracer', g: 1, a: 1 }, art: 'human', boost: 1 },
  inf2: { era: 2, hp: 62, ar: 0, at: 'light', spd: 76, r: 10, sight: 9, c: { iron: 90, crystal: 30 }, time: 11, pop: 1, w: { ty: 'missile', dmg: 24, cd: 1.9, rng: 215, sp: 420, fx: 'rocket', splash: 28, g: 1, a: 1 }, art: 'human' },
  sniper: { era: 2, hp: 46, ar: 0, at: 'light', spd: 78, r: 10, sight: 12, c: { iron: 80, crystal: 40, ame: 15 }, time: 12, pop: 1, w: { ty: 'bullet', dmg: 40, cd: 2.4, rng: 320, sp: 1600, fx: 'sniper', g: 1 }, art: 'human' },
  heavy: { era: 2, hp: 170, ar: 3, at: 'heavy', spd: 62, r: 13, sight: 9, c: { iron: 130, crystal: 30, gold: 20 }, time: 15, pop: 2, w: { ty: 'cannon', dmg: 12, cd: .5, rng: 140, sp: 800, fx: 'tracer', g: 1, a: 1 }, art: 'human' },
  support: { era: 2, hp: 52, ar: 0, at: 'light', spd: 88, r: 10, sight: 9, c: { iron: 70, crystal: 40 }, time: 12, pop: 1, heal: 9, w: null, art: 'human' },
  scout: { era: 1, hp: 82, ar: 1, at: 'medium', spd: 150, r: 14, sight: 13, c: { iron: 80 }, time: 10, pop: 1, w: { ty: 'bullet', dmg: 5, cd: .5, rng: 150, sp: 900, fx: 'tracer', g: 1 }, art: 'wheels' },
  tank1: { era: 2, hp: 200, ar: 2, at: 'heavy', spd: 95, r: 17, sight: 9, c: { iron: 130, crystal: 20 }, time: 15, pop: 2, w: { ty: 'cannon', dmg: 21, cd: 1.2, rng: 195, sp: 650, fx: 'shell', g: 1 }, art: 'tracked' },
  tank2: { era: 3, hp: 380, ar: 5, at: 'heavy', spd: 68, r: 21, sight: 10, c: { iron: 220, crystal: 60, gold: 50 }, time: 24, pop: 3, w: { ty: 'cannon', dmg: 44, cd: 1.8, rng: 240, sp: 620, fx: 'shell', splash: 18, g: 1 }, art: 'tracked' },
  arty: { era: 3, hp: 125, ar: 1, at: 'medium', spd: 55, r: 18, sight: 9, c: { iron: 180, crystal: 80, ame: 40 }, time: 22, pop: 3, w: { ty: 'siege', dmg: 58, cd: 3.4, rng: 460, sp: 380, fx: 'arc', splash: 60, g: 1 }, art: 'tracked' },
  walker: { era: 4, hp: 950, ar: 8, at: 'heavy', spd: 52, r: 30, sight: 11, c: { iron: 600, crystal: 300, fuel: 100, gold: 120, ame: 100 }, time: 45, pop: 6, w: { ty: 'energy', dmg: 32, cd: .9, rng: 270, sp: 800, fx: 'bolt', splash: 22, g: 1, a: 1, n: 2 }, art: 'walker' },
  air1: { era: 3, hp: 140, ar: 1, at: 'medium', spd: 135, r: 16, sight: 11, c: { iron: 150, crystal: 60, fuel: 40, ame: 30 }, time: 18, pop: 2, fly: 1, w: { ty: 'missile', dmg: 9, cd: .5, rng: 175, sp: 560, fx: 'rocket', g: 1, a: 1 }, art: 'flyer' },
};
// přepisy podle ras
const UO = {
  terran: {
    worker: { n: ['Inženýr', 'Engineer'], art: 'worker' }, inf1: { n: ['Pěšák', 'Marine'] }, inf2: { n: ['Raketometčík', 'Rocketeer'] },
    sniper: { n: ['Odstřelovač', 'Sniper'] }, heavy: { n: ['Exo-voják', 'Exo-Trooper'] }, support: { n: ['Bojový medik', 'Combat Medic'] },
    scout: { n: ['Průzkumné vozidlo', 'Recon Buggy'] }, tank1: { n: ['Lehký tank Hunter', 'Hunter Light Tank'] }, tank2: { n: ['Těžký tank Bulwark', 'Bulwark Heavy Tank'] },
    arty: { n: ['Samohybná houfnice', 'Howitzer'] }, walker: { n: ['Colossus', 'Colossus'], art: 'walker' }, air1: { n: ['Gunship Hornet', 'Hornet Gunship'] },
  },
  mek: {
    worker: { n: ['Těžební dron', 'Mining Drone'], c: { iron: 40 }, art: 'drone', hp: 38, spd: 100 },
    inf1: { n: ['Robo-pěchota', 'Robo-Trooper'], art: 'robot', w: { ty: 'energy', dmg: 7, cd: .6, rng: 160, sp: 700, fx: 'pbolt', g: 1, a: 1 } },
    inf2: { n: ['Raketový bot', 'Missile Bot'], art: 'robot' },
    sniper: { n: ['Cílovač', 'Targeter'], art: 'robot', w: { ty: 'energy', dmg: 38, cd: 2.4, rng: 330, sp: 0, fx: 'beam', g: 1 } },
    heavy: { n: ['Drtič', 'Crusher'], art: 'robot', hp: 200, w: { ty: 'flame', dmg: 7, cd: .25, rng: 90, sp: 500, fx: 'flame', g: 1 } },
    support: { n: ['Opravářský bot', 'Repair Bot'], art: 'robot', heal: 14, repairs: 1 },
    scout: { n: ['Průzkumná sonda', 'Scout Probe'], art: 'flyer', fly: 1, hp: 60, spd: 170, sight: 15, w: { ty: 'energy', dmg: 4, cd: .5, rng: 140, sp: 800, fx: 'pbolt', g: 1, a: 1 } },
    tank1: { n: ['Plazmový tank', 'Plasma Tank'], art: 'hover', w: { ty: 'energy', dmg: 24, cd: 1.3, rng: 200, sp: 520, fx: 'plasma', g: 1 } },
    tank2: { n: ['Pavoučí stroj', 'Spider Walker'], art: 'spider', w: { ty: 'energy', dmg: 20, cd: .7, rng: 220, sp: 700, fx: 'pbolt', g: 1, a: 1, n: 2 }, spd: 80 },
    arty: { n: ['Dělostřelecká platforma', 'Artillery Platform'], art: 'spider', w: { ty: 'siege', dmg: 60, cd: 3.2, rng: 470, sp: 360, fx: 'plasmaArc', splash: 64, g: 1 } },
    walker: { n: ['Mechanický titán', 'Mech Titan'], art: 'titan', hp: 1100, r: 34 },
    air1: { n: ['Dron Wasp', 'Wasp Drone'], art: 'flyer', w: { ty: 'energy', dmg: 9, cd: .45, rng: 170, sp: 750, fx: 'pbolt', g: 1, a: 1 } },
  },
  xeno: {
    worker: { n: ['Larva-dělník', 'Larva Drone'], art: 'larva', c: { iron: 35 } },
    inf1: { n: ['Lovec', 'Stalker'], art: 'beast', spd: 112, hp: 48, w: { ty: 'melee', dmg: 9, cd: .5, rng: 26, sp: 0, fx: 'claw', g: 1 } },
    inf2: { n: ['Kyselinový střelec', 'Acid Spitter'], art: 'bug', w: { ty: 'acid', dmg: 18, cd: 1.5, rng: 190, sp: 480, fx: 'acid', splash: 24, g: 1, a: 1 } },
    sniper: { n: ['Žihadlo', 'Stinger'], art: 'bug', w: { ty: 'bullet', dmg: 36, cd: 2.2, rng: 310, sp: 1200, fx: 'spine', g: 1, a: 1 } },
    heavy: { n: ['Obrněný brouk', 'Carapace Beetle'], art: 'beetle', hp: 230, ar: 5, spd: 66, w: { ty: 'melee', dmg: 22, cd: .8, rng: 30, sp: 0, fx: 'claw', g: 1 } },
    support: { n: ['Léčitel', 'Healer'], art: 'bug', heal: 12 },
    scout: { n: ['Skitter', 'Skitter'], art: 'beast', spd: 175, w: { ty: 'melee', dmg: 5, cd: .45, rng: 24, sp: 0, fx: 'claw', g: 1 } },
    tank1: { n: ['Ničitel', 'Ravager'], art: 'beast', hp: 220, w: { ty: 'acid', dmg: 20, cd: 1.2, rng: 175, sp: 520, fx: 'acid', g: 1 } },
    tank2: { n: ['Podzemní červ', 'Burrower Worm'], art: 'worm', hp: 420, w: { ty: 'melee', dmg: 55, cd: 1.6, rng: 44, sp: 0, fx: 'claw', splash: 40, g: 1 }, spd: 78 },
    arty: { n: ['Obléhací žluč', 'Bile Siege'], art: 'bug', w: { ty: 'siege', dmg: 56, cd: 3.3, rng: 450, sp: 340, fx: 'bile', splash: 62, g: 1 } },
    walker: { n: ['Behemot', 'Behemoth'], art: 'behemoth', hp: 1050, w: { ty: 'acid', dmg: 36, cd: 1, rng: 250, sp: 600, fx: 'acid', splash: 30, g: 1, a: 1, n: 2 } },
    air1: { n: ['Vznášedlo', 'Skimmer'], art: 'flyer', w: { ty: 'acid', dmg: 10, cd: .55, rng: 165, sp: 520, fx: 'acid', g: 1, a: 1 } },
  },
  krys: {
    worker: { n: ['Krystalový sběrač', 'Crystal Gatherer'], art: 'robot' },
    inf1: { n: ['Krystalový bojovník', 'Crystal Warrior'], art: 'robot', w: { ty: 'energy', dmg: 8, cd: .66, rng: 165, sp: 750, fx: 'pbolt', g: 1, a: 1 } },
    inf2: { n: ['Impulsní granátomet', 'Pulse Grenadier'], art: 'robot', w: { ty: 'siege', dmg: 22, cd: 2, rng: 220, sp: 400, fx: 'plasmaArc', splash: 34, g: 1 } },
    sniper: { n: ['Rezonanční střelec', 'Resonance Marksman'], art: 'robot', w: { ty: 'energy', dmg: 40, cd: 2.4, rng: 330, sp: 0, fx: 'beam', g: 1, a: 1 } },
    heavy: { n: ['Štítový strážce', 'Shield Warden'], art: 'robot', hp: 220, ar: 5, spd: 56, w: { ty: 'energy', dmg: 16, cd: .7, rng: 130, sp: 650, fx: 'plasma', g: 1 } },
    support: { n: ['Ladič krystalů', 'Crystal Attuner'], art: 'robot', heal: 11, repairs: 1 },
    scout: { n: ['Krystalový predátor', 'Crystal Predator'], art: 'beast', spd: 160, w: { ty: 'energy', dmg: 5, cd: .5, rng: 145, sp: 800, fx: 'pbolt', g: 1 } },
    tank1: { n: ['Prismatický skimmer', 'Prism Skimmer'], art: 'hover', w: { ty: 'energy', dmg: 23, cd: 1.2, rng: 200, sp: 600, fx: 'plasma', g: 1 } },
    tank2: { n: ['Plazmový tank', 'Plasma Tank'], art: 'tracked', w: { ty: 'energy', dmg: 48, cd: 1.9, rng: 245, sp: 560, fx: 'plasma', splash: 22, g: 1 } },
    arty: { n: ['Krystalový mortar', 'Crystal Mortar'], art: 'tracked', w: { ty: 'siege', dmg: 60, cd: 3.4, rng: 470, sp: 360, fx: 'plasmaArc', splash: 62, g: 1 } },
    walker: { n: ['Geodový titán', 'Geode Titan'], art: 'walker', r: 32 },
    air1: { n: ['Krystalové křídlo', 'Crystal Wing'], art: 'flyer', w: { ty: 'energy', dmg: 10, cd: .5, rng: 180, sp: 750, fx: 'pbolt', g: 1, a: 1 } },
  },
};

// ---------------- Lodě ----------------
const SR = {
  probe: { era: 3, hp: 40, sh: 0, ar: 0, spd: 270, r: 14, sight: 1000, c: { iron: 40, fuel: 30 }, time: 10, pop: 1, w: null, size: 20 },
  fighter: { era: 3, hp: 70, sh: 25, ar: 0, spd: 240, r: 16, sight: 600, c: { iron: 70, fuel: 30 }, time: 12, pop: 1, w: { ty: 'energy', dmg: 6, cd: .33, rng: 230, sp: 1100, fx: 'laser', s: 1, a: 1 }, size: 26 },
  bomber: { era: 3, hp: 120, sh: 25, ar: 0, spd: 170, r: 20, sight: 600, c: { iron: 110, crystal: 20, fuel: 60 }, time: 16, pop: 2, w: { ty: 'missile', dmg: 42, cd: 1.8, rng: 170, sp: 520, fx: 'torpedo', s: 1, b: 1 }, size: 32 },
  corvette: { era: 3, hp: 240, sh: 70, ar: 2, spd: 190, r: 26, sight: 650, c: { iron: 160, crystal: 40, fuel: 60 }, time: 20, pop: 2, w: { ty: 'energy', dmg: 12, cd: .5, rng: 310, sp: 1000, fx: 'laser', s: 1, a: 1, b: 1 }, size: 44 },
  frigate: { era: 4, hp: 560, sh: 170, ar: 4, spd: 140, r: 40, sight: 700, c: { iron: 300, crystal: 120, fuel: 100 }, time: 32, pop: 4, w: { ty: 'energy', dmg: 24, cd: .8, rng: 400, sp: 800, fx: 'plasmaS', s: 1, b: 1, n: 2 }, size: 64 },
  cruiser: { era: 4, hp: 1200, sh: 360, ar: 8, spd: 110, r: 58, sight: 750, c: { iron: 600, crystal: 250, fuel: 180, gold: 150 }, time: 48, pop: 6, w: { ty: 'energy', dmg: 40, cd: 1, rng: 500, sp: 900, fx: 'plasmaS', s: 1, b: 1, n: 3 }, size: 92 },
  battleship: { era: 5, hp: 2600, sh: 760, ar: 12, spd: 85, r: 82, sight: 800, c: { iron: 1200, crystal: 500, fuel: 400, gold: 300, ame: 200 }, time: 75, pop: 10, w: { ty: 'siege', dmg: 76, cd: 1.2, rng: 640, sp: 800, fx: 'plasmaS', splash: 40, s: 1, b: 1, n: 4 }, size: 128 },
  transport: { era: 3, hp: 420, sh: 110, ar: 3, spd: 150, r: 34, sight: 600, c: { iron: 220, crystal: 40, fuel: 80 }, time: 22, pop: 2, w: null, cap: 12, canLand: 1, size: 72 },
  colony: { era: 3, hp: 520, sh: 110, ar: 3, spd: 95, r: 40, sight: 600, c: { iron: 600, crystal: 200, fuel: 200 }, time: 45, pop: 3, w: null, colony: 1, canLand: 1, size: 84 },
  flagship: { era: 5, hp: 5600, sh: 1900, ar: 18, spd: 60, r: 120, sight: 900, c: { iron: 2600, crystal: 1200, fuel: 900, gold: 600, ame: 450 }, time: 140, pop: 16, w: { ty: 'siege', dmg: 120, cd: 1.5, rng: 820, sp: 850, fx: 'plasmaS', splash: 70, s: 1, b: 1, n: 6 }, size: 190 },
};
const SO = {
  terran: { probe: ['Průzkumná sonda', 'Recon Probe'], fighter: ['Stíhačka Viper', 'Viper Fighter'], bomber: ['Bombardér Anvil', 'Anvil Bomber'], corvette: ['Korveta Sentry', 'Sentry Corvette'], frigate: ['Fregata Aegis', 'Aegis Frigate'], cruiser: ['Křižník Titan', 'Titan Cruiser'], battleship: ['Bitevní loď Dominion', 'Dominion Battleship'], transport: ['Výsadková loď', 'Dropship'], colony: ['Kolonizační loď', 'Colony Ship'], flagship: ['Vlajková loď Empire', 'Empire Flagship'] },
  mek: { probe: ['Sonda Echo', 'Echo Probe'], fighter: ['Dronová stíhačka', 'Drone Fighter'], bomber: ['Bombardovací dron', 'Bomber Drone'], corvette: ['Automatická korveta', 'Auto-Corvette'], frigate: ['Automatická fregata', 'Auto-Frigate'], cruiser: ['Strojový křižník', 'Machine Cruiser'], battleship: ['Automatizovaná bitevní loď', 'Automated Battleship'], transport: ['Dronový nosič', 'Drone Carrier'], colony: ['Kolonizační matice', 'Colony Matrix'], flagship: ['Nexus Dreadnought', 'Nexus Dreadnought'] },
  xeno: { probe: ['Spórová sonda', 'Spore Probe'], fighter: ['Živá stíhačka', 'Bio-Fighter'], bomber: ['Kyselinový bombardér', 'Acid Bomber'], corvette: ['Žihadlová korveta', 'Stinger Corvette'], frigate: ['Živá fregata', 'Living Frigate'], cruiser: ['Leviatan', 'Leviathan'], battleship: ['Bio-bitevní loď', 'Bio-Battleship'], transport: ['Nosná kukla', 'Carrier Pod'], colony: ['Semeno kolonie', 'Colony Seed'], flagship: ['Biologická mateřská loď', 'Biological Mothership'] },
  krys: { probe: ['Prizmatická sonda', 'Prism Probe'], fighter: ['Střepová stíhačka', 'Shard Fighter'], bomber: ['Geodový bombardér', 'Geode Bomber'], corvette: ['Facetová korveta', 'Facet Corvette'], frigate: ['Hranolová fregata', 'Prism Frigate'], cruiser: ['Křišťálový křižník', 'Crystal Cruiser'], battleship: ['Monolit', 'Monolith'], transport: ['Nosná geoda', 'Carrier Geode'], colony: ['Zárodečný krystal', 'Seed Crystal'], flagship: ['Matečný krystal', 'Mother Crystal'] },
};
const SW = { // závodní přepisy zbraní lodí
  mek: { fx: 'plasmaS' }, xeno: { fx: 'acidS' },
};

// ---------------- Budovy ----------------
const BR = {
  hq: { era: 1, w: 4, h: 4, hp: 1500, c: { iron: 400, crystal: 100 }, time: 60, pop: 12, power: 4, drop: 1, prod: ['worker'], research: ['era'], sight: 11 },
  housing: { era: 1, w: 2, h: 2, hp: 350, c: { iron: 100 }, time: 18, pop: 8, power: -1 },
  power: { era: 1, w: 2, h: 2, hp: 300, c: { iron: 120 }, time: 20, power: 10 },
  depot: { era: 1, w: 3, h: 3, hp: 520, c: { iron: 120 }, time: 20, drop: 1, power: 0 },
  barracks: { era: 1, w: 3, h: 3, hp: 700, c: { iron: 160 }, time: 28, power: -2, prod: ['inf1', 'inf2', 'sniper', 'heavy', 'support'] },
  factory: { era: 2, w: 4, h: 3, hp: 900, c: { iron: 220, crystal: 60 }, time: 36, power: -3, prod: ['scout', 'tank1', 'tank2', 'arty', 'walker', 'air1'] },
  lab: { era: 2, w: 3, h: 3, hp: 620, c: { iron: 200, crystal: 100 }, time: 32, power: -3, research: ['weap', 'arm', 'log', 'eco', 'racial'] },
  spaceport: { era: 3, w: 5, h: 4, hp: 1100, c: { iron: 350, crystal: 150, fuel: 100 }, time: 50, power: -4, prodShip: ['probe', 'fighter', 'bomber', 'corvette', 'frigate', 'cruiser', 'battleship', 'transport', 'colony', 'flagship'] },
  turret: { era: 1, w: 2, h: 2, hp: 420, c: { iron: 110 }, time: 16, power: -1, sight: 10, w2: { ty: 'cannon', dmg: 14, cd: .7, rng: 240, sp: 800, fx: 'tracer', g: 1, a: 1 } },
  radar: { era: 2, w: 2, h: 2, hp: 300, c: { iron: 100, crystal: 50 }, time: 22, power: -2, sight: 26 },
  orbital: { era: 4, w: 3, h: 3, hp: 1200, c: { iron: 400, crystal: 250, fuel: 100 }, time: 45, power: -6, sight: 14, w2: { ty: 'energy', dmg: 70, cd: 1.5, rng: 0, sp: 0, fx: 'orbital', s: 1, orbit: 1 } },
};
const BO = {
  terran: { hq: ['Velitelské centrum', 'Command Center'], housing: ['Obytný modul', 'Habitat Module'], power: ['Fúzní reaktor', 'Fusion Reactor'], depot: ['Sklad', 'Supply Depot'], barracks: ['Kasárna', 'Barracks'], factory: ['Továrna', 'Vehicle Factory'], lab: ['Laboratoř', 'Research Lab'], spaceport: ['Kosmodrom', 'Spaceport'], turret: ['Věž s kulometem', 'Gun Turret'], radar: ['Radar', 'Radar Array'], orbital: ['Orbitální dělo', 'Orbital Cannon'] },
  mek: { hq: ['Jádro Nexus', 'Core Nexus'], housing: ['Uzlový cluster', 'Node Cluster'], power: ['Energetické jádro', 'Energy Core'], depot: ['Zpracovatel rudy', 'Ore Processor'], barracks: ['Montážní hala', 'Assembly Bay'], factory: ['Kovárna strojů', 'Machine Forge'], lab: ['Logická laboratoř', 'Logic Lab'], spaceport: ['Spouštěcí matice', 'Launch Matrix'], turret: ['Plazmová věž', 'Plasma Tower'], radar: ['Senzorový stožár', 'Sensor Mast'], orbital: ['Iontová kopí', 'Ion Lance'] },
  xeno: { hq: ['Úl', 'Hive'], housing: ['Líheň', 'Spawning Nest'], power: ['Bio-květ', 'Energy Bloom'], depot: ['Biomasová jáma', 'Biomass Pit'], barracks: ['Doupě', 'Warren'], factory: ['Plodová komora', 'Brood Chamber'], lab: ['Evoluční jáma', 'Evolution Pit'], spaceport: ['Vesmírná věž', 'Space Spire'], turret: ['Trnový plazič', 'Spine Crawler'], radar: ['Senzorová spóra', 'Sensor Spore'], orbital: ['Spórové dělo', 'Spore Cannon'] },
  krys: { hq: ['Velitelský krystal', 'Command Crystal'], housing: ['Krystalové hnízdo', 'Crystal Nest'], power: ['Rezonanční jádro', 'Resonance Core'], depot: ['Krystalový sklad', 'Crystal Vault'], barracks: ['Bojový klastr', 'War Cluster'], factory: ['Růstová komora', 'Growth Chamber'], lab: ['Výzkumný krystal', 'Research Crystal'], spaceport: ['Vzletová brána', 'Launch Gate'], turret: ['Obranný krystal', 'Defence Crystal'], radar: ['Senzorový obelisk', 'Sensor Obelisk'], orbital: ['Orbitální rezonátor', 'Orbital Resonator'] },
};

// ---------------- Výzkum ----------------
export const TECHS = {
  era2: { kind: 'era', lvl: 2, at: 'hq', c: { iron: 250 }, time: 40, n: ['Průmyslový rozvoj', 'Industrial Development'] },
  era3: { kind: 'era', lvl: 3, at: 'hq', c: { iron: 500, crystal: 250 }, time: 60, n: ['Vesmírný věk', 'Space Age'] },
  era4: { kind: 'era', lvl: 4, at: 'hq', c: { iron: 900, crystal: 500, fuel: 200 }, time: 80, n: ['Mezihvězdná expanze', 'Interstellar Expansion'] },
  era5: { kind: 'era', lvl: 5, at: 'hq', c: { iron: 1500, crystal: 900, fuel: 500 }, time: 110, n: ['Galaktická supervelmoc', 'Galactic Superpower'] },
};
for (const [key, nm] of [['weap', ['Zbraně', 'Weapons']], ['arm', ['Pancíř', 'Armor']], ['log', ['Logistika', 'Logistics']], ['eco', ['Těžba', 'Mining']]]) {
  const maxl = key === 'eco' ? 2 : 3;
  for (let l = 1; l <= maxl; l++) TECHS[key + l] = { kind: 'up', up: key, lvl: l, at: 'lab', era: l + 1, c: { iron: 150 * l, crystal: 100 * l }, time: 30 * l, n: [nm[0] + ' ' + l, nm[1] + ' ' + l], need: l > 1 ? key + (l - 1) : null };
}
TECHS.racial = { kind: 'up', up: 'racial', lvl: 1, at: 'lab', era: 2, c: { iron: 200, crystal: 150 }, time: 40, n: ['Rasová schopnost', 'Racial ability'] };
export const TECH_ORDER = Object.keys(TECHS);

// ---------------- Sestavení ----------------
export const DEFS = {};      // klíč => definice
export const TYPE_LIST = []; // index => klíč
export const TYPE_IDX = {};
function scaleCost(c, m) { const o = {}; for (const k in c) o[k] = Math.round(c[k] * m / 5) * 5; return o; }
function reg(key, d) { d.key = key; DEFS[key] = d; TYPE_IDX[key] = TYPE_LIST.length; TYPE_LIST.push(key); }
for (const race of RACE_LIST) {
  const R = RACES[race], M = R.mods;
  for (const role in UR) {
    const b = UR[role], o = UO[race][role] || {};
    const w0 = o.w || b.w;
    const d = { k: 'u', race, role, n: o.n, era: b.era, hp: Math.round((o.hp || b.hp) * M.hp), sh: M.shield ? Math.round((o.hp || b.hp) * M.hp * M.shield) : 0, ar: o.ar ?? b.ar, at: b.at, spd: (o.spd || b.spd) * M.spd, r: o.r || b.r, sight: o.sight || b.sight,
      c: scaleCost(o.c || b.c, M.cost), time: b.time * M.time, pop: b.pop, art: o.art || b.art, worker: b.worker, fly: o.fly ?? b.fly, heal: o.heal ?? b.heal, repairs: o.repairs, boost: b.boost, regen: M.regen };
    if (w0) { d.w = { n: 1, splash: 0, ...w0 }; d.w.dmg = Math.round(d.w.dmg * M.dmg * 10) / 10; if (d.w.cd) d.w.cd = d.w.cd; }
    reg(`${race}_${role}`, d);
  }
  for (const role in SR) {
    const b = SR[role];
    const w0 = b.w ? { n: 1, splash: 0, ...b.w, ...(SW[race] && b.w.fx.startsWith('plasma') || b.w?.fx === 'laser' ? {} : {}) } : null;
    if (w0 && race === 'mek' && (w0.fx === 'laser')) w0.fx = 'laserG';
    if (w0 && race === 'xeno') { if (w0.fx === 'laser') w0.fx = 'spineS'; else if (w0.fx === 'plasmaS') w0.fx = 'acidS'; else if (w0.fx === 'torpedo') w0.fx = 'sporeT'; }
    if (w0) w0.dmg = Math.round(w0.dmg * M.dmg * 10) / 10;
    reg(`${race}_s_${role}`, { k: 's', race, role, n: SO[race][role], era: b.era, hp: Math.round(b.hp * M.hp), sh: Math.round(b.sh * (race === 'xeno' ? .6 : race === 'krys' ? 1.35 : 1)), ar: b.ar, at: 'ship', spd: b.spd * M.spd, r: b.r, sight: b.sight,
      c: scaleCost(b.c, M.cost), time: b.time * M.time, pop: b.pop, art: 'ship_' + role, w: w0, cap: b.cap, canLand: b.canLand, colony: b.colony, size: b.size, regen: M.regen * .6, fly: 1 });
  }
  for (const role in BR) {
    const b = BR[role];
    const pw = b.power === undefined ? 0 : (b.power > 0 ? b.power : b.power * M.power);
    const d = { k: 'b', race, role, n: BO[race][role], era: b.era, w: b.w, h: b.h, hp: Math.round(b.hp * M.bhp), ar: role === 'turret' ? 4 : 2, at: 'struct', c: scaleCost(b.c, M.cost), time: b.time * (race === 'mek' ? .85 : race === 'xeno' ? .7 : 1),
      pop: b.pop || 0, power: race === 'xeno' ? (b.power > 0 ? b.power : 0) : pw, drop: b.drop, prod: b.prod && b.prod.map(r => `${race}_${r}`), prodShip: b.prodShip && b.prodShip.map(r => `${race}_s_${r}`),
      research: b.research, sight: b.sight || 7, regen: M.regen * .5, auto: race === 'xeno' ? 1 : 0, r: Math.max(b.w, b.h) * 16 };
    if (b.w2) { const fw = b.w; d.w = { n: 1, splash: 0, ...b.w2 }; Object.defineProperty(d.w, 'valueOf', { value: () => fw }); Object.defineProperty(d.w, 'toString', { value: () => String(fw) }); d.w.dmg = Math.round(d.w.dmg * M.tur * M.dmg); if (race === 'mek' && d.w.fx === 'tracer') d.w.fx = 'pbolt'; if (race === 'xeno' && d.w.fx === 'tracer') { d.w.fx = 'spine'; } if (race === 'mek' && d.w.fx === 'orbital') d.w.fx = 'ion'; if (race === 'xeno' && d.w.fx === 'orbital') d.w.fx = 'sporeO'; }
    reg(`${race}_b_${role}`, d);
  }
}
export function nm(def, lang) { return def.n[lang === 'en' ? 1 : 0]; }
export function raceOf(key) { return DEFS[key].race; }
export const START_PRESETS = {
  normal: { era: 1, res: { iron: 700, crystal: 150, fuel: 50, gold: 0, ame: 0 }, workers: 5 },
  rich: { era: 3, res: { iron: 3000, crystal: 1500, fuel: 800, gold: 600, ame: 400 }, workers: 8 },
  sandbox: { era: 5, res: { iron: 20000, crystal: 12000, fuel: 8000, gold: 8000, ame: 6000 }, workers: 10 },
};

// Neutrální zdroje
for (const [k, n] of [['iron', ['Železná ruda', 'Iron ore']], ['crystal', ['Krystaly', 'Crystals']], ['fuel', ['Palivový gejzír', 'Fuel vent']], ['gold', ['Zlatá žíla', 'Gold vein']], ['ame', ['Ametystové krystaly', 'Amethyst crystals']]]) reg('node_' + k, { k: 'n', n, res: k, hp: 1, r: 14, race: '' });
export const STAT_KEYS = ['weap', 'arm', 'log', 'eco', 'racial'];
