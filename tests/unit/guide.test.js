import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// encounter setting and the stored guide memory (63-encounters.js)
const G = loadFragments(['00-util.js', '03-settings.js', '63-encounters.js'], {
  globals: {
    localStorage: { getItem: () => '{"foes":{"type:goblin":1},"log":["tip:move",3,"tip:move"]}', setItem() {} },
    addEventListener: () => {},
    document: { getElementById: () => ({}), body: { classList: { contains: () => false } } },
  },
  expose: ['encounterWantsCard', 'foeKeys', 'guideClean', 'guideFresh', 'guideMeta', 'keyName', 'encounterMode'],
});

describe('encounter cards', () => {
  const seen = { 'type:goblin': 1, 'elite:swift': 1 };
  it("'always' shows every card, 'off' none", () => {
    expect(G.encounterWantsCard('always', false, ['type:goblin'], seen)).toBe(true);
    expect(G.encounterWantsCard('off', true, ['boss:krell'], {})).toBe(false);
  });
  it("'smart' shows bosses and first meetings only", () => {
    expect(G.encounterWantsCard('smart', true, ['boss:krell'], { 'boss:krell': 1 })).toBe(true);
    expect(G.encounterWantsCard('smart', false, ['type:goblin'], seen)).toBe(false);
    expect(G.encounterWantsCard('smart', false, ['type:orc'], seen)).toBe(true);
    expect(G.encounterWantsCard('smart', false, ['type:goblin', 'elite:vampiric'], seen)).toBe(true);
    expect(G.encounterWantsCard('smart', false, ['type:goblin', 'elite:swift'], seen)).toBe(false);
  });
  it('keys a monster by type, elite and boss', () => {
    expect(G.foeKeys({ kind: 'goblin' })).toEqual(['type:goblin']);
    expect(G.foeKeys({ kind: 'goblin', type: 'shaman', elite: 'swift' })).toEqual(['type:shaman', 'elite:swift']);
    expect(G.foeKeys({ boss: true, kit: { id: 'grath' } })).toEqual(['boss:grath']);
  });
  it("defaults to 'smart' without the settings fragment", () => expect(G.encounterMode()).toBe('smart'));
});

describe('guide memory', () => {
  it('loads and cleans what was stored', () => {
    expect(G.guideMeta.foes).toEqual({ 'type:goblin': 1 });
    expect(G.guideMeta.log).toEqual(['tip:move']);
  });
  it('repairs junk', () => {
    for (const j of [null, 5, [], 'x']) expect(G.guideClean(j)).toEqual(G.guideFresh());
    expect(G.guideClean({ tips: { move: true, jump: 0 }, cards: [1], log: 'no' })).toEqual({
      ...G.guideFresh(),
      tips: { move: 1 },
    });
  });
  it('names keys in plain English', () => {
    expect(G.keyName('KeyF')).toBe('F');
    expect(G.keyName('ShiftLeft')).toBe('Left Shift');
    expect(G.keyName('ArrowUp')).toBe('Up');
    expect(G.keyName('Digit3')).toBe('3');
  });
});
