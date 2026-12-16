function decorDepths(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS,
    TP = PI * 2;
  // crystal cavern: crystal clusters on floor, corners, walls and ceiling; wet stalagmites and stalactites; rimmed black pools; glowing lichen
  const xm = (t, c, e, ei) =>
    themeMat(
      'dp4' + t,
      () =>
        new THREE.MeshStandardMaterial({
          color: c,
          emissive: e,
          emissiveIntensity: ei,
          roughness: 0.1,
          metalness: 0.35,
          flatShading: true,
        }),
    );
  const XS = [
      decorB('dp4C', G.shard, xm('C', 0x2ab4e8, 0x0a9ae0, 1)),
      decorB('dp4V', G.shard, xm('V', 0x7a44d8, 0x6a22f0, 1)),
      decorB('dp4W', G.shard, xm('W', 0xd8e8ff, 0x5a78a8, 0.8)),
    ],
    HC = [0x40d8ff, 0xa868ff, 0xc0d8ff],
    rock = decorB('dp4Rk', G.ico, themeStd(0x141a26, { roughness: 0.3, metalness: 0.25 })),
    mite = decorB('dp4Mi', G.cone, themeStd(0x1a2030, { roughness: 0.25, metalness: 0.2 })),
    pool = decorB(
      'dp4Pl',
      G.disc,
      themeMat(
        'dp4PlM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x0c1828,
            roughness: 0.04,
            metalness: 0.45,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
          }),
      ),
    ),
    rim = decorB(
      'dp4Rim',
      G.ring,
      themeMat(
        'dp4RimM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x3a4656,
            roughness: 0.6,
            emissive: 0x02070a,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
      ),
    );
  let cnt = 0;
  const A = (b, F, lx, ly, lz, rx, ry, rz, sx, sy, sz) => {
    if (cnt < 1850) {
      cnt++;
      decorAdd(b, F, lx, ly, lz, rx, ry, rz, sx, sy, sz);
    }
  };
  const hue = () => {
    const v = r();
    return v < 0.55 ? 0 : v < 0.88 ? 1 : 2;
  };
  // at most 10 pooled glow sources, kept at least 10 m apart
  const GL = [],
    glow = (x, y, z, h, i) => {
      if (GL.length >= 10) return;
      for (const g of GL) if ((g.x - x) * (g.x - x) + (g.z - z) * (g.z - z) < 100) return;
      const g = { x, y, z, c: HC[h], i, d: 6 };
      GL.push(g);
      S.glows.push(g);
    };
  const hp = {},
    halo = (h, x, y, z) => {
      const m = decorHalo('dp4h' + h, HC[h], 1.1, 0.12, x, y, z);
      if (!hp[h]) {
        hp[h] = 1;
        S.pulse.push({ m, b: 0.12, a: 0.35, s: 0.9 + h * 0.3, p: h * 1.7 });
      }
    };
  // dir 0: up from the floor, 1: down from the ceiling, 2: out of the wall face (local +z = into the room)
  const cluster = (F, lx, ly, lz, n, hMax, dir, h0) => {
    for (let j = 0; j < n; j++) {
      const h = j ? hMax * rf(0.22, 0.62) : hMax * rf(0.8, 1),
        rad = h * rf(0.1, 0.15),
        lean = j ? 0.6 : 0.3,
        rx = dir === 0 ? rf(0.05, lean) : dir === 1 ? PI - rf(0.05, lean) : PI / 2 + rf(-0.5, 0.5);
      A(
        XS[r() < 0.8 ? h0 : hue()],
        F,
        lx + (j ? rf(-0.32, 0.32) : 0),
        ly + (dir === 2 ? rf(-0.25, 0.25) : 0),
        lz + (dir === 2 ? 0 : rf(-0.1, 0.22)),
        rx,
        rf(0, TP),
        rf(-0.5, 0.5) * (j ? 1 : 0.5),
        rad,
        h,
        rad,
      );
    }
  };
  // dead ends: a great crystal formation against the back wall (blocks movement)
  for (const de of D.deadEnds) {
    if (r() >= 0.6 * k) continue;
    const f = de.f,
      [x, z] = D.wp(f, 0, 0.75);
    if (!D.ok(x, z, 1.0)) continue;
    const h = hue();
    A(rock, f, 0, 0.05, 0.6, 0, rf(0, 3), 0, 0.8, 0.3, 0.6);
    cluster(f, 0, 0, 0.55, rI(5, 8), rf(1.6, 2.3), 0, h);
    cluster(f, -0.9, 0, 0.35, rI(2, 4), rf(0.6, 1), 0, hue());
    cluster(f, 0.9, 0, 0.35, rI(2, 4), rf(0.6, 1), 0, hue());
    halo(h, x, f.y + 1.1, z);
    glow(x, f.y + 1.2, z, h, 1.25);
    props.push({ x, z, r: 0.6 });
    D.mark(x, z, 1.3);
  }
  // corners: tall clusters from the floor, sometimes mirrored by a hanging one
  for (const c of D.corners) {
    if (r() >= 0.28 * k) continue;
    const [x, z] = D.wp(c, 0, 0.45);
    if (!D.ok(x, z, 0.6)) continue;
    const h = hue(),
      hm = rf(0.9, 1.7);
    A(rock, c, 0, 0.02, 0.3, rf(0, 3), rf(0, 3), 0, 0.5, 0.2, 0.4);
    cluster(c, 0, 0, 0.3, rI(4, 7), hm, 0, h);
    if (r() < 0.5) cluster(D.C(c), 0, WH, 0.3, rI(2, 4), rf(0.4, 0.8), 1, h);
    halo(h, x, c.y + hm * 0.55, z);
    glow(x, c.y + 0.9, z, h, 1.05);
    D.mark(x, z, 0.75);
  }
  for (const f of D.faces) {
    if (r() < 0.2 * k) {
      const lx = rf(-1.35, 1.35),
        [x, z] = D.wp(f, lx, 0.3);
      if (D.ok(x, z, 0.55)) {
        const h = hue(),
          hm = rf(0.55, 1.25);
        A(rock, f, lx, 0.02, 0.18, rf(0, 3), rf(0, 3), 0, 0.4, 0.16, 0.3);
        cluster(f, lx, 0, 0.2, rI(3, 7), hm, 0, h);
        halo(h, x, f.y + hm * 0.5, z);
        if (hm > 1) glow(x, f.y + 0.7, z, h, 0.95);
        D.mark(x, z, 0.6);
      }
    }
    if (r() < 0.09 * k) {
      const lx = rf(-1.5, 1.5),
        h = hue(),
        hm = rf(0.35, 0.7),
        [x, z] = D.wp(f, lx, 0.3);
      cluster(D.C(f), lx, WH, 0.25, rI(2, 5), hm, 1, h);
      halo(h, x, WH - hm * 0.5, z);
    }
    if (r() < 0.06 * k) {
      const lx = rf(-1.3, 1.3),
        ly = rf(1.3, Math.max(1.4, WH - f.y - 1.1)),
        [x, z] = D.wp(f, lx, 0.2);
      if (D.ok(x, z, 0.45)) {
        const h = hue();
        cluster(f, lx, ly, 0, rI(2, 4), rf(0.25, 0.5), 2, h);
        halo(h, x, f.y + ly, z);
        D.mark(x, z, 0.45);
      }
    }
    if (r() < 0.12 * k) {
      const lx = rf(-1.4, 1.4),
        lz = rf(0.35, 0.75),
        [x, z] = D.wp(f, lx, lz);
      if (D.ok(x, z, 0.35)) {
        const H = rf(0.45, 1.2),
          R = H * rf(0.16, 0.24);
        A(mite, f, lx, 0, lz, rf(-0.08, 0.08), rf(0, TP), rf(-0.08, 0.08), R, H, R);
        A(
          mite,
          f,
          lx + rf(-0.25, 0.25),
          0,
          lz + rf(-0.15, 0.15),
          0,
          rf(0, TP),
          rf(-0.15, 0.15),
          R * 0.6,
          H * rf(0.35, 0.6),
          R * 0.6,
        );
        if (r() < 0.35) A(XS[hue()], f, lx + R * 0.6, 0, lz, rf(0.1, 0.4), rf(0, TP), 0, R * 0.45, H * 0.4, R * 0.45);
        D.mark(x, z, 0.4);
      }
    }
    if (r() < 0.16 * k) {
      const lx = rf(-1.5, 1.5),
        lz = rf(0.25, 0.9),
        [x, z] = D.wp(f, lx, lz);
      if (D.ok(x, z, 0.22)) {
        const n = rI(1, 3);
        for (let j = 0; j < n; j++) {
          const h = rf(0.08, 0.26);
          A(
            XS[hue()],
            f,
            lx + rf(-0.15, 0.15),
            0,
            lz + rf(-0.1, 0.1),
            rf(-0.5, 0.5),
            rf(0, TP),
            rf(-0.5, 0.5),
            h * 0.16,
            h,
            h * 0.16,
          );
        }
      }
    }
    if (r() < 0.4) {
      const n = rI(4, 10);
      for (let j = 0; j < n; j++) {
        const [x, z] = D.wp(f, rf(-1.85, 1.85), rf(0.02, 0.06));
        decorHalo('dp4lic', 0x5af0c8, 0.05, 0.85, x, f.y + Math.pow(r(), 1.8) * 1.5, z);
      }
    }
  }
  // tiles: dripping stalactites overhead, still rimmed pools underfoot
  for (const t of D.tiles) {
    const F = { x: t.x, z: t.z, yaw: 0, y: t.y };
    if (r() < 0.22 * k) {
      const n = rI(2, 5),
        C0 = { x: t.x, z: t.z, yaw: 0, y: 0 };
      for (let j = 0; j < n; j++) {
        const ox = rf(-1.6, 1.6),
          oz = rf(-1.6, 1.6),
          L = rf(0.25, 0.8),
          R = L * rf(0.12, 0.2);
        A(mite, C0, ox, WH + 0.02, oz, PI, rf(0, TP), 0, R, L, R);
        if (r() < 0.4) decorHalo('dp4drip', 0xa8e4ff, 0.07, 0.9, t.x + ox, WH - L - 0.03, t.z + oz);
      }
    }
    if (!t.hole && t.kind !== 'boss' && r() < 0.15 * k) {
      const ox = rf(-0.9, 0.9),
        oz = rf(-0.9, 0.9),
        x = t.x + ox,
        z = t.z + oz;
      if (D.ok(x, z, 0.85)) {
        const sx = rf(0.5, 0.95),
          sz = rf(0.4, 0.75),
          ry = rf(0, TP),
          cr = Math.cos(ry),
          sr = Math.sin(ry);
        A(pool, F, ox, 0.016, oz, 0, ry, 0, sx, 1, sz);
        A(rim, F, ox, 0.01, oz, 0, ry, 0, sx * 1.06, 1, sz * 1.06);
        for (let j = 0, m = rI(1, 3); j < m; j++) {
          const a = rf(0, TP),
            px = Math.cos(a) * sx * 1.12,
            pz = Math.sin(a) * sz * 1.12,
            hh = rf(0.06, 0.16);
          A(
            XS[r() < 0.5 ? 2 : 0],
            F,
            ox + px * cr + pz * sr,
            0,
            oz - px * sr + pz * cr,
            rf(-0.4, 0.4),
            rf(0, TP),
            rf(-0.4, 0.4),
            hh * 0.18,
            hh,
            hh * 0.18,
          );
        }
        D.mark(x, z, 0.9);
      }
    }
  }
}
