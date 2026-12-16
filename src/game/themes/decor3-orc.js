function decorOrc(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D;
  const pole = decorB('oPole', G.cyl, themeStd(0x5a3c22)),
    rod = decorB('oRod', G.cylC, themeStd(0x4a321c)),
    tip = decorB('oTip', G.cone, themeStd(0x9a7a50)),
    rope = decorB('oRope', G.box, themeStd(0x86704a)),
    horn = decorB('oHorn', G.cone, themeStd(0xe2d4b0, { roughness: 0.6 })),
    iron = decorB('oIron', G.cone, themeStd(0x77736a, { metalness: 0.7, roughness: 0.38 })),
    blade = decorB('oBlade', G.box, themeStd(0x5e5a52, { metalness: 0.7, roughness: 0.4 })),
    fur = decorB('oFur', G.sph, themeStd(0x5e4630, { roughness: 1 })),
    furD = decorB('oFurD', G.sph, themeStd(0x2e241c, { roughness: 1 })),
    meat = decorB('oMeat', G.sph, themeStd(0x7a3420, { roughness: 0.6 })),
    bone = decorB('bone', G.cylC, themeStd(0xd6caac, { roughness: 0.75 })),
    hq = decorTri(
      'oHide',
      themeMat(
        'oHideM',
        () =>
          new THREE.MeshStandardMaterial({
            map: orcHideTex(),
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.95,
          }),
      ),
    );
  // heap of gnawed bones at the foot of the palisade
  const pile = (f, lx) => {
    const n = rI(5, 9);
    for (let j = 0; j < n; j++)
      decorBone(f, lx + rf(-0.45, 0.45), rf(0.025, 0.1), rf(0.08, 0.45), rf(0, PI), rf(-0.3, 0.3), rf(0.22, 0.45));
    const ns = rI(0, 2);
    for (let j = 0; j < ns; j++) decorSkull(f, lx + rf(-0.35, 0.35), 0.1, rf(0.15, 0.35), rf(-0.6, 0.6), rf(0.9, 1.15));
    if (r() < 0.5)
      decorAdd(horn, f, lx + rf(-0.4, 0.4), 0.05, rf(0.2, 0.4), PI / 2 - 0.2, rf(0, PI * 2), 0, 0.04, 0.35, 0.04);
  };
  // a hide stretched on a stick frame and laced to the logs
  const hide = (f, lx) => {
    const y0 = rf(0.85, 1.05),
      y1 = y0 + rf(1.3, 1.55),
      hw = rf(0.55, 0.66),
      lz = 0.1,
      fl = r() < 0.5,
      uA = fl ? 0.496 : 0.004,
      uB = fl ? 0.004 : 0.496,
      cy = (y0 + y1) / 2,
      H = y1 - y0 + 0.3,
      W = hw * 2 + 0.3;
    decorQuad(
      hq,
      f,
      [
        [lx - hw, y1, lz],
        [lx + hw, y1, lz],
        [lx + hw, y0, lz],
        [lx - hw, y0, lz],
      ],
      [uA, 1, uB, 1, uB, 0, uA, 0],
    );
    for (const sx of [-1, 1]) decorAdd(rod, f, lx + sx * hw, cy, lz + 0.02, 0, 0, rf(-0.04, 0.04), 0.028, H, 0.028);
    for (const yy of [y0, y1]) decorAdd(rod, f, lx, yy, lz + 0.05, 0, 0, PI / 2 + rf(-0.04, 0.04), 0.026, W, 0.026);
    for (const sx of [-1, 1])
      for (const yy of [y0, y1]) decorAdd(rope, f, lx + sx * hw, yy, lz + 0.05, 0, 0, PI / 4, 0.07, 0.07, 0.07);
  };
  // crossed bones, a skull and two tusks lashed onto the logs
  const charm = (f, lx, y) => {
    decorAdd(bone, f, lx, y, 0.08, 0, 0, PI / 4, 0.026, 0.62, 0.026);
    decorAdd(bone, f, lx, y, 0.1, 0, 0, -PI / 4, 0.026, 0.62, 0.026);
    decorAdd(rope, f, lx, y, 0.1, 0, 0, PI / 4, 0.07, 0.07, 0.05);
    decorSkull(f, lx, y + 0.02, 0.16, 0, 1.25);
    decorAdd(horn, f, lx - 0.16, y - 0.12, 0.14, 0.25, 0, 0.55, 0.035, 0.3, 0.035);
    decorAdd(horn, f, lx + 0.16, y - 0.12, 0.14, 0.25, 0, -0.55, 0.035, 0.3, 0.035);
  };
  // weapon rack: two posts and two bars, spears (and the odd axe) leaning on it
  const rack = (f, lx) => {
    const n = rI(3, 5),
      W = n * 0.3 + 0.3;
    for (const sx of [-1, 1]) {
      decorAdd(pole, f, lx + (sx * W) / 2, 0, 0.3, 0, 0, 0, 0.045, 1.55, 0.045);
      decorAdd(rope, f, lx + (sx * W) / 2, 1.38, 0.3, 0, 0, PI / 4, 0.09, 0.09, 0.09);
    }
    decorAdd(rod, f, lx, 1.38, 0.3, 0, 0, PI / 2, 0.035, W + 0.25, 0.035);
    decorAdd(rod, f, lx, 0.32, 0.36, 0, 0, PI / 2, 0.035, W + 0.25, 0.035);
    for (let j = 0; j < n; j++) {
      const px = lx - W / 2 + 0.3 + j * 0.3 + rf(-0.04, 0.04),
        ax = r() < 0.25,
        tl = -rf(0.17, 0.24),
        L = ax ? rf(1.5, 1.7) : rf(2.1, 2.45),
        bz = 0.62,
        ty = L * Math.cos(tl),
        tz = bz + L * Math.sin(tl);
      decorAdd(pole, f, px, 0, bz, tl, 0, 0, 0.022, L, 0.022);
      if (ax) decorAdd(blade, f, px + 0.09, ty - 0.14, tz + 0.02, tl, 0, 0, 0.18, 0.22, 0.03);
      else {
        decorAdd(iron, f, px, ty, tz, tl, 0, 0, 0.04, 0.3, 0.025);
        decorAdd(rope, f, px, ty - 0.03, tz + 0.005, tl, 0, 0, 0.05, 0.08, 0.05);
      }
    }
  };
  // spiked barricade (cheval-de-frise) along a corridor wall
  const cheval = (f, lx, n) => {
    const sp = 0.5,
      L = (n - 1) * sp,
      bz = 0.72,
      by = 0.5;
    decorAdd(rod, f, lx, by, bz, 0, 0, PI / 2, 0.07, L + 0.5, 0.07);
    for (let j = 0; j < n; j++) {
      const px = lx - L / 2 + j * sp,
        b = 0.78 + rf(-0.06, 0.06);
      for (const sg of [1, -1]) {
        const a = sg * b,
          len = 1.6;
        decorAdd(rod, f, px + sg * 0.03, by, bz, a, 0, 0, 0.04, len, 0.04);
        decorAdd(
          tip,
          f,
          px + sg * 0.03,
          by + (Math.cos(a) * len) / 2,
          bz + (Math.sin(a) * len) / 2,
          a,
          0,
          0,
          0.04,
          0.22,
          0.04,
        );
      }
      decorAdd(rope, f, px, by, bz, 0, 0, 0, 0.1, 0.1, 0.16);
    }
    for (let j = 0; j < n; j += 2) {
      const [x, z] = D.wp(f, lx - L / 2 + j * sp, bz);
      props.push({ x, z, r: 0.42 });
    }
  };
  // skull totem on a pole
  const totem = (f, lx) => {
    const H = rf(1.7, 2.4),
      lz = 0.38;
    decorAdd(pole, f, lx, 0, lz, rf(-0.05, 0.05), 0, rf(-0.05, 0.05), 0.055, H, 0.055);
    decorSkull(f, lx, H + 0.05, lz, rf(-0.3, 0.3), 1.35);
    decorAdd(tip, f, lx, H + 0.12, lz, 0, 0, 0, 0.03, 0.26, 0.03);
    decorAdd(horn, f, lx - 0.12, H + 0.12, lz, 0, 0, 0.9, 0.035, 0.3, 0.035);
    decorAdd(horn, f, lx + 0.12, H + 0.12, lz, 0, 0, -0.9, 0.035, 0.3, 0.035);
    decorAdd(rod, f, lx, H - 0.45, lz, 0, 0, PI / 2, 0.03, 0.7, 0.03);
    for (const s of [-0.3, 0.3]) {
      decorAdd(bone, f, lx + s, H - 0.65, lz, 0, 0, rf(-0.1, 0.1), 0.02, 0.36, 0.02);
      decorAdd(rope, f, lx + s, H - 0.46, lz, 0, 0, 0, 0.012, 0.06, 0.012);
    }
    decorSkull(f, lx, H - 0.85, lz + 0.06, 0, 0.9);
  };
  // hide lean-to against the back of a dead end, with furs to sleep on
  const leanTo = (f) => {
    const W = 1.5,
      yb = 2.5,
      yf = 1.55,
      zf = 1.15;
    decorQuad(
      hq,
      f,
      [
        [-W, yb, 0.04],
        [W, yb, 0.04],
        [W, yf, zf],
        [-W, yf, zf],
      ],
      [0.504, 1, 0.996, 1, 0.996, 0, 0.504, 0],
    );
    for (const sx of [-1.38, 1.38]) {
      decorAdd(pole, f, sx, 0, zf + 0.03, 0, 0, 0, 0.05, yf + 0.1, 0.05);
      decorAdd(rope, f, sx, yf, zf + 0.03, 0, 0, PI / 4, 0.1, 0.1, 0.1);
    }
    decorAdd(rod, f, 0, yf, zf + 0.03, 0, 0, PI / 2, 0.045, W * 2 + 0.2, 0.045);
    decorAdd(rod, f, 0, yb, 0.07, 0, 0, PI / 2, 0.04, W * 2 + 0.1, 0.04);
    decorAdd(fur, f, -0.5, 0.04, 0.55, 0, 0.3, 0, 0.55, 0.07, 0.4);
    decorAdd(furD, f, 0.55, 0.05, 0.6, 0, -0.2, 0, 0.5, 0.08, 0.38);
    decorSkull(f, 1.1, 0.1, 0.35, -0.5, 1.1);
    decorAdd(horn, f, -1.1, 0.06, 0.4, PI / 2 - 0.15, 0.8, 0, 0.05, 0.4, 0.05);
  };
  // roasting spit over a campfire
  const spit = (T, yaw) => {
    const F = { x: T.x, z: T.z, yaw, y: T.y };
    for (const sx of [-0.62, 0.62]) {
      decorAdd(pole, F, sx, 0, 0, 0, 0, 0, 0.025, 0.8, 0.025);
      decorAdd(rod, F, sx - 0.05, 0.85, 0, 0, 0, 0.5, 0.016, 0.18, 0.016);
      decorAdd(rod, F, sx + 0.05, 0.85, 0, 0, 0, -0.5, 0.016, 0.18, 0.016);
    }
    decorAdd(rod, F, 0, 0.8, 0, 0, 0, PI / 2, 0.018, 1.45, 0.018);
    decorAdd(meat, F, 0, 0.78, 0, 0, 0, 0, 0.17, 0.12, 0.12);
  };
  // dead ends first: a lean-to camp with a fire (at most four fires)
  let fires = 0;
  for (const de of D.deadEnds) {
    if (r() >= 0.75 * k) continue;
    const f = de.f,
      [x, z] = D.wp(f, 0, 0.62);
    let tent = false;
    if (D.ok(x, z, 1.35)) {
      leanTo(f);
      tent = true;
      for (const sx of [-0.85, 0.85]) {
        const [px, pz] = D.wp(f, sx, 0.55);
        props.push({ x: px, z: pz, r: 0.5 });
        D.mark(px, pz, 0.9);
      }
      D.mark(x, z, 1);
    }
    if (fires < 4) {
      const [fx, fz] = D.wp(f, 0, tent ? 2.55 : 1.98),
        T = { x: fx, z: fz, y: f.y };
      if (decorCampfire(T)) {
        fires++;
        spit(T, f.yaw);
      }
    }
  }
  // wall faces: at most one feature each
  for (const f of D.faces) {
    const q = r() / k,
      kind = f.t.kind;
    if (q < 0.09) {
      const lx = rf(-1.3, 1.3),
        [x, z] = D.wp(f, lx, 0.28);
      if (D.ok(x, z, 0.55)) {
        pile(f, lx);
        D.mark(x, z, 0.55);
      }
    } else if (q < 0.16) {
      const lx = rf(-0.9, 0.9),
        [x, z] = D.wp(f, lx, 0.15);
      if (D.ok(x, z, 0.75)) {
        hide(f, lx);
        D.mark(x, z, 0.8);
      }
    } else if (q < 0.21) {
      const lx = rf(-0.8, 0.8),
        [x, z] = D.wp(f, lx, 0.2);
      if (D.ok(x, z, 0.6)) {
        charm(f, lx, rf(1.9, 2.4));
        D.mark(x, z, 0.6);
      }
    } else if (q < 0.27) {
      if (kind === 'corr') {
        const n = rI(3, 5),
          L = (n - 1) * 0.5,
          lx = rf(-1.6 + L / 2, 1.6 - L / 2),
          [x, z] = D.wp(f, lx, 0.72);
        if (D.ok(x, z, L / 2 + 0.5)) {
          cheval(f, lx, n);
          D.mark(x, z, L / 2 + 0.7);
        }
      } else {
        const lx = rf(-0.9, 0.9),
          [x, z] = D.wp(f, lx, 0.45);
        if (D.ok(x, z, 0.85)) {
          rack(f, lx);
          D.mark(x, z, 0.9);
        }
      }
    } else if (q < 0.32) {
      const lx = rf(-1.4, 1.4),
        [x, z] = D.wp(f, lx, 0.38);
      if (D.ok(x, z, 0.45)) {
        totem(f, lx);
        D.mark(x, z, 0.5);
      }
    } else if (q < 0.36 && kind !== 'corr') {
      const lx = rf(-1, 1),
        [x, z] = D.wp(f, lx, 0.2);
      if (D.ok(x, z, 0.7) && decorBanner(f, lx, 'banO')) D.mark(x, z, 0.7);
    }
  }
  // great skull totems in room corners
  for (const c of D.corners) {
    if (c.t.kind !== 'cell' || r() >= 0.14 * k) continue;
    const [x, z] = D.wp(c, 0, 0.55);
    if (!D.ok(x, z, 0.45)) continue;
    const H = Math.min(2.4, WH - c.y - 0.7),
      T = { x, z, yaw: c.yaw, y: c.y };
    decorAdd(pole, T, 0, 0, 0, 0, 0, 0, 0.07, H, 0.07);
    decorAdd(rod, T, 0, H - 0.55, 0, 0, 0, PI / 2, 0.035, 0.9, 0.035);
    decorSkull(T, 0, H + 0.08, 0, 0, 1.25);
    decorSkull(T, 0, H - 0.3, 0.03, 0, 1.05);
    decorAdd(horn, T, 0.1, H + 0.14, 0, 0, 0, -1.0, 0.03, 0.22, 0.03);
    decorAdd(horn, T, -0.1, H + 0.14, 0, 0, 0, 1.0, 0.03, 0.22, 0.03);
    for (const s of [-0.38, 0.38]) decorAdd(bone, T, s, H - 0.8, 0, 0, 0, 0, 0.02, 0.4, 0.02);
    D.mark(x, z, 0.6);
  }
}
function decorCampfire(t) {
  const D = decorD,
    G = THEME_GEO,
    { rf } = D,
    F = { x: t.x, z: t.z, yaw: 0, y: t.y };
  if (!D.ok(t.x, t.z, 0.75)) return false;
  const st = decorB('fStone', G.ico, themeStd(0x4a4440)),
    log = decorB('fLog', G.cylC, themeStd(0x3a2412)),
    coal = decorB(
      'coal',
      G.ico,
      themeMat(
        'coalM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x2a0a00,
            emissive: 0xff4a10,
            emissiveIntensity: 1.2,
            flatShading: true,
          }),
      ),
    );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2;
    decorAdd(st, F, Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5, rf(0, 3), rf(0, 3), 0, 0.12, 0.09, 0.11);
  }
  for (let i = 0; i < 3; i++)
    decorAdd(log, F, 0, 0.12, 0, rf(-0.1, 0.1), (i / 3) * PI + rf(0, 0.3), PI / 2, 0.05, 0.8, 0.05);
  for (let i = 0; i < 5; i++)
    decorAdd(coal, F, rf(-0.2, 0.2), 0.05, rf(-0.2, 0.2), rf(0, 3), rf(0, 3), 0, 0.07, 0.05, 0.07);
  decorFlame(t.x, t.y + 0.2, t.z, 1.2);
  props.push({ x: t.x, z: t.z, r: 0.6 });
  decorS.glows.push({ x: t.x, y: t.y + 0.7, z: t.z, c: 0xff7a2a, i: 1.6, d: 8, fl: 1 });
  D.mark(t.x, t.z, 1.3);
  return true;
}
