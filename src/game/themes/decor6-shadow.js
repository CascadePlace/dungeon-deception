function decorShadow(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS;
  // sorcerer's labyrinth: levitating stones over glowing rune circles, floating dark crystal shards, violet-flame braziers, silver chains, rune obelisks
  const obs = themeStd(0x0c0912, { roughness: 0.12, metalness: 0.3, emissive: 0x10061c }),
    obsD = themeStd(0x0c0912, { roughness: 0.15, metalness: 0.3, side: THREE.DoubleSide }),
    cryM = themeMat(
      'shCry',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x220c40,
          emissive: 0x6a24d8,
          emissiveIntensity: 0.6,
          roughness: 0.08,
          metalness: 0.35,
          flatShading: true,
        }),
    ),
    silM = themeStd(0xc4c0d4, { metalness: 0.7, roughness: 0.26 }),
    fireM = [0x9a50ff, 0xd0a8ff, 0x6a30f0].map((c, i) =>
      themeMat(
        'shFire' + i,
        () =>
          new THREE.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
      ),
    ),
    sigM = themeMat(
      'sigilM',
      () =>
        new THREE.MeshBasicMaterial({
          color: 0x8a40ff,
          transparent: true,
          opacity: 0.4,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
    ),
    qs = [0, 1, 2].map((i) =>
      decorTri(
        'rune' + i,
        themeMat(
          'runeM' + i,
          () =>
            new THREE.MeshBasicMaterial({
              map: THEME_TX.runes,
              color: 0xc890ff,
              transparent: true,
              opacity: 0.8,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              side: THREE.DoubleSide,
            }),
        ),
      ),
    );
  qs.forEach((q, i) => S.pulse.push({ m: q.mat, b: 0.8, a: 0.3, s: 1.3 + i * 0.17, p: i * 2.1 }));
  fireM.forEach((m, i) => S.pulse.push({ m, b: [0.5, 0.6, 0.42][i], a: 0.28, s: 7.3 + i * 2.9, p: i * 1.7 }));
  S.pulse.push({ m: sigM, b: 0.4, a: 0.3, s: 1.1, p: 0.6 });
  const uvOf = (gi) => {
    const u0 = (gi % 3) / 3,
      u1 = u0 + 1 / 3,
      v0 = 1 - (((gi / 3) | 0) + 1) / 2,
      v1 = v0 + 0.5;
    return [u0, v0, u1, v0, u1, v1, u0, v1];
  };
  const link = decorB('shLink', G.link, silM),
    pedC = decorB('shPed', G.cyl, obs),
    box = decorB('shBox', G.box, obs),
    bowl = decorB('shBowl', G.bowl, obsD),
    ringS = decorB('shRingS', G.ringT, silM),
    boxS = decorB('shBoxS', G.box, silM),
    tip = decorB('shTip', G.cone, obs),
    cry = decorB('shCryS', G.shard, cryM),
    obsSh = decorB('shObsS', G.shard, obs),
    sig = decorB('sigil', G.ring, sigM),
    sigL = decorB('sigLn', G.box, sigM),
    fl = fireM.map((m, i) => decorB('shFl' + i, G.cone, m));
  let ng = 0;
  const glow = (o) => {
    if (ng < 12) {
      S.glows.push(o);
      ng++;
    }
  };
  // three bobbing groups (own instanced meshes, lifted by a pulse entry whose "opacity" setter moves the group)
  const bob = [0, 1, 2].map(() => ({})),
    bB = (ph, key, geo, mat) => bob[ph][key] || (bob[ph][key] = { geo, mat, m: [], c: null });
  const _q = new THREE.Quaternion(),
    _e = new THREE.Euler(),
    _f = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI);
  const bipy = (b, F, lx, ly, lz, rad, h, rx, ry, rz) => {
    decorAdd(b, F, lx, ly, lz, rx, ry, rz, rad, h, rad);
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e).multiply(_f);
    _e.setFromQuaternion(_q);
    decorAdd(b, F, lx, ly, lz, _e.x, _e.y, _e.z, rad, h * 0.55, rad);
  };
  const chain = (b, F, lx, lz, yTop, yBot, s) => {
    const sp = 0.09 * s,
      n = Math.floor((yTop - yBot) / sp);
    for (let j = 0; j < n; j++)
      decorAdd(b, F, lx, yTop - j * sp, lz, 0, ((j % 2) * PI) / 2, 0, 0.026 * s, 0.048 * s, 0.026 * s);
    return yTop - n * sp;
  };
  const brazier = (F, lx, lz, coll) => {
    const [x, z] = D.wp(F, lx, lz),
      B = { x, z, yaw: F.yaw, y: F.y };
    if (!D.ok(x, z, 0.55)) return false;
    decorAdd(pedC, B, 0, 0, 0, 0, 0, 0, 0.3, 0.08, 0.3);
    decorAdd(pedC, B, 0, 0.08, 0, 0, 0, 0, 0.21, 0.06, 0.21);
    decorAdd(pedC, B, 0, 0.14, 0, 0, 0, 0, 0.085, 0.64, 0.085);
    decorAdd(ringS, B, 0, 0.3, 0, 0, 0, 0, 0.1);
    decorAdd(ringS, B, 0, 0.7, 0, 0, 0, 0, 0.1);
    decorAdd(bowl, B, 0, 0.95, 0, 0, 0, 0, 0.34, 0.2, 0.34);
    decorAdd(ringS, B, 0, 0.95, 0, 0, 0, 0, 0.35);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + rf(0, 0.8);
      decorAdd(
        cry,
        B,
        Math.cos(a) * 0.13,
        0.8,
        Math.sin(a) * 0.13,
        Math.sin(a) * 0.4,
        0,
        -Math.cos(a) * 0.4,
        0.05,
        rf(0.16, 0.26),
        0.05,
      );
    }
    decorAdd(fl[0], B, 0, 0.86, 0, rf(-0.06, 0.06), rf(0, 6), rf(-0.06, 0.06), 0.19, 0.66, 0.19);
    decorAdd(fl[2], B, 0, 0.86, 0, 0, rf(0, 6), 0, 0.15, 0.5, 0.15);
    decorAdd(fl[1], B, 0, 0.86, 0, 0, rf(0, 6), 0, 0.07, 0.32, 0.07);
    decorHalo('vfl', 0xa060ff, 1.6, 0.32, x, F.y + 1.2, z);
    decorHalo('vflC', 0xe8d4ff, 0.4, 0.9, x, F.y + 1.02, z);
    glow({ x, y: F.y + 1.5, z, c: 0xa060ff, i: 1.4, d: 7.5, fl: 1 });
    if (coll) props.push({ x, z, r: 0.42 });
    D.mark(x, z, 0.9);
    return true;
  };
  // rune circle on the floor (two rings, hexagram, rune glyphs), optionally with a levitating stone or crystal above it
  const circle = (t, lift) => {
    const F = { x: t.x, z: t.z, yaw: 0, y: t.y },
      R = 1.3,
      ri = R * 0.62,
      q = qs[rI(0, 2)];
    decorAdd(sig, F, 0, 0.02, 0, 0, 0, 0, R, 1, R);
    decorAdd(sig, F, 0, 0.022, 0, 0, 0, 0, R * 0.7, 1, R * 0.7);
    for (let tr = 0; tr < 2; tr++)
      for (let m = 0; m < 3; m++) {
        const am = (tr * PI) / 3 + (m * 2 * PI) / 3 + PI / 3,
          th = am + PI / 2;
        decorAdd(
          sigL,
          F,
          Math.cos(am) * ri * 0.5,
          0.024,
          Math.sin(am) * ri * 0.5,
          0,
          -th,
          0,
          ri * Math.sqrt(3),
          0.004,
          0.03,
        );
      }
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * PI * 2 + PI / 6,
        cx = Math.cos(a) * R * 0.84,
        cz = Math.sin(a) * R * 0.84,
        s = 0.15;
      decorQuad(
        q,
        F,
        [
          [cx - s, 0.025, cz + s],
          [cx + s, 0.025, cz + s],
          [cx + s, 0.025, cz - s],
          [cx - s, 0.025, cz - s],
        ],
        uvOf(rI(0, 5)),
      );
    }
    glow({ x: t.x, y: t.y + 0.6, z: t.z, c: 0x8a40ff, i: 0.7, d: 5 });
    const top = WH - t.y,
      ly = Math.min(2.1, top - 1.1);
    if (!lift || ly < 1.6) return;
    const ph = rI(0, 2),
      bO = bB(ph, 'stone', G.ico, obs),
      bC = bB(ph, 'cry', G.shard, cryM),
      bL = bB(ph, 'link', G.link, silM);
    if (r() < 0.55) {
      decorAdd(bO, F, 0, ly, 0, rf(0, 3), rf(0, 3), rf(0, 3), 0.34, 0.5, 0.3);
      decorAdd(bO, F, 0, ly - 0.42, 0, rf(0, 3), rf(0, 3), rf(0, 3), 0.14, 0.2, 0.13);
      if (r() < 0.45) for (const s of [-0.13, 0.13]) chain(bL, F, s, 0, top + 0.12, ly + 0.36, 1);
    } else bipy(bC, F, 0, ly, 0, 0.17, 0.62, rf(-0.15, 0.15), rf(0, 6), rf(-0.15, 0.15));
    const n = rI(4, 7);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * PI * 2 + rf(0, 0.5);
      decorAdd(
        r() < 0.5 ? bO : bC,
        F,
        Math.cos(a) * rf(0.6, 0.85),
        ly + rf(-0.3, 0.25),
        Math.sin(a) * rf(0.6, 0.85),
        rf(0, 3),
        rf(0, 3),
        rf(0, 3),
        rf(0.05, 0.1),
      );
    }
    decorHalo('shLev', 0x9a60ff, 2.2, 0.16, t.x, t.y + ly, t.z);
  };

  for (const f of D.faces) {
    // floating crystal shards drifting beside the walls
    if (r() < 0.13 * k && WH - f.y > 2.8) {
      const lx = rf(-1.2, 1.2),
        [x, z] = D.wp(f, lx, 0.5);
      if (D.ok(x, z, 0.45)) {
        const ph = rI(0, 2),
          isC = r() < 0.7,
          b = bB(ph, isC ? 'cry' : 'obsS', G.shard, isC ? cryM : obs),
          ly = rf(1.5, Math.min(2.5, WH - f.y - 0.6)),
          n = rI(2, 3);
        for (let j = 0; j < n; j++)
          bipy(
            b,
            f,
            lx + rf(-0.3, 0.3),
            ly + rf(-0.25, 0.25),
            rf(0.35, 0.65),
            rf(0.05, 0.085),
            rf(0.16, 0.32),
            rf(-0.5, 0.5),
            rf(0, 6),
            rf(-0.5, 0.5),
          );
        decorHalo('shSh', 0x9a60ff, 1.1, 0.22, x, f.y + ly, z);
        D.mark(x, z, 0.5);
      }
    }
    // thin silver chains from the void with a crystal pendant
    if (f.t.kind === 'corr' && r() < 0.07 * k && WH - f.y > 3) {
      const lx = rf(-1.4, 1.4),
        lz = rf(0.3, 0.55),
        C0 = D.C(f),
        yb = Math.max(f.y + 2.2, WH - rf(0.9, 1.6)),
        e = chain(link, C0, lx, lz, WH + 0.04, yb, 1);
      if (e < WH - 0.4) decorAdd(cry, C0, lx, e - 0.03, lz, PI, 0, 0, 0.04, 0.16, 0.04);
    }
  }

  // rooms: rune circles (some with levitating stones), drifting shards under the void
  for (const t of D.tiles) {
    if ((t.kind !== 'cell' && t.kind !== 'boss') || t.hole) continue;
    if (t.kind === 'cell' && r() < 0.14 * k && D.ok(t.x, t.z, 1.3)) {
      circle(t, r() < 0.75);
      D.mark(t.x, t.z, 1.4);
      continue;
    }
    if (r() < 0.22 * k && WH - t.y > 3.3) {
      const ph = rI(0, 2),
        F = { x: t.x, z: t.z, yaw: 0, y: t.y },
        n = rI(2, 4),
        b = bB(ph, 'cry', G.shard, cryM);
      for (let j = 0; j < n; j++)
        bipy(
          b,
          F,
          rf(-1.4, 1.4),
          WH - t.y - rf(0.55, 1.0),
          rf(-1.4, 1.4),
          rf(0.05, 0.1),
          rf(0.18, 0.36),
          rf(-0.6, 0.6),
          rf(0, 6),
          rf(-0.6, 0.6),
        );
    }
  }

  // violet-flame braziers in room corners and the boss hall; obsidian crystal spires elsewhere in corners
  let nb = 0;
  for (const c of D.corners) {
    const boss = c.t.kind === 'boss';
    if (c.t.kind !== 'cell' && !boss) continue;
    if ((boss || r() < 0.16 * k) && nb < (boss ? 14 : 9)) {
      if (brazier(c, 0, 0.85, true)) {
        nb++;
        continue;
      }
    }
    if (r() < 0.3 * k) {
      const [x, z] = D.wp(c, 0, 0.55);
      if (!D.ok(x, z, 0.45)) continue;
      const T = { x, z, yaw: c.yaw, y: c.y },
        n = rI(3, 5);
      for (let j = 0; j < n; j++) {
        const h = j ? rf(0.35, 0.8) : rf(0.9, 1.4),
          b = r() < 0.5 ? cry : obsSh;
        decorAdd(
          b,
          T,
          rf(-0.25, 0.25),
          -0.02,
          rf(-0.2, 0.2),
          rf(-0.3, 0.3),
          rf(0, 6),
          rf(-0.3, 0.3),
          h * rf(0.13, 0.18),
          h,
          h * rf(0.13, 0.18),
        );
      }
      decorHalo('shSp', 0x8a50ff, 1.2, 0.18, x, c.y + 0.3, z);
      D.mark(x, z, 0.6);
    }
  }

  // dead ends: rune obelisks
  for (const de of D.deadEnds) {
    if (r() >= 0.55 * k) continue;
    const f = de.f,
      lz = 0.62,
      [x, z] = D.wp(f, 0, lz);
    if (!D.ok(x, z, 0.85)) continue;
    const Hh = Math.min(2.3, WH - f.y - 0.9);
    if (Hh < 1.4) continue;
    const q = qs[rI(0, 2)];
    decorAdd(box, f, 0, 0.07, lz, 0, 0, 0, 0.9, 0.14, 0.9);
    decorAdd(box, f, 0, 0.14 + Hh / 2, lz, 0, 0, 0, 0.5, Hh, 0.5);
    decorAdd(tip, f, 0, 0.14 + Hh, lz, 0, PI / 6, 0, 0.36, 0.42, 0.36);
    decorAdd(boxS, f, 0, 0.36, lz, 0, 0, 0, 0.53, 0.035, 0.53);
    decorAdd(boxS, f, 0, 0.08 + Hh, lz, 0, 0, 0, 0.53, 0.035, 0.53);
    for (let j = 0; j < 3; j++) {
      const y = 0.75 + (j * (Hh - 0.8)) / 3,
        s = 0.34,
        zz = lz + 0.256;
      decorQuad(
        q,
        f,
        [
          [-s / 2, y - s / 2, zz],
          [s / 2, y - s / 2, zz],
          [s / 2, y + s / 2, zz],
          [-s / 2, y + s / 2, zz],
        ],
        uvOf(rI(0, 5)),
      );
    }
    const [gx, gz] = D.wp(f, 0, 1.1);
    glow({ x: gx, y: f.y + 1.3, z: gz, c: 0x8a40ff, i: 0.6, d: 4.5 });
    props.push({ x, z, r: 0.45 });
    D.mark(x, z, 1.0);
  }

  // flush the bobbing groups
  bob.forEach((grp, ph) => {
    const g = new THREE.Group();
    let any = 0;
    for (const key in grp) {
      const b = grp[key],
        n = b.m.length / 16;
      if (!n) continue;
      const im = new THREE.InstancedMesh(b.geo, b.mat, n);
      for (let i = 0; i < n; i++) {
        _dm.fromArray(b.m, i * 16);
        im.setMatrixAt(i, _dm);
      }
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      g.add(im);
      any = 1;
    }
    if (!any) return;
    g.userData.noLift = true;
    S.world.add(g);
    S.pulse.push({
      m: {
        set opacity(v) {
          g.position.y = v - 1;
        },
      },
      b: 1,
      a: 0.055 + ph * 0.015,
      s: 0.75 + ph * 0.27,
      p: ph * 2.2,
    });
  });
}
