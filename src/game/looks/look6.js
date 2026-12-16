/*@@LOOK6*/
/* ----- look 6: the Shadow Labyrinth - polished black marble and obsidian slabs, violet runes, starry void ----- */
(function () {
  const S6 = 0.18,
    B6 = 0.3,
    T6 = 0.36; // wall layout (m): pilaster half-width at each tile seam, plinth height, cornice height
  // V-groove profile around each slab: c = distance (m) inward from the pilaster/plinth/cornice edge; returns depth into the tile
  const P6 = (c) =>
    c < 0 ? 0 : c < 0.1 ? (0.12 * c) / 0.1 : c < 0.16 ? 0.12 : c < 0.26 ? 0.12 * (1 - (c - 0.16) / 0.1) : 0;
  function l6Veins(r, W, H, n, l0, l1, st) {
    const out = [];
    const walk = (x, y, a, len, w, kind, dep) => {
      const p = [x, y],
        ph = r() * 6.3,
        curl = (r() - 0.5) * 0.03;
      for (let i = 0; i < len; i += st) {
        a += (r() - 0.5) * 0.26 + Math.sin(i * 0.011 + ph) * 0.045 + curl;
        x += Math.cos(a) * st;
        y += Math.sin(a) * st;
        p.push(x, y);
        if (dep < 2 && r() < 0.011)
          walk(x, y, a + (r() < 0.5 ? 1 : -1) * (0.35 + r() * 0.7), len * (0.12 + r() * 0.3), w * 0.6, kind, dep + 1);
      }
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (let i = 0; i < p.length; i += 2) {
        x0 = Math.min(x0, p[i]);
        x1 = Math.max(x1, p[i]);
        y0 = Math.min(y0, p[i + 1]);
        y1 = Math.max(y1, p[i + 1]);
      }
      const P = new Path2D();
      P.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) P.lineTo(p[i], p[i + 1]);
      out.push({ P, w, kind, x0, x1, y0, y1 });
    };
    for (let i = 0; i < n; i++)
      walk(r() * W, r() * H, r() * 6.283, l0 + r() * (l1 - l0), 0.7 + r() * 0.8, r() < 0.5 ? 1 : 0, 0);
    return out;
  }
  // stroke vein paths seamlessly (wrapped copies); passes = [[colourFn(v), widthFn(v)], ...]
  function l6Stroke(x, V, W, H, passes) {
    x.lineCap = 'round';
    x.lineJoin = 'round';
    const O = [-2, -1, 0, 1, 2];
    for (const [cf, wf] of passes)
      for (const v of V) {
        const c = cf(v);
        if (!c) continue;
        x.strokeStyle = c;
        x.lineWidth = wf(v);
        for (const i of O)
          for (const j of O) {
            const ox = i * W,
              oy = j * H;
            if (v.x1 + ox < -30 || v.x0 + ox > W + 30 || v.y1 + oy < -30 || v.y0 + oy > H + 30) continue;
            x.save();
            x.translate(ox, oy);
            x.stroke(v.P);
            x.restore();
          }
      }
  }
  function l6Clouds(x, r, W, H, n, cols, a, r0, r1) {
    for (let i = 0; i < n; i++) {
      const cx = r() * W,
        cy = r() * H,
        rad = r0 + r() * (r1 - r0),
        c = cols[(r() * cols.length) | 0],
        al = (a * (0.4 + r() * 0.6)).toFixed(3);
      for (const ox of [-W, 0, W])
        for (const oy of [-H, 0, H]) {
          const px = cx + ox,
            py = cy + oy;
          if (px + rad < 0 || px - rad > W || py + rad < 0 || py - rad > H) continue;
          const g = x.createRadialGradient(px, py, 0, px, py, rad);
          g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${al})`);
          g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
          x.fillStyle = g;
          x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
        }
    }
  }
  // arcane glyphs centred on 0,0 (about 30 x 40 units): the game's runes plus seeded lattice sigils
  function l6Glyphs(r, n) {
    const out = [],
      R = typeof RUNES !== 'undefined' ? RUNES : [];
    for (let i = 0; i < n; i++) {
      if (R.length && i % 3 === 0) {
        out.push({ p: new Path2D(R[((i / 3) | 0) % R.length]), c: -20 });
        continue;
      }
      const p = new Path2D(),
        nd = () => [((r() * 3) | 0) * 11 - 11, ((r() * 4) | 0) * 11 - 16.5];
      if (r() < 0.65) {
        p.moveTo(0, -16.5);
        p.lineTo(0, 16.5);
      }
      const m = 2 + ((r() * 2) | 0);
      for (let j = 0; j < m; j++) {
        const a = nd(),
          b = nd();
        if (a[0] === b[0] && a[1] === b[1]) continue;
        p.moveTo(a[0], a[1]);
        p.lineTo(b[0], b[1]);
      }
      if (r() < 0.3) {
        const a = nd();
        p.moveTo(a[0] + 4, a[1]);
        p.arc(a[0], a[1], 4, 0, 6.283);
      }
      if (r() < 0.2) {
        p.moveTo(0, -8);
        p.lineTo(6, 0);
        p.lineTo(0, 8);
        p.lineTo(-6, 0);
        p.closePath();
      }
      out.push({ p, c: 0 });
    }
    return out;
  }
  function l6Glyph(x, g, cx, cy, s, lw, rot) {
    x.save();
    x.translate(cx, cy);
    if (rot) x.rotate(rot);
    x.scale(s, s);
    x.translate(g.c, g.c);
    x.lineWidth = lw / s;
    x.stroke(g.p);
    x.restore();
  }

  /* walls: 1024px = one 4 m face; u = metres from the left tile seam, y = metres above the floor */
  function l6Wall(pal, moss, seed) {
    const r = mulberry(seed),
      W = 1024,
      H = 1024,
      PU = W / TILE,
      PV = H / WH,
      X = (e) => e * PU,
      Y = (y) => (WH - y) * PV;
    const veins = l6Veins(r, W, H, 9, 500, 1100, 5),
      gl = l6Glyphs(r, 24),
      nR = 18,
      fr = [];
    for (let i = 0; i < nR; i++) fr.push(gl[(r() * gl.length) | 0]);
    const scr = [];
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283,
        L = 8 + r() * 40,
        sx = r() * W,
        sy = r() * H;
      scr.push([sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L]);
    }
    const smu = [];
    for (let i = 0; i < 34; i++) smu.push([r() * W, r() * H, 30 + r() * 90, 0.15 + r() * 0.3]);
    // key outlines
    const ox0 = X(S6),
      oy0 = Y(WH - T6),
      ox1 = W - X(S6),
      oy1 = Y(B6); // outer edge of the groove ring
    const rect = (x, e) => {
      x.beginPath();
      x.rect(ox0 + X(e), oy0 + X(e), ox1 - ox0 - 2 * X(e), oy1 - oy0 - 2 * X(e));
    };
    const cx = W / 2,
      cy = Y(2.0),
      cR = X(0.95);
    const hexa = (x) => {
      x.beginPath();
      for (let t = 0; t < 2; t++) {
        for (let m = 0; m < 3; m++) {
          const a = -PI / 2 + (t * PI) / 3 + (m * 2 * PI) / 3,
            px = cx + Math.cos(a) * cR * 0.84,
            py = cy + Math.sin(a) * cR * 0.84;
          m ? x.lineTo(px, py) : x.moveTo(px, py);
        }
        x.closePath();
      }
    };
    const frieze = (x, lw) => {
      for (let i = 0; i < nR; i++) l6Glyph(x, fr[i], ((i + 0.5) * W) / nR, Y(WH - T6 / 2), 1.2, lw);
    };
    const vLines = (x, lw) => {
      for (const e of [0.06, 0.12]) {
        x.lineWidth = lw;
        x.beginPath();
        x.moveTo(X(e), oy0);
        x.lineTo(X(e), oy1);
        x.moveTo(W - X(e), oy0);
        x.lineTo(W - X(e), oy1);
        x.stroke();
      }
    };
    const hLines = (x, lw) => {
      x.lineWidth = lw;
      x.beginPath();
      for (const py of [8, oy0 - 8, oy1 + 9, H - 9]) {
        x.moveTo(0, py);
        x.lineTo(W, py);
      }
      x.stroke();
    };
    const plinthL = (x, lw) => {
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(0, Y(B6 * 0.5));
      x.lineTo(W, Y(B6 * 0.5));
      x.stroke();
    };
    const seam = (x, w) => {
      x.fillRect(0, oy0, w, oy1 - oy0);
      x.fillRect(W - w, oy0, w, oy1 - oy0);
    };
    const circ = (x, lw) => {
      x.lineWidth = lw;
      x.beginPath();
      x.arc(cx, cy, cR, 0, 6.283);
      x.stroke();
      x.beginPath();
      x.arc(cx, cy, cR * 0.93, 0, 6.283);
      x.stroke();
      x.lineWidth = lw * 0.75;
      hexa(x);
      x.stroke();
    };
    const hexDots = (x, rad) => {
      for (let m = 0; m < 6; m++) {
        const a = -PI / 2 + (m * PI) / 3;
        x.beginPath();
        x.arc(cx + Math.cos(a) * cR * 0.84, cy + Math.sin(a) * cR * 0.84, rad, 0, 6.283);
        x.fill();
      }
    };

    const tex = canvasTex(W, H, (x) => {
      x.fillStyle = '#17121f';
      x.fillRect(0, 0, W, H);
      l6Clouds(
        x,
        r,
        W,
        H,
        70,
        [
          [74, 56, 110],
          [36, 28, 54],
          [96, 84, 132],
          [8, 5, 14],
          [8, 5, 14],
        ],
        0.12,
        60,
        260,
      );
      l6Stroke(x, veins, W, H, [
        [() => 'rgba(70,46,110,.07)', (v) => v.w * 26],
        [(v) => (v.kind ? 'rgba(124,62,206,.13)' : 'rgba(150,142,190,.1)'), (v) => v.w * 10],
        [(v) => (v.kind ? 'rgba(150,84,236,.4)' : 'rgba(176,170,210,.34)'), (v) => v.w * 3],
        [(v) => (v.kind ? 'rgba(212,170,255,.85)' : 'rgba(236,234,248,.9)'), (v) => v.w * 0.95],
      ]);
      // obsidian pilasters, cornice and plinth (near-black, faint vertical sheen)
      x.fillStyle = 'rgba(6,4,10,.84)';
      x.fillRect(0, 0, X(S6), H);
      x.fillRect(W - X(S6), 0, X(S6), H);
      x.fillRect(0, 0, W, oy0);
      x.fillRect(0, oy1, W, H - oy1);
      for (let i = 0; i < 10; i++) {
        const px = r() * X(S6);
        x.fillStyle = `rgba(110,96,150,${(0.03 + r() * 0.05).toFixed(3)})`;
        x.fillRect(px, 0, 1 + r() * 3, H);
        x.fillRect(W - px, 0, 1 + r() * 3, H);
      }
      // groove ring: dark bevels, black channel floor with a violet inlay
      x.fillStyle = 'rgba(4,2,8,.6)';
      x.beginPath();
      x.rect(ox0, oy0, ox1 - ox0, oy1 - oy0);
      x.rect(ox0 + X(0.26), oy0 + X(0.26), ox1 - ox0 - 2 * X(0.26), oy1 - oy0 - 2 * X(0.26));
      x.fill('evenodd');
      x.strokeStyle = '#08040f';
      x.lineWidth = X(0.06);
      rect(x, 0.13);
      x.stroke();
      x.strokeStyle = 'rgba(176,112,255,.95)';
      x.lineWidth = 3;
      rect(x, 0.13);
      x.stroke();
      // silver inlay frame on the slab, silver hairlines on pilasters / cornice / plinth
      x.strokeStyle = 'rgba(206,200,236,.55)';
      x.lineWidth = 2;
      rect(x, 0.34);
      x.stroke();
      x.strokeStyle = 'rgba(190,184,220,.6)';
      vLines(x, 1.6);
      hLines(x, 1.6);
      // engraved arcane circle (faint silver), glowing points
      x.strokeStyle = 'rgba(196,186,232,.2)';
      circ(x, 3);
      x.fillStyle = 'rgba(190,130,255,.9)';
      hexDots(x, 4);
      // runic frieze on the cornice, glowing seam and plinth lines
      x.strokeStyle = 'rgba(206,156,255,.95)';
      x.lineCap = 'round';
      x.lineJoin = 'round';
      frieze(x, 3);
      x.strokeStyle = 'rgba(176,112,255,.95)';
      plinthL(x, 3);
      x.fillStyle = 'rgba(176,112,255,.95)';
      seam(x, 3);
      grain(x, W, H, 5, r);
    });

    const em = canvasTex(W, H, (x) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, W, H);
      l6Stroke(x, veins, W, H, [[(v) => (v.kind ? 'rgba(84,34,160,.45)' : null), (v) => v.w * 1.1]]);
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.shadowColor = '#7a38ff';
      x.shadowBlur = 12;
      x.strokeStyle = '#6e36d6';
      x.lineWidth = 3;
      rect(x, 0.13);
      x.stroke();
      x.strokeStyle = '#9a5cff';
      plinthL(x, 3);
      x.fillStyle = '#9a5cff';
      seam(x, 3);
      x.shadowBlur = 10;
      x.strokeStyle = '#c08cff';
      frieze(x, 3.2);
      x.fillStyle = '#8a50f0';
      hexDots(x, 3.5);
      x.shadowBlur = 0;
      x.fillStyle = '#b080ff';
      for (let i = 0; i <= nR; i++) {
        x.beginPath();
        x.arc((i * W) / nR, Y(WH - T6 / 2), 2.2, 0, 6.283);
        x.fill();
      }
    });

    const bump = canvasTex(
      W,
      H,
      (x) => {
        x.fillStyle = '#808080';
        x.fillRect(0, 0, W, H);
        l6Stroke(x, veins, W, H, [[() => '#767676', (v) => v.w * 1.3]]);
        x.strokeStyle = '#777';
        x.lineWidth = 0.8;
        x.beginPath();
        for (const s of scr) {
          x.moveTo(s[0], s[1]);
          x.lineTo(s[2], s[3]);
        }
        x.stroke();
        x.lineCap = 'round';
        x.lineJoin = 'round';
        x.strokeStyle = '#a8a8a8';
        rect(x, 0.34);
        x.lineWidth = 2;
        x.stroke();
        vLines(x, 2);
        hLines(x, 2);
        x.strokeStyle = '#4a4a4a';
        circ(x, 3);
        x.strokeStyle = '#303030';
        frieze(x, 4);
        plinthL(x, 4);
        x.fillStyle = '#404040';
        seam(x, 4);
      },
      false,
    );

    const rough = canvasTex(
      512,
      512,
      (x) => {
        x.scale(0.5, 0.5);
        x.fillStyle = '#2c2c2c';
        x.fillRect(0, 0, W, H);
        for (const [sx, sy, rad, a] of smu) {
          const g = x.createRadialGradient(sx, sy, 0, sx, sy, rad);
          g.addColorStop(0, `rgba(96,96,96,${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(96,96,96,0)');
          x.fillStyle = g;
          x.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
        }
        l6Stroke(x, veins, W, H, [[() => '#3a3a3a', (v) => v.w * 2.5]]);
        x.fillStyle = '#1e1e1e';
        x.fillRect(0, 0, X(S6), H);
        x.fillRect(W - X(S6), 0, X(S6), H);
        x.fillRect(0, 0, W, oy0);
        x.fillRect(0, oy1, W, H - oy1);
        x.strokeStyle = '#6a6a6a';
        x.lineWidth = X(0.08);
        rect(x, 0.13);
        x.stroke();
        x.lineCap = 'round';
        x.strokeStyle = '#808080';
        circ(x, 4);
        frieze(x, 4);
        plinthL(x, 4);
        x.fillStyle = '#808080';
        seam(x, 4);
      },
      false,
    );
    tex.l6 = { em, bump, rough };
    return tex;
  }

  /* wall geometry: one monolithic slab per face framed by a sharp V-groove, flush pilasters at the tile seams, plinth and cornice.
   Non-indexed so every bevel stays crisp; 4 faces x 162 + 2 = 650 triangles. Edges stay on the tile boundary. */
  function l6Geo() {
    const hT = TILE / 2,
      hV = WH / 2,
      eU = [0, S6, S6 + 0.1, S6 + 0.16, S6 + 0.26],
      eT = [0, T6, T6 + 0.1, T6 + 0.16, T6 + 0.26];
    const us = eU
        .map((e) => e - hT)
        .concat(
          eU
            .slice()
            .reverse()
            .map((e) => hT - e),
        ),
      ys = [0, B6, B6 + 0.1, B6 + 0.16, B6 + 0.26].concat(
        eT
          .slice()
          .reverse()
          .map((e) => WH - e),
      );
    const dep = (u, y) => P6(Math.min(hT - Math.abs(u) - S6, y - B6, WH - y - T6)),
      P = [],
      UV = [];
    for (const [nx, nz, tx, tz] of [
      [0, 1, 1, 0],
      [0, -1, -1, 0],
      [1, 0, 0, -1],
      [-1, 0, 0, 1],
    ]) {
      const V = (u, y) => {
        const d = dep(u, y),
          k = hT - d;
        return [nx * k + tx * u, y - hV, nz * k + tz * u, (u + hT) / TILE, y / WH, d];
      };
      for (let i = 0; i < us.length - 1; i++)
        for (let j = 0; j < ys.length - 1; j++) {
          const a = V(us[i], ys[j]),
            b = V(us[i + 1], ys[j]),
            c = V(us[i + 1], ys[j + 1]),
            d = V(us[i], ys[j + 1]);
          for (const v of Math.abs(a[5] - c[5]) >= Math.abs(b[5] - d[5]) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]) {
            P.push(v[0], v[1], v[2]);
            UV.push(v[3], v[4]);
          }
        }
    }
    for (const [x, z] of [
      [-hT, -hT],
      [-hT, hT],
      [hT, hT],
      [-hT, -hT],
      [hT, hT],
      [hT, -hT],
    ]) {
      P.push(x, hV, z);
      UV.push((x + hT) / TILE, (z + hT) / TILE);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.computeVertexNormals();
    return g;
  }

  /* floor: mirror-black marble, one 4 m tile per repeat, glowing violet arcane tessellation (diamond lattice, circles, 8-point stars) */
  function l6Floor(pal, seed) {
    const r = mulberry(seed),
      W = 1024,
      H = 1024,
      c = W / 2,
      veins = l6Veins(r, W, H, 5, 400, 900, 6),
      gl = l6Glyphs(r, 15);
    const rn = [];
    for (let i = 0; i < 12; i++) rn.push(gl[(r() * gl.length) | 0]);
    const sm = [];
    for (let i = 0; i < 26; i++) sm.push([r() * W, r() * H, 40 + r() * 120, 0.1 + r() * 0.25]);
    // the whole inlay as one path, with wrapped copies so lines meet across tile seams
    const IP = new Path2D();
    const star = (px, py, R) => {
      for (let t = 0; t < 2; t++) {
        for (let m = 0; m < 4; m++) {
          const a = (t * PI) / 4 + (m * PI) / 2,
            qx = px + Math.cos(a) * R,
            qy = py + Math.sin(a) * R;
          m ? IP.lineTo(qx, qy) : IP.moveTo(qx, qy);
        }
        IP.closePath();
      }
    };
    const ring = (px, py, R) => {
      IP.moveTo(px + R, py);
      IP.arc(px, py, R, 0, PI * 2);
    };
    const dia = (px, py, h) => {
      IP.moveTo(px, py - h);
      IP.lineTo(px + h, py);
      IP.lineTo(px, py + h);
      IP.lineTo(px - h, py);
      IP.closePath();
    };
    for (const ox of [-W, 0, W])
      for (const oy of [-H, 0, H]) {
        const px = c + ox,
          py = c + oy;
        dia(px, py, c);
        dia(px, py, c - 26);
        if (!ox && !oy) {
          ring(px, py, 330);
          ring(px, py, 312);
          ring(px, py, 250);
          star(px, py, 110);
          ring(px, py, 46);
        }
        star(ox, oy, 150);
        ring(ox, oy, 96);
        ring(ox, oy, 30);
      }
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * PI * 2;
      IP.moveTo(c + Math.cos(a) * 312, c + Math.sin(a) * 312);
      IP.lineTo(c + Math.cos(a) * 330, c + Math.sin(a) * 330);
    }
    const inlay = (x, lw, runes) => {
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.lineWidth = lw;
      x.stroke(IP);
      if (runes)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2;
          l6Glyph(x, rn[i], c + Math.cos(a) * 281, c + Math.sin(a) * 281, 0.82, lw * 0.8, a + PI / 2);
        }
    };
    const joints = (x) => {
      x.fillRect(0, 0, W, 2);
      x.fillRect(0, H - 2, W, 2);
      x.fillRect(0, 0, 2, H);
      x.fillRect(W - 2, 0, 2, H);
    };
    const map = canvasTex(W, H, (x) => {
      x.fillStyle = '#0c0a12';
      x.fillRect(0, 0, W, H);
      l6Clouds(
        x,
        r,
        W,
        H,
        46,
        [
          [44, 34, 66],
          [26, 20, 40],
          [64, 58, 88],
          [4, 3, 8],
        ],
        0.1,
        70,
        240,
      );
      l6Stroke(x, veins, W, H, [
        [() => 'rgba(110,96,150,.08)', (v) => v.w * 9],
        [() => 'rgba(168,160,200,.22)', (v) => v.w * 2.2],
        [() => 'rgba(214,210,236,.45)', (v) => v.w * 0.8],
      ]);
      x.fillStyle = 'rgba(0,0,0,.85)';
      joints(x);
      x.fillStyle = 'rgba(180,174,214,.45)';
      x.fillRect(3, 0, 1, H);
      x.fillRect(0, 3, W, 1);
      x.strokeStyle = 'rgba(118,66,204,.9)';
      inlay(x, 6, true);
      x.strokeStyle = 'rgba(222,214,246,.8)';
      inlay(x, 1.6, false);
      grain(x, W, H, 4, r);
    });
    const em = canvasTex(W, H, (x) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, W, H);
      x.shadowColor = '#6a2ae0';
      x.shadowBlur = 14;
      x.strokeStyle = '#6c36d4';
      inlay(x, 4, true);
    });
    const rough = canvasTex(
      512,
      512,
      (x) => {
        x.scale(0.5, 0.5);
        x.fillStyle = '#1c1c1c';
        x.fillRect(0, 0, W, H);
        for (const [sx, sy, rad, a] of sm) {
          const g = x.createRadialGradient(sx, sy, 0, sx, sy, rad);
          g.addColorStop(0, `rgba(84,84,84,${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(84,84,84,0)');
          x.fillStyle = g;
          x.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
        }
        x.fillStyle = '#808080';
        joints(x);
        x.strokeStyle = '#3c3c3c';
        inlay(x, 7, false);
      },
      false,
    );
    for (const t of [map, em, rough]) t.repeat.set(4, 4);
    return { map, rough, l6e: em };
  }

  /* ceiling: an endless starry void with a faint violet nebula (seamless; buildWorld repeats it every 8 m) */
  function l6Ceil(pal, seed) {
    return canvasTex(512, 512, (x, w, h) => {
      const r = mulberry(seed);
      x.fillStyle = '#030107';
      x.fillRect(0, 0, w, h);
      l6Clouds(
        x,
        r,
        w,
        h,
        44,
        [
          [80, 34, 150],
          [34, 44, 130],
          [130, 46, 160],
          [60, 20, 90],
        ],
        0.075,
        50,
        190,
      );
      l6Clouds(x, r, w, h, 18, [[0, 0, 0]], 0.35, 30, 90);
      for (let i = 0; i < 460; i++) {
        const b = Math.pow(r(), 3),
          s = b > 0.55 ? 2 : 1;
        x.fillStyle = `rgba(${(205 + b * 50) | 0},${(192 + b * 58) | 0},255,${(0.22 + b * 0.78).toFixed(2)})`;
        x.fillRect(r() * w, r() * h, s, s);
      }
      for (let i = 0; i < 14; i++) {
        const sx = 10 + r() * (w - 20),
          sy = 10 + r() * (h - 20),
          R = 3 + r() * 4,
          g = x.createRadialGradient(sx, sy, 0, sx, sy, R * 2.2);
        g.addColorStop(0, 'rgba(255,250,255,1)');
        g.addColorStop(0.25, 'rgba(210,180,255,.55)');
        g.addColorStop(1, 'rgba(150,100,255,0)');
        x.fillStyle = g;
        x.fillRect(sx - R * 2.2, sy - R * 2.2, R * 4.4, R * 4.4);
        if (i < 5) {
          x.fillStyle = 'rgba(230,215,255,.5)';
          x.fillRect(sx - R * 2.4, sy - 0.5, R * 4.8, 1);
          x.fillRect(sx - 0.5, sy - R * 2.4, 1, R * 4.8);
        }
      }
    });
  }

  LOOK[6] = {
    wall: l6Wall,
    floor: l6Floor,
    ceil: l6Ceil,
    wallGeo: l6Geo,
    tint: false,
    wallMat: (t) => ({
      bumpMap: t.l6.bump,
      bumpScale: 0.028,
      roughnessMap: t.l6.rough,
      roughness: 1,
      metalness: 0.08,
      emissive: 0xffffff,
      emissiveMap: t.l6.em,
      emissiveIntensity: 0.85,
    }),
    floorMat: (fl) => ({
      roughness: 1,
      metalness: 0,
      emissive: 0xffffff,
      emissiveMap: fl.l6e,
      emissiveIntensity: 0.8,
      bumpMap: fl.l6e,
      bumpScale: 0.004,
    }),
    ceilMat: (t) => ({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.25 }),
  };
})();
