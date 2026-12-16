/* ---------- gear identity: weapon classes, affixes, item scores, talents (data + pure helpers) ---------- */
/* weapon tiers 8-10: roll only in the Endless Depths (levelDef index >= 8); existing models, tinted with a glowing edge */
Object.assign(WEAP, {
  starfall_spear: {
    n: 'Starfall Spear',
    k: 'spear',
    dmg: 46,
    reach: 3.2,
    spd: 1.05,
    tier: 8,
    c: 0x2a2a44,
    t: 0xbfd4ff,
    glow: 0x3050c0,
  },
  abyss_cleaver: {
    n: 'Abyssal Cleaver',
    k: 'axe',
    dmg: 52,
    reach: 2.3,
    spd: 0.86,
    tier: 8,
    c: 0x1a1014,
    t: 0x6a4a6a,
    glow: 0x7a1a8a,
  },
  voidsteel_blade: {
    n: 'Voidsteel Blade',
    k: 'sword',
    dmg: 52,
    reach: 2.5,
    spd: 1.2,
    tier: 9,
    c: 0x120f1c,
    t: 0x9a8ad8,
    glow: 0x5a2ad0,
  },
  wyrmfang_glaive: {
    n: 'Wyrmfang Glaive',
    k: 'glaive',
    dmg: 58,
    reach: 3.3,
    spd: 0.9,
    tier: 9,
    c: 0x3a1a12,
    t: 0xffb070,
    glow: 0xc04010,
  },
  eclipse_blade: {
    n: 'Eclipse Blade',
    k: 'sword',
    dmg: 60,
    reach: 2.6,
    spd: 1.25,
    tier: 10,
    c: 0x0a0a0a,
    t: 0xffe0a0,
    glow: 0xd08a10,
  },
  godspire_spear: {
    n: 'Godspire Spear',
    k: 'spear',
    dmg: 66,
    reach: 3.4,
    spd: 1.05,
    tier: 10,
    c: 0xe8e0c8,
    t: 0xfff6d0,
    glow: 0xb0a040,
  },
});
const WEAP_MAX_TIER = 7,
  WEAP_DEEP_TIER = 10,
  CRIT_BASE = 0.1,
  CRIT_MULT = 1.75;
/* class traits: what each weapon class does in hit resolution */
const WCLASS = {
  spear: { n: 'Spear', reach: 0.35, pierce: 0.7, desc: 'Longer reach; pierces a second foe in line (70% damage).' },
  sword: { n: 'Sword', crit: 0.2, cd: 0.9, desc: '20% critical chance; 10% faster recovery.' },
  axe: { n: 'Axe', bleed: 0.45, bleedT: 3, desc: 'Hits cause bleeding: 45% of the hit as damage over 3s.' },
  glaive: { n: 'Glaive', arc: 1.35, kb: 1.8, desc: 'Wide arc (+35%) and heavy knockback.' },
  torch: { n: 'Torch', desc: 'Sets goblins and orcs on fire while lit; burns your torches.' },
};
/* affixes: weapons and garb each draw from their own pool */
const AFFIX = {
  embers: {
    n: 'of Embers',
    suf: 1,
    on: 'w',
    ignite: 0.15,
    sc: 1.06,
    desc: '15% chance to set goblins and orcs alight',
  },
  vampiric: { n: 'Vampiric', on: 'w', leech: 0.06, sc: 1.08, desc: 'heals you for 6% of damage dealt' },
  swift: { n: 'Swift', on: 'w', cd: 0.9, sc: 1.0, desc: 'attack cooldowns 10% shorter' },
  keen: { n: 'Keen', on: 'w', crit: 0.08, sc: 1.0, desc: '+8% critical chance' },
  warding: { n: 'Warding', on: 'g', desc: 'extra armour' },
  owl: { n: 'of the Owl', suf: 1, on: 'g', mana: 0.25, pts: 2, desc: '+25% mana regeneration' },
  surefooted: { n: 'Sure-footed', on: 'g', trap: 0.25, pts: 2, desc: 'trap damage -25%' },
  lightbearer: { n: 'Lightbearer', on: 'g', fuel: 0.3, pts: 1.5, desc: 'torches burn 30% longer' },
};
const wardAr = (tier) => 2 + Math.floor((tier || 0) / 2);
/* how many affixes an item gets: more likely on high tiers and deeper levels */
function affixOdds(tier, depth) {
  return {
    one: clamp(0.25 + tier * 0.06 + depth * 0.03, 0, 0.9),
    two: clamp((tier - 3) * 0.06 + depth * 0.02, 0, 0.5),
  };
}
function rollAffixes(kind, tier, depth, rng) {
  rng = rng || Math.random;
  const o = affixOdds(tier, depth);
  const n = rng() < o.one ? (rng() < o.two ? 2 : 1) : 0;
  const pool = Object.keys(AFFIX).filter((k) => AFFIX[k].on === kind),
    out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
const affList = (af) => (Array.isArray(af) ? af.filter((a) => AFFIX[a]) : []);
function affixName(base, af) {
  const a = affList(af),
    pre = a.filter((k) => !AFFIX[k].suf).map((k) => AFFIX[k].n),
    suf = a.filter((k) => AFFIX[k].suf).map((k) => AFFIX[k].n);
  return [...pre, base, ...suf].join(' ');
}
function affixDesc(af, tier) {
  return affList(af).map((k) =>
    k === 'warding' ? `Warding: +${wardAr(tier)} armour` : `${AFFIX[k].n.replace(/^of /, '')}: ${AFFIX[k].desc}`,
  );
}
/* weapon numbers used by both scoring and combat */
const classOf = (w) => WCLASS[w.k] || {};
const effReach = (w) => w.reach + (classOf(w).reach || 0);
function critChance(w, af, bonus) {
  let c = classOf(w).crit != null ? classOf(w).crit : CRIT_BASE;
  for (const a of affList(af)) c += AFFIX[a].crit || 0;
  return clamp(c + (bonus || 0), 0, 1);
}
/* cooldown multiplier (lower is faster): class, Swift affix and the Quick Hands talent */
function cdMul(w, af, quickRanks) {
  let m = classOf(w).cd || 1;
  for (const a of affList(af)) m *= AFFIX[a].cd || 1;
  return m * (1 - 0.05 * (quickRanks || 0));
}
function weaponScore(id, af) {
  const w = WEAP[id];
  if (!w || w.k === 'torch') return 0;
  const c = classOf(w);
  let s = (w.dmg * w.spd * (1 + critChance(w, af) * (CRIT_MULT - 1))) / cdMul(w, af);
  if (c.bleed) s *= 1 + c.bleed * 0.65;
  if (c.pierce) s *= 1.08;
  if (c.arc) s *= 1.08;
  s *= 1 + (effReach(w) - 2.4) * 0.12;
  for (const a of affList(af)) s *= AFFIX[a].sc || 1;
  return Math.round(s * 10) / 10;
}
function gearScore(id, af) {
  const g = GEAR[id];
  if (!g) return 0;
  let s = g.ar + (g.spd || 0) * 40 + (g.hp || 0) * 0.25;
  for (const a of affList(af)) s += a === 'warding' ? wardAr(g.tier) : AFFIX[a].pts || 0;
  return Math.round(s * 10) / 10;
}
const itemScore = (it) =>
  it.k === 'weapon' ? weaponScore(it.id, it.af) : it.k === 'gear' ? gearScore(it.id, it.af) : 0;
function sellValue(it) {
  const n = affList(it.af).length;
  if (it.k === 'weapon') return 12 * WEAP[it.id].tier + 8 + n * 15;
  if (it.k === 'gear') return 10 * GEAR[it.id].tier + 6 + n * 12;
  return 0;
}
/* stance values after talents: Stance Discipline strengthens the upside, Steady Footing softens the downside */
function stanceStat(st, key, disc, foot) {
  const v = st[key];
  if (key === 'dodge') return (v || 0) * (1 + 0.2 * (disc || 0));
  if (v == null) return 1;
  const good = key === 'take' ? v < 1 : v > 1;
  return 1 + (v - 1) * (good ? 1 + 0.2 * (disc || 0) : 1 - 0.25 * (foot || 0));
}
/* combo: +8% per step, up to x5 */
const COMBO_MAX = 5,
  COMBO_STEP = 0.08,
  COMBO_WINDOW = 0.6,
  COMBO_IDLE = 2;
function comboNext(c, atk, now) {
  const fresh = !c.last || now - c.t > COMBO_IDLE;
  let n = fresh ? 0 : c.n;
  if (!fresh && c.last !== atk && now - c.t <= COMBO_WINDOW) n = Math.min(COMBO_MAX, n + 1);
  return { n, last: atk, t: now };
}
/* one hit's damage before armour/variance. o: { weapon, att, stance (deal mult), combo, focus (talent ranks), crit (bool) } */
function hitDamage(o) {
  let d = o.weapon.dmg * o.att.mult * (o.stance || 1) * (1 + COMBO_STEP * (o.combo || 0)) * (1 + 0.05 * (o.focus || 0));
  if (o.crit) d *= CRIT_MULT;
  return d;
}
/* parry: kept at a 5s cooldown with a 0.6s window; the first 0.2s is a perfect parry */
const PARRY_WIN = 0.6,
  PARRY_PERFECT = 0.2;
const isPerfectParry = (parryT) => parryT > PARRY_WIN - PARRY_PERFECT;
/* talents: one point per level after 8 */
const TALENT_CAP = 8;
const TALENTS = {
  quick: { tree: 'Attack mastery', n: 'Quick Hands', max: 3, desc: 'Attack cooldowns 5% shorter per rank.' },
  focus: { tree: 'Attack mastery', n: 'Weapon Focus', max: 2, desc: '+5% weapon damage per rank.' },
  discipline: {
    tree: 'Stance mastery',
    n: 'Stance Discipline',
    max: 2,
    desc: 'Stance bonuses 20% stronger per rank.',
  },
  footing: { tree: 'Stance mastery', n: 'Steady Footing', max: 2, desc: 'Stance drawbacks 25% weaker per rank.' },
  herbalist: { tree: 'Survival', n: 'Herbalist', max: 2, desc: 'Potions heal 15% more per rank.' },
  hardy: { tree: 'Survival', n: 'Hardy', max: 3, desc: '+10 max health per rank.' },
};
// bonus: extra points earned from bonus objectives (P.talx)
const talentPoints = (lvl, tal, bonus) =>
  Math.max(0, lvl - TALENT_CAP) + (bonus || 0) - Object.values(tal || {}).reduce((s, v) => s + (v || 0), 0);
