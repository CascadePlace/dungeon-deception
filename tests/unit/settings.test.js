import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// settings store (03-settings.js): defaults, validation, migration, listeners, key remapping, difficulty, plain speech
const mkStore = (init) => {
  const m = new Map(Object.entries(init || {}));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    m,
  };
};
const EXPOSE = [
  'SETTINGS_KEY',
  'SETTINGS_V',
  'settingsDefaults',
  'validateSettings',
  'migrateSettings',
  'validateKeys',
  'keyConflicts',
  'defaultKeys',
  'getSetting',
  'setSetting',
  'onSetting',
  'resetSettings',
  'bindKey',
  'kcodeOf',
  'boundKeyLabel',
  'diffMul',
  'diffTaken',
  'diffMonHp',
  'runDiff',
  'qualityCap',
  'plainText',
  'plainLookup',
  'plainify',
  'say',
  'PLAIN_TABLE',
  'keyText',
  'setP: (v) => { P = v }',
];
const load = (stored) => {
  const localStorage = mkStore(stored);
  const G = loadFragments(['03-settings.js'], { prelude: 'let P = null;', globals: { localStorage }, expose: EXPOSE });
  return { G, localStorage };
};

describe('settings: defaults and validation', () => {
  const { G } = load();
  it('has the documented keys and defaults', () => {
    const d = G.settingsDefaults();
    expect(Object.keys(d).sort()).toEqual(
      [
        'encounters',
        'difficulty',
        'plainSpeech',
        'reduceMotion',
        'flash',
        'textScale',
        'highContrast',
        'cbMinimap',
        'volMaster',
        'volMusic',
        'volSfx',
        'sens',
        'invertY',
        'holdAttack',
        'quality',
        'fov',
        'shake',
        'puzzleAssist',
        'keys',
        'voiceOn',
        'voiceName',
        'voiceRate',
        'voicePitch',
        'voiceVol',
        'voiceWhat',
        'voiceStyle',
      ].sort(),
    );
    expect(d).toMatchObject({ encounters: 'smart', difficulty: 'normal', reduceMotion: 'auto', textScale: 1 });
    expect(d.keys.jump).toBe('ShiftLeft');
  });
  it('replaces bad values with defaults and clamps numbers', () => {
    const s = G.validateSettings({
      v: 1,
      encounters: 'sometimes',
      difficulty: 'hard',
      flash: 5,
      volMusic: -1,
      sens: '1.5',
      fov: 200,
      textScale: 1.3,
      quality: 'ultra',
      shake: 'false',
      invertY: 1,
      plainSpeech: 'yes',
    });
    expect(s).toMatchObject({
      encounters: 'smart',
      difficulty: 'hard',
      flash: 1,
      volMusic: 0,
      sens: 1.5,
      fov: 90,
      textScale: 1.25,
      quality: 'auto',
      shake: false,
      invertY: true,
      plainSpeech: false,
    });
  });
  it('treats garbage as defaults', () => {
    for (const raw of [null, 7, 'x', [], { keys: 'no' }]) expect(G.validateSettings(raw)).toEqual(G.settingsDefaults());
  });
  it('key maps: drops reserved/invalid codes and resolves duplicates', () => {
    const k = G.validateKeys({ fwd: 'KeyI', back: 'KeyI', jump: 'Escape', use: 42, torch: '' });
    expect(k.fwd).toBe('KeyI');
    expect(k.back).toBe('KeyS'); // duplicate -> its default
    expect(k.jump).toBe('ShiftLeft'); // reserved -> default
    expect(k.use).toBe('Enter');
    expect(k.torch).toBe(''); // explicitly unbound stays unbound
    expect(G.keyConflicts(k)).toEqual([]);
    // a duplicate whose default is taken is left unbound rather than conflicting
    const k2 = G.validateKeys({ fwd: 'KeyS', back: 'KeyS' });
    expect(k2.back).toBe('');
    expect(G.keyConflicts({ a: 'KeyA', b: 'KeyA' })).toEqual([{ code: 'KeyA', actions: ['a', 'b'] }]);
  });
});

describe('settings: migration', () => {
  it('v0 drafts: boolean reduceMotion, 0..100 volumes, mouseSens and bindings', () => {
    const { G } = load();
    const m = G.migrateSettings({ reduceMotion: true, volMaster: 80, mouseSens: 1.5, bindings: { jump: 'Space' } });
    expect(m.v).toBe(G.SETTINGS_V);
    const s = G.validateSettings({ reduceMotion: false, volMaster: 80, mouseSens: 1.5, bindings: { jump: 'Space' } });
    expect(s).toMatchObject({ reduceMotion: 'off', volMaster: 0.8, sens: 1.5 });
    expect(s.keys.jump).toBe('Space');
    expect(m.reduceMotion).toBe('on');
  });
  it('loads, validates and migrates what is stored; a corrupt store falls back to defaults', () => {
    const a = load({ 'dungeon-deception-settings': JSON.stringify({ volSfx: 50, difficulty: 'story' }) }).G;
    expect(a.getSetting('volSfx')).toBe(0.5);
    expect(a.getSetting('difficulty')).toBe('story');
    const b = load({ 'dungeon-deception-settings': '{not json' }).G;
    expect(b.getSetting('difficulty')).toBe('normal');
  });
});

describe('settings: get/set/listeners/persistence', () => {
  it('setSetting validates, persists and notifies', () => {
    const { G, localStorage } = load();
    const seen = [];
    const off = G.onSetting('fov', (v, k) => seen.push([k, v]));
    G.onSetting('*', (v, k) => seen.push(['*', k]));
    expect(G.setSetting('fov', 75)).toBe(true);
    expect(G.setSetting('fov', 'wide')).toBe(false);
    expect(G.setSetting('nope', 1)).toBe(false);
    expect(G.getSetting('fov')).toBe(75);
    expect(seen).toEqual([
      ['fov', 75],
      ['*', 'fov'],
    ]);
    off();
    G.setSetting('fov', 80);
    expect(seen.length).toBe(3);
    expect(JSON.parse(localStorage.m.get(G.SETTINGS_KEY))).toMatchObject({ v: 1, fov: 80 });
    G.resetSettings(['fov']);
    expect(G.getSetting('fov')).toBe(62);
  });
  it('getSetting returns a copy of the key map', () => {
    const { G } = load();
    G.getSetting('keys').fwd = 'KeyZ';
    expect(G.getSetting('keys').fwd).toBe('KeyW');
  });
});

describe('settings: key remapping', () => {
  it('translates bound keys to their default code, frees the old one, and swaps on conflict', () => {
    const { G } = load();
    expect(G.kcodeOf('KeyW')).toBe('KeyW');
    expect(G.bindKey('jump', 'KeyJ')).toBe('');
    expect(G.kcodeOf('KeyJ')).toBe('ShiftLeft');
    expect(G.kcodeOf('ShiftLeft')).toBe('Unbound:ShiftLeft');
    expect(G.kcodeOf('ShiftRight')).toBe('ShiftRight'); // fixed alternates are untouched
    // KeyT (torch) onto spell1: torch takes spell1's old key
    expect(G.bindKey('spell1', 'KeyT')).toBe('torch');
    expect(G.getSetting('keys').torch).toBe('KeyZ');
    expect(G.kcodeOf('KeyT')).toBe('KeyZ');
    expect(G.kcodeOf('KeyZ')).toBe('KeyT');
    expect(G.boundKeyLabel('KeyZ', 'Z')).toBe('T');
    expect(G.keyConflicts(G.getSetting('keys'))).toEqual([]);
    expect(G.bindKey('jump', 'Escape')).toBeNull();
    expect(G.bindKey('jump', 'Digit3')).toBeNull();
  });
});

describe('difficulty multipliers', () => {
  const { G } = load();
  it('damage taken: Story 0.6, Normal 1, Hard 1.3; monster health: Hard +15%', () => {
    expect(G.diffMul('story', 'taken')).toBe(0.6);
    expect(G.diffMul('normal', 'taken')).toBe(1);
    expect(G.diffMul('hard', 'taken')).toBe(1.3);
    expect(G.diffMul('story', 'mhp')).toBe(1);
    expect(G.diffMul('normal', 'mhp')).toBe(1);
    expect(G.diffMul('hard', 'mhp')).toBe(1.15);
    expect(G.diffMul('bogus', 'taken')).toBe(1);
  });
  it("the run's difficulty (P.diff) wins over the setting", () => {
    G.setSetting('difficulty', 'hard');
    G.setP(null);
    expect(G.runDiff()).toBe('hard');
    expect(G.diffTaken()).toBe(1.3);
    G.setP({ diff: 'story' });
    expect(G.runDiff()).toBe('story');
    expect(G.diffTaken()).toBe(0.6);
    expect(G.diffMonHp()).toBe(1);
    G.setP({ diff: 'weird' });
    expect(G.runDiff()).toBe('hard');
  });
});

describe('quality caps', () => {
  const { G } = load();
  it('caps the pixel ratio per level', () => {
    expect(G.qualityCap('auto', 2)).toBe(1.6);
    expect(G.qualityCap('high', 3)).toBe(2);
    expect(G.qualityCap('medium', 2)).toBe(1.25);
    expect(G.qualityCap('low', 2)).toBe(0.75);
    expect(G.qualityCap('high', 1)).toBe(1);
  });
});

describe('plain speech', () => {
  it('only when the setting is on; table first, word-level fallback for UI chrome', () => {
    const { G } = load();
    expect(G.plainText('Thou hast no health potions.')).toBe('Thou hast no health potions.');
    G.setSetting('plainSpeech', true);
    expect(G.plainText('Thou hast no health potions.')).toBe('You have no health potions.');
    expect(G.plainText('Thou lackest the mana for Wormhole: it costeth 45, and thou hast but 12.')).toBe(
      'Not enough mana for Wormhole: it costs 45, you have 12.',
    );
    expect(G.plainText('Pull the ruby lever (it lieth down)')).toBe('Pull the ruby lever (it is down)');
    // not in the table: toasts keep their voice, chrome gets the word-level pass
    expect(G.plainText('A hidden passage groaneth open!')).toBe('A hidden passage groaneth open!');
    expect(G.plainText('Strike with thy chosen attack', true)).toBe('Strike with your chosen attack');
    expect(G.plainify('Each torch burneth nigh on three minutes.')).toBe('Each torch burns about three minutes.');
    expect(G.plainify('Thou carriest no torches.')).toBe('You carry no torches.');
    expect(G.say('Thou art slain.', 'You died.')).toBe('You died.');
  });
  it('every table entry changes its text', () => {
    const { G } = load();
    for (const [a, p] of G.PLAIN_TABLE) {
      if (typeof a === 'string') expect(p).not.toBe(a);
      expect(p).not.toMatch(/\b(thou|thy|thee|hath|eth)\b/i);
    }
  });
});

describe('key names in text follow the key map', () => {
  it('leaves text alone with the default keys, rewrites Press X / with X / (X) after a remap', () => {
    const { G } = load();
    expect(G.keyText('Press T to kindle a torch.')).toBe('Press T to kindle a torch.');
    G.bindKey('torch', 'KeyJ');
    G.bindKey('jump', 'Space');
    G.bindKey('parry', 'KeyG');
    expect(G.keyText('Press T to kindle a torch.')).toBe('Press J to kindle a torch.');
    expect(G.keyText('Relight your torch with T.')).toBe('Relight your torch with J.');
    expect(G.keyText('Leap the gap (Shift).')).toBe('Leap the gap (Space).');
    expect(G.keyText('A new defence: Parry (Q).')).toBe('A new defence: Parry (G).');
    expect(G.plainText('Press T to kindle a torch.')).toBe('Press J to kindle a torch.');
    // letters that are not keys, and words, stay as they are
    expect(G.keyText('Labyrinth (I) and Press On')).toBe('Labyrinth (I) and Press On');
  });
});
