function decorMolten(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS,
    gl = [];
  // at most one pooled glow per ~7 m so the two theme lights hop between few, well-spaced sources
  const glow = (x, y, z, c, i, d) => {
    for (let j = 0; j < gl.length; j += 2) {
      const dx = x - gl[j],
        dz = z - gl[j + 1];
      if (dx * dx + dz * dz < 49) return;
    }
    gl.push(x, z);
    S.glows.push({ x, y, z, c, i, d, fl: 1 });
  };
  const okL = (f, lx, len, lz) => {
    for (let s = -len / 2; s <= len / 2 + 0.01; s += Math.max(0.3, len / 4)) {
      const [x, z] = D.wp(f, lx + s, lz);
      if (!D.ok(x, z, 0.25)) return false;
    }
    return true;
  };
  const chain = (b, ax, ay, az, bx, by, bz) => {
    const hx = bx - ax,
      hz = bz - az,
      hl = Math.hypot(hx, hz),
      dy = by - ay,
      L = Math.hypot(hl, dy),
      n = Math.max(2, Math.round(L / 0.14)),
      Fc = { x: ax, z: az, y: 0, yaw: Math.atan2(hx, hz) },
      phi = Math.atan2(hl, dy);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      decorAdd(b, Fc, 0, ay + dy * t, hl * t, phi, j % 2 ? PI / 2 : 0, 0, 0.042, 0.085, 0.042);
    }
  };
  const lava = decorB(
      'moLava',
      G.box,
      themeMat('moLavaM', () => new THREE.MeshBasicMaterial({ color: 0xe8360a })),
    ),
    lavaH = decorB(
      'moLavaH',
      G.box,
      themeMat('moLavaHM', () => new THREE.MeshBasicMaterial({ color: 0xff8a24 })),
    ),
    melt = decorB(
      'moMelt',
      G.disc,
      themeMat('moMeltM', () => new THREE.MeshBasicMaterial({ color: 0xff7a22 })),
    ),
    coal = decorB(
      'moCoal',
      G.ico,
      themeMat(
        'moCoalM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x2a0a00,
            emissive: 0xff4a10,
            emissiveIntensity: 1.2,
            flatShading: true,
          }),
      ),
    ),
    crust = decorB('moCrust', G.ico, themeStd(0x110d0c, { roughness: 0.92 }), 1),
    col = decorB('moCol', G.cylC, themeStd(0x2e2a2b, { roughness: 0.55 }), 1),
    obs = decorB('moObs', G.shard, themeStd(0x0c0a10, { roughness: 0.12, metalness: 0.35, emissive: 0x260500 })),
    mound = decorB('moMound', G.cap, themeStd(0x221c1b, { roughness: 0.9 })),
    iron = themeStd(0x1d1a19, { metalness: 0.65, roughness: 0.42 }),
    bowl = decorB('moBowl', G.bowl, themeStd(0x1d1a19, { metalness: 0.65, roughness: 0.42, side: THREE.DoubleSide })),
    band = decorB('moBand', G.ringT, iron),
    link = decorB('moLink', G.link, iron),
    leg = decorB('moLeg', G.cylC, iron),
    hub = decorB('moHub', G.cylC, iron),
    lug = decorB('moLug', G.sph, iron),
    rock = [0xffffff, 0xd8cfcf, 0xbab0b0, 0xe8dcd6];
  let hm = null,
    vm = null,
    cm = null;
  // forge braziers guard some dead ends
  let nb = 0;
  for (const de of D.deadEnds) {
    if (nb >= 3 || r() > 0.6 * k) continue;
    const n0 = S.glows.length;
    if (decorBrazier(de.f, rf(-0.5, 0.5), 0.8, true)) {
      nb++;
      const g = S.glows[n0];
      if (g) gl.push(g.x, g.z);
    }
  }
  // chained forge cauldrons: iron pot on a tripod over coals, hung from a ceiling hoist by three chains, set against a chamber wall
  const cmax = Math.round(1 + 3 * k),
    cp = [];
  let nc = 0;
  for (const f of D.faces) {
    if (nc >= cmax) break;
    if (f.t.kind !== 'cell' || f.t.hole || f.y > 1.5) continue;
    const [x, z] = D.wp(f, rf(-0.6, 0.6), 0.98);
    if (!D.ok(x, z, 0.8) || cp.some(([px, pz]) => (px - x) * (px - x) + (pz - z) * (pz - z) < 100)) continue;
    cp.push([x, z]);
    nc++;
    const B = { x, z, y: f.y, yaw: f.yaw + rf(-0.4, 0.4) },
      rim = 0.95,
      hubY = WH - 0.07;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.5,
        ca = Math.cos(a),
        sa = Math.sin(a);
      decorAdd(leg, B, ca * 0.4, 0.34, sa * 0.4, -0.28 * sa, 0, 0.28 * ca, 0.04, 0.72, 0.04);
    }
    decorAdd(bowl, B, 0, rim, 0, 0, 0, 0, 0.52, 0.5, 0.52);
    decorAdd(band, B, 0, rim, 0, 0, 0, 0, 0.54);
    decorAdd(band, B, 0, rim - 0.25, 0, 0, 0, 0, 0.46, 1.6, 0.46);
    decorAdd(melt, B, 0, rim - 0.06, 0, 0, 0, 0, 0.49);
    for (let i = 0; i < 5; i++)
      decorAdd(
        coal,
        B,
        rf(-0.22, 0.22),
        0.05,
        rf(-0.22, 0.22),
        rf(0, 3),
        rf(0, 3),
        0,
        rf(0.07, 0.12),
        rf(0.04, 0.07),
        rf(0.07, 0.11),
      );
    decorFlame(x, f.y + 0.14, z, 0.8);
    decorAdd(hub, { x, z, y: 0, yaw: 0 }, 0, WH - 0.035, 0, 0, 0, 0, 0.17, 0.07, 0.17);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2,
        lx = Math.cos(a) * 0.54,
        lz = Math.sin(a) * 0.54,
        [ax, az] = D.wp(B, lx, lz);
      decorAdd(lug, B, lx, rim + 0.03, lz, 0, 0, 0, 0.045);
      chain(link, ax, f.y + rim + 0.06, az, x, hubY, z);
    }
    cm = decorHalo('moCaul', 0xff7a28, 1.6, 0.3, x, f.y + rim + 0.12, z);
    glow(x, f.y + 1.5, z, 0xff7a2a, 1.4, 9);
    props.push({ x, z, r: 0.6 });
    D.mark(x, z, 1.3);
  }
  for (const f of D.faces) {
    // lava channel along the wall foot, seeping out of the column joints, edged with crusted cinder
    if (r() < 0.2 * k) {
      const len = rf(1.1, 3.1),
        lx = rf(-1.85 + len / 2, 1.85 - len / 2);
      if (okL(f, lx, len, 0.1)) {
        decorAdd(lava, f, lx, 0.012, -0.05, 0, 0, 0, len, 0.024, 0.34);
        decorAdd(lavaH, f, lx, 0.014, -0.03, 0, 0, 0, len * 0.82, 0.026, 0.12);
        for (let s = -len / 2 + 0.12; s < len / 2 - 0.1; s += rf(0.24, 0.36))
          decorAdd(
            crust,
            f,
            lx + s,
            0.03,
            rf(0.15, 0.2),
            rf(0, 3),
            rf(0, 3),
            rf(0, 3),
            rf(0.08, 0.13),
            rf(0.035, 0.065),
            rf(0.07, 0.11),
            rock[rI(0, 3)],
          );
        const nf = Math.round(len * 1.4);
        for (let j = 0; j < nf; j++)
          decorAdd(
            crust,
            f,
            lx + rf(-len / 2 + 0.1, len / 2 - 0.1),
            0.026,
            rf(-0.14, 0.06),
            0,
            rf(0, 6),
            0,
            rf(0.04, 0.09),
            0.012,
            rf(0.03, 0.07),
            rock[rI(0, 3)],
          );
        for (let s = -len / 2 + 0.3; s < len / 2; s += 0.75) {
          const [x, z] = D.wp(f, lx + s, 0);
          hm = decorHalo('moLava', 0xff5a14, 1.2, 0.32, x, f.y + 0.08, z);
        }
        const [gx, gz] = D.wp(f, lx, 0.4);
        glow(gx, f.y + 0.35, gz, 0xff5a18, 1.25, 6);
        for (let s = -len / 2; s <= len / 2 + 0.01; s += len / 2) {
          const [x, z] = D.wp(f, lx + s, 0.1);
          D.mark(x, z, 0.4);
        }
      }
    }
    // obsidian shards jutting from the wall foot
    if (r() < 0.12 * k) {
      const lx = rf(-1.5, 1.5),
        [x, z] = D.wp(f, lx, 0.25);
      if (D.ok(x, z, 0.35)) {
        const n = rI(2, 4);
        for (let j = 0; j < n; j++)
          decorAdd(
            obs,
            f,
            lx + rf(-0.3, 0.3),
            -0.03,
            rf(0.05, 0.35),
            rf(-0.4, 0.4),
            rf(0, 6),
            rf(-0.4, 0.4),
            rf(0.05, 0.1),
            rf(0.2, 0.55),
            rf(0.05, 0.1),
          );
        D.mark(x, z, 0.4);
      }
    }
  }
  // corners: stepped clusters of hexagonal basalt stumps, or obsidian spires
  for (const c of D.corners) {
    const roll = r(),
      ix = -c.dx,
      iz = -c.dy,
      cx = c.x + ix * 0.45,
      cz = c.z + iz * 0.45;
    if (roll < 0.3 * k) {
      if (!D.ok(cx, cz, 0.55)) continue;
      const n = rI(3, 6);
      for (let j = 0; j < n; j++) {
        const a = rf(0.1, 0.75),
          b = rf(0.1, 0.75),
          h = Math.max(0.18, rf(0.2, 0.45) + (1.4 - a - b) * 0.45),
          rad = rf(0.13, 0.2);
        decorAdd(
          col,
          { x: c.x + ix * a, z: c.z + iz * b, y: c.y, yaw: 0 },
          0,
          h / 2,
          0,
          0,
          rf(0, 1),
          0,
          rad,
          h,
          rad,
          rock[rI(0, 3)],
        );
      }
      props.push({ x: cx, z: cz, r: 0.42 });
      D.mark(cx, cz, 0.9);
    } else if (roll < 0.5 * k) {
      if (!D.ok(cx, cz, 0.45)) continue;
      const n = rI(3, 6);
      for (let j = 0; j < n; j++)
        decorAdd(
          obs,
          { x: c.x + ix * rf(0.08, 0.6), z: c.z + iz * rf(0.08, 0.6), y: c.y, yaw: 0 },
          0,
          -0.04,
          0,
          rf(-0.4, 0.4),
          rf(0, 6),
          rf(-0.4, 0.4),
          rf(0.06, 0.13),
          rf(0.3, 0.9),
          rf(0.06, 0.13),
        );
      D.mark(cx, cz, 0.7);
    }
  }
  // ember vents: cinder mounds with a glowing throat
  for (const t of D.tiles) {
    if (t.hole || t.kind === 'secret' || r() > 0.07 * k) continue;
    const x = t.x + rf(-1.1, 1.1),
      z = t.z + rf(-1.1, 1.1);
    if (!D.ok(x, z, 0.6)) continue;
    const F = { x, z, y: t.y, yaw: r() * 6 };
    decorAdd(mound, F, 0, 0, 0, 0, 0, 0, 0.42, 0.09, 0.42);
    decorAdd(melt, F, 0, 0.093, 0, 0, 0, 0, 0.11);
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + rf(0, 1),
        d = rf(0.42, 0.6);
      decorAdd(
        crust,
        F,
        Math.cos(a) * d,
        0.015,
        Math.sin(a) * d,
        rf(0, 3),
        rf(0, 3),
        0,
        rf(0.04, 0.08),
        rf(0.02, 0.04),
        rf(0.04, 0.07),
        rock[rI(0, 3)],
      );
    }
    vm = decorHalo('moVent', 0xff6a1a, 1, 0.42, x, t.y + 0.22, z);
    D.mark(x, z, 0.8);
  }
  if (hm) S.pulse.push({ m: hm, b: 0.32, a: 0.25, s: 2.1, p: 0 });
  if (vm) S.pulse.push({ m: vm, b: 0.42, a: 0.4, s: 3.4, p: 1.3 });
  if (cm) S.pulse.push({ m: cm, b: 0.3, a: 0.2, s: 1.6, p: 2 });
  S.shimmer = true;
}
