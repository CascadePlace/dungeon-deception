import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

const G = loadFragments(['00-util.js', '01-data.js', '42-loot.js', '43-gear.js'], {
  prelude: 'let li = 0, P = null;',
  expose: [
    'WEAP',
    'GEAR',
    'ATT',
    'STANCE',
    'AFFIX',
    'WCLASS',
    'TALENTS',
    'mulberry',
    'rollWeapon',
    'rollAffixes',
    'affixOdds',
    'affixName',
    'affixDesc',
    'critChance',
    'cdMul',
    'effReach',
    'weaponScore',
    'gearScore',
    'itemScore',
    'sellValue',
    'stanceStat',
    'comboNext',
    'hitDamage',
    'isPerfectParry',
    'talentPoints',
    'ensureAffixes',
    'itemLabel',
    'itemDetail',
    'setR: (r) => { R = r }',
    'setLi: (v) => { li = v }',
  ],
});

describe('affix rolls', () => {
  it('roll 0-2 distinct affixes from the right pool', () => {
    const r = G.mulberry(7);
    const counts = [0, 0, 0];
    for (let i = 0; i < 2000; i++) {
      const kind = i % 2 ? 'w' : 'g',
        af = G.rollAffixes(kind, i % 11, i % 13, r);
      expect(af.length).toBeLessThanOrEqual(2);
      expect(new Set(af).size).toBe(af.length);
      for (const a of af) expect(G.AFFIX[a].on).toBe(kind);
      counts[af.length]++;
    }
    for (const c of counts) expect(c).toBeGreaterThan(0);
  });
  it('deeper and higher-tier items get more affixes', () => {
    const avg = (tier, depth) => {
      const r = G.mulberry(11);
      let n = 0;
      for (let i = 0; i < 3000; i++) n += G.rollAffixes('w', tier, depth, r).length;
      return n / 3000;
    };
    expect(avg(7, 9)).toBeGreaterThan(avg(1, 0) + 0.4);
    expect(G.affixOdds(0, 0).two).toBe(0);
    expect(G.affixOdds(10, 20).one).toBeLessThanOrEqual(0.9);
  });
  it('names put prefixes before and suffixes after the base name', () => {
    expect(G.affixName('Iron Spear', ['keen', 'embers'])).toBe('Keen Iron Spear of Embers');
    expect(G.affixName('Iron Spear', [])).toBe('Iron Spear');
    expect(G.affixName('Iron Spear', undefined)).toBe('Iron Spear');
    expect(G.affixName('Iron Spear', ['bogus'])).toBe('Iron Spear');
    expect(G.affixDesc(['warding'], 6)[0]).toBe('Warding: +5 armour');
  });
  it('items without affixes (old saves) get them once and keep them', () => {
    const it = { k: 'weapon', id: 'runeblade' };
    G.ensureAffixes(it);
    expect(Array.isArray(it.af)).toBe(true);
    const keep = it.af;
    G.ensureAffixes(it);
    expect(it.af).toBe(keep);
    expect(G.ensureAffixes({ k: 'weapon', id: 'flame_torch' }).af).toEqual([]);
    expect(G.itemLabel({ k: 'weapon', id: 'rusty_sword', af: ['swift'] })).toBe(
      'Swift Rusty Sword (10 damage, reach 2.1, sword)',
    );
    expect(G.itemDetail({ k: 'weapon', id: 'goblin_cleaver', af: [] })).toMatch(/^Axe: .*bleeding/);
  });
});

describe('weapon classes and scoring', () => {
  it('every weapon has a class trait', () => {
    for (const w of Object.values(G.WEAP)) expect(G.WCLASS[w.k]).toBeTruthy();
  });
  it('crit is 10% base, 20% for swords, raised by Keen', () => {
    expect(G.critChance(G.WEAP.iron_spear, [])).toBeCloseTo(0.1);
    expect(G.critChance(G.WEAP.rusty_sword, [])).toBeCloseTo(0.2);
    expect(G.critChance(G.WEAP.iron_spear, ['keen'])).toBeCloseTo(0.18);
  });
  it('spears reach further; swords, Swift and Quick Hands recover faster', () => {
    expect(G.effReach(G.WEAP.iron_spear)).toBeCloseTo(3.15);
    expect(G.effReach(G.WEAP.goblin_cleaver)).toBeCloseTo(2.0);
    expect(G.cdMul(G.WEAP.rusty_sword, [])).toBeCloseTo(0.9);
    expect(G.cdMul(G.WEAP.iron_spear, ['swift'], 2)).toBeCloseTo(0.9 * 0.9);
  });
  it('score rises with tier and with affixes', () => {
    const base = Object.keys(G.WEAP).filter((k) => G.WEAP[k].k !== 'torch');
    const byTier = (t) => Math.max(...base.filter((k) => G.WEAP[k].tier === t).map((k) => G.weaponScore(k, [])));
    for (let t = 1; t <= 10; t++) expect(byTier(t)).toBeGreaterThan(byTier(t - 1));
    expect(G.weaponScore('iron_spear', ['vampiric'])).toBeGreaterThan(G.weaponScore('iron_spear', []));
    expect(G.weaponScore('flame_torch', [])).toBe(0);
    expect(G.gearScore('chainmail', ['warding'])).toBe(G.gearScore('chainmail', []) + 3);
    expect(G.itemScore({ k: 'gear', id: 'leather_cap' })).toBe(2);
  });
  it('sell value pays for affixes', () => {
    expect(G.sellValue({ k: 'weapon', id: 'runeblade', af: [] })).toBe(80);
    expect(G.sellValue({ k: 'weapon', id: 'runeblade', af: ['keen', 'swift'] })).toBe(110);
    expect(G.sellValue({ k: 'gear', id: 'iron_helm' })).toBe(36);
  });
  it('tiers 8-10 roll only in the Endless Depths', () => {
    G.setR(G.mulberry(5));
    for (let i = 0; i < 400; i++) {
      G.setLi(i % 8);
      expect(G.WEAP[G.rollWeapon(7 * 0.9 + 1.6)].tier).toBeLessThanOrEqual(7);
    }
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      G.setLi(8 + (i % 4));
      seen.add(G.WEAP[G.rollWeapon((8 + (i % 4)) * 0.9 + 1.3)].tier);
    }
    expect([...seen].some((t) => t >= 8)).toBe(true);
    expect(Math.max(...seen)).toBeLessThanOrEqual(10);
    G.setLi(0);
  });
});

describe('damage, stances, combos, parry, talents', () => {
  const W = { dmg: 20 },
    A = { mult: 1.5 };
  it('hit damage stacks stance, combo, focus and crit multiplicatively', () => {
    expect(G.hitDamage({ weapon: W, att: A })).toBeCloseTo(30);
    expect(G.hitDamage({ weapon: W, att: A, stance: 1.3 })).toBeCloseTo(39);
    expect(G.hitDamage({ weapon: W, att: A, combo: 5 })).toBeCloseTo(30 * 1.4);
    expect(G.hitDamage({ weapon: W, att: A, focus: 2 })).toBeCloseTo(33);
    expect(G.hitDamage({ weapon: W, att: A, crit: true })).toBeCloseTo(52.5);
  });
  it('combo builds only on a different attack within 0.6s, caps at 5 and lapses after 2s', () => {
    let c = { n: 0, last: null, t: -99 };
    c = G.comboNext(c, 'thrust', 0);
    expect(c.n).toBe(0);
    c = G.comboNext(c, 'sweep', 0.5);
    expect(c.n).toBe(1);
    c = G.comboNext(c, 'sweep', 0.9);
    expect(c.n).toBe(1);
    c = G.comboNext(c, 'thrust', 1.7);
    expect(c.n).toBe(1);
    const atks = ['thrust', 'sweep'];
    let t = 2;
    for (let i = 0; i < 10; i++) c = G.comboNext(c, atks[i % 2], (t += 0.5));
    expect(c.n).toBe(5);
    c = G.comboNext(c, 'sweep', t + 2.5);
    expect(c.n).toBe(0);
  });
  it('perfect parry is the first 0.2s of the 0.6s window', () => {
    expect(G.isPerfectParry(0.6)).toBe(true);
    expect(G.isPerfectParry(0.45)).toBe(true);
    expect(G.isPerfectParry(0.35)).toBe(false);
  });
  it('stance talents strengthen upsides and soften downsides', () => {
    const ag = G.STANCE.aggressive;
    expect(G.stanceStat(ag, 'deal', 0, 0)).toBeCloseTo(1.3);
    expect(G.stanceStat(ag, 'deal', 2, 0)).toBeCloseTo(1.42);
    expect(G.stanceStat(ag, 'take', 0, 2)).toBeCloseTo(1.125);
    expect(G.stanceStat(G.STANCE.guarded, 'take', 1, 0)).toBeCloseTo(0.58);
    expect(G.stanceStat(G.STANCE.evasive, 'dodge', 1, 0)).toBeCloseTo(0.3);
    expect(G.stanceStat(G.STANCE.balanced, 'dodge', 2, 2)).toBe(0);
  });
  it('one talent point per level after 8', () => {
    expect(G.talentPoints(8, {})).toBe(0);
    expect(G.talentPoints(11, undefined)).toBe(3);
    expect(G.talentPoints(11, { quick: 2 })).toBe(1);
    const total = Object.values(G.TALENTS).reduce((s, t) => s + t.max, 0);
    expect(Object.keys(G.TALENTS).length).toBeGreaterThanOrEqual(6);
    expect(new Set(Object.values(G.TALENTS).map((t) => t.tree)).size).toBe(3);
    expect(total).toBe(14);
  });
});
