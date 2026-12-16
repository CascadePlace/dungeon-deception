function decorCatacomb(D, k) {
  const G = THEME_GEO,
    { r, rf, rI } = D,
    S = decorS;
  const stM = themeStd(0x232226, { roughness: 0.95 }),
    st = decorB('ctS', G.box, stM),
    stD = decorB('ctSD', G.box, themeStd(0x141316, { roughness: 0.95 })),
    head = decorB('ctHead', G.sph, stM),
    rib = decorB('ctRib', G.box, themeStd(0x08080a, { roughness: 1 })),
    dk = decorB(
      'ctD',
      G.box,
      themeMat('ctDark', () => new THREE.MeshBasicMaterial({ color: 0x030304 })),
    ),
    im = themeStd(0x1a1a1d, { metalness: 0.65, roughness: 0.45 }),
    iron = decorB('ctI', G.box, im),
    bar = decorB('ctBar', G.cylC, im),
    link = decorB('ctL', G.link, im),
    hoop = decorB('ctHoop', G.ringT, im),
    disc = decorB('ctDisc', G.disc, im),
    wax = decorB('ctWax', G.cyl, themeStd(0xa09070, { roughness: 0.55 })),
    blob = decorB('ctBlob', G.sph, themeStd(0x968664, { roughness: 0.5 }));
  let nGl = 0;
  const glow = (p, i) => {
    if (p && nGl < 10) {
      nGl++;
      S.glows.push({ x: p[0], y: p[1] + 0.15, z: p[2], c: 0xffb468, i, d: 6.5, fl: 1 });
    }
  };
  const flame = (F, lx, ly, lz) => {
    const [wx, wz] = D.wp(F, lx, lz),
      wy = (F.y || 0) + ly;
    decorHalo('candle', 0xffc070, 0.14, 0.95, wx, wy, wz);
    decorHalo('candleG', 0xff9a40, 0.7, 0.2, wx, wy + 0.02, wz);
    return [wx, wy, wz];
  };
  const candle = (F, lx, ly, lz, h, rad, pan) => {
    decorAdd(wax, F, lx, ly, lz, 0, 0, 0, rad, h, rad);
    if (!pan) decorAdd(blob, F, lx, ly, lz, 0, 0, 0, rad * 1.8, rad * 0.6, rad * 1.8);
    if (h > 0.15) decorAdd(blob, F, lx + rad * 0.8, ly + h * 0.55, lz, 0, 0, 0, rad * 0.38, h * 0.32, rad * 0.38);
    return flame(F, lx, ly + h + 0.04, lz);
  };
  // candles guttering on skulls, wax run down the bone and pooled on the slab
  const cluster = (f, lx, lz) => {
    let p = null;
    const ns = r() < 0.35 ? 2 : 1;
    for (let j = 0; j < ns; j++) {
      const sx = lx + (j - (ns - 1) / 2) * 0.27 + rf(-0.03, 0.03),
        sz = lz + rf(-0.04, 0.04),
        s = rf(1, 1.25);
      decorSkull(f, sx, 0.095 * s, sz, rf(-0.6, 0.6), s);
      p = candle(f, sx, 0.17 * s, sz, rf(0.1, 0.24), rf(0.02, 0.027));
      for (let d = 0; d < 2; d++)
        decorAdd(
          blob,
          f,
          sx + rf(-0.07, 0.07),
          rf(0.08, 0.15) * s,
          sz + rf(0.04, 0.09),
          0,
          0,
          0,
          rf(0.012, 0.02),
          rf(0.035, 0.06),
          rf(0.012, 0.02),
        );
    }
    const nc = rI(1, 3);
    for (let j = 0; j < nc; j++) {
      const q = candle(f, lx + rf(-0.42, 0.42), 0, lz + rf(-0.08, 0.16), rf(0.05, 0.28), rf(0.016, 0.03));
      if (!p) p = q;
    }
    decorAdd(blob, f, lx, 0, lz + 0.03, 0, 0, 0, rf(0.26, 0.36), 0.012, rf(0.14, 0.2));
    return p;
  };
  // iron-bound stone sarcophagus: 0 knightly effigy, 1 gabled lid banded in iron, 2 lid shoved aside with the dead showing
  const sarc = (f, lz, kind) => {
    const L = 2.0,
      W = 0.82;
    let p;
    decorAdd(stD, f, 0, 0.06, lz, 0, 0, 0, L + 0.22, 0.12, W + 0.2);
    decorAdd(st, f, 0, 0.44, lz, 0, 0, 0, L, 0.64, W);
    for (const s of [-0.62, 0.62]) decorAdd(iron, f, s, 0.45, lz, 0, 0, 0, 0.07, 0.66, W + 0.04);
    decorAdd(iron, f, 0, 0.27, lz, 0, 0, 0, L + 0.04, 0.05, W + 0.04);
    if (kind === 2) {
      decorAdd(dk, f, 0, 0.762, lz, 0, 0, 0, L - 0.14, 0.01, W - 0.14);
      decorAdd(st, f, 0.32, 0.82, lz + 0.1, 0, 0.24, 0, L + 0.08, 0.1, W + 0.08);
      decorSkull(f, -0.66, 0.8, lz - 0.04, rf(-0.4, 0.4), 1.05);
      decorBone(f, -0.3, 0.775, lz - 0.14, 0.15, 0, 0.42);
      decorBone(f, -0.32, 0.775, lz + 0.06, -0.1, 0, 0.38);
      p = candle(f, -0.95, 0.765, lz + 0.36, rf(0.1, 0.2), 0.024);
      candle(f, 0.9, 0.87, lz - 0.08, rf(0.08, 0.16), 0.022);
    } else {
      decorAdd(st, f, 0, 0.81, lz, 0, 0, 0, L + 0.1, 0.1, W + 0.1);
      if (kind === 0) {
        decorAdd(st, f, -0.7, 0.9, lz, 0, 0, 0, 0.26, 0.08, 0.34);
        decorAdd(head, f, -0.66, 0.97, lz, 0, 0, 0, 0.11, 0.1, 0.12);
        decorAdd(st, f, 0.05, 0.93, lz, 0, 0, 0, 1.15, 0.15, 0.38);
        decorAdd(st, f, 0.0, 1.01, lz, 0, 0, 0, 0.9, 0.05, 0.3);
        decorAdd(st, f, 0.7, 0.96, lz, 0, 0, 0, 0.14, 0.22, 0.28);
        decorAdd(iron, f, 0.08, 1.045, lz, 0, 0, 0, 0.95, 0.02, 0.05);
        decorAdd(iron, f, -0.34, 1.05, lz, 0, 0, 0, 0.03, 0.025, 0.22);
      } else {
        decorAdd(st, f, 0, 0.86, lz, PI / 4, 0, 0, L, 0.3, 0.3);
        decorAdd(iron, f, 0, 1.075, lz, 0, 0, 0, L * 0.92, 0.03, 0.05);
        for (const s of [-0.55, 0.55]) decorAdd(iron, f, s, 0.86, lz, PI / 4, 0, 0, 0.05, 0.33, 0.33);
      }
      p = candle(f, -0.95, 0.86, lz + 0.36, rf(0.1, 0.22), 0.024);
      if (r() < 0.6) candle(f, 0.95, 0.86, lz + 0.36, rf(0.06, 0.18), 0.022);
      if (r() < 0.5) candle(f, 0.93, 0.86, lz - 0.34, rf(0.06, 0.14), 0.02);
    }
    return p;
  };
  const place = (f, lz) => {
    for (const o of [-0.7, 0, 0.7]) {
      const [x, z] = D.wp(f, o, lz);
      if (!D.ok(x, z, 0.55)) return false;
    }
    glow(sarc(f, lz, rI(0, 2)), 0.9);
    for (const o of [-0.55, 0.55]) {
      const [px, pz] = D.wp(f, o, lz);
      props.push({ x: px, z: pz, r: 0.45 });
    }
    const [x, z] = D.wp(f, 0, lz);
    D.mark(x, z, 1.35);
    return true;
  };
  // standing iron candelabrum: tripod, knopped shaft, crossed arms, five candles in drip pans
  const candelabrum = (F, lz) => {
    const Hh = 1.5;
    let p = null;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.4,
        ca = Math.cos(a),
        sa = Math.sin(a);
      decorAdd(bar, F, ca * 0.12, 0.11, lz + sa * 0.12, -0.55 * sa, 0, 0.55 * ca, 0.014, 0.28, 0.014);
    }
    decorAdd(bar, F, 0, (0.2 + Hh) / 2, lz, 0, 0, 0, 0.02, Hh - 0.2, 0.02);
    for (const y of [0.24, 0.8, Hh - 0.25]) decorAdd(hoop, F, 0, y, lz, 0, 0, 0, 0.045, 0.12, 0.045);
    decorAdd(iron, F, 0, Hh, lz, 0, 0, 0, 0.78, 0.03, 0.03);
    decorAdd(iron, F, 0, Hh - 0.1, lz, 0, 0, 0, 0.03, 0.03, 0.5);
    decorAdd(bar, F, 0, Hh + 0.03, lz, 0, 0, 0, 0.012, 0.06, 0.012);
    for (const [ox, oy, oz] of [
      [-0.38, Hh, 0],
      [0.38, Hh, 0],
      [0, Hh - 0.1, -0.24],
      [0, Hh - 0.1, 0.24],
      [0, Hh + 0.06, 0],
    ]) {
      decorAdd(hoop, F, ox, oy + 0.015, lz + oz, 0, 0, 0, 0.055, 0.15, 0.055);
      const q = candle(F, ox, oy + 0.015, lz + oz, rf(0.1, 0.2), 0.022, 1);
      if (!ox && !oz) p = q;
    }
    return p;
  };
  // gibbet cage hung by a chain in a corner, with what is left of its prisoner
  const cage = (F, lz) => {
    const y0 = 1.95,
      y1 = 2.85,
      R = 0.3,
      top = WH - (F.y || 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      decorAdd(bar, F, Math.cos(a) * R, (y0 + y1) / 2, lz + Math.sin(a) * R, 0, 0, 0, 0.012, y1 - y0, 0.012);
    }
    for (const y of [y0, y0 + 0.45, y1]) decorAdd(hoop, F, 0, y, lz, 0, 0, 0, R, R * 1.4, R);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 8,
        ca = Math.cos(a),
        sa = Math.sin(a);
      decorAdd(bar, F, ca * R * 0.5, y1 + 0.1, lz + sa * R * 0.5, -sa, 0, ca, 0.012, 0.36, 0.012);
    }
    decorAdd(disc, F, 0, y0, lz, 0, 0, 0, R, 1, R);
    decorAdd(disc, F, 0, y0 - 0.005, lz, PI, 0, 0, R, 1, R);
    decorAdd(link, F, 0, y1 + 0.25, lz, 0, 0, 0, 0.05, 0.07, 0.05);
    const n = Math.max(0, Math.floor((top - (y1 + 0.3)) / 0.11));
    for (let j = 0; j < n; j++)
      decorAdd(link, F, 0, top - 0.06 - j * 0.11, lz, 0, ((j % 2) * PI) / 2, 0, 0.035, 0.055, 0.035);
    decorSkull(F, rf(-0.08, 0.08), y0 + 0.1, lz + rf(-0.08, 0.08), rf(-1, 1), 1);
    for (let j = 0; j < 3; j++)
      decorBone(F, rf(-0.12, 0.12), y0 + 0.03, lz + rf(-0.12, 0.12), rf(-PI, PI), 0, rf(0.2, 0.34));
  };
  for (const de of D.deadEnds) if (r() < 0.65 * k) place(de.f, 0.58);
  for (const t of D.tiles)
    if (t.kind === 'cell' && !t.hole && t.walls.length && r() < 0.1 * k)
      place(t.walls[rI(0, t.walls.length - 1)], 0.58);
  for (const c of D.corners) {
    const kk = c.t.kind;
    if (kk === 'secret') continue;
    const q = r(),
      room = kk !== 'corr';
    if (room && q < 0.18 * k) {
      const [x, z] = D.wp(c, 0, 0.72);
      if (D.ok(x, z, 0.4)) {
        glow(candelabrum(c, 0.72), 1.15);
        props.push({ x, z, r: 0.28 });
        D.mark(x, z, 0.6);
      }
    } else if (q < (room ? 0.26 : 0.045) * k && WH - c.t.y > 3.5) {
      const [x, z] = D.wp(c, 0, 0.78);
      if (D.ok(x, z, 0.3)) {
        cage(c, 0.78);
        D.mark(x, z, 0.45);
      }
    }
    if (r() < 0.45 * k) decorWeb(c, rf(0.6, 1.15));
  }
  for (const f of D.faces) {
    if (WH - f.y > 2.7 && r() < 0.04 * k) {
      const lx = rf(-1.05, 1.05),
        [x, z] = D.wp(f, lx, 0.2);
      // iron-grilled reliquary bolted over the bones, a skull behind the bars
      if (D.ok(x, z, 0.6)) {
        const yc = rf(1.3, 1.6),
          w = 0.6,
          h = 0.5,
          dp = 0.2;
        decorAdd(dk, f, lx, yc, 0.008, 0, 0, 0, w, h, 0.012);
        decorAdd(iron, f, lx, yc - h / 2, dp / 2, 0, 0, 0, w + 0.05, 0.04, dp);
        decorAdd(iron, f, lx, yc + h / 2, dp / 2, 0, 0, 0, w + 0.05, 0.04, dp);
        decorAdd(iron, f, lx - w / 2, yc, dp / 2, 0, 0, 0, 0.04, h + 0.04, dp);
        decorAdd(iron, f, lx + w / 2, yc, dp / 2, 0, 0, 0, 0.04, h + 0.04, dp);
        for (let j = 1; j < 5; j++) decorAdd(bar, f, lx - w / 2 + (j * w) / 5, yc, dp - 0.01, 0, 0, 0, 0.01, h, 0.01);
        decorAdd(bar, f, lx, yc + 0.06, dp - 0.01, 0, 0, PI / 2, 0.009, w, 0.009);
        decorSkull(f, lx + rf(-0.08, 0.08), yc - h / 2 + 0.1, 0.075, rf(-0.35, 0.35), 0.85);
        if (r() < 0.5) candle(f, lx + rf(-0.2, 0.2), yc + h / 2 + 0.02, dp * 0.5, rf(0.06, 0.16), 0.02);
        D.mark(x, z, 0.6);
      }
    } else if (r() < 0.04 * k) {
      const lx = rf(-1.4, 1.4),
        lz = rf(0.3, 0.55),
        bottom = f.y + 2.1,
        n = Math.min(rI(6, 13), Math.floor((WH - 0.05 - bottom) / 0.11));
      if (n >= 3) {
        const C0 = D.C(f);
        for (let j = 0; j < n; j++)
          decorAdd(link, C0, lx, WH - 0.06 - j * 0.11, lz, 0, ((j % 2) * PI) / 2, 0, 0.035, 0.055, 0.035);
        decorAdd(link, C0, lx, WH - 0.06 - n * 0.11 - 0.05, lz, PI / 2, 0, 0, 0.075, 0.075, 0.075);
      }
    }
    if (r() < 0.045 * k) {
      const lx = rf(-1.3, 1.3),
        lz = rf(0.2, 0.3),
        [x, z] = D.wp(f, lx, lz);
      if (D.ok(x, z, 0.5)) {
        const p = cluster(f, lx, lz);
        if (r() < 0.35) glow(p, 0.8);
        D.mark(x, z, 0.55);
      }
    } else if (r() < 0.1 * k) {
      const lx = rf(-1.5, 1.5),
        [x, z] = D.wp(f, lx, 0.35);
      if (D.ok(x, z, 0.4)) {
        const n = rI(2, 4);
        for (let j = 0; j < n; j++)
          decorBone(f, lx + rf(-0.35, 0.35), 0.024, rf(0.15, 0.5), rf(-PI, PI), 0, rf(0.22, 0.44));
        if (r() < 0.3) decorSkull(f, lx + rf(-0.3, 0.3), 0.09, rf(0.15, 0.4), rf(-1.2, 1.2), 1);
        D.mark(x, z, 0.35);
      }
    }
  }
  // low vaulting: a stone rib across every tile edge between two open tiles, springing from the pilasters on sloped haunches
  if (k >= 1) {
    const isW = (x, y) => {
      const v = D.at(x, y);
      return v === 1 || v === 9;
    };
    for (const t of D.tiles)
      for (const [ax, ay] of [
        [1, 0],
        [0, 1],
      ]) {
        if (!D.tileAt[t.tx + ax + ',' + (t.ty + ay)]) continue;
        const F = { x: t.x + ax * 2, z: t.z + ay * 2, yaw: ax ? 0 : PI / 2, y: 0 },
          nA = ax ? isW(t.tx, t.ty - 1) && isW(t.tx + 1, t.ty - 1) : isW(t.tx - 1, t.ty) && isW(t.tx - 1, t.ty + 1),
          nB = ax ? isW(t.tx, t.ty + 1) && isW(t.tx + 1, t.ty + 1) : isW(t.tx + 1, t.ty) && isW(t.tx + 1, t.ty + 1);
        if (!nA && !nB) continue;
        decorAdd(rib, F, 0, WH - 0.1, 0, 0, 0, 0, 0.34, 0.2, 4);
        if (nA) decorAdd(rib, F, 0, WH - 0.42, -1.73, -0.65, 0, 0, 0.3, 0.16, 0.72);
        if (nB) decorAdd(rib, F, 0, WH - 0.42, 1.73, 0.65, 0, 0, 0.3, 0.16, 0.72);
      }
  }
}
