import { describe, it, expect, beforeEach } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// save validation/migration (73-save.js) and adaptive resolution (perfStep in 35-player.js)
const store = new Map();
const localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
// 35-player.js builds a few three.js objects at load time: a do-anything proxy stands in for them
const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any),
  apply: () => any,
  construct: () => any,
});
const G = loadFragments(['00-util.js', '01-data.js', '35-player.js', '73-save.js'], {
  prelude:
    'const renderer = { getPixelRatio: () => 1.6, setPixelRatio() {} }, scene = any;' +
    'const makeElf = () => any, mc = () => any, mon_geo = () => {};',
  globals: { THREE: any, any, localStorage },
  expose: ['validateSave', 'migrateSave', 'readSave', 'newPlayer', 'SAVE_KEY', 'SAVE_V', 'perfStep', 'PERF'],
});

describe('validateSave', () => {
  it('rejects things that are not saves', () => {
    for (const s of [null, undefined, 1, 'x', [], {}, { v: 1 }, { v: 1, P: 5 }, { v: 1, P: [] }, { v: 99, P: {} }])
      expect(G.validateSave(s)).toBeNull();
  });
  it('repairs the partly corrupted save that used to hang boot', () => {
    const s = G.validateSave({ v: 1, li: 0, P: { equip: {} }, seed: 1 });
    expect(s).toMatchObject({ v: G.SAVE_V, li: 0, seed: 1 });
    expect(s.P).toEqual(G.newPlayer());
  });
  it('migrates a v1 save: adds the flame torch and spells, keeps progress', () => {
    const P = G.newPlayer();
    P.weapons = ['wood_spear'];
    delete P.spells;
    P.coins = 42;
    P.lvl = 3;
    P.potions = { minor: 1, greater: 2 };
    const s = G.validateSave({ v: 1, li: 3, P, seed: 77 });
    expect(s.v).toBe(G.SAVE_V);
    expect(s.li).toBe(3);
    expect(s.P.weapons).toContain('flame_torch');
    expect(s.P.spells).toEqual([]);
    expect(s.P).toMatchObject({ coins: 42, lvl: 3, potions: { minor: 1, greater: 2 } });
  });
  it('type-checks every field', () => {
    const s = G.validateSave(
      {
        v: 2,
        li: -2.5,
        seed: 'abc',
        P: {
          lvl: 'ten',
          xp: -5,
          hp: NaN,
          coins: 1.5,
          torches: -1,
          weapons: ['nonsense', 7, 'wood_spear'],
          gear: ['made_up'],
          equip: { weapon: 'nonsense', head: 'made_up', body: 3 },
          learned: 'thrust',
          techs: [null],
          stances: {},
          attack: 'nope',
          stance: 'nope',
          potions: { minor: 'lots' },
          spells: [1, 'forcefield'],
          extra: { keep: true },
        },
      },
      () => 0.5,
    );
    const d = G.newPlayer();
    expect(s.li).toBe(0);
    expect(s.seed).toBe(500000000);
    expect(s.P.lvl).toBe(1);
    expect(s.P.xp).toBe(0);
    expect(s.P.hp).toBe(d.hp);
    expect(s.P.coins).toBe(0);
    expect(s.P.torches).toBe(d.torches);
    expect(s.P.weapons).toEqual(['wood_spear', 'flame_torch']);
    expect(s.P.gear).toEqual([]);
    expect(s.P.equip).toEqual(d.equip);
    expect(s.P.learned).toEqual(['thrust']);
    expect(s.P.techs).toEqual([]);
    expect(s.P.stances).toEqual(d.stances);
    expect(s.P.attack).toBe('thrust');
    expect(s.P.stance).toBe('balanced');
    expect(s.P.potions).toEqual(d.potions);
    expect(s.P.spells).toEqual(['forcefield']);
    expect(s.P.extra).toEqual({ keep: true });
  });
  it('keeps worn gear only in the right slot and only if owned', () => {
    const P = G.newPlayer();
    P.gear = ['leather_cap'];
    P.equip = { weapon: 'wood_spear', head: 'leather_cap', body: 'leather_cap', feet: null };
    const s = G.validateSave({ v: 2, li: 1, seed: 5, P });
    expect(s.P.equip).toEqual({ weapon: 'wood_spear', head: 'leather_cap', body: null, feet: null });
  });
  it('a valid v2 save migrates to v3 with no checkpoint', () => {
    const P = G.newPlayer();
    const s = { v: 2, li: 4, seed: 123, P };
    expect(G.validateSave(JSON.parse(JSON.stringify(s)))).toEqual({ ...s, v: 3, cp: null });
  });
});

describe('readSave', () => {
  beforeEach(() => store.clear());
  it('returns null for no save or unparsable JSON', () => {
    expect(G.readSave()).toBeNull();
    store.set(G.SAVE_KEY, '{oops');
    expect(G.readSave()).toBeNull();
  });
  it('reads and validates through the same path as boot', () => {
    store.set(G.SAVE_KEY, JSON.stringify({ v: 1, li: 2, P: { equip: {} }, seed: 9 }));
    const s = G.readSave();
    expect(s).toMatchObject({ v: G.SAVE_V, li: 2, seed: 9 });
    expect(s.P.equip.weapon).toBe('wood_spear');
  });
});

describe('perfStep (adaptive resolution)', () => {
  const fresh = (max = 1.6) => ({ n: 0, t: 0, ratio: max, max, cool: 0 });
  const run = (st, dt, secs) => {
    let r = 0;
    for (let t = 0; t < secs; t += dt) r = G.perfStep(st, dt, true) || r;
    return r;
  };
  it('starts from the renderer pixel ratio', () => {
    expect(G.PERF.ratio).toBe(1.6);
    expect(G.PERF.max).toBe(1.6);
  });
  it('acts below 20fps (raw dt over the 0.05 cap)', () => {
    const st = fresh();
    const r = run(st, 1 / 12, 2);
    expect(r).toBeCloseTo(1.6 - 0.15 * 1.6);
  });
  it('ignores single spikes over 250ms', () => {
    const st = fresh();
    expect(G.perfStep(st, 0.3, true)).toBe(0);
    expect(st.n).toBe(0);
  });
  it('never drops below 65% of max and climbs back to max', () => {
    const st = fresh();
    for (let i = 0; i < 20; i++) {
      run(st, 1 / 15, 1.6);
      st.cool = 0;
    }
    expect(st.ratio).toBeCloseTo(0.65 * 1.6);
    for (let i = 0; i < 40; i++) {
      run(st, 1 / 60, 1.6);
      st.cool = 0;
    }
    expect(st.ratio).toBeCloseTo(1.6);
  });
});

describe('difficulty in the save', () => {
  it('keeps a valid run difficulty and its change log; repairs bad ones', () => {
    const P = G.newPlayer();
    expect(P.diff).toBe('normal');
    expect(P.diffLog).toEqual([]);
    P.diff = 'hard';
    P.diffLog = [{ li: 2, from: 'normal', to: 'hard' }, 'junk', { li: -1, to: 'story' }];
    const s = G.validateSave({ v: 2, li: 2, P, seed: 5 });
    expect(s.P.diff).toBe('hard');
    expect(s.P.diffLog).toEqual([{ li: 2, from: 'normal', to: 'hard' }]);
    const bad = G.validateSave({
      v: 2,
      li: 0,
      P: Object.assign(G.newPlayer(), { diff: 'nightmare', diffLog: 3 }),
      seed: 1,
    });
    expect(bad.P.diff).toBe('normal');
    expect(bad.P.diffLog).toEqual([]);
  });
});
