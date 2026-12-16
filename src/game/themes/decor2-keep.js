function decorKeep(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS,
    T = THEME_TX,
    K = KP2,
    BAY = K.bay,
    mine = lookOf() === LOOK[2],
    PZ = mine ? -0.13 : -0.02,
    TZ = mine ? -0.024 : -0.02; // face-frame depth of the plaster / of the timber fronts (box walls: the face)
  if (!T.k2oak) T.k2oak = kp2OakTex();
  if (!T.k2shield) T.k2shield = kp2ShieldTex();
  const iM = themeStd(0x26241f, { metalness: 0.6, roughness: 0.5 }),
    sM = themeStd(0x3e4146, { metalness: 0.7, roughness: 0.42 }),
    wM = themeStd(0xe8dcc0, { roughness: 0.7 }),
    oak = decorB(
      'k2oak',
      G.box,
      themeMat('k2oakM', () => new THREE.MeshStandardMaterial({ map: T.k2oak, color: 0xb8a898, roughness: 0.88 })),
    ),
    chr = decorB('k2char', G.box, themeStd(0x17120f, { roughness: 0.95 })),
    iron = decorB('k2iron', G.box, iM),
    ironC = decorB('k2ironC', G.cylC, iM),
    stB = decorB('k2stB', G.box, sM),
    stC = decorB('k2stC', G.cylC, sM),
    stS = decorB('k2stS', G.sph, sM),
    stP = decorB('k2stP', G.cap, sM),
    stK = decorB('k2stK', G.cone, sM),
    wax = decorB('wax', G.cyl, wM),
    drip = decorB('k2drip', G.sph, wM),
    ash = decorB('k2ash', G.cap, themeStd(0x4c4a47, { roughness: 1 })),
    plas = decorB('k2plas', G.ico, themeStd(0x8e877a, { roughness: 1 })),
    blk = decorB(
      'k2blk',
      G.box,
      themeMat('k2blkM', () => new THREE.MeshBasicMaterial({ color: 0x040303 })),
    ),
    pew = decorB('k2pew', G.cyl, themeStd(0x77756e, { metalness: 0.5, roughness: 0.42 })),
    dish = decorB('k2dish', G.disc, themeStd(0x67655e, { metalness: 0.4, roughness: 0.5 })),
    leath = decorB('k2leath', G.box, themeStd(0x3a2416, { roughness: 0.8 })),
    scorch = decorB(
      'scorch',
      G.disc,
      themeMat(
        'scorchM',
        () =>
          new THREE.MeshBasicMaterial({
            color: 0,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
      ),
    ),
    pane = decorB(
      'k2pane',
      G.plane,
      themeMat('moonPane', () => new THREE.MeshBasicMaterial({ color: 0xa8c4ff })),
    ),
    shield = decorTri(
      'k2shield',
      themeMat(
        'k2shieldM',
        () =>
          new THREE.MeshStandardMaterial({
            map: T.k2shield,
            alphaTest: 0.5,
            roughness: 0.6,
            metalness: 0.2,
            side: THREE.DoubleSide,
          }),
      ),
    ),
    shaft = decorTri(
      'beam',
      themeMat(
        'beamM',
        () =>
          new THREE.MeshBasicMaterial({
            map: T.beam,
            color: 0x5a78c8,
            transparent: true,
            opacity: 0.32,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
      ),
    );
  // heraldic shield over two crossed swords, hung in an upper plaster bay
  const trophy = (f, lx, ly) => {
    for (const s of [-1, 1]) {
      const a = s * 0.72,
        sn = Math.sin(a),
        cs = Math.cos(a),
        at = (d) => [lx - sn * d, ly - 0.04 + cs * d];
      let p = at(0);
      decorAdd(stB, f, p[0], p[1], PZ + 0.008, 0, 0, a, 0.042, 0.8, 0.008);
      p = at(0.43);
      decorAdd(iron, f, p[0], p[1], PZ + 0.014, 0, 0, a, 0.2, 0.03, 0.03);
      p = at(0.51);
      decorAdd(leath, f, p[0], p[1], PZ + 0.014, 0, 0, a, 0.032, 0.14, 0.032);
      p = at(0.6);
      decorAdd(stS, f, p[0], p[1], PZ + 0.014, 0, 0, 0, 0.032);
    }
    const c = rI(0, 3),
      u0 = (c & 1) * 0.5,
      v1 = 1 - (c >> 1) * 0.5,
      v0 = v1 - 0.5,
      w = 0.27,
      h = 0.33,
      z = PZ + 0.04;
    decorQuad(
      shield,
      f,
      [
        [lx - w, ly - h, z],
        [lx + w, ly - h, z],
        [lx + w, ly + h, z],
        [lx - w, ly + h, z],
      ],
      [u0, v0, u0 + 0.5, v0, u0 + 0.5, v1, u0, v1],
    );
  };
  // iron candle sconce on the centre stud, wax run down the candle and over the pan
  const candle = (f) => {
    const ly = Math.min(2.3, Math.max(1.75, f.y + 1.05)) - f.y,
      z = TZ + 0.17;
    decorAdd(iron, f, 0, ly, TZ + 0.01, 0, 0, 0, 0.08, 0.22, 0.02);
    decorAdd(iron, f, 0, ly - 0.07, TZ + 0.09, 0, 0, 0, 0.025, 0.025, 0.16);
    decorAdd(ironC, f, 0, ly - 0.055, z, 0, 0, 0, 0.075, 0.014, 0.075);
    const ch = rf(0.06, 0.17),
      cy = ly - 0.048;
    decorAdd(wax, f, 0, cy, z, 0, 0, 0, 0.024, ch, 0.024);
    for (let i = 0; i < 3; i++) {
      const a = rf(0, 6.28);
      decorAdd(
        drip,
        f,
        Math.cos(a) * 0.022,
        cy + ch * rf(0.25, 0.85),
        z + Math.sin(a) * 0.022,
        0,
        0,
        0,
        0.008,
        rf(0.018, 0.04),
        0.008,
      );
    }
    for (let i = 0; i < 2; i++) {
      const a = rf(0, 6.28);
      decorAdd(
        drip,
        f,
        Math.cos(a) * 0.072,
        ly - 0.075,
        z + Math.sin(a) * 0.072,
        0,
        0,
        0,
        0.009,
        rf(0.02, 0.045),
        0.009,
      );
    }
    if (r() < 0.6) {
      const [x, zw] = D.wp(f, 0, z),
        y = f.y + cy + ch + 0.035;
      decorHalo('candle', 0xffc070, 0.14, 0.95, x, y, zw);
      decorHalo('candleG', 0xff9a40, 0.7, 0.2, x, y + 0.02, zw);
    } else decorAdd(blk, f, 0, cy + ch + 0.01, z, 0, 0, 0, 0.005, 0.02, 0.005);
  };
  // a suit of plate on an oak plinth, halberd at its side
  const armour = (f, x, z) => {
    const F = { x, z, yaw: f.yaw + rf(-0.2, 0.2), y: f.y };
    decorAdd(oak, F, 0, 0.05, 0, 0, 0, 0, 0.58, 0.1, 0.46);
    for (const s of [-1, 1]) {
      decorAdd(stB, F, s * 0.1, 0.15, 0.05, 0, 0, 0, 0.11, 0.08, 0.24);
      decorAdd(stC, F, s * 0.1, 0.39, 0, 0, 0, 0, 0.065, 0.42, 0.065);
      decorAdd(stS, F, s * 0.1, 0.62, 0.025, 0, 0, 0, 0.075, 0.07, 0.075);
      decorAdd(stC, F, s * 0.1, 0.84, 0, 0, 0, 0, 0.08, 0.38, 0.08);
      decorAdd(stP, F, s * 0.25, 1.45, 0, 0, 0, -s * 0.55, 0.13, 0.1, 0.14);
      decorAdd(stC, F, s * 0.28, 1.17, 0.03, -0.15, 0, s * 0.1, 0.055, 0.46, 0.055);
      decorAdd(stS, F, s * 0.3, 0.92, 0.07, 0, 0, 0, 0.055, 0.06, 0.07);
    }
    decorAdd(stC, F, 0, 1.08, 0, 0, 0, 0, 0.2, 0.18, 0.15);
    decorAdd(stS, F, 0, 1.31, 0.015, 0, 0, 0, 0.22, 0.27, 0.15);
    decorAdd(stC, F, 0, 1.6, 0, 0, 0, 0, 0.07, 0.07, 0.07);
    decorAdd(stC, F, 0, 1.75, 0, 0, 0, 0, 0.125, 0.24, 0.125);
    decorAdd(stP, F, 0, 1.87, 0, 0, 0, 0, 0.125, 0.08, 0.125);
    decorAdd(blk, F, 0, 1.78, 0.12, 0, 0, 0, 0.17, 0.016, 0.02);
    decorAdd(oak, F, 0.4, 1.15, 0.1, 0, 0, 0, 0.032, 2.3, 0.032);
    decorAdd(stB, F, 0.4, 2.08, 0.18, 0, 0, 0, 0.014, 0.24, 0.15);
    decorAdd(stK, F, 0.4, 2.28, 0.1, 0, 0, 0, 0.03, 0.24, 0.03);
  };
  // a weapon rack with spears leant in it
  const rack = (f, x, z) => {
    const F = { x, z, yaw: f.yaw, y: f.y };
    for (const s of [-1, 1]) decorAdd(oak, F, s * 0.52, 0.78, 0, 0, 0, 0, 0.07, 1.56, 0.07);
    decorAdd(oak, F, 0, 1.32, 0, 0, 0, 0, 1.12, 0.06, 0.08);
    decorAdd(oak, F, 0, 0.42, 0, 0, 0, 0, 1.12, 0.06, 0.08);
    decorAdd(oak, F, 0, 0.04, 0.06, 0, 0, 0, 1.12, 0.08, 0.22);
    const n = rI(2, 4);
    for (let i = 0; i < n; i++) {
      const px = -0.36 + i * 0.24 + rf(-0.03, 0.03),
        t = rf(-0.07, 0.07),
        L = rf(1.75, 2);
      decorAdd(oak, F, px - (Math.sin(t) * L) / 2, 0.04 + (Math.cos(t) * L) / 2, 0.05, 0, 0, t, 0.028, L, 0.028);
      decorAdd(stK, F, px - Math.sin(t) * L, 0.04 + Math.cos(t) * L, 0.05, 0, 0, t, 0.032, 0.24, 0.032);
    }
  };
  // a leaded window in an upper bay, cold moonlight slanting in
  const win = (f, lx) => {
    const yb = K.g1 + 0.12 - f.y,
      yt = K.tp - 0.1 - f.y,
      yc = (yb + yt) / 2,
      hh = yt - yb;
    decorAdd(pane, f, lx, yc, PZ + 0.003, 0, 0, 0, 0.5, hh, 1);
    decorAdd(iron, f, lx, yc, PZ + 0.012, 0, 0, 0, 0.018, hh, 0.01);
    for (const t of [-1, 1]) decorAdd(iron, f, lx, yc + (t * hh) / 6, PZ + 0.012, 0, 0, 0, 0.5, 0.016, 0.01);
    for (const s of [-1, 1]) decorAdd(oak, f, lx + s * 0.29, yc, PZ + 0.03, 0, 0, 0, 0.08, hh + 0.1, 0.06);
    decorAdd(oak, f, lx, yb - 0.05, PZ + 0.05, 0, 0, 0, 0.7, 0.08, 0.1);
    decorAdd(oak, f, lx, yt + 0.05, PZ + 0.03, 0, 0, 0, 0.7, 0.08, 0.06);
    decorQuad(
      shaft,
      f,
      [
        [lx - 0.6, 0.02, 2.4],
        [lx + 0.6, 0.02, 2.4],
        [lx + 0.22, yt, PZ + 0.01],
        [lx - 0.22, yt, PZ + 0.01],
      ],
      [0, 0, 1, 0, 1, 1, 0, 1],
    );
    const [fx, fz] = D.wp(f, lx, 2.2);
    decorHalo('moonF', 0x5a7ac8, 1.8, 0.16, fx, f.y + 0.05, fz);
    S.glows.push({ x: fx, y: f.y + 1.2, z: fz, c: 0x8aa8ff, i: 0.6, d: 5.5 });
  };
  // a trestle table with benches, some knocked over, tankards and guttered candles on top (only in straight runs or dead ends, laid along the passage)
  const table = (t) => {
    const yaw = t.open.some((o) => o[0]) ? 0 : t.open.some((o) => o[1]) ? PI / 2 : r() < 0.5 ? 0 : PI / 2,
      F = { x: t.x + rf(-0.2, 0.2), z: t.z + rf(-0.2, 0.2), yaw, y: t.y },
      burnt = r() < 0.35;
    decorAdd(burnt ? chr : oak, F, 0, 0.76, 0, 0, 0, burnt ? rf(-0.04, 0.04) : 0, 2.3, 0.07, 0.82);
    for (const s of [-1, 1]) {
      decorAdd(oak, F, s * 0.85, 0.38, 0, 0, 0, 0, 0.08, 0.7, 0.1);
      decorAdd(oak, F, s * 0.85, 0.04, 0, 0, 0, 0, 0.1, 0.08, 0.72);
      decorAdd(oak, F, s * 0.85, 0.7, 0, 0, 0, 0, 0.1, 0.06, 0.72);
    }
    decorAdd(oak, F, 0, 0.3, 0, 0, 0, 0, 1.62, 0.06, 0.06);
    for (const s of [-1, 1]) {
      if (r() < 0.3) decorAdd(oak, F, rf(-0.2, 0.2), 0.15, s * rf(0.92, 1.05), s * 1.45, 0, 0, 2, 0.05, 0.3);
      else {
        decorAdd(oak, F, 0, 0.44, s * 0.64, 0, 0, 0, 2, 0.05, 0.3);
        for (const e of [-0.8, 0.8]) decorAdd(oak, F, e, 0.21, s * 0.64, 0, 0, 0, 0.05, 0.42, 0.24);
      }
    }
    const n = rI(2, 5);
    for (let i = 0; i < n; i++) {
      const px = rf(-0.95, 0.95),
        pz = rf(-0.26, 0.26),
        q = r();
      if (q < 0.35) decorAdd(dish, F, px, 0.797, pz, 0, 0, 0, 0.11);
      else if (q < 0.7) {
        if (r() < 0.3) decorAdd(pew, F, px, 0.84, pz, PI / 2, 0, 0, 0.045, 0.12, 0.045);
        else decorAdd(pew, F, px, 0.795, pz, 0, 0, 0, 0.045, 0.12, 0.045);
      } else {
        const h = rf(0.04, 0.1);
        decorAdd(wax, F, px, 0.795, pz, 0, 0, 0, 0.03, h, 0.03);
        decorAdd(drip, F, px + 0.028, 0.795 + h * 0.5, pz, 0, 0, 0, 0.008, 0.03, 0.008);
        decorAdd(drip, F, px, 0.797, pz, 0, 0, 0, 0.06, 0.005, 0.05);
      }
    }
    for (const e of [-0.65, 0.65]) {
      const [px, pz] = D.wp(F, e, 0);
      props.push({ x: px, z: pz, r: 0.55 });
    }
    D.mark(F.x, F.z, 1.6);
  };
  for (const f of D.faces) {
    const ub = 3.23 - f.y,
      roll = r(),
      side = r() < 0.5 ? -BAY : BAY;
    if (roll < 0.12 * k) {
      const [x, z] = D.wp(f, side, 0.1);
      if (D.ok(x, z, 0.75) && decorBanner(f, side, 'banB')) D.mark(x, z, 0.8);
    } else if (roll < 0.21 * k) {
      const [x, z] = D.wp(f, side, 0.1);
      if (ub > 1.3 && D.ok(x, z, 0.6)) {
        trophy(f, side, ub);
        D.mark(x, z, 0.65);
      }
    } else if (roll < 0.33 * k) {
      const [x, z] = D.wp(f, 0, 0.1);
      if (D.ok(x, z, 0.5)) {
        candle(f);
        D.mark(x, z, 0.55);
      }
    } else if (roll < 0.385 * k) {
      const [x, z] = D.wp(f, side, 0.42);
      if (D.ok(x, z, 0.6)) {
        armour(f, x, z);
        props.push({ x, z, r: 0.38 });
        D.mark(x, z, 0.75);
      }
    } else if (roll < 0.44 * k) {
      const [x, z] = D.wp(f, side, 0.25);
      if (D.ok(x, z, 0.65)) {
        rack(f, x, z);
        props.push({ x, z, r: 0.4 });
        D.mark(x, z, 0.8);
      }
    } else if (roll < 0.49 * k) {
      const [x, z] = D.wp(f, side, 0.1);
      if (D.ok(x, z, 0.6)) {
        win(f, side);
        D.mark(x, z, 0.7);
      }
    }
    // ash, charred timber and fallen daub along the foot of the walls
    if (r() < 0.3 * k) {
      const lx = rf(-1.5, 1.5),
        lz = rf(0.2, 0.8),
        [x, z] = D.wp(f, lx, lz);
      if (D.ok(x, z, 0.3)) {
        const t = r();
        if (t < 0.4) {
          decorAdd(ash, f, lx, 0, lz, 0, rf(0, 6), 0, rf(0.25, 0.5), rf(0.05, 0.12), rf(0.2, 0.38));
          const n = rI(1, 3);
          for (let j = 0; j < n; j++)
            decorAdd(
              chr,
              f,
              lx + rf(-0.3, 0.3),
              0.03,
              lz + rf(-0.2, 0.2),
              rf(-0.3, 0.3),
              rf(0, 6),
              rf(-0.2, 0.2),
              rf(0.12, 0.35),
              rf(0.04, 0.07),
              rf(0.05, 0.09),
            );
        } else if (t < 0.72) {
          decorAdd(scorch, f, lx, 0.012, lz + 0.2, 0, rf(0, 6), 0, rf(0.5, 0.9), 1, rf(0.4, 0.7));
          const n = rI(1, 3);
          for (let j = 0; j < n; j++)
            decorAdd(
              chr,
              f,
              lx + rf(-0.3, 0.3),
              0.03 + j * 0.045,
              lz + rf(-0.12, 0.12),
              rf(-0.06, 0.06),
              rf(-0.7, 0.7),
              rf(-0.08, 0.08),
              rf(0.6, 1.3),
              0.045,
              rf(0.1, 0.18),
            );
        } else {
          const n = rI(3, 6);
          for (let j = 0; j < n; j++)
            decorAdd(
              plas,
              f,
              lx + rf(-0.35, 0.35),
              0.025,
              lz * 0.5 + rf(-0.08, 0.2),
              rf(0, 3),
              rf(0, 3),
              rf(0, 3),
              rf(0.04, 0.11),
              rf(0.02, 0.04),
              rf(0.04, 0.09),
            );
          decorAdd(ash, f, lx, 0, lz * 0.5 + 0.05, 0, rf(0, 6), 0, rf(0.2, 0.35), rf(0.03, 0.06), rf(0.15, 0.25));
        }
        D.mark(x, z, 0.3);
      }
    }
  }
  for (const t of D.tiles) {
    // heavy ceiling beams: across corridors, in long runs through rooms, carried on corbels where they meet a wall
    if (mine) {
      const ax = t.walls.filter((w) => w.dx).length === 2 && t.walls.filter((w) => w.dy).length < 2,
        F = { x: t.x, z: t.z, yaw: ax ? 0 : PI / 2, y: 0 },
        F0 = { x: t.x, z: t.z, yaw: 0, y: 0 };
      decorAdd(oak, F, 0, WH - 0.12, 0, 0, 0, 0, TILE, 0.24, 0.26);
      for (const w of t.walls)
        if ((ax ? w.dx : w.dy) && r() < 0.7)
          decorAdd(oak, F0, w.dx * 1.87, WH - 0.37, w.dy * 1.87, 0, 0, 0, w.dx ? 0.26 : 0.3, 0.26, w.dx ? 0.3 : 0.26);
    }
    if (t.hole) continue;
    let tab = false;
    if (
      t.kind === 'cell' &&
      r() < 0.16 * k &&
      !(t.open.some((o) => o[0]) && t.open.some((o) => o[1])) &&
      D.ok(t.x, t.z, 1.6)
    ) {
      table(t);
      tab = true;
    }
    if ((t.kind === 'cell' || t.kind === 'boss') && r() < (tab ? 0.6 : 0.09) * k) decorChandelier(t);
    else if (r() < 0.1 * k) {
      const x = t.x + rf(-1, 1),
        z = t.z + rf(-1, 1);
      if (D.ok(x, z, 0.8)) {
        const F = { x, z, yaw: 0, y: t.y };
        decorAdd(scorch, F, 0, 0.011, 0, 0, rf(0, 6), 0, rf(0.8, 1.4), 1, rf(0.6, 1.1));
        decorAdd(ash, F, rf(-0.3, 0.3), 0, rf(-0.3, 0.3), 0, rf(0, 6), 0, rf(0.3, 0.55), rf(0.06, 0.12), rf(0.25, 0.4));
      }
    }
  }
  for (const c of D.corners) if (r() < 0.4 * k) decorWeb(c, rf(0.6, 1.3));
}
