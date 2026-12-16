/* ---------- enemy data: variant types, elite modifiers, spawn tables, boss kits and affixes (pure, no THREE) ---------- */
// Variant types are built on the goblin and orc rigs. `base` is the rig (and the slot they replace in the map's
// monster list). `tip` is the plain-English counter advice shown on the encounter card.
const ETYPE = {
  shaman: {
    base: 'goblin',
    names: ['Goblin Shaman', 'Goblin Hexer', 'Goblin Bone-Caller'],
    kicker: 'A goblin shaman chanteth in the dark',
    label: 'Goblin shaman',
    hp: 0.8,
    dmg: 0.6,
    spd: 1,
    xp: 1.6,
    tip: 'It heals and hastens nearby allies with a glowing channel. Kill it first; hitting it breaks the channel.',
  },
  bomber: {
    base: 'goblin',
    names: ['Goblin Bomber', 'Goblin Sapper', 'Goblin Firebrand'],
    kicker: 'A goblin runneth at thee with a lit fuse',
    label: 'Bomber goblin',
    hp: 0.55,
    dmg: 2.2,
    spd: 1.3,
    xp: 1.2,
    tip: 'It runs at you and explodes. Get out of the red circle before it bursts. The blast also hurts other monsters.',
  },
  stalker: {
    base: 'goblin',
    names: ['Shadow Stalker', 'Shade Stalker', 'Gloom Stalker'],
    kicker: 'Something moveth in the shadows',
    label: 'Shadow stalker',
    hp: 1.1,
    dmg: 1.35,
    spd: 1.2,
    xp: 1.8,
    tip: 'Almost invisible in the dark unless your torch is lit or it is very close. Keep your torch burning.',
  },
  shield: {
    base: 'orc',
    names: ['Orc Shieldbearer', 'Orc Bulwark', 'Orc Wall-Warden'],
    kicker: 'An orc raiseth a great shield against thee',
    label: 'Orc shieldbearer',
    hp: 1.15,
    dmg: 0.9,
    spd: 0.85,
    xp: 1.5,
    tip: 'Its shield blocks most damage from the front. Circle behind it, or break the guard with Lunge or Skybreaker. Its shield bash knocks you back.',
  },
};
const ELITE = {
  swift: { n: 'Swift', col: 0x6ae8ff, tip: 'Swift: moves and attacks much faster.' },
  armoured: { n: 'Armoured', col: 0xc8ccd8, tip: 'Armoured: takes much less damage and shrugs off knockback.' },
  burning: { n: 'Burning', col: 0xff6a1a, tip: 'Burning: sends out rings of fire when you are close. Leap over them.' },
  vampiric: { n: 'Vampiric', col: 0xd01a4a, tip: 'Vampiric: heals itself when it hits you.' },
};
const ELITE_KEYS = ['swift', 'armoured', 'burning', 'vampiric'];
// Hand-made spawn tables. Counts replace plain goblins/orcs from the level's gob/orc totals.
// Index = level index (0 = first labyrinth). `dark` levels are the only ones with stalkers.
const ROSTER = [
  { shaman: 0, bomber: 0, stalker: 0, shield: 0, elite: 0 },
  { shaman: 0, bomber: 0, stalker: 0, shield: 0, elite: 0 },
  { shaman: 1, bomber: 1, stalker: 1, shield: 0, elite: 0 },
  { shaman: 1, bomber: 1, stalker: 0, shield: 1, elite: 0.06 },
  { shaman: 1, bomber: 1, stalker: 2, shield: 1, elite: 0.09 },
  { shaman: 1, bomber: 2, stalker: 0, shield: 2, elite: 0.12 },
  { shaman: 2, bomber: 1, stalker: 2, shield: 2, elite: 0.15 },
  { shaman: 2, bomber: 1, stalker: 2, shield: 3, elite: 0.18 },
];
function rosterFor(i, d) {
  let r;
  if (i < ROSTER.length) r = Object.assign({}, ROSTER[i]);
  else {
    const k = i - ROSTER.length + 1;
    r = {
      shaman: 2 + Math.floor(k / 3),
      bomber: 2 + Math.floor(k / 3),
      stalker: d && d.dark ? 2 + Math.floor(k / 3) : 0,
      shield: 3 + Math.floor(k / 3),
      elite: Math.min(0.35, 0.2 + k * 0.02),
    };
  }
  if (d) {
    if (!d.dark) r.stalker = 0;
    // keep at least one plain goblin, and never more variants than slots
    const gv = Math.max(0, (d.gob || 0) - 1);
    for (const t of ['stalker', 'bomber', 'shaman']) {
      const over = r.shaman + r.bomber + r.stalker - gv;
      if (over > 0) r[t] = Math.max(0, r[t] - over);
    }
    r.shield = Math.min(r.shield, d.orc || 0);
  }
  return r;
}
// Assign a type (and maybe an elite modifier) to each entry of the map's monster list.
// mons: [{kind}] as from buildMap. rng: a () => [0,1) generator. Returns one spawn-option object per entry.
function rollRoster(i, d, mons, rng) {
  const r = rosterFor(i, d),
    out = mons.map(() => ({})),
    gi = [],
    oi = [];
  mons.forEach((m, k) => (m.kind === 'orc' ? oi : gi).push(k));
  const sh = (a) => {
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1)),
        t = a[k];
      a[k] = a[j];
      a[j] = t;
    }
    return a;
  };
  sh(gi);
  sh(oi);
  let p = 0;
  for (const t of ['shaman', 'bomber', 'stalker'])
    for (let n = 0; n < r[t] && p < gi.length; n++) out[gi[p++]].type = t;
  for (let n = 0; n < r.shield && n < oi.length; n++) out[oi[n]].type = 'shield';
  if (r.elite > 0)
    out.forEach((o) => {
      if (o.type !== 'bomber' && rng() < r.elite) o.elite = ELITE_KEYS[Math.floor(rng() * ELITE_KEYS.length)];
    });
  return out;
}
// what a boss's summon brings at this depth
function summonTypeFor(i, rnd) {
  if (i < 3) return undefined;
  const c = Math.min(0.45, 0.15 + (i - 3) * 0.05),
    v = rnd();
  return v < c * 0.5 ? 'shaman' : v < c ? 'bomber' : undefined;
}
// boss kits: hand-made bosses by level index. ph = HP fractions where a new phase begins.
const BOSS_KIT = [
  {
    id: 'grubnak',
    ph: [0.5],
    banner: ['Grubnak flies into a frenzy!', 'He attacks faster and stabs three times in a row. Back off or parry.'],
  },
  {
    id: 'skarr',
    ph: [0.5],
    banner: [
      'Skarr is enraged!',
      'He now charges and slams at the end of the charge. Sidestep, then leap the shockwave.',
    ],
  },
  {
    id: 'vilgrak',
    ph: [0.5],
    banner: [
      'Vilgrak melts into the shadows!',
      'He vanishes and strikes from behind. Watch for his glowing eyes and turn to face him.',
    ],
  },
  {
    id: 'gorza',
    ph: [0.5],
    banner: ['Gorza Ironjaw is enraged!', 'She slams three times in a row. Leap each shockwave with Shift.'],
  },
  {
    id: 'grath',
    ph: [0.66, 0.33],
    banner: [
      'Mother Grath snuffs out the light!',
      'Your torch and the wall sconces near her go dark. Press T to relight your torch. Her purple circles pull you in: walk out of them.',
    ],
    banner2: ['Mother Grath darkens the hall again!', 'Relight your torch with T. Her circles come faster now.'],
  },
  {
    id: 'ulgoth',
    ph: [0.5],
    banner: ['Ulgoth sounds the war horn!', 'Two orc shieldbearers answer the call, and he attacks faster.'],
  },
  {
    id: 'krell',
    ph: [0.5, 0.25],
    banner: [
      'Krell splits in two!',
      'One of them is an illusion. The illusion casts no shadow, kicks up no dust and shows no damage numbers. One hit shatters it.',
    ],
    banner2: ['Krell splits again!', 'Find the one with a shadow.'],
  },
  {
    id: 'morvak',
    ph: [0.66, 0.33],
    banner: [
      'King Morvak conjures his mirror images!',
      'The mirror copies mimic his attacks with weaker hits. They break quickly.',
    ],
    banner2: ['King Morvak makes his last stand!', 'More mirror images. Do not trust everything you see.'],
  },
];
const BOSS_AFFIX = {
  summoner: { n: 'Summoner', tip: 'calls allies more often' },
  berserk: { n: 'Berserk', tip: 'attacks faster and harder when hurt' },
  warded: { n: 'Warded', tip: 'a blue ward halves damage until you break it; it comes back after a while' },
  phasing: { n: 'Phasing', tip: 'teleports next to you every few seconds' },
  firetrail: { n: 'Fire-trail', tip: 'leaves burning ground behind it; do not stand in the flames' },
};
const BOSS_AFFIX_KEYS = ['summoner', 'berserk', 'warded', 'phasing', 'firetrail'];
// endless bosses: 2 distinct affixes, seeded per level
function bossAffixes(i, seed) {
  if (i < BOSS_KIT.length) return [];
  const r = mulberry((seed ^ 0xaff1c5) >>> 0),
    a = BOSS_AFFIX_KEYS.slice();
  const x = a.splice(Math.floor(r() * a.length), 1)[0],
    y = a.splice(Math.floor(r() * a.length), 1)[0];
  return [x, y];
}
function bossKitFor(i, seed) {
  if (i < BOSS_KIT.length) return BOSS_KIT[i];
  const af = bossAffixes(i, seed);
  return {
    id: 'endless',
    ph: [0.5],
    affix: af,
    banner: [
      'The warlord is enraged!',
      'It attacks faster. ' + af.map((k) => BOSS_AFFIX[k].n + ': ' + BOSS_AFFIX[k].tip + '.').join(' '),
    ],
  };
}
// phase number (0-based) for an HP fraction and a list of thresholds
function phaseOf(frac, ph) {
  let p = 0;
  for (const t of ph) if (frac <= t) p++;
  return p;
}
