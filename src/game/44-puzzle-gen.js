/* ---------- puzzle generators (pure): lever logic clues, relic ordering clues, gear meshing, light-beam mirrors,
   weight scale. Every generator takes its own rng (never the map's R) and is brute-force checked for solvability. ---------- */
const PZ_SH = (a, rng) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// is the "puzzle assist" accessibility setting on? (03-settings.js may not exist yet)
const pzAssist = () => {
  try {
    return typeof getSetting === 'function' && !!getSetting('puzzleAssist');
  } catch (e) {
    return false;
  }
};
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---- gem levers: three levers (red/green/blue), each up or down. A state is a bitmask: bit k set = lever k down ---- */
const LEVER_GEMS = ['red', 'green', 'blue'];
// distinct shapes so colour is never the only cue (also drawn on the 3D gems)
const GEM_SHAPE = { red: 'triangle', green: 'circle', blue: 'diamond' },
  GEM_GLYPH = { red: '▲', green: '●', blue: '◆' };
const gemWord = (g) => (typeof GEMP !== 'undefined' && GEMP[g]) || g;
function leverClueTrue(c, s) {
  const d = (k) => !!(s & (1 << k));
  switch (c.t) {
    case 'is':
      return d(c.a) === c.v;
    case 'eq':
      return d(c.a) === d(c.b);
    case 'ne':
      return d(c.a) !== d(c.b);
    case 'or':
      return d(c.a) || d(c.b);
    case 'nand':
      return !(d(c.a) && d(c.b));
    case 'imp':
      return d(c.a) !== c.va || d(c.b) === c.vb;
    case 'cnt':
      return [0, 1, 2].filter(d).length === c.n;
  }
  return false;
}
// every state (of 2^n) that satisfies all clues
function solveLevers(clues, n) {
  n = n || 3;
  const out = [];
  for (let s = 0; s < 1 << n; s++) if (clues.every((c) => leverClueTrue(c, s))) out.push(s);
  return out;
}
function leverClueText(c, gems) {
  const W = (k) => gemWord(gems[k]),
    pose = (v) => (v ? 'bow low' : 'stand tall');
  switch (c.t) {
    case 'is':
      return `${capFirst(W(c.a))} must ${pose(c.v)}.`;
    case 'eq':
      return `${capFirst(W(c.b))} followeth ${W(c.a)}.`;
    case 'ne':
      return `${capFirst(W(c.a))} and ${W(c.b)} never agree.`;
    case 'or':
      return `${capFirst(W(c.a))} or ${W(c.b)} must bow low, or both.`;
    case 'nand':
      return `${capFirst(W(c.a))} and ${W(c.b)} bow not low together.`;
    case 'imp':
      return `Should ${W(c.a)} ${pose(c.va)}, ${W(c.b)} must ${pose(c.vb)}.`;
    case 'cnt':
      return c.n === 0
        ? 'None of the three bow low.'
        : c.n === 3
          ? 'All three bow low.'
          : `Exactly ${['none', 'one', 'two'][c.n]} of the three bow${c.n === 1 ? 'eth' : ''} low.`;
  }
  return '';
}
// all clues of the kinds allowed at this depth that are TRUE for the target state
function leverCandidates(target, kinds) {
  const out = [];
  for (let a = 0; a < 3; a++) {
    if (kinds.includes('is')) out.push({ t: 'is', a, v: !!(target & (1 << a)) });
    for (let b = 0; b < 3; b++) {
      if (a === b) continue;
      for (const t of ['ne', 'or', 'nand']) if (kinds.includes(t) && a < b) out.push({ t, a, b });
      if (kinds.includes('eq')) out.push({ t: 'eq', a, b }); // "B followeth A" reads differently each way round
      if (kinds.includes('imp'))
        for (const va of [true, false]) for (const vb of [true, false]) out.push({ t: 'imp', a, va, b, vb });
    }
  }
  if (kinds.includes('cnt')) for (let n = 0; n <= 3; n++) out.push({ t: 'cnt', n });
  return out.filter((c) => leverClueTrue(c, target));
}
const LEVER_KINDS = (depth) =>
  depth < 2
    ? ['is', 'eq', 'ne', 'cnt']
    : depth < 5
      ? ['eq', 'ne', 'or', 'nand', 'cnt']
      : ['eq', 'ne', 'or', 'nand', 'imp', 'cnt'];
// greedy: add random true clues until only the target remains, then drop any clue that is not needed
function pickUnique(cands, solve, target, rng, maxN) {
  const pool = PZ_SH(cands.slice(), rng),
    chosen = [];
  for (const c of pool) {
    const before = solve(chosen).length;
    const after = solve(chosen.concat([c])).length;
    if (after < before) chosen.push(c);
    if (after === 1) break;
  }
  if (solve(chosen).length !== 1) return null;
  for (let i = chosen.length - 1; i >= 0; i--) {
    const rest = chosen.slice(0, i).concat(chosen.slice(i + 1));
    if (solve(rest).length === 1) chosen.splice(i, 1);
  }
  return chosen.length <= maxN && solve(chosen)[0] === target ? chosen : null;
}
// returns { clues, text[] } with exactly one solution (the target); assist adds one extra direct hint
function genLeverClues(target, gems, rng, depth, assist) {
  let clues = null;
  for (let tries = 0; tries < 40 && !clues; tries++)
    clues = pickUnique(leverCandidates(target, LEVER_KINDS(depth)), (cs) => solveLevers(cs), target, rng, 4);
  // a fallback that is always unique: a count plus enough relations (or plain truths) to fix every lever
  if (!clues) clues = [0, 1, 2].map((a) => ({ t: 'is', a, v: !!(target & (1 << a)) }));
  if (assist) {
    const direct = new Set(clues.filter((c) => c.t === 'is').map((c) => c.a));
    const free = [0, 1, 2].filter((a) => !direct.has(a));
    if (free.length) {
      const a = free[Math.floor(rng() * free.length)];
      clues = clues.concat([{ t: 'is', a, v: !!(target & (1 << a)), assist: 1 }]);
    }
  }
  return { clues, text: clues.map((c) => leverClueText(c, gems)) };
}
// the inscription by the levers (re-read every time, so turning on puzzle assist adds its extra hint at once)
function leverHint(pz) {
  const lc = pzAssist() && pz.lcAssist ? pz.lcAssist : pz.lc;
  const key = pz.gems.map((g) => `${capFirst(gemWord(g))}: ${g} ${GEM_GLYPH[g]}`).join(' · ');
  return `An inscription readeth: “${lc.text.join(' ')}” (Each lever is up or down; “bow low” means down. ${key})`;
}

/* ---- relic shrine: an ordering of 3-4 relics. order[j] = relic in socket j (left to right) ---- */
function permutations(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  a.forEach((x, i) => {
    for (const p of permutations(a.slice(0, i).concat(a.slice(i + 1)))) out.push([x].concat(p));
  });
  return out;
}
function relicClueTrue(c, order) {
  const p = (r) => order.indexOf(r),
    n = order.length;
  switch (c.t) {
    case 'pos':
      return p(c.a) === (c.k < 0 ? n - 1 : c.k);
    case 'notpos':
      return p(c.a) !== (c.k < 0 ? n - 1 : c.k);
    case 'before':
      return p(c.a) < p(c.b);
    case 'next':
      return p(c.b) === p(c.a) + 1;
    case 'apart':
      return Math.abs(p(c.a) - p(c.b)) > 1;
    case 'end':
      return p(c.a) === 0 || p(c.a) === n - 1;
  }
  return false;
}
function solveRelics(clues, ids) {
  return permutations(ids).filter((o) => clues.every((c) => relicClueTrue(c, o)));
}
const SOCK_W = ['first', 'second', 'third', 'fourth'];
function relicClueText(c, n, word) {
  const W = (r) => word(r),
    sock = (k) => (k < 0 || k === n - 1 ? 'the last socket' : `the ${SOCK_W[k]} socket`);
  switch (c.t) {
    case 'pos':
      return `${capFirst(W(c.a))} resteth in ${sock(c.k)}.`;
    case 'notpos':
      return `${capFirst(W(c.a))} shunneth ${sock(c.k)}.`;
    case 'before':
      return `${capFirst(W(c.a))} cometh somewhere before ${W(c.b)}.`;
    case 'next':
      return `${capFirst(W(c.b))} followeth hard upon ${W(c.a)}.`;
    case 'apart':
      return `${capFirst(W(c.a))} and ${W(c.b)} never sit side by side.`;
    case 'end':
      return `${capFirst(W(c.a))} keepeth to one end of the row.`;
  }
  return '';
}
function relicCandidates(order, depth) {
  const n = order.length,
    out = [];
  for (const a of order) {
    for (let k = 0; k < n; k++) {
      if (depth < 3) out.push({ t: 'pos', a, k: k === n - 1 ? -1 : k });
      out.push({ t: 'notpos', a, k: k === n - 1 ? -1 : k });
    }
    out.push({ t: 'end', a });
    for (const b of order) if (a !== b) out.push({ t: 'before', a, b }, { t: 'next', a, b }, { t: 'apart', a, b });
  }
  return out.filter((c) => relicClueTrue(c, order));
}
// a partial/riddled ordering: no clue names the whole order, yet exactly one order fits them all
function genRelicClues(order, rng, depth, word) {
  word = word || ((r) => (typeof RELICS !== 'undefined' && RELICS[r] ? RELICS[r].w : r));
  const key = (o) => o.join(),
    tk = key(order),
    solve = (cs) => solveRelics(cs, order).map(key);
  let clues = null;
  for (let tries = 0; tries < 60 && !clues; tries++) {
    const pool = PZ_SH(relicCandidates(order, depth), rng),
      chosen = [];
    for (const c of pool) {
      const b = solve(chosen).length,
        a = solve(chosen.concat([c])).length;
      if (a < b) chosen.push(c);
      if (a === 1) break;
    }
    for (let i = chosen.length - 1; i >= 0; i--) {
      const rest = chosen.slice(0, i).concat(chosen.slice(i + 1));
      if (solve(rest).length === 1) chosen.splice(i, 1);
    }
    const s = solve(chosen);
    if (
      s.length === 1 &&
      s[0] === tk &&
      chosen.length <= order.length + 1 &&
      chosen.filter((c) => c.t === 'pos').length < 2
    )
      clues = chosen;
  }
  if (!clues) clues = order.map((a, k) => ({ t: 'pos', a, k: k === order.length - 1 ? -1 : k }));
  return { clues, text: clues.map((c) => relicClueText(c, order.length, word)) };
}

/* ---- gears: pegs in a row from the crank; a gear meshes with its neighbour when r1 + r2 - 3 equals their distance ---- */
const GEAR_CRANK = 20,
  GEAR_SIZES = [16, 22, 28, 34, 40],
  GEAR_DECOYS = [19, 25, 31, 37, 16, 22, 28, 34, 40];
const gearMeshes = (r1, r2, dist) => r1 > 0 && r2 > 0 && r1 + r2 - 3 === dist;
// dists[k]: distance from peg k-1 (the crank for k=0) to peg k. placed[k]: radius on peg k, or 0.
// returns { ok, empty, bad }: bad = index of the first peg (from the crank) whose gear does not mesh, or -1
function gearChainCheck(dists, placed, crank) {
  crank = crank || GEAR_CRANK;
  const empty = placed.findIndex((r) => !r);
  let prev = crank;
  for (let k = 0; k < dists.length; k++) {
    if (!placed[k]) return { ok: false, empty, bad: -1 };
    if (!gearMeshes(prev, placed[k], dists[k])) return { ok: false, empty, bad: k };
    prev = placed[k];
  }
  return { ok: true, empty: -1, bad: -1 };
}
const gearDists = (sizes, crank) => sizes.map((r, k) => (k ? sizes[k - 1] : crank || GEAR_CRANK) + r - 3);
// decoy gears that cannot make another valid chain (radii are fixed peg by peg, so any decoy is simply wrong)
function gearPool(sizes, nDecoy, rng) {
  const dec = PZ_SH(
    GEAR_DECOYS.filter((s) => !sizes.includes(s)),
    rng,
  );
  const out = sizes.slice();
  for (const d of dec) {
    if (out.length >= sizes.length + nDecoy) break;
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
// every way to fill the pegs from the pool that meshes (brute force; for tests)
function solveGears(dists, pool, crank) {
  const sols = [];
  const rec = (k, used, acc) => {
    if (k === dists.length) {
      if (gearChainCheck(dists, acc, crank).ok) sols.push(acc.slice());
      return;
    }
    pool.forEach((r, i) => {
      if (used & (1 << i)) return;
      acc.push(r);
      rec(k + 1, used | (1 << i), acc);
      acc.pop();
    });
  };
  rec(0, 0, []);
  return sols;
}

/* ---- light-beam mirrors: a grid; the beam enters at the left edge heading east. Cells: '.', '/', '\\', '#' pillar, 'C'
   crystal. The player turns mirrors between '/' and '\\' ---- */
const MIR_DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// returns { hit, pts: [[x,y]...] (cell centres the beam crosses), end: [x,y,dx,dy] }
function traceBeam(M, ori) {
  const { w, h, cells, row } = M;
  let x = -1,
    y = row,
    dx = 1,
    dy = 0;
  const pts = [[x, y]],
    seen = new Set();
  for (let step = 0; step < 4 * w * h + 8; step++) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= w || y >= h) {
      pts.push([x, y]);
      return { hit: false, pts };
    }
    pts.push([x, y]);
    const i = y * w + x,
      c = cells[i];
    if (c === '#') return { hit: false, pts, blocked: true };
    if (c === 'C') return { hit: true, pts };
    if (c === 'm') {
      const o = ori[M.mi.indexOf(i)];
      if (o === '/') [dx, dy] = [-dy, -dx];
      else [dx, dy] = [dy, dx];
    }
    const k = i * 4 + MIR_DIRS.findIndex(([a, b]) => a === dx && b === dy);
    if (seen.has(k)) return { hit: false, pts, loop: true };
    seen.add(k);
  }
  return { hit: false, pts };
}
function countMirrorSolutions(M) {
  const m = M.mi.length;
  let n = 0;
  for (let s = 0; s < 1 << m; s++) {
    const ori = M.mi.map((_, k) => (s & (1 << k) ? '\\' : '/'));
    if (traceBeam(M, ori).hit) n++;
  }
  return n;
}
function genMirrors(rng, depth) {
  const w = depth >= 6 ? 6 : 5,
    h = w,
    nm = Math.min(7, 3 + Math.floor(depth / 2)),
    need = Math.min(4, 2 + Math.floor(depth / 3));
  for (let tries = 0; tries < 400; tries++) {
    const cells = new Array(w * h).fill('.'),
      row = Math.floor(rng() * h),
      free = PZ_SH(
        Array.from({ length: w * h }, (_, i) => i),
        rng,
      );
    const mi = free.slice(0, nm).sort((a, b) => a - b);
    mi.forEach((i) => (cells[i] = 'm'));
    free.slice(nm, nm + 1 + Math.floor(rng() * 3)).forEach((i) => (cells[i] = '#'));
    const M = { w, h, row, cells, mi };
    const sol = mi.map(() => (rng() < 0.5 ? '/' : '\\'));
    // walk the solved beam and note how many mirrors it has turned on at each empty cell (first visit only)
    let x = -1,
      y = row,
      dx = 1,
      dy = 0,
      turned = 0,
      cand = [];
    const first = new Set();
    for (let step = 0; step < 4 * w * h; step++) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      const i = y * w + x;
      if (cells[i] === '#') break;
      if (cells[i] === 'm') {
        const o = sol[mi.indexOf(i)];
        if (o === '/') [dx, dy] = [-dy, -dx];
        else [dx, dy] = [dy, dx];
        turned++;
      } else if (!first.has(i)) {
        first.add(i);
        if (turned >= need) cand.push(i);
      }
    }
    if (!cand.length) continue;
    cells[cand[Math.floor(rng() * cand.length)]] = 'C';
    if (!traceBeam(M, sol).hit) continue;
    // scramble until the beam misses
    let start = null;
    for (let k = 0; k < 30 && !start; k++) {
      const o = mi.map(() => (rng() < 0.5 ? '/' : '\\'));
      if (!traceBeam(M, o).hit) start = o;
    }
    if (!start) continue;
    M.start = start;
    M.sol = sol;
    return M;
  }
  // always-solvable fallback: a straight shot past one mirror
  const cells = new Array(25).fill('.');
  cells[2] = 'm';
  cells[22] = 'C';
  return { w: 5, h: 5, row: 0, cells, mi: [2], start: ['/'], sol: ['\\'] };
}

/* ---- weight scale: an idol of weight T sits on the left pan. Shallow: put weights on the right pan to match it.
   Deep ('all'): every weight must go on one pan or the other. Exactly one way works. ---- */
// state per weight: 0 = off the scale, 1 = right pan (against the idol), -1 = left pan (with the idol)
function scaleBalance(S, st) {
  let right = 0,
    left = S.idol;
  S.w.forEach((v, i) => {
    if (st[i] === 1) right += v;
    else if (st[i] === -1) left += v;
  });
  return right - left; // 0 = balanced, >0 right side heavier
}
const scaleSolved = (S, st) => scaleBalance(S, st) === 0 && (S.mode !== 'all' || st.every((s) => s !== 0));
function scaleSolutions(S) {
  const n = S.w.length,
    opts = S.mode === 'all' ? [1, -1] : [0, 1],
    out = [];
  const rec = (i, st) => {
    if (i === n) {
      if (scaleSolved(S, st)) out.push(st.slice());
      return;
    }
    for (const o of opts) {
      st.push(o);
      rec(i + 1, st);
      st.pop();
    }
  };
  rec(0, []);
  return out;
}
function genScale(rng, depth) {
  const mode = depth >= 6 ? 'all' : 'subset',
    n = depth >= 6 ? 5 : 4;
  for (let tries = 0; tries < 500; tries++) {
    const w = PZ_SH(
      Array.from({ length: 13 }, (_, i) => i + 1),
      rng,
    )
      .slice(0, n)
      .sort((a, b) => a - b);
    let st;
    if (mode === 'all') st = w.map(() => (rng() < 0.6 ? 1 : -1));
    else {
      st = w.map(() => (rng() < 0.55 ? 1 : 0));
      if (st.filter((s) => s === 1).length < 2) continue;
    }
    let idol = 0;
    w.forEach((v, i) => (idol += st[i] === 1 ? v : st[i] === -1 ? -v : 0));
    if (idol < 3) continue;
    const S = { w, idol, mode };
    if (scaleSolutions(S).length === 1) {
      S.sol = st;
      return S;
    }
  }
  return { w: [1, 2, 4, 8], idol: 5, mode: 'subset', sol: [1, 0, 1, 0] };
}

/* ---- pressure plates (from the fifth labyrinth): a small vault seen from above. Every plate needs weight at the same
   time: push a crate onto it, lure the caged goblin onto it (it steps toward you after each of your moves), or drop
   your coin pouch on it. An elf treads too lightly to press a plate. Brute-force checked: exactly solvable, and not
   in fewer than `min` moves. Grid: '#' wall, '.' floor, 'o' plate. Cells are indexed y * w + x. ---- */
const PL_DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
// a fresh play state from a puzzle: { e: elf, c: crates (sorted), g: goblin or -1, p: pouch cell, -1 held, -2 none }
const platesStart = (P) => ({ e: P.elf, c: P.crates.slice().sort((a, b) => a - b), g: P.gob, p: P.pouch ? -1 : -2 });
const plateCells = (P) => {
  const out = [];
  P.grid.forEach((row, y) => [...row].forEach((ch, x) => ch === 'o' && out.push(y * P.w + x)));
  return out;
};
const plWall = (P, i) => P.grid[Math.floor(i / P.w)][i % P.w] === '#';
// how many plates carry weight now
function platesPressed(P, st) {
  let n = 0;
  for (const k of plateCells(P)) if (st.c.includes(k) || st.g === k || st.p === k) n++;
  return n;
}
const platesSolved = (P, st) => platesPressed(P, st) === plateCells(P).length;
// the goblin's step: toward the elf, the longer axis first (horizontal on a tie); it walks over plates and the pouch
function plGoblin(P, st) {
  if (st.g < 0) return st.g;
  const w = P.w,
    gx = st.g % w,
    gy = Math.floor(st.g / w),
    ex = st.e % w,
    ey = Math.floor(st.e / w),
    dx = Math.sign(ex - gx),
    dy = Math.sign(ey - gy),
    tries =
      Math.abs(ex - gx) >= Math.abs(ey - gy)
        ? [
            [dx, 0],
            [0, dy],
          ]
        : [
            [0, dy],
            [dx, 0],
          ];
  for (const [a, b] of tries) {
    if (!a && !b) continue;
    const n = (gy + b) * w + gx + a;
    if (!plWall(P, n) && !st.c.includes(n) && n !== st.e) return n;
  }
  return st.g;
}
// one move: 'U' 'D' 'L' 'R' or 'P' (drop the pouch where you stand). Returns the new state, or null if nothing moved.
function platesStep(P, st, mv) {
  const w = P.w;
  let { e, c, g, p } = st;
  if (mv === 'P') {
    if (p !== -1) return null;
    p = e;
  } else {
    const d = PL_DIRS[mv];
    if (!d) return null;
    const n = e + d[1] * w + d[0];
    if (plWall(P, n) || n === g) return null;
    const ci = c.indexOf(n);
    if (ci >= 0) {
      const n2 = n + d[1] * w + d[0];
      if (plWall(P, n2) || c.includes(n2) || n2 === g || n2 === p) return null;
      c = c.slice();
      c[ci] = n2;
      c.sort((a, b) => a - b);
    }
    e = n;
  }
  const out = { e, c, g, p };
  out.g = plGoblin(P, out);
  return out;
}
const plKey = (st) => st.e + ':' + st.c.join(',') + ':' + st.g + ':' + st.p;
// breadth-first search: the shortest list of moves that solves it from st, or null (also null past `cap` states)
function solvePlates(P, st, cap) {
  st = st || platesStart(P);
  cap = cap || 120000;
  if (platesSolved(P, st)) return '';
  const seen = new Map([[plKey(st), null]]),
    q = [st];
  for (let h = 0; h < q.length; h++) {
    const s = q[h];
    for (const mv of 'UDLRP') {
      const n = platesStep(P, s, mv);
      if (!n) continue;
      const k = plKey(n);
      if (seen.has(k)) continue;
      seen.set(k, [s, mv]);
      if (platesSolved(P, n)) {
        let path = '',
          cur = n;
        while (seen.get(plKey(cur))) {
          const [prev, m] = seen.get(plKey(cur));
          path = m + path;
          cur = prev;
        }
        return path;
      }
      if (seen.size > cap) return null;
      q.push(n);
    }
  }
  return null;
}
function genPlates(rng, depth) {
  const w = 7,
    h = 6,
    nCrate = 1,
    gob = depth >= 6,
    pouch = true,
    nPlate = nCrate + (gob ? 1 : 0) + 1,
    min = Math.min(16, 7 + depth);
  const inner = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) inner.push(y * w + x);
  for (let tries = 0; tries < 400; tries++) {
    const cells = PZ_SH(inner.slice(), rng),
      walls = cells.splice(0, 1 + Math.floor(rng() * 3)),
      plates = cells.splice(0, nPlate),
      crates = cells.splice(0, nCrate),
      elf = cells.shift(),
      g = gob ? cells.shift() : -1;
    // crates must not start against two walls (stuck from the start)
    const grid = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        row +=
          x === 0 || y === 0 || x === w - 1 || y === h - 1 || walls.includes(i) ? '#' : plates.includes(i) ? 'o' : '.';
      }
      grid.push(row);
    }
    const P = { w, h, grid, elf, crates, gob: g, pouch };
    const sol = solvePlates(P, null, 60000);
    if (sol == null || sol.length < min) continue;
    // every weight must be needed: no solution without the pouch
    if (solvePlates(Object.assign({}, P, { pouch: false }), null, 30000) != null) continue;
    P.sol = sol;
    return P;
  }
  // fallback (checked by the unit tests): push the crate down onto one plate, drop the pouch on the other
  const P = {
    w: 7,
    h: 6,
    grid: ['#######', '#.....#', '#..#..#', '#.....#', '#o...o#', '#######'],
    elf: 9,
    crates: [16],
    gob: -1,
    pouch: true,
  };
  P.sol = solvePlates(P);
  return P;
}
