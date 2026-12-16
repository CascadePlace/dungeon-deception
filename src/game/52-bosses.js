/* ---------- boss fights: HP-threshold phases, enrage, Krell's illusion, Morvak's mirrors and false death,
   Mother Grath's darkness and pulling circles, endless-boss affixes ---------- */
const BX = { fake: null, ticksFor: null, patches: [], banT: 0 };
function bossReset() {
  BX.fake = null;
  BX.ticksFor = null;
  BX.patches = [];
  portalL.color.setHex(0x7ac8ff);
}
// a twin of a monster's rig: same geometry, pose groups and accessories, its own skin material
function cloneRig(md) {
  const g = md.g.clone(true),
    a = [],
    b = [];
  md.g.traverse((o) => a.push(o));
  g.traverse((o) => b.push(o));
  const map = new Map(a.map((o, i) => [o, b[i]])),
    out = {};
  for (const k in md) if (md[k] && md[k].isObject3D) out[k] = map.get(md[k]);
  out.g = g;
  const sks = new Map(); // rigidSkin rigs: point the clone at its own groups, one skeleton per rig as in the source
  for (const o of b)
    if (o.isSkinnedMesh) {
      const s = o.skeleton;
      if (!sks.has(s))
        sks.set(
          s,
          new THREE.Skeleton(
            s.bones.map((x) => map.get(x)),
            s.boneInverses,
          ),
        );
      o.bind(sks.get(s), o.bindMatrix);
    }
  const skin = exOwn(md.skin.clone());
  b.forEach((o) => {
    if (o.isMesh && o.material === md.skin) o.material = skin;
  });
  out.skin = skin;
  return out;
}
function bossSpawned(m, o) {
  m.xt = 1;
  const G = exGeo();
  if (o.twin) {
    const src = o.src;
    world.remove(m.model.g);
    m.model = cloneRig(src.model);
    world.add(m.model.g);
    m.twin = o.twin;
    m.src = src;
    m.sc = src.sc;
    m.r = src.r;
    m.range = src.range;
    m.name = src.name;
    m.yaw = src.yaw;
    m.hexCd = 999;
    m.throwCd = 999;
    m.copyN = src.atkN;
    m.spd = src.spd;
    m.xpMul = 0;
    if (o.twin === 'illusion') {
      m.illusion = true;
      m.hp = m.maxHp = src.hp;
      m.dmg = src.dmg * 0.4;
      m.model.skin.color.copy(src.model.skin.color);
    } else {
      m.mirror = true;
      m.hp = m.maxHp = Math.round(src.maxHp * 0.05);
      m.dmg = src.dmg * 0.35;
      m.xpMul = 0.15;
      const glass = exOwn(
        new THREE.MeshStandardMaterial({
          color: 0xd8ecff,
          metalness: 0.85,
          roughness: 0.12,
          emissive: 0x2a5a8a,
          emissiveIntensity: 1,
          transparent: true,
          opacity: 0.72,
        }),
      );
      m.model.g.traverse((c) => {
        if (c.isMesh && !c.material.isMeshBasicMaterial) c.material = glass;
      });
      m.model.skin = glass;
      if (typeof mirrorMats === 'function') {
        mirrorMats();
        const h = addTo(m.model.head, MIRR.geo, MIRR.mat, 0, 0.42, 0);
        h.rotation.x = PI / 2;
      }
    }
    if (!m.illusion) bossShadow(m);
    return;
  }
  m.kit = bossKitFor(li, (runSeed * 31 + li * 7919) >>> 0);
  m.phase = 0;
  m.affix = m.kit.affix || [];
  bossShadow(m);
  if (m.kit.id === 'grath') m.hexCd = 3;
  if (m.kit.id === 'vilgrak') {
    const fade = new Map();
    m.model.g.traverse((c) => {
      if (!c.isMesh || c.material.isMeshBasicMaterial) return;
      if (!fade.has(c.material)) {
        const t = exOwn(c.material.clone());
        t.transparent = true;
        fade.set(c.material, t);
      }
      c.material = fade.get(c.material);
    });
    m.model.skin = fade.get(m.model.skin) || m.model.skin;
    m.fadeMats = [...fade.values()];
    m.vis = 1;
  }
  if (m.affix.includes('warded')) {
    m.wardMax = m.ward = Math.round(m.maxHp * 0.15);
    m.wardCd = 0;
    const bub = new THREE.Mesh(
      exMat('wardGeo', () => {
        const g = new THREE.SphereGeometry(1, 18, 12);
        g.userData.keep = 1;
        return g;
      }),
      exMat(
        'wardMat',
        () =>
          new THREE.MeshBasicMaterial({
            color: 0x5aa8ff,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
      ),
    );
    bub.userData.noLift = 1;
    world.add(bub);
    m.wardG = bub;
  }
  if (m.affix.includes('phasing')) m.phaseCd = 7;
  if (m.affix.includes('firetrail')) m.trailT = 0;
}
function bossShadow(m) {
  const s = new THREE.Mesh(
    exGeo().disc,
    exMat(
      'blob',
      () =>
        new THREE.MeshBasicMaterial({ color: 0, map: fxTex(), transparent: true, opacity: 0.55, depthWrite: false }),
    ),
  );
  s.userData.noLift = 1;
  world.add(s);
  m.blob = s;
}
function bossBanner(m, b) {
  if (!b) return;
  const el = $('banner');
  el.hidden = true;
  $('bn1').textContent = m.name;
  $('bn2').textContent = b[0];
  $('bn3').textContent = typeof plainText === 'function' ? plainText(b[1]) : b[1];
  void el.offsetWidth;
  el.hidden = false;
  clearTimeout(startLevel.bt);
  startLevel.bt = setTimeout(() => (el.hidden = true), 4200);
  toast(b[0], 'bad');
}
function bossSting() {
  SFX.growl(true);
  try {
    if (!AC || !MUS.started || !MUS.on || !MUS.ks) return;
    const t = AC.currentTime + 0.03;
    musDrum(t, 0.6, true);
    musDrum(t + 0.15, 0.45, true);
    musDrum(t + 0.3, 0.75, true);
    for (const [n, v] of [
      [45, 0.5],
      [48, 0.4],
      [52, 0.35],
      [57, 0.3],
    ])
      musPluck(t + 0.3, n, v, 2.6);
  } catch (e) {}
}
function bossOpen(x, z, r) {
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * PI * 2,
      rr = r * (0.6 + Math.random() * 0.6),
      sx = x + Math.cos(a) * rr,
      sz = z + Math.sin(a) * rr;
    if (!collides(sx, sz, 0.45) && tl(sx) > map.gateX) return [sx, sz];
  }
  return [x, z];
}
function bossPuff(x, z) {
  const fy = floorAt(x, z);
  exFlash(x, fy + 1, z, 0x1a1420, 1.5, 3.6, 1.1, 0.85, 0.6, false);
  exFlash(x, fy + 1, z, 0x8a6aff, 0.6, 2.6, 0.4, 0.8);
}
function bossPhase(m, n) {
  const k = m.kit;
  m.enraged = true;
  bossBanner(m, n >= 2 && k.banner2 ? k.banner2 : k.banner);
  bossSting();
  shake = Math.max(shake, 0.4);
  if (k.id === 'grath') bossSnuff(m, 18);
  else if (k.id === 'krell') bossSplit(m);
  else if (k.id === 'morvak') bossMirrors(m, n >= 2 ? 3 : 2);
  else if (k.id === 'ulgoth') {
    for (let i = 0; i < 2; i++) {
      const [x, z] = bossOpen(m.x, m.z, 3);
      const s = spawnMonster('orc', x, z, { summon: true, type: 'shield' });
      s.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
      bossPuff(x, z);
      m.summoned++;
    }
  }
  if (m.affix.includes('berserk')) m.dmg *= 1.25;
}
/* Mother Grath: snuffs the player's torch and the sconces around her */
function bossSnuff(m, R) {
  spawnWave(m.x, m.z, R, 0, 0x7a3aff);
  if (pl.torchLit) {
    pl.torchLit = false;
    toast('Your torch is snuffed out! Press T to light it again.', 'bad');
  }
  for (const s of sconcesW) {
    if (!s.lit || Math.hypot(s.x - m.x, s.z - m.z) > R) continue;
    s.lit = false;
    s.flame.visible = false;
    if (s.it) s.it.off = true;
    exFlash(s.lx, s.ly, s.lz, 0x2a2228, 0.4, 1.4, 1.2, 0.7, 0.5, false);
  }
  litList = sconcesW.filter((s) => s.lit);
}
/* Krell: splits into a real body and an illusion */
function bossSplit(m) {
  const a = Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z) + PI / 2,
    p1 = [m.x + Math.sin(a) * 2.2, m.z + Math.cos(a) * 2.2],
    p2 = [m.x - Math.sin(a) * 2.2, m.z - Math.cos(a) * 2.2],
    ok = (p) => !collides(p[0], p[1], m.r + 0.05);
  const A = ok(p1) ? p1 : [m.x, m.z],
    B = ok(p2) ? p2 : bossOpen(m.x, m.z, 2.5);
  const swap = Math.random() < 0.5,
    real = swap ? A : B,
    fake = swap ? B : A;
  bossPuff(m.x, m.z);
  m.x = real[0];
  m.z = real[1];
  const s = spawnMonster(m.kind, fake[0], fake[1], { summon: true, twin: 'illusion', src: m });
  s.yaw = m.yaw;
  s.cdT = m.cdT;
  bossPuff(real[0], real[1]);
  bossPuff(fake[0], fake[1]);
  m.windT = 0;
  m.charging = 0;
}
/* King Morvak: mirror images that copy his moves */
function bossMirrors(m, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + Math.random(),
      x0 = m.x + Math.sin(a) * 2.8,
      z0 = m.z + Math.cos(a) * 2.8,
      [x, z] = collides(x0, z0, m.r) ? bossOpen(m.x, m.z, 3) : [x0, z0];
    const s = spawnMonster(m.kind, x, z, { summon: true, twin: 'mirror', src: m });
    exFlash(x, floorAt(x, z) + 1.2, z, 0x9ad8ff, 0.6, 3, 0.5, 0.9);
    spawnSparks(x, floorAt(x, z) + 1.2, z, 10, 0xcfe8ff, 3);
  }
  if (typeof SFX.hexCast === 'function') SFX.hexCast();
}
function bossShatter(m) {
  const fy = floorAt(m.x, m.z);
  spawnSparks(m.x, fy + 1 * m.sc, m.z, 26, 0xcfe8ff, 4.5);
  exFlash(m.x, fy + 1 * m.sc, m.z, 0xbfe0ff, 1, 3.2, 0.4, 0.9);
  SFX.hexBreak && SFX.hexBreak();
  if (!m.gone) {
    m.gone = true;
    world.remove(m.model.g);
  }
  if (m.blob) m.blob.visible = false;
}
/* King Morvak: the false death and the false portal */
function bossFakeDeath(m) {
  m.state = 'fakedead';
  m.hp = 1;
  m.windT = 0;
  m.charging = 0;
  m.fakeT = 0;
  m.move = '';
  toast(m.name + ' falls! A portal opens.', 'gold');
  SFX.portal();
  for (const o of monsters) if (o.mirror && !o.dead) killMonster(o);
  if (portalObj) {
    portalObj.disc.material.color.setHex(0xe8a8ff);
    portalL.color.setHex(0xb07aff);
  }
  BX.fake = { m, t: 0 };
}
function bossAmbush(m, why) {
  const f = BX.fake;
  if (!f) return;
  BX.fake = null;
  if (portalObj) {
    portalObj.disc.material.opacity = 0;
    portalObj.disc.material.color.setHex(0xffffff);
  }
  portalL.intensity = 0;
  portalL.color.setHex(0x7ac8ff);
  m.state = 'fight';
  m.hp = Math.round(m.maxHp * 0.3);
  m.riseT = 1;
  m.stunT = 1;
  m.cdT = 1.4;
  bossBanner(m, [
    'It was a trick! King Morvak rises again!',
    'The false portal was purple. The real portal is blue and opens only when he truly dies.',
  ]);
  bossSting();
  shake = Math.max(shake, 0.6);
  const kinds = ['orc', 'goblin', 'orc', 'goblin'],
    types = [undefined, 'shaman', 'shield', 'bomber'];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.4,
      x0 = pl.pos.x + Math.sin(a) * 3.4,
      z0 = pl.pos.z + Math.cos(a) * 3.4,
      [x, z] = collides(x0, z0, 0.45) || tl(x0) <= map.gateX ? bossOpen(pl.pos.x, pl.pos.z, 3.4) : [x0, z0];
    const s = spawnMonster(kinds[i], x, z, { summon: true, type: types[i] });
    s.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
    s.cdT = 1.2;
    bossPuff(x, z);
    m.summoned++;
  }
  if (why === 'portal') toast('An ambush! The portal was false.', 'bad');
}
function bossFrame(dt) {
  bossHexPull(dt); // runs before updateHex, so a reversed circle bursts instead of trapping
  // bossbar ticks at the phase thresholds
  if (BX.ticksFor !== boss) {
    BX.ticksFor = boss;
    const bar = $('bossb') && $('bossb').parentNode;
    if (bar) {
      bar.querySelectorAll('.ptick').forEach((e) => e.remove());
      if (boss && boss.kit)
        for (const t of boss.kit.ph) {
          const e = document.createElement('b');
          e.className = 'ptick';
          e.style.cssText = `position:absolute;top:0;bottom:0;left:${t * 100}%;width:2px;margin-left:-1px;background:rgba(255,226,170,.9);box-shadow:0 0 3px #000;z-index:2`;
          bar.appendChild(e);
        }
    }
  }
  const f = BX.fake;
  if (f) {
    f.t += dt;
    const m = f.m,
      t = performance.now() / 1000;
    if (portalObj) {
      portalObj.disc.material.opacity = Math.min(0.95, portalObj.disc.material.opacity + dt);
      portalObj.disc.rotation.z = t * 1.1; // spins the other way from the real one
    }
    portalL.intensity = 2.2 + Math.sin(t * 4) * 0.5;
    if (map.portal && Math.hypot(pl.pos.x - map.portal.x, pl.pos.z - map.portal.z) < 1.9) bossAmbush(m, 'portal');
    // he also rises if you walk over to his body (after a grace period, since he often falls at your feet)
    else if ((f.t > 6 && Math.hypot(pl.pos.x - m.x, pl.pos.z - m.z) < 2.2) || f.t > 25) bossAmbush(m, 'near');
  }
  for (let i = BX.patches.length - 1; i >= 0; i--) {
    const p = BX.patches[i];
    p.t -= dt;
    p.hitT -= dt;
    const k = Math.min(1, p.t / 0.8),
      fl = 0.8 + 0.25 * Math.sin(performance.now() / 70 + i);
    p.s.material.opacity = 0.75 * k;
    p.s.scale.set(1.3 * fl, 1.1 * fl, 1);
    if (
      p.hitT <= 0 &&
      Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 0.85 &&
      pl.pos.y - floorAt(pl.pos.x, pl.pos.z) < 0.4
    ) {
      p.hitT = 0.5;
      hurtPlayer(5 + li * 1.2, null);
    }
    if (p.t <= 0) {
      world.remove(p.s);
      BX.patches.splice(i, 1);
    }
  }
  for (const m of monsters) {
    if (!m.boss || m.dead || !m.kit) continue;
    if (m.state === 'fight') {
      const p = phaseOf(m.hp / m.maxHp, m.kit.ph);
      while (m.phase < p) bossPhase(m, ++m.phase);
      if (m.enraged) {
        m.cdT -= dt * (m.affix.includes('berserk') ? 0.9 : 0.5);
        m.specT -= dt * 0.3;
      }
    }
    if (m.slamAfter && m.wasCh && !(m.charging > 0)) {
      m.slamAfter = 0;
      SFX.slam();
      shake = Math.max(shake, 0.5);
      spawnWave(m.x, m.z, 8, m.dmg * 1.05, 0xff7a2a);
    }
    m.wasCh = m.charging > 0;
    if (m.wardMax) {
      if (m.ward <= 0) {
        m.wardCd -= dt;
        if (m.wardCd <= 0) {
          m.ward = m.wardMax;
          popup('Ward restored', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.6, m.z, 'bad');
        }
      }
      m.wardG.visible = m.ward > 0 && m.state === 'fight';
      m.wardG.position.set(m.x, floorAt(m.x, m.z) + 0.9 * m.sc, m.z);
      m.wardG.scale.setScalar(0.85 * m.sc * (1 + 0.03 * Math.sin(performance.now() / 160)));
    }
    if (m.trailT != null && m.state === 'fight') {
      m.trailT -= dt;
      if (m.trailT <= 0 && BX.patches.length < 16) {
        m.trailT = 0.45;
        if (!BX.patches.some((p) => Math.hypot(p.x - m.x, p.z - m.z) < 0.9)) {
          const s = exSprite(0xff6a1a);
          s.position.set(m.x, floorAt(m.x, m.z) + 0.45, m.z);
          world.add(s);
          BX.patches.push({ x: m.x, z: m.z, t: 4.5, hitT: 0, s });
        }
      }
    }
  }
}
function bossAI(m, dt, dx, dz, d) {
  if (m.twin) {
    const s = m.src;
    if (!s || s.dead || s.state === 'fakedead') return -1;
    if (s.atkN !== m.copyN && s.windT > 0 && m.stunT <= 0 && !(m.charging > 0)) {
      m.copyN = s.atkN;
      m.move = s.move === 'summon' || s.move === 'hex' || s.move === 'vanish' ? 'slam' : s.move;
      m.windT = m.windMax = s.windMax;
    }
    m.hexCd = 999;
    return -1;
  }
  if (m.state === 'fakedead') {
    m.fakeT += dt;
    return 0;
  }
  if (m.riseT > 0) return 0;
  if (m.state !== 'fight' || m.stunT > 0) return -1;
  const k = m.kit.id;
  if (m.vanishT > 0) {
    // invisible: circle round to the player's back
    m.vanishT -= dt;
    const bx = pl.pos.x - Math.sin(pl.yaw) * 1.9,
      bz = pl.pos.z - Math.cos(pl.yaw) * 1.9;
    const sp = seek(m, bx, bz, dt, m.spd * 1.6);
    if (m.vanishT <= 0) {
      if (!collides(bx, bz, m.r)) {
        m.x = bx;
        m.z = bz;
      }
      m.yaw = Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z);
      m.move = 'swing';
      m.backstab = 1;
      m.windT = m.windMax = 0.75;
      SFX.growl(false);
      popup('Behind you!', pl.pos.x, pl.pos.y + 2.2, pl.pos.z, 'bad');
    }
    return sp;
  }
  if (m.quake > 0 && m.windT <= 0 && m.swingT <= 0.05) {
    m.move = 'slam';
    m.windT = m.windMax = 0.45;
    return 0;
  }
  if (m.phaseCd != null && m.windT <= 0 && !(m.charging > 0)) {
    m.phaseCd -= dt;
    if (m.phaseCd <= 0 && d > 3.5) {
      m.phaseCd = 7 + Math.random() * 3;
      const a = Math.random() * PI * 2,
        x = pl.pos.x + Math.sin(a) * 2.2,
        z = pl.pos.z + Math.cos(a) * 2.2;
      if (!collides(x, z, m.r) && tl(x) > map.gateX) {
        bossPuff(m.x, m.z);
        m.x = x;
        m.z = z;
        bossPuff(x, z);
        m.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
        m.cdT = Math.max(m.cdT, 0.7);
        SFX.whoosh && SFX.whoosh();
        return 0;
      }
    }
  }
  if (
    k === 'grath' &&
    !HEX.c &&
    m.windT <= 0 &&
    m.hexCd <= 0 &&
    d > 1.6 &&
    d < 12 &&
    los(m.x, m.z, pl.pos.x, pl.pos.z)
  ) {
    startHex(m);
    HEX.c.pull = 1;
    HEX.c.disc.material.color.setHex(0xc04aff);
    HEX.c.wall.material.color.setHex(0xc04aff);
    HEX.c.glow.material.color.setHex(0xc04aff);
    m.hexCd = m.phase >= 2 ? 4.5 : m.phase >= 1 ? 6 : 7.5;
    popup('It pulls you in!', pl.pos.x, floorAt(pl.pos.x, pl.pos.z) + 2.4, pl.pos.z, 'bad');
    return 0;
  }
  return -1;
}
// reversed hex circles pull the player in while they form, then burst; they never trap
function bossHexPull(dt) {
  const c = HEX.c;
  if (!c || !c.pull || c.state !== 'form') return;
  const dx = c.x - pl.pos.x,
    dz = c.z - pl.pos.z,
    d = Math.hypot(dx, dz);
  if (d > 0.2 && d < c.R + 3) {
    pl.kbT = Math.max(pl.kbT || 0, 0.05);
    pl.kb = [(dx / d) * 3.3, (dz / d) * 3.3];
  }
  if (c.t + dt >= c.form) {
    if (d < c.R - 0.12 && P.hp > 0) {
      spawnWave(c.x, c.z, c.R + 0.6, 0, 0xc04aff);
      spawnSparks(c.x, floorAt(c.x, c.z) + 0.8, c.z, 18, 0xd08aff, 4);
      hurtPlayer(c.m.dmg * 1.1, null);
      popup('The circle bursts!', pl.pos.x, pl.pos.y + 2, pl.pos.z, 'bad');
      SFX.hexBreak && SFX.hexBreak();
      hexEnd('fizzle');
    } else hexEnd('miss');
  }
}
function bossWind(m) {
  if (m.twin) {
    m.cdT = 0.4;
    return true;
  }
  if (!m.kit) return false;
  const k = m.kit.id,
    rage = m.phase >= 1;
  if (m.flurry > 0) {
    m.move = 'swing';
    m.windT = m.windMax = 0.22;
    return true;
  }
  if (m.affix.includes('summoner') && m.specT <= 0 && m.summoned < 6) {
    m.specT = 5 + Math.random() * 2;
    m.move = 'summon';
    m.windT = m.windMax = 0.9;
    return true;
  }
  if (!rage || m.specT > 0) return false;
  if (k === 'grubnak') {
    m.specT = 5.5 + Math.random() * 2;
    m.flurry = 3;
    m.move = 'swing';
    m.windT = m.windMax = 0.45;
    popup('Frenzy!', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.5, m.z, 'bad');
    return true;
  }
  if (k === 'skarr') {
    m.specT = 6 + Math.random() * 2;
    m.move = 'charge';
    m.slamAfter = 1;
    m.windT = m.windMax = 0.7;
    return true;
  }
  if (k === 'vilgrak' && Math.random() < 0.65) {
    m.specT = 7 + Math.random() * 2;
    m.move = 'vanish';
    m.windT = m.windMax = 0.5;
    return true;
  }
  if (k === 'gorza') {
    m.specT = 7 + Math.random() * 2;
    m.move = 'slam';
    m.quake = 3;
    m.windT = m.windMax = 0.9;
    return true;
  }
  return false;
}
function bossStrike(m, d) {
  if (m.move === 'vanish') {
    m.vanishT = 1.5;
    bossPuff(m.x, m.z);
    m.cdT = 0.5;
    return true;
  }
  if (m.move === 'swing' && (m.flurry > 0 || m.backstab)) {
    m.swingT = 0.25;
    m.lungeT = 0.16;
    SFX.swing();
    const mul = m.backstab ? 1.4 : 0.8;
    m.backstab = 0;
    if (d <= m.range + 0.65) {
      const a = Math.abs(angDiff(Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), m.yaw));
      if (a < 1.3) hurtPlayer(m.dmg * mul, m);
    }
    if (m.flurry > 0) m.flurry--;
    m.cdT = m.flurry > 0 ? 0 : 1.2;
    return true;
  }
  if (m.move === 'slam' && m.quake > 0) {
    m.swingT = 0.2;
    SFX.slam();
    shake = Math.max(shake, 0.45);
    spawnWave(m.x, m.z, 8.5, m.dmg * 0.9, 0xff7a2a);
    m.quake--;
    m.cdT = m.quake > 0 ? 0 : 1.6;
    return true;
  }
  return false;
}
function bossHurt(m, dmg, crit, heavy) {
  if (m.illusion) {
    popup('An illusion!', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.4, m.z, 'good');
    if (!EX.told.illusion) {
      EX.told.illusion = 1;
      toast('It was only an illusion. The real Krell casts a shadow.', 'gold');
    }
    killMonster(m, true);
    return null;
  }
  if (m.state === 'fakedead') {
    bossAmbush(m, 'hit');
    return dmg;
  }
  if (m.wardMax && m.ward > 0) {
    m.ward -= dmg;
    dmg *= 0.5;
    spawnSparks(m.x, floorAt(m.x, m.z) + 1 * m.sc, m.z, 5, 0x8ac8ff, 2.5);
    if (m.ward <= 0) {
      m.wardCd = 10;
      popup('Ward broken!', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.6, m.z, 'good');
      SFX.hexBreak && SFX.hexBreak();
    }
  }
  return dmg;
}
function bossCheatDeath(m, fell) {
  if (m.boss && m.kit && m.kit.id === 'morvak' && !m.faked) {
    m.faked = true;
    bossFakeDeath(m);
    return true;
  }
  return false;
}
function bossKilled(m) {
  if (m.twin) {
    bossShatter(m);
    return;
  }
  if (m.blob) m.blob.visible = false;
  if (m.wardG) m.wardG.visible = false;
  for (const o of monsters) if (o.twin && !o.dead) killMonster(o);
  if (m.kit && m.kit.id === 'morvak' && portalObj) {
    portalObj.disc.material.color.setHex(0xffffff);
    portalL.color.setHex(0x7ac8ff);
  }
}
function bossPostAnim(m, dt, moving) {
  const md = m.model,
    fy = floorAt(m.x, m.z),
    now = performance.now() / 1000;
  if (m.twin) {
    m.hb.visible = false;
    if (m.illusion && m.src) {
      m.model.skin.emissive.copy(m.src.model.skin.emissive);
    }
  }
  if (m.blob) {
    m.blob.position.set(m.x, fy + 0.03, m.z);
    m.blob.scale.setScalar(0.62 * m.sc);
  }
  // footstep dust: only real bodies raise it
  if (!m.illusion && moving && m.fallT == null) {
    const st = Math.floor(m.walkPh / PI);
    if (st !== m.stepN) {
      m.stepN = st;
      if (EX.flashes.length < 70) {
        const s = st % 2 ? 1 : -1,
          ox = Math.cos(m.yaw) * 0.18 * m.sc * s,
          oz = -Math.sin(m.yaw) * 0.18 * m.sc * s;
        exFlash(m.x + ox, fy + 0.12, m.z + oz, 0x9a8a74, 0.25 * m.sc, 0.75 * m.sc, 0.8, 0.5, 0.25, false);
      }
    }
  }
  if (m.state === 'fakedead') {
    const k = Math.min(1, m.fakeT / 0.5);
    md.g.rotation.x = ((-k * PI) / 2) * 0.92;
  } else if (m.riseT > 0) {
    m.riseT -= dt;
    md.g.rotation.x = ((-Math.max(0, m.riseT) * PI) / 2) * 0.92;
  } else if (md.g.rotation.x) md.g.rotation.x = 0;
  if (m.fadeMats) {
    const hidden = m.vanishT > 0;
    m.vis = lerp(m.vis, hidden ? 0.04 : 1, Math.min(1, dt * (hidden ? 6 : 3)));
    for (const t of m.fadeMats) {
      t.opacity = m.vis;
      t.depthWrite = m.vis > 0.6;
    }
    if (m.blob) m.blob.visible = m.vis > 0.3;
  }
  if (m.enraged && m.flashT <= 0 && !(m.burnT > 0) && !m.twin)
    md.skin.emissive.setRGB((0.05 + 0.035 * Math.sin(now * 6)) * (def.dark ? 0.4 : 1), 0.004, 0);
}
function bossEncounter(m) {
  const k = m.kit;
  if (!k) return;
  let s = ` · Gets more dangerous at ${k.ph.map((t) => Math.round(t * 100) + '%').join(' and ')} health.`;
  if (k.id === 'grath') s += ' Her purple circles pull you in: walk out before they close.';
  if (m.affix.length)
    s += ' Affixes: ' + m.affix.map((a) => `${BOSS_AFFIX[a].n} (${BOSS_AFFIX[a].tip})`).join(', ') + '.';
  $('ed').textContent += s;
}
