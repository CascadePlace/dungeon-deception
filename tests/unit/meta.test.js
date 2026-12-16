import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// seeds, daily seeds, run data, curses, achievements, meta validation (pure fragments)
const G = loadFragments(
  [
    '00-util.js',
    '01-data.js',
    '02-enemy-data.js',
    '04-seeds.js',
    '04-meta-data.js',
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
      'hashStr',
      'streamSeed',
      'seedStream',
      'dayKey',
      'dayShift',
      'dailySeed',
      'dailyStreak',
      'seedFromText',
      'seedParam',
      'seedLink',
      'toRoman',
      'ngpScale',
      'ngpMimicK',
      'ngpCurse',
      'NGP_CURSES',
      'CURSES',
      'curseMult',
      'cleanCurses',
      'newRun',
      'validateRun',
      'runScore',
      'betterDaily',
      'ACH',
      'metaDefault',
      'metaValidate',
      'metaApply',
      'codexMark',
      'codexCatalog',
      'codexCount',
      'perkBuy',
      'perksOn',
      'LORE',
      'loreFor',
      'trueEndReady',
      'rollAffixes',
      'levelDef',
      'buildMap',
      'setLi: (v) => { li = v }',
    ],
  },
);

describe('seed hashing', () => {
  it('hashStr is stable and spreads', () => {
    expect(G.hashStr('2026-12-16')).toBe(G.hashStr('2026-12-16'));
    expect(G.hashStr('a')).not.toBe(G.hashStr('b'));
    expect(G.hashStr('hello')).toMatchSnapshot();
    const s = new Set(Array.from({ length: 2000 }, (_, i) => G.hashStr('k' + i)));
    expect(s.size).toBe(2000);
  });
  it('streams depend on run seed, level, tag and key', () => {
    const a = G.streamSeed(1, 0, 'loot', 3);
    expect(G.streamSeed(1, 0, 'loot', 3)).toBe(a);
    for (const o of [
      G.streamSeed(2, 0, 'loot', 3),
      G.streamSeed(1, 1, 'loot', 3),
      G.streamSeed(1, 0, 'riddle', 3),
      G.streamSeed(1, 0, 'loot', 4),
    ])
      expect(o).not.toBe(a);
    const r1 = G.seedStream(9, 2, 'x'),
      r2 = G.seedStream(9, 2, 'x');
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });
});

describe('daily seed', () => {
  it('uses the local date key', () => {
    expect(G.dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(G.dayShift('2026-03-01', -1)).toBe('2026-02-28');
    expect(G.dayShift('2024-03-01', -1)).toBe('2024-02-29');
    expect(G.dayShift('2026-12-31', 1)).toBe('2027-01-01');
    expect(G.dailySeed('2026-12-16')).toBe(G.hashStr('2026-12-16'));
    expect(G.dailySeed('2026-12-16')).not.toBe(G.dailySeed('2026-12-17'));
  });
  it('a typed date gives the same seed as that Daily', () => {
    expect(G.seedFromText('2026-12-16')).toBe(G.dailySeed('2026-12-16'));
  });
  it('counts the streak back from today, or yesterday when today is not played', () => {
    const d = { '2026-12-14': {}, '2026-12-15': {}, '2026-12-16': {} };
    expect(G.dailyStreak(d, '2026-12-16')).toBe(3);
    expect(G.dailyStreak(d, '2026-12-17')).toBe(3);
    expect(G.dailyStreak(d, '2026-12-18')).toBe(0);
    expect(G.dailyStreak({ '2026-12-10': {}, '2026-12-16': {} }, '2026-12-16')).toBe(1);
    expect(G.dailyStreak({}, '2026-12-16')).toBe(0);
  });
  it('keeps the better daily result', () => {
    const a = { score: 100, depth: 1, t: 50 },
      b = { score: 100, depth: 1, t: 40 },
      c = { score: 200, depth: 1, t: 90 };
    expect(G.betterDaily(null, a)).toBe(a);
    expect(G.betterDaily(a, b)).toBe(b);
    expect(G.betterDaily(c, b)).toBe(c);
  });
});

describe('shareable seeds', () => {
  it('parses numbers and text', () => {
    expect(G.seedFromText('12345')).toBe(12345);
    expect(G.seedFromText(' 4294967295 ')).toBe(4294967295);
    expect(G.seedFromText('99999999999')).toBe(G.hashStr('99999999999'));
    expect(G.seedFromText('elf')).toBe(G.hashStr('elf'));
    expect(G.seedFromText('')).toBe(null);
  });
  it('reads #seed= before ?seed= and builds links', () => {
    expect(G.seedParam('?test&seed=12', '')).toBe('12');
    expect(G.seedParam('?seed=12', '#seed=my%20run')).toBe('my run');
    expect(G.seedParam('?test', '')).toBe(null);
    expect(G.seedParam('?seed=', '')).toBe(null);
    expect(G.seedLink('https://x.io/dd/?test#a', 'a b')).toBe('https://x.io/dd/#seed=a%20b');
  });
});

describe('determinism', () => {
  it('the same run seed gives the same maps and affixes', () => {
    const run = (seed) => {
      const out = [];
      for (const i of [0, 3, 8]) {
        G.setLi(i);
        const m = G.buildMap(G.levelDef(i), (seed * 31 + i * 7919) >>> 0);
        const loot = m.secrets.map((s) => s.loot.map((it) => it.k + ':' + (it.id || it.a)));
        const af = loot.map((_, k) => G.rollAffixes('w', 5, i, G.seedStream(seed, i, 'item', k)));
        out.push(
          JSON.stringify({ loot, af, mim: m.skeletons.map((s) => !!s.mimic), traps: m.traps.map((t) => t.type) }),
        );
      }
      return out;
    };
    expect(run(31337)).toEqual(run(31337));
    expect(run(31337)).not.toEqual(run(31338));
  });
  it('Roman numerals have no cap', () => {
    expect([1, 4, 9, 14, 20, 40, 99, 2026].map(G.toRoman)).toEqual([
      'I',
      'IV',
      'IX',
      'XIV',
      'XX',
      'XL',
      'XCIX',
      'MMXXVI',
    ]);
    expect(G.levelDef(8 + 24).n).toBe('The Endless Depths XXV');
  });
});

describe('run data and curses', () => {
  it('validateRun cleans bad input', () => {
    expect(G.validateRun(null)).toEqual(G.newRun());
    const r = G.validateRun({
      mode: 'daily',
      day: '2026-12-16',
      iron: true,
      curses: ['bite', 'nope', 'bite'],
      ngp: -2,
      t: 'x',
    });
    expect(r).toMatchObject({ mode: 'daily', day: '2026-12-16', iron: true, curses: ['bite'], ngp: 0, t: 0 });
    expect(G.validateRun({ mode: 'evil', day: 'today' })).toMatchObject({ mode: 'normal', day: null });
  });
  it('curse multipliers add up and score scales', () => {
    expect(G.curseMult([])).toBe(1);
    expect(G.curseMult(['torch', 'bite'])).toBeCloseTo(1.55);
    const base = G.runScore({ depth: 3, secrets: 2, kills: 10, curses: [] });
    expect(base).toBe(3000 + 300 + 100);
    expect(G.runScore({ depth: 3, secrets: 2, kills: 10, curses: ['nopot'] })).toBe(Math.round(base * 1.4));
  });
});

describe('meta validation', () => {
  it('migrates v1 (deception codex only) and keeps seen/hints', () => {
    const m = G.metaValidate({ v: 1, seen: { mimic: { seen: 5 } }, hints: { mimic: 1 } });
    expect(m.v).toBe(2);
    expect(m.seen.mimic.seen).toBe(5);
    expect(m.hints.mimic).toBe(1);
    expect(m.st.kills).toBe(0);
  });
  it('drops malformed parts', () => {
    const m = G.metaValidate({
      ach: { illusion: 5, fake: 3, liar: 'x' },
      shards: -4,
      perks: { torch: true, evil: true, gold: 'yes' },
      daily: { '2026-12-16': { depth: 2, score: 9, t: 30 }, bad: {}, '2026-12-15': 'x' },
      st: { kills: 'many', parries: 3, bosses: { skarr: 1, x: 'y' } },
      asc: ['bite', 'zzz'],
      codex: { enemy: { goblin: 3, orc: 'no' } },
    });
    expect(m.ach).toEqual({ illusion: 5 });
    expect(m.shards).toBe(0);
    expect(m.perks).toEqual({ torch: true });
    expect(Object.keys(m.daily)).toEqual(['2026-12-16']);
    expect(m.st.kills).toBe(0);
    expect(m.st.parries).toBe(3);
    expect(m.st.bosses).toEqual({ skarr: 1 });
    expect(m.asc).toEqual(['bite']);
    expect(m.codex.enemy).toEqual({ goblin: 3 });
    expect(G.metaValidate('junk')).toEqual(G.metaDefault());
  });
});

describe('achievements', () => {
  const fresh = () => G.metaValidate(null);
  it('has about 25 unique achievements', () => {
    expect(G.ACH.length).toBeGreaterThanOrEqual(24);
    expect(new Set(G.ACH.map((a) => a.id)).size).toBe(G.ACH.length);
  });
  it('unlocks once, with shards', () => {
    const m = fresh();
    expect(G.metaApply(m, 'seen', { kind: 'illusion', ev: 'unmasked' }, 1)).toEqual(['illusion']);
    expect(m.shards).toBe(1 + 5);
    expect(G.metaApply(m, 'seen', { kind: 'illusion', ev: 'unmasked' }, 2)).toEqual([]);
  });
  it('counters: parries, mimics, combo, sharpening, riddles', () => {
    const m = fresh();
    for (let i = 0; i < 9; i++) G.metaApply(m, 'parry');
    expect(m.ach.parry10).toBeUndefined();
    expect(G.metaApply(m, 'parry')).toContain('parry10');
    for (let i = 0; i < 10; i++) G.metaApply(m, 'seen', { kind: 'mimic', ev: 'unmasked' });
    expect(m.ach.mimic10).toBeDefined();
    expect(G.metaApply(m, 'combo', { n: 4 })).toEqual([]);
    expect(G.metaApply(m, 'combo', { n: 5 })).toEqual(['combo5']);
    expect(G.metaApply(m, 'sharp', { n: 3 })).toEqual(['sharp3']);
    for (let i = 0; i < 10; i++) G.metaApply(m, 'riddle');
    expect(m.ach.riddles10).toBeDefined();
  });
  it('level conditions: not fooled, dark without torch, speed, all secrets on 8', () => {
    const m = fresh();
    const lv = { li: 2, dark: true, torchT: 0, mimics: 2, fooled: false, secrets: 3, secretsTotal: 3, time: 400 };
    const got = G.metaApply(m, 'level', lv);
    expect(got).toEqual(expect.arrayContaining(['nofool', 'dark']));
    expect(got).not.toContain('speed');
    const m2 = fresh();
    expect(G.metaApply(m2, 'level', { ...lv, fooled: true, torchT: 30 })).not.toContain('nofool');
    expect(G.metaApply(m2, 'level', { ...lv, mimics: 0, time: 200 })).toContain('speed');
    for (let i = 0; i < 5; i++) G.metaApply(m2, 'level', lv); // 7 levels with every secret so far
    expect(m2.ach.secrets8).toBeUndefined();
    expect(G.metaApply(m2, 'level', lv)).toContain('secrets8');
  });
  it('wardens, endless depth, puzzles, finishing, daily streak, ascension', () => {
    const m = fresh();
    const ids = ['grubnak', 'skarr', 'vilgrak', 'gorza', 'grath', 'ulgoth', 'krell', 'morvak'];
    expect(G.metaApply(m, 'kill', { boss: true, bossId: 'grubnak' })).toContain('boss1');
    ids.forEach((id) => G.metaApply(m, 'kill', { boss: true, bossId: id }));
    expect(m.ach.bossall).toBeDefined();
    expect(G.metaApply(m, 'depth', { li: 12 })).toEqual(['endless5']);
    expect(G.metaApply(m, 'depth', { li: 17 })).toEqual(['endless10']);
    expect(G.metaApply(m, 'depth', { li: 4, iron: true })).toEqual(['iron5']);
    ['levers', 'runes', 'riddle', 'relics', 'mosaic', 'gears', 'mirrors', 'scale'].forEach((t) =>
      G.metaApply(m, 'solve', { type: t }),
    );
    expect(m.ach.puzzles).toBeUndefined();
    expect(G.metaApply(m, 'solve', { type: 'plates' })).toEqual(['puzzles']);
    expect(G.metaApply(m, 'finish', { diff: 'hard' })).toEqual(expect.arrayContaining(['hard', 'normal']));
    expect(G.metaApply(m, 'finish', { diff: 'story' })).toEqual(['story']);
    expect(G.metaApply(m, 'daily', { streak: 3 })).toEqual(['daily3']);
    expect(G.metaApply(m, 'ascend', { n: 2 })).toEqual([]);
    expect(G.metaApply(m, 'ascend', { n: 3 })).toEqual(['cursed3']);
    expect(G.metaApply(m, 'flawless', {})).toEqual(['flawless']);
    expect(G.metaApply(m, 'photo')).toEqual(['photo']);
  });
});

describe('legacy, codex and lore', () => {
  it('perks cost shards, once', () => {
    const m = G.metaValidate({ shards: 12 });
    expect(G.perkBuy(m, 'potion')).toMatch(/Not enough/);
    expect(G.perkBuy(m, 'torch')).toBe('');
    expect(m.shards).toBe(2);
    expect(G.perkBuy(m, 'torch')).toMatch(/Already/);
    expect(G.perksOn(m)).toEqual(['torch']);
    m.perks.torch = false;
    expect(G.perksOn(m)).toEqual([]);
  });
  it('codex catalogue covers enemies, elites, wardens, traps, puzzles, relics, mosaics, riddles, lore', () => {
    const cat = G.codexCatalog();
    const secs = Object.fromEntries(cat.map((s) => [s.sec, s.list.length]));
    expect(secs).toMatchObject({ boss: 8, trap: 7, deception: 3, puzzle: 9, relic: 4, lore: 16 });
    expect(secs.enemy).toBeGreaterThanOrEqual(6);
    expect(secs.elite).toBe(4);
    for (const s of cat) for (const e of s.list) expect(typeof e.n).toBe('string');
    const m = G.metaValidate(null);
    expect(G.codexCount(m).n).toBe(0);
    expect(G.codexMark(m, 'enemy', 'goblin')).toBe(true);
    expect(G.codexMark(m, 'enemy', 'goblin')).toBe(false);
    m.seen.mimic = { seen: 1 };
    expect(G.codexCount(m).n).toBe(2);
  });
  it('lore: each labyrinth holds two fragments; the true ending needs all lore and relics', () => {
    const m = G.metaValidate(null);
    expect(G.LORE).toHaveLength(16);
    expect(G.loreFor(m, 3, 0)).toBe(6);
    expect(G.loreFor(m, 3, 1)).toBe(7);
    expect(G.loreFor(m, 3, 2)).toBe(-1);
    expect(G.loreFor(m, 9, 0)).toBe(0);
    for (let k = 0; k < 16; k++) G.codexMark(m, 'lore', String(k));
    expect(G.trueEndReady(m)).toBe(false);
    ['sun', 'moon', 'star', 'ember'].forEach((r) => G.codexMark(m, 'relic', r));
    expect(G.trueEndReady(m)).toBe(true);
  });
});

describe('New Game+', () => {
  it('+20% monster health and damage per cycle, capped at +100%', () => {
    expect(G.ngpScale(0)).toBe(1);
    expect(G.ngpScale(1)).toBeCloseTo(1.2);
    expect(G.ngpScale(3)).toBeCloseTo(1.6);
    expect(G.ngpScale(9)).toBeCloseTo(2);
  });
  it('more mimics and one forced curse, chosen by the run seed', () => {
    expect(G.ngpMimicK(0)).toBe(1);
    expect(G.ngpMimicK(2)).toBeGreaterThan(1);
    expect(G.ngpCurse(0, 5)).toBeNull();
    for (const s of [0, 1, 2, 3, 77, 4294967295]) expect(G.NGP_CURSES).toContain(G.ngpCurse(1, s));
    expect(G.ngpCurse(2, 12345)).toBe(G.ngpCurse(1, 12345));
  });
});
