/* ---------- economy data (pure): merchant prices and stock, death toll, bonus objectives ----------
   Income per level, measured by simulating buildMap for 20 seeds per level and summing every coin source when the
   level is fully cleared (skeletons, secret coffers, foes, the warden, half the value of spare gear sold):
   L1 ~320, L2 ~470, L3 ~660, L4 ~1000, L5 ~1230, L6 ~1520, L7 ~2030, L8 ~2370, L9 ~2740 gold.
   Roughly 300 + 260 * depth. A careful player finds perhaps 70% of it. Prices follow that income (priceF), so one
   full basket (two minor potions, a greater, two torches, a sharpening and a reforge) costs 60-100% of the gold
   from the level just finished, and an item from the pedlar costs about 2.6 times its resale value. */
const ECON_INCOME = [320, 470, 660, 1000, 1230, 1520, 2030, 2370, 2740];
const econIncome = (n) => (n < ECON_INCOME.length ? ECON_INCOME[n] : 2740 + (n - 8) * 300);
// prices follow the gold earned in the level just finished (1.0 before level 2, about 5.8 before level 9)
const priceF = (n) => (n < 1 ? 1 : 0.25 + (0.75 * econIncome(n - 1)) / ECON_INCOME[0]);
const SHARP_MAX = 3,
  SHARP_STEP = 0.08; // +8% weapon damage per sharpening
const DEATH_TOLL = 0.15;
// n is the depth index of the level the player is about to enter
function shopPrice(kind, n, o) {
  o = o || {};
  const f = priceF(n);
  switch (kind) {
    case 'minor':
      return Math.round(25 * f);
    case 'greater':
      return Math.round(60 * f);
    case 'torch':
      return Math.round(14 * f); // per torch
    case 'scroll':
      return Math.round(110 * f);
    case 'item':
      return Math.max(30, Math.round((o.sell || 20) * 2.6));
    case 'reforge':
      return Math.round((40 + 6 * (o.tier || 0)) * f);
    case 'sharpen':
      return Math.round((28 + 3 * (o.tier || 0)) * (1 + 0.6 * (o.rank || 0)) * f);
  }
  return 0;
}
// gold lost on death: 15% of the gold carried back to the level's start
const deathToll = (coins) => Math.floor(Math.max(0, coins || 0) * DEATH_TOLL);
// how many of each stock line the pedlar carries before level n (seeded by the run)
function shopStockCounts(n, rng, dark) {
  return {
    minor: 3 + Math.floor(n / 3),
    greater: n < 1 ? 0 : 1 + Math.floor(n / 4) + (rng() < 0.4 ? 1 : 0),
    torch: 3 + (dark ? 3 : 0) + Math.floor(rng() * 2),
    items: n >= 4 ? 2 : 1,
    scroll: n >= 1 && rng() < 0.75 ? 1 : 0,
  };
}
const sharpMulOf = (rank) => 1 + SHARP_STEP * Math.min(SHARP_MAX, rank || 0);

/* ---- bonus objectives: one or two per level, seeded. Each check reads the level's stats object ---- */
// par time in seconds: generous, grows with the maze area
const parTime = (d) => Math.round(150 + d.w * d.h * 3.2);
const OBJ = {
  par: {
    n: 'Swift of foot',
    desc: (d) => `Finish within ${fmtT(parTime(d))}`,
    ok: (s, d) => s.time <= parTime(d),
    live: (s, d) => s.time <= parTime(d),
    reward: 'gold',
  },
  nopot: {
    n: 'Hale and stubborn',
    desc: () => 'Drink no potions',
    ok: (s) => s.potions === 0,
    live: (s) => s.potions === 0,
    reward: 'reforge',
  },
  secrets: {
    n: 'Seeker of hidden things',
    desc: () => 'Find every secret chamber',
    ok: (s) => s.secrets >= s.secretsTotal,
    live: () => true,
    reward: 'gold',
  },
  notrap: {
    n: 'Light-footed',
    desc: () => 'Take no damage from traps',
    ok: (s) => s.trapHits === 0,
    live: (s) => s.trapHits === 0,
    reward: 'talent',
  },
  noparry: {
    n: 'Bare defiance',
    desc: () => 'Slay the warden without parrying',
    ok: (s) => s.wardenParries === 0,
    live: (s) => s.wardenParries === 0,
    reward: 'reforge',
  },
  stealth: {
    n: 'Child of the dark',
    desc: () => 'Keep your torch unlit for most of the level (at least 60% of your time)',
    ok: (s) => s.time > 0 && s.torchT <= s.time * 0.4,
    live: (s) => s.time <= 0 || s.torchT <= Math.max(60, s.time) * 0.4,
    reward: 'talent',
    dark: 1,
  },
};
// which objectives a level offers: stealth only on dark levels, notrap only where there are traps
function pickObjectives(d, n, rng, hasTraps) {
  const ids = Object.keys(OBJ).filter((k) => (k !== 'stealth' || d.dark) && (k !== 'notrap' || hasTraps));
  PZ_SH(ids, rng);
  return ids.slice(0, n >= 2 ? 2 : 1);
}
// reward for meeting objective id at depth n: { gold } or { token: 'talent'|'reforge' }
function objReward(id, n) {
  const r = OBJ[id] && OBJ[id].reward;
  if (r === 'talent') return { token: 'talent' };
  if (r === 'reforge') return { token: 'reforge' };
  return { gold: Math.round(econIncome(n) * 0.15) };
}
