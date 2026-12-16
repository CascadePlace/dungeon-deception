/*@@LOOK1*/
/* ===== look 1: The Molten Halls - black hexagonal basalt columns veined with magma, cooled-lava floor, sooty ceiling ===== */
// One fixed column layout (metres along a 4 m face) shared by the wall geometry and the wall texture, so painted joints line up with the modelled ones.
function moltenCols() {
  if (moltenCols.L) return moltenCols.L;
  const r = mulberry(48151),
    C = [],
    bd = [0];
  let u = 0;
  while (u < 3.999) {
    let w = 0.34 + r() * 0.26;
    if (4 - u - w < 0.3) w = 4 - u;
    C.push({ u0: u, u1: u + w });
    u += w;
    bd.push(0.16 + r() * 0.07);
  }
  const n = C.length;
  bd[n] = 0;
  C.forEach((c, i) => {
    const fm = i === 0 || i === n - 1 ? 0.02 : 0.07;
    c.d0 = bd[i];
    c.d1 = bd[i + 1];
    c.tone = r();
    c.fr =
      r() < 0.62
        ? [
            [0.14 + r() * 0.16, r() * fm],
            [0.66 + r() * 0.18, r() * fm],
          ]
        : [[0.35 + r() * 0.3, r() * fm * 0.6]]; // front facet edges: [fraction of width, depth]
    c.joints = r() < 0.45 ? [-1.2 + r() * 2.4] : [-1.6 + r() * 1.2, 0.2 + r() * 1.4]; // cross-joint heights (y, -2..2)
    const off = c.joints.map(() => -0.012 + r() * 0.04);
    off.push(-0.012 + r() * 0.04); // each drum sits a little proud or shy
    c.lv = [[-2, off[0]]];
    c.joints.forEach((y, j) => {
      c.lv.push([y - 0.05, off[j]], [y, Math.max(off[j], off[j + 1]) + 0.05], [y + 0.05, off[j + 1]]);
    });
    c.lv.push([2, off[off.length - 1]]);
  });
  C[n - 1].tone = C[0].tone;
  return (moltenCols.L = C);
}
// wall block: four faces of fluted hexagonal columns; tile edges stay at the box outline so neighbours and corners close seamlessly
function moltenWallGeo() {
  const C = moltenCols(),
    P = [],
    U = [],
    sx = TILE / 4,
    sy = WH / 4;
  const tri = (a, b, c, nx, ny, nz) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) {
      const t = b;
      b = c;
      c = t;
    }
    for (const p of [a, b, c]) {
      P.push(p[0], p[1], p[2]);
      U.push(p[3], p[4]);
    }
  };
  const strip = (A, B, nx, nz) => {
    let i = 0,
      j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      if (j >= B.length - 1 || (i < A.length - 1 && A[i + 1][1] <= B[j + 1][1])) {
        tri(A[i], B[j], A[i + 1], nx, 0, nz);
        i++;
      } else {
        tri(A[i], B[j], B[j + 1], nx, 0, nz);
        j++;
      }
    }
  };
  for (const [nx, nz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const pt = (u, y, d) => [
      (nx * (2 - d) + nz * (u - 2)) * sx,
      y * sy,
      (nz * (2 - d) - nx * (u - 2)) * sx,
      u / 4,
      (y + 2) / 4,
    ];
    for (const c of C) {
      const w = c.u1 - c.u0,
        E = [[-2, 0, 2].map((y) => pt(c.u0, y, c.d0))];
      for (const [f, fd] of c.fr)
        E.push(c.lv.map(([y, dd]) => pt(c.u0 + f * w, y, Math.min(0.2, Math.max(0, fd + dd)))));
      E.push([-2, 0, 2].map((y) => pt(c.u1, y, c.d1)));
      for (let i = 0; i < E.length - 1; i++) strip(E[i], E[i + 1], nx, nz);
    }
  }
  const h = WH / 2,
    t = TILE / 2,
    q = [
      [-t, h, -t, 0, 0],
      [t, h, -t, 1, 0],
      [t, h, t, 1, 1],
      [-t, h, t, 0, 1],
    ];
  tri(q[0], q[1], q[2], 0, 1, 0);
  tri(q[0], q[2], q[3], 0, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}
function moltenPath(x, p) {
  x.beginPath();
  x.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]);
}
// wall colour map (returned) + matching magma emissive map (map.moltenGlow); 1024px = one 4 m face
function moltenWallTex(pal, moss, seed) {
  const C = moltenCols(),
    S = 1024,
    K = S / 4,
    r = mulberry(seed),
    R = (a, b) => a + r() * (b - a),
    veins = [],
    hair = [],
    PI2 = Math.PI / 2;
  const wx = (x, fn) => {
    for (const ox of [-S, 0, S]) {
      x.save();
      x.translate(ox, 0);
      fn();
      x.restore();
    }
  };
  const heat = (y) => Math.max(0.12, Math.min(1, 1.25 - (1 - y / S) * 1.5)); // magma burns hottest near the floor
  for (let i = 1; i < C.length; i++)
    if (r() < 0.42) {
      const X = C[i].u0 * K,
        top = S * R(0.15, 0.7),
        p = [];
      for (let y = S + 4; y > top; y -= 14) p.push([X + R(-1.5, 1.5), y]);
      p.push([X, top]);
      veins.push({ p, w: R(2.2, 3.4), h: R(0.75, 1) });
    }
  C.forEach((c) =>
    c.joints.forEach((yj) => {
      if (r() < 0.38) {
        const Y = (2 - yj) * K,
          x0 = c.u0 * K + 3,
          x1 = c.u1 * K - 3,
          p = [];
        for (let X = x0; X < x1; X += 12) p.push([X, Y + R(-2.5, 2.5)]);
        p.push([x1, Y + R(-2, 2)]);
        veins.push({ p, w: R(1.6, 2.6), h: R(0.55, 0.9), flat: 1 });
      }
    }),
  );
  const walk = (X, Y, a, n, w, h, dp) => {
    const p = [[X, Y]];
    for (let s = 0; s < n; s++) {
      a += R(-0.35, 0.35);
      a = a * 0.85 - PI2 * 0.15;
      const st = R(8, 15);
      X += Math.cos(a) * st;
      Y += Math.sin(a) * st;
      p.push([X, Y]);
      if (dp < 2 && n - s > 6 && r() < 0.08)
        walk(X, Y, a + (r() < 0.5 ? -1 : 1) * R(0.5, 1.1), ((n - s) * R(0.3, 0.6)) | 0, w * 0.6, h * 0.85, dp + 1);
      if (Y < S * 0.12) break;
    }
    if (p.length > 2) veins.push({ p, w, h });
  };
  const nv = 3 + ((r() * 3) | 0);
  for (let i = 0; i < nv; i++) walk(R(0, S), S + 4, -PI2 + R(-0.4, 0.4), R(25, 60) | 0, R(2.2, 3.6), R(0.8, 1), 0);
  for (let i = 0; i < 46; i++) {
    let X = R(0, S),
      Y = R(0, S),
      a = R(0, 7);
    const p = [[X, Y]],
      n = 3 + ((r() * 7) | 0);
    for (let s = 0; s < n; s++) {
      a += R(-0.6, 0.6);
      const st = R(6, 14);
      X += Math.cos(a) * st;
      Y += Math.sin(a) * st;
      p.push([X, Y]);
    }
    hair.push({ p, w: R(0.8, 1.6) });
  }
  const runs = (v, fn) => {
    const p = v.p,
      n = p.length;
    for (let i = 0; i < n - 1; i += 5) {
      const j = Math.min(n - 1, i + 5),
        t = (i + j) / 2 / (n - 1),
        e = v.flat ? Math.min(1, t * 4, (1 - t) * 4) : Math.min(1, (1 - t) * 3.5),
        k = heat(p[(i + j) >> 1][1]) * v.h * e;
      if (k > 0.02) fn(p.slice(i, j + 1), k);
    }
  };
  const glow = canvasTex(S, S, (x) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, S, S);
    const g = x.createLinearGradient(0, S, 0, S * 0.9);
    g.addColorStop(0, 'rgba(255,70,12,.3)');
    g.addColorStop(1, 'rgba(255,40,0,0)');
    x.fillStyle = g;
    x.fillRect(0, S * 0.9, S, S * 0.1);
    x.lineCap = x.lineJoin = 'round';
    wx(x, () => {
      for (const v of veins)
        runs(v, (p, k) => {
          moltenPath(x, p);
          x.strokeStyle = `rgba(255,55,8,${0.13 * k})`;
          x.lineWidth = v.w * 5.5;
          x.stroke();
          x.strokeStyle = `rgba(255,105,22,${0.6 * k})`;
          x.lineWidth = v.w * 1.7;
          x.stroke();
          x.strokeStyle = `rgba(255,${(190 + 50 * k) | 0},${(90 + 70 * k) | 0},${Math.min(1, 1.1 * k)})`;
          x.lineWidth = Math.max(1, v.w * 0.55);
          x.stroke();
        });
    });
  });
  const mp = canvasTex(S, S, (x) => {
    x.fillStyle = 'rgb(31,30,34)';
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      const cx = R(0, S),
        cy = R(0, S),
        rad = R(40, 160),
        l = r() < 0.45;
      wx(x, () => {
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, l ? 'rgba(92,90,100,.1)' : 'rgba(0,0,0,.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      });
    }
    C.forEach((c, i) => {
      const X0 = c.u0 * K,
        X1 = c.u1 * K,
        w = X1 - X0,
        t = c.tone,
        fe = c.fr.map((f) => X0 + f[0] * w);
      x.fillStyle = t < 0.5 ? `rgba(0,0,0,${(0.5 - t) * 0.5})` : `rgba(120,112,112,${(t - 0.5) * 0.22})`;
      x.fillRect(X0, 0, w, S);
      let g = x.createLinearGradient(X0, 0, fe[0], 0);
      g.addColorStop(0, 'rgba(140,130,130,0)');
      g.addColorStop(1, 'rgba(140,130,130,.07)');
      x.fillStyle = g;
      x.fillRect(X0, 0, fe[0] - X0, S);
      x.fillStyle = 'rgba(0,0,0,.16)';
      x.fillRect(fe[fe.length - 1], 0, X1 - fe[fe.length - 1], S);
      for (let s = 0; s < 10; s++) {
        x.fillStyle = r() < 0.6 ? 'rgba(0,0,0,.08)' : 'rgba(130,125,135,.05)';
        x.fillRect(R(X0, X1), R(-20, S), R(1, 2), R(20, 120));
      }
      for (const X of fe) {
        x.fillStyle = 'rgba(150,140,140,.16)';
        x.fillRect(X - 1, 0, 2, S);
        x.fillStyle = 'rgba(0,0,0,.16)';
        x.fillRect(X + 1, 0, 2.5, S);
      }
      if (i > 0) {
        x.fillStyle = 'rgba(0,0,0,.45)';
        x.fillRect(X0 - 4, 0, 8, S);
        x.fillStyle = 'rgba(0,0,0,.85)';
        x.fillRect(X0 - 1.3, 0, 2.6, S);
      }
      x.lineCap = 'round';
      for (const yj of c.joints) {
        const Y = (2 - yj) * K,
          p = [];
        for (let X = X0 + 2; X < X1; X += 10) p.push([X, Y + R(-2.5, 2.5)]);
        p.push([X1 - 2, Y]);
        moltenPath(x, p);
        x.strokeStyle = 'rgba(0,0,0,.7)';
        x.lineWidth = 3.5;
        x.stroke();
        x.save();
        x.translate(0, 3.2);
        moltenPath(x, p);
        x.strokeStyle = 'rgba(150,135,125,.17)';
        x.lineWidth = 1.5;
        x.stroke();
        x.restore();
      }
    });
    for (let i = 0; i < 4200; i++) {
      x.fillStyle = `rgba(0,0,0,${R(0.25, 0.6)})`;
      x.beginPath();
      x.arc(R(0, S), R(0, S), R(0.6, 2.4), 0, 7);
      x.fill();
    }
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(165,165,180,${R(0.08, 0.25)})`;
      x.fillRect(R(0, S), R(0, S), R(1, 2), R(1, 2));
    }
    x.lineCap = x.lineJoin = 'round';
    wx(x, () => {
      for (const h of hair) {
        moltenPath(x, h.p);
        x.strokeStyle = 'rgba(0,0,0,.5)';
        x.lineWidth = h.w;
        x.stroke();
      }
      for (const v of veins)
        runs(v, (p, k) => {
          moltenPath(x, p);
          x.strokeStyle = `rgba(120,28,6,${0.22 * k})`;
          x.lineWidth = v.w * 7;
          x.stroke();
          x.strokeStyle = `rgba(70,14,3,${0.45 * k})`;
          x.lineWidth = v.w * 2.6;
          x.stroke();
          x.strokeStyle = 'rgba(16,4,2,.95)';
          x.lineWidth = Math.max(1, v.w * 0.8);
          x.stroke();
        });
    });
    // soot: blackened crown, streaks from the vault, plumes rising off the hot veins
    let g = x.createLinearGradient(0, 0, 0, S * 0.4);
    g.addColorStop(0, 'rgba(0,0,0,.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S * 0.4);
    for (let i = 0; i < 22; i++) {
      const sx = R(0, S),
        sw = R(5, 38),
        sl = S * R(0.2, 0.75),
        a = R(0.25, 0.5);
      wx(x, () => {
        const g = x.createLinearGradient(0, 0, 0, sl);
        g.addColorStop(0, `rgba(0,0,0,${a})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(sx, 0, sw, sl);
      });
    }
    for (const v of veins) {
      if (v.flat) continue;
      const T = v.p[v.p.length - 1],
        L = R(120, 300),
        W = R(18, 40);
      wx(x, () => {
        x.save();
        x.translate(T[0], T[1] - L * 0.45);
        x.scale(W / L, 1);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, L * 0.55);
        g.addColorStop(0, 'rgba(0,0,0,.42)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.beginPath();
        x.arc(0, 0, L * 0.55, 0, 7);
        x.fill();
        x.restore();
      });
    }
    g = x.createLinearGradient(0, S, 0, S * 0.88);
    g.addColorStop(0, 'rgba(80,18,4,.38)');
    g.addColorStop(1, 'rgba(80,18,4,0)');
    x.fillStyle = g;
    x.fillRect(0, S * 0.88, S, S * 0.12);
    grain(x, S, S, 18, r);
  });
  mp.moltenGlow = glow;
  return mp;
}
// cooled lava floor: wrapped Voronoi plates (ropy pahoehoe crust and glassy obsidian) split by fissures, some glowing; 1024px = 8 m
function moltenFloorTex(pal, seed) {
  const S = 1024,
    N = 7,
    cs = S / N,
    r = mulberry(seed),
    R = (a, b) => a + r() * (b - a),
    pts = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) pts.push([(i + 0.5 + R(-0.36, 0.36)) * cs, (j + 0.5 + R(-0.36, 0.36)) * cs]);
  const clip = (poly, cx, cy, qx, qy) => {
    const mx = (cx + qx) / 2,
      my = (cy + qy) / 2,
      nx = qx - cx,
      ny = qy - cy,
      out = [],
      f = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        fa = f(a),
        fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  };
  const md = (v) => ((v % S) + S) % S;
  const jag = (a, b) => {
    const fl = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]),
      p = fl ? b : a,
      q = fl ? a : b,
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      L = Math.hypot(dx, dy),
      n = Math.max(1, Math.round(L / 20)),
      out = [];
    const h = mulberry(
      ((Math.round(md((p[0] + q[0]) / 2) / 2) * 73856093) ^ (Math.round(md((p[1] + q[1]) / 2) / 2) * 19349663)) >>> 0,
    );
    for (let k = 1; k < n; k++) {
      const t = k / n,
        o = (h() - 0.5) * Math.min(8, L * 0.14);
      out.push([p[0] + dx * t - (dy / L) * o, p[1] + dy * t + (dx / L) * o]);
    }
    return fl ? out.reverse() : out;
  };
  const cells = pts.map(([cx, cy], idx) => {
    const i = idx % N,
      j = (idx / N) | 0,
      e = cs * 1.6;
    let poly = [
      [cx - e, cy - e],
      [cx + e, cy - e],
      [cx + e, cy + e],
      [cx - e, cy + e],
    ];
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) {
        if (!a && !b) continue;
        const ii = i + a,
          jj = j + b,
          wi = (ii + N) % N,
          wj = (jj + N) % N,
          q = pts[wj * N + wi];
        poly = clip(poly, cx, cy, q[0] + ((ii - wi) / N) * S, q[1] + ((jj - wj) / N) * S);
      }
    const jp = [];
    poly.forEach((v, k) => {
      jp.push(v);
      jp.push(...jag(v, poly[(k + 1) % poly.length]));
    });
    const ins = jp.map((p) => {
      const dx = p[0] - cx,
        dy = p[1] - cy,
        d = Math.hypot(dx, dy) || 1,
        s = Math.max(0, 1 - 4 / d);
      return [cx + dx * s, cy + dy * s];
    });
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const p of jp) {
      x0 = Math.min(x0, p[0]);
      y0 = Math.min(y0, p[1]);
      x1 = Math.max(x1, p[0]);
      y1 = Math.max(y1, p[1]);
    }
    return { c: [cx, cy], jp, ins, bb: [x0 - 10, y0 - 10, x1 + 10, y1 + 10] };
  });
  cells.forEach((c) => {
    c.ob = r() < 0.36;
    c.hot = r() < 0.17;
    c.tn = R(-8, 10);
    c.rope = !c.ob && r() < 0.62;
    c.ropes = [];
    c.frac = [];
    if (c.rope) {
      const fa = R(0, 7),
        fd = R(60, 140),
        ax = c.c[0] - Math.cos(fa) * fd,
        ay = c.c[1] - Math.sin(fa) * fd,
        fq = R(5, 9);
      let rad = Math.max(6, fd - 95);
      while (rad < fd + 95) {
        const a0 = fa - R(0.7, 1.25),
          a1 = fa + R(0.7, 1.25),
          ph = R(0, 7),
          am = R(0.8, 2.6),
          p = [];
        for (let a = a0; a <= a1; a += 0.07) {
          const q = rad + Math.sin(a * fq + ph) * am + Math.sin(a * 23 + ph * 2) * 0.7;
          p.push([ax + Math.cos(a) * q, ay + Math.sin(a) * q]);
        }
        c.ropes.push(p);
        rad += R(5, 10);
      }
    } else if (!c.ob)
      for (let i = 0; i < 4; i++) {
        let X = c.c[0] + R(-60, 60),
          Y = c.c[1] + R(-60, 60),
          a = R(0, 7);
        const p = [[X, Y]];
        for (let s = 0; s < 5; s++) {
          a += R(-0.6, 0.6);
          const st = R(8, 16);
          X += Math.cos(a) * st;
          Y += Math.sin(a) * st;
          p.push([X, Y]);
        }
        c.frac.push(p);
      }
    c.arcs = [];
    for (let i = 0; i < 5; i++) {
      const a0 = R(0, 6);
      c.arcs.push([c.c[0] + R(-40, 40), c.c[1] + R(-40, 40), R(10, 45), a0, a0 + R(1, 2.6)]);
    }
    c.dots = [];
    for (let i = 0; i < 40; i++) {
      const l = r() < 0.3;
      c.dots.push([
        c.c[0] + R(-90, 90),
        c.c[1] + R(-90, 90),
        R(1, 2.6),
        l ? 'rgba(150,140,135,.25)' : 'rgba(0,0,0,.45)',
      ]);
    }
  });
  const each = (c, fn) => {
    const b = c.bb;
    for (const oy of [-S, 0, S])
      for (const ox of [-S, 0, S]) {
        if (b[2] + ox < 0 || b[0] + ox > S || b[3] + oy < 0 || b[1] + oy > S) continue;
        fn(ox, oy);
      }
  };
  const poly = (x, P) => {
    x.beginPath();
    x.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length; i++) x.lineTo(P[i][0], P[i][1]);
    x.closePath();
  };
  const mp = canvasTex(S, S, (x) => {
    x.fillStyle = 'rgb(12,9,9)';
    x.fillRect(0, 0, S, S);
    x.lineCap = x.lineJoin = 'round';
    for (const c of cells)
      each(c, (ox, oy) => {
        x.save();
        x.translate(ox, oy);
        poly(x, c.ins);
        if (c.ob) {
          const v = c.tn * 0.4;
          x.fillStyle = `rgb(${(17 + v) | 0},${(15 + v) | 0},${(21 + v) | 0})`;
          x.fill();
          x.save();
          x.clip();
          const g = x.createLinearGradient(c.c[0] - 60, c.c[1] - 60, c.c[0] + 60, c.c[1] + 60);
          g.addColorStop(0, 'rgba(190,180,215,.1)');
          g.addColorStop(0.5, 'rgba(0,0,0,0)');
          g.addColorStop(1, 'rgba(150,140,180,.06)');
          x.fillStyle = g;
          x.fillRect(c.c[0] - 130, c.c[1] - 130, 260, 260);
          x.strokeStyle = 'rgba(170,160,200,.16)';
          x.lineWidth = 1.4;
          for (const a of c.arcs) {
            x.beginPath();
            x.arc(a[0], a[1], a[2], a[3], a[4]);
            x.stroke();
          }
          x.restore();
        } else {
          x.fillStyle = `rgb(${(41 + c.tn) | 0},${(37 + c.tn) | 0},${(36 + c.tn) | 0})`;
          x.fill();
          x.save();
          x.clip();
          for (const p of c.ropes) {
            moltenPath(x, p);
            x.strokeStyle = 'rgba(118,108,102,.15)';
            x.lineWidth = 2.4;
            x.stroke();
            x.save();
            x.translate(1.4, 1.8);
            moltenPath(x, p);
            x.strokeStyle = 'rgba(0,0,0,.34)';
            x.lineWidth = 1.8;
            x.stroke();
            x.restore();
          }
          for (const p of c.frac) {
            moltenPath(x, p);
            x.strokeStyle = 'rgba(0,0,0,.5)';
            x.lineWidth = 1.3;
            x.stroke();
          }
          for (const d of c.dots) {
            x.fillStyle = d[3];
            x.fillRect(d[0], d[1], d[2], d[2]);
          }
          x.restore();
        }
        poly(x, c.ins);
        x.strokeStyle = 'rgba(0,0,0,.55)';
        x.lineWidth = 3;
        x.stroke();
        x.restore();
      });
    for (const c of cells)
      if (c.hot)
        each(c, (ox, oy) => {
          x.save();
          x.translate(ox, oy);
          poly(x, c.jp);
          x.strokeStyle = 'rgba(120,26,6,.28)';
          x.lineWidth = 16;
          x.stroke();
          x.strokeStyle = 'rgba(28,6,2,.9)';
          x.lineWidth = 3;
          x.stroke();
          x.restore();
        });
    grain(x, S, S, 8, r);
  });
  const glow = canvasTex(S, S, (x) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, S, S);
    x.lineCap = x.lineJoin = 'round';
    for (const c of cells)
      each(c, (ox, oy) => {
        x.save();
        x.translate(ox, oy);
        poly(x, c.jp);
        x.strokeStyle = 'rgba(255,70,15,.08)';
        x.lineWidth = 3;
        x.stroke();
        x.restore();
      });
    for (const c of cells)
      if (c.hot)
        each(c, (ox, oy) => {
          x.save();
          x.translate(ox, oy);
          poly(x, c.jp);
          x.strokeStyle = 'rgba(255,60,10,.16)';
          x.lineWidth = 12;
          x.stroke();
          x.strokeStyle = 'rgba(255,105,26,.55)';
          x.lineWidth = 3.4;
          x.stroke();
          x.strokeStyle = 'rgba(255,210,125,.9)';
          x.lineWidth = 1.3;
          x.stroke();
          x.restore();
        });
  });
  const rough = canvasTex(
    512,
    512,
    (x) => {
      x.scale(0.5, 0.5);
      x.fillStyle = 'rgb(240,240,240)';
      x.fillRect(0, 0, S, S);
      for (const c of cells)
        each(c, (ox, oy) => {
          x.save();
          x.translate(ox, oy);
          poly(x, c.ins);
          const v = (200 + c.tn) | 0;
          x.fillStyle = c.ob ? 'rgb(46,46,46)' : `rgb(${v},${v},${v})`;
          x.fill();
          x.restore();
        });
    },
    false,
  );
  for (const t of [mp, glow, rough]) t.repeat.set(2, 2);
  return { map: mp, rough, glow };
}
// soot-black vault with faint ember speckle; 512px = 8 m
function moltenCeilTex(pal, seed) {
  const S = 512,
    r = mulberry(seed),
    R = (a, b) => a + r() * (b - a),
    cr = [],
    em = [];
  for (let i = 0; i < 16; i++) {
    let X = R(0, S),
      Y = R(0, S),
      a = R(0, 7);
    const p = [[X, Y]],
      n = 6 + ((r() * 10) | 0);
    for (let s = 0; s < n; s++) {
      a += R(-0.5, 0.5);
      const st = R(6, 14);
      X += Math.cos(a) * st;
      Y += Math.sin(a) * st;
      p.push([X, Y]);
    }
    cr.push({ p, hot: r() < 0.4, w: R(0.8, 1.8) });
  }
  for (let i = 0; i < 90; i++) em.push([R(0, S), R(0, S), R(1, 3.5), R(0.2, 0.8)]);
  const w9 = (x, fn) => {
    for (const oy of [-S, 0, S])
      for (const ox of [-S, 0, S]) {
        x.save();
        x.translate(ox, oy);
        fn();
        x.restore();
      }
  };
  const mp = canvasTex(S, S, (x) => {
    x.fillStyle = 'rgb(22,18,18)';
    x.fillRect(0, 0, S, S);
    const bl = [];
    for (let i = 0; i < 60; i++) bl.push([R(0, S), R(0, S), R(20, 90), r() < 0.4]);
    x.lineCap = x.lineJoin = 'round';
    w9(x, () => {
      for (const b of bl) {
        const g = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
        g.addColorStop(0, b[3] ? 'rgba(70,60,56,.16)' : 'rgba(0,0,0,.35)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
      }
      for (const c of cr) {
        moltenPath(x, c.p);
        x.strokeStyle = c.hot ? 'rgba(60,12,3,.8)' : 'rgba(0,0,0,.6)';
        x.lineWidth = c.w + 1;
        x.stroke();
      }
    });
    for (let i = 0; i < 1400; i++) {
      x.fillStyle = `rgba(0,0,0,${R(0.2, 0.5)})`;
      x.fillRect(R(0, S), R(0, S), R(1, 3), R(1, 3));
    }
    grain(x, S, S, 14, r);
  });
  const glow = canvasTex(S, S, (x) => {
    x.fillStyle = '#000';
    x.fillRect(0, 0, S, S);
    x.lineCap = x.lineJoin = 'round';
    w9(x, () => {
      for (const c of cr)
        if (c.hot) {
          moltenPath(x, c.p);
          x.strokeStyle = 'rgba(255,70,14,.22)';
          x.lineWidth = c.w * 4;
          x.stroke();
          x.strokeStyle = 'rgba(255,140,50,.55)';
          x.lineWidth = c.w * 0.8;
          x.stroke();
        }
      for (const e of em) {
        const q = e[2] * 2.2,
          g = x.createRadialGradient(e[0], e[1], 0, e[0], e[1], q);
        g.addColorStop(0, `rgba(255,150,60,${e[3]})`);
        g.addColorStop(0.4, `rgba(255,70,10,${e[3] * 0.35})`);
        g.addColorStop(1, 'rgba(255,40,0,0)');
        x.fillStyle = g;
        x.fillRect(e[0] - q, e[1] - q, q * 2, q * 2);
      }
    });
  });
  mp.moltenGlow = glow;
  return mp;
}
LOOK[1] = {
  wall: moltenWallTex,
  floor: moltenFloorTex,
  ceil: moltenCeilTex,
  wallGeo: moltenWallGeo,
  wallMat: (t) => ({
    emissive: 0xffffff,
    emissiveMap: t.moltenGlow,
    emissiveIntensity: 1.7,
    roughness: 0.6,
    metalness: 0.05,
    bumpScale: 0.06,
  }),
  floorMat: (fl) => ({
    emissive: 0xffffff,
    emissiveMap: fl.glow,
    emissiveIntensity: 1.5,
    bumpScale: 0.035,
    metalness: 0.08,
  }),
  ceilMat: (t) => ({
    emissive: 0xffffff,
    emissiveMap: t.moltenGlow,
    emissiveIntensity: 0.85,
    bumpMap: t,
    bumpScale: 0.05,
    roughness: 0.95,
  }),
};
