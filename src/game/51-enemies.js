/* ---------- enemy variants: goblin shaman, bomber goblin, shadow stalker, orc shieldbearer, elite modifiers ---------- */
// Hooks: spawnMonster -> enemySpawned, updateMonsters -> enemyFrame / enemyAI, animMonster -> enemyPostAnim,
// hurtMonster -> enemyHurt, killMonster -> enemyCheatDeath / enemyKilled, startWind -> enemyWind,
// strike -> enemyStrike, detectR -> enemyDetectR, openEncounter -> enemyEncounter. All run only for m.xt monsters.
const EX = { world: null, geo: null, mats: {}, own: [], bombs: [], flashes: [], dust: [], told: {} };
const BOMB_R = 3.2, // blast radius
  BOMB_FUSE = 1.15,
  STALK_SEE = 8; // about two tiles
function exGeo() {
  if (EX.geo) return EX.geo;
  const k = (g) => ((g.userData.keep = 1), g);
  const staff = new THREE.CylinderGeometry(0.022, 0.03, 1.25, 6);
  staff.translate(0, 0.25, 0);
  const shield = new THREE.BoxGeometry(0.56, 0.84, 0.07);
  const rim = new THREE.BoxGeometry(0.62, 0.07, 0.1);
  const rimV = new THREE.BoxGeometry(0.07, 0.9, 0.1);
  const beam = new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true);
  beam.translate(0, 0.5, 0);
  beam.rotateX(PI / 2);
  const plane = new THREE.PlaneGeometry(1, 1);
  plane.rotateX(-PI / 2);
  EX.geo = {
    staff: k(staff),
    orb: k(new THREE.SphereGeometry(0.075, 10, 8)),
    horn: k(new THREE.ConeGeometry(0.035, 0.26, 5)),
    mask: k(new THREE.SphereGeometry(0.15, 10, 6, 0, PI * 2, 0, PI * 0.5)),
    bomb: k(new THREE.SphereGeometry(0.16, 12, 10)),
    bombS: k(new THREE.SphereGeometry(0.075, 8, 6)),
    fuse: k(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 4)),
    shield: k(shield),
    rim: k(rim),
    rimV: k(rimV),
    boss: k(new THREE.SphereGeometry(0.11, 10, 6, 0, PI * 2, 0, PI * 0.5)),
    beam: k(beam),
    disc: k(new THREE.CircleGeometry(1, 40)),
    plane: k(plane),
  };
  EX.geo.disc.rotateX(-PI / 2);
  return EX.geo;
}
function exMat(key, make) {
  return EX.mats[key] || (EX.mats[key] = make());
}
function exOwn(mat) {
  EX.own.push(mat);
  return mat;
}
// per-level reset: dispose materials made for one monster, drop pending effects
function exReset() {
  EX.own.forEach((m) => m.dispose());
  EX.own = [];
  EX.bombs = [];
  EX.flashes = [];
  EX.dust = [];
  EX.world = world;
  if (typeof bossReset === 'function') bossReset();
}
function addTo(par, geo, mat, x, y, z) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x || 0, y || 0, z || 0);
  par.add(o);
  return o;
}
function exSprite(col, add) {
  return new THREE.Sprite(
    exOwn(
      new THREE.SpriteMaterial({
        map: fxTex(),
        color: col,
        transparent: true,
        depthWrite: false,
        blending: add === false ? THREE.NormalBlending : THREE.AdditiveBlending,
        fog: false,
      }),
    ),
  );
}
function enemySpawned(m, o) {
  if (EX.world !== world) exReset();
  if (o.type && ETYPE[o.type]) applyType(m, o.type);
  if (o.elite && ELITE[o.elite]) applyElite(m, o.elite);
  if (typeof bossSpawned === 'function' && (m.boss || o.twin)) bossSpawned(m, o);
}
function applyType(m, t) {
  const T = ETYPE[t],
    md = m.model,
    G = exGeo();
  m.xt = 1;
  m.type = t;
  m.name = T.names[Math.floor(Math.random() * T.names.length)];
  m.hp = m.maxHp = Math.round(m.hp * T.hp);
  m.dmg *= T.dmg;
  m.spd *= T.spd;
  m.xpMul = T.xp;
  // MON_MAT materials expect vertex colours, which these simple props lack
  const metal = exMat('iron', () => mc(0x5c5a5e, { metalness: 0.7, roughness: 0.38 }));
  if (t === 'shaman') {
    md.skin.color.setHex(0x5f8a6a).offsetHSL((Math.random() - 0.5) * 0.03, 0, 0);
    md.wpn.children.forEach((c) => (c.visible = false));
    const staff = addTo(
      md.wpn,
      G.staff,
      exMat('wood', () => mc(0x4a3420)),
      0,
      0,
      0,
    );
    staff.rotation.x = 0.1;
    m.orbM = exOwn(new THREE.MeshBasicMaterial({ color: 0x9aff7a }));
    m.orb = addTo(staff, G.orb, m.orbM, 0, 0.9, 0);
    const bone = exMat('bone', () => mc(0xd8ccb0, { roughness: 0.6 }));
    const mask = addTo(md.head, G.mask, bone, 0, 0.02, 0.1);
    mask.rotation.x = PI / 2 + 0.15;
    mask.scale.set(0.9, 0.55, 0.75);
    for (const s of [-1, 1]) {
      const h = addTo(md.head, G.horn, bone, s * 0.09, 0.2, -0.02);
      h.rotation.z = -s * 0.35;
    }
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.32;
      addTo(
        md.b,
        G.bombS,
        bone,
        Math.sin(a) * 0.16,
        0.92 - Math.abs(i - 2) * 0.03,
        0.13 + Math.cos(a) * 0.03,
      ).scale.set(0.6, 0.6, 0.6);
    }
    m.chanT = 0;
    m.chanCd = 2 + Math.random() * 2;
  } else if (t === 'bomber') {
    md.skin.color.setHex(0x8a7a3a);
    md.wpn.children.forEach((c) => (c.visible = false));
    const iron = exMat('bombIron', () => mc(0x1a1a1e, { metalness: 0.5, roughness: 0.45 })),
      rope = exMat('rope', () => mc(0x8a7046));
    const bomb = addTo(md.wpn, G.bomb, iron, 0, 0.12, 0.04);
    addTo(bomb, G.fuse, rope, 0, 0.19, 0);
    m.spark = exSprite(0xffb040);
    m.spark.scale.set(0.22, 0.22, 1);
    m.spark.position.set(0, 0.26, 0);
    bomb.add(m.spark);
    m.bombMesh = bomb;
    for (let i = 0; i < 3; i++) addTo(md.b, G.bombS, iron, (i - 1) * 0.13, 0.78 + (i === 1 ? 0.03 : 0), 0.15);
    addTo(
      md.head,
      G.mask,
      exMat('cap', () => mc(0x5a2a1a)),
      0,
      0.08,
      -0.01,
    ).scale.set(1.05, 0.8, 1.1);
    m.throwCd = 999;
  } else if (t === 'stalker') {
    md.skin.color.setHex(0x1e1828);
    const fade = new Map();
    md.g.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.isMeshBasicMaterial) {
        // eyes stay as two faint violet points: the only tell in the dark
        o.material = exMat('stalkEye', () => new THREE.MeshBasicMaterial({ color: 0xc08aff }));
        return;
      }
      if (!fade.has(o.material)) {
        const c = exOwn(o.material.clone());
        c.transparent = true;
        fade.set(o.material, c);
      }
      o.material = fade.get(o.material);
    });
    md.skin = fade.get(md.skin) || md.skin;
    m.fadeMats = [...fade.values()];
    const cl = exOwn(MON_MAT.cape.clone());
    cl.color.setHex(0x16121e);
    cl.transparent = true;
    m.fadeMats.push(cl);
    const Gg = mon_geo('goblin');
    if (Gg.cape) addTo(md.b, Gg.cape, cl);
    md.g.scale.y *= 1.06;
    m.vis = 1;
    m.throwCd = 999;
  } else if (t === 'shield') {
    md.skin.color.setHex(0x5a6650);
    const Go = mon_geo('orc');
    if (Go.helm) addTo(md.head, Go.helm, MON_MAT.metal);
    const sh = new THREE.Group();
    sh.position.set(0.12, 0.7, 0.46);
    md.b.add(sh);
    const wood = exMat('shieldWood', () => mc(0x5a3a22, { roughness: 0.85 }));
    addTo(sh, G.shield, wood);
    addTo(sh, G.rim, metal, 0, 0.42, 0);
    addTo(sh, G.rim, metal, 0, -0.42, 0);
    addTo(sh, G.rimV, metal, 0.28, 0, 0);
    addTo(sh, G.rimV, metal, -0.28, 0, 0);
    const bs = addTo(sh, G.boss, metal, 0, 0.05, 0.035);
    bs.rotation.x = PI / 2;
    addTo(sh, G.rim, metal, 0, 0.05, 0.02).scale.set(0.95, 0.6, 0.6);
    m.shieldG = sh;
    m.bashCd = 2.5;
    m.hexCd = 999;
  }
}
function applyElite(m, k) {
  const E = ELITE[k],
    md = m.model;
  m.xt = 1;
  m.elite = k;
  m.name = E.n + ' ' + m.name;
  const hm = k === 'armoured' ? 2 : 1.6;
  m.hp = m.maxHp = Math.round(m.hp * hm);
  m.dmg *= 1.15;
  m.xpMul = (m.xpMul || 1) * 2.5;
  const f = 1.12;
  m.sc *= f;
  md.g.scale.multiplyScalar(f);
  m.r = 0.3 * m.sc;
  m.range = 0.8 + 0.5 * m.sc;
  if (k === 'swift') m.spd *= 1.45;
  if (k === 'vampiric') m.vamp = 0.6;
  if (k === 'burning') m.fireCd = 2;
  m.auraCol = new THREE.Color(E.col);
  const ring = new THREE.Mesh(
    ringGeo,
    exMat(
      'aura' + k,
      () =>
        new THREE.MeshBasicMaterial({
          color: E.col,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
    ),
  );
  ring.rotation.x = -PI / 2;
  ring.userData.noLift = 1;
  world.add(ring);
  m.aura = ring;
  const glow = exSprite(E.col);
  glow.material.opacity = 0.25;
  world.add(glow);
  m.auraGlow = glow;
}
function enemyVamp(m, amt) {
  const h = Math.min(m.maxHp - m.hp, amt * m.vamp);
  if (h <= 0) return;
  m.hp += h;
  popup('+' + Math.round(h), m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.3, m.z, 'good');
}
function enemyDetectR(m, r) {
  if (m.type === 'stalker' && def.dark) return pl.torchLit ? 12 : 5;
  return r;
}
// per-frame work that is not tied to one monster's AI turn
function enemyFrame(dt) {
  if (EX.world !== world) exReset();
  for (let i = EX.bombs.length - 1; i >= 0; i--) {
    const b = EX.bombs[i];
    b.t -= dt;
    if (b.t <= 0) {
      EX.bombs.splice(i, 1);
      bombBurst(b.x, b.z, b.src);
    }
  }
  for (let i = EX.flashes.length - 1; i >= 0; i--) {
    const f = EX.flashes[i];
    f.t += dt;
    const k = f.t / f.dur;
    f.s.material.opacity = f.op * Math.max(0, 1 - k);
    const sc = f.s0 + (f.s1 - f.s0) * Math.min(1, k);
    f.s.scale.set(sc, sc, 1);
    if (f.vy) f.s.position.y += f.vy * dt;
    if (k >= 1) {
      world.remove(f.s);
      EX.flashes.splice(i, 1);
    }
  }
  for (const m of monsters) {
    if (!m.xt || m.dead) continue;
    if (m.hasteT > 0) {
      m.hasteT -= dt;
      m.cdT -= dt * 0.6;
      if (Math.random() < dt * 6) spawnSparks(m.x, floorAt(m.x, m.z) + 0.3, m.z, 1, 0xffa040, 1.4);
      if (m.hasteT <= 0) m.spd /= 1.4;
    }
    if (m.elite === 'swift') m.cdT -= dt * 0.5;
    if (m.type === 'bomber' && m.fuseT != null) {
      m.fuseT -= dt;
      const k = 1 - Math.max(0, m.fuseT) / BOMB_FUSE;
      lightReq(
        4,
        m.x,
        floorAt(m.x, m.z) + 0.9 * m.sc,
        m.z,
        0xff8a30,
        (0.6 + 1.2 * k) * (0.8 + 0.2 * Math.random()),
        5,
        2,
      );
      if (m.tele) {
        const g = 0.35 + 0.65 * Math.min(1, k * 1.6);
        m.tele.scale.setScalar(BOMB_R * g);
        m.tele.children[0].scale.setScalar(1 / g); // the rim marks the full blast radius from the start
        m.tele.material.opacity = 0.25 + 0.35 * k + 0.15 * Math.sin(performance.now() / 45);
        m.tele.position.set(m.x, floorAt(m.x, m.z) + 0.06, m.z);
      }
      if (m.fuseT <= 0) {
        m.xpMul = 0;
        bombBurst(m.x, m.z, m);
      }
    }
    if (m.chanCd != null) m.chanCd -= dt;
    if (m.bashCd != null) m.bashCd -= dt;
    if (m.guardT > 0) m.guardT -= dt;
    if (m.elite === 'burning' && m.state === 'fight') {
      m.fireCd -= dt;
      const d = Math.hypot(pl.pos.x - m.x, pl.pos.z - m.z);
      if (m.fireCd <= 0 && d < 5 && m.stunT <= 0) {
        m.fireCd = 3.6 + Math.random();
        spawnWave(m.x, m.z, 3.4, m.dmg * 0.55, 0xff5a1a);
        SFX.sizzle && SFX.sizzle();
      }
    }
  }
  if (typeof bossFrame === 'function') bossFrame(dt);
}
// returns a movement speed if this frame's AI is handled here, or -1 to fall through to the default AI
function enemyAI(m, dt, dx, dz, d) {
  let r = -1;
  if (typeof bossAI === 'function' && (m.boss || m.twin)) {
    r = bossAI(m, dt, dx, dz, d);
    if (r >= 0) return r;
  }
  if (m.type === 'shaman') return shamanAI(m, dt, dx, dz, d);
  if (m.type === 'bomber') return bomberAI(m, dt, dx, dz, d);
  if (m.type === 'shield') return shieldAI(m, dt, dx, dz, d);
  if (m.type === 'stalker') m.throwCd = 999;
  return r;
}
function stepAway(m, dx, dz, d, dt, spd) {
  const ox = m.x,
    oz = m.z;
  moveEnt(m, (-dx / d) * spd * dt, (-dz / d) * spd * dt);
  m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 8);
  return Math.hypot(m.x - ox, m.z - oz) > 0.001 ? spd : 0;
}
/* goblin shaman: keeps its distance, channels heal or haste onto allies */
function shamanAlly(m) {
  let best = null,
    bs = -1;
  for (const o of monsters) {
    if (o === m || o.dead || o.fallT != null || o.illusion || o.mirror || o.type === 'shaman') continue;
    if (o.boss && o.state === 'dormant') continue;
    const d = Math.hypot(o.x - m.x, o.z - m.z);
    if (d > 11 || !los(m.x, m.z, o.x, o.z)) continue;
    const hurt = 1 - o.hp / o.maxHp,
      fighting = o.state === 'fight' || o.state === 'chase';
    let s = hurt > 0.2 ? 2 + hurt : fighting && !(o.hasteT > 0) ? 1 : -1;
    if (o.boss) s += 0.5;
    if (s > bs) {
      bs = s;
      best = o;
    }
  }
  if (!best || bs < 0) return null;
  return { o: best, kind: bs >= 2 ? 'heal' : 'haste' };
}
function shamanFx(m, on) {
  if (!m.chanFx) {
    if (!on) return;
    const G = exGeo();
    const disc = new THREE.Mesh(
      G.plane,
      exOwn(
        new THREE.MeshBasicMaterial({
          map: hexTex(),
          color: 0x6aff3c,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
    disc.userData.noLift = 1;
    const beam = new THREE.Mesh(
      G.beam,
      exOwn(
        new THREE.MeshBasicMaterial({
          color: 0x6aff3c,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
    beam.userData.noLift = 1;
    world.add(disc, beam);
    m.chanFx = { disc, beam };
  }
  m.chanFx.disc.visible = m.chanFx.beam.visible = on;
}
function shamanCancel(m) {
  if (!(m.chanT > 0)) return;
  m.chanT = 0;
  m.move = '';
  m.windT = 0;
  m.chanCd = 2.5;
  shamanFx(m, false);
  if (m.orbM) m.orbM.color.setHex(0x9aff7a);
}
function shamanAI(m, dt, dx, dz, d) {
  if (m.state !== 'fight' || m.stunT > 0) {
    if (m.stunT > 0) shamanCancel(m);
    return -1;
  }
  if (m.chanT > 0) {
    const c = m.chan,
      o = c.o;
    m.chanT -= dt;
    m.windT = Math.max(0.01, m.chanT);
    m.yaw = turnTo(m.yaw, Math.atan2(o.x - m.x, o.z - m.z), dt * 8);
    const fx = m.chanFx,
      fy = floorAt(o.x, o.z),
      t = performance.now() / 1000;
    fx.disc.position.set(o.x, fy + 0.06, o.z);
    const ds = 1.1 * o.sc * (1 + 0.06 * Math.sin(t * 9));
    fx.disc.scale.set(ds, 1, ds);
    fx.disc.rotation.y += dt * 2.4;
    m.orb.getWorldPosition(tmpV);
    fx.beam.position.copy(tmpV);
    const tx = o.x,
      ty = fy + 0.9 * o.sc,
      tz = o.z;
    fx.beam.lookAt(tx, ty, tz);
    fx.beam.scale.set(1 + 0.4 * Math.sin(t * 30), 1, Math.hypot(tx - tmpV.x, ty - tmpV.y, tz - tmpV.z));
    if (o.dead || Math.hypot(o.x - m.x, o.z - m.z) > 13) {
      shamanCancel(m);
      return 0;
    }
    if (m.chanT <= 0) {
      if (c.kind === 'heal') {
        const h = Math.min(o.maxHp - o.hp, o.maxHp * (o.boss ? 0.08 : 0.35));
        o.hp += h;
        popup('+' + Math.round(h), o.x, fy + 1.5 * o.sc + 0.3, o.z, 'good');
        spawnSparks(o.x, fy + 0.8 * o.sc, o.z, 14, 0x8aff6a, 2.6);
      } else {
        if (!(o.hasteT > 0)) o.spd *= 1.4;
        o.hasteT = 7;
        popup('Hastened', o.x, fy + 1.5 * o.sc + 0.3, o.z, 'bad');
        spawnSparks(o.x, fy + 0.8 * o.sc, o.z, 14, 0xffa040, 2.6);
      }
      m.chanT = 0;
      m.windT = 0;
      m.move = '';
      m.chanCd = 5 + Math.random() * 2.5;
      shamanFx(m, false);
      m.orbM.color.setHex(0x9aff7a);
    }
    return 0;
  }
  if (m.windT > 0) return -1;
  if (m.chanCd <= 0) {
    const a = shamanAlly(m);
    if (a) {
      m.chan = a;
      m.chanT = a.kind === 'heal' ? 1.7 : 1.3;
      m.move = 'hex';
      m.windT = m.windMax = m.chanT;
      shamanFx(m, true);
      const col = a.kind === 'heal' ? 0x6aff3c : 0xff9a2a;
      m.chanFx.disc.material.color.setHex(col);
      m.chanFx.beam.material.color.setHex(col);
      m.orbM.color.setHex(col);
      SFX.hexCast();
      return 0;
    } else m.chanCd = 1;
  }
  if (d < 2.3) return -1; // cornered: fight with the knife
  if (d < 6) return stepAway(m, dx, dz, d, dt, m.spd * 0.85);
  if (d > 9.5) return seek(m, pl.pos.x, pl.pos.z, dt, m.spd);
  m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 6);
  if (canThrow(m, d)) startThrow(m);
  return 0;
}
/* bomber goblin: rushes in, primes its bomb, and bursts */
function bomberAI(m, dt, dx, dz, d) {
  m.throwCd = 999;
  if (m.fuseT != null) {
    m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 4);
    m.windT = 0.5;
    m.windMax = 1;
    m.move = 'slam';
    return 0;
  }
  if (m.state !== 'fight' || m.stunT > 0) return -1;
  if (d < 2.4) {
    bomberPrime(m);
    return 0;
  }
  return seek(m, pl.pos.x, pl.pos.z, dt, m.spd * 1.15);
}
function bomberPrime(m) {
  if (m.fuseT != null) return;
  m.fuseT = BOMB_FUSE;
  const t = new THREE.Mesh(
    exGeo().disc,
    exOwn(
      new THREE.MeshBasicMaterial({
        color: 0xff3018,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  t.userData.noLift = 1;
  const edge = new THREE.Mesh(
    ringGeo,
    exMat(
      'teleEdge',
      () =>
        new THREE.MeshBasicMaterial({
          color: 0xff1a0a,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          fog: false,
        }),
    ),
  );
  edge.rotation.x = -PI / 2;
  edge.position.y = 0.01;
  edge.scale.setScalar(1 / 0.35);
  t.add(edge);
  world.add(t);
  m.tele = t;
  t.scale.setScalar(BOMB_R * 0.35);
  t.position.set(m.x, floorAt(m.x, m.z) + 0.06, m.z);
  SFX.sizzle && SFX.sizzle();
  popup('Fuse lit!', m.x, floorAt(m.x, m.z) + 1.8, m.z, 'bad');
  if (!EX.told.bomb) {
    EX.told.bomb = 1;
    toast('A bomb is about to burst! Get out of the red circle.', 'bad');
  }
}
function exFlash(x, y, z, col, s0, s1, dur, op, vy, add) {
  const s = exSprite(col, add);
  s.position.set(x, y, z);
  s.scale.set(s0, s0, 1);
  s.material.opacity = op;
  world.add(s);
  EX.flashes.push({ s, t: 0, dur, s0, s1, op, vy });
  return s;
}
function bombBurst(x, z, src) {
  const fy = floorAt(x, z),
    dmg = src ? src.dmg : 20 + li * 4;
  if (src && src.tele) {
    world.remove(src.tele);
    src.tele = null;
  }
  spawnWave(x, z, BOMB_R, 0, 0xff8a2a);
  exFlash(x, fy + 1, z, 0xffb050, 1, 5.5, 0.45, 1);
  exFlash(x, fy + 0.6, z, 0xff5a1a, 0.8, 4, 0.6, 0.9);
  exFlash(x, fy + 1.2, z, 0x302820, 1.2, 4.5, 1.6, 0.6, 1.2, false);
  spawnSparks(x, fy + 0.6, z, 26, 0xffa040, 7);
  SFX.slam();
  noise(0.5, 0.5, 260, 0.8, 'lowpass', 90);
  const pd = Math.hypot(pl.pos.x - x, pl.pos.z - z);
  shake = Math.max(shake, pd < 10 ? 0.7 : 0.3);
  if (pd < BOMB_R + 0.3) {
    const pt = pl.parryT;
    pl.parryT = 0;
    if (hurtPlayer(dmg * (1 - (0.4 * pd) / BOMB_R), null)) {
      const k = pd || 1;
      pl.kbT = 0.3;
      pl.kb = [((pl.pos.x - x) / k) * 10, ((pl.pos.z - z) / k) * 10];
    }
    pl.parryT = pt;
  }
  for (const o of monsters.slice()) {
    if (o === src || o.dead || o.fallT != null || (o.boss && o.state === 'dormant')) continue;
    const od = Math.hypot(o.x - x, o.z - z);
    if (od > BOMB_R + o.r) continue;
    if (o.type === 'bomber' && o.fuseT == null) {
      bomberPrime(o);
      o.fuseT = 0.35;
    }
    hurtMonster(o, dmg * 0.8 * (o.boss ? 0.5 : 1) * (1 - (0.4 * od) / BOMB_R), false, true);
    const k = od || 1,
      kb = o.boss ? 2 : o.kind === 'orc' ? 6 : 9;
    o.kbx = ((o.x - x) / k) * kb;
    o.kbz = ((o.z - z) / k) * kb;
  }
  if (src && !src.dead) {
    src.fuseT = null;
    killMonster(src, true);
    src.gone = true;
    world.remove(src.model.g);
  }
}
/* orc shieldbearer: slow to turn, blocks from the front, bashes */
function shieldFront(m) {
  if (m.stunT > 0 || m.guardT > 0 || m.state === 'wander' || m.state === 'confused') return false;
  const a = Math.abs(angDiff(Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), m.yaw));
  return a < 1.05;
}
function shieldAI(m, dt, dx, dz, d) {
  m.hexCd = 999;
  if (m.state !== 'fight' || m.stunT > 0 || m.charging > 0) return -1;
  const want = Math.atan2(dx, dz),
    turn = dt * (m.elite === 'swift' ? 3.4 : 2.3);
  if (m.windT > 0) {
    m.windT -= dt;
    m.yaw = turnTo(m.yaw, want, turn * 0.7);
    if (m.windT <= 0) strike(m, d);
    return 0;
  }
  if (m.lungeT > 0) m.lungeT -= dt;
  if (d > m.range) {
    const y0 = m.yaw,
      s = seek(m, pl.pos.x, pl.pos.z, dt, m.spd);
    m.yaw = turnTo(y0, m.yaw, turn);
    return s;
  }
  m.yaw = turnTo(m.yaw, want, turn);
  if (m.cdT <= 0 && Math.abs(angDiff(want, m.yaw)) < 0.7) {
    if (m.bashCd <= 0) {
      m.move = 'bash';
      m.windT = m.windMax = 0.6;
      m.bashCd = 4 + Math.random() * 2;
      m.atkN++;
    } else startWind(m);
  }
  return 0;
}
function enemyWind(m) {
  if (typeof bossWind === 'function' && (m.boss || m.twin)) return bossWind(m);
  return false;
}
function enemyStrike(m, d) {
  if (m.move === 'bash') {
    m.swingT = 0.25;
    m.bashT = 0.3;
    SFX.slam();
    const a = Math.abs(angDiff(Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), m.yaw));
    if (d <= m.range + 0.9 && a < 1.1) {
      if (hurtPlayer(m.dmg * 0.8, m)) {
        const k = d || 1;
        pl.kbT = 0.35;
        pl.kb = [((pl.pos.x - m.x) / k) * 12, ((pl.pos.z - m.z) / k) * 12];
        shake = Math.max(shake, 0.35);
      }
    }
    m.cdT = 1.3;
    return true;
  }
  if (typeof bossStrike === 'function' && (m.boss || m.twin)) return bossStrike(m, d);
  return false;
}
// damage filter: return the damage to apply, or null to swallow the hit entirely (no number, no flinch)
function enemyHurt(m, dmg, crit, heavy) {
  if (typeof bossHurt === 'function' && (m.boss || m.twin)) {
    dmg = bossHurt(m, dmg, crit, heavy);
    if (dmg == null) return null;
  }
  if (m.type === 'shaman') shamanCancel(m);
  if (m.type === 'stalker') m.revealT = 1.6;
  if (m.elite === 'armoured') dmg *= 0.6;
  if (m.type === 'shield' && shieldFront(m)) {
    const fy = floorAt(m.x, m.z),
      sx = m.x + Math.sin(m.yaw) * 0.6 * m.sc,
      sz = m.z + Math.cos(m.yaw) * 0.6 * m.sc;
    if (heavy) {
      m.guardT = 2.2;
      popup('Guard broken!', m.x, fy + 1.5 * m.sc + 0.4, m.z, 'good');
      spawnSparks(sx, fy + 1 * m.sc, sz, 16, 0xffe0a0, 4);
      SFX.hexBreak && SFX.hexBreak();
      if (!EX.told.guard) {
        EX.told.guard = 1;
        toast('Its guard is broken! Strike now.', 'gold');
      }
      return dmg;
    }
    spawnSparks(sx, fy + 1 * m.sc, sz, 8, 0xfff0c0, 3);
    SFX.parry();
    popup('Blocked', m.x, fy + 1.5 * m.sc + 0.4, m.z, '');
    if (!EX.told.block) {
      EX.told.block = 1;
      toast('The shield blocks you. Circle behind it, or use Lunge or Skybreaker to break its guard.', 'gold');
    }
    m.hp -= dmg * 0.15;
    m.hurtT = 3;
    if (m.state !== 'fight') {
      m.state = 'fight';
      m.cdT = 0.5;
    }
    if (m.hp <= 0) killMonster(m);
    return null;
  }
  return dmg;
}
// spell and turned-foe damage (Wormhole, Mirror Curse; spells/b.js hurtMonsterBy): the boss ward, Krell's illusions,
// armoured elites and the shieldbearer's shield apply too. a: the monster striking, or null for the Wormhole's maw.
function enemySpellHurt(m, dmg, a) {
  if (typeof bossHurt === 'function' && (m.boss || m.twin)) {
    dmg = bossHurt(m, dmg, false, false);
    if (dmg == null) return null;
  }
  if (m.elite === 'armoured') dmg *= 0.6;
  if (m.type === 'shield' && !(m.guardT > 0)) {
    // a foe striking the front of the shield is blocked like the player is; the maw tears at it from every side,
    // but the braced shield still takes half
    const front = a && !(m.stunT > 0) && Math.abs(angDiff(Math.atan2(a.x - m.x, a.z - m.z), m.yaw)) < 1.05;
    if (front || !a) {
      dmg *= front ? 0.15 : 0.5;
      const now = performance.now();
      if (!(m.blkPop > now)) {
        m.blkPop = now + 700;
        popup('Blocked', m.x, floorAt(m.x, m.z) + 1.5 * m.sc + 0.4, m.z, '');
      }
    }
  }
  return dmg;
}
function enemyCheatDeath(m, fell) {
  if (typeof bossCheatDeath === 'function' && (m.boss || m.twin)) return bossCheatDeath(m, fell);
  return false;
}
function enemyKilled(m, fell) {
  if (m.chanFx) shamanFx(m, false);
  if (m.tele) {
    world.remove(m.tele);
    m.tele = null;
  }
  if (m.aura) {
    world.remove(m.aura);
    world.remove(m.auraGlow);
  }
  if (m.type === 'bomber' && m.fuseT != null) {
    // a primed bomb still goes off where it fell
    m.fuseT = null;
    EX.bombs.push({ x: m.x, z: m.z, t: 0.3, src: null });
  }
  if (m.type === 'stalker' && m.fadeMats) m.fadeMats.forEach((t) => (t.opacity = 1));
  if (m.elite && !m.summon && !fell) {
    addGroundItem({ k: 'coins', a: Math.round((12 + Math.random() * 14) * (1 + li * 0.35)) }, m.x + 0.6, m.z);
    if (Math.random() < 0.4) addGroundItem({ k: 'potion', id: 'minor', a: 1 }, m.x - 0.6, m.z);
    if (Math.random() < 0.22)
      addGroundItem(
        Math.random() < 0.5
          ? { k: 'weapon', id: rollWeapon(li * 0.9 + 0.8) }
          : { k: 'gear', id: rollGear(li * 0.9 + 0.6) },
        m.x,
        m.z + 0.7,
      );
  }
  if (typeof bossKilled === 'function' && (m.boss || m.twin)) bossKilled(m, fell);
}
function enemyPostAnim(m, dt, moving) {
  const md = m.model,
    fy = floorAt(m.x, m.z),
    now = performance.now() / 1000;
  if (m.shieldG) {
    const p = m.move === 'bash' && m.windT > 0 ? 1 - m.windT / m.windMax : 0,
      b = (m.bashT || 0) > 0 ? m.bashT / 0.3 : 0,
      down = m.guardT > 0 || m.stunT > 0;
    if (m.bashT > 0) m.bashT -= dt;
    md.armL.rotation.x = down ? -0.4 : -1.15;
    if (md.elbowL) md.elbowL.rotation.x = down ? -0.2 : -0.8;
    m.shieldG.position.set(0.12, down ? 0.5 : 0.7, 0.46 - 0.18 * p + 0.3 * b);
    m.shieldG.rotation.set(down ? 0.6 : 0, down ? -0.5 : 0, 0);
  }
  if (m.type === 'bomber' && m.spark) {
    const s = (m.fuseT != null ? 0.38 : 0.2) * (0.75 + 0.5 * Math.random());
    m.spark.scale.set(s, s, 1);
    if (m.fuseT != null) {
      md.b.rotation.x = 0.25;
      md.b.position.y = -0.06 + Math.sin(now * 40) * 0.015;
    }
  }
  if (m.type === 'stalker') {
    const d = Math.hypot(pl.pos.x - m.x, pl.pos.z - m.z);
    m.revealT = Math.max(0, (m.revealT || 0) - dt);
    const seen = !def.dark || pl.torchLit || d < STALK_SEE || m.revealT > 0 || m.swingT > 0;
    m.vis = lerp(m.vis, seen ? 1 : 0.06, Math.min(1, dt * 5));
    for (const t of m.fadeMats) {
      t.opacity = m.vis;
      t.depthWrite = m.vis > 0.6;
    }
    if (m.vis < 0.5) {
      m.hb.visible = false;
      m.alert.visible = false;
    }
  }
  if (m.aura) {
    const s = (0.75 + 0.08 * Math.sin(now * 5 + m.walkPh)) * m.sc;
    m.aura.position.set(m.x, fy + 0.05, m.z);
    m.aura.scale.set(s, s, 1);
    m.auraGlow.position.set(m.x, fy + 0.8 * m.sc, m.z);
    const g = 1.5 * m.sc * (0.9 + 0.1 * Math.sin(now * 3.3));
    m.auraGlow.scale.set(g, g * 1.3, 1);
    if (m.flashT <= 0 && !(m.burnT > 0))
      md.skin.emissive.copy(m.auraCol).multiplyScalar(0.12 + 0.05 * Math.sin(now * 4));
    if (m.elite === 'burning' && Math.random() < dt * 10)
      spawnSparks(m.x + (Math.random() - 0.5) * 0.5, fy + 0.3 + Math.random() * m.sc, m.z, 1, 0xff7a2a, 1.2);
  }
  if (typeof bossPostAnim === 'function' && (m.boss || m.twin)) bossPostAnim(m, dt, moving);
}
// encounter card: name, kicker, counter tips
function enemyEncounter(m) {
  const T = m.type && ETYPE[m.type];
  if (T && !m.boss) {
    $('ek').textContent = T.kicker;
    $('ed').textContent = `${T.label} · ${Math.ceil(m.hp)} health · hits for about ${Math.round(m.dmg)} · ${T.tip}`;
  }
  if (m.elite) {
    $('ek').textContent = 'An elite foe, wreathed in power';
    $('ed').textContent += ' · ' + ELITE[m.elite].tip + ' Elites give more experience and loot.';
  }
  if (typeof bossEncounter === 'function' && m.boss) bossEncounter(m);
}
/* test-only hook additions (?test): spawn a variant or elite near the player */
setTimeout(() => {
  if (typeof window === 'undefined' || !window.__DD_TEST__) return;
  Object.assign(window.__DD_TEST__, {
    spawnEnemy(type, opt) {
      opt = opt || {};
      const T = ETYPE[type],
        kind = T ? T.base : type === 'orc' ? 'orc' : 'goblin',
        dist = opt.dist || 3,
        a = pl.yaw + (opt.ang || 0);
      let x = pl.pos.x + Math.sin(a) * dist,
        z = pl.pos.z + Math.cos(a) * dist;
      if (collides(x, z, 0.4)) {
        x = pl.pos.x;
        z = pl.pos.z;
      }
      const m = spawnMonster(kind, x, z, { type: T ? type : undefined, elite: opt.elite, summon: !!opt.summon });
      m.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
      if (opt.state) m.state = opt.state;
      return { name: m.name, hp: m.hp, type: m.type || null, elite: m.elite || null, idx: monsters.indexOf(m) };
    },
    monsterInfo: () =>
      monsters.map((m) => ({
        name: m.name,
        kind: m.kind,
        type: m.type || null,
        elite: m.elite || null,
        boss: m.boss,
        hp: m.hp,
        maxHp: m.maxHp,
        dead: m.dead,
        state: m.state,
        x: m.x,
        z: m.z,
        illusion: !!m.illusion,
        mirror: !!m.mirror,
        phase: m.phase || 0,
        chan: m.chanT > 0 ? m.chan.kind : null,
        hasted: m.hasteT > 0,
        vis: m.vis == null ? 1 : m.vis,
      })),
    hurtMonster: (i, dmg, heavy) => {
      const m = monsters[i];
      if (m) hurtMonster(m, dmg, false, !!heavy);
      return m ? m.hp : null;
    },
    player: () => ({ x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw, hp: P.hp, torchLit: pl.torchLit }),
    setPlayer: (x, z, yaw) => {
      pl.pos.x = x;
      pl.pos.z = z;
      if (yaw != null) pl.yaw = yaw;
      camInit = false;
    },
    // remove every non-boss monster (for clean screenshots and scripted fights)
    clearMonsters: () => {
      for (const m of monsters)
        if (!m.boss && !m.dead) {
          m.dead = m.gone = true;
          m.hb.visible = m.alert.visible = false;
          world.remove(m.model.g);
          enemyKilled(m, true);
        }
    },
    setTorch: (on) => {
      pl.torchLit = !!on;
      if (on && pl.fuel <= 0) pl.fuel = TORCH_FUEL;
    },
    setHp: (v) => {
      P.hp = v;
    },
    // put the player in the boss room facing the warden and start the fight; optionally set its HP fraction
    fightBoss: (frac) => {
      if (!boss) return null;
      pl.pos.x = boss.x - 5;
      pl.pos.z = boss.z;
      pl.yaw = PI / 2;
      camInit = false;
      boss.state = 'fight';
      boss.cdT = 1;
      if (frac != null) boss.hp = boss.maxHp * frac;
      return { name: boss.name, hp: boss.hp, maxHp: boss.maxHp, kit: boss.kit && boss.kit.id, affix: boss.affix || [] };
    },
    bossInfo: () =>
      boss && {
        name: boss.name,
        hp: boss.hp,
        maxHp: boss.maxHp,
        state: boss.state,
        phase: boss.phase,
        kit: boss.kit && boss.kit.id,
        affix: boss.affix || [],
        fake: !!BX.fake,
        portalActive: map.portalActive,
        portal: map.portal,
        x: boss.x,
        z: boss.z,
      },
  });
}, 0);
