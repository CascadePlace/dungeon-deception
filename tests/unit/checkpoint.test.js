import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// save v3: mid-level checkpoints (73-save.js)
const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any),
  apply: () => any,
  construct: () => any,
});
const G = loadFragments(['00-util.js', '01-data.js', '35-player.js', '73-save.js'], {
  prelude:
    'const renderer = { getPixelRatio: () => 1.6, setPixelRatio() {} }, scene = any;' +
    'const makeElf = () => any, mc = () => any, mon_geo = () => {};',
  globals: { THREE: any, any, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } },
  expose: ['validateSave', 'migrateSave', 'validateCheckpoint', 'newPlayer', 'SAVE_V'],
});
const cp = (o = {}) => ({
  P: Object.assign(G.newPlayer(), { coins: 33, kills: 4 }),
  pos: { x: 12.5, y: 0, z: 40 },
  yaw: 1.2,
  fuel: 55,
  torchLit: true,
  items: [0, 3],
  kills: [1, 2],
  secrets: [0],
  sconces: [5],
  puzzles: [{ i: 0, solved: true, held: [], levers: [] }],
  drops: [{ it: { k: 'coins', a: 7 }, x: 3, z: 4 }],
  loot: { sec: [[{ k: 'coins', a: 9 }]], sk: [null, []] },
  stats: { kills: 2, secrets: 1, coins0: 0, el: 91.5 },
  seen: '0110',
  ...o,
});

describe('save v3 checkpoints', () => {
  it('is version 3', () => expect(G.SAVE_V).toBe(3));
  it('migrates v1 and v2 saves to v3 with cp: null', () => {
    for (const v of [1, 2]) {
      const s = G.validateSave({ v, li: 1, seed: 5, P: G.newPlayer() });
      expect(s.v).toBe(3);
      expect(s.cp).toBeNull();
    }
    expect(G.migrateSave({ v: 2, li: 0, P: {} }).cp).toBeNull();
  });
  it('keeps a valid checkpoint intact through a JSON round trip', () => {
    const s = { v: 3, li: 2, seed: 9, P: G.newPlayer(), cp: cp() };
    const out = G.validateSave(JSON.parse(JSON.stringify(s)));
    expect(out.cp).toEqual(JSON.parse(JSON.stringify(cp())));
    expect(out.P).toEqual(G.newPlayer()); // level-start snapshot is kept apart from the checkpoint
  });
  it('drops a checkpoint that has no position or player', () => {
    for (const bad of [5, [], {}, cp({ pos: null }), cp({ pos: { x: 'a', z: 1 } }), cp({ P: [] })])
      expect(G.validateSave({ v: 3, li: 0, seed: 1, P: G.newPlayer(), cp: bad }).cp).toBeNull();
  });
  it('cleans the lists inside a checkpoint', () => {
    const c = G.validateCheckpoint(
      cp({
        items: [1, 1, -1, 'x', 2.5, 4],
        kills: 'all',
        fuel: -3,
        torchLit: 'yes',
        puzzles: [{ i: 0, solved: 1 }, { i: -1 }, null],
        drops: [
          { it: { k: 'coins', a: 1 }, x: 1, z: 2 },
          { it: null, x: 1, z: 1 },
          { it: { k: 'gear' }, x: 'a', z: 1 },
        ],
        seen: '01x',
        stats: { kills: -1, el: 'late' },
      }),
    );
    expect(c.items).toEqual([1, 4]);
    expect(c.kills).toEqual([]);
    expect(c.fuel).toBe(0);
    expect(c.torchLit).toBe(false);
    expect(c.puzzles).toEqual([{ i: 0, solved: false, held: [], levers: [] }]);
    expect(c.drops).toHaveLength(1);
    expect(c.seen).toBe('');
    expect(c.stats).toEqual({ kills: 0, secrets: 0, coins0: 0, el: 0 });
  });
  it('validates the checkpoint player like the level-start player', () => {
    const c = G.validateCheckpoint(cp({ P: { coins: -5, equip: {} } }));
    expect(c.P.coins).toBe(0);
    expect(c.P.equip.weapon).toBe('wood_spear');
  });
});

describe('checkpoint extras and the save at a level end', () => {
  it('keeps mimics, coffer lids, objective counters and trap tips; drops junk', () => {
    const dd = {
      st: { playT: 12.5, trapHits: 2, potions: -1, bogus: 3 },
      mim: [
        { h: 'sec', i: 1, sp: true, rv: false, pd: true, hd: false, x: 3, z: 4 },
        { h: 'x', i: 0 },
        { h: 'sk', i: -2 },
      ],
      cof: [0, 0, 'a', 2],
      told: ['fallLava', 'bad key!'],
    };
    const out = G.validateSave({ v: 3, li: 1, seed: 2, P: G.newPlayer(), cp: cp({ dd }) }).cp.dd;
    expect(out.st).toEqual({ playT: 12.5, trapHits: 2 });
    expect(out.mim).toEqual([{ h: 'sec', i: 1, sp: true, rv: false, pd: true, hd: false, x: 3, z: 4 }]);
    expect(out.cof).toEqual([0, 2]);
    expect(out.told).toEqual(['fallLava']);
  });
  it('a checkpoint without extras (older v3 saves) still loads', () => {
    expect(G.validateSave({ v: 3, li: 1, seed: 2, P: G.newPlayer(), cp: cp() }).cp.dd).toBeUndefined();
  });
  it('a save made at the end of a level opens the pedlar and has no checkpoint', () => {
    const s = G.validateSave({ v: 3, li: 4, seed: 2, P: G.newPlayer(), cp: cp(), shop: 1 });
    expect(s.shop).toBe(1);
    expect(s.cp).toBeNull();
    expect(G.validateSave({ v: 3, li: 4, seed: 2, P: G.newPlayer(), shop: 'yes' }).shop).toBeUndefined();
  });
});
