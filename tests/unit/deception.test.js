import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

const G = loadFragments(
  [
    '00-util.js',
    '01-data.js',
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
      'buildMap',
      'TILE',
      'DIRS',
      'RIDDLES',
      'DD_ILLUSION_TILE',
      'ddMimicRate',
      'ddPickRiddle',
      'ddLiarGen',
      'ddLiarSolutions',
      'DD_SIGILS',
      'solid',
      'setLi: (v) => { li = v }',
      'setMap: (m) => { map = m }',
      'setPass: (v) => { ddPass = v }',
    ],
  },
);
const seedFor = (runSeed, i) => (runSeed * 31 + i * 7919) >>> 0;
function mapFor(i, runSeed = 424242) {
  G.setLi(i);
  return G.buildMap(G.levelDef(i), seedFor(runSeed, i));
}
// flood fill from the start over tiles in `open`
function reach(m, open) {
  const seen = new Uint8Array(m.GW * m.GH),
    sx = Math.floor(m.start.x / G.TILE),
    sy = Math.floor(m.start.z / G.TILE),
    q = [[sx, sy]];
  seen[sy * m.GW + sx] = 1;
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h];
    for (const [a, b] of G.DIRS) {
      const nx = x + a,
        ny = y + b,
        i = ny * m.GW + nx;
      if (nx < 0 || ny < 0 || nx >= m.GW || ny >= m.GH || seen[i]) continue;
      if (open.includes(m.g[i])) ((seen[i] = 1), q.push([nx, ny]));
    }
  }
  return (tx, ty) => seen[ty * m.GW + tx] === 1;
}

describe('deception map decoration', () => {
  it('the base maze is unchanged by the deception layer (own PRNG stream)', () => {
    // illusions only re-tag doors 2 -> 4; nothing else in the grid moves
    const m = mapFor(5);
    const n4 = [...m.g].filter((v) => v === 4).length;
    expect(n4).toBe(m.secrets.filter((s) => s.type === 'illusion').length);
  });

  for (const runSeed of [424242, 7, 99991, 123456789]) {
    for (let i = 0; i <= 12; i++) {
      it(`seed ${runSeed} level ${i}: illusions keep every objective reachable; mimic and illusion rules hold`, () => {
        const m = mapFor(i, runSeed);
        const ill = m.secrets.filter((s) => s.type === 'illusion');
        if (i === 0) {
          expect(ill.length).toBe(0);
          expect([...m.skeletons, ...m.secrets].some((o) => o.mimic)).toBe(false);
          expect([...m.puzzles, ...m.secrets].some((o) => o.liar)).toBe(false);
        } else {
          expect(ill.length).toBeGreaterThanOrEqual(1);
          expect([...m.skeletons, ...m.secrets].some((o) => o.mimic)).toBe(true);
        }
        if (i < 2) expect([...m.puzzles, ...m.secrets].some((o) => o.liar)).toBe(false);
        // the player can reach everything (doors 2 open by their mechanism, 4 is walk-through)
        const ok = reach(m, [0, 2, 3, 4]);
        for (const pz of m.puzzles) expect(ok(pz.cell.tx, pz.cell.ty)).toBe(true);
        for (const s of m.secrets) expect(ok(...s.center)).toBe(true);
        expect(ok(...m.gate)).toBe(true);
        // every non-illusion objective is reachable WITHOUT using an illusion (monsters' view of the map)
        const noIll = reach(m, [0, 2, 3]);
        for (const pz of m.puzzles) expect(noIll(pz.cell.tx, pz.cell.ty)).toBe(true);
        expect(noIll(...m.gate)).toBe(true);
        for (const s of ill) {
          expect(noIll(...s.center)).toBe(false); // the hidden room really is behind the false wall
          expect(s.lever).toBeUndefined();
        }
      });
    }
  }

  it('mimic share scales from 10% to 30% with depth', () => {
    expect(G.ddMimicRate(0)).toBe(0);
    expect(G.ddMimicRate(1)).toBeCloseTo(0.1);
    for (let i = 2; i < 20; i++) expect(G.ddMimicRate(i)).toBeGreaterThanOrEqual(G.ddMimicRate(i - 1));
    expect(G.ddMimicRate(30)).toBe(0.3);
  });

  it('illusory walls are solid for monsters and open for the player only', () => {
    const m = mapFor(3);
    G.setMap(m);
    const s = m.secrets.find((x) => x.type === 'illusion');
    expect(G.solid(...s.door)).toBe(true);
    G.setPass(true);
    expect(G.solid(...s.door)).toBe(false);
    G.setPass(false);
  });
});

describe('riddles', () => {
  it('has at least 32 well-formed riddles with distinct questions', () => {
    expect(G.RIDDLES.length).toBeGreaterThanOrEqual(32);
    expect(new Set(G.RIDDLES.map((r) => r[0])).size).toBe(G.RIDDLES.length);
    for (const [q, a] of G.RIDDLES) {
      expect(typeof q).toBe('string');
      expect(a).toHaveLength(3);
      expect(new Set(a).size).toBe(3);
    }
  });
  it('never repeats within a run until the pool is used up', () => {
    const rnd = G.mulberry(5),
      used = [];
    for (let k = 0; k < G.RIDDLES.length; k++) {
      const r = G.ddPickRiddle(used, rnd);
      expect(used.includes(r)).toBe(false);
      used.push(r);
    }
    expect(new Set(used).size).toBe(G.RIDDLES.length);
    const r = G.ddPickRiddle(used, rnd); // exhausted: still returns a valid index
    expect(r >= 0 && r < G.RIDDLES.length).toBe(true);
  });
});

describe('lying tablets (knights and knaves)', () => {
  it('every generated puzzle has exactly one answer under its stated rule', () => {
    const rnd = G.mulberry(77);
    const rules = new Set();
    for (let k = 0; k < 600; k++) {
      const lvl = k % 10;
      const pz = G.ddLiarGen(rnd, lvl);
      rules.add(pz.rule);
      expect(G.ddLiarSolutions(pz)).toEqual([pz.answer]);
      expect(pz.lines.length).toBe(pz.tabs.length);
      expect(pz.ruleText).toMatch(/lie/);
      if (lvl < 4) expect(pz.tabs.length).toBe(2);
    }
    expect([...rules].sort()).toEqual(['allLie', 'oneLie', 'oneTrue']);
  });
  it('brute-force check of a hand-made case', () => {
    // exactly one lies; I: "Sun opens it"; II: "Moon does not" -> Sun? I true, II true (0 lies) no.
    const pz = {
      rule: 'oneLie',
      tabs: [
        { k: 'is', a: 0 },
        { k: 'not', a: 1 },
      ],
    };
    // Sun: T,T (0 lies) ✗; Moon: F,F (2) ✗; Star: F,T (1) ✓
    expect(G.ddLiarSolutions(pz)).toEqual([2]);
  });
});
