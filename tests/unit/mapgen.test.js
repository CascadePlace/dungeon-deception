import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// pure fragments: helpers + data, map generation, loot rolls, grid constants and the trap generator
// (buildMap calls genTraps when it exists, exactly as in the game, so it is loaded too)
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
    expose: ['mulberry', 'levelDef', 'LV', 'buildMap', 'TILE', 'PZN', 'setLi: (v) => { li = v }'],
  },
);

const RUN_SEED = 424242; // same seed the smoke test uses
const seedFor = (runSeed, i) => (runSeed * 31 + i * 7919) >>> 0; // as startLevel()
function mapFor(i, runSeed = RUN_SEED) {
  G.setLi(i);
  return G.buildMap(G.levelDef(i), seedFor(runSeed, i));
}
const strip = (m) =>
  JSON.stringify(m, (k, v) => (v instanceof Map ? [...v] : ArrayBuffer.isView(v) ? Array.from(v) : v), 0);

describe('mulberry', () => {
  it('is deterministic per seed and in [0,1)', () => {
    const a = G.mulberry(1234),
      b = G.mulberry(1234),
      c = G.mulberry(1235);
    const sa = Array.from({ length: 200 }, a),
      sb = Array.from({ length: 200 }, b),
      sc = Array.from({ length: 200 }, c);
    expect(sa).toEqual(sb);
    expect(sa).not.toEqual(sc);
    for (const v of sa) expect(v >= 0 && v < 1).toBe(true);
  });
  it('matches known values (guards against accidental edits)', () => {
    const r = G.mulberry(42);
    expect([r(), r(), r()].map((v) => v.toFixed(10))).toMatchSnapshot();
  });
});

describe('levelDef', () => {
  it('returns the hand-made levels for 0..7 and endless levels after', () => {
    for (let i = 0; i <= 12; i++) {
      const d = G.levelDef(i);
      expect(typeof d.n).toBe('string');
      for (const k of ['w', 'h', 'gob', 'orc', 'pz', 'sec']) expect(Number.isInteger(d[k])).toBe(true);
      expect(d.pal).toHaveLength(3);
      expect(d.boss).toMatchObject({ n: expect.any(String), k: expect.stringMatching(/^(goblin|orc)$/) });
      expect(d.boss.hp).toBeGreaterThan(0);
      if (i < G.LV.length) expect(d).toBe(G.LV[i]);
      else expect(d.n).toMatch(/^The Endless Depths [IVX]+$/);
    }
    expect(G.LV).toHaveLength(8);
  });
  it('scales size and difficulty, capped at 15x13', () => {
    for (let i = 1; i <= 12; i++) {
      const a = G.levelDef(i - 1),
        b = G.levelDef(i);
      expect(b.w).toBeGreaterThanOrEqual(a.w);
      expect(b.h).toBeGreaterThanOrEqual(a.h);
      expect(b.gob + b.orc).toBeGreaterThanOrEqual(a.gob + a.orc);
      expect(b.boss.hp).toBeGreaterThan(a.boss.hp);
      expect(b.w).toBeLessThanOrEqual(15);
      expect(b.h).toBeLessThanOrEqual(13);
    }
    expect(G.levelDef(40).w).toBe(15);
    expect(G.levelDef(40).n).toBe('The Endless Depths XXXIII'); // no numeral cap (was XX)
    expect(G.levelDef(8 + 99).n).toBe('The Endless Depths C');
  });
});

// tile grid: 0 floor, 1 wall, 2 secret door, 3 boss gate, 4 illusory wall (open for the player only), 9 solid rock
function reach(m) {
  const seen = new Uint8Array(m.GW * m.GH),
    sx = Math.floor(m.start.x / G.TILE),
    sy = Math.floor(m.start.z / G.TILE),
    q = [[sx, sy]];
  seen[sy * m.GW + sx] = 1;
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h];
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + a,
        ny = y + b,
        i = ny * m.GW + nx;
      if (nx < 0 || ny < 0 || nx >= m.GW || ny >= m.GH || seen[i]) continue;
      if ([0, 2, 3, 4].includes(m.g[i])) ((seen[i] = 1), q.push([nx, ny]));
    }
  }
  return (x, z) => seen[Math.floor(z / G.TILE) * m.GW + Math.floor(x / G.TILE)] === 1;
}
const tileXZ = (tx, ty) => [tx * G.TILE + 2, ty * G.TILE + 2];

describe('buildMap', () => {
  it('is deterministic per seed', () => {
    for (const i of [0, 3, 8]) {
      expect(strip(mapFor(i))).toBe(strip(mapFor(i)));
      expect(strip(mapFor(i, 7))).not.toBe(strip(mapFor(i)));
    }
  });

  for (let i = 0; i <= 12; i++) {
    it(`level ${i}: start reaches puzzles, secrets, gate, boss, portal and every placed thing`, () => {
      const m = mapFor(i),
        d = G.levelDef(i),
        ok = reach(m);
      expect(m.g[Math.floor(m.start.z / G.TILE) * m.GW + Math.floor(m.start.x / G.TILE)]).toBe(0);
      expect(m.puzzles.length).toBe(i < G.PZN.length ? G.PZN[i] : 6);
      expect(m.secrets.length).toBeLessThanOrEqual(d.sec);
      expect(m.secrets.length).toBeGreaterThan(0);
      expect(m.g[m.gate[1] * m.GW + m.gate[0]]).toBe(3);
      for (const pz of m.puzzles) expect(ok(...tileXZ(pz.cell.tx, pz.cell.ty))).toBe(true);
      for (const s of m.secrets) {
        expect(m.g[s.door[1] * m.GW + s.door[0]]).toBe(s.type === 'illusion' ? 4 : 2);
        expect(ok(...tileXZ(...s.center))).toBe(true);
      }
      expect(ok(...tileXZ(...m.gate))).toBe(true);
      expect(ok(m.bossHome.x, m.bossHome.z)).toBe(true);
      expect(ok(m.portal.x, m.portal.z)).toBe(true);
      for (const o of [...m.items, ...m.skeletons, ...m.mons]) expect(ok(o.x, o.z)).toBe(true);
      expect(m.mons.length).toBe(d.gob + d.orc);
      expect(m.traps.length).toBeGreaterThan(0);
    });
  }

  it('agrees with the running game (puzzle/secret counts the smoke test saw for seed 424242)', () => {
    // [puzzles, secrets] per level 0..8, from tests/baseline/original.json (the pre-split game in Chrome)
    const seen = [
      [2, 2],
      [3, 2],
      [3, 2],
      [4, 3],
      [4, 3],
      [5, 3],
      [5, 4],
      [6, 4],
      [6, 4],
    ];
    seen.forEach(([p, s], i) => {
      const m = mapFor(i);
      expect([m.puzzles.length, m.secrets.length]).toEqual([p, s]);
    });
  });
});
