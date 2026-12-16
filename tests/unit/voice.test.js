import { describe, it, expect } from 'vitest';
import { loadFragments } from '../helpers/sandbox.js';

// spoken text: the pure rules in 78-voice-core.js, and the voice settings in 03-settings.js
const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const G = loadFragments(['03-settings.js', '78-voice-core.js'], {
  prelude: 'let P = null;',
  globals: { localStorage: mem() },
  expose: [
    'VPRI',
    'vSpeechText',
    'vKeyLabel',
    'vDecode',
    'vNorm',
    'vChunks',
    'vqNew',
    'vqPush',
    'vqNext',
    'vqClear',
    'vWanted',
    'vRankVoices',
    'vPickVoice',
    'validateSettings',
    'settingsDefaults',
    'setSetting',
    'getSetting',
    'KEY_ACTIONS',
    'defaultKeys',
  ],
});
const { VPRI } = G;

describe('voice: speech text from HTML', () => {
  it('turns a Use prompt key cap into a spoken label', () => {
    expect(G.vSpeechText('<kbd>Enter</kbd>Pull the lever')).toBe('Enter: Pull the lever.');
  });
  it('says "press K to …" and keeps an existing verb', () => {
    expect(
      G.vSpeechText('<b>Goblin</b> spotted <span class="sep">·</span> <kbd>F</kbd>to flee <small>72%</small>'),
    ).toBe('Goblin spotted, press F to flee, 72%.');
    expect(G.vSpeechText('tap <kbd>Flee</kbd> to run')).toBe('tap Flee to run.');
  });
  it('reads a run of key caps as one list', () => {
    expect(G.vSpeechText('Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys')).toBe(
      'Move with W A S D or the arrow keys.',
    );
  });
  it('names punctuation and arrow keys', () => {
    expect(G.vKeyLabel('`')).toBe('backtick');
    expect(G.vKeyLabel('Esc')).toBe('Escape');
    expect(G.vKeyLabel('1–6')).toBe('1 to 6');
    expect(G.vKeyLabel('Up')).toBe('Up arrow');
    expect(G.vSpeechText('<kbd>/</kbd>Open the map')).toBe('slash: Open the map.');
  });
  it('strips tags, svg and entities, and ends every line as a sentence', () => {
    expect(G.vSpeechText('<h2>Satchel &amp; Skills</h2><p>Line one</p><svg><path d="M0"/></svg><p>Line two!</p>')).toBe(
      'Satchel & Skills. Line one. Line two!',
    );
    expect(G.vDecode('&#39;a&#x41;&nbsp;&bogus;')).toBe("'aA &bogus;");
  });
  it('reads numbered options, fractions, multipliers and summary rows', () => {
    expect(G.vSpeechText('<button><span class="k">2</span>The amber sigil</button>')).toBe('2: The amber sigil.');
    expect(G.vSpeechText('A seal is kindled (1/2).')).toBe('A seal is kindled (1 of 2).');
    expect(G.vSpeechText('Slash ×3, +5 damage')).toBe('Slash times 3, plus 5 damage.');
    expect(
      G.vSpeechText(
        '<ul class="sum"><li><span>Time</span><b>1:23</b></li><li><span>Foes slain</span><b>4</b></li></ul>',
      ),
    ).toBe('Time: 1:23. Foes slain: 4.');
  });
  it('reads cursed-tablet rule lines as separate sentences', () => {
    const h =
      '<span class="ddrule">Rule: one tablet lies</span><span class="ddtab">The red sigil is false</span><span class="ddq">Which sigil openeth the way?</span>';
    expect(G.vSpeechText(h)).toBe('Rule: one tablet lies. The red sigil is false. Which sigil openeth the way?');
  });
  it('uses aria-label for empty buttons and drops empty text', () => {
    expect(G.vSpeechText('<button aria-label="Rune 3"></button>')).toBe('Rune 3.');
    expect(G.vSpeechText('<div> <span></span> </div>')).toBe('');
    expect(G.vSpeechText(null)).toBe('');
  });
});

describe('voice: chunks for Chrome’s 15-second limit', () => {
  it('keeps short text whole and joins short sentences', () => {
    expect(G.vChunks('One. Two. Three.', 160)).toEqual(['One. Two. Three.']);
  });
  it('splits at sentence ends, then commas, then words, never over the limit', () => {
    const s = 'A'.repeat(30) + '. ' + 'b '.repeat(60) + 'end, ' + 'c'.repeat(20) + '. Last one.';
    const c = G.vChunks(s, 50);
    expect(c.length).toBeGreaterThan(2);
    for (const p of c) expect(p.length).toBeLessThanOrEqual(50);
    expect(c.join(' ').replace(/\s+/g, ' ')).toBe(s.replace(/\s+/g, ' ').trim());
  });
  it('is empty for empty text', () => expect(G.vChunks('  ', 100)).toEqual([]));
});

describe('voice: the queue', () => {
  const push = (Q, text, o, t) => G.vqPush(Q, Object.assign({ text }, o), t || 0);
  it('queues by priority and speaks the highest first', () => {
    const Q = G.vqNew();
    push(Q, 'ambient line', { pri: VPRI.ambient, chan: 'hint' });
    push(Q, 'event line', { pri: VPRI.event, chan: 'toast' });
    push(Q, 'card line', { pri: VPRI.modal, chan: 'modal' });
    expect(Q.q.map((x) => x.text)).toEqual(['card line', 'event line', 'ambient line']);
    expect(G.vqNext(Q).text).toBe('card line');
  });
  it('urgent lines interrupt lower ones and drop stale prompts; equal ones wait', () => {
    const Q = G.vqNew();
    push(Q, 'a toast', { pri: VPRI.event, chan: 'toast' });
    G.vqNext(Q);
    push(Q, 'walk prompt', { pri: VPRI.ambient, chan: 'hint' });
    expect(push(Q, 'another toast', { pri: VPRI.event, chan: 'toast' })).toBe('queue');
    expect(push(Q, 'Health critical', { pri: VPRI.urgent, chan: 'hp' })).toBe('interrupt');
    expect(Q.q[0].text).toBe('Health critical');
    expect(Q.q.some((x) => x.text === 'walk prompt')).toBe(false);
    expect(Q.q.some((x) => x.text === 'another toast')).toBe(true);
  });
  it('an event never interrupts a card', () => {
    const Q = G.vqNew();
    push(Q, 'card text', { pri: VPRI.modal, chan: 'modal' });
    G.vqNext(Q);
    expect(push(Q, 'a toast', { pri: VPRI.event, chan: 'toast' })).toBe('queue');
  });
  it('replace channels: the newest line wins and cuts its own channel', () => {
    const Q = G.vqNew();
    push(Q, 'Settings button', { pri: VPRI.modal, chan: 'focus', replace: true, dedupe: 0 });
    G.vqNext(Q);
    expect(push(Q, 'Back button', { pri: VPRI.modal, chan: 'focus', replace: true, dedupe: 0 })).toBe('interrupt');
    push(Q, 'Reset button', { pri: VPRI.modal, chan: 'focus', replace: true, dedupe: 0 });
    expect(Q.q.filter((x) => x.chan === 'focus').map((x) => x.text)).toEqual(['Reset button']);
  });
  it('dedupes repeats (speaking, waiting, or said within the window) and lines inside longer ones', () => {
    const Q = G.vqNew();
    expect(push(Q, 'A hidden passage opens!', { chan: 'toast' }, 0)).toBe('queue');
    expect(push(Q, 'a hidden passage opens', { chan: 'toast' }, 100)).toBe('drop');
    G.vqNext(Q);
    G.vqNext(Q);
    expect(push(Q, 'A hidden passage opens!', { chan: 'toast', dedupe: 5000 }, 4000)).toBe('drop');
    expect(push(Q, 'A hidden passage opens!', { chan: 'toast', dedupe: 5000 }, 6000)).toBe('queue');
    // a boss banner, then its toast: the toast is already said
    const B = G.vqNew();
    push(B, 'Krell. Phase two: the illusions. He splits.', { pri: VPRI.urgent, chan: 'banner' }, 0);
    expect(push(B, 'Phase two: the illusions.', { chan: 'toast' }, 10)).toBe('drop');
    // but not on part-words
    expect(push(B, 'two', { chan: 'toast' }, 20)).toBe('drop');
    expect(push(B, 'tw', { chan: 'toast' }, 30)).toBe('queue');
  });
  it('a longer line supersedes waiting lines it contains', () => {
    const Q = G.vqNew();
    push(Q, 'busy', { pri: VPRI.modal, chan: 'modal' });
    G.vqNext(Q);
    push(Q, 'The seal is lit', { chan: 'toast' }, 1);
    push(Q, 'Well done. The seal is lit (1 of 2).', { chan: 'banner' }, 2);
    expect(Q.q.map((x) => x.text)).toEqual(['Well done. The seal is lit (1 of 2).']);
  });
  it('rate-limits noisy channels: one line per gap, a newer one replaces a waiting one', () => {
    const Q = G.vqNew();
    push(Q, 'busy', { pri: VPRI.modal, chan: 'modal' });
    G.vqNext(Q);
    const h = { pri: VPRI.ambient, chan: 'hint', gap: 1500 };
    expect(push(Q, 'Enter: Pull the lever', h, 0)).toBe('queue');
    expect(push(Q, 'Enter: Open the chest', h, 300)).toBe('queue');
    expect(Q.q.map((x) => x.text)).toEqual(['Enter: Open the chest']);
    G.vqNext(Q); // speaks it
    expect(push(Q, 'Enter: Read the tablet', h, 600)).toBe('drop');
    expect(push(Q, 'Enter: Read the tablet', h, 2200)).toBe('queue');
  });
  it('force (repeat key, Test voice) skips dedupe and cuts equal priority', () => {
    const Q = G.vqNew();
    push(Q, 'Last line', { pri: VPRI.urgent, chan: 'hp' });
    G.vqNext(Q);
    expect(push(Q, 'Last line', { pri: VPRI.urgent, chan: 'repeat', force: true })).toBe('interrupt');
  });
  it('skips lines whose card has closed, caps the queue, clears by predicate', () => {
    const Q = G.vqNew();
    let open = false;
    push(Q, 'old card', { pri: VPRI.modal, chan: 'modal', valid: () => open });
    push(Q, 'toast one', { chan: 'toast' });
    expect(G.vqNext(Q).text).toBe('toast one');
    for (let i = 0; i < 20; i++) push(Q, 'line ' + 'abcdefghijklmnopqrstu'[i], { pri: i % 2 ? 1 : 2, chan: 'c' + i });
    expect(Q.q.length).toBe(8);
    expect(Q.q.every((x) => x.pri === 2)).toBe(true);
    G.vqClear(Q, (x) => x.chan === 'c0');
    expect(Q.q.some((x) => x.chan === 'c0')).toBe(false);
    expect(G.vqPush(Q, { text: ' ,. ' }, 0)).toBe('drop');
  });
});

describe('voice: what to read', () => {
  const it2 = (o) => Object.assign({ text: 'x', pri: VPRI.event, chan: 'toast' }, o);
  it("'important' reads cards and flagged lines only", () => {
    expect(G.vWanted('important', it2({}))).toBe(false);
    expect(G.vWanted('important', it2({ imp: true }))).toBe(true);
    expect(G.vWanted('important', it2({ pri: VPRI.urgent }))).toBe(true);
  });
  it("menu focus is opt-in ('menus'); the pedlar's wares also in 'all'", () => {
    expect(G.vWanted('all', it2({ chan: 'focus', pri: VPRI.modal }))).toBe(false);
    expect(G.vWanted('menus', it2({ chan: 'focus' }))).toBe(true);
    expect(G.vWanted('all', it2({ chan: 'focus', shopFocus: true }))).toBe(true);
    expect(G.vWanted('important', it2({ chan: 'focus', shopFocus: true }))).toBe(false);
    expect(G.vWanted('important', it2({ force: true }))).toBe(true);
  });
});

describe('voice: picking a voice', () => {
  const V = [
    { name: 'Deutsch', lang: 'de-DE' },
    { name: 'US English', lang: 'en-US', default: true },
    { name: 'Aussie', lang: 'en_AU', localService: true },
    { name: 'Français', lang: 'fr-FR' },
    { name: 'UK English', lang: 'en-GB' },
  ];
  it("prefers the player's language, then its dialects, then English", () => {
    expect(G.vRankVoices(V, 'en-AU').map((v) => v.name)).toEqual([
      'Aussie',
      'US English',
      'UK English',
      'Deutsch',
      'Français',
    ]);
    expect(
      G.vRankVoices(V, 'fr-CA')
        .map((v) => v.name)
        .slice(0, 2),
    ).toEqual(['Français', 'US English']);
  });
  it('uses the chosen voice by name, else the best ranked, else null', () => {
    expect(G.vPickVoice(V, 'Deutsch', 'en-AU').name).toBe('Deutsch');
    expect(G.vPickVoice(V, 'Gone voice', 'en-GB').name).toBe('UK English');
    expect(G.vPickVoice([], '', 'en')).toBe(null);
  });
});

describe('voice: settings', () => {
  it('has safe defaults (off)', () => {
    expect(G.settingsDefaults()).toMatchObject({
      voiceOn: false,
      voiceName: '',
      voiceRate: 1,
      voicePitch: 1,
      voiceVol: 1,
      voiceWhat: 'all',
      voiceStyle: 'flavour',
    });
  });
  it('validates and clamps', () => {
    const s = G.validateSettings({
      v: 1,
      voiceOn: 'true',
      voiceName: '  Aussie ',
      voiceRate: 9,
      voicePitch: 0,
      voiceVol: '0.4',
      voiceWhat: 'everything',
      voiceStyle: 'plain',
    });
    expect(s).toMatchObject({ voiceOn: true, voiceName: 'Aussie', voiceRate: 1.6, voicePitch: 0.5, voiceVol: 0.4 });
    expect(s.voiceWhat).toBe('all');
    expect(s.voiceStyle).toBe('plain');
    expect(G.validateSettings({ voiceName: 7, voiceOn: 'maybe' })).toMatchObject({ voiceName: '', voiceOn: false });
    expect(G.validateSettings({ voiceName: 'x'.repeat(500) }).voiceName.length).toBe(200);
  });
  it('setSetting rejects bad values and keeps the old one', () => {
    expect(G.setSetting('voiceWhat', 'menus')).toBe(true);
    expect(G.setSetting('voiceWhat', 'loud')).toBe(false);
    expect(G.getSetting('voiceWhat')).toBe('menus');
    expect(G.setSetting('voiceRate', 0.1)).toBe(true);
    expect(G.getSetting('voiceRate')).toBe(0.6);
  });
  it('adds remappable keys for repeat, stop and on/off', () => {
    const k = G.defaultKeys();
    expect([k.voiceRepeat, k.voiceStop, k.voiceToggle]).toEqual(['KeyL', 'KeyK', 'KeyN']);
    expect(new Set(Object.values(k)).size).toBe(Object.keys(k).length);
  });
});
