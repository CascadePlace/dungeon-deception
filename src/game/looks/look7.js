/*@@LOOK7*/
/* ---- LOOK 7: the Deceiver's palace. Crimson damask silk framed in carved gilt (pilasters, dado, skirting, cornice), harlequin marble floor, gilded coffered ceiling ---- */
// palette key -> [colour, roughness, metalness, bump height]; each painter runs once per map (0 colour, 1 rough(G)/metal(B) data, 2 bump height)
const L7 = {
  M: {
    silk: ['#640c15', 0.8, 0, 100],
    dam: ['#982031', 0.42, 0, 150],
    gold: ['#d09c42', 0.32, 0.66, 170],
    goldL: ['#f6d070', 0.26, 0.7, 215],
    goldD: ['#74480f', 0.5, 0.55, 85],
    lacq: ['#2c0d0a', 0.36, 0, 105],
    blk: ['#161113', 0.2, 0, 125],
    crim: ['#4a0b12', 0.62, 0, 120],
    crimD: ['#22050a', 0.72, 0, 70],
    paint: ['#3c0a10', 0.82, 0, 60],
  },
};
function l7St(m, k) {
  const a = L7.M[k];
  return m === 0
    ? a[0]
    : m === 1
      ? `rgb(${(a[1] * 255) | 0},${(a[1] * 255) | 0},${(a[2] * 255) | 0})`
      : `rgb(${a[3]},${a[3]},${a[3]})`;
}
function l7Grd(x, X0, Y0, X1, Y1, st) {
  const g = x.createLinearGradient(X0, Y0, X1, Y1);
  st.forEach((s) => g.addColorStop(s[0], s[1]));
  return g;
}
// cheap film grain: a 128px seeded noise tile laid over the canvas as a pattern (replaces a full-size per-pixel pass)
function l7Grain(x, amt, r) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    d = g.createImageData(128, 128),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    a[i] = a[i + 1] = a[i + 2] = v;
    a[i + 3] = r() * amt;
  }
  g.putImageData(d, 0, 0);
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = x.createPattern(c, 'repeat');
  x.fillRect(0, 0, x.canvas.width, x.canvas.height);
  x.restore();
}
// one damask palmette, centred, half-width a and half-height b (drawn as mirrored halves)
function l7Motif(x, m, cx, cy, a, b) {
  x.save();
  x.translate(cx, cy);
  x.scale(a, b);
  let fs = l7St(m, 'dam');
  if (m === 0)
    fs = l7Grd(x, -0.9, -1, 0.9, 1, [
      [0, '#bc3646'],
      [0.45, '#8a1a29'],
      [1, '#ac2c3c'],
    ]);
  x.fillStyle = fs;
  for (const s of [1, -1]) {
    x.save();
    x.scale(s, 1);
    x.beginPath();
    x.moveTo(0, -0.95);
    x.bezierCurveTo(0.2, -0.72, 0.4, -0.45, 0.3, -0.14);
    x.bezierCurveTo(0.24, 0.06, 0.1, 0.14, 0.13, 0.32);
    x.bezierCurveTo(0.16, 0.5, 0.34, 0.62, 0.2, 0.84);
    x.lineTo(0, 0.96);
    x.closePath();
    x.moveTo(0.12, 0.06);
    x.bezierCurveTo(0.42, -0.12, 0.88, 0.02, 0.78, 0.42);
    x.bezierCurveTo(0.72, 0.62, 0.48, 0.68, 0.42, 0.52);
    x.bezierCurveTo(0.56, 0.5, 0.64, 0.38, 0.56, 0.28);
    x.bezierCurveTo(0.46, 0.15, 0.26, 0.22, 0.12, 0.32);
    x.closePath();
    x.moveTo(0.1, -0.5);
    x.bezierCurveTo(0.32, -0.82, 0.62, -0.76, 0.68, -0.5);
    x.bezierCurveTo(0.5, -0.6, 0.32, -0.52, 0.16, -0.34);
    x.closePath();
    x.moveTo(0.06, 0.78);
    x.bezierCurveTo(0.28, 0.66, 0.48, 0.82, 0.42, 1.02);
    x.bezierCurveTo(0.3, 0.9, 0.18, 0.9, 0.06, 0.94);
    x.closePath();
    x.fill();
    x.restore();
  }
  x.beginPath();
  x.ellipse(0, -1.04, 0.06, 0.05, 0, 0, 7);
  x.fill();
  x.fillStyle = x.strokeStyle = l7St(m, 'silk');
  x.beginPath();
  x.moveTo(0, -0.62);
  x.bezierCurveTo(0.13, -0.46, 0.17, -0.24, 0, -0.06);
  x.bezierCurveTo(-0.17, -0.24, -0.13, -0.46, 0, -0.62);
  x.fill();
  x.beginPath();
  x.ellipse(0, 0.52, 0.055, 0.15, 0, 0, 7);
  x.fill();
  x.lineWidth = 0.024;
  x.lineCap = 'round';
  x.beginPath();
  for (const s of [1, -1]) {
    x.moveTo(s * 0.18, 0.2);
    x.bezierCurveTo(s * 0.4, 0.08, s * 0.66, 0.14, s * 0.66, 0.36);
    x.moveTo(s * 0.2, -0.42);
    x.quadraticCurveTo(s * 0.4, -0.62, s * 0.58, -0.54);
    for (let k = 0; k < 4; k++) {
      const yy = 0.1 + k * 0.16;
      x.moveTo(s * 0.025, yy + 0.05);
      x.lineTo(s * 0.1, yy - 0.02);
    }
  }
  x.stroke();
  x.fillStyle = fs;
  x.beginPath();
  x.ellipse(0, -0.32, 0.05, 0.12, 0, 0, 7);
  x.fill();
  x.restore();
}
// wall face texture, laid out in 1024 units: x=(u+2)*256, y=(2-y)*256. Matches l7Geo: crown 0-56, cove 56-97, frieze 97-128, silk 128-691, dado 691-730, wainscot 730-960, skirting 960-1024, pilasters 0-77 / 947-1024
function l7Wall(x, m, seed) {
  const r = mulberry(seed),
    c0 = m === 0,
    f = (k) => l7St(m, k),
    box = (k, X, Y, W, H) => {
      x.fillStyle = f(k);
      x.fillRect(X, Y, W, H);
    };
  box('silk', 0, 0, 1024, 1024);
  /* damask silk field: ogee lattice + palmettes, satin motif (smooth) on matte ground */
  const FX0 = 92,
    FY0 = 143,
    FX1 = 932,
    FY1 = 676,
    W = 210,
    H = 266,
    CX = 512,
    CY = 409.5;
  x.save();
  x.beginPath();
  x.rect(FX0, FY0, FX1 - FX0, FY1 - FY0);
  x.clip();
  x.strokeStyle = x.fillStyle = f('dam');
  x.lineWidth = 4.5;
  x.lineCap = 'round';
  x.beginPath();
  const S2 = (ax, ay, bx, by) => {
    const dy = by - ay;
    x.moveTo(ax, ay);
    x.bezierCurveTo(ax, ay + dy * 0.45, bx, by - dy * 0.45, bx, by);
  };
  for (let j = -3; j <= 3; j++)
    for (let i = -5; i <= 5; i++) {
      if ((i + j) & 1) continue;
      const cx = CX + (i * W) / 2,
        cy = CY + (j * H) / 2;
      S2(cx, cy - H / 2, cx + W / 2, cy);
      S2(cx, cy - H / 2, cx - W / 2, cy);
      S2(cx + W / 2, cy, cx, cy + H / 2);
      S2(cx - W / 2, cy, cx, cy + H / 2);
    }
  x.stroke();
  for (let j = -3; j <= 3; j++)
    for (let i = -5; i <= 5; i++) {
      const cx = CX + (i * W) / 2,
        cy = CY + (j * H) / 2;
      if ((i + j) & 1) {
        x.beginPath();
        x.arc(cx, cy, 7, 0, 7);
        x.fill();
        for (const s of [-1, 1]) {
          x.beginPath();
          x.ellipse(cx, cy + s * 15, 4.5, 10, 0, 0, 7);
          x.fill();
          x.beginPath();
          x.ellipse(cx + s * 13, cy, 7, 3.5, 0, 0, 7);
          x.fill();
        }
      } else l7Motif(x, m, cx, cy, W * 0.4, H * 0.38);
    }
  if (c0) {
    for (let i = 0; i < 6; i++) {
      const sx = FX0 - 60 + i * 170;
      x.fillStyle = l7Grd(x, sx, 0, sx + 170, 0, [
        [0, 'rgba(255,120,110,0)'],
        [0.5, 'rgba(255,140,125,.065)'],
        [1, 'rgba(255,120,110,0)'],
      ]);
      x.fillRect(sx, FY0, 170, FY1 - FY0);
    }
    x.fillStyle = 'rgba(0,0,0,.08)';
    for (let y = FY0; y < FY1; y += 3) x.fillRect(FX0, y, FX1 - FX0, 1);
    x.fillStyle = 'rgba(255,200,200,.03)';
    for (let X = FX0; X < FX1; X += 4) x.fillRect(X, FY0, 1, FY1 - FY0);
    for (let i = 0; i < 5; i++) {
      const sx = FX0 + r() * (FX1 - FX0),
        sy = FY0 + r() * (FY1 - FY0),
        rad = 30 + r() * 70,
        g = x.createRadialGradient(sx, sy, 0, sx, sy, rad);
      g.addColorStop(0, 'rgba(18,0,4,.2)');
      g.addColorStop(1, 'rgba(18,0,4,0)');
      x.fillStyle = g;
      x.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
    }
    x.fillStyle = l7Grd(x, 0, FY0, 0, FY0 + 90, [
      [0, 'rgba(10,0,2,.6)'],
      [1, 'rgba(10,0,2,0)'],
    ]);
    x.fillRect(FX0, FY0, FX1 - FX0, 90);
    x.fillStyle = l7Grd(x, 0, FY1, 0, FY1 - 30, [
      [0, 'rgba(10,0,2,.35)'],
      [1, 'rgba(10,0,2,0)'],
    ]);
    x.fillRect(FX0, FY1 - 30, FX1 - FX0, 30);
    x.fillStyle = l7Grd(x, FX0, 0, FX0 + 30, 0, [
      [0, 'rgba(10,0,2,.35)'],
      [1, 'rgba(10,0,2,0)'],
    ]);
    x.fillRect(FX0, FY0, 30, FY1 - FY0);
    x.fillStyle = l7Grd(x, FX1, 0, FX1 - 30, 0, [
      [0, 'rgba(10,0,2,.35)'],
      [1, 'rgba(10,0,2,0)'],
    ]);
    x.fillRect(FX1 - 30, FY0, 30, FY1 - FY0);
  }
  // gilt fillet inside the field, corner fleurons and the Deceiver's crown at its head
  x.lineWidth = 3;
  if (c0) {
    x.strokeStyle = 'rgba(0,0,0,.45)';
    x.strokeRect(FX0 + 15, FY0 + 15, FX1 - FX0 - 28, FY1 - FY0 - 28);
  }
  x.strokeStyle = f('gold');
  x.strokeRect(FX0 + 13, FY0 + 13, FX1 - FX0 - 26, FY1 - FY0 - 26);
  x.fillStyle = f('gold');
  for (const [px, py] of [
    [FX0 + 13, FY0 + 13],
    [FX1 - 13, FY0 + 13],
    [FX0 + 13, FY1 - 13],
    [FX1 - 13, FY1 - 13],
  ]) {
    x.beginPath();
    x.arc(px, py, 6, 0, 7);
    x.fill();
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + PI / 4;
      x.beginPath();
      x.arc(px + Math.cos(a) * 8, py + Math.sin(a) * 8, 4, 0, 7);
      x.fill();
    }
  }
  x.save();
  x.translate(512, FY0 + 44);
  x.fillStyle = f('gold');
  x.beginPath();
  x.moveTo(-30, 14);
  x.lineTo(-30, -12);
  x.lineTo(-15, 2);
  x.lineTo(0, -20);
  x.lineTo(15, 2);
  x.lineTo(30, -12);
  x.lineTo(30, 14);
  x.closePath();
  x.fill();
  x.fillStyle = f('goldL');
  for (const px of [-30, 0, 30]) {
    x.beginPath();
    x.arc(px, px ? -14 : -23, 4, 0, 7);
    x.fill();
  }
  x.fillRect(-32, 16, 64, 5);
  x.fillStyle = f('crim');
  x.beginPath();
  x.arc(0, 4, 5, 0, 7);
  x.fill();
  x.restore();
  x.restore();
  /* gilded bevel frames of the two recessed fields (the bevel is real geometry: 0.06 m = 15.4 px) */
  const bevel = (X0, Y0, X1, Y1, e) => {
    x.fillStyle = f('gold');
    x.beginPath();
    x.rect(X0, Y0, X1 - X0, Y1 - Y0);
    x.rect(X0 + e, Y0 + e, X1 - X0 - 2 * e, Y1 - Y0 - 2 * e);
    x.fill('evenodd');
    x.lineWidth = 2;
    x.strokeStyle = f('goldL');
    x.strokeRect(X0 + 1, Y0 + 1, X1 - X0 - 2, Y1 - Y0 - 2);
    x.strokeStyle = f('goldD');
    x.strokeRect(X0 + e - 1, Y0 + e - 1, X1 - X0 - 2 * e + 2, Y1 - Y0 - 2 * e + 2);
    const bead = (px, py) => {
      x.fillStyle = f('goldD');
      x.beginPath();
      x.arc(px + 0.8, py + 0.8, 3.2, 0, 7);
      x.fill();
      x.fillStyle = f('goldL');
      x.beginPath();
      x.arc(px, py, 3, 0, 7);
      x.fill();
    };
    for (let X = X0 + e; X <= X1 - e; X += 11) {
      bead(X, Y0 + e / 2);
      bead(X, Y1 - e / 2);
    }
    for (let Y = Y0 + e + 11; Y <= Y1 - e - 5; Y += 11) {
      bead(X0 + e / 2, Y);
      bead(X1 - e / 2, Y);
    }
  };
  bevel(76.8, 128, 947.2, 691.2, 15.4);
  /* wainscot: dark lacquered wood in three gilt-fillet panels */
  box('lacq', 76.8, 729.6, 870.4, 230.4);
  if (c0) {
    x.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const y0 = 748 + r() * 196,
        amp = 1 + r() * 3,
        ph = r() * 7;
      x.strokeStyle = r() < 0.5 ? 'rgba(96,34,20,.28)' : 'rgba(0,0,0,.25)';
      x.lineWidth = 0.8 + r() * 1.8;
      x.beginPath();
      for (let X = 92; X <= 932; X += 12) {
        const Y = y0 + Math.sin(X * 0.013 + ph) * amp + Math.sin(X * 0.047 + ph * 2) * amp * 0.4;
        X > 92 ? x.lineTo(X, Y) : x.moveTo(X, Y);
      }
      x.stroke();
    }
    x.fillStyle = l7Grd(x, 0, 745, 0, 945, [
      [0, 'rgba(255,190,150,.06)'],
      [0.5, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.3)'],
    ]);
    x.fillRect(92, 745, 840, 200);
  }
  const pw = (840 - 4 * 14) / 3;
  for (let k = 0; k < 3; k++) {
    const X = 92 + 14 + k * (pw + 14);
    if (c0) {
      x.strokeStyle = 'rgba(0,0,0,.5)';
      x.lineWidth = 3;
      rr(x, X + 1.5, 760.5, pw, 170, 10);
      x.stroke();
    }
    x.strokeStyle = f('gold');
    x.lineWidth = 3;
    rr(x, X, 759, pw, 170, 10);
    x.stroke();
    const mx = X + pw / 2,
      my = 844;
    x.fillStyle = f('crim');
    x.beginPath();
    x.moveTo(mx, my - 36);
    x.lineTo(mx + 26, my);
    x.lineTo(mx, my + 36);
    x.lineTo(mx - 26, my);
    x.closePath();
    x.fill();
    x.lineWidth = 2.5;
    x.stroke();
    x.fillStyle = f('gold');
    x.beginPath();
    x.arc(mx, my, 6, 0, 7);
    x.fill();
  }
  bevel(76.8, 729.6, 947.2, 960, 15.4);
  /* gilded fluted pilasters, one centred on every tile seam (drawn as two halves) */
  const pil = (cx) => {
    x.save();
    x.beginPath();
    x.rect(cx - 77, 97, 154, 863);
    x.clip();
    box('gold', cx - 77, 128, 154, 563);
    if (c0) {
      x.fillStyle = l7Grd(x, cx - 77, 0, cx + 77, 0, [
        [0, 'rgba(60,30,0,.35)'],
        [0.2, 'rgba(255,230,160,.12)'],
        [0.5, 'rgba(0,0,0,0)'],
        [0.8, 'rgba(255,230,160,.12)'],
        [1, 'rgba(60,30,0,.35)'],
      ]);
      x.fillRect(cx - 77, 128, 154, 563);
    }
    box('goldL', cx - 77, 128, 154, 13);
    box('goldD', cx - 77, 141, 154, 3);
    for (const lx of [-30, 0, 30]) {
      x.fillStyle = f('gold');
      x.beginPath();
      x.moveTo(cx + lx - 14, 198);
      x.bezierCurveTo(cx + lx - 16, 176, cx + lx - 6, 160, cx + lx, 150);
      x.bezierCurveTo(cx + lx + 6, 160, cx + lx + 16, 176, cx + lx + 14, 198);
      x.closePath();
      x.fill();
      x.strokeStyle = f('goldD');
      x.lineWidth = 2;
      x.stroke();
      x.strokeStyle = f('goldL');
      x.beginPath();
      x.moveTo(cx + lx, 194);
      x.lineTo(cx + lx, 158);
      x.stroke();
    }
    x.strokeStyle = f('goldD');
    x.lineWidth = 3;
    for (const s of [-1, 1]) {
      x.beginPath();
      for (let a = 0; a < 4 * PI; a += 0.25) {
        const rad = 15 * (1 - a / (4.6 * PI));
        const px = cx + s * 56 + Math.cos(a * s) * rad,
          py = 163 + Math.sin(a * s) * rad;
        a ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    }
    box('goldD', cx - 77, 198, 154, 3);
    box('goldL', cx - 77, 201, 154, 5);
    box('goldD', cx - 77, 206, 154, 2);
    for (let k = -3; k <= 3; k++) {
      const fx = cx + k * 27;
      x.fillStyle = c0
        ? l7Grd(x, fx - 8, 0, fx + 8, 0, [
            [0, '#4a2a04'],
            [0.55, '#7a4c12'],
            [1, '#c08a38'],
          ])
        : f('goldD');
      rr(x, fx - 8, 216, 16, 404, 8);
      x.fill();
      x.fillStyle = f('goldL');
      x.fillRect(fx + 11.5, 222, 3, 392);
    }
    box('goldD', cx - 77, 628, 154, 4);
    for (const [y0, hh] of [
      [636, 22],
      [664, 24],
    ]) {
      x.fillStyle = c0
        ? l7Grd(x, 0, y0, 0, y0 + hh, [
            [0, '#7a4c12'],
            [0.35, '#f6d070'],
            [0.7, '#c8923c'],
            [1, '#5a3608'],
          ])
        : f('goldL');
      x.fillRect(cx - 77, y0, 154, hh);
    }
    box('goldD', cx - 77, 658, 154, 6);
    box('goldD', cx - 77, 688, 154, 3);
    box('lacq', cx - 77, 730, 154, 230);
    x.strokeStyle = f('gold');
    x.lineWidth = 3;
    rr(x, cx - 60, 746, 120, 198, 8);
    x.stroke();
    x.fillStyle = f('crim');
    x.beginPath();
    x.moveTo(cx, 800);
    x.lineTo(cx + 22, 845);
    x.lineTo(cx, 890);
    x.lineTo(cx - 22, 845);
    x.closePath();
    x.fill();
    x.lineWidth = 2;
    x.stroke();
    x.strokeStyle = f('goldD');
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(cx - 76, 206);
    x.lineTo(cx - 76, 691);
    x.moveTo(cx + 76, 206);
    x.lineTo(cx + 76, 691);
    x.stroke();
    x.restore();
  };
  pil(0);
  pil(1024);
  /* entablature: frieze with a gilt running vine, egg-and-dart cove, dentilled crown */
  box('crim', 0, 97, 1024, 31);
  x.strokeStyle = f('gold');
  x.lineWidth = 2.5;
  x.beginPath();
  for (let X = 0; X <= 1024; X += 4) {
    const Y = 112 + 6 * Math.sin((X / 64) * PI * 2);
    X ? x.lineTo(X, Y) : x.moveTo(X, Y);
  }
  x.stroke();
  x.fillStyle = f('gold');
  for (let X = 0; X < 1024; X += 64) {
    x.beginPath();
    x.ellipse(X + 16, 105, 3, 4.5, 0, 0, 7);
    x.ellipse(X + 48, 119, 3, 4.5, 0, 0, 7);
    x.fill();
  }
  box('goldD', 0, 97, 1024, 2);
  box('goldL', 0, 124, 1024, 4);
  box('goldD', 0, 56, 1024, 41);
  for (let X = 0; X < 1024; X += 32) {
    x.fillStyle = f('gold');
    x.beginPath();
    x.ellipse(X + 16, 77, 12.5, 15, 0, 0, 7);
    x.fill();
    x.fillStyle = f('goldL');
    x.beginPath();
    x.ellipse(X + 16, 76, 8.5, 11, 0, 0, 7);
    x.fill();
    if (c0) {
      x.fillStyle = 'rgba(255,248,210,.55)';
      x.beginPath();
      x.ellipse(X + 13.5, 71, 3, 4.5, 0, 0, 7);
      x.fill();
    }
    x.fillStyle = f('goldL');
    x.beginPath();
    x.moveTo(X - 2.5, 60);
    x.lineTo(X + 2.5, 60);
    x.lineTo(X, 93);
    x.closePath();
    x.fill();
  }
  box('goldL', 0, 56, 1024, 3);
  box('gold', 0, 92, 1024, 5);
  box('crim', 0, 0, 1024, 56);
  box('goldL', 0, 0, 1024, 6);
  box('goldD', 0, 6, 1024, 2);
  box('gold', 0, 13, 1024, 4);
  for (let X = 0; X < 1024; X += 16) {
    box('goldD', X + 3, 45, 10, 3);
    box('gold', X + 3, 23, 10, 22);
    if (c0) {
      x.fillStyle = 'rgba(255,240,190,.35)';
      x.fillRect(X + 3, 23, 10, 3);
    }
  }
  box('goldD', 0, 50, 1024, 6);
  /* gilt dado rail: bead and reel */
  box('gold', 0, 691.2, 1024, 38.4);
  if (c0) {
    x.fillStyle = l7Grd(x, 0, 691, 0, 730, [
      [0, 'rgba(255,240,180,.4)'],
      [0.3, 'rgba(255,240,180,0)'],
      [0.7, 'rgba(0,0,0,0)'],
      [1, 'rgba(40,20,0,.55)'],
    ]);
    x.fillRect(0, 691, 1024, 39);
  }
  box('goldD', 0, 691.2, 1024, 2);
  box('goldL', 0, 697, 1024, 2);
  box('goldL', 0, 722, 1024, 2);
  box('goldD', 0, 726.6, 1024, 3);
  for (let X = 0; X < 1024; X += 32) {
    x.fillStyle = f('goldD');
    x.beginPath();
    x.ellipse(X + 13, 712, 9.5, 6.5, 0, 0, 7);
    x.fill();
    x.fillStyle = f('goldL');
    x.beginPath();
    x.ellipse(X + 12, 711, 9, 6, 0, 0, 7);
    x.ellipse(X + 25, 711, 2.5, 6.5, 0, 0, 7);
    x.ellipse(X + 29.5, 711, 2.5, 6.5, 0, 0, 7);
    x.fill();
  }
  /* black marble skirting with a gilt bead */
  box('blk', 0, 960, 1024, 64);
  if (c0) {
    for (let i = 0; i < 9; i++) {
      let px = 30 + r() * 960,
        py = 966 + r() * 50,
        a = (r() - 0.5) * 0.8;
      x.strokeStyle = 'rgba(220,210,200,.22)';
      x.lineWidth = 0.6 + r();
      x.beginPath();
      x.moveTo(px, py);
      for (let s = 0; s < 12; s++) {
        a += (r() - 0.5) * 0.6;
        px += Math.cos(a) * 8;
        py = Math.min(1022, Math.max(968, py + Math.sin(a) * 8));
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.fillStyle = l7Grd(x, 0, 996, 0, 1024, [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.55)'],
    ]);
    x.fillRect(0, 996, 1024, 28);
  }
  box('goldL', 0, 960, 1024, 5);
  box('goldD', 0, 965, 1024, 2);
  if (c0) l7Grain(x, 14, r);
}
// wall tile geometry: flush silk / wainscot fields at the tile boundary, mouldings stand 6 cm proud, cornice 16 cm, ends mitred at 45 degrees so corners close
function l7Geo() {
  const P = [],
    UV = [],
    p = 0.06,
    c = 0.16,
    e = 0.06,
    D0 = 2,
    D1 = 2 + p,
    D2 = 2 + c;
  const tri = (a, b, cc, N) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = cc[0] - a[0],
      vy = cc[1] - a[1],
      vz = cc[2] - a[2];
    if ((uy * vz - uz * vy) * N[0] + (uz * vx - ux * vz) * N[1] + (ux * vy - uy * vx) * N[2] < 0) {
      const t = b;
      b = cc;
      cc = t;
    }
    for (const q of [a, b, cc]) {
      P.push(q[0], q[1], q[2]);
      UV.push(q[3], q[4]);
    }
  };
  for (const [nx, nz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const tx = nz,
      tz = -nx,
      N = [nx, 0, nz];
    const V = (u, y, d) => [tx * u + nx * d, y, tz * u + nz * d, (u + 2) / 4, (y + 2) / 4],
      Q = (a, b, cc, d) => {
        const A = V(...a),
          C = V(...cc);
        tri(A, V(...b), C, N);
        tri(A, C, V(...d), N);
      };
    const U = [-D1, -1.7, 1.7, D1],
      Y = [-2, -1.75, -0.85, -0.7, 1.5, 1.62];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++) {
        if (i === 1 && (j === 1 || j === 3)) continue;
        Q([U[i], Y[j], D1], [U[i + 1], Y[j], D1], [U[i + 1], Y[j + 1], D1], [U[i], Y[j + 1], D1]);
      }
    for (const [ya, yb] of [
      [-1.75, -0.85],
      [-0.7, 1.5],
    ]) {
      const ua = -1.7,
        ub = 1.7;
      Q([ua, ya, D1], [ub, ya, D1], [ub - e, ya + e, D0], [ua + e, ya + e, D0]);
      Q([ub, ya, D1], [ub, yb, D1], [ub - e, yb - e, D0], [ub - e, ya + e, D0]);
      Q([ub, yb, D1], [ua, yb, D1], [ua + e, yb - e, D0], [ub - e, yb - e, D0]);
      Q([ua, yb, D1], [ua, ya, D1], [ua + e, ya + e, D0], [ua + e, yb - e, D0]);
      Q([ua + e, ya + e, D0], [ub - e, ya + e, D0], [ub - e, yb - e, D0], [ua + e, yb - e, D0]);
    }
    Q([-D1, 1.62, D1], [D1, 1.62, D1], [D2, 1.78, D2], [-D2, 1.78, D2]);
    Q([-D2, 1.78, D2], [D2, 1.78, D2], [D2, 2, D2], [-D2, 2, D2]);
    const pr = [
      [2, -2],
      [D1, -2],
      [D1, 1.62],
      [D2, 1.78],
      [D2, 2],
      [2, 2],
    ];
    for (const s of [1, -1]) {
      const Ne = [tx * s - nx, 0, tz * s - nz];
      for (let k = 1; k < pr.length - 1; k++)
        tri(
          V(s * pr[0][0], pr[0][1], pr[0][0]),
          V(s * pr[k][0], pr[k][1], pr[k][0]),
          V(s * pr[k + 1][0], pr[k + 1][1], pr[k + 1][0]),
          Ne,
        );
    }
  }
  const T = (px, y, pz) => [px, y, pz, 0.5, 0.99];
  tri(T(-D2, 2, -D2), T(D2, 2, -D2), T(D2, 2, D2), [0, 1, 0]);
  tri(T(-D2, 2, -D2), T(D2, 2, D2), T(-D2, 2, D2), [0, 1, 0]);
  tri(T(-D1, -2, -D1), T(D1, -2, -D1), T(D1, -2, D1), [0, -1, 0]);
  tri(T(-D1, -2, -D1), T(D1, -2, D1), T(-D1, -2, D1), [0, -1, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.computeVertexNormals();
  return g;
}
// polished harlequin marble: black and cream diamonds (1 m along the axes), veined, hairline grout
function l7Floor(seed) {
  const N = 1024,
    A = 128,
    H = 64,
    R0 = mulberry(seed),
    hr = (i, j) => mulberry((seed ^ ((i & 15) * 7919 + (j & 15) * 104729 + 1)) >>> 0);
  const dia = (x, cx, cy) => {
    x.beginPath();
    x.moveTo(cx, cy - H);
    x.lineTo(cx + H, cy);
    x.lineTo(cx, cy + H);
    x.lineTo(cx - H, cy);
    x.closePath();
  };
  const map = canvasTex(N, N, (x) => {
    for (let j = -1; j <= 16; j++)
      for (let i = -1; i <= 16; i++) {
        if (!((i + j) & 1)) continue;
        const cx = i * H,
          cy = j * H,
          dk = !(i & 1),
          q = hr(i, j),
          v = q();
        x.save();
        dia(x, cx, cy);
        x.clip();
        x.fillStyle = dk
          ? `rgb(${(17 + v * 9) | 0},${(13 + v * 7) | 0},${(15 + v * 8) | 0})`
          : `rgb(${(224 + v * 16) | 0},${(211 + v * 14) | 0},${(188 + v * 14) | 0})`;
        x.fillRect(cx - H, cy - H, A, A);
        for (let k = 0; k < 2; k++) {
          const gx = cx + (q() - 0.5) * A,
            gy = cy + (q() - 0.5) * A,
            rad = 18 + q() * 40,
            g = x.createRadialGradient(gx, gy, 0, gx, gy, rad);
          g.addColorStop(0, dk ? 'rgba(70,56,60,.35)' : 'rgba(186,164,132,.3)');
          g.addColorStop(1, dk ? 'rgba(70,56,60,0)' : 'rgba(186,164,132,0)');
          x.fillStyle = g;
          x.fillRect(cx - H, cy - H, A, A);
        }
        const nv = 2 + ((q() * 3) | 0);
        x.lineCap = 'round';
        x.lineJoin = 'round';
        for (let k = 0; k < nv; k++) {
          let px = cx + (q() - 0.5) * A * 0.9,
            py = cy + (q() - 0.5) * A * 0.9,
            a = q() * PI * 2;
          const pts = [];
          for (let s = 0; s < 16; s++) {
            pts.push([px, py]);
            a += (q() - 0.5) * 0.8;
            px += Math.cos(a) * 11;
            py += Math.sin(a) * 11;
          }
          const w = 1 + q() * 1.6;
          for (const [lw, al] of [
            [w * 1.8, 0.16],
            [0.7, 0.5],
          ]) {
            x.lineWidth = lw;
            x.strokeStyle = dk ? `rgba(226,218,204,${al})` : `rgba(104,86,66,${al})`;
            x.beginPath();
            pts.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
            x.stroke();
          }
        }
        x.restore();
      }
    x.strokeStyle = 'rgba(34,24,16,.9)';
    x.lineWidth = 2;
    x.beginPath();
    for (let m = -8; m <= 16; m++) {
      x.moveTo(m * A, 0);
      x.lineTo(m * A - N, N);
      x.moveTo(m * A, 0);
      x.lineTo(m * A + N, N);
    }
    x.stroke();
  });
  const rough = canvasTex(
    512,
    512,
    (x) => {
      x.scale(0.5, 0.5);
      x.fillStyle = 'rgb(58,58,58)';
      x.fillRect(0, 0, N, N);
      x.fillStyle = 'rgb(30,30,30)';
      for (let j = -1; j <= 16; j++)
        for (let i = -1; i <= 16; i++) {
          if ((i + j) & 1 && !(i & 1)) {
            dia(x, i * H, j * H);
            x.fill();
          }
        }
      for (let k = 0; k < 18; k++) {
        const sx = R0() * N,
          sy = R0() * N,
          rad = 30 + R0() * 90;
        for (const ox of [-N, 0, N])
          for (const oy of [-N, 0, N]) {
            if (sx + ox + rad < 0 || sx + ox - rad > N || sy + oy + rad < 0 || sy + oy - rad > N) continue;
            const g = x.createRadialGradient(sx + ox, sy + oy, 0, sx + ox, sy + oy, rad);
            g.addColorStop(0, 'rgba(120,120,120,.3)');
            g.addColorStop(1, 'rgba(120,120,120,0)');
            x.fillStyle = g;
            x.fillRect(sx + ox - rad, sy + oy - rad, rad * 2, rad * 2);
          }
      }
      x.strokeStyle = 'rgb(220,220,220)';
      x.lineWidth = 3;
      x.beginPath();
      for (let m = -8; m <= 16; m++) {
        x.moveTo(m * A, 0);
        x.lineTo(m * A - N, N);
        x.moveTo(m * A, 0);
        x.lineTo(m * A + N, N);
      }
      x.stroke();
    },
    false,
  );
  map.repeat.set(2, 2);
  rough.repeat.set(2, 2);
  return { map, rough };
}
// gilded coffered ceiling, 4 x 4 coffers per repeat (2 m each): gilt ribs with bosses, stepped sides, painted panels (crimson rosettes, night-blue stars, the odd watching eye)
function l7Ceil(x, m, seed) {
  const r = mulberry(seed),
    c0 = m === 0,
    f = (k) => l7St(m, k),
    C = 256;
  x.fillStyle = f('gold');
  x.fillRect(0, 0, 1024, 1024);
  const trap = (pts, k) => {
    x.fillStyle = f(k);
    x.beginPath();
    pts.forEach((p, n) => (n ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
    x.fill();
  };
  const ring = (X, Y, a, b, ks) => {
    const A0 = X + a,
      A1 = X + C - a,
      B0 = X + b,
      B1 = X + C - b,
      a0 = Y + a,
      a1 = Y + C - a,
      b0 = Y + b,
      b1 = Y + C - b;
    trap(
      [
        [A0, a0],
        [A1, a0],
        [B1, b0],
        [B0, b0],
      ],
      ks[0],
    );
    trap(
      [
        [A1, a0],
        [A1, a1],
        [B1, b1],
        [B1, b0],
      ],
      ks[1],
    );
    trap(
      [
        [A1, a1],
        [A0, a1],
        [B0, b1],
        [B1, b1],
      ],
      ks[2],
    );
    trap(
      [
        [A0, a1],
        [A0, a0],
        [B0, b0],
        [B0, b1],
      ],
      ks[3],
    );
  };
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const X = i * C,
        Y = j * C,
        night = (i + j) & 1,
        eye = night && ((i === 0 && j === 1) || (i === 2 && j === 3));
      ring(X, Y, 22, 36, ['crim', 'crimD', 'crimD', 'crim']);
      ring(X, Y, 36, 50, ['goldL', 'gold', 'gold', 'goldL']);
      for (let t = 50; t < C - 50; t += 13) {
        x.fillStyle = f('goldD');
        for (const [ex, ey] of [
          [X + t, Y + 43],
          [X + t, Y + C - 43],
          [X + 43, Y + t],
          [X + C - 43, Y + t],
        ]) {
          x.beginPath();
          x.arc(ex, ey, 4.6, 0, 7);
          x.fill();
        }
        x.fillStyle = f('goldL');
        for (const [ex, ey] of [
          [X + t, Y + 43],
          [X + t, Y + C - 43],
          [X + 43, Y + t],
          [X + C - 43, Y + t],
        ]) {
          x.beginPath();
          x.arc(ex - 0.6, ey - 0.6, 3.2, 0, 7);
          x.fill();
        }
      }
      ring(X, Y, 50, 58, ['crimD', 'crimD', 'crim', 'crim']);
      const P0 = X + 58,
        Q0 = Y + 58,
        PW = C - 116,
        mx = X + C / 2,
        my = Y + C / 2;
      if (c0) {
        const g = x.createRadialGradient(mx, my, 0, mx, my, PW * 0.75);
        if (night) {
          g.addColorStop(0, '#1e2848');
          g.addColorStop(1, '#070a18');
        } else {
          g.addColorStop(0, '#5e1622');
          g.addColorStop(1, '#22050b');
        }
        x.fillStyle = g;
      } else x.fillStyle = f('paint');
      x.fillRect(P0, Q0, PW, PW);
      x.fillStyle = f('gold');
      x.strokeStyle = f('gold');
      if (night) {
        const q = mulberry(seed + i * 31 + j * 7);
        for (let k = 0; k < 16; k++) {
          const sx = P0 + 10 + q() * (PW - 20),
            sy = Q0 + 10 + q() * (PW - 20),
            s = 2 + q() * 3.5;
          x.beginPath();
          x.moveTo(sx, sy - s * 2);
          x.lineTo(sx + s * 0.5, sy - s * 0.5);
          x.lineTo(sx + s * 2, sy);
          x.lineTo(sx + s * 0.5, sy + s * 0.5);
          x.lineTo(sx, sy + s * 2);
          x.lineTo(sx - s * 0.5, sy + s * 0.5);
          x.lineTo(sx - s * 2, sy);
          x.lineTo(sx - s * 0.5, sy - s * 0.5);
          x.closePath();
          x.fill();
        }
        if (eye) {
          x.lineWidth = 3.5;
          x.beginPath();
          x.moveTo(mx - 40, my);
          x.quadraticCurveTo(mx, my - 34, mx + 40, my);
          x.quadraticCurveTo(mx, my + 34, mx - 40, my);
          x.closePath();
          x.fillStyle = c0 ? '#d8ccb0' : f('paint');
          x.fill();
          x.stroke();
          x.fillStyle = c0 ? '#8a1010' : f('crim');
          x.beginPath();
          x.arc(mx, my, 14, 0, 7);
          x.fill();
          x.fillStyle = c0 ? '#050203' : f('crimD');
          x.beginPath();
          x.ellipse(mx, my, 3, 12, 0, 0, 7);
          x.fill();
          x.fillStyle = f('gold');
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * PI * 2;
            x.beginPath();
            x.moveTo(mx + Math.cos(a) * 48, my + Math.sin(a) * 40);
            x.lineTo(mx + Math.cos(a + 0.1) * 58, my + Math.sin(a + 0.1) * 50);
            x.lineTo(mx + Math.cos(a - 0.1) * 58, my + Math.sin(a - 0.1) * 50);
            x.fill();
          }
        } else {
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * PI * 2,
              rad = k & 1 ? 18 : 34;
            x.beginPath();
            x.moveTo(mx + Math.cos(a - 0.2) * 8, my + Math.sin(a - 0.2) * 8);
            x.lineTo(mx + Math.cos(a) * rad, my + Math.sin(a) * rad);
            x.lineTo(mx + Math.cos(a + 0.2) * 8, my + Math.sin(a + 0.2) * 8);
            x.fill();
          }
          x.fillStyle = f('goldL');
          x.beginPath();
          x.arc(mx, my, 7, 0, 7);
          x.fill();
        }
      } else {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * PI * 2;
          x.save();
          x.translate(mx + Math.cos(a) * 22, my + Math.sin(a) * 22);
          x.rotate(a + PI / 2);
          x.beginPath();
          x.ellipse(0, 0, 6.5, 15, 0, 0, 7);
          x.fill();
          x.restore();
        }
        x.fillStyle = f('goldL');
        x.beginPath();
        x.arc(mx, my, 10, 0, 7);
        x.fill();
        x.lineWidth = 2.5;
        x.beginPath();
        x.arc(mx, my, 46, 0, 7);
        x.stroke();
        x.lineWidth = 1.5;
        x.beginPath();
        x.arc(mx, my, 52, 0, 7);
        x.stroke();
        x.fillStyle = f('gold');
        for (const [sx, sy] of [
          [P0 + 12, Q0 + 12],
          [P0 + PW - 12, Q0 + 12],
          [P0 + 12, Q0 + PW - 12],
          [P0 + PW - 12, Q0 + PW - 12],
        ]) {
          x.beginPath();
          x.arc(sx, sy, 4.5, 0, 7);
          x.fill();
          x.beginPath();
          x.arc(sx + (sx < mx ? 7 : -7), sy, 3, 0, 7);
          x.arc(sx, sy + (sy < my ? 7 : -7), 3, 0, 7);
          x.fill();
        }
      }
      x.strokeStyle = f('goldD');
      x.lineWidth = 2;
      x.strokeRect(P0 + 1, Q0 + 1, PW - 2, PW - 2);
    }
  // rib beads on every coffer seam and a gilt boss where ribs cross
  for (let k = 0; k <= 4; k++)
    for (let t = 6; t < 1024; t += 12) {
      for (const [bx2, by2] of [
        [k * C, t],
        [t, k * C],
      ]) {
        x.fillStyle = f('goldD');
        x.beginPath();
        x.arc(bx2 + 0.8, by2 + 0.8, 4, 0, 7);
        x.fill();
        x.fillStyle = f('goldL');
        x.beginPath();
        x.arc(bx2, by2, 3.6, 0, 7);
        x.fill();
      }
    }
  for (let k = 0; k <= 4; k++)
    for (let l = 0; l <= 4; l++) {
      const bx2 = k * C,
        by2 = l * C;
      x.fillStyle = f('goldD');
      x.beginPath();
      x.arc(bx2, by2, 21, 0, 7);
      x.fill();
      x.fillStyle = f('gold');
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * PI * 2;
        x.beginPath();
        x.ellipse(bx2 + Math.cos(a) * 11, by2 + Math.sin(a) * 11, 4, 9, a + PI / 2, 0, 7);
        x.fill();
      }
      x.fillStyle = f('goldL');
      x.beginPath();
      x.arc(bx2, by2, 6, 0, 7);
      x.fill();
    }
  if (c0) {
    for (let k = 0; k < 14; k++) {
      const sx = 60 + r() * 904,
        sy = 60 + r() * 904,
        rad = 40 + r() * 80,
        g = x.createRadialGradient(sx, sy, 0, sx, sy, rad);
      g.addColorStop(0, 'rgba(8,2,2,.28)');
      g.addColorStop(1, 'rgba(8,2,2,0)');
      x.fillStyle = g;
      x.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
    }
    l7Grain(x, 16, r);
  }
}
LOOK[7] = {
  wall(pal, moss, seed) {
    const mk = (n, m, sr) =>
      canvasTex(
        n,
        n,
        (x) => {
          x.scale(n / 1024, n / 1024);
          l7Wall(x, m, seed);
        },
        sr,
      );
    L7.wrm = mk(512, 1, false);
    L7.wb = mk(512, 2, false);
    return mk(1024, 0);
  },
  floor(pal, seed) {
    return l7Floor(seed);
  },
  ceil(pal, seed) {
    L7.crm = canvasTex(
      512,
      512,
      (x) => {
        x.scale(0.5, 0.5);
        l7Ceil(x, 1, seed);
      },
      false,
    );
    return canvasTex(1024, 1024, (x) => l7Ceil(x, 0, seed));
  },
  wallMat(t) {
    return { roughnessMap: L7.wrm, metalnessMap: L7.wrm, bumpMap: L7.wb, bumpScale: 0.024, roughness: 1, metalness: 1 };
  },
  floorMat(fl) {
    return { bumpMap: fl.rough, bumpScale: -0.012, roughness: 1, metalness: 0 };
  },
  ceilMat(t) {
    return { roughnessMap: L7.crm, metalnessMap: L7.crm, bumpMap: t, bumpScale: 0.03, roughness: 1, metalness: 1 };
  },
  wallGeo: l7Geo,
  tint: false,
};
