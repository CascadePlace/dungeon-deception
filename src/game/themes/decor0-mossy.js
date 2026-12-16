/* ----- per-theme decor (k = density multiplier, < 1 when mixed into an endless level) ----- */
function decorMossy(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS,
    A = l0Assets();
  const wood = decorB(
      'l0wood',
      G.box,
      themeMat(
        'l0woodM',
        () =>
          new THREE.MeshStandardMaterial({
            map: A.wood,
            bumpMap: A.wood,
            bumpScale: 0.05,
            color: 0xd8c4a8,
            roughness: 0.9,
          }),
      ),
    ),
    root = decorB('l0root', G.cone, themeStd(0x46301c, { roughness: 0.95 })),
    rootT = decorB('l0rootT', G.cyl, themeStd(0x3a2716, { roughness: 0.95 })),
    stem = decorB('l0stem', G.cyl, themeStd(0xcfc2a2)),
    cap = decorB('l0cap', G.cap, themeStd(0xffffff, null, 'tintCap'), 1),
    gcap = decorB(
      'l0glow',
      G.cap,
      themeMat(
        'mGlowM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0xa8ffd0,
            emissive: 0x38ff9a,
            emissiveIntensity: 1.1,
            roughness: 0.4,
            flatShading: true,
          }),
      ),
    ),
    moss = decorB('l0moss', G.cap, themeStd(0x46642a, { roughness: 1 })),
    fern = decorB('l0fern', A.frond, A.fernM),
    grass = decorB('l0grass', A.up, A.grassM),
    rock = decorB('l0rock', G.ico, themeStd(0xffffff, { roughness: 0.95 }, 'l0rk'), 1),
    capCols = [0x9a7650, 0x7a5a3a, 0xb08a5a, 0x8a3a2a, 0xc0a070],
    rockCols = [0x5a5248, 0x665846, 0x4a443c, 0x6e624e, 0x40382e];
  let nGlow = 0,
    hm = null;
  const rocks = (F, lx, lz, n, s0, s1) => {
    for (let j = 0; j < n; j++) {
      const s = rf(s0, s1);
      decorAdd(
        rock,
        F,
        lx + rf(-0.3, 0.3),
        s * 0.3,
        lz + rf(-0.12, 0.12),
        rf(0, 3),
        rf(0, 3),
        rf(0, 3),
        s * rf(1, 1.4),
        s * rf(0.55, 0.8),
        s,
        rockCols[rI(0, 4)],
      );
    }
  };
  // timber shoring across straight passages: two posts, a cap beam under the earth ceiling, knee braces
  for (const t of D.tiles) {
    if (t.hole) continue;
    const has = (dx, dy) => t.walls.some((w) => w.dx === dx && w.dy === dy),
      ew = has(1, 0) && has(-1, 0),
      ns = has(0, 1) && has(0, -1);
    if (ew === ns || r() >= 0.24 * k) continue;
    const F = { x: t.x, z: t.z, yaw: ew ? 0 : PI / 2, y: t.y },
      ph = WH - t.y - 0.26,
      [ax, az] = D.wp(F, -1.84, 0),
      [bx, bz] = D.wp(F, 1.84, 0);
    if (ph < 2.4 || !D.ok(ax, az, 0.3) || !D.ok(bx, bz, 0.3)) continue;
    decorAdd(wood, F, -1.84, ph / 2, 0, 0, rf(-0.3, 0.3), rf(-0.035, 0.035), 0.22, ph, 0.22);
    decorAdd(wood, F, 1.84, ph / 2, 0, 0, rf(-0.3, 0.3), rf(-0.035, 0.035), 0.22, ph, 0.22);
    decorAdd(wood, F, 0, ph + 0.13, 0, rf(-0.02, 0.02), 0, PI / 2, 0.25, 3.96, 0.26);
    decorAdd(wood, F, -1.48, ph - 0.26, 0, 0, 0, -0.785, 0.12, 0.62, 0.12);
    decorAdd(wood, F, 1.48, ph - 0.26, 0, 0, 0, 0.785, 0.12, 0.62, 0.12);
    rocks(F, -1.6, 0, rI(1, 3), 0.05, 0.12);
    rocks(F, 1.6, 0, rI(1, 3), 0.05, 0.12);
    D.mark(ax, az, 0.4);
    D.mark(bx, bz, 0.4);
  }
  for (const f of D.faces) {
    // plank revetment holding back the earth: two posts with boards behind them
    if (r() < 0.12 * k) {
      const [cx, cz] = D.wp(f, 0, 0.3),
        [p1x, p1z] = D.wp(f, -1.72, 0.2),
        [p2x, p2z] = D.wp(f, 1.72, 0.2),
        ph = WH - f.y - 0.02;
      if (ph > 2.4 && D.ok(cx, cz, 1) && D.ok(p1x, p1z, 0.25) && D.ok(p2x, p2z, 0.25)) {
        decorAdd(wood, f, -1.72, ph / 2, 0.2, 0, 0, rf(-0.03, 0.03), 0.2, ph, 0.2);
        decorAdd(wood, f, 1.72, ph / 2, 0.2, 0, 0, rf(-0.03, 0.03), 0.2, ph, 0.2);
        const nb = rI(3, 6);
        for (let j = 0; j < nb; j++)
          decorAdd(
            wood,
            f,
            rf(-0.06, 0.06),
            0.16 + j * 0.25,
            0.068,
            rf(-0.02, 0.02),
            0,
            PI / 2 + rf(-0.025, 0.025),
            0.23,
            3.5,
            0.05,
          );
        rocks(f, rf(-1.2, 1.2), 0.35, rI(1, 3), 0.05, 0.13);
        D.mark(cx, cz, 0.9);
        continue;
      }
    }
    // roots hanging from the earth overhead, a few long tendrils down the wall
    if (r() < 0.34 * k) {
      const C0 = D.C(f),
        lx0 = rf(-1.4, 1.4),
        n = rI(2, 5);
      for (let j = 0; j < n; j++)
        decorAdd(
          root,
          C0,
          lx0 + rf(-0.45, 0.45),
          WH,
          rf(0.06, 0.55),
          PI + rf(-0.2, 0.2),
          0,
          rf(-0.2, 0.2),
          rf(0.02, 0.055),
          rf(0.3, 1.4),
          rf(0.02, 0.055),
        );
      if (r() < 0.7) {
        const n2 = rI(1, 3);
        for (let j = 0; j < n2; j++)
          decorAdd(
            rootT,
            C0,
            lx0 + rf(-0.5, 0.5),
            WH,
            rf(0.03, 0.2),
            PI + rf(-0.08, 0.08),
            0,
            rf(-0.08, 0.08),
            0.012,
            rf(0.9, 2.4),
            0.012,
          );
      }
    }
    // mushroom clusters, some glowing
    if (r() < 0.26 * k) {
      const lx = rf(-1.5, 1.5),
        [wx, wz] = D.wp(f, lx, 0.25);
      if (D.ok(wx, wz, 0.45)) {
        const glow = r() < 0.3,
          n = rI(3, 7);
        for (let j = 0; j < n; j++) {
          const ox = lx + rf(-0.4, 0.4),
            oz = rf(0.05, 0.42),
            h = rf(0.05, 0.24),
            rad = rf(0.05, 0.12) + h * 0.2;
          decorAdd(stem, f, ox, 0, oz, 0, 0, rf(-0.15, 0.15), rad * 0.28, h, rad * 0.28);
          decorAdd(
            glow ? gcap : cap,
            f,
            ox,
            h * 0.9,
            oz,
            rf(-0.2, 0.2),
            0,
            rf(-0.2, 0.2),
            rad,
            rad * 0.55,
            rad,
            capCols[rI(0, 4)],
          );
        }
        if (glow) {
          hm = decorHalo('l0mush', 0x60ffa0, 0.9, 0.32, wx, f.y + 0.2, wz);
          if (nGlow < 8) {
            nGlow++;
            S.glows.push({ x: wx, y: f.y + 0.45, z: wz, c: 0x50ff90, i: 0.75, d: 5 });
          }
        }
        D.mark(wx, wz, 0.5);
      }
    }
    // ferns arching out of the wall foot
    if (r() < 0.16 * k) {
      const lx = rf(-1.5, 1.5),
        [wx, wz] = D.wp(f, lx, rf(0.22, 0.4));
      if (D.ok(wx, wz, 0.4)) {
        const n = rI(5, 8),
          s = rf(0.45, 0.85);
        for (let j = 0; j < n; j++)
          decorAdd(
            fern,
            { x: wx, z: wz, y: f.y, yaw: f.yaw - 1.8 + (3.6 * (j + rf(0.15, 0.85))) / n },
            0,
            0.02,
            0,
            rf(0.35, 0.85),
            0,
            rf(-0.15, 0.15),
            s * rf(0.28, 0.38),
            s * rf(0.8, 1.1),
            s,
          );
        D.mark(wx, wz, 0.35);
      }
    }
    // grass tufts
    if (r() < 0.3 * k) {
      const nT = rI(1, 3);
      for (let q = 0; q < nT; q++) {
        const lx = rf(-1.7, 1.7),
          [wx, wz] = D.wp(f, lx, rf(0.08, 0.4));
        if (!D.ok(wx, wz, 0.15)) continue;
        const s = rf(0.22, 0.42),
          a0 = rf(0, 3);
        for (let j = 0; j < 3; j++)
          decorAdd(
            grass,
            { x: wx, z: wz, y: f.y, yaw: a0 + j * 1.047 },
            0,
            0,
            0,
            rf(-0.12, 0.12),
            0,
            0,
            s * rf(0.9, 1.2),
            s,
            1,
          );
      }
    }
    // loose stones and moss cushions along the foot
    if (r() < 0.32 * k) {
      const lx = rf(-1.6, 1.6),
        [wx, wz] = D.wp(f, lx, 0.2);
      if (D.ok(wx, wz, 0.25)) rocks(f, lx, 0.2, rI(2, 4), 0.05, 0.17);
    }
    if (r() < 0.26 * k) {
      const lx = rf(-1.6, 1.6),
        [wx, wz] = D.wp(f, lx, 0.2);
      if (D.ok(wx, wz, 0.3)) {
        const n = rI(2, 4);
        for (let j = 0; j < n; j++)
          decorAdd(
            moss,
            f,
            lx + rf(-0.4, 0.4),
            -0.01,
            rf(0.02, 0.25),
            0,
            rf(0, 6),
            0,
            rf(0.15, 0.35),
            rf(0.04, 0.1),
            rf(0.12, 0.25),
          );
      }
    }
  }
  // boulders settled into corners
  for (const c of D.corners) {
    if (r() >= 0.3 * k) continue;
    const x = c.x - c.dx * 0.38,
      z = c.z - c.dy * 0.38;
    if (D.ok(x, z, 0.4)) {
      const s = rf(0.24, 0.42);
      decorAdd(
        rock,
        { x, z, y: c.y, yaw: rf(0, 6) },
        0,
        s * 0.25,
        0,
        rf(0, 0.4),
        0,
        rf(0, 0.4),
        s * 1.2,
        s * 0.7,
        s,
        rockCols[rI(0, 4)],
      );
      D.mark(x, z, 0.5);
    }
  }
  // short root clumps hanging over the middle of passages and rooms
  for (const t of D.tiles) {
    if (r() >= 0.3 * k) continue;
    const F = { x: t.x + rf(-1.2, 1.2), z: t.z + rf(-1.2, 1.2), yaw: rf(0, 6), y: 0 },
      n = rI(3, 6);
    for (let j = 0; j < n; j++)
      decorAdd(
        root,
        F,
        rf(-0.35, 0.35),
        WH,
        rf(-0.35, 0.35),
        PI + rf(-0.25, 0.25),
        0,
        rf(-0.25, 0.25),
        rf(0.015, 0.04),
        rf(0.2, 0.75),
        rf(0.015, 0.04),
      );
  }
  if (hm) S.pulse.push({ m: hm, b: 0.32, a: 0.3, s: 1.3, p: 0 });
}
