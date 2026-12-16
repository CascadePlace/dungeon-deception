function decorThrone(D, k) {
  const G = THEME_GEO,
    { r, rf } = D,
    S = decorS;
  const carp = decorB(
    'carpet',
    G.flat,
    themeMat(
      'carpetM',
      () =>
        new THREE.MeshStandardMaterial({
          map: THEME_TX.carpet,
          color: 0x8a7a7a,
          roughness: 0.95,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
    ),
  );
  for (const t of D.tiles) {
    if (t.kind === 'boss' || t.kind === 'secret' || t.hole || !t.open.length) continue;
    const F = { x: t.x, z: t.z, yaw: 0, y: t.y },
      o = t.open;
    const straight = t.kind === 'corr' && o.length === 2 && o[0][0] === -o[1][0] && o[0][1] === -o[1][1];
    if (straight) {
      decorAdd(carp, F, 0, 0.012, 0, 0, o[0][0] ? PI / 2 : 0, 0, 1.5, 1, 4);
      continue;
    }
    decorAdd(carp, F, 0, 0.016, 0, 0, 0, 0, 1.5, 1, 1.5);
    for (const [dx, dy] of o) decorAdd(carp, F, dx * 1.375, 0.012, dy * 1.375, 0, dx ? PI / 2 : 0, 0, 1.5, 1, 1.25);
  }
  if (k >= 1) {
    const gx = map.gate[0],
      gy = map.gate[1];
    for (let x = gx + 1; x <= gx + 8; x++) {
      const cx = x * TILE + 2,
        cz = gy * TILE + 2;
      decorAdd(carp, { x: cx, z: cz, yaw: 0, y: decorFl(cx, cz) }, 0, 0.012, 0, 0, PI / 2, 0, 2.0, 1, 4);
    }
  }
  // palace furnishings: gilt, white and black marble, velvet, dark mirror glass
  const gO = { metalness: 0.7, roughness: 0.3 },
    gM = themeStd(0xd69e36, gO),
    gS = themeStd(0xd69e36, Object.assign({ flatShading: false }, gO)),
    wM = themeStd(0xe6dfd2, { roughness: 0.3, flatShading: false }),
    B = (n, g, m) => decorB('t7' + n, g, m),
    gBox = B('gB', G.box, gM),
    gCyl = B('gC', G.cylC, gS),
    gSph = B('gS', G.sph, gS),
    gRing = B('gR', G.ringT, gS),
    gCone = B('gK', G.cone, gM),
    gBowl = B('gW', G.bowl, themeStd(0xd69e36, Object.assign({ flatShading: false, side: THREE.DoubleSide }, gO))),
    wSph = B('wS', G.sph, wM),
    wCol = B('wCol', G.cyl, wM),
    wBox = B('wB', G.box, themeStd(0xe6dfd2, { roughness: 0.3 })),
    kBox = B('kB', G.box, themeStd(0x18131a, { roughness: 0.18 })),
    rBox = B('rB', G.box, themeStd(0x3c0910, { roughness: 0.2 })),
    wax = B('wax', G.cyl, themeStd(0xf2e8d4, { roughness: 0.6, flatShading: false })),
    rope = B('rope', G.cylC, themeStd(0x86101a, { roughness: 0.95, flatShading: false })),
    leaf = B('leaf', G.ico, themeStd(0x1c3418, { roughness: 0.9 })),
    cry = B(
      'cry',
      G.ico,
      themeMat(
        't7cry',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0xfff4e4,
            emissive: 0x40220c,
            metalness: 0.3,
            roughness: 0.08,
            flatShading: true,
          }),
      ),
    ),
    glass = B(
      'gl',
      G.plane,
      themeMat(
        't7glass',
        () => new THREE.MeshStandardMaterial({ color: 0x060405, emissive: 0x060104, metalness: 1, roughness: 0.06 }),
      ),
    ),
    shim = decorTri(
      't7shim',
      themeMat(
        't7shimM',
        () =>
          new THREE.MeshBasicMaterial({
            map: THEME_TX.smoke,
            color: 0x6a2c48,
            transparent: true,
            opacity: 0.14,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
      ),
    );
  S.pulse.push({ m: shim.mat, b: 0.13, a: 0.6, s: 0.7, p: 0 });
  let ng = 0;
  const glow = (x, y, z, c, i, d) => {
      if (ng++ < 8) S.glows.push({ x, y, z, c, i, d, fl: 1 });
    },
    cap = (n) => Math.ceil(n * k);
  const candle = (F, lx, ly, lz, h) => {
    decorAdd(wax, F, lx, ly, lz, 0, 0, 0, 0.021, h, 0.021);
    const [x, z] = D.wp(F, lx, lz),
      y = (F.y || 0) + ly + h + 0.045;
    decorHalo('t7fl', 0xffc860, 0.19, 0.95, x, y, z);
    decorHalo('t7gl', 0xffa040, 0.75, 0.22, x, y + 0.02, z);
  };
  // white marble column on black marble base and capital, gilt bands
  const column = (f, lx) => {
    const H = WH - f.y;
    decorAdd(wCol, f, lx, 0, 0.2, 0, 0, 0, 0.22, H, 0.22);
    decorAdd(kBox, f, lx, 0.13, 0.17, 0, 0, 0, 0.6, 0.26, 0.44);
    decorAdd(kBox, f, lx, H - 0.13, 0.17, 0, 0, 0, 0.6, 0.26, 0.44);
    decorAdd(gBox, f, lx, 0.28, 0.17, 0, 0, 0, 0.5, 0.04, 0.4);
    decorAdd(gBox, f, lx, H - 0.28, 0.17, 0, 0, 0, 0.5, 0.04, 0.4);
    for (const y of [0.42, H - 0.42]) decorAdd(gRing, f, lx, y, 0.2, 0, 0, 0, 0.25, 0.8, 0.25);
  };
  // dark mirror in a gilt frame; a faint shape stirs in the glass
  const mirror = (f, lx) => {
    const [x, z] = D.wp(f, lx, 0.1),
      room = WH - f.y;
    if (room < 3.3 || !D.ok(x, z, 0.6)) return false;
    const w = 0.95,
      h = 1.5,
      yc = Math.min(2.05, room - 1.15);
    decorAdd(glass, f, lx, yc, 0.035, 0, 0, 0, w, h, 1);
    decorAdd(gBox, f, lx, yc + h / 2 + 0.05, 0.04, 0, 0, 0, w + 0.2, 0.1, 0.07);
    decorAdd(gBox, f, lx, yc - h / 2 - 0.05, 0.04, 0, 0, 0, w + 0.2, 0.1, 0.07);
    decorAdd(gBox, f, lx - w / 2 - 0.05, yc, 0.04, 0, 0, 0, 0.1, h, 0.07);
    decorAdd(gBox, f, lx + w / 2 + 0.05, yc, 0.04, 0, 0, 0, 0.1, h, 0.07);
    for (const s of [-1, 1])
      for (const sy of [-1, 1])
        decorAdd(gSph, f, lx + s * (w / 2 + 0.05), yc + sy * (h / 2 + 0.05), 0.07, 0, 0, 0, 0.075);
    decorAdd(gSph, f, lx, yc + h / 2 + 0.19, 0.05, 0, 0, 0, 0.13, 0.12, 0.05);
    decorAdd(gCone, f, lx, yc + h / 2 + 0.29, 0.05, 0, 0, 0, 0.045, 0.16, 0.045);
    decorAdd(gSph, f, lx, yc - h / 2 - 0.15, 0.05, 0, 0, 0, 0.08, 0.09, 0.04);
    decorQuad(
      shim,
      f,
      [
        [lx - w * 0.42, yc - h * 0.42, 0.042],
        [lx + w * 0.42, yc - h * 0.42, 0.042],
        [lx + w * 0.42, yc + h * 0.42, 0.042],
        [lx - w * 0.42, yc + h * 0.42, 0.042],
      ],
      [0, 0, 1, 0, 1, 1, 0, 1],
    );
    D.mark(x, z, 0.75);
    return true;
  };
  // velvet rope between two gilt stanchions
  const ropeAt = (f, l0, l1, lz) => {
    for (const px of [l0, l1]) {
      decorAdd(gCone, f, px, 0, lz, 0, 0, 0, 0.11, 0.05, 0.11);
      decorAdd(gCyl, f, px, 0.46, lz, 0, 0, 0, 0.022, 0.86, 0.022);
      decorAdd(gSph, f, px, 0.92, lz, 0, 0, 0, 0.045);
    }
    const n = 6,
      top = 0.84,
      sag = 0.2;
    let pv = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        px = l0 + (l1 - l0) * t,
        py = top - sag * 4 * t * (1 - t);
      if (pv) {
        const dx = px - pv[0],
          dy = py - pv[1];
        decorAdd(
          rope,
          f,
          (px + pv[0]) / 2,
          (py + pv[1]) / 2,
          lz,
          0,
          0,
          Math.atan2(-dx, dy),
          0.022,
          Math.hypot(dx, dy) + 0.012,
          0.022,
        );
      }
      pv = [px, py];
    }
  };
  // crowned marble bust on a rosso plinth
  let nRope = 0;
  const bust = (f, lx, wantRope) => {
    const [x, z] = D.wp(f, lx, 0.42);
    if (!D.ok(x, z, 0.5)) return false;
    const F = { x, z, yaw: f.yaw, y: f.y };
    let rp = null;
    if (wantRope) {
      const [rx, rz] = D.wp(f, lx, 0.98);
      if (D.ok(rx, rz, 0.7)) rp = [rx, rz];
    }
    decorAdd(rBox, F, 0, 0.55, 0, 0, 0, 0, 0.38, 1, 0.38);
    decorAdd(kBox, F, 0, 0.04, 0, 0, 0, 0, 0.5, 0.08, 0.5);
    decorAdd(kBox, F, 0, 1.08, 0, 0, 0, 0, 0.48, 0.06, 0.48);
    decorAdd(gBox, F, 0, 0.1, 0, 0, 0, 0, 0.42, 0.04, 0.42);
    decorAdd(gBox, F, 0, 1.02, 0, 0, 0, 0, 0.42, 0.04, 0.42);
    decorAdd(wCol, F, 0, 1.11, 0, 0, 0, 0, 0.12, 0.08, 0.12);
    decorAdd(wSph, F, 0, 1.36, 0, 0, 0, 0, 0.27, 0.22, 0.155);
    decorAdd(wCol, F, 0, 1.46, 0, 0, 0, 0, 0.065, 0.15, 0.065);
    decorAdd(wSph, F, 0, 1.72, 0.015, 0, 0, 0, 0.125, 0.155, 0.14);
    decorAdd(wBox, F, 0, 1.7, 0.15, -0.25, 0, 0, 0.032, 0.06, 0.04);
    decorAdd(gRing, F, 0, 1.83, 0.015, 0, 0, 0, 0.128, 0.35, 0.138);
    for (let i = 0; i < 3; i++) {
      const a = PI / 2 + (i - 1) * 0.9;
      decorAdd(gCone, F, Math.cos(a) * 0.122, 1.84, 0.015 + Math.sin(a) * 0.13, 0, 0, 0, 0.024, 0.085, 0.024);
    }
    props.push({ x, z, r: 0.32 });
    D.mark(x, z, 0.6);
    if (rp) {
      ropeAt(f, lx - 0.55, lx + 0.55, 0.98);
      props.push({ x: rp[0], z: rp[1], r: 0.4 });
      D.mark(rp[0], rp[1], 0.8);
      nRope++;
    }
    return true;
  };
  // floor-standing gilt candelabrum, three lights
  const candelabrum = (f, lx, lz) => {
    const [x, z] = D.wp(f, lx, lz);
    if (!D.ok(x, z, 0.45)) return false;
    const F = { x, z, yaw: f.yaw, y: f.y };
    decorAdd(gCone, F, 0, 0, 0, 0, 0, 0, 0.17, 0.2, 0.17);
    decorAdd(gSph, F, 0, 0.22, 0, 0, 0, 0, 0.06);
    decorAdd(gCyl, F, 0, 0.85, 0, 0, 0, 0, 0.022, 1.26, 0.022);
    decorAdd(gSph, F, 0, 0.78, 0, 0, 0, 0, 0.05, 0.06, 0.05);
    decorAdd(gSph, F, 0, 1.22, 0, 0, 0, 0, 0.04);
    decorAdd(gBox, F, 0, 1.47, 0, 0, 0, 0, 0.68, 0.028, 0.028);
    for (const s of [-1, 1]) decorAdd(gSph, F, s * 0.36, 1.47, 0, 0, 0, 0, 0.025);
    for (const ax of [-0.32, 0, 0.32]) {
      const top = ax ? 1.5 : 1.6;
      decorAdd(gCyl, F, ax, (1.47 + top) / 2, 0, 0, 0, 0, 0.014, top - 1.46, 0.014);
      decorAdd(gBowl, F, ax, top + 0.03, 0, 0, 0, 0, 0.05, 0.035, 0.05);
      candle(F, ax, top + 0.02, 0, 0.18);
    }
    glow(x, F.y + 1.8, z, 0xffbe68, 0.9, 6);
    props.push({ x, z, r: 0.22 });
    D.mark(x, z, 0.7);
    return true;
  };
  // gilt urn with a clipped topiary, in a corner
  const urn = (c) => {
    const [x, z] = D.wp(c, 0, 0.62);
    if (!D.ok(x, z, 0.4)) return false;
    const F = { x, z, yaw: c.yaw, y: c.y };
    decorAdd(kBox, F, 0, 0.07, 0, 0, 0, 0, 0.34, 0.14, 0.34);
    decorAdd(gBox, F, 0, 0.15, 0, 0, 0, 0, 0.3, 0.02, 0.3);
    decorAdd(gCyl, F, 0, 0.2, 0, 0, 0, 0, 0.07, 0.08, 0.07);
    decorAdd(gSph, F, 0, 0.4, 0, 0, 0, 0, 0.19, 0.2, 0.19);
    decorAdd(gRing, F, 0, 0.53, 0, 0, 0, 0, 0.16, 0.5, 0.16);
    decorAdd(gCyl, F, 0, 0.6, 0, 0, 0, 0, 0.1, 0.12, 0.1);
    decorAdd(gRing, F, 0, 0.66, 0, 0, 0, 0, 0.13, 0.5, 0.13);
    for (const s of [-1, 1]) decorAdd(gRing, F, s * 0.2, 0.48, 0, PI / 2, 0, 0, 0.07, 0.5, 0.07);
    decorAdd(leaf, F, 0, 0.88, 0, 0, r() * 3, 0, 0.24, 0.26, 0.24);
    decorAdd(leaf, F, 0.07, 1.08, 0.03, 0, r() * 3, 0, 0.14);
    props.push({ x, z, r: 0.3 });
    D.mark(x, z, 0.55);
    return true;
  };
  // gilt chandelier with crystal drops over a chamber
  const chand = (t) => {
    const ry = Math.max(WH - 1.15, t.y + 2.45);
    if (ry > WH - 0.45) return false;
    const F = { x: t.x, z: t.z, yaw: 0, y: 0 },
      len = WH - ry;
    decorAdd(gRing, F, 0, ry, 0, 0, 0, 0, 0.62, 0.7, 0.62);
    decorAdd(gRing, F, 0, ry + 0.2, 0, 0, 0, 0, 0.3, 0.6, 0.3);
    decorAdd(gBowl, F, 0, ry + 0.02, 0, 0, 0, 0, 0.2, 0.24, 0.2);
    decorAdd(gSph, F, 0, ry - 0.26, 0, 0, 0, 0, 0.05, 0.07, 0.05);
    decorAdd(gCyl, F, 0, ry + len / 2, 0, 0, 0, 0, 0.018, len, 0.018);
    for (const a of [PI / 4, -PI / 4]) decorAdd(gCyl, F, 0, ry, 0, 0, a, PI / 2, 0.014, 1.24, 0.014);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2,
        cx = Math.cos(a) * 0.62,
        cz = Math.sin(a) * 0.62,
        b = a + PI / 6;
      decorAdd(gBowl, F, cx, ry + 0.04, cz, 0, 0, 0, 0.05, 0.035, 0.05);
      candle(F, cx, ry + 0.03, cz, 0.14);
      decorAdd(cry, F, Math.cos(b) * 0.6, ry - 0.09, Math.sin(b) * 0.6, 0, 0, 0, 0.022, 0.05, 0.022);
    }
    glow(t.x, ry, t.z, 0xffc070, 1.0, 8);
    return true;
  };
  let nCol = 0,
    nMir = 0,
    nBust = 0,
    nCan = 0;
  for (const f of D.faces) {
    const room = f.t.kind === 'cell' || f.t.kind === 'boss',
      q = r();
    if (room && q < 0.22 * k) {
      if (nCol >= cap(14)) continue;
      const [ax, az] = D.wp(f, -1.25, 0.25),
        [bx2, bz] = D.wp(f, 1.25, 0.25),
        [mx, mz] = D.wp(f, 0, 0.1);
      if (D.ok(ax, az, 0.35) && D.ok(bx2, bz, 0.35) && D.ok(mx, mz, 0.6)) {
        column(f, -1.25);
        column(f, 1.25);
        decorBanner(f, 0, 'banR');
        D.mark(ax, az, 0.4);
        D.mark(bx2, bz, 0.4);
        D.mark(mx, mz, 0.7);
        nCol++;
      }
    } else if (q < 0.3 * k) {
      if (nMir < cap(14) && mirror(f, rf(-0.8, 0.8))) nMir++;
    } else if (q < 0.37 * k) {
      if (nBust < cap(14) && bust(f, rf(-0.9, 0.9), room && nRope < cap(5))) nBust++;
    } else if (q < 0.45 * k) {
      if (nCan < cap(12) && candelabrum(f, rf(-1.1, 1.1), 0.42)) nCan++;
    } else if (q < 0.48 * k) {
      const lx = rf(-1, 1),
        [x, z] = D.wp(f, lx, 0.1);
      if (D.ok(x, z, 0.75) && decorBanner(f, lx, 'banR')) D.mark(x, z, 0.8);
    }
  }
  let nCh = 0;
  for (const t of D.tiles) {
    if (t.kind !== 'cell' || t.hole || r() >= 0.3 * k || nCh >= cap(7)) continue;
    if (chand(t)) nCh++;
  }
  let nUrn = 0;
  for (const c of D.corners) {
    if (c.t.kind === 'boss' || c.t.kind === 'secret' || r() >= 0.22 * k || nUrn >= cap(12)) continue;
    if (urn(c)) nUrn++;
  }
  for (const c of D.corners) if (c.t.kind === 'boss') decorBrazier(c, 0, 0.85, true);
}
