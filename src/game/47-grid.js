/* ---------- grid helpers ---------- */
const tl = (v) => Math.floor(v / TILE);
const STAIR_H = 1.25,
  PIT_D = 3.2;
let genMap = null;
function floorAt(x, z) {
  const m = genMap || map;
  if (!m || !m.hgt) return 0;
  const tx = tl(x),
    tz = tl(z);
  if (tx < 0 || tz < 0 || tx >= m.GW || tz >= m.GH) return 0;
  const i = tz * m.GW + tx;
  const r = m.ramps.get(i);
  if (r) {
    const t = clamp(((x - tx * TILE - 2) * r.ax + (z - tz * TILE - 2) * r.ay) / TILE + 0.5, 0, 1);
    return r.h0 + (r.h1 - r.h0) * t;
  }
  return m.hgt[i];
}
function holeAt(x, z) {
  const m = genMap || map;
  if (!m || !m.holes) return null;
  const tx = tl(x),
    tz = tl(z);
  if (tx < 0 || tz < 0 || tx >= m.GW || tz >= m.GH) return null;
  const hs = m.holes.get(tz * m.GW + tx);
  if (hs) for (const h of hs) if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) return h;
  return null;
}
function groundAt(x, z) {
  const f = floorAt(x, z),
    h = holeAt(x, z);
  return h && h.open ? f - PIT_D : f;
}
function solid(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.GW || ty >= map.GH) return true;
  const v = map.g[ty * map.GW + tx];
  return v !== 0 && !(v === 4 && ddPass); // 4: illusory wall, open only while the player moves
}
const solidAt = (x, z) => solid(tl(x), tl(z));
function collides(x, z, r) {
  const x0 = tl(x - r),
    x1 = tl(x + r),
    z0 = tl(z - r),
    z1 = tl(z + r);
  for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) if (solid(tx, tz)) return true;
  for (const p of props) {
    const dx = x - p.x,
      dz = z - p.z;
    if (dx * dx + dz * dz < (r + p.r) * (r + p.r)) return true;
  }
  return false;
}
let ddPass = false;
function moveCircle(p, dx, dz, r) {
  ddPass = typeof pl !== 'undefined' && p === pl.pos; // only the player walks through illusory walls
  p.x += dx;
  if (collides(p.x, p.z, r)) p.x -= dx;
  p.z += dz;
  if (collides(p.x, p.z, r)) p.z -= dz;
  ddPass = false;
}
function los(ax, az, bx2, bz, r) {
  const d = Math.hypot(bx2 - ax, bz - az),
    n = Math.ceil(d / 0.45);
  const px = r ? (-(bz - az) / d) * r : 0,
    pz = r ? ((bx2 - ax) / d) * r : 0;
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = ax + (bx2 - ax) * t,
      z = az + (bz - az) * t;
    if (solidAt(x, z)) return false;
    if (r && (solidAt(x + px, z + pz) || solidAt(x - px, z - pz))) return false;
  }
  return true;
}
// breadth-first search buffers, reused across calls (a stamp per search marks the visited tiles, so nothing is cleared)
const NS = { prev: null, mark: null, q: null, gen: 0 };
function nextStep(sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return null;
  const GW = map.GW,
    N = GW * map.GH;
  if (!NS.prev || NS.prev.length !== N) {
    NS.prev = new Int32Array(N);
    NS.mark = new Uint32Array(N);
    NS.q = new Int32Array(N);
    NS.gen = 0;
  }
  const prev = NS.prev,
    mark = NS.mark,
    q = NS.q,
    gen = ++NS.gen,
    s = sy * GW + sx,
    t = ty * GW + tx;
  if (s < 0 || s >= N || t < 0 || t >= N) return null;
  prev[s] = s;
  mark[s] = gen;
  let qn = 1;
  q[0] = s;
  for (let h = 0; h < qn; h++) {
    const c = q[h];
    if (c === t) break;
    const cx = c % GW,
      cy = (c - cx) / GW;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0],
        ny = cy + DIRS[d][1];
      if (solid(nx, ny)) continue;
      const n = ny * GW + nx;
      if (mark[n] !== gen) {
        mark[n] = gen;
        prev[n] = c;
        q[qn++] = n;
      }
    }
  }
  if (mark[t] !== gen) return null;
  let c = t;
  while (prev[c] !== s) c = prev[c];
  return [c % GW, Math.floor(c / GW)];
}
const inBossRoom = () => tl(pl.pos.x) > map.gateX;
const solvedN = () => map.puzzles.filter((p) => p.solved).length;
