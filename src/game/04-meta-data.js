/* ---------- persistent meta (Elven Memory): achievements, legacy perks, lore, codex catalogue (pure) ----------
   Stored in localStorage 'dungeon-deception-meta' (shared with the deception codex hook in 62-deception.js) as
   { v: 2, seen, hints, ach, codex, st, shards, earned, perks, daily, asc, ngp, trueEnd }. metaValidate() migrates v1
   (only seen/hints) and drops anything malformed. metaApply() is the one place that counts events and unlocks
   achievements, so the unit tests can drive it without a browser. */
const META_V = 2;
const PZ_TYPES = ['levers', 'runes', 'riddle', 'relics', 'mosaic', 'gears', 'mirrors', 'scale', 'plates'];
const BOSS_IDS = ['grubnak', 'skarr', 'vilgrak', 'gorza', 'grath', 'ulgoth', 'krell', 'morvak'];
const LORE_N = 16;

/* ---- achievements: test(st, ev, d) runs after the counters in st are updated for event ev with data d ---- */
const ACH = [
  ['illusion', 'Saw through the illusion', 'Find an illusory wall.', (s) => s.unmask.illusion >= 1],
  ['liar', 'Truth from a liar', 'Solve a cursed (lying) tablet.', (s) => s.unmask.liar >= 1],
  [
    'nofool',
    'Not fooled',
    'Finish a labyrinth with mimics in it without being fooled by one.',
    (s, e, d) => e === 'level' && d.mimics > 0 && !d.fooled,
  ],
  ['mimic10', 'Mimic hunter', 'Unmask 10 mimics.', (s) => s.unmask.mimic >= 10],
  [
    'dark',
    'Eyes of the elf',
    'Finish a dark labyrinth without lighting a torch.',
    (s, e, d) => e === 'level' && d.dark && d.torchT < 1,
  ],
  ['flawless', 'Flawless warden', 'Defeat a warden without taking damage in the fight.', (s) => s.flawless >= 1],
  ['secrets8', 'Keeper of secrets', 'Find every secret chamber on 8 labyrinths.', (s) => s.allSec >= 8],
  ['boss1', 'Warden slayer', 'Defeat your first warden.', (s) => Object.keys(s.bosses).length >= 1],
  ['bossall', 'Every warden', 'Defeat each of the eight wardens.', (s) => BOSS_IDS.every((b) => s.bosses[b])],
  ['endless5', 'Deeper still', 'Reach Endless Depths V.', (s) => s.maxLi >= 12],
  ['endless10', 'The bottomless stair', 'Reach Endless Depths X.', (s) => s.maxLi >= 17],
  ['parry10', 'Blade dancer', 'Make 10 perfect parries.', (s) => s.parries >= 10],
  ['combo5', 'Flowing steel', 'Reach a combo of x5.', (s) => s.combo >= 5],
  ['sharp3', 'Keen edge', 'Sharpen a weapon to +3.', (s) => s.sharp >= 3],
  ['puzzles', 'Puzzle master', 'Solve every type of puzzle.', (s) => PZ_TYPES.every((t) => s.pz[t])],
  ['riddles10', 'Riddle-wise', 'Answer 10 riddles.', (s) => s.riddles >= 10],
  ['speed', 'Swift escape', 'Finish a labyrinth in under 5 minutes.', (s, e, d) => e === 'level' && d.time < 300],
  [
    'daily1',
    'Daily descender',
    'Finish a labyrinth in the Daily Descent.',
    (s, e, d) => e === 'level' && d.mode === 'daily',
  ],
  ['daily3', 'Three days running', 'Play the Daily Descent 3 days in a row.', (s) => s.streak >= 3],
  ['story', 'A gentle telling', 'Defeat King Morvak on Story difficulty.', (s) => !!s.fin.story],
  [
    'normal',
    'The Deceiver falls',
    'Defeat King Morvak on Normal difficulty or harder.',
    (s) => !!(s.fin.normal || s.fin.hard),
  ],
  ['hard', 'Hard as iron', 'Defeat King Morvak on Hard difficulty.', (s) => !!s.fin.hard],
  ['iron5', 'One life', 'Reach the fifth labyrinth in Ironman mode.', (s) => s.ironLi >= 4],
  [
    'cursed3',
    'Thrice cursed',
    'Enter the Endless Depths with 3 or more curses.',
    (s, e, d) => e === 'ascend' && d.n >= 3,
  ],
  ['lore', 'The whole lie', 'Collect every lore fragment.', (s) => s.lore >= LORE_N],
  ['trueend', 'Out of the circle', 'See the true ending.', (s) => !!s.trueEnd],
  ['photo', 'Painter of the deep', 'Save a picture in photo mode.', (s) => s.photos >= 1],
].map(([id, n, d, test]) => ({ id, n, d, test }));
const ACH_BY = Object.fromEntries(ACH.map((a) => [a.id, a]));

/* ---- legacy perks: bought with memory shards on the title, active for every new normal run ---- */
const PERKS = {
  torch: { n: 'Spare torch', d: 'Start each run with 1 more torch.', c: 10 },
  potion: { n: 'Healing draught', d: 'Start each run with 1 more minor potion.', c: 15 },
  fuel: { n: 'Long-burning pitch', d: 'Torches burn 10% longer.', c: 15 },
  gold: { n: 'Keen eye for coin', d: '+5% gold from every pickup.', c: 20 },
  stance: { n: 'Old battle-lore', d: 'Start knowing the Aggressive stance.', c: 20 },
  reveal: { n: 'Elven sight', d: 'One illusory wall in each labyrinth shows itself.', c: 25 },
};
const PERK_IDS = Object.keys(PERKS);
// memory shards for one event (achievements give 5 each, added by metaApply)
function shardsFor(ev, d) {
  if (ev === 'level') return 1 + Math.floor((d.li | 0) / 2);
  if (ev === 'secret') return 1;
  if (ev === 'seen' && d.ev === 'unmasked') return 1;
  if (ev === 'lore') return 2;
  return 0;
}

function metaStatsDefault() {
  return {
    kills: 0,
    secrets: 0,
    parries: 0,
    riddles: 0,
    combo: 0,
    sharp: 0,
    allSec: 0,
    flawless: 0,
    levels: 0,
    maxLi: 0,
    ironLi: 0,
    streak: 0,
    lore: 0,
    photos: 0,
    trueEnd: 0,
    unmask: { mimic: 0, illusion: 0, liar: 0 },
    bosses: {},
    pz: {},
    fin: {},
  };
}
function metaDefault() {
  return {
    v: META_V,
    seen: {},
    hints: {},
    ach: {},
    codex: {},
    st: metaStatsDefault(),
    shards: 0,
    earned: 0,
    perks: {},
    daily: {},
    asc: [],
    ngp: 0,
  };
}
const mObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const mInt = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
// flag maps: { key: number|true } with string keys; anything else is dropped
function mFlags(v, max) {
  const o = {};
  if (!mObj(v)) return o;
  for (const k of Object.keys(v).slice(0, max || 400))
    if (typeof v[k] === 'number' && isFinite(v[k])) o[k] = v[k];
    else if (v[k] === true) o[k] = 1;
  return o;
}
function metaValidate(raw) {
  const d = metaDefault();
  if (!mObj(raw)) return d;
  const out = Object.assign({}, raw, d); // unknown keys from newer builds survive
  out.seen = mObj(raw.seen) ? raw.seen : {};
  out.hints = mObj(raw.hints) ? raw.hints : {};
  out.ach = {};
  if (mObj(raw.ach))
    for (const k of Object.keys(raw.ach)) if (ACH_BY[k] && typeof raw.ach[k] === 'number') out.ach[k] = raw.ach[k];
  out.codex = {};
  if (mObj(raw.codex)) for (const sec of Object.keys(raw.codex).slice(0, 20)) out.codex[sec] = mFlags(raw.codex[sec]);
  const st = mObj(raw.st) ? raw.st : {};
  out.st = metaStatsDefault();
  for (const k of Object.keys(out.st)) if (typeof out.st[k] === 'number') out.st[k] = mInt(st[k]);
  for (const k of ['unmask', 'bosses', 'pz', 'fin']) out.st[k] = Object.assign(out.st[k], mFlags(st[k], 50));
  out.shards = mInt(raw.shards);
  out.earned = Math.max(mInt(raw.earned), out.shards);
  out.perks = {};
  if (mObj(raw.perks)) for (const k of PERK_IDS) if (typeof raw.perks[k] === 'boolean') out.perks[k] = raw.perks[k];
  out.daily = {};
  if (mObj(raw.daily))
    Object.keys(raw.daily)
      .filter(isDayKey)
      .sort()
      .slice(-120)
      .forEach((k) => {
        const r = raw.daily[k];
        if (mObj(r))
          out.daily[k] = {
            depth: mInt(r.depth),
            t: typeof r.t === 'number' && r.t >= 0 ? r.t : 0,
            kills: mInt(r.kills),
            secrets: mInt(r.secrets),
            score: mInt(r.score),
          };
      });
  out.asc = cleanCurses(raw.asc);
  out.ngp = mInt(raw.ngp);
  out.v = META_V;
  return out;
}
// count one event into meta.st, give shards, and unlock achievements. Returns the newly unlocked achievement ids.
function metaApply(meta, ev, d, now) {
  d = d || {};
  const s = meta.st;
  switch (ev) {
    case 'kill':
      s.kills++;
      if (d.boss && d.bossId) s.bosses[d.bossId] = 1;
      break;
    case 'secret':
      s.secrets++;
      break;
    case 'solve':
      if (d.type) s.pz[d.type] = 1;
      break;
    case 'seen':
      if (d.ev === 'unmasked' && d.kind in s.unmask) s.unmask[d.kind]++;
      break;
    case 'riddle':
      s.riddles++;
      break;
    case 'parry':
      s.parries++;
      break;
    case 'combo':
      s.combo = Math.max(s.combo, d.n | 0);
      break;
    case 'sharp':
      s.sharp = Math.max(s.sharp, d.n | 0);
      break;
    case 'depth':
      s.maxLi = Math.max(s.maxLi, d.li | 0);
      if (d.iron) s.ironLi = Math.max(s.ironLi, d.li | 0);
      break;
    case 'level':
      s.levels++;
      if (d.secretsTotal > 0 && d.secrets >= d.secretsTotal) s.allSec++;
      break;
    case 'flawless':
      s.flawless++;
      break;
    case 'daily':
      s.streak = Math.max(s.streak, d.streak | 0);
      break;
    case 'finish':
      if (d.diff) s.fin[d.diff] = 1;
      break;
    case 'lore':
      s.lore = d.n | 0;
      break;
    case 'trueEnd':
      s.trueEnd = 1;
      break;
    case 'photo':
      s.photos++;
      break;
  }
  const sh = shardsFor(ev, d);
  meta.shards += sh;
  meta.earned += sh;
  const out = [];
  for (const a of ACH)
    if (!meta.ach[a.id] && a.test(s, ev, d)) {
      meta.ach[a.id] = now || Date.now();
      meta.shards += 5;
      meta.earned += 5;
      out.push(a.id);
    }
  return out;
}
// codex: mark an entry as seen; returns true the first time
function codexMark(meta, sec, id, now) {
  const c = meta.codex[sec] || (meta.codex[sec] = {});
  if (c[id]) return false;
  c[id] = now || Date.now();
  return true;
}
// buying and switching legacy perks (pure: returns an error text or '')
function perkBuy(meta, id) {
  const p = PERKS[id];
  if (!p) return 'Unknown perk.';
  if (id in meta.perks) return 'Already learnt.';
  if (meta.shards < p.c) return 'Not enough memory shards.';
  meta.shards -= p.c;
  meta.perks[id] = true;
  return '';
}
const perksOn = (meta) => PERK_IDS.filter((k) => meta.perks[k] === true);

/* ---- lore: why the dungeon lies (original text). Fragments 2i and 2i+1 lie in the secret chambers of labyrinth i;
   solved cursed tablets and the Endless Depths give the lowest one not yet found. ---- */
const LORE = [
  [
    'The Mason’s Mark',
    'We were bidden to build a stair that goeth ever down. None asked where it should end. The king said only: let it seem to end.',
  ],
  ['A Goblin’s Tally', 'Forty days we dig. Same cave. Same stone. Grubnak saith it is new stone. Grubnak lieth.'],
  ['Psalm of the Lamp', 'Trust not the flame that leaneth toward thee. In this place even fire learneth to flatter.'],
  [
    'The Coffer’s Confession',
    'I was a chest once, of honest oak. Then the king taught me hunger, and I learnt to wait.',
  ],
  [
    'A Smith’s Note',
    'The magma hath no bottom, they say. I cast a hammer in a year ago. Yesterday it fell upon mine anvil from above.',
  ],
  [
    'The Burnt Ledger',
    'Wages for the builders of the eighth labyrinth: none. There is no eighth labyrinth. There is only the first, wearing a crown.',
  ],
  [
    'Palisade Scratchings',
    'The orcs build walls of logs, though they dwell beneath the earth. It helpeth them believe there is an outside.',
  ],
  ['Crystal Whisper', 'Every crystal here holdeth one reflection: a door. And every door showeth the same crystal.'],
  [
    'The Bone-Reader’s Warning',
    'Count the skulls of the ossuary. Count again. The number changeth, yet every skull weareth a face thou knowest.',
  ],
  [
    'The Deceiver’s Oath',
    'Morvak swore upon the black marble: none who enter shall ever leave, yet all shall believe they have.',
  ],
  [
    'A Prisoner’s Map',
    'I drew each maze as I passed through it. Laid side by side, the drawings are one drawing, turned.',
  ],
  [
    'Elven Lament',
    'Our kin came seeking the lost. The portals took them gladly and gave them back to the beginning, poorer in memory.',
  ],
  [
    'The Warden’s Wage',
    'Each warden is paid in forgetting. Slain, they rise again at their gate and know not that they fell.',
  ],
  ['Litany of the Seals', 'Kindle every seal and the dungeon keepeth its promise: it openeth. Onto itself.'],
  ['The Unwritten Page', 'Here the scribe ceased, for he had come to the page whereon he began.'],
  [
    'What Memory Keepeth',
    'An elf forgetteth nothing. That is why the dungeon feareth us, and why it must make us forget ere we arrive.',
  ],
];
const STORY = {
  morvak:
    'As King Morvak falleth, his last mirror cracketh, and in its shards thou seest every portal thou hast passed. ' +
    'They form a ring. Each led thee onward, and every onward led back. The labyrinths were never eight: they were one lie, told eight ways.',
  trueEnd:
    'Thou hast gathered every fragment and every relic. Thine Elven Memory holdeth the whole of the lie, and a lie wholly ' +
    'remembered can bind no longer. The portal before thee is only a door now. Thou steppest through and feelest true wind ' +
    'upon thy face. Behind thee the stair still goeth down, and others still descend.',
};

/* ---- codex catalogue: sections of { id, n, tell } built from the game data ---- */
const TRAP_INFO = {
  spikes: ['Spike plates', 'Loose plates click a moment before the spikes stab up. Step off at the click, or jump.'],
  lava: ['Lava floor', 'Glowing cracks show where the floor slides open. Jump the gap (Shift).'],
  darts: ['Dart wall', 'Pressure plates fire darts across the passage. Jump the plate or keep moving.'],
  blade: ['Swinging blade', 'A pendulum crosses the passage on a beat. Dash through just after it passes.'],
  crumble: ['Crumbling floor', 'Cracked floor falls away a moment after you step on it. Keep moving.'],
  crusher: ['Ceiling crusher', 'Falling dust warns of the block above. Wait for it to rise, then cross.'],
  flame: ['Flame jets', 'Nozzles sputter before they blast. Cross while they rest.'],
};
const DECEPTION_INFO = {
  mimic: ['Mimic', 'Mimics breathe and glint green; up close you hear a heartbeat. Light Burst (X) unmasks them.'],
  illusion: [
    'Illusory wall',
    'Shimmers faintly and lets a draught through. A torch held near makes it flicker; walk through it.',
  ],
  liar: ['Cursed tablet', 'Its lines may lie. Read the rule first, then test each answer: only one fits the rule.'],
};
const PZ_INFO = {
  levers: ['Lever puzzle', 'Read the clues on the wall and set each gem lever up or down.'],
  runes: ['Rune sequence', 'Watch the runes light up, then press them in the same order.'],
  riddle: ['Riddle door', 'Answer the riddle. A wrong answer springs darts and seals it for 30 seconds.'],
  relics: ['Relic shrine', 'Find the relics in the labyrinth and place them in the order the clues give.'],
  mosaic: ['Broken mosaic', 'Put each tile back in its place (and turn it upright where it can turn).'],
  gears: ['Gear train', 'Fit gears on the pegs so that every one meshes and the last one turns.'],
  mirrors: ['Mirror beam', 'Turn the mirrors to carry the beam of light to the crystal.'],
  scale: ['Weight scale', 'Balance the scale with the weights given.'],
  plates: [
    'Pressure plates',
    'Every plate needs weight at once: push the crate, lure the caged goblin, drop your coin pouch. Elves are too light.',
  ],
};
const ENEMY_BASE = {
  goblin: ['Goblin', 'Quick and weak. Throws daggers from range: sidestep or parry them.'],
  orc: ['Orc', 'Slow and strong. Jump its slam shockwave and step out of its binding circles before they close.'],
};
function codexCatalog() {
  const S = [];
  const add = (sec, title, list) => S.push({ sec, title, list });
  add('enemy', 'Bestiary', [
    ...Object.keys(ENEMY_BASE).map((k) => ({ id: k, n: ENEMY_BASE[k][0], tell: ENEMY_BASE[k][1] })),
    ...Object.keys(typeof ETYPE !== 'undefined' ? ETYPE : {}).map((k) => ({
      id: k,
      n: ETYPE[k].label,
      tell: ETYPE[k].tip,
    })),
  ]);
  add(
    'elite',
    'Elite marks',
    Object.keys(typeof ELITE !== 'undefined' ? ELITE : {}).map((k) => ({ id: k, n: ELITE[k].n, tell: ELITE[k].tip })),
  );
  add(
    'boss',
    'Wardens',
    BOSS_IDS.map((id, i) => {
      const k = typeof BOSS_KIT !== 'undefined' ? BOSS_KIT.find((b) => b.id === id) : null;
      return { id, n: typeof LV !== 'undefined' && LV[i] ? LV[i].boss.n : id, tell: k && k.banner ? k.banner[1] : '' };
    }),
  );
  add(
    'trap',
    'Traps',
    Object.keys(TRAP_INFO).map((k) => ({ id: k, n: TRAP_INFO[k][0], tell: TRAP_INFO[k][1] })),
  );
  add(
    'deception',
    'Deceptions',
    Object.keys(DECEPTION_INFO).map((k) => ({ id: k, n: DECEPTION_INFO[k][0], tell: DECEPTION_INFO[k][1] })),
  );
  add(
    'puzzle',
    'Puzzles',
    PZ_TYPES.map((k) => ({ id: k, n: PZ_INFO[k][0], tell: PZ_INFO[k][1] })),
  );
  add(
    'relic',
    'Relics',
    Object.keys(typeof RELICS !== 'undefined' ? RELICS : {}).map((k) => ({
      id: k,
      n: RELICS[k].n,
      tell: 'A holy relic, ' + RELICS[k].w + '.',
    })),
  );
  add(
    'mosaic',
    'Mosaics',
    (typeof MOSAICS !== 'undefined' ? MOSAICS : []).map((m, i) => ({ id: String(i), n: m.n, tell: 'Restored.' })),
  );
  add(
    'riddle',
    'Riddles answered',
    (typeof RIDDLES !== 'undefined' ? RIDDLES : []).map((r, i) => ({ id: String(i), n: r[1][0], tell: r[0] })),
  );
  add(
    'lore',
    'Lore',
    LORE.map((l, i) => ({ id: String(i), n: l[0], tell: l[1] })),
  );
  return S;
}
// how many of the codex entries are unlocked
function codexCount(meta) {
  let n = 0,
    t = 0;
  for (const s of codexCatalog())
    for (const e of s.list) {
      t++;
      if (codexSeen(meta, s.sec, e.id)) n++;
    }
  return { n, t };
}
// deceptions come from the noteSeen() store; everything else from meta.codex
function codexSeen(meta, sec, id) {
  if (sec === 'deception') return !!(meta.seen && meta.seen[id]);
  return !!(meta.codex[sec] && meta.codex[sec][id]);
}
// the true ending: every lore fragment and every relic
const trueEndReady = (meta) =>
  (meta.codex.lore ? Object.keys(meta.codex.lore).length : 0) >= LORE_N &&
  Object.keys(typeof RELICS !== 'undefined' ? RELICS : {}).every((k) => meta.codex.relic && meta.codex.relic[k]);
// which lore fragment a secret on level i gives: the level's own two first, else the lowest not yet found
function loreFor(meta, i, nth) {
  const have = meta.codex.lore || {};
  if (i < 8) {
    const k = 2 * i + nth;
    if (nth < 2 && !have[k]) return k;
    if (nth < 2) return -1;
    return -1;
  }
  for (let k = 0; k < LORE_N; k++) if (!have[k]) return k;
  return -1;
}
const loreForTablet = (meta) => {
  const have = meta.codex.lore || {};
  for (let k = LORE_N - 1; k >= 0; k--) if (!have[k]) return k;
  return -1;
};
