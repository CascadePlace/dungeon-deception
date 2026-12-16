/* ---------- deception: map decoration (mimics, illusory walls, cursed tablets) and pure puzzle logic ----------
   Pure code (no DOM, no THREE): loaded by the unit tests. Uses its own PRNG stream so the base map that
   buildMap makes for a seed stays exactly the same as without this module. */
const DD_ILLUSION_TILE = 4; // grid value: drawn as a wall, solid for monsters, open for the player
// share of loot corpses and coffers that are mimics on level index i (level 1 has none; ~10% rising to 30%)
const ddMimicRate = (i) => (i < 1 ? 0 : Math.min(0.3, 0.1 + (i - 1) * 0.034));
// number of secret chambers hidden behind an illusory wall
const ddIllusionCount = (i, nSec) => (i < 1 || nSec < 2 ? 0 : i >= 4 && nSec >= 3 ? 2 : 1);
// chance that a riddle altar or tablet is cursed with a lying-tablet logic puzzle (from level 3)
const ddLiarRate = (i) => (i < 2 ? 0 : Math.min(0.6, 0.35 + (i - 2) * 0.05));

function ddDecorateMap(M, i, seed) {
  const r = mulberry((seed ^ 0x5eedd0c) >>> 0);
  const sh = (a) => {
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [a[k], a[j]] = [a[j], a[k]];
    }
    return a;
  };
  // illusory walls: prefer secrets that are not lever-type (their lever face would be left bare)
  const nIll = ddIllusionCount(i, M.secrets.length);
  const order = sh(M.secrets.slice()).sort((a, b) => (a.type === 'lever') - (b.type === 'lever'));
  for (const s of order.slice(0, nIll)) {
    s.type = 'illusion';
    delete s.lever;
    M.g[s.door[1] * M.GW + s.door[0]] = DD_ILLUSION_TILE;
  }
  // mimics among loot corpses and secret coffers
  const p =
      typeof curseK === 'function' && curseK('mimic') > 1
        ? Math.min(0.6, Math.max(0.15, ddMimicRate(i)) * curseK('mimic'))
        : ddMimicRate(i),
    loot = M.skeletons.concat(M.secrets);
  let n = 0;
  for (const o of loot) if (p > 0 && r() < p) ((o.mimic = true), n++);
  if (p > 0 && !n && M.skeletons.length) M.skeletons[Math.floor(r() * M.skeletons.length)].mimic = true;
  // cursed (lying) riddle altars and tablets
  const q = ddLiarRate(i);
  for (const pz of M.puzzles) if (pz.type === 'riddle' && r() < q) pz.liar = true;
  for (const s of M.secrets) if (s.type === 'riddle' && r() < q) s.liar = true;
  return M;
}

/* riddles: never repeat within a run. `used` is the list of RIDDLES indices already asked. */
function ddPickRiddle(used, rnd, n) {
  const total = n || RIDDLES.length,
    free = [];
  for (let k = 0; k < total; k++) if (!used.includes(k)) free.push(k);
  if (!free.length) return Math.floor(rnd() * total); // pool exhausted: allow repeats rather than fail
  return free[Math.floor(rnd() * free.length)];
}

/* ----- knights and knaves: lying-tablet logic puzzles -----
   Three sigils; one opens the way. Tablets make statements; a plainly stated rule says how many lie.
   Statement kinds: is(a), not(a), true(j) "tablet j speaks truly", lie(j) "tablet j lies" (j a base tablet). */
const DD_SIGILS = ['Sun', 'Moon', 'Star'];
const DD_TAB = ['I', 'II', 'III'];
const DD_RULES = {
  oneLie: {
    n: [2, 3],
    text: (n) => `Exactly one of these ${n} tablets lies. The other${n > 2 ? 's speak' : ' speaks'} the truth.`,
    ok: (lies, n) => lies === 1,
  },
  allLie: { n: [2], text: () => 'Both of these tablets lie.', ok: (lies, n) => lies === n },
  oneTrue: {
    n: [3],
    text: () => 'Only one of these three tablets speaks the truth. The other two lie.',
    ok: (lies, n) => lies === n - 1,
  },
};
function ddStmtTruth(st, ans, base) {
  if (st.k === 'is') return ans === st.a;
  if (st.k === 'not') return ans !== st.a;
  if (st.k === 'true') return base[st.j];
  return !base[st.j];
}
// every answer (0..2) that fits the rule; a fair puzzle has exactly one
function ddLiarSolutions(pz) {
  const sols = [];
  for (let a = 0; a < 3; a++) {
    const base = pz.tabs.map((st) => (st.k === 'is' || st.k === 'not' ? ddStmtTruth(st, a, null) : null));
    const tv = pz.tabs.map((st, k) => (base[k] !== null ? base[k] : ddStmtTruth(st, a, base)));
    const lies = tv.filter((v) => !v).length;
    if (DD_RULES[pz.rule].ok(lies, pz.tabs.length)) sols.push(a);
  }
  return sols;
}
function ddStmtText(st) {
  if (st.k === 'is') return `The ${DD_SIGILS[st.a]} sigil openeth the way.`;
  if (st.k === 'not') return `The ${DD_SIGILS[st.a]} sigil doth not open the way.`;
  if (st.k === 'true') return `Tablet ${DD_TAB[st.j]} speaketh truly.`;
  return `Tablet ${DD_TAB[st.j]} lieth.`;
}
// lvl: level index (harder puzzles deeper). Returns { rule, ruleText, tabs, lines, answer }.
function ddLiarGen(rnd, lvl) {
  const rules = lvl >= 4 ? ['oneLie', 'oneLie', 'allLie', 'oneTrue'] : ['oneLie', 'allLie'];
  for (let tries = 0; tries < 400; tries++) {
    const rule = rules[Math.floor(rnd() * rules.length)],
      ns = DD_RULES[rule].n.filter((n) => n === 2 || lvl >= 4),
      n = ns[Math.floor(rnd() * ns.length)] || 2,
      tabs = [];
    for (let k = 0; k < n; k++) {
      const meta = k > 0 && lvl >= 4 && rnd() < 0.35;
      if (meta) tabs.push({ k: rnd() < 0.5 ? 'true' : 'lie', j: Math.floor(rnd() * k) });
      else tabs.push({ k: rnd() < 0.5 ? 'is' : 'not', a: Math.floor(rnd() * 3) });
    }
    // a meta statement must point at a plain statement, so truth values never loop
    if (tabs.some((st) => (st.k === 'true' || st.k === 'lie') && !(tabs[st.j].k === 'is' || tabs[st.j].k === 'not')))
      continue;
    const pz = { rule, tabs };
    const sols = ddLiarSolutions(pz);
    if (sols.length !== 1) continue;
    pz.answer = sols[0];
    pz.ruleText = DD_RULES[rule].text(n);
    pz.lines = tabs.map((st, k) => `Tablet ${DD_TAB[k]}: “${ddStmtText(st)}”`);
    return pz;
  }
  // fallback (never expected): both lie, I names the Moon and II the Star, so the Sun opens the way
  const pz = {
    rule: 'allLie',
    tabs: [
      { k: 'is', a: 1 },
      { k: 'is', a: 2 },
    ],
  };
  pz.answer = 0;
  pz.ruleText = DD_RULES.allLie.text(2);
  pz.lines = pz.tabs.map((st, k) => `Tablet ${DD_TAB[k]}: “${ddStmtText(st)}”`);
  return pz;
}
