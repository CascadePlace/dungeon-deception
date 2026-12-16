/*@@MUSIC*/
/* ===== music: procedural minstrels (WebAudio only, own bus -> MG) ===== */
const MUS = {
  on: true,
  started: false,
  out: null,
  inp: null,
  lute: null,
  drone: null,
  ks: null,
  ksF: 220,
  nextT: 0,
  step: 0,
  sd: 0.4,
  cfg: null,
  key: '',
  boss: false,
  gainT: -1,
  prog: [0, 6, 3, 0],
  arp: null,
  mel: null,
  phrase: 0,
  forceBoss: false,
  err: 0,
};
const MUS_KEY = 'dungeon-deception-music',
  MUS_VOL = 0.15;
try {
  MUS.on = localStorage.getItem(MUS_KEY) !== '0';
} catch (e) {}
const MUS_MODES = { dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10] };
// diatonic progressions as scale degrees (0=i): Dorian i-VII-IV-i, Aeolian i-VII-VI-VII, Phrygian i-II-VII-i ...
const MUS_PROG = {
  dorian: [
    [0, 6, 3, 0],
    [0, 3, 0, 6],
    [0, 2, 3, 6],
  ],
  aeolian: [
    [0, 6, 5, 6],
    [0, 5, 2, 6],
    [0, 3, 6, 0],
  ],
  phrygian: [
    [0, 1, 6, 0],
    [0, 1, 0, 6],
    [0, 5, 1, 0],
  ],
};
// per level: root (MIDI, all on A/D/E so they sit with the ambient 55 Hz hum), mode, tempo
const MUS_LV = [
  { r: 50, m: 'dorian', bpm: 72 },
  { r: 45, m: 'aeolian', bpm: 76 },
  { r: 52, m: 'phrygian', bpm: 68 },
  { r: 50, m: 'aeolian', bpm: 80 },
  { r: 45, m: 'dorian', bpm: 74 },
  { r: 52, m: 'aeolian', bpm: 70 },
  { r: 45, m: 'phrygian', bpm: 82 },
  { r: 50, m: 'phrygian', bpm: 78 },
];
// lute arpeggios: index into chord tones [bass,root,3rd,5th,oct,10th], -1 rest
const MUS_ARP = [
  [0, 2, 3, 4, 5, 4, 3, 2],
  [0, 3, 2, 4, 3, 5, 4, 3],
  [0, -1, 3, -1, 4, -1, 3, -1],
  [0, 2, 4, 3, 5, 3, 4, 2],
  [0, 3, 4, -1, 5, 4, 3, -1],
];
// recorder motifs: [step, degree above chord root, length in steps]
const MUS_MOT = [
  [
    [0, 4, 2],
    [2, 3, 1],
    [3, 2, 1],
    [4, 0, 4],
  ],
  [
    [0, 0, 2],
    [2, 1, 1],
    [3, 2, 1],
    [4, 4, 4],
  ],
  [
    [0, 2, 3],
    [3, 1, 1],
    [4, 0, 2],
    [6, -1, 2],
  ],
  [
    [0, 4, 1],
    [1, 5, 1],
    [2, 4, 2],
    [4, 2, 2],
    [6, 0, 2],
  ],
  [
    [0, 7, 4],
    [4, 6, 1],
    [5, 4, 1],
    [6, 2, 2],
  ],
  [
    [2, 0, 1],
    [3, 2, 1],
    [4, 4, 3],
    [7, 3, 1],
  ],
  [
    [0, 2, 2],
    [2, 4, 2],
    [4, 3, 1],
    [5, 2, 1],
    [6, 1, 2],
  ],
];
const musF = (m) => 440 * Math.pow(2, (m - 69) / 12);
function musDeg(cf, d) {
  const M = MUS_MODES[cf.m],
    o = Math.floor(d / 7);
  return cf.r + 12 * o + M[d - o * 7];
}
function musCfg() {
  const c = MUS_LV[(li || 0) % MUS_LV.length],
    dark = !!(def && def.dark);
  return {
    r: c.r,
    m: dark ? 'phrygian' : c.m,
    bpm: c.bpm - (dark ? 6 : 0) + Math.floor((li || 0) / MUS_LV.length) * 4,
    dark,
  };
}
function musBossOn() {
  if (MUS.forceBoss) return true;
  try {
    if (boss && !boss.dead && boss.state === 'fight') return true;
    for (const m of monsters) if (m.boss && !m.dead && m.state === 'fight') return true;
    return !!(boss && !boss.dead && boss.state === 'chase' && map && inBossRoom());
  } catch (e) {
    return false;
  }
}
function musBuild() {
  // bus: inp -> out (dry) + two cross-fed lowpassed delays (cheap reverb) -> out -> MG
  const o = (MUS.out = AC.createGain());
  o.gain.value = 0.0001;
  o.connect(MUSB || MG);
  const i = (MUS.inp = AC.createGain());
  i.connect(o);
  const wet = AC.createGain();
  wet.gain.value = 0.42;
  wet.connect(o);
  const d1 = AC.createDelay(1),
    d2 = AC.createDelay(1),
    f1 = AC.createBiquadFilter(),
    f2 = AC.createBiquadFilter(),
    g1 = AC.createGain(),
    g2 = AC.createGain();
  d1.delayTime.value = 0.31;
  d2.delayTime.value = 0.47;
  f1.type = f2.type = 'lowpass';
  f1.frequency.value = 1900;
  f2.frequency.value = 1500;
  g1.gain.value = g2.gain.value = 0.4;
  i.connect(d1);
  i.connect(d2);
  d1.connect(f1);
  f1.connect(g1);
  g1.connect(d2);
  g1.connect(wet);
  d2.connect(f2);
  f2.connect(g2);
  g2.connect(d1);
  g2.connect(wet);
  const l = (MUS.lute = AC.createBiquadFilter());
  l.type = 'lowpass';
  l.frequency.value = 2600;
  l.connect(i);
  // Karplus-Strong pluck rendered once at ~220 Hz, replayed at other pitches via playbackRate
  const sr = AC.sampleRate,
    N = Math.round(sr / 220),
    len = Math.floor(sr * 2.6),
    b = AC.createBuffer(1, len, sr),
    d = b.getChannelData(0);
  let mean = 0;
  for (let k = 0; k < N; k++) {
    d[k] = Math.random() * 2 - 1;
    mean += d[k];
  }
  mean /= N;
  for (let k = 0; k < N; k++) d[k] -= mean;
  for (let k = 1; k < N; k++) d[k] = (d[k] + d[k - 1]) * 0.5;
  for (let k = N; k < len; k++) d[k] = 0.4985 * (d[k - N] + (k - N - 1 >= 0 ? d[k - N - 1] : d[k - N]));
  let pk = 0;
  for (let k = 0; k < len; k++) pk = Math.max(pk, Math.abs(d[k]));
  const fade = Math.floor(sr * 0.25);
  for (let k = 0; k < len; k++) d[k] = (d[k] / (pk || 1)) * (k > len - fade ? (len - k) / fade : 1);
  MUS.ks = b;
  MUS.ksF = sr / (N + 0.5);
}
function musDrone(r) {
  const t = AC.currentTime,
    f = AC.createBiquadFilter(),
    g = AC.createGain(),
    sg = AC.createGain(),
    lfo = AC.createOscillator(),
    lg = AC.createGain(),
    o = [],
    offs = [-12, -12, -5, -5];
  f.type = 'lowpass';
  f.frequency.value = 420;
  f.Q.value = 1.6;
  lfo.frequency.value = 0.11;
  lg.gain.value = 110;
  lfo.connect(lg);
  lg.connect(f.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 3);
  offs.forEach((m, k) => {
    const x = AC.createOscillator();
    x.type = 'sawtooth';
    x.frequency.value = musF(r + m);
    x.detune.value = [-6, 5, -4, 7][k];
    x.connect(f);
    o.push(x);
  });
  const sub = AC.createOscillator();
  sub.type = 'sine';
  sub.frequency.value = musF(r - 24);
  sg.gain.value = 0;
  sub.connect(sg);
  sg.connect(MUS.out);
  f.connect(g);
  g.connect(MUS.inp);
  o.forEach((x) => x.start(t));
  sub.start(t);
  lfo.start(t);
  return { o, offs, sub, lfo, f, g, sg };
}
function musRetune(r, t) {
  const d = MUS.drone;
  if (!d) return;
  d.o.forEach((x, k) => x.frequency.setTargetAtTime(musF(r + d.offs[k]), t, 0.6));
  d.sub.frequency.setTargetAtTime(musF(r - 24), t, 0.6);
}
function musIntensity(B, t) {
  const d = MUS.drone;
  if (!d) return;
  d.g.gain.setTargetAtTime(B ? 0.3 : 0.18, t, 0.8);
  d.f.frequency.setTargetAtTime(B ? 760 : 420, t, 0.8);
  d.sg.gain.setTargetAtTime(B ? 0.22 : 0, t, 0.8);
}
function musStart() {
  if (MUS.started || !AC) return;
  if (!MUS.out) musBuild();
  MUS.started = true;
  const t = AC.currentTime;
  MUS.cfg = musCfg();
  MUS.key = MUS.cfg.r + MUS.cfg.m;
  MUS.boss = false;
  MUS.drone = musDrone(MUS.cfg.r);
  MUS.step = 0;
  MUS.phrase = -1;
  MUS.nextT = t + 0.15;
  MUS.gainT = -1;
}
function musStop() {
  if (!MUS.started) return;
  MUS.started = false;
  const t = AC.currentTime;
  MUS.out.gain.cancelScheduledValues(t);
  MUS.out.gain.setTargetAtTime(0.0001, t, 0.2);
  MUS.gainT = 0;
  const d = MUS.drone;
  MUS.drone = null;
  MUS.mel = null;
  if (d) {
    [...d.o, d.sub, d.lfo].forEach((x) => {
      try {
        x.stop(t + 1.5);
      } catch (e) {}
    });
  }
}
function musPluck(t, midi, v, dur) {
  dur = dur || 1.8;
  const s = AC.createBufferSource(),
    g = AC.createGain();
  s.buffer = MUS.ks;
  s.playbackRate.value = musF(midi) / MUS.ksF;
  g.gain.setValueAtTime(v, t);
  g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.09);
  s.connect(g);
  g.connect(MUS.lute);
  s.start(t);
  s.stop(t + dur);
}
function musFlute(t, midi, dur, v) {
  const f = musF(midi),
    o = AC.createOscillator(),
    o2 = AC.createOscillator(),
    lf = AC.createOscillator(),
    lg = AC.createGain(),
    g = AC.createGain(),
    g2 = AC.createGain(),
    e = t + dur;
  o.type = 'sine';
  o.frequency.value = f;
  o2.type = 'triangle';
  o2.frequency.value = f * 2;
  g2.gain.value = 0.1;
  lf.frequency.value = 5 + Math.random() * 0.6;
  lg.gain.setValueAtTime(0, t);
  lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.45, dur * 0.6));
  lf.connect(lg);
  lg.connect(o.frequency);
  lg.connect(o2.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.07);
  g.gain.linearRampToValueAtTime(v * 0.75, Math.max(t + 0.1, e - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0001, e + 0.18);
  o.connect(g);
  o2.connect(g2);
  g2.connect(g);
  g.connect(MUS.inp);
  const s = AC.createBufferSource(),
    bf = AC.createBiquadFilter(),
    bg = AC.createGain();
  s.buffer = NB;
  bf.type = 'bandpass';
  bf.frequency.value = Math.min(9000, f * 2.5);
  bf.Q.value = 2; // breathy chiff
  bg.gain.setValueAtTime(v * 0.5, t);
  bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  s.connect(bf);
  bf.connect(bg);
  bg.connect(MUS.inp);
  [o, o2, lf].forEach((x) => {
    x.start(t);
    x.stop(e + 0.25);
  });
  s.start(t, Math.random());
  s.stop(t + 0.1);
}
function musDrum(t, v, low) {
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(low ? 80 : 112, t);
  o.frequency.exponentialRampToValueAtTime(low ? 42 : 58, t + 0.18);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(g);
  g.connect(MUS.out);
  o.start(t);
  o.stop(t + 0.45);
  const s = AC.createBufferSource(),
    f = AC.createBiquadFilter(),
    h = AC.createGain();
  s.buffer = NB;
  f.type = 'bandpass';
  f.frequency.value = low ? 240 : 480;
  f.Q.value = 1.3;
  h.gain.setValueAtTime(v * 0.45, t);
  h.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  s.connect(f);
  f.connect(h);
  h.connect(MUS.inp);
  s.start(t, Math.random());
  s.stop(t + 0.1);
}
function musMelody(cf, prog) {
  const n = MUS_MOT.length,
    a = (Math.random() * n) | 0,
    b = (a + 1 + ((Math.random() * (n - 1)) | 0)) % n,
    mel = [];
  for (let k = 0; k < 3; k++) {
    const c = prog[k],
      cc = c > 3 ? c - 7 : c;
    mel.push(MUS_MOT[k < 2 ? a : b].map((e) => [e[0], musDeg(cf, cc + e[1]) + 12, e[2]]));
  }
  const c = prog[3],
    cc = c > 3 ? c - 7 : c;
  mel.push([[0, musDeg(cf, cc) + 12, 6]]);
  return mel;
}
function musBar(t, bar) {
  const cf = musCfg(),
    key = cf.r + cf.m,
    B = musBossOn();
  if (key !== MUS.key) {
    MUS.key = key;
    musRetune(cf.r, t);
    if (bar % 4) {
      MUS.step = 0;
      bar = 0;
    }
  } // new level: start a fresh phrase in the new key
  if (B !== MUS.boss) {
    MUS.boss = B;
    musIntensity(B, t);
    if (B) MUS.mel = null;
  }
  MUS.cfg = cf;
  MUS.sd = 60 / (cf.bpm * (B ? 1.32 : 1)) / 2;
  if (bar % 4 === 0) {
    const ph = (MUS.phrase = (MUS.phrase + 1) % 1e6),
      P_ = MUS_PROG[cf.m];
    MUS.prog = P_[((li || 0) + (ph % 4 === 3 ? 1 : 0)) % P_.length];
    MUS.arp = cf.dark && Math.random() < 0.5 ? MUS_ARP[2] : MUS_ARP[(Math.random() * MUS_ARP.length) | 0];
    const sec = ph % 4;
    MUS.mel = !B && (sec === 2 || (sec === 1 && !cf.dark)) ? musMelody(cf, MUS.prog) : null;
  }
  MUS.chord = MUS.prog[bar % 4];
}
function musStep(t) {
  let s = MUS.step % 8,
    bar = MUS.step >> 3;
  if (s === 0) {
    musBar(t, bar);
    s = MUS.step % 8;
    bar = MUS.step >> 3;
  }
  const cf = MUS.cfg,
    B = MUS.boss,
    c = MUS.chord,
    cc = c > 3 ? c - 7 : c,
    bi = bar % 4,
    sec = MUS.phrase % 4,
    hum = () => t + Math.random() * 0.012;
  // lute: bass on the downbeat (and mid-bar in a fight) + arpeggio over the chord
  if (s === 0 || (B && s === 4)) musPluck(t, musDeg(cf, cc - 7) - (B ? 12 : 0), 0.42, 2.2);
  const ix = MUS.arp[s];
  if (ix >= 0) {
    const tones = [cc - 7, cc, cc + 2, cc + 4, cc + 7, cc + 9];
    musPluck(hum(), musDeg(cf, tones[ix]) - (B && ix > 2 ? 12 : 0), (s === 0 ? 0.36 : 0.24) + Math.random() * 0.08);
  }
  // harp answers high up in the last phrase of each cycle
  if (!B && sec === 3 && (s === 2 || s === 6) && Math.random() < 0.6)
    musPluck(hum(), musDeg(cf, cc + [0, 2, 4, 7][(Math.random() * 4) | 0]) + 12, 0.16, 1.6);
  // frame drum: slow heartbeat, pounding in a warden fight
  const dv = B
    ? [0.75, 0.38, 0.5, 0.22, 0.7, 0.36, 0.5, 0.3][s]
    : cf.dark
      ? bar % 2
        ? 0
        : [0.5, 0.28, 0, 0, 0, 0, 0, 0][s]
      : [0.5, 0.28, 0, 0, sec > 1 ? 0.28 : 0, 0, 0, 0][s];
  if (dv) musDrum(t, dv, s === 0 || s === 4);
  // recorder
  if (MUS.mel) {
    const L = MUS.mel[bi];
    if (L) for (const e of L) if (e[0] === s) musFlute(t, e[1], e[2] * MUS.sd * 0.92, 0.2);
  }
}
function musTick() {
  if (!AC || AC.state !== 'running') return;
  if (!MUS.on) {
    musStop();
    return;
  }
  if (!MUS.started) musStart();
  const now = AC.currentTime,
    tg = MUS_VOL * (modal === 'title' || modal === 'endc' ? 0.45 : 1) * (MUS.boss ? 1.15 : 1);
  if (Math.abs(tg - MUS.gainT) > 1e-4) {
    MUS.gainT = tg;
    MUS.out.gain.cancelScheduledValues(now);
    MUS.out.gain.setTargetAtTime(tg, now, 0.7);
  }
  if (MUS.nextT < now) MUS.nextT = now + 0.05; // tab was asleep: skip what was missed instead of piling notes up
  const ahead = document.hidden ? 1.6 : 0.3; // background tabs throttle timers to ~1 s
  while (MUS.nextT < now + ahead) {
    musStep(MUS.nextT);
    MUS.nextT += MUS.sd;
    MUS.step++;
  }
}
function musLoop() {
  setTimeout(musLoop, 100);
  try {
    musTick();
  } catch (e) {
    if (!MUS.err) {
      MUS.err = 1;
      console.error(e);
    }
  }
}
function musToggle() {
  MUS.on = !MUS.on;
  try {
    localStorage.setItem(MUS_KEY, MUS.on ? '1' : '0');
  } catch (e) {}
  toast(MUS.on ? 'The minstrels play once more.' : 'The minstrels fall silent.');
  if (MUS.on) initAudio();
  try {
    musTick();
  } catch (e) {}
}
addEventListener('keydown', (e) => {
  if (kcode(e) !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  musToggle();
});
musLoop();
/* ===== end music ===== */
