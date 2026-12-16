/* ---------- deception runtime: mimics, illusory walls, cursed riddle tablets, their tells, Codex hooks ---------- */
const DD_META_KEY = 'dungeon-deception-meta';
let ddMeta = null;
try {
  ddMeta = JSON.parse(localStorage.getItem(DD_META_KEY) || 'null');
} catch (e) {}
if (!ddMeta || typeof ddMeta !== 'object') ddMeta = { v: 1 };
if (!ddMeta.seen) ddMeta.seen = {};
if (!ddMeta.hints) ddMeta.hints = {};
function ddMetaSave() {
  try {
    localStorage.setItem(DD_META_KEY, JSON.stringify(ddMeta));
  } catch (e) {}
}
/* Codex hook. kind: 'mimic' | 'illusion' | 'liar'. ev: 'seen' (first sighting), 'unmasked' (sprung, revealed,
   walked through or solved), 'fooled' (the player fell for it). Stores the first time (ms) and a count per event in
   localStorage 'dungeon-deception-meta' as { seen: { mimic: { seen: t, seenN: n, unmasked: t, ... } } }.
   Returns true the first time that event happens for that kind. */
function noteSeen(kind, ev) {
  ev = ev || 'seen';
  const k = ddMeta.seen[kind] || (ddMeta.seen[kind] = {}),
    first = !k[ev];
  if (first) k[ev] = Date.now();
  k[ev + 'N'] = (k[ev + 'N'] || 0) + 1;
  ddMetaSave();
  if (typeof emitGame === 'function') emitGame('seen', { kind, ev }); // achievements (78-meta.js)
  return first;
}
const ddHasBurst = () => !!(P && Array.isArray(P.spells) && P.spells.includes('light'));
const DD_HINTS = {
  mimic: (what) =>
    `${what === 'bones' ? 'Those bones were' : 'That coffer was'} a mimic. Mimics breathe; look closely. ` +
    'Up close you may hear a faint heartbeat' +
    (ddHasBurst() ? ', and Light Burst (X) unmasks them.' : '.'),
  illusion: () =>
    'That wall was an illusion. Illusory walls shimmer faintly and let a draught through; look closely. ' +
    'A lit torch held near makes them flicker' +
    (ddHasBurst() ? ', and Light Burst (X) shows them plainly.' : '.'),
  liar: () => 'That tablet lied. Read the rule first, then test each answer against it: only one answer fits the rule.',
};
// a one-time plain-English hint, shown the first time ever the player is fooled by each kind of deception
function ddHint(kind, what) {
  if (ddMeta.hints[kind]) return false;
  ddMeta.hints[kind] = 1;
  ddMetaSave();
  const box = $('toasts'),
    d = document.createElement('div');
  d.className = 'toast ddhint';
  d.textContent = DD_HINTS[kind](what);
  box.appendChild(d);
  setTimeout(() => d.remove(), 9000);
  return true;
}

/* ----- sounds (through the shared tone/noise helpers and master bus) ----- */
const DD_SND = {
  heart: (v) => {
    tone(62, 0.13, 'sine', v, 42);
    tone(55, 0.16, 'sine', v * 0.7, 38, 0.19);
    noise(0.08, v * 0.25, 160, 1, 'lowpass', 0, 0);
  },
  shimmer: (v) => {
    const f = 830 + Math.random() * 60;
    tone(f, 1.6, 'sine', v);
    tone(f * 1.0595, 1.6, 'sine', v * 0.9, 0, 0.05); // a minor second: quietly wrong
    tone(f * 1.414, 1.1, 'sine', v * 0.35, 0, 0.2);
  },
  sting: () => {
    tone(330, 0.9, 'triangle', 0.09);
    tone(466.2, 0.9, 'triangle', 0.08, 0, 0.02); // tritone: the wrong interval
    tone(349.2, 0.6, 'sawtooth', 0.025, 0, 0.3);
  },
  spring: () => {
    noise(0.35, 0.3, 900, 1, 'lowpass', 200);
    tone(180, 0.35, 'sawtooth', 0.1, 70);
    tone(1900, 0.25, 'square', 0.03, 600, 0.05);
  },
  reveal: () => {
    tone(523, 0.7, 'sine', 0.07, 0);
    tone(554, 0.7, 'sine', 0.06, 0, 0.04);
    noise(0.6, 0.06, 3000, 3, 'bandpass', 6000);
  },
};

/* ----- per-level state (reset whenever a new world is built) ----- */
const DD = { world: null, mimics: [], ills: [], pulses: [], mats: [], hbT: 0, shT: 0 };
function ddLevel() {
  if (DD.world === world) return;
  DD.mats.forEach((m) => m.dispose());
  DD.world = world;
  DD.mimics = [];
  DD.ills = [];
  DD.pulses = [];
  DD.mats = [];
  DD.hbT = 0.5;
  DD.shT = 1;
}
const ddMat = (m) => (DD.mats.push(m), m);

/* ----- mimics ----- */
// s: the skeleton or secret record (s.mimic set by ddDecorateMap), it: its interactable, g: its model group
function mimicAdd(s, it, g, kind, chest) {
  ddLevel();
  const gl = new THREE.Sprite(
    ddMat(
      new THREE.SpriteMaterial({
        map: fxTex(),
        color: 0x7dffb4, // a cold green glint: nothing else in a torchlit dungeon is this colour
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    ),
  );
  gl.scale.set(0.2, 0.2, 1);
  if (kind === 'coffer') gl.position.set(0.16, 0.47, 0.31);
  else gl.position.set(0.06, 0.55, 0.18);
  g.add(gl);
  const m = {
    s,
    it,
    g,
    kind,
    chest,
    gl,
    ph: Math.random() * 6,
    twT: 2 + Math.random() * 3,
    tw: 0,
    glT: 1 + Math.random() * 3,
    sx: g.scale.x,
    sy: g.scale.y,
    ry: g.rotation.y,
    sprung: false,
    revealed: false,
    seen: false,
    mon: null,
    paid: false,
  };
  s.mm = m;
  DD.mimics.push(m);
  const base = it.label;
  it.label = () => (m.revealed ? 'Rouse the unmasked mimic' : base());
  return m;
}
function mimicSpring(s, it) {
  const m = s.mm;
  if (!m || m.sprung) return false;
  m.sprung = true;
  it.off = true;
  const fooled = !m.revealed,
    gx = m.g.position.x,
    gz = m.g.position.z;
  // stand up between the object and the player, on a free spot
  let x = gx,
    z = gz;
  if (m.kind === 'coffer') {
    const pi = props.findIndex((p) => Math.abs(p.x - gx) < 0.01 && Math.abs(p.z - gz) < 0.01);
    if (pi >= 0) props.splice(pi, 1);
  }
  for (let k = 0; k <= 10; k++) {
    const f = k / 10,
      tx = gx + (pl.pos.x - gx) * f * 0.6,
      tz = gz + (pl.pos.z - gz) * f * 0.6;
    if (!collides(tx, tz, 0.45)) {
      x = tx;
      z = tz;
      break;
    }
  }
  m.g.visible = false;
  const kind =
      li >= 5 && (typeof gRng === 'function' ? gRng('mimic', hostKey(m.s)) : Math.random)() < 0.5 ? 'orc' : 'goblin',
    mon = spawnMonster(kind, x, z, {});
  mon.name = m.kind === 'coffer' ? 'Coffer Mimic' : 'Bone Mimic';
  mon.mimic = true;
  mon.hp = mon.maxHp = Math.round(mon.hp * 1.25);
  mon.model.skin.color.lerp(new THREE.Color(0x6f9a72), 0.5);
  mon.state = 'fight';
  mon.cdT = fooled ? 0.9 : 1.6;
  if (!fooled) mon.stunT = 1.2;
  mon.alertT = 1.2;
  mon.hb.visible = true;
  mon.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
  m.mon = mon;
  const fy = floorAt(x, z);
  spawnSparks(x, fy + 0.6, z, 22, 0x7dffb4, 4.5);
  ddPulse(x, z, 0x7dffb4, 3.2);
  shake = Math.max(shake, 0.4);
  SFX.growl(kind === 'orc');
  DD_SND.spring();
  noteSeen('mimic', 'unmasked');
  if (fooled) {
    noteSeen('mimic', 'fooled');
    toast(`The ${m.kind === 'coffer' ? 'coffer' : 'heap of bones'} was a mimic! It springeth upon thee.`, 'bad');
    setTimeout(() => ddHint('mimic', m.kind), 1800);
  } else toast('The mimic waketh, still dazzled by the light.', 'bad');
  return true;
}
function mimicPay(m) {
  m.paid = true;
  const x = m.mon.x,
    z = m.mon.z;
  addGroundItem({ k: 'coins', a: Math.round((18 + Math.random() * 16) * (1 + li * 0.35)) }, x + 0.6, z);
  mimicHoard(m, x, z);
  toast('The mimic is slain. Its gullet spilleth gold.', 'gold');
}
// the slain mimic's hoard (also rebuilt by a checkpoint)
function mimicHoard(m, x, z) {
  const loot = m.s.loot;
  m.hx = x;
  m.hz = z;
  addI({
    x,
    z,
    r: 2.1,
    label: () => 'Search the mimic’s hoard',
    act() {
      this.off = true;
      m.hd = true;
      if (m.kind === 'bones') m.s.looted = true;
      openLoot('The mimic’s swallowed hoard', loot);
    },
  });
}
function mimicTick(m, dt, t, px, pz) {
  if (m.sprung) {
    if (!m.paid && m.mon && m.mon.dead) mimicPay(m);
    return Infinity;
  }
  const d = Math.hypot(m.g.position.x - px, m.g.position.z - pz);
  if (d > 40) return d;
  // breathing: a slow swell of the whole thing
  const b = Math.sin(t * 2.1 + m.ph);
  m.g.scale.set(m.sx * (1 - 0.012 * b), m.sy * (1 + 0.03 * b), m.sx * (1 - 0.012 * b));
  // twitch every few seconds
  m.twT -= dt;
  if (m.twT <= 0) {
    m.tw = 0.22;
    m.twT = 2.5 + Math.random() * 3.5;
  }
  if (m.tw > 0) m.tw -= dt;
  const tw = m.tw > 0 ? Math.sin(m.tw * 70) * (m.tw / 0.22) : 0;
  if (m.kind === 'coffer' && m.chest) m.chest.lid.rotation.x = -0.1 * Math.abs(tw);
  else m.g.rotation.y = m.ry + 0.05 * tw;
  // glint: a brief cold flash now and then; steady and bright once unmasked
  m.glT -= dt;
  if (m.glT <= 0) m.glT = 3 + Math.random() * 3;
  const gm = m.gl.material;
  if (m.revealed) {
    gm.opacity = 0.75 + 0.25 * Math.sin(t * 6);
    m.gl.scale.setScalar(0.5 + 0.08 * Math.sin(t * 6));
  } else {
    const f = m.glT < 0.35 ? Math.sin((m.glT / 0.35) * PI) : 0;
    gm.opacity = 0.55 * f;
    m.gl.scale.setScalar(0.14 + 0.12 * f);
  }
  if (!m.seen && d < 3 * TILE) {
    m.seen = true;
    noteSeen('mimic', 'seen');
  }
  return d;
}

/* ----- illusory walls ----- */
function ddIllusionAdd(s, mesh) {
  ddLevel();
  const mat = ddMat(wallMat.clone());
  mat.transparent = true;
  mat.opacity = 1;
  mesh.material = mat;
  const [dx, dy] = s.door,
    cx = dx * TILE + 2,
    cz = dy * TILE + 2,
    ox = -s.dir[0],
    oz = -s.dir[1],
    N = 9,
    pos = new Float32Array(N * 3),
    geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(
    geo,
    ddMat(
      new THREE.PointsMaterial({ color: 0xd8e4ee, size: 0.045, transparent: true, opacity: 0.4, depthWrite: false }),
    ),
  );
  pts.position.set(cx, 0, cz);
  pts.frustumCulled = false;
  world.add(pts);
  const motes = Array.from({ length: N }, () => ({
    t: Math.random(),
    y: 0.3 + Math.random() * 2.2,
    l: (Math.random() - 0.5) * 2.6,
  }));
  const rec = { s, mesh, mat, pts, pos, geo, motes, ox, oz, cx, cz, ghostT: 0, found: false, seen: false };
  s.ill = rec;
  DD.ills.push(rec);
  return rec;
}
function ddIllusionFound(rec) {
  rec.found = true;
  const s = rec.s;
  s.open = true;
  stats.secrets++;
  SFX.solve();
  gainXp(15 + li * 4);
  toast('Thou steppest through solid stone! The wall was but an illusion.', 'gold');
  noteSeen('illusion', 'unmasked');
  noteSeen('illusion', 'fooled');
  setTimeout(() => ddHint('illusion'), 1400);
}
function illusionTick(r, dt, t, px, pz) {
  r.mat.color.copy(wallMat.color);
  const fx = r.cx + r.ox * 2,
    fz = r.cz + r.oz * 2,
    d = Math.hypot(px - fx, pz - fz);
  if (!r.found && tl(px) === r.s.door[0] && tl(pz) === r.s.door[1]) ddIllusionFound(r);
  if (d > 44) return Infinity;
  // shimmer: a barely-there swell in brightness, slower than any torch flicker
  r.mat.color.multiplyScalar(1 + 0.05 * Math.sin(t * 1.7) * Math.sin(t * 0.61 + 1));
  let op = 1;
  if (r.found) op = 0.42 + 0.06 * Math.sin(t * 2);
  else if (r.ghostT > 0) {
    r.ghostT -= dt;
    op = 0.28 + 0.12 * Math.sin(t * 9);
    if (r.ghostT < 1) op = lerp(1, op, r.ghostT);
  } else if (pl.torchLit && d < 6.5) op = 0.72 + 0.28 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 4.1 + r.cx));
  r.mat.opacity = op;
  r.mat.depthWrite = op > 0.95;
  // draught: faint motes drifting out of the false face into the corridor
  if (!r.found) {
    for (let k = 0; k < r.motes.length; k++) {
      const o = r.motes[k];
      o.t += dt * 0.28;
      if (o.t > 1) {
        o.t = 0;
        o.y = 0.3 + Math.random() * 2.2;
        o.l = (Math.random() - 0.5) * 2.6;
      }
      const out = 2.02 + o.t * 1.6,
        lx = r.oz !== 0 ? o.l : 0,
        lz = r.ox !== 0 ? o.l : 0;
      r.pos[k * 3] = r.ox * out + lx + Math.sin(t * 1.3 + k) * 0.08;
      r.pos[k * 3 + 1] = o.y + o.t * 0.25;
      r.pos[k * 3 + 2] = r.oz * out + lz;
    }
    r.geo.attributes.position.needsUpdate = true;
    r.pts.material.opacity = 0.35 * (pl.torchLit || !def.dark ? 1 : 0.5);
  } else r.pts.visible = false;
  if (!r.seen && d < 2.5 * TILE) {
    r.seen = true;
    noteSeen('illusion', 'seen');
  }
  return r.found ? Infinity : d;
}

/* ----- Light Burst reveal (called from spaLbCast) ----- */
function ddPulse(x, z, color, maxR) {
  if (!world) return;
  const mesh = new THREE.Mesh(
    ringGeo,
    ddMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  mesh.rotation.x = -PI / 2;
  mesh.position.set(x, floorAt(x, z) + 0.09, z);
  mesh.scale.set(0.3, 0.3, 1);
  world.add(mesh);
  DD.pulses.push({ mesh, t: 0, maxR });
}
function ddLightBurst(ox, oz, R0) {
  ddLevel();
  const rr = (R0 || 7) * 1.7;
  let nm = 0,
    ni = 0;
  for (const m of DD.mimics) {
    if (m.sprung || m.revealed) continue;
    const x = m.g.position.x,
      z = m.g.position.z;
    if (Math.hypot(x - ox, z - oz) > rr) continue;
    m.revealed = true;
    nm++;
    const fy = floorAt(x, z);
    spawnSparks(x, fy + 0.6, z, 16, 0x7dffb4, 3);
    ddPulse(x, z, 0x7dffb4, 2.6);
    popup('Mimic!', x, fy + 1.3, z, 'bad');
    noteSeen('mimic', 'unmasked');
  }
  for (const r of DD.ills) {
    if (r.found) continue;
    const fx = r.cx + r.ox * 2,
      fz = r.cz + r.oz * 2;
    if (Math.hypot(fx - ox, fz - oz) > rr) continue;
    r.ghostT = 9;
    ni++;
    spawnSparks(fx, 1.4 + floorAt(fx, fz), fz, 14, 0xbfe8ff, 2.5);
    ddPulse(fx + r.ox * 0.6, fz + r.oz * 0.6, 0xbfe8ff, 2.4);
    popup('Illusion!', fx, floorAt(fx, fz) + 2, fz, 'good');
    noteSeen('illusion', 'unmasked');
  }
  if (nm || ni) {
    DD_SND.reveal();
    toast(
      nm && ni
        ? 'The light unmasketh a mimic and a false wall!'
        : nm
          ? `The light unmasketh ${nm > 1 ? 'mimics' : 'a mimic'}!`
          : 'The light maketh a wall waver: it is an illusion. Walk through it.',
      'gold',
    );
  }
  return { mimics: nm, illusions: ni };
}

/* ----- per-frame update (called from frame() while play is live) ----- */
function ddUpdate(dt, t) {
  if (!world || !map) return;
  ddLevel();
  const px = pl.pos.x,
    pz = pl.pos.z;
  let mD = Infinity,
    iD = Infinity;
  for (const m of DD.mimics) mD = Math.min(mD, mimicTick(m, dt, t, px, pz));
  for (const r of DD.ills) iD = Math.min(iD, illusionTick(r, dt, t, px, pz));
  for (let i = DD.pulses.length - 1; i >= 0; i--) {
    const p = DD.pulses[i];
    p.t += dt;
    const k = Math.min(1, p.t / 0.7),
      s = 0.3 + (p.maxR - 0.3) * (1 - Math.pow(1 - k, 3));
    p.mesh.scale.set(s, s, 1);
    p.mesh.material.opacity = 0.9 * (1 - k);
    if (k >= 1) {
      world.remove(p.mesh);
      DD.pulses.splice(i, 1);
    }
  }
  // heartbeat within about 3 tiles of a hidden mimic, louder as thou drawest near
  DD.hbT -= dt;
  if (mD < 3 * TILE && DD.hbT <= 0) {
    DD.hbT = 1.1;
    DD_SND.heart(0.035 + 0.09 * (1 - mD / (3 * TILE)));
  }
  // dissonant shimmer within about 2.5 tiles of an undiscovered illusory wall
  DD.shT -= dt;
  if (iD < 2.5 * TILE && DD.shT <= 0) {
    DD.shT = 2.8 + Math.random();
    DD_SND.shimmer(0.012 + 0.022 * (1 - iD / (2.5 * TILE)));
  }
}

/* ----- riddles: no repeats per run, a 30 s lockout for a wrong answer, and lying tablets ----- */
function ddUsedRiddles() {
  if (!Array.isArray(P.ru)) P.ru = [];
  return P.ru;
}
function ddMarkRiddle(k) {
  const u = ddUsedRiddles();
  if (!u.includes(k)) u.push(k);
  // also into the level-start snapshot, which is what gets saved and restored on death
  if (levelStartP && levelStartP !== P) {
    if (!Array.isArray(levelStartP.ru)) levelStartP.ru = [];
    if (!levelStartP.ru.includes(k)) levelStartP.ru.push(k);
    save();
  }
}
const DD_LOCK_MS = 30000;
const ddLockLeft = (host) => Math.max(0, Math.ceil(((host && host.lockUntil) || 0) - performance.now()) / 1000);
function ddRiddleLabel(host, base) {
  const s = Math.ceil(ddLockLeft(host));
  return s > 0 ? `${base} (sealed for ${s}s)` : base;
}
function openRiddle(title, onOk, host) {
  host = host || {};
  const tok = ++puzToken,
    liar = !!host.liar;
  let opts;
  $('pzt').textContent = liar ? title + ' (a cursed tablet)' : title;
  if (liar) {
    if (!host.lp) host.lp = ddLiarGen(typeof gRng === 'function' ? gRng('liar', hostKey(host)) : Math.random, li);
    const lp = host.lp;
    opts = host.opts || (host.opts = DD_SIGILS.map((n, i) => ({ t: `The ${n} sigil`, ok: i === lp.answer })));
    $('pzq').innerHTML =
      `<span class="ddrule">Rule: ${esc(lp.ruleText)}</span>` +
      lp.lines.map((l) => `<span class="ddtab">${esc(l)}</span>`).join('') +
      '<span class="ddq">Which sigil openeth the way?</span>';
    DD_SND.sting();
    noteSeen('liar', 'seen');
  } else {
    const rr = typeof gRng === 'function' ? gRng('riddle', hostKey(host)) : Math.random; // seeded per altar/door
    if (host.riddle == null) {
      host.riddle = ddPickRiddle(ddUsedRiddles(), rr);
      ddMarkRiddle(host.riddle);
    }
    const r = RIDDLES[host.riddle];
    opts = host.opts || (host.opts = r[1].map((t, i) => ({ t, ok: i === 0 })).sort(() => rr() - 0.5));
    $('pzq').textContent = '“' + r[0] + '”';
  }
  const help = liar
    ? 'Answer with a click or keys 1–3. A wrong answer springs a trap and seals the tablet for 30 seconds.'
    : 'Answer with a click or keys 1–3. A wrong answer springs a trap and seals the riddle for 30 seconds.';
  $('pzb').className = 'opts';
  $('pzb').innerHTML = opts
    .map((o, i) => `<button class="btn" data-i="${i}"><span class="k">${i + 1}</span>${esc(o.t)}</button>`)
    .join('');
  openModal('puz');
  puzToken = tok;
  const btns = [...$('pzb').children];
  const live = () => tok === puzToken && modal === 'puz';
  const showLock = () => {
    const left = Math.ceil(ddLockLeft(host));
    btns.forEach((b) => (b.disabled = left > 0));
    $('pzs').innerHTML =
      left > 0 ? `<span class="ddlock">Sealed: ${left}s. Wait, or step back and return later.</span>` : esc(help);
    return left > 0;
  };
  const tick = () => {
    if (!live()) return;
    if (showLock()) setTimeout(tick, 250);
  };
  if (showLock()) setTimeout(tick, 250);
  puzCtx = {
    pick(i) {
      const o = opts[i];
      if (!o || ddLockLeft(host) > 0) return;
      if (o.ok) {
        closeModal();
        if (liar) noteSeen('liar', 'unmasked');
        if (typeof emitGame === 'function') emitGame('riddle', { i: host.riddle, liar });
        onOk();
      } else {
        SFX.fail();
        host.lockUntil = performance.now() + DD_LOCK_MS;
        toast('Thou art mistaken! Darts hiss forth from the walls.', 'bad');
        if (!(typeof pzAssist === 'function' && pzAssist())) hurtPlayer(8 + li * 2, null, 'Darts from a riddle door');
        if (liar) {
          noteSeen('liar', 'fooled');
          ddHint('liar');
        }
        if (P.hp <= 0 || !live()) return;
        tick();
      }
    },
  };
}

/* ----- test-only API (exposed through window.__DD_TEST__.dd when the URL carries ?test) ----- */
function ddTestApi() {
  return {
    state: () => ({
      mimics: DD.mimics.map((m) => ({
        kind: m.kind,
        x: m.g.position.x,
        z: m.g.position.z,
        sprung: m.sprung,
        revealed: m.revealed,
        paid: m.paid,
      })),
      illusions: DD.ills.map((r) => ({
        door: r.s.door,
        dir: r.s.dir,
        center: r.s.center,
        found: r.found,
        ghostT: r.ghostT,
        op: r.mat.opacity,
      })),
      liars: map.puzzles.filter((p) => p.liar).length + map.secrets.filter((s) => s.liar).length,
      secretsFound: stats.secrets,
      meta: JSON.parse(JSON.stringify(ddMeta)),
      hp: P.hp,
      pos: [pl.pos.x, pl.pos.z],
      modal,
      goals: $('goals').textContent,
    }),
    tp: (x, z, yaw) => {
      pl.pos.set(x, floorAt(x, z), z);
      if (yaw != null) pl.yaw = yaw;
      camInit = false;
    },
    face: (x, z) => {
      pl.yaw = Math.atan2(x - pl.pos.x, z - pl.pos.z);
    },
    use: () => {
      updateFocus();
      if (focus) focus.act();
      return focus ? focus.label() : null;
    },
    burst: () => spaLbCast(),
    torch: (on) => {
      pl.torchLit = !!on;
      pl.fuel = on ? 100 : 0;
    },
    setLevelP: (k, v) => (P[k] = v),
    openRiddle: (liar) => {
      const host = { liar: !!liar };
      openRiddle('Test tablet', () => {}, host);
      return host;
    },
    killMimics: () => {
      for (const m of DD.mimics) if (m.mon && !m.mon.dead) killMonster(m.mon);
    },
  };
}
