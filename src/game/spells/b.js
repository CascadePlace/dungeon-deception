/*@@SPELLS_B*/
/* ---------- spells B: Wormhole (C) and Mirror Curse (V) ---------- */
const SPB = {
  WH_DIST: 4,
  WH_MIN: 1.4,
  WH_H: 1.25,
  WH_SIZE: 2.3,
  WH_R: 9,
  WH_CORE: 0.6,
  WH_OPEN: 0.35,
  WH_LIFE: 4,
  WH_CLOSE: 0.45,
  WH_SWALLOW: 0.4,
  WH_PULL: 1.4,
  WH_PULLK: 10,
  WH_ORCK: 0.8,
  WH_BOSSK: 0.35,
  WH_BOSSR: 2.6,
  WH_BOSSDPS: 14,
  WH_BOSSDPS_LV: 4,
  WH_N: 180,
  WH_EXEC: 0.4 /* foes under 40% health are swallowed whole; the rest take a heavy blow and are flung out */,
  WH_HIT: 0.45 /* share of max health dealt to foes that are flung out */,
  MR_RANGE: 10,
  MR_HALF: 1.22,
  MR_NEAR: 6,
  MR_DUR: 10,
  MR_BOSS: 4,
  MR_MAX: 4,
  MR_SEEK: 20,
  MR_MUL: 1.6,
};
const WORM = { c: null, sw: [], snd: null };
/* the rift's light: a virtual light from the fixed pool (10-three-setup.js), so no shader recompiles */
const WORML = vLight(0x9a5cff, 0, 11, 2, 7);
const SPB_SND = {
  open: () => {
    noise(1.1, 0.4, 300, 1.2, 'bandpass', 2400);
    noise(1.4, 0.35, 140, 0.8, 'lowpass', 60, 0.05);
    tone(70, 1.3, 'sine', 0.3, 34);
    tone(140, 0.9, 'sawtooth', 0.05, 48, 0.05);
  },
  close: () => {
    noise(0.55, 0.42, 2600, 1, 'bandpass', 90);
    tone(320, 0.5, 'sine', 0.14, 40);
    tone(48, 0.7, 'sine', 0.38, 26, 0.42);
    noise(0.6, 0.35, 220, 0.8, 'lowpass', 50, 0.42);
  },
  swallow: () => {
    tone(520, 0.38, 'triangle', 0.09, 70);
    noise(0.35, 0.22, 1800, 2, 'bandpass', 160);
  },
  chime: () => {
    [1568, 1976, 2349, 3136].forEach((f, i) => {
      tone(f, 1.1, 'sine', 0.07, 0, i * 0.07);
      tone(f * 2.756, 0.4, 'sine', 0.02, 0, i * 0.07 + 0.01);
    });
    noise(0.7, 0.07, 7000, 1.5, 'highpass', 11000);
  },
  fade: () => {
    tone(1760, 0.5, 'sine', 0.05, 1320);
    tone(2349, 0.4, 'sine', 0.03, 1760, 0.06);
  },
};
/* a sustained, wavering rumble for the life of the rift */
function wormSndStart() {
  if (!AC || !NB || !MG) return null;
  try {
    const t = AC.currentTime,
      s = AC.createBufferSource();
    s.buffer = NB;
    s.loop = true;
    const f = AC.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 190;
    f.Q.value = 3;
    const o = AC.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(32, t);
    o.frequency.linearRampToValueAtTime(46, t + 4.2);
    const og = AC.createGain();
    og.gain.value = 0.5;
    const lfo = AC.createOscillator();
    lfo.frequency.value = 1.3;
    const lg = AC.createGain();
    lg.gain.value = 120;
    lfo.connect(lg);
    lg.connect(f.frequency);
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.4);
    s.connect(f);
    o.connect(og);
    og.connect(f);
    f.connect(g);
    g.connect(SB || MG);
    s.start(t, Math.random());
    o.start(t);
    lfo.start(t);
    [s, o, lfo].forEach((x) => x.stop(t + 7));
    return { s, o, lfo, g, f };
  } catch (e) {
    return null;
  }
}
function wormSndStop(fast) {
  const n = WORM.snd;
  WORM.snd = null;
  if (!n || !AC) return;
  try {
    const t = AC.currentTime,
      e = fast ? 0.05 : 0.5;
    n.g.gain.cancelScheduledValues(t);
    n.g.gain.setValueAtTime(Math.max(0.0002, n.g.gain.value), t);
    n.g.gain.exponentialRampToValueAtTime(0.0001, t + e);
    [n.s, n.o, n.lfo].forEach((x) => x.stop(t + e + 0.05));
  } catch (e) {}
}
/* polar swirl: dark violet core, a cyan event-horizon ring, spiral arms and a glowing violet/cyan rim */
const SPB_WH_VS =
  'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SPB_WH_FS =
  'uniform float uT;uniform float uA;uniform float uSp;varying vec2 vU;' +
  'void main(){float r=length(vU);if(r>1.)discard;float a=atan(vU.y,vU.x);float lr=log(r+.03);' +
  'float s1=.5+.5*sin(a*3.-lr*7.+uT*uSp);float s2=.5+.5*sin(a*5.+lr*4.-uT*uSp*1.6+1.3);' +
  'float arms=pow(s1,3.)*.8+pow(s2,4.)*.45;float disc=smoothstep(.22,.45,r)*(1.-smoothstep(.72,1.,r));' +
  'float hz=exp(-pow((r-.3)*16.,2.));float rim=exp(-pow((r-.86)*9.,2.));' +
  'vec3 vio=vec3(.6,.22,1.);vec3 cya=vec3(.3,.95,1.);vec3 deep=vec3(.06,0.,.12);' +
  'vec3 glow=mix(vio,cya,s2*smoothstep(.35,.95,r))*arms*disc*1.6+cya*hz*1.5+mix(vio,cya,.5+.5*sin(a*2.+uT*3.))*rim*1.2;' +
  'float core=1.-smoothstep(.18,.34,r);' +
  'float al=clamp(core*.97+disc*(.35+arms*.6)+hz+rim*.8,0.,1.)*uA;' +
  'vec3 col=mix(glow,deep+vio*.22*s1,core*(1.-hz));gl_FragColor=vec4(col,al);}';
function wormSeed(q, init) {
  q.a = Math.random() * PI * 2;
  q.r = init ? 0.3 + Math.random() * 4.2 : 3 + Math.random() * 1.8;
  q.h = Math.random() * 2 - 1;
  q.w = 0.6 + Math.random() * 0.8;
  q.c = Math.random();
  return q;
}
function wormPts() {
  const N = SPB.WH_N,
    g = new THREE.BufferGeometry(),
    pos = new Float32Array(N * 3),
    col = new Float32Array(N * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 0.14,
      map: fxTex(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  p.frustumCulled = false;
  const q = [];
  for (let i = 0; i < N; i++) q.push(wormSeed({}, true));
  return { p, g, pos, col, q };
}
function wormPtsUpdate(c, dt, k) {
  const P_ = c.pts,
    fade = Math.min(1, k);
  for (let i = 0; i < P_.q.length; i++) {
    const q = P_.q[i];
    q.a += dt * (1.5 + 4.5 / (q.r + 0.25)) * q.w;
    q.r -= dt * (0.8 + 3.2 / (q.r + 0.35)) * q.w * (c.st === 'close' ? 2.5 : 1);
    if (q.r < 0.12) wormSeed(q, false);
    const f = Math.min(1, q.r / 4),
      j = i * 3;
    P_.pos[j] = c.x + Math.cos(q.a) * q.r;
    P_.pos[j + 1] = c.y + q.h * (0.12 + 1.1 * f);
    P_.pos[j + 2] = c.z + Math.sin(q.a) * q.r;
    const t = clamp(1 - f + (q.c - 0.5) * 0.4, 0, 1),
      b = Math.min(1, (4.8 - q.r) * 1.2) * fade;
    P_.col[j] = lerp(0.6, 0.3, t) * b;
    P_.col[j + 1] = lerp(0.22, 0.95, t) * b;
    P_.col[j + 2] = b;
  }
  P_.g.attributes.position.needsUpdate = true;
  P_.g.attributes.color.needsUpdate = true;
}
function wormCast(ctx) {
  if (WORM.c) {
    toast('A rift already yawneth before thee.', 'bad');
    return false;
  }
  const px = ctx.x,
    pz = ctx.z,
    fx = ctx.fx != null ? ctx.fx : Math.sin(ctx.yaw),
    fz = ctx.fz != null ? ctx.fz : Math.cos(ctx.yaw);
  let x = null,
    z = null;
  /* about four paces ahead, drawn back toward thee if stone standeth in the way */
  for (let d = SPB.WH_DIST; d >= SPB.WH_MIN; d -= 0.25) {
    const tx = px + fx * d,
      tz = pz + fz * d;
    if (!solidAt(tx, tz) && !collides(tx, tz, 0.45) && los(px, pz, tx, tz)) {
      x = tx;
      z = tz;
      break;
    }
  }
  if (x == null) {
    toast('There is no room here for a rift to open. Turn thee from the wall.', 'bad');
    return false;
  }
  const y = floorAt(x, z) + SPB.WH_H;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uSp: { value: 5 } },
    vertexShader: SPB_WH_VS,
    fragmentShader: SPB_WH_FS,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  disc.renderOrder = 6;
  disc.scale.set(0.001, 0.001, 1);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: fxTex(),
      color: 0x7a3cff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0,
    }),
  );
  halo.renderOrder = 5;
  const pts = wormPts();
  disc.position.set(x, y, z);
  halo.position.set(x, y, z);
  world.add(disc);
  world.add(halo);
  world.add(pts.p);
  WORM.c = { x, y, z, t: 0, ct: 0, st: 'open', disc, mat, halo, pts };
  WORML.position.set(x, y, z);
  wormSndStop(true);
  WORM.snd = wormSndStart();
  SPB_SND.open();
  shake = Math.max(shake, 0.2);
  popup('A rift openeth!', x, y + 1.4, z, 'good');
  return true;
}
function wormSwallow(c, m) {
  m.swT = 0;
  m.fallT = 0;
  m.wormT = 0;
  m.windT = 0;
  m.charging = 0;
  m.lungeT = 0;
  m.kbx = m.kbz = 0;
  m.hb.visible = false;
  m.alert.visible = false;
  if (m.fireG) douse(m, true);
  if (m.bwT > 0 || m.foe) mirrorEnd(m);
  m.model.skin.emissive.setHex(0);
  if (HEX.c && HEX.c.m === m) hexEnd('fizzle');
  if (encM === m && modal === 'enc') closeModal();
  const g = m.model.g;
  WORM.sw.push({ m, t: 0, x0: g.position.x, y0: g.position.y, z0: g.position.z, cx: c.x, cy: c.y, cz: c.z });
  SPB_SND.swallow();
  popup('Swallowed!', m.x, floorAt(m.x, m.z) + 1.6 * m.sc, m.z, 'good');
}
/* a foe reaches the maw: kills from the rift give half experience and no drops */
function wormReach(c, m) {
  const S = SPB,
    xp0 = m.xpMul == null ? 1 : m.xpMul,
    nd0 = !!m.noDrops;
  m.xpMul = xp0 * 0.5;
  m.noDrops = true;
  if (m.hp < m.maxHp * S.WH_EXEC) {
    wormSwallow(c, m);
    return;
  }
  m.wormSpared = c;
  hurtMonsterBy(m, m.maxHp * S.WH_HIT, null, 'good');
  if (m.dead) return;
  m.xpMul = xp0;
  m.noDrops = nd0;
  const dx = m.x - c.x,
    dz = m.z - c.z,
    d = Math.hypot(dx, dz) || 1;
  m.kbx = (dx / d) * 9;
  m.kbz = (dz / d) * 9;
  m.stunT = Math.max(m.stunT, 1.2);
  popup('Flung out!', m.x, floorAt(m.x, m.z) + 1.6 * m.sc, m.z, 'good');
}
function wormPull(c, dt, k) {
  const S = SPB,
    R = S.WH_R;
  for (const m of monsters) {
    if (m.dead || m.swT != null || m.fallT != null || m.wormSpared === c) continue;
    const dx = c.x - m.x,
      dz = c.z - m.z,
      d = Math.hypot(dx, dz);
    if (d > R || d < 0.001 || !los(m.x, m.z, c.x, c.z)) continue;
    /* the pull waxeth fierce as they draw nigh; a slight sideways drift maketh them spiral in */
    const near = 1 - d / R,
      f = (S.WH_PULL + S.WH_PULLK * near * near) * k * (m.boss ? S.WH_BOSSK : m.kind === 'orc' ? S.WH_ORCK : 1),
      ux = dx / d,
      uz = dz / d,
      rad = Math.min(d, f * dt),
      tan = f * 0.35 * (d / R) * dt;
    moveEnt(m, ux * rad - uz * tan, uz * rad + ux * tan);
    if (m.boss) {
      m.wbT = (m.wbT || 0) - dt;
      if (d < S.WH_BOSSR && m.wbT <= 0) {
        m.wbT = 0.5;
        hurtMonsterBy(m, (S.WH_BOSSDPS + li * S.WH_BOSSDPS_LV) * 0.5, null, 'good');
      }
      continue;
    }
    m.wormT = 0.15;
    m.stunT = Math.max(m.stunT, 0.2);
    m.windT = 0;
    m.charging = 0;
    m.yaw += dt * (3 + 14 * near);
    m.flinchT = Math.max(m.flinchT || 0, 0.12 * near);
    if (HEX.c && HEX.c.m === m && HEX.c.state !== 'fade') hexEnd('fizzle');
    if (Math.hypot(c.x - m.x, c.z - m.z) < S.WH_CORE + m.r * 0.5) wormReach(c, m);
  }
}
function wormKill() {
  const c = WORM.c;
  WORM.c = null;
  WORML.intensity = 0;
  if (!c) return;
  [c.disc, c.halo, c.pts.p].forEach((o) => {
    if (o.parent) o.parent.remove(o);
  });
  c.disc.geometry.dispose();
  c.mat.dispose();
  c.halo.material.dispose();
  c.pts.g.dispose();
  c.pts.p.material.dispose();
}
function wormUpdate(dt) {
  const S = SPB;
  /* monsters being swallowed: shrink and spin into the maw, then die */
  for (let i = WORM.sw.length - 1; i >= 0; i--) {
    const s = WORM.sw[i],
      m = s.m,
      g = m.model.g;
    s.t += dt;
    const k = Math.min(1, s.t / S.WH_SWALLOW),
      e = k * k * (3 - 2 * k),
      sc = Math.max(0.001, m.sc * Math.pow(1 - e, 1.3));
    g.scale.setScalar(sc);
    g.position.set(lerp(s.x0, s.cx, e), lerp(s.y0, s.cy - 0.45 * sc, e), lerp(s.z0, s.cz, e));
    g.rotation.y += dt * (10 + 34 * e);
    g.rotation.z = Math.sin(s.t * 30) * 0.4 * (1 - e);
    if (k >= 1) {
      WORM.sw.splice(i, 1);
      m.x = s.cx;
      m.z = s.cz;
      if (!m.dead) killMonster(m);
      m.gone = true;
      g.visible = false;
      if (g.parent) g.parent.remove(g);
      spawnSparks(s.cx, s.cy, s.cz, 10, 0xb48cff, 2.5);
    }
  }
  const c = WORM.c;
  if (!c) return;
  c.t += dt;
  let k = 1;
  if (c.st === 'open') {
    const q = Math.min(1, c.t / S.WH_OPEN);
    k = (1 - Math.pow(1 - q, 3)) * (1 + 0.15 * Math.sin(q * PI));
    if (q >= 1) c.st = 'live';
  } else if (c.st === 'live') {
    k = 1 + 0.04 * Math.sin(c.t * 7);
    if (c.t >= S.WH_OPEN + S.WH_LIFE) {
      c.st = 'close';
      c.ct = 0;
      SPB_SND.close();
      wormSndStop(false);
    }
  } else {
    c.ct += dt;
    const q = Math.min(1, c.ct / S.WH_CLOSE);
    k = q < 0.3 ? 1 + 0.2 * (q / 0.3) : 1.2 * Math.pow(1 - (q - 0.3) / 0.7, 2);
    if (q >= 1) {
      spawnSparks(c.x, c.y, c.z, 22, 0xb070ff, 5.5);
      spawnSparks(c.x, c.y, c.z, 12, 0x7ff0ff, 4);
      shake = Math.max(shake, 0.3);
      wormKill();
      return;
    }
  }
  const u = c.mat.uniforms,
    now = c.t;
  u.uT.value = now;
  u.uA.value = Math.min(1, k * 1.5);
  u.uSp.value = c.st === 'close' ? 5 + 28 * (c.ct / S.WH_CLOSE) : 5;
  const sz = S.WH_SIZE * Math.max(0.001, k);
  c.disc.scale.set(sz, sz, 1);
  c.disc.quaternion.copy(camera.quaternion);
  c.halo.scale.set(sz * 2.2, sz * 2.2, 1);
  c.halo.material.opacity = 0.55 * Math.min(1, k) * (0.85 + 0.15 * Math.sin(now * 9));
  WORML.intensity = 2.4 * Math.min(1, k) * (0.85 + 0.15 * Math.sin(now * 11));
  wormPtsUpdate(c, dt, k);
  if (c.st !== 'close') wormPull(c, dt, Math.min(1, k));
}
function wormClear() {
  wormSndStop(true);
  wormKill();
  for (const s of WORM.sw) {
    s.m.gone = true;
    const g = s.m.model.g;
    g.visible = false;
    if (g.parent) g.parent.remove(g);
  }
  WORM.sw = [];
  for (const m of monsters) m.wormT = 0;
}
function wormLeft() {
  const c = WORM.c;
  if (!c) return false;
  return c.st === 'close' ? 0.1 : Math.max(0.1, SPB.WH_OPEN + SPB.WH_LIFE - c.t);
}

/* ---------- Mirror Curse: bewitched foes see their own kin as thee ---------- */
const MIRR = { list: [], geo: null, geo2: null, mat: null, mat2: null };
function mirrorMats() {
  if (MIRR.mat) return;
  MIRR.geo = new THREE.TorusGeometry(0.3, 0.028, 8, 36);
  MIRR.geo.userData.keep = 1;
  MIRR.geo2 = new THREE.TorusGeometry(0.3, 0.075, 6, 36);
  MIRR.geo2.userData.keep = 1;
  MIRR.mat = new THREE.MeshStandardMaterial({
    color: 0xe8f6ff,
    metalness: 0.7,
    roughness: 0.08,
    emissive: 0x5ac8ff,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.92,
  });
  MIRR.mat2 = new THREE.MeshBasicMaterial({
    color: 0x8fe8ff,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
}
/* may m fight f? the bewitched fight the unbewitched; their victims fight back only against the bewitched */
function mirrorFoeOk(m, f) {
  return (
    !!f &&
    f !== m &&
    !f.dead &&
    f.swT == null &&
    f.fallT == null &&
    monsters.includes(f) &&
    (m.bwT > 0 ? !(f.bwT > 0) : f.bwT > 0) &&
    Math.hypot(f.x - m.x, f.z - m.z) < SPB.MR_SEEK + 6
  );
}
function mirrorPick(m) {
  let b = null,
    bd = SPB.MR_SEEK;
  for (const o of monsters) {
    if (o === m || o.dead || o.bwT > 0 || o.swT != null || o.fallT != null) continue;
    const d = Math.hypot(o.x - m.x, o.z - m.z);
    if (d < bd && (d < 8 || los(m.x, m.z, o.x, o.z))) {
      b = o;
      bd = d;
    }
  }
  return b;
}
/* damage one monster by another (or by a spell when a is null): knockback away from the attacker, flash, popup, death via killMonster */
function hurtMonsterBy(t, dmg, a, cls) {
  if (!t || t.dead) return false;
  if (typeof enemySpellHurt === 'function') {
    dmg = enemySpellHurt(t, dmg, a || null); // shields, wards, armour, illusions (51-enemies.js)
    if (dmg == null || t.dead) return false;
  }
  const fy = floorAt(t.x, t.z),
    heard = Math.hypot(pl.pos.x - t.x, pl.pos.z - t.z) < 18;
  t.hp -= dmg;
  t.flashT = 0.13;
  t.hurtT = 3;
  t.flinchT = 0.25;
  t.model.skin.emissive.setHex(a ? 0x7a1a10 : 0x4a1a8a);
  if (heard) SFX.hit();
  popup(String(Math.round(dmg)), t.x, fy + 1.5 * t.sc + 0.2, t.z, cls || '');
  if (a) {
    const dx = t.x - a.x,
      dz = t.z - a.z,
      d = Math.hypot(dx, dz) || 1,
      ux = dx / d,
      uz = dz / d,
      kb = 3.4 * (t.boss ? 0.25 : t.kind === 'orc' ? 0.6 : 1);
    t.kbx = ux * kb;
    t.kbz = uz * kb;
    const hx = t.x - ux * t.r * 0.8,
      hz = t.z - uz * t.r * 0.8,
      hy = fy + 0.95 * t.sc;
    spawnSparks(hx, hy, hz, 5, 0xffd9a0, 3, false, [-ux, -uz]);
    spawnSparks(hx, hy, hz, 4, t.kind === 'orc' ? 0x3a0806 : 0x4a0a06, 2.2, true, [ux, uz]);
    if (!a.dead && t.foe !== a && !(t.bwT > 0 && mirrorFoeOk(t, t.foe)) && mirrorFoeOk(t, a)) {
      t.foe = a;
      t.windT = 0;
      t.charging = 0;
      t.lungeT = 0;
      t.move = '';
    }
  }
  if (t.hp <= 0) killMonster(t);
  return true;
}
function mirrorStrike(m, f) {
  m.swingT = 0.25;
  m.lungeT = 0.16;
  m.move = '';
  if (Math.hypot(pl.pos.x - m.x, pl.pos.z - m.z) < 16) SFX.swing();
  const dx = f.x - m.x,
    dz = f.z - m.z,
    d = Math.hypot(dx, dz),
    a = Math.abs(angDiff(Math.atan2(dx, dz), m.yaw));
  if (d <= m.range + 0.65 && a < 1.3 && !f.dead) hurtMonsterBy(f, m.dmg * SPB.MR_MUL * (0.85 + Math.random() * 0.3), m);
  m.cdT = (m.boss ? 1.0 : m.kind === 'orc' ? 1.5 : 1.15) + Math.random() * 0.5;
}
/* AI for monsters caught by these spells (hooked into updateMonsters; burning still taketh priority) */
function spellBAI(m, dt) {
  if (m.wormT > 0) {
    m.wormT -= dt;
    m.windT = 0;
    m.charging = 0;
    m.lungeT = 0;
    return 2;
  }
  m.hexBonus = false;
  m.hexRush = 0;
  m.charging = 0;
  if (HEX.c && HEX.c.m === m && HEX.c.state !== 'fade') hexEnd('fizzle');
  let f = m.foe;
  if (f && !mirrorFoeOk(m, f)) f = m.foe = null;
  if (!f && m.bwT > 0) {
    m.retT = (m.retT || 0) - dt;
    if (m.retT <= 0) {
      m.retT = 0.5;
      f = m.foe = mirrorPick(m);
    }
  }
  if (!f) {
    m.windT = 0;
    m.move = '';
    return m.bwT > 0 ? wander(m, dt) : 0;
  }
  if (m.stunT > 0) return 0;
  const dx = f.x - m.x,
    dz = f.z - m.z,
    d = Math.hypot(dx, dz) || 0.001;
  m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 7);
  if (m.lungeT > 0) {
    m.lungeT -= dt;
    if (d > m.r + f.r + 0.25) moveEnt(m, (dx / d) * 5.5 * dt, (dz / d) * 5.5 * dt);
  }
  if (m.windT > 0) {
    if (m.move !== 'swing') {
      m.windT = 0;
      m.move = '';
      return 0;
    }
    m.windT -= dt;
    if (m.windT <= 0) mirrorStrike(m, f);
    return 0;
  }
  if (d > m.range) return seek(m, f.x, f.z, dt, m.spd * 1.1);
  if (m.cdT <= 0) {
    m.move = 'swing';
    m.windT = m.windMax = m.boss ? 0.7 : m.kind === 'orc' ? 0.75 : 0.5;
  }
  return 0;
}
function mirrorApply(m) {
  mirrorMats();
  m.bwT = m.boss ? SPB.MR_BOSS : SPB.MR_DUR;
  m.foe = null;
  m.retT = 0;
  m.windT = 0;
  m.charging = 0;
  m.lungeT = 0;
  m.move = '';
  m.hexBonus = false;
  m.hexRush = 0;
  m.alertT = 0;
  if (HEX.c && HEX.c.m === m && HEX.c.state !== 'fade') hexEnd('fizzle');
  for (const o of monsters) if (o.foe === m && !(o.bwT > 0)) o.foe = null;
  if (!m.bwG) {
    const g = new THREE.Group(),
      a = new THREE.Mesh(MIRR.geo, MIRR.mat),
      b = new THREE.Mesh(MIRR.geo2, MIRR.mat2);
    a.rotation.x = b.rotation.x = PI / 2;
    g.add(a);
    g.add(b);
    world.add(g);
    m.bwG = g;
  }
  if (!MIRR.list.includes(m)) MIRR.list.push(m);
  const fy = floorAt(m.x, m.z);
  popup('Bewitched!', m.x, fy + 1.5 * m.sc + 0.6, m.z, 'good');
  spawnSparks(m.x, fy + 1.2 * m.sc, m.z, 14, 0xbff4ff, 3);
  spawnSparks(m.x, fy + 1.2 * m.sc, m.z, 8, 0x9a7cff, 2);
}
function mirrorEnd(m, faded) {
  const j = MIRR.list.indexOf(m);
  if (j >= 0) MIRR.list.splice(j, 1);
  const was = m.bwT > 0 || faded;
  m.bwT = 0;
  m.foe = null;
  if (m.move === 'swing') {
    m.windT = 0;
    m.move = '';
  }
  if (m.bwG) {
    if (m.bwG.parent) m.bwG.parent.remove(m.bwG);
    m.bwG = null;
  }
  if (!m.dead && !(m.flashT > 0) && !(m.burnT > 0)) m.model.skin.emissive.setHex(0);
  for (const o of monsters) if (o.foe === m && !(o.bwT > 0)) o.foe = null;
  if (faded && was && !m.dead) {
    popup('The glamour fadeth', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.6, m.z, '');
    SPB_SND.fade();
  }
}
function mirrorCast(ctx) {
  const S = SPB,
    px = ctx.x,
    pz = ctx.z,
    yaw = ctx.yaw;
  const ok = (m) => !m.dead && m.swT == null && m.fallT == null && !(m.bwT > 0);
  const cone = [],
    near = [];
  for (const m of monsters) {
    if (!ok(m)) continue;
    const dx = m.x - px,
      dz = m.z - pz,
      d = Math.hypot(dx, dz);
    if (d > S.MR_RANGE + m.r || !los(px, pz, m.x, m.z)) continue;
    const a = Math.abs(angDiff(Math.atan2(dx, dz), yaw));
    if (a < S.MR_HALF || d < m.r + 0.8) cone.push([d, m]);
    else if (d < S.MR_NEAR) near.push([d, m]);
  }
  const sel = (cone.length ? cone : near)
    .sort((p, q) => p[0] - q[0])
    .slice(0, S.MR_MAX)
    .map((e) => e[1]);
  if (!sel.length) {
    toast('No foe standeth before thee to bewitch.', 'bad');
    return false;
  }
  /* leave at least one foe unbewitched nearby, else the bewitched would have none to quarrel with */
  const kin = () =>
    monsters.some((o) => ok(o) && !sel.includes(o) && sel.some((s) => Math.hypot(o.x - s.x, o.z - s.z) < S.MR_SEEK));
  while (sel.length > 1 && !kin()) sel.pop();
  for (const m of sel) mirrorApply(m);
  SPB_SND.chime();
  const who = sel.length > 1 ? `${sel.length} foes are bewitched` : `${sel[0].name} is bewitched`;
  toast(
    kin()
      ? sel.length > 1
        ? `${who} and turn upon their own kin!`
        : `${who} and turneth upon its own kin!`
      : `${who}, yet hath none of its kin nigh to quarrel with.`,
    'gold',
  );
  return true;
}
function mirrorUpdate(dt) {
  const now = performance.now() / 1000;
  if (MIRR.mat2) MIRR.mat2.opacity = 0.25 + 0.2 * Math.sin(now * 5);
  for (let i = MIRR.list.length - 1; i >= 0; i--) {
    const m = MIRR.list[i];
    if (m.dead || m.swT != null || m.fallT != null) {
      mirrorEnd(m);
      continue;
    }
    m.bwT -= dt;
    if (m.bwT <= 0) {
      mirrorEnd(m, true);
      continue;
    }
    const fy = floorAt(m.x, m.z),
      g = m.bwG;
    if (g) {
      g.position.set(m.x, fy + 1.5 * m.sc + 0.06 + 0.04 * Math.sin(now * 3 + m.walkPh), m.z);
      g.rotation.y += dt * 1.1;
      g.rotation.z = 0.18 * Math.sin(now * 1.7 + m.x);
      g.scale.setScalar(m.sc * (m.bwT < 0.6 ? Math.max(0.05, m.bwT / 0.6) : 1));
    }
    if (!(m.flashT > 0) && !(m.burnT > 0)) {
      const s = 0.5 + 0.5 * Math.sin(now * 4.5 + m.walkPh);
      m.model.skin.emissive.setRGB(0.09 + 0.08 * s, 0.18 + 0.14 * s, 0.24 + 0.2 * s);
    }
    if (Math.random() < dt * 2.5)
      spawnSparks(
        m.x + (Math.random() - 0.5) * 0.5,
        fy + (0.5 + Math.random() * 1.1) * m.sc,
        m.z + (Math.random() - 0.5) * 0.5,
        1,
        0xcff6ff,
        0.8,
      );
  }
  for (const m of monsters) if (m.foe && !(m.bwT > 0) && !mirrorFoeOk(m, m.foe)) m.foe = null;
}
function mirrorClear() {
  for (const m of MIRR.list) {
    if (m.bwG) {
      if (m.bwG.parent) m.bwG.parent.remove(m.bwG);
      m.bwG = null;
    }
    if (m.model && m.model.skin) m.model.skin.emissive.setHex(0);
  }
  MIRR.list = [];
  for (const m of monsters) {
    m.foe = null;
    m.bwT = 0;
  }
}
function mirrorLeft() {
  let t = 0;
  for (const m of MIRR.list) t = Math.max(t, m.bwT || 0);
  return t > 0 ? t : false;
}
if (typeof defSpell === 'function') {
  defSpell('wormhole', {
    n: 'Wormhole',
    lv: 5,
    key: 'KeyC',
    keyLabel: 'C',
    mana: 45,
    cd: 20,
    color: 0xa070ff,
    desc: 'Opens a rift a few paces ahead for 4s that pulls in foes within 9 paces. Foes under 40% health are swallowed whole; the rest take heavy damage and are flung out. Rift kills give half experience and no loot. Wardens are never swallowed, but are battered.',
    learnMsg:
      'Thou hast learnt the spell of Wormhole! Press C to open a rift that batters foes and swallows the weakened.',
    cast: wormCast,
    update: wormUpdate,
    clear: wormClear,
    active: wormLeft,
  });
  defSpell('mirror', {
    n: 'Mirror Curse',
    lv: 7,
    key: 'KeyV',
    keyLabel: 'V',
    mana: 40,
    cd: 22,
    color: 0x9fe8ff,
    desc: 'Casteth a glamour of mirrors upon the foes before thee. For ten heartbeats they see their own kin as thee, and fall upon them with blade and claw. Wardens shake it off in four.',
    learnMsg: 'Thou hast learnt the spell of Mirror Curse! Press V to turn thy foes against their own kin.',
    cast: mirrorCast,
    update: mirrorUpdate,
    clear: mirrorClear,
    active: mirrorLeft,
  });
} else console.error('SPELLS_B: defSpell is missing; Wormhole and Mirror Curse not registered');
