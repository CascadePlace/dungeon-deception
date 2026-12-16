/* ---------- performance: fog-distance culling and static mesh merging ---------- */
// Fog culling. Anything whose nearest point lies past scene.fog.far (in view depth, the same measure the fog uses)
// is drawn in the flat fog colour, so skipping it changes nothing on screen. cullTick() runs once a frame over the
// direct children of `world`: a child that is wholly past the fog gets its layers mask cleared (the camera then skips
// every mesh in it), and gets it back when it comes into range. Layers are used rather than .visible so that game
// code that shows and hides objects is never overridden. Children that span the level (instanced walls and decor,
// the floor, level-wide particles) are never culled. Children that hold fog-free materials (fire, glows) would still
// show through the fog, so they are culled only past FOGLESS_R, the range the decor flames already use.
// Grid occlusion. Walls (tiles 1 and 9) run floor to ceiling, so a child that only covers tiles no straight line from
// the camera reaches is hidden behind them. cullVis() casts VIS_RAYS rays across the tile grid from the camera (out to
// the fog), marks every tile they enter plus its 8 neighbours (so corners and thin slivers stay conservative), and
// cullTick() keeps a child if any tile under its bounding circle is marked. Gates, secret doors and illusory walls
// count as open, because they can be seen through or past.
const CULL = {
  fwd: new THREE.Vector3(),
  box: new THREE.Box3(),
  sph: new THREE.Sphere(),
  n: 0,
  vis: null,
  gen: 0,
  ok: false,
};
const VIS_RAYS = 360;
const FOGLESS_R = 36;
function cullInfo(o) {
  let wide = false,
    fogless = false;
  o.traverse((c) => {
    if (c.isInstancedMesh || ((c.isPoints || c.isMesh) && c.frustumCulled === false && c === o)) wide = true;
    const m = c.material;
    if (m)
      for (const mm of Array.isArray(m) ? m : [m])
        if (mm.fog === false || (mm.isShaderMaterial && !mm.fog)) fogless = true;
  });
  let r = 1e9;
  if (!wide) {
    o.updateMatrixWorld(true);
    CULL.box.setFromObject(o);
    if (CULL.box.isEmpty())
      r = o.isGroup ? 1e9 : 2; // an empty container may fill up anywhere later
    else {
      CULL.box.getBoundingSphere(CULL.sph);
      r = CULL.sph.radius + CULL.sph.center.distanceTo(o.position) + 2; // position-centred, so turning and moving stay covered
    }
  }
  return (o.userData._cull = { r, fogless, on: true });
}
function cullVis(far) {
  const M = map,
    GW = M.GW,
    GH = M.GH,
    N = GW * GH;
  if (!CULL.vis || CULL.vis.length !== N) {
    CULL.vis = new Uint32Array(N);
    CULL.gen = 0;
  }
  const V = CULL.vis,
    g = M.g,
    gen = ++CULL.gen,
    ox = camera.position.x / TILE,
    oz = camera.position.z / TILE,
    ti = Math.floor(ox),
    tj = Math.floor(oz),
    maxT = far / TILE + 1.5;
  const opaque = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || g[y * GW + x] === 1 || g[y * GW + x] === 9;
  CULL.ok = !opaque(ti, tj);
  if (!CULL.ok) return;
  const mark = (x, y) => {
    for (let b = y - 1; b <= y + 1; b++)
      if (b >= 0 && b < GH) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && a < GW) V[b * GW + a] = gen;
  };
  for (let k = 0; k < VIS_RAYS; k++) {
    const an = (k / VIS_RAYS) * PI * 2,
      dx = Math.cos(an),
      dz = Math.sin(an),
      sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1,
      ddx = Math.abs(1 / dx),
      ddz = Math.abs(1 / dz);
    let x = ti,
      y = tj,
      tx = (dx > 0 ? ti + 1 - ox : ox - ti) * ddx,
      tz = (dz > 0 ? tj + 1 - oz : oz - tj) * ddz,
      t = 0;
    mark(x, y);
    while (t < maxT) {
      if (tx < tz) {
        t = tx;
        tx += ddx;
        x += sx;
      } else {
        t = tz;
        tz += ddz;
        y += sz;
      }
      if (x < 0 || y < 0 || x >= GW || y >= GH) break;
      mark(x, y);
      if (opaque(x, y)) break;
    }
  }
}
function cullSeen(x, z, r) {
  if (!CULL.ok || r > 8) return true;
  const M = map,
    GW = M.GW,
    GH = M.GH,
    V = CULL.vis,
    gen = CULL.gen,
    x0 = Math.max(0, Math.floor((x - r) / TILE)),
    x1 = Math.min(GW - 1, Math.floor((x + r) / TILE)),
    z0 = Math.max(0, Math.floor((z - r) / TILE)),
    z1 = Math.min(GH - 1, Math.floor((z + r) / TILE));
  for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) if (V[b * GW + a] === gen) return true;
  return false;
}
function cullSet(o, on) {
  const mask = on ? 1 : 0;
  o.traverse((c) => (c.layers.mask = mask));
}
function cullTick() {
  if (!world || !scene.fog || !map) return;
  cullVis(Math.max(scene.fog.far, FOGLESS_R));
  const far = scene.fog.far,
    ffar = Math.max(far, FOGLESS_R),
    cp = camera.position,
    f = CULL.fwd.set(0, 0, -1).applyQuaternion(camera.quaternion),
    ch = world.children;
  let n = 0;
  for (let i = 0; i < ch.length; i++) {
    const o = ch[i],
      ci = o.userData._cull || cullInfo(o);
    if (ci.r > 1e8) continue;
    const p = o.position,
      dz = (p.x - cp.x) * f.x + (p.y - cp.y) * f.y + (p.z - cp.z) * f.z,
      on = dz - ci.r <= (ci.fogless ? ffar : far) && cullSeen(p.x, p.z, ci.r);
    if (on !== ci.on) {
      ci.on = on;
      cullSet(o, on);
    }
    if (!on) n++;
  }
  CULL.n = n;
}
// a new level: forget the cached sizes (buildWorld makes all new objects; this only matters for objects reused)
function cullReset() {
  if (world) for (const o of world.children) if (o.userData._cull) delete o.userData._cull;
}

/* ---- static mesh merging ----
   mergeGeos() is a small inline version of BufferGeometryUtils.mergeBufferGeometries (fragments cannot import):
   it bakes each mesh's matrix into a copy of its geometry and joins those that carry the same attributes.
   Chosen over passing BufferGeometryUtils in through src/main.js because it keeps runGame's signature and the
   fragments self-contained; it handles the indexed, non-morphed, single-material meshes the models are built from. */
function mergeGeos(list) {
  // list: [{ g: BufferGeometry, m: Matrix4 }]; every geometry must carry the same attributes (see geoSig)
  const g0 = list[0].g,
    names = Object.keys(g0.attributes);
  let nv = 0,
    ni = 0;
  for (const e of list) {
    nv += e.g.attributes.position.count;
    ni += e.g.index ? e.g.index.count : e.g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry(),
    arrs = {},
    idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
    nm = new THREE.Matrix3(),
    v = new THREE.Vector3();
  for (const k of names) {
    const a = g0.attributes[k],
      T = k === 'position' || k === 'normal' ? Float32Array : a.array.constructor;
    arrs[k] = new T(nv * a.itemSize);
  }
  let vo = 0,
    io = 0;
  for (const e of list) {
    const g = e.g,
      cnt = g.attributes.position.count;
    nm.getNormalMatrix(e.m);
    for (const k of names) {
      const a = g.attributes[k],
        s = a.itemSize,
        dst = arrs[k];
      if (k === 'position' || k === 'normal')
        for (let i = 0; i < cnt; i++) {
          v.fromBufferAttribute(a, i);
          if (k === 'position') v.applyMatrix4(e.m);
          else v.applyMatrix3(nm).normalize();
          dst[(vo + i) * 3] = v.x;
          dst[(vo + i) * 3 + 1] = v.y;
          dst[(vo + i) * 3 + 2] = v.z;
        }
      else if (a.isInterleavedBufferAttribute)
        for (let i = 0; i < cnt; i++)
          for (let j = 0; j < s; j++) dst[(vo + i) * s + j] = a.data.array[i * a.data.stride + a.offset + j];
      else dst.set(a.array.subarray(0, cnt * s), vo * s);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo;
    else for (let i = 0; i < cnt; i++) idx[io++] = vo + i;
    vo += cnt;
  }
  for (const k of names)
    out.setAttribute(k, new THREE.BufferAttribute(arrs[k], g0.attributes[k].itemSize, g0.attributes[k].normalized));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
// attribute layout of a geometry: only geometries with the same layout are merged together
function geoSig(g) {
  let s = g.index ? 'i' : '';
  for (const k of Object.keys(g.attributes).sort()) {
    const a = g.attributes[k];
    s +=
      '|' +
      k +
      a.itemSize +
      (a.normalized ? 'n' : '') +
      (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor.name;
  }
  return s;
}
// the plain leaf meshes under root, grouped by material and attribute layout (only groups of 2+ are returned)
function mergeSets(root, skip) {
  const groups = new Map();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !o.visible) return;
    if (Array.isArray(o.material) || o.geometry.morphAttributes.position) return; // (one material: geometry groups do not split the draw)
    if (o.renderOrder || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    for (let p = o; p && p !== root; p = p.parent) if (!p.visible || (skip && skip.includes(p))) return;
    const key = o.material.id + geoSig(o.geometry);
    (groups.get(key) || groups.set(key, []).get(key)).push(o);
  });
  return [...groups.values()].filter((ms) => ms.length > 1);
}
const _mgM = new THREE.Matrix4();
// Merges the plain leaf meshes under root that share a material into one mesh per material, added to root (their
// transforms relative to root are baked in). Only for objects whose parts never move, hide or change on their own:
// pass such parts (or groups holding them) in `skip`. Returns the number of draw calls saved.
function mergeStatic(root, skip) {
  let saved = 0;
  const sets = mergeSets(root, skip); // (updates the world matrices first)
  _mgM.copy(root.matrixWorld).invert();
  for (const ms of sets) {
    const list = ms.map((o) => ({ g: o.geometry, m: _mgM.clone().multiply(o.matrixWorld) }));
    const mesh = new THREE.Mesh(mergeGeos(list), ms[0].material);
    for (const o of ms) o.parent.remove(o); // the parts were never drawn, so their geometries hold no GPU buffers
    root.add(mesh);
    saved += ms.length - 1;
  }
  return saved;
}
// Rigid skinning for posable models built from groups (goblins, orcs): the leaf meshes that share a material become
// one SkinnedMesh whose vertices each follow the group they hung from (one bone per group, weight 1), so the model
// still poses through the same groups but draws in one call per material. Returns the number of draw calls saved.
function rigidSkin(root, skip) {
  let saved = 0;
  const sets = mergeSets(root, skip); // (updates the world matrices first)
  if (!sets.length) return 0;
  _mgM.copy(root.matrixWorld).invert();
  const bones = [],
    meshes = [];
  for (const ms of sets) for (const o of ms) if (!bones.includes(o.parent)) bones.push(o.parent);
  for (const ms of sets) {
    const geo = mergeGeos(ms.map((o) => ({ g: o.geometry, m: _mgM.clone().multiply(o.matrixWorld) }))),
      n = geo.attributes.position.count,
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4);
    let vo = 0;
    for (const o of ms) {
      const bi = bones.indexOf(o.parent),
        c = o.geometry.attributes.position.count;
      for (let i = 0; i < c; i++) {
        si[(vo + i) * 4] = bi;
        sw[(vo + i) * 4] = 1;
      }
      vo += c;
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius *= 1.6; // limbs swing outside the bind pose
    const mesh = new THREE.SkinnedMesh(geo, ms[0].material);
    mesh.boundingSphere = geo.boundingSphere.clone(); // a SkinnedMesh is frustum-culled by its own sphere (r151+)
    for (const o of ms) o.parent.remove(o);
    root.add(mesh);
    meshes.push(mesh);
    saved += ms.length - 1;
  }
  // one skeleton (one bone texture) for the whole model; clearWorld disposes it
  root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones);
  for (const mesh of meshes) mesh.bind(skel, mesh.matrixWorld);
  return saved;
}
/* ---- level texture cache ----
   The canvas textures of a level look (walls, floor, ceiling and the extra maps their material options carry) take
   40-250 ms to paint. lookTextures() keys them by (look, palette, moss, seed, size) and keeps the most recent sets,
   so retrying a level after death, or going back to the last one, reuses them (no repaint, no re-upload). Desktop keeps
   two sets; small-memory setups keep one. On touch/coarse-pointer devices, at quality Low, or when the adaptive pixel
   ratio has dropped below 0.8, maps of 1024 px and up are halved before upload (a quarter of the memory and upload).
   The painting itself still runs at full size: the looks draw in fixed 1024 px coordinates, and moving them to an
   OffscreenCanvas worker would need every look's helpers and its side-effect textures (kp2Bump, L7.*, LK5.hm)
   to move too, so that is left out. */
const TEXC = { list: [], keep: new Set(), half: new WeakSet() };
const coarsePointer = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
function texLow() {
  return (typeof getSetting === 'function' && getSetting('quality') === 'low') || coarsePointer || PERF.ratio < 0.8;
}
function texHalve(t) {
  const im = t && t.isTexture && t.image;
  if (!im || !(im instanceof HTMLCanvasElement) || im.width < 1024 || TEXC.half.has(t)) return;
  const c = document.createElement('canvas');
  c.width = im.width >> 1;
  c.height = im.height >> 1;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  t.image = c;
  TEXC.half.add(t);
  t.needsUpdate = true;
}
function lookTextures(LK, seed) {
  const low = texLow(),
    th = typeof themeOf === 'function' ? themeOf(li) : { a: li },
    key = [th.a, def.pal.join(), def.moss, seed, low ? 1 : 0].join('|');
  let e = TEXC.list.find((o) => o.key === key);
  if (e) {
    TEXC.list.splice(TEXC.list.indexOf(e), 1);
    TEXC.list.unshift(e);
    return e;
  }
  const wt = LK.wall ? LK.wall(def.pal, def.moss, seed + 1) : brickTex(def.pal, def.moss, seed + 1),
    fl = LK.floor ? LK.floor(def.pal, seed + 2) : floorTexs(def.pal, seed + 2),
    ct = LK.ceil ? LK.ceil(def.pal, seed + 3) : ceilTex(def.pal, seed + 3);
  // the material options are taken now: some looks hand over maps they painted as a side effect of wall()/ceil()
  e = {
    key,
    wt,
    fl,
    ct,
    wm: LK.wallMat ? LK.wallMat(wt) : {},
    fm: LK.floorMat ? LK.floorMat(fl) : {},
    cm: LK.ceilMat ? LK.ceilMat(ct) : {},
    tex: new Set(),
  };
  for (const t of [wt, fl.map, fl.rough, ct, ...Object.values(e.wm), ...Object.values(e.fm), ...Object.values(e.cm)])
    if (t && t.isTexture) e.tex.add(t);
  for (const k in wt) if (wt[k] && wt[k].isTexture) e.tex.add(wt[k]);
  for (const k in fl) if (fl[k] && fl[k].isTexture) e.tex.add(fl[k]);
  if (low) e.tex.forEach(texHalve);
  TEXC.list.unshift(e);
  const max = low ? 1 : 2;
  while (TEXC.list.length > max) {
    const old = TEXC.list.pop();
    old.tex.forEach((t) => !e.tex.has(t) && t.dispose());
  }
  TEXC.keep = new Set();
  for (const o of TEXC.list) o.tex.forEach((t) => TEXC.keep.add(t));
  return e;
}

// Shader warm-up after a level is built: make the persistent effect objects that are otherwise made on first use
// (spell meshes, spark pools) and compile every material in the scene now, hidden and culled ones included, so the
// first spell, hex, trap or far-off monster does not stall a frame mid-level. Programs are cached across levels.
function perfWarm() {
  try {
    if (typeof spaFfInit === 'function') spaFfInit();
    if (typeof spaLbInit === 'function') spaLbInit();
    for (let b = 0; b < 2; b++) if (!SPK[b]) SPK[b] = sparkPool(!!b);
    // stand-ins for effects made fresh each time (hex circle, wormhole motes): same material settings, compiled once
    if (perfWarm.done) return renderer.compile(scene, camera);
    perfWarm.done = true;
    const tmp = new THREE.Group(),
      geo = new THREE.PlaneGeometry(1, 1),
      add = (m, pts) => tmp.add(pts ? new THREE.Points(geo, m) : new THREE.Mesh(geo, m)),
      fx = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
    if (typeof hexTex === 'function') {
      add(new THREE.MeshBasicMaterial(Object.assign({ map: hexTex(), color: HEX_COL }, fx)));
      add(
        new THREE.MeshBasicMaterial(Object.assign({ map: hexWallTex(), color: HEX_COL, side: THREE.DoubleSide }, fx)),
      );
    }
    add(new THREE.PointsMaterial(Object.assign({ size: 0.14, map: fxTex(), vertexColors: true }, fx)), true);
    scene.add(tmp);
    renderer.compile(scene, camera);
    scene.remove(tmp); // (the materials are not disposed: that would release the programs just compiled)
  } catch (e) {
    console.error(e);
  }
}
// test hook (window.__DD_TEST__.perfApi, only with ?test)
function perfTestApi() {
  return {
    camera,
    spawnSparks: (...a) => spawnSparks(...a),
    startHex: (m) => startHex(m),
    // casts with the level, mana and cooldown checks lifted (for measuring, not gameplay)
    castSpell: (id) => {
      if (!Array.isArray(P.spells)) P.spells = [];
      if (!P.spells.includes(id)) P.spells.push(id);
      pl.mana = 999;
      pl.scd[id] = 0;
      return castSpell(id);
    },
    lights: () => ({
      real: LPOOL.length,
      virtual: VLIGHTS.length,
      lit: LPOOL.filter((s) => s.l.intensity > 0).map((s) => s.v.prio),
    }),
    culled: () => CULL.n,
    traps: () => (map && map.traps ? map.traps.map((t) => ({ x: t.x, z: t.z, type: t.type })) : []),
    pl: () => pl,
  };
}
