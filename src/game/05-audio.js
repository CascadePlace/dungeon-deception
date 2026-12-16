/* ---------- audio ---------- */
let AC = null,
  MG = null,
  SB = null, // sound-effects bus -> MG (settings: volSfx)
  MUSB = null, // music bus -> MG (settings: volMusic)
  NB = null;
const audioVol = (k) => (typeof getSetting === 'function' ? getSetting(k) : 1);
function initAudio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    MG = AC.createGain();
    MG.gain.value = 0.55 * audioVol('volMaster');
    MG.connect(AC.destination);
    SB = AC.createGain();
    SB.gain.value = audioVol('volSfx');
    SB.connect(MG);
    MUSB = AC.createGain();
    MUSB.gain.value = audioVol('volMusic');
    MUSB.connect(MG);
    const n = AC.sampleRate * 2;
    NB = AC.createBuffer(1, n, AC.sampleRate);
    const d = NB.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const o1 = AC.createOscillator(),
      o2 = AC.createOscillator(),
      f = AC.createBiquadFilter(),
      g = AC.createGain();
    o1.type = o2.type = 'sawtooth';
    o1.frequency.value = 55;
    o2.frequency.value = 55.6;
    f.type = 'lowpass';
    f.frequency.value = 160;
    g.gain.value = 0.045;
    o1.connect(f);
    o2.connect(f);
    f.connect(g);
    g.connect(SB);
    o1.start();
    o2.start();
  } catch (e) {
    AC = null;
  }
}
function tone(f, dur, type, vol, slide, delay) {
  if (!AC) return;
  const t = AC.currentTime + (delay || 0),
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.2), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(SB);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, q, type, sweep, delay) {
  if (!AC) return;
  const t = AC.currentTime + (delay || 0),
    s = AC.createBufferSource();
  s.buffer = NB;
  s.loop = true;
  const f = AC.createBiquadFilter();
  f.type = type || 'lowpass';
  f.frequency.setValueAtTime(freq || 1000, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  f.Q.value = q || 1;
  const g = AC.createGain();
  g.gain.setValueAtTime(Math.max(0.0002, vol || 0.2), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(SB);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}
const SFX = {
  drip: (v) => tone(1300 + Math.random() * 700, 0.16, 'sine', 0.1 * v, 520),
  swing: () => noise(0.22, 0.22, 500, 1.2, 'bandpass', 2800),
  hit: () => {
    noise(0.14, 0.45, 1100, 1, 'lowpass', 180);
    tone(150, 0.14, 'square', 0.1, 60);
  },
  hurt: () => {
    tone(230, 0.28, 'sawtooth', 0.14, 90);
    noise(0.16, 0.22, 800);
  },
  growl: (big) => {
    tone(big ? 68 : 130, 0.7, 'sawtooth', 0.11, big ? 48 : 88);
    tone(big ? 71 : 137, 0.7, 'square', 0.05, big ? 46 : 84);
  },
  lever: () => {
    noise(0.16, 0.35, 420);
    tone(95, 0.22, 'square', 0.12, 55, 0.07);
  },
  grind: () => {
    noise(2.2, 0.38, 240, 0.7, 'lowpass', 90);
    tone(48, 2, 'sawtooth', 0.06, 40);
  },
  coin: () => {
    tone(1320, 0.1, 'square', 0.05);
    tone(1760, 0.2, 'square', 0.05, 0, 0.07);
  },
  pick: () => tone(520, 0.14, 'triangle', 0.16, 800),
  level: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, 0, i * 0.11)),
  solve: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.55, 'sine', 0.13, 0, i * 0.14)),
  fail: () => tone(200, 0.45, 'sawtooth', 0.12, 80),
  rune: (i) => tone([330, 392, 440, 523, 587, 659][i % 6], 0.38, 'triangle', 0.18),
  slam: () => {
    noise(0.7, 0.6, 320, 1, 'lowpass', 50);
    tone(55, 0.6, 'sine', 0.4, 28);
  },
  parry: () => {
    tone(1900, 0.28, 'square', 0.07, 900);
    noise(0.12, 0.3, 4000, 2, 'highpass');
  },
  portal: () => {
    tone(220, 1.4, 'sine', 0.16, 880);
    tone(330, 1.4, 'sine', 0.1, 1320, 0.1);
  },
  die: () => tone(170, 1.4, 'sawtooth', 0.15, 38),
  step: () => noise(0.05, 0.05, 420),
  jump: () => noise(0.12, 0.08, 900, 1, 'lowpass', 300),
  crackle: (v) => noise(0.04, 0.07 * v, 2600, 1, 'highpass'),
  hexCast: () => {
    tone(160, 1.1, 'sine', 0.12, 520);
    tone(240, 1.1, 'triangle', 0.05, 780, 0.06);
    noise(1, 0.07, 1600, 4, 'bandpass', 3800);
  },
  hexTrap: () => {
    tone(85, 0.7, 'sawtooth', 0.15, 42);
    noise(0.5, 0.32, 700, 1, 'lowpass', 110);
    tone(700, 0.6, 'sine', 0.08, 350, 0.04);
  },
  hexBreak: () => {
    noise(0.3, 0.18, 3000, 1, 'highpass');
    tone(900, 0.25, 'triangle', 0.06, 1600);
  },
  throwK: () => noise(0.2, 0.2, 1600, 2, 'bandpass', 4200),
  thunk: () => {
    noise(0.08, 0.35, 500, 1, 'lowpass', 120);
    tone(190, 0.1, 'square', 0.06, 90);
  },
  whoosh: () => {
    noise(0.5, 0.3, 700, 0.8, 'lowpass', 2600);
    tone(90, 0.4, 'sawtooth', 0.05, 60);
  },
  sizzle: () => noise(0.25, 0.12, 3200, 1.5, 'highpass', 5000),
  gulp: () => {
    tone(330, 0.12, 'sine', 0.12, 180);
    tone(310, 0.12, 'sine', 0.1, 170, 0.17);
    tone(295, 0.12, 'sine', 0.08, 160, 0.34);
  },
};
