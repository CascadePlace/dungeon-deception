import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// pure puzzle generators (44-puzzle-gen.js) and the economy data (44-econ-data.js), plus map generation to check
// that every generated puzzle in real maps is solvable
const G = loadFragments(
  [
    '00-util.js',
    '01-data.js',
    '40-mapgen.js',
    '41-deception-gen.js',
    '42-loot.js',
    '43-gear.js',
    '44-puzzle-gen.js',
    '44-econ-data.js',
    '47-grid.js',
    '80-traps.js',
  ],
  {
    prelude: 'let li = 0, map = null; let getSetting;',
    expose: [
      'mulberry',
      'levelDef',
      'buildMap',
      'solveLevers',
      'genLeverClues',
      'leverClueTrue',
      'leverHint',
      'solveRelics',
      'genRelicClues',
      'gearChainCheck',
      'gearDists',
      'gearPool',
      'solveGears',
      'genMirrors',
      'traceBeam',
      'countMirrorSolutions',
      'genScale',
      'scaleSolutions',
      'scaleSolved',
      'scaleBalance',
      'shopPrice',
      'shopStockCounts',
      'deathToll',
      'econIncome',
      'sharpMulOf',
      'pickObjectives',
      'objReward',
      'OBJ',
      'parTime',
      'pzAssist',
      'GEAR_SIZES',
      'genPlates',
      'solvePlates',
      'platesStart',
      'platesStep',
      'platesSolved',
      'platesPressed',
      'setLi: (v) => { li = v }',
      'setAssist: (v) => { getSetting = (k) => (k === "puzzleAssist" ? v : undefined) }',
    ],
  },
);
const seedFor = (runSeed, i) => (runSeed * 31 + i * 7919) >>> 0;
const GEMS = ['red', 'green', 'blue'];

describe('lever logic clues', () => {
  it('always have exactly one solution, the target, at every depth', () => {
    for (let depth = 0; depth < 10; depth++)
      for (let target = 0; target < 8; target++)
        for (let s = 0; s < 25; s++) {
          const r = G.mulberry(s * 101 + depth * 7 + target),
            { clues, text } = G.genLeverClues(target, GEMS, r, depth, false);
          expect(G.solveLevers(clues)).toEqual([target]);
          expect(text).toHaveLength(clues.length);
          for (const t of text) expect(t.length).toBeGreaterThan(5);
          if (depth >= 2) expect(clues.some((c) => c.t === 'is')).toBe(false); // no direct hints deeper down
        }
  });
  it('puzzle assist adds one extra direct hint and stays unique', () => {
    for (let target = 0; target < 8; target++) {
      const r = G.mulberry(target + 5),
        a = G.genLeverClues(target, GEMS, r, 6, true);
      expect(a.clues.filter((c) => c.assist)).toHaveLength(1);
      expect(G.solveLevers(a.clues)).toEqual([target]);
    }
  });
  it('the brute-force solver agrees with hand-made clues', () => {
    // "Blood and sky never agree" + "The forest follows the sky" + "Exactly one bows low"
    const clues = [
      { t: 'ne', a: 0, b: 2 },
      { t: 'eq', a: 2, b: 1 },
      { t: 'cnt', n: 1 },
    ];
    expect(G.solveLevers(clues)).toEqual([1]); // only red (bit 0) down
  });
});

describe('relic ordering clues', () => {
  const ids3 = ['sun', 'moon', 'star'],
    ids4 = ['sun', 'moon', 'star', 'ember'];
  it('pin down exactly one order without spelling it out', () => {
    for (let depth = 0; depth < 10; depth++)
      for (let s = 0; s < 40; s++) {
        const r = G.mulberry(s + depth * 1000),
          ids = depth >= 4 ? ids4 : ids3,
          order = ids.slice().sort(() => r() - 0.5),
          { clues } = G.genRelicClues(order, r, depth, (x) => x);
        const sols = G.solveRelics(clues, ids);
        expect(sols).toHaveLength(1);
        expect(sols[0]).toEqual(order);
        expect(clues.filter((c) => c.t === 'pos').length).toBeLessThan(order.length - 1);
        if (depth >= 3) expect(clues.some((c) => c.t === 'pos')).toBe(false);
      }
  });
});

describe('gear meshing', () => {
  it('only the true sizes mesh, whatever decoys lie in the pile', () => {
    for (let s = 0; s < 60; s++) {
      const r = G.mulberry(s),
        sizes = G.GEAR_SIZES.slice()
          .sort(() => r() - 0.5)
          .slice(0, 3 + (s % 2)),
        d = G.gearDists(sizes),
        pool = G.gearPool(sizes, 2, r);
      expect(pool.length).toBe(sizes.length + 2);
      expect(new Set(pool).size).toBe(pool.length);
      expect(G.gearChainCheck(d, sizes).ok).toBe(true);
      expect(G.solveGears(d, pool)).toEqual([sizes]);
    }
  });
  it('reports the first peg that does not mesh, or an empty peg', () => {
    const sizes = [28, 16, 40],
      d = G.gearDists(sizes);
    expect(G.gearChainCheck(d, [28, 22, 40])).toMatchObject({ ok: false, bad: 1 });
    expect(G.gearChainCheck(d, [16, 28, 40])).toMatchObject({ ok: false, bad: 0 });
    expect(G.gearChainCheck(d, [28, 0, 40])).toMatchObject({ ok: false, empty: 1, bad: -1 });
  });
});

describe('light-beam mirrors', () => {
  it('generate grids that are solvable and do not start solved', () => {
    for (let depth = 3; depth < 12; depth++)
      for (let s = 0; s < 30; s++) {
        const M = G.genMirrors(G.mulberry(s * 13 + depth), depth);
        expect(M.cells.filter((c) => c === 'C')).toHaveLength(1);
        expect(G.traceBeam(M, M.sol).hit).toBe(true);
        expect(G.traceBeam(M, M.start).hit).toBe(false);
        expect(G.countMirrorSolutions(M)).toBeGreaterThan(0);
        expect(M.mi.length).toBeLessThanOrEqual(9); // keys 1-9 reach every mirror
      }
  });
  it('reflect the beam correctly', () => {
    // 3x3, beam enters row 0 heading east, '\' at (1,0) turns it south to the crystal at (1,2)
    const M = { w: 3, h: 3, row: 0, cells: ['.', 'm', '.', '.', '.', '.', '.', 'C', '.'], mi: [1] };
    expect(G.traceBeam(M, ['\\']).hit).toBe(true);
    expect(G.traceBeam(M, ['/']).hit).toBe(false);
  });
});

describe('weight scale', () => {
  it('has exactly one solution at every depth', () => {
    for (let depth = 3; depth < 12; depth++)
      for (let s = 0; s < 30; s++) {
        const S = G.genScale(G.mulberry(s * 7 + depth), depth);
        const sols = G.scaleSolutions(S);
        expect(sols).toHaveLength(1);
        expect(G.scaleSolved(S, S.sol)).toBe(true);
        expect(
          G.scaleSolved(
            S,
            S.w.map(() => 0),
          ),
        ).toBe(false);
        expect(S.mode).toBe(depth >= 6 ? 'all' : 'subset');
      }
  });
  it('in "all" mode a level scale with an unused weight is not solved', () => {
    const S = { w: [1, 2, 3], idol: 3, mode: 'all' };
    expect(G.scaleBalance(S, [0, 0, 1])).toBe(0);
    expect(G.scaleSolved(S, [0, 0, 1])).toBe(false);
    expect(G.scaleSolved(S, [1, -1, 1])).toBe(false); // 1+3 vs 3+2
    expect(G.scaleSolved(S, [-1, 1, 1])).toBe(false); // 2+3 vs 3+1
  });
});

describe('pressure plates', () => {
  // replays a move list from the start; true when it ends solved
  const replay = (P, moves) => {
    let st = G.platesStart(P);
    for (const mv of moves) {
      const n = G.platesStep(P, st, mv);
      if (!n) return false;
      st = n;
    }
    return G.platesSolved(P, st);
  };
  it('every generated vault is solvable, needs its pouch and is not trivial', () => {
    for (const depth of [4, 5, 6, 7, 8, 12])
      for (let s = 1; s <= 12; s++) {
        const P = G.genPlates(G.mulberry(s * 131 + depth), depth);
        const sol = G.solvePlates(P);
        expect(sol).not.toBeNull();
        expect(sol).toBe(P.sol);
        expect(replay(P, sol)).toBe(true);
        expect(G.platesSolved(P, G.platesStart(P))).toBe(false);
        expect(G.solvePlates(Object.assign({}, P, { pouch: false }))).toBeNull(); // the pouch is needed
        expect(P.grid.join('').split('o').length - 1).toBe(P.crates.length + (P.gob >= 0 ? 1 : 0) + 1);
        if (depth >= 6) expect(P.gob).toBeGreaterThanOrEqual(0); // the goblin lure from the seventh labyrinth
      }
  });
  it('rules: crates push but not through walls, the goblin steps toward you, an elf is too light', () => {
    const P = {
      w: 7,
      h: 6,
      grid: ['#######', '#.....#', '#.....#', '#.....#', '#o...o#', '#######'],
      elf: 8,
      crates: [15],
      gob: 12,
      pouch: true,
    };
    let st = G.platesStart(P);
    const a = G.platesStep(P, st, 'D'); // push the crate from 15 to 22
    expect(a.c).toEqual([22]);
    expect(a.e).toBe(15);
    expect(a.g).toBe(11); // the goblin at (5,1) heads for the elf at (1,2): the longer, horizontal axis first
    expect(G.platesStep(P, st, 'U')).toBeNull(); // wall
    const onPlate = { e: 29, c: [15], g: 12, p: -1 };
    expect(G.platesPressed(P, onPlate)).toBe(0); // standing on a plate does nothing
    const drop = G.platesStep(P, onPlate, 'P');
    expect(drop.p).toBe(29);
    expect(G.platesPressed(P, drop)).toBe(1);
    expect(G.platesStep(P, drop, 'P')).toBeNull(); // only one pouch
  });
  it('the fallback vault is solvable', () => {
    const P = G.genPlates(() => 0, 4); // a degenerate rng never builds a valid vault, so the fallback is used
    expect(G.solvePlates(P)).not.toBeNull();
  });
  it('appear in the rotation from the fifth labyrinth', () => {
    const seen = new Set();
    for (let s = 1; s < 12; s++)
      for (const i of [2, 3]) {
        G.setLi(i);
        G.buildMap(G.levelDef(i), seedFor(s, i)).puzzles.forEach((p) => seen.add(p.type));
      }
    expect(seen.has('plates')).toBe(false);
    G.setLi(4);
    expect(G.buildMap(G.levelDef(4), seedFor(7, 4)).puzzles.some((p) => p.type === 'plates')).toBe(true);
  });
});

describe('puzzles in generated maps', () => {
  for (let i = 0; i <= 10; i++)
    it(`level ${i}: every puzzle is solvable; new types appear from level 4`, () => {
      G.setLi(i);
      const m = G.buildMap(G.levelDef(i), seedFor(424242, i));
      expect(m.puzzles.length).toBe(G.levelDef(i).pz);
      const types = m.puzzles.map((p) => p.type);
      if (i < 3) expect(types.some((t) => t === 'mirrors' || t === 'scale')).toBe(false);
      for (const pz of m.puzzles) {
        if (pz.type === 'levers') {
          const mask = pz.gems.reduce((a, g, k) => a | (pz.target[g] ? 1 << k : 0), 0);
          expect(G.solveLevers(pz.lc.clues)).toEqual([mask]);
          expect(G.solveLevers(pz.lcAssist.clues)).toEqual([mask]);
          expect(pz.hint).toMatch(/inscription/);
        }
        if (pz.type === 'relics') expect(G.solveRelics(pz.rc.clues, pz.ids)).toEqual([pz.order]);
        if (pz.type === 'mirrors') expect(G.countMirrorSolutions(pz.mir)).toBeGreaterThan(0);
        if (pz.type === 'scale') expect(G.scaleSolutions(pz.scale)).toHaveLength(1);
        if (pz.type === 'plates') {
          expect(i).toBeGreaterThanOrEqual(4);
          expect(G.solvePlates(pz.plates)).not.toBeNull();
        }
        if (pz.type === 'mosaic') {
          expect(pz.guide).toBe(i < 2);
          expect(pz.rot).toBe(i >= 4);
        }
      }
      // deeper down one relic hides in a secret chamber
      const rel = m.puzzles.find((p) => p.type === 'relics');
      if (rel && i >= 4) expect(m.secrets.some((s) => s.relic && rel.ids.includes(s.relic))).toBe(true);
    });
  it('mirrors and scales are mixed into the rotation from mid-depth', () => {
    let seen = new Set();
    for (let s = 1; s < 30; s++)
      for (const i of [3, 5, 7]) {
        G.setLi(i);
        G.buildMap(G.levelDef(i), seedFor(s, i)).puzzles.forEach((p) => seen.add(p.type));
      }
    expect(seen.has('mirrors')).toBe(true);
    expect(seen.has('scale')).toBe(true);
  });
  it('the lever hint gains its extra clue when puzzle assist is switched on', () => {
    G.setLi(4); // gem levers first appear where a level has four or more puzzles
    let pz = null;
    for (let s = 1; s < 60 && !pz; s++)
      pz = G.buildMap(G.levelDef(4), seedFor(s, 4)).puzzles.find((p) => p.type === 'levers') || null;
    expect(pz).not.toBeNull();
    G.setAssist(false);
    const off = G.leverHint(pz);
    G.setAssist(true);
    const on = G.leverHint(pz);
    G.setAssist(false);
    expect(G.pzAssist()).toBe(false);
    expect(on.length).toBeGreaterThan(off.length);
  });
});

describe('merchant prices against income', () => {
  it('scale with depth', () => {
    for (const k of ['minor', 'greater', 'torch', 'scroll', 'reforge', 'sharpen'])
      for (let n = 2; n < 12; n++)
        expect(G.shopPrice(k, n, { tier: 3 })).toBeGreaterThan(G.shopPrice(k, n - 1, { tier: 3 }));
  });
  it('a full basket costs about one level of income (between 50% and 130%)', () => {
    for (let n = 1; n < 12; n++) {
      const tier = Math.min(10, Math.round(n * 0.9 + 1)),
        basket =
          2 * G.shopPrice('minor', n) +
          G.shopPrice('greater', n) +
          2 * G.shopPrice('torch', n) +
          G.shopPrice('reforge', n, { tier }) +
          G.shopPrice('sharpen', n, { tier, rank: 0 }),
        income = G.econIncome(n - 1); // gold earned in the level just finished
      expect(basket / income).toBeGreaterThan(0.5);
      expect(basket / income).toBeLessThan(1.3);
      // a minor potion is always a small fraction of a level's gold
      expect(G.shopPrice('minor', n) / income).toBeLessThan(0.12);
    }
  });
  it('items cost more than they sell for', () => {
    for (const sell of [20, 56, 120]) expect(G.shopPrice('item', 3, { sell })).toBeGreaterThan(sell * 2);
  });
  it('sharpening caps at three ranks', () => {
    expect(G.sharpMulOf(0)).toBe(1);
    expect(G.sharpMulOf(3)).toBeCloseTo(1.24);
    expect(G.sharpMulOf(9)).toBeCloseTo(1.24);
  });
  it('death takes 15% of the gold, rounded down', () => {
    expect(G.deathToll(0)).toBe(0);
    expect(G.deathToll(100)).toBe(15);
    expect(G.deathToll(333)).toBe(49);
    expect(G.deathToll(-5)).toBe(0);
  });
  it('stock grows with depth and is seeded', () => {
    const a = G.shopStockCounts(5, G.mulberry(9), 1),
      b = G.shopStockCounts(5, G.mulberry(9), 1);
    expect(a).toEqual(b);
    expect(G.shopStockCounts(9, G.mulberry(1), 0).minor).toBeGreaterThan(G.shopStockCounts(0, G.mulberry(1), 0).minor);
  });
});

describe('bonus objectives', () => {
  const base = { time: 100, potions: 0, trapHits: 0, wardenParries: 0, torchT: 10, secrets: 2, secretsTotal: 2 };
  it('pick 1 on the first levels and 2 later, seeded, stealth only when dark', () => {
    for (let n = 0; n < 10; n++)
      for (let s = 0; s < 20; s++) {
        const d = G.levelDef(n),
          ids = G.pickObjectives(d, n, G.mulberry(s), true);
        expect(ids).toEqual(G.pickObjectives(d, n, G.mulberry(s), true));
        expect(ids).toHaveLength(n >= 2 ? 2 : 1);
        if (!d.dark) expect(ids).not.toContain('stealth');
        expect(G.pickObjectives(d, n, G.mulberry(s), false)).not.toContain('notrap');
      }
  });
  it('judge the stats object', () => {
    const d = G.levelDef(2);
    for (const id of Object.keys(G.OBJ)) expect(G.OBJ[id].ok(base, d)).toBe(true);
    expect(G.OBJ.par.ok({ ...base, time: G.parTime(d) + 1 }, d)).toBe(false);
    expect(G.OBJ.nopot.ok({ ...base, potions: 1 }, d)).toBe(false);
    expect(G.OBJ.secrets.ok({ ...base, secrets: 1 }, d)).toBe(false);
    expect(G.OBJ.notrap.ok({ ...base, trapHits: 1 }, d)).toBe(false);
    expect(G.OBJ.noparry.ok({ ...base, wardenParries: 1 }, d)).toBe(false);
    expect(G.OBJ.stealth.ok({ ...base, torchT: 60 }, d)).toBe(false);
  });
  it('reward gold or a token', () => {
    expect(G.objReward('par', 3).gold).toBeGreaterThan(G.objReward('par', 0).gold);
    expect(G.objReward('notrap', 3)).toEqual({ token: 'talent' });
    expect(G.objReward('nopot', 3)).toEqual({ token: 'reforge' });
  });
});
