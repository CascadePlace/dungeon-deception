import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// enemy spawn tables, elite rolls, boss kits and affixes (02-enemy-data.js is pure), checked against real maps
const G = loadFragments(
  [
    '00-util.js',
    '01-data.js',
    '02-enemy-data.js',
    '40-mapgen.js',
    '41-deception-gen.js',
    '42-loot.js',
    '43-gear.js',
    '44-puzzle-gen.js',
    '47-grid.js',
    '80-traps.js',
  ],
  {
    prelude: 'let li = 0, map = null;',
    expose: [
      'mulberry',
      'levelDef',
      'LV',
      'buildMap',
      'ETYPE',
      'ELITE',
      'ELITE_KEYS',
      'ROSTER',
      'rosterFor',
      'rollRoster',
      'summonTypeFor',
      'BOSS_KIT',
      'BOSS_AFFIX',
      'BOSS_AFFIX_KEYS',
      'bossAffixes',
      'bossKitFor',
      'phaseOf',
      'setLi: (v) => { li = v }',
    ],
  },
);
const RUN_SEED = 424242;
const seedFor = (runSeed, i) => (runSeed * 31 + i * 7919) >>> 0;
const LEVELS = 16;
const count = (ros, t) => ros.filter((o) => o.type === t).length;

describe('enemy types', () => {
  it('every variant names its base rig, names, label and a plain counter tip', () => {
    for (const [k, T] of Object.entries(G.ETYPE)) {
      expect(['goblin', 'orc'], k).toContain(T.base);
      expect(T.names.length).toBeGreaterThan(0);
      expect(T.tip.length).toBeGreaterThan(20);
      for (const f of ['hp', 'dmg', 'spd', 'xp']) expect(T[f]).toBeGreaterThan(0);
    }
    for (const k of G.ELITE_KEYS) expect(G.ELITE[k].tip).toMatch(/^[A-Z]/);
  });
});

describe('spawn tables', () => {
  it('stay within each level’s goblin/orc slots and keep a plain goblin', () => {
    for (let i = 0; i < LEVELS; i++) {
      const d = G.levelDef(i),
        r = G.rosterFor(i, d);
      for (const k of ['shaman', 'bomber', 'stalker', 'shield']) {
        expect(Number.isInteger(r[k]) && r[k] >= 0, `${i} ${k}`).toBe(true);
      }
      expect(r.shaman + r.bomber + r.stalker, `level ${i}`).toBeLessThanOrEqual(d.gob - 1);
      expect(r.shield).toBeLessThanOrEqual(d.orc);
      if (!d.dark) expect(r.stalker, `level ${i} is lit`).toBe(0);
      expect(r.elite).toBeGreaterThanOrEqual(0);
      expect(r.elite).toBeLessThan(0.5);
    }
  });
  it('introduces types at the intended depths', () => {
    const r = (i) => G.rosterFor(i, G.levelDef(i));
    for (const i of [0, 1]) expect(r(i)).toMatchObject({ shaman: 0, bomber: 0, stalker: 0, shield: 0, elite: 0 });
    expect(r(2).shaman).toBeGreaterThan(0); // level 3
    expect(r(2).bomber).toBeGreaterThan(0);
    expect(r(2).stalker).toBeGreaterThan(0); // level 3 is the first dark level
    expect(G.levelDef(2).dark).toBeTruthy();
    expect(r(2).shield).toBe(0);
    expect(r(2).elite).toBe(0);
    expect(r(3).shield).toBeGreaterThan(0); // level 4
    expect(r(3).elite).toBeGreaterThan(0);
    for (let i = 4; i < LEVELS; i++) expect(r(i).elite).toBeGreaterThanOrEqual(r(i - 1).elite);
  });
  it('rollRoster assigns types only to matching slots, with the table’s counts, deterministically', () => {
    for (let i = 0; i < LEVELS; i++) {
      G.setLi(i);
      const d = G.levelDef(i),
        mp = G.buildMap(d, seedFor(RUN_SEED, i)),
        roll = () => G.rollRoster(i, d, mp.mons, G.mulberry(seedFor(RUN_SEED, i) ^ 0xe11e)),
        ros = roll(),
        want = G.rosterFor(i, d),
        gob = mp.mons.filter((m) => m.kind === 'goblin').length,
        orc = mp.mons.length - gob;
      expect(ros).toHaveLength(mp.mons.length);
      expect(roll()).toEqual(ros);
      ros.forEach((o, k) => {
        if (o.type) expect(G.ETYPE[o.type].base, `level ${i} slot ${k}`).toBe(mp.mons[k].kind);
        if (o.elite) expect(G.ELITE_KEYS).toContain(o.elite);
        expect(o.type === 'bomber' && o.elite).toBeFalsy();
      });
      let gv = Math.min(gob, want.shaman + want.bomber + want.stalker);
      expect(count(ros, 'shaman') + count(ros, 'bomber') + count(ros, 'stalker')).toBe(gv);
      expect(count(ros, 'shield')).toBe(Math.min(orc, want.shield));
      if (want.elite === 0) expect(ros.some((o) => o.elite)).toBe(false);
    }
  });
  it('mapgen still places every monster the level asks for', () => {
    for (let i = 0; i < LEVELS; i++) {
      G.setLi(i);
      const d = G.levelDef(i),
        mp = G.buildMap(d, seedFor(RUN_SEED, i));
      expect(mp.mons.length, `level ${i}`).toBe(d.gob + d.orc);
      expect(mp.mons.filter((m) => m.kind === 'orc')).toHaveLength(d.orc);
      for (const m of mp.mons) expect(Number.isFinite(m.x) && Number.isFinite(m.z)).toBe(true);
    }
  });
  it('elites appear at depth over many seeds', () => {
    let n = 0,
      tot = 0;
    for (let s = 1; s <= 40; s++) {
      G.setLi(10);
      const d = G.levelDef(10),
        mp = G.buildMap(d, seedFor(s, 10)),
        ros = G.rollRoster(10, d, mp.mons, G.mulberry(s));
      n += ros.filter((o) => o.elite).length;
      tot += ros.length;
    }
    expect(n / tot).toBeGreaterThan(0.1);
    expect(n / tot).toBeLessThan(0.45);
  });
  it('summons may be shamans or bombers only from level 4', () => {
    const r = G.mulberry(7);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 50; k++) expect(G.summonTypeFor(i, r)).toBeUndefined();
    const seen = new Set();
    for (let k = 0; k < 400; k++) seen.add(G.summonTypeFor(9, r));
    expect([...seen].sort()).toEqual(['bomber', 'shaman', undefined].sort());
  });
});

describe('boss kits', () => {
  it('every hand-made boss has a kit with descending thresholds in (0,1) and a banner', () => {
    expect(G.BOSS_KIT).toHaveLength(G.LV.length);
    const ids = ['grubnak', 'skarr', 'vilgrak', 'gorza', 'grath', 'ulgoth', 'krell', 'morvak'];
    G.BOSS_KIT.forEach((k, i) => {
      expect(k.id).toBe(ids[i]);
      expect(G.LV[i].boss.n.toLowerCase()).toContain(k.id);
      expect(k.ph.length).toBeGreaterThan(0);
      k.ph.forEach((t, j) => {
        expect(t > 0 && t < 1).toBe(true);
        if (j) expect(t).toBeLessThan(k.ph[j - 1]);
      });
      expect(k.banner).toHaveLength(2);
    });
  });
  it('endless bosses get 2 distinct affixes from the pool, seeded per level', () => {
    const combos = new Set();
    for (let i = 8; i < 30; i++) {
      const s = seedFor(RUN_SEED, i),
        a = G.bossAffixes(i, s);
      expect(a).toHaveLength(2);
      expect(a[0]).not.toBe(a[1]);
      for (const k of a) expect(G.BOSS_AFFIX_KEYS).toContain(k);
      expect(G.bossAffixes(i, s)).toEqual(a);
      expect(G.bossKitFor(i, s).affix).toEqual(a);
      combos.add(a.slice().sort().join());
    }
    expect(combos.size).toBeGreaterThan(3);
    expect(G.bossAffixes(3, 1)).toEqual([]);
  });
  it('phaseOf counts the thresholds crossed', () => {
    expect(G.phaseOf(1, [0.66, 0.33])).toBe(0);
    expect(G.phaseOf(0.66, [0.66, 0.33])).toBe(1);
    expect(G.phaseOf(0.5, [0.66, 0.33])).toBe(1);
    expect(G.phaseOf(0.2, [0.66, 0.33])).toBe(2);
    expect(G.phaseOf(0.51, [0.5])).toBe(0);
  });
});
