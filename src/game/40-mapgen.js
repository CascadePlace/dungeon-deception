/* ---------- map generation ---------- */
function buildMap(d, seed) {
  R = mulberry(seed);
  const cw = d.w,
    ch = d.h,
    W = 2 * cw + 1,
    H = 2 * ch + 1,
    ML = 4,
    MT = 4,
    MR = 10,
    MB = 4,
    GW = W + ML + MR,
    GH = H + MT + MB;
  const g = new Uint8Array(GW * GH).fill(9);
  const id = (x, y) => y * GW + x,
    at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? 9 : g[id(x, y)]),
    set = (x, y, v) => {
      g[id(x, y)] = v;
    };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(ML + x, MT + y, 1);
  const ct = (cx, cy) => [ML + 1 + 2 * cx, MT + 1 + 2 * cy];
  const sc = [0, Math.floor(ch / 2)];
  const vis = new Uint8Array(cw * ch),
    stack = [sc];
  vis[sc[1] * cw] = 1;
  set(...ct(sc[0], sc[1]), 0);
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const nb = DIRS.filter(([dx, dy]) => {
      const nx = cx + dx,
        ny = cy + dy;
      return nx >= 0 && ny >= 0 && nx < cw && ny < ch && !vis[ny * cw + nx];
    });
    if (!nb.length) {
      stack.pop();
      continue;
    }
    const [dx, dy] = pick(nb),
      nx = cx + dx,
      ny = cy + dy;
    vis[ny * cw + nx] = 1;
    const [tx, ty] = ct(cx, cy);
    set(tx + dx, ty + dy, 0);
    set(tx + 2 * dx, ty + 2 * dy, 0);
    stack.push([nx, ny]);
  }
  const loops = Math.floor(cw * ch * 0.07) + 1;
  for (let i = 0, tries = 0; i < loops && tries < 600; tries++) {
    const lx = ri(1, W - 2),
      ly = ri(1, H - 2),
      x = ML + lx,
      y = MT + ly;
    if (at(x, y) !== 1) continue;
    if (lx % 2 === 0 && ly % 2 === 1 && at(x - 1, y) === 0 && at(x + 1, y) === 0) {
      set(x, y, 0);
      i++;
    } else if (lx % 2 === 1 && ly % 2 === 0 && at(x, y - 1) === 0 && at(x, y + 1) === 0) {
      set(x, y, 0);
      i++;
    }
  }
  const cells = [],
    cellAt = {};
  for (let cy = 0; cy < ch; cy++)
    for (let cx = 0; cx < cw; cx++) {
      const [tx, ty] = ct(cx, cy);
      const c = { cx, cy, tx, ty, open: DIRS.filter(([a, b]) => at(tx + a, ty + b) === 0), used: false, busy: false };
      cells.push(c);
      cellAt[cx + ',' + cy] = c;
    }
  const dist = new Int16Array(GW * GH).fill(-1);
  const [stx, sty] = ct(sc[0], sc[1]);
  dist[id(stx, sty)] = 0;
  const q = [[stx, sty]];
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h];
    for (const [a, b] of DIRS) {
      const nx = x + a,
        ny = y + b;
      if (at(nx, ny) === 0 && dist[id(nx, ny)] < 0) {
        dist[id(nx, ny)] = dist[id(x, y)] + 1;
        q.push([nx, ny]);
      }
    }
  }
  cells.forEach((c) => (c.d = dist[id(c.tx, c.ty)]));
  const startCell = cellAt[sc.join(',')];
  startCell.used = true;
  startCell.busy = true;
  // boss gate + room
  const gr = ri(0, ch - 1),
    gy = MT + 1 + 2 * gr,
    gx = ML + W - 1;
  set(gx, gy, 3);
  set(gx + 1, gy, 0);
  for (let y = gy - 3; y <= gy + 3; y++) for (let x = gx + 2; x <= gx + 8; x++) set(x, y, 0);
  [
    [3, -2],
    [3, 2],
    [7, -2],
    [7, 2],
  ].forEach(([a, b]) => set(gx + a, gy + b, 9));
  cellAt[cw - 1 + ',' + gr].used = true;
  const faces = new Set();
  const faceAt = (tx, ty, dx, dy) => ({
    x: tx * TILE + 2 + dx * 1.98,
    z: ty * TILE + 2 + dy * 1.98,
    yaw: Math.atan2(-dx, -dy),
    lx: tx * TILE + 2 + dx * 1.35,
    lz: ty * TILE + 2 + dy * 1.35,
    key: tx + ',' + ty + ',' + dx + ',' + dy,
  });
  const freeFaces = (c) =>
    DIRS.filter(([a, b]) => at(c.tx + a, c.ty + b) === 1 && !faces.has(c.tx + ',' + c.ty + ',' + a + ',' + b));
  // secret rooms
  const secrets = [],
    cand = [];
  for (let cx = 0; cx < cw; cx++) {
    cand.push(['top', cx]);
    cand.push(['bottom', cx]);
  }
  for (let cy = 0; cy < ch; cy++) cand.push(['left', cy]);
  shuffle(cand);
  const taken = { top: [], bottom: [], left: [] };
  const stypes = shuffle(['brick', 'lever', 'riddle']);
  for (const [side, k] of cand) {
    if (secrets.length >= d.sec) break;
    if (taken[side].some((o) => Math.abs(o - k) < 2)) continue;
    const cell = side === 'left' ? cellAt['0,' + k] : cellAt[k + ',' + (side === 'top' ? 0 : ch - 1)];
    if (cell.used) continue;
    let door,
      dir,
      room = [];
    if (side === 'top') {
      door = [cell.tx, MT];
      dir = [0, -1];
      for (let y = MT - 3; y <= MT - 1; y++) for (let x = cell.tx - 1; x <= cell.tx + 1; x++) room.push([x, y]);
    } else if (side === 'bottom') {
      door = [cell.tx, MT + H - 1];
      dir = [0, 1];
      for (let y = MT + H; y <= MT + H + 2; y++) for (let x = cell.tx - 1; x <= cell.tx + 1; x++) room.push([x, y]);
    } else {
      door = [ML, cell.ty];
      dir = [-1, 0];
      for (let y = cell.ty - 1; y <= cell.ty + 1; y++) for (let x = ML - 3; x <= ML - 1; x++) room.push([x, y]);
    }
    room.forEach(([x, y]) => set(x, y, 0));
    set(door[0], door[1], 2);
    cell.used = true;
    taken[side].push(k);
    const s = { door, dir, cell, center: room[4], room, type: stypes[secrets.length % 3], open: false, loot: null };
    if (s.type === 'lever') {
      let f = null;
      const near = [cell].concat(cell.open.map(([a, b]) => cellAt[cell.cx + a + ',' + (cell.cy + b)]).filter(Boolean));
      for (const c of near) {
        const ff = freeFaces(c);
        if (ff.length) {
          const [a, b] = pick(ff);
          f = faceAt(c.tx, c.ty, a, b);
          break;
        }
      }
      if (f) {
        faces.add(f.key);
        s.lever = f;
      } else s.type = 'brick';
    }
    secrets.push(s);
  }
  // puzzles
  const deadEnds = shuffle(cells.filter((c) => !c.used && c.open.length === 1 && c.d >= 6));
  const others = shuffle(cells.filter((c) => !c.used && c.d >= 4 && c.open.length > 1));
  const items = [];
  const nPz = d.pz;
  const ptypes = shuffle(
    shuffle(['relics', 'mosaic', 'gears'])
      .concat(shuffle(['levers', 'riddle', 'runes']))
      .slice(0, nPz),
  );
  // puzzle details come from their own PRNG so that the rest of the map stays as it was
  const xr = mulberry((seed ^ 0x5bd1e995) >>> 0);
  if (li >= 3 && typeof genMirrors === 'function') {
    const nu = PZ_SH(['mirrors', 'scale'], xr).slice(0, li >= 6 ? 2 : 1);
    PZ_SH(
      ptypes.map((_, k) => k),
      xr,
    )
      .slice(0, nu.length)
      .forEach((k, j) => (ptypes[k] = nu[j]));
  }
  // from the fifth labyrinth, one seal is a pressure-plate vault (own PRNG: the rest of the map stays as it was)
  const pr = mulberry((seed ^ 0x2c1b3c6d) >>> 0);
  if (li >= 4 && typeof genPlates === 'function') {
    // it takes the place of a relic shrine, mosaic or gear train (there are always some), so levers, riddles and
    // runes keep their share
    const from = ptypes.map((t, k) => k).filter((k) => ['relics', 'mosaic', 'gears'].includes(ptypes[k]));
    if (from.length) ptypes[from[Math.floor(pr() * from.length)]] = 'plates';
  }
  const puzzles = [];
  for (let i = 0; i < nPz; i++) {
    let t = ptypes[i % ptypes.length];
    let cell = deadEnds.find((c) => !c.used);
    if (!cell) {
      if (t === 'levers') t = 'riddle';
      cell = others.find((c) => !c.used) || cells.find((c) => !c.used);
    }
    if (!cell) break;
    cell.used = true;
    cell.busy = true;
    const pz = { type: t, cell, solved: false };
    if (t === 'levers') {
      const walls = DIRS.filter(([a, b]) => at(cell.tx + a, cell.ty + b) === 1).slice(0, 3);
      if (walls.length < 3) {
        pz.type = 'riddle';
      } else {
        const gems = shuffle(['red', 'green', 'blue']);
        pz.levers = walls.map((w, j) => {
          const f = faceAt(cell.tx, cell.ty, w[0], w[1]);
          faces.add(f.key);
          return { f, gem: gems[j], down: false };
        });
        const downs = shuffle(gems.slice()).slice(0, ri(1, 2));
        pz.target = {};
        gems.forEach((gm) => (pz.target[gm] = downs.includes(gm)));
        const mask = gems.reduce((m, gm, k) => m | (pz.target[gm] ? 1 << k : 0), 0);
        pz.gems = gems;
        if (typeof genLeverClues === 'function') {
          pz.lc = genLeverClues(mask, gems, xr, li, false);
          pz.lcAssist = genLeverClues(mask, gems, mulberry((seed ^ i) >>> 0), li, true);
          Object.defineProperty(pz, 'hint', { get: () => leverHint(pz), enumerable: true });
        } else pz.hint = 'An inscription readeth: “' + downs.map((x) => GEMP[x]).join(' and ') + ' bow low.”';
      }
    } else if (t === 'relics' || t === 'mosaic' || t === 'gears') {
      const ff = freeFaces(cell);
      if (!ff.length) pz.type = 'riddle';
      else {
        const back =
          cell.open.length === 1 ? ff.find(([a, b]) => a === -cell.open[0][0] && b === -cell.open[0][1]) : null;
        const [a, b] = back || pick(ff);
        const f = faceAt(cell.tx, cell.ty, a, b);
        faces.add(f.key);
        pz.f = f;
        pz.wall = [a, b];
        if (t === 'relics') {
          pz.ids = shuffle(Object.keys(RELICS)).slice(0, li >= 4 ? 4 : 3);
          pz.order = shuffle(pz.ids.slice());
          pz.held = {};
          pz.rc =
            typeof genRelicClues === 'function'
              ? genRelicClues(pz.order, xr, li)
              : { clues: [], text: pz.order.map((r, j) => `${j + 1}: ${RELICS[r].w}.`) };
          // deeper down, one relic lieth in a secret chamber (never one already holding another relic)
          const hideIn = li >= 4 ? secrets.find((s) => !s.relic) : null;
          pz.hint =
            'The shrine readeth: “' +
            pz.rc.text.join(' ') +
            '”' +
            (hideIn ? ' One relic lieth behind a hidden wall.' : '');
          const rp = shuffle(cells.filter((c) => !c.used && !c.busy && c !== cell && c.d >= 2));
          pz.ids.forEach((r, j) => {
            const c = rp[j] || cell;
            c.busy = true;
            const x = c.tx * TILE + 2 + (R() - 0.5) * 1.2,
              z = c.ty * TILE + 2 + (R() - 0.5) * 1.2;
            if (hideIn && j === 0) {
              hideIn.relic = r;
              const [hx, hy] = hideIn.room[1];
              items.push({ it: { k: 'relic', id: r, pz: i }, x: hx * TILE + 2, z: hy * TILE + 2 });
            } else items.push({ it: { k: 'relic', id: r, pz: i }, x, z });
          });
        } else if (t === 'mosaic') {
          pz.pic = ri(0, MOSAICS.length - 1);
          pz.cols = li < 2 ? 2 : 3;
          pz.rows = 2;
          pz.guide = li < 2; // the faint guide picture fades away from level 3
          pz.rot = li >= 4; // from level 5 the tiles must be turned the right way up
        } else {
          pz.sizes = shuffle([16, 22, 28, 34, 40]).slice(0, li < 3 ? 3 : 4);
          pz.decoy = li >= 5;
          pz.nDecoy = li >= 5 ? 2 : li >= 2 ? 1 : 0;
        }
      }
    }
    if (pz.type === 'mirrors' && typeof genMirrors === 'function') pz.mir = genMirrors(xr, li);
    else if (pz.type === 'scale' && typeof genScale === 'function') pz.scale = genScale(xr, li);
    else if (pz.type === 'plates' && typeof genPlates === 'function') pz.plates = genPlates(pr, li);
    puzzles.push(pz);
  }
  // skeletons
  const skeletons = [];
  const pool = shuffle(cells.filter((c) => !c.busy && c.d >= 2));
  let pi = 0;
  const nSk = Math.min(11, 3 + li);
  for (let n = 0; n < nSk && pi < pool.length; pi++) {
    const c = pool[pi];
    const ws = DIRS.filter(([a, b]) => at(c.tx + a, c.ty + b) !== 0);
    if (!ws.length) continue;
    const [a, b] = pick(ws);
    c.busy = true;
    skeletons.push({
      x: c.tx * TILE + 2 + a * 1.45,
      z: c.ty * TILE + 2 + b * 1.45,
      yaw: Math.atan2(-a, -b),
      loot: rollLoot(false, d),
      looted: false,
    });
    n++;
  }
  // ground items
  const nIt = 3 + Math.ceil(li / 2);
  for (let n = 0; n < nIt && pi < pool.length; pi++) {
    const c = pool[pi];
    if (c.busy) continue;
    c.busy = true;
    const r = R();
    const it =
      r < 0.3
        ? { k: 'weapon', id: rollWeapon(li * 0.9 + 0.3) }
        : r < 0.58
          ? { k: 'gear', id: rollGear(li * 0.9) }
          : r < 0.82
            ? { k: 'potion', id: R() < 0.15 + li * 0.06 ? 'greater' : 'minor', a: 1 }
            : { k: 'torch', a: 1 };
    items.push({ it, x: c.tx * TILE + 2 + (R() - 0.5) * 1.6, z: c.ty * TILE + 2 + (R() - 0.5) * 1.6 });
    n++;
  }
  if (d.dark) {
    items.push({ it: { k: 'torch', a: 2 }, x: stx * TILE + 2 + 0.9, z: sty * TILE + 2 + 0.9 });
  }
  // sconces
  const sconces = [];
  for (const c of shuffle(cells.slice())) {
    if (R() > (d.dark ? 0.12 : 0.42)) continue;
    const ff = freeFaces(c);
    if (!ff.length) continue;
    const [a, b] = pick(ff);
    const f = faceAt(c.tx, c.ty, a, b);
    faces.add(f.key);
    f.lit = d.dark ? R() < 0.55 : true;
    sconces.push(f);
  }
  const sc0 = freeFaces(startCell);
  if (sc0.length && !d.dark) {
    const [a, b] = sc0[0];
    const f = faceAt(startCell.tx, startCell.ty, a, b);
    faces.add(f.key);
    f.lit = true;
    sconces.push(f);
  }
  [3, 5, 7].forEach((o) => {
    let f = faceAt(gx + o, gy - 3, 0, -1);
    f.lit = true;
    sconces.push(f);
    f = faceAt(gx + o, gy + 3, 0, 1);
    f.lit = true;
    sconces.push(f);
  });
  [-2, 2].forEach((o) => {
    const f = faceAt(gx + 8, gy + o, 1, 0);
    f.lit = true;
    sconces.push(f);
  });
  // monsters
  const mons = [];
  let mpool = shuffle(cells.filter((c) => c.d >= 10 && !(c.cx === cw - 1 && c.cy === gr)));
  if (mpool.length < d.gob + d.orc) mpool = mpool.concat(shuffle(cells.filter((c) => c.d >= 6 && c.d < 10)));
  for (let i = 0; i < d.gob + d.orc && i < mpool.length; i++) {
    const c = mpool[i];
    mons.push({ kind: i < d.orc ? 'orc' : 'goblin', x: c.tx * TILE + 2, z: c.ty * TILE + 2 });
  }
  // drips
  const drips = [];
  for (const c of shuffle(cells.slice()).slice(0, Math.floor(cells.length * 0.35)))
    drips.push({ x: c.tx * TILE + 2 + (R() - 0.5) * 2.4, z: c.ty * TILE + 2 + (R() - 0.5) * 2.4, t: R() * 5 });
  secrets.forEach((s) => (s.loot = rollLoot(true, d)));
  const so = startCell.open[0] || [1, 0];
  // floor heights: raised blocks of cells joined to the rest by stair tiles
  const hgt = new Float32Array(GW * GH),
    ramps = new Map(),
    holes = new Map(),
    conns = [];
  if (d.stairs) {
    const up = new Set();
    for (let k = 0, tries = 0; k < 3 && tries < 60; tries++) {
      const bw = ri(2, 3),
        bh = ri(2, 3);
      if (cw - bw - 1 < 1 || ch - bh < 0) break;
      const x0 = ri(1, cw - bw - 1),
        y0 = ri(0, ch - bh);
      const blk = [];
      for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) blk.push(cellAt[x + ',' + y]);
      if (
        blk.some(
          (c) =>
            !c ||
            c === startCell ||
            c.d < 4 ||
            up.has(c) ||
            [...up].some((u) => Math.abs(u.cx - c.cx) + Math.abs(u.cy - c.cy) < 2),
        )
      )
        continue;
      blk.forEach((c) => up.add(c));
      k++;
    }
    for (const c of up) c.h = STAIR_H;
  }
  for (const c of cells) {
    hgt[id(c.tx, c.ty)] = c.h || 0;
  }
  for (const c of cells)
    for (const [a, b] of c.open) {
      if (a < 0 || b < 0) continue;
      const n = cellAt[c.cx + a + ',' + (c.cy + b)];
      if (!n) continue;
      const tx = c.tx + a,
        ty = c.ty + b,
        i = id(tx, ty),
        h0 = c.h || 0,
        h1 = n.h || 0;
      hgt[i] = Math.max(h0, h1);
      const ramp = h0 !== h1;
      if (ramp) ramps.set(i, { ax: a, ay: b, h0, h1 });
      conns.push({ tx, ty, i, ax: a, ay: b, a: c, b: n, ramp });
    }
  for (const s of secrets) {
    const h = s.cell.h || 0;
    if (!h) continue;
    hgt[id(s.door[0], s.door[1])] = h;
    for (const [x, y] of s.room) hgt[id(x, y)] = h;
  }
  const M = {
    g,
    GW,
    GH,
    cells,
    cellAt,
    dist,
    startCell,
    conns,
    hgt,
    ramps,
    holes,
    start: { x: stx * TILE + 2, z: sty * TILE + 2, yaw: Math.atan2(so[0], so[1]) },
    gate: [gx, gy],
    gateX: gx,
    secrets,
    puzzles,
    skeletons,
    items,
    sconces,
    mons,
    drips,
    portalActive: false,
    portal: { x: (gx + 9) * TILE - 0.25, z: gy * TILE + 2 },
    bossHome: { x: (gx + 5) * TILE + 2, z: gy * TILE + 2 },
    traps: [],
  };
  if (typeof genTraps === 'function') {
    genMap = M;
    try {
      M.traps = genTraps(M) || [];
    } catch (e) {
      console.error(e);
      M.traps = [];
      M.holes.clear();
    }
    genMap = null;
  }
  if (typeof ddDecorateMap === 'function') ddDecorateMap(M, li, seed);
  return M;
}
