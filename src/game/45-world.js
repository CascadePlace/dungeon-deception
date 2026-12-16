/* ---------- world state ---------- */
let monsters = [],
  interacts = [],
  props = [],
  sconcesW = [],
  litList = [],
  waves = [],
  drops = [],
  ripples = [],
  dripPts = [],
  items3 = [],
  tweens = [],
  dropPool = [],
  seen = null;
let focus = null,
  modal = null,
  running = false,
  shake = 0,
  mouseHeld = false,
  stats = { kills: 0, secrets: 0, coins0: 0, t0: 0 },
  gateObj = null,
  portalObj = null,
  boss = null,
  endAction = '';
function addI(o) {
  interacts.push(o);
  return o;
}
function wloc(f, lx, lz) {
  const nx = Math.sin(f.yaw),
    nz = Math.cos(f.yaw);
  return [f.x + lx * nz + lz * nx, f.z - lx * nx + lz * nz];
}
function gearLayout(pz) {
  const rs = [20].concat(pz.sizes),
    xs = [0];
  for (let k = 1; k < rs.length; k++) xs.push(xs[k - 1] + rs[k - 1] + rs[k] - 3);
  const span = xs[xs.length - 1] + rs[rs.length - 1] + rs[0];
  return { rs, span, xs: xs.map((x) => x + rs[0] - span / 2) };
}
function tween(obj, key, to, dur, done) {
  tweens.push({ obj, key, from: obj[key], to, t: 0, dur, done });
}
function clearWorld() {
  if (!world) return;
  hexKill();
  spellsClear();
  hitStop = 0;
  KN.list = [];
  if (FX.trail) FX.trail.pts = [];
  scene.remove(world);
  world.traverse((o) => {
    if (o.geometry && !o.isSprite && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); // its bone texture (rigidSkin)
  });
  curTex.forEach((t) => !TEXC.keep.has(t) && t.dispose()); // cached level textures stay (lookTextures)
  curTex = [];
  curGeo.forEach((g) => g.dispose());
  curGeo = [];
  world = null;
  monsters = [];
  interacts = [];
  props = [];
  sconcesW = [];
  litList = [];
  waves = [];
  drops = [];
  ripples = [];
  dripPts = [];
  items3 = [];
  tweens = [];
  dropPool = [];
  boss = null;
}

function buildWorld() {
  world = new THREE.Group();
  scene.add(world);
  const Mp = map,
    GW = Mp.GW,
    GH = Mp.GH,
    gat = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? 9 : Mp.g[y * GW + x]);
  const seed = (runSeed + li * 101) >>> 0;
  const LK = lookOf(),
    LT = lookTextures(LK, seed), // cached per (look, seed): 36-perf.js
    wt = LT.wt,
    fl = LT.fl,
    ct = LT.ct;
  curTex = [wt, fl.map, fl.rough, ct].filter(Boolean);
  const lookT = (m) => {
    for (const k of ['map', 'bumpMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap'])
      if (m[k] && !curTex.includes(m[k])) curTex.push(m[k]);
    return m;
  };
  const wallG = LK.wallGeo ? LK.wallGeo() : boxGeo;
  if (wallG !== boxGeo) curGeo.push(wallG);
  wallMat = lookT(
    new THREE.MeshStandardMaterial(
      Object.assign({ map: wt, bumpMap: wt, bumpScale: 0.045, roughness: 0.93, metalness: 0 }, LT.wm),
    ),
  );
  const wl = [];
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const v = Mp.g[y * GW + x];
      if (
        (v === 1 || v === 9) &&
        DIRS.some(([a, b]) => {
          const n = gat(x + a, y + b);
          return n === 0 || n === 2 || n === 3 || n === 4;
        })
      )
        wl.push([x, y]);
    }
  const im = new THREE.InstancedMesh(wallG, wallMat, wl.length),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  wl.forEach(([x, y], i) => {
    m4.makeTranslation(x * TILE + 2, WH / 2, y * TILE + 2);
    im.setMatrixAt(i, m4);
    const v = 0.8 + R() * 0.32;
    if (LK.tint === false) col.setRGB(1, 1, 1);
    else col.setRGB(v, v * (0.96 + R() * 0.06), v * (0.94 + R() * 0.08));
    im.setColorAt(i, col);
  });
  im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false;
  world.add(im);
  wallLod = null;
  if (wallG !== boxGeo) {
    const far = new THREE.InstancedMesh(boxGeo, wallMat, wl.length);
    far.frustumCulled = false;
    far.count = 0;
    far.instanceColor = im.instanceColor.clone();
    far.instanceColor.needsUpdate = true;
    world.add(far);
    wallLod = {
      near: im,
      far,
      pos: wl.map(([x, y]) => [x * TILE + 2, y * TILE + 2]),
      cols: new Float32Array(im.instanceColor.array),
      t: 0,
    };
    im.count = 0;
    wallLodTick(1);
  }
  // floor: one quad per walkable tile at its height, leaving trap holes open, stairs drawn as steps
  const fp = [],
    fu = [],
    fn = [],
    fi = [];
  const quad = (x0, z0, x1, z1, y) => {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
    const n = fp.length / 3;
    fp.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    fu.push(x0 / 16, z0 / 16, x1 / 16, z0 / 16, x1 / 16, z1 / 16, x0 / 16, z1 / 16);
    fn.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    fi.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x,
        v = Mp.g[i];
      if (v === 1 || v === 9 || Mp.ramps.has(i)) continue;
      const X0 = x * TILE,
        Z0 = y * TILE,
        X1 = X0 + TILE,
        Z1 = Z0 + TILE,
        h = Mp.hgt[i],
        hs = Mp.holes.get(i);
      if (hs && hs.length) {
        const o = hs[0],
          a0 = clamp(o.x0, X0, X1),
          a1 = clamp(o.x1, X0, X1),
          b0 = clamp(o.z0, Z0, Z1),
          b1 = clamp(o.z1, Z0, Z1);
        quad(X0, Z0, a0, Z1, h);
        quad(a1, Z0, X1, Z1, h);
        quad(a0, Z0, a1, b0, h);
        quad(a0, b1, a1, Z1, h);
      } else quad(X0, Z0, X1, Z1, h);
    }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
  fg.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3));
  fg.setIndex(fi);
  const floor = new THREE.Mesh(
    fg,
    lookT(
      new THREE.MeshStandardMaterial(
        Object.assign(
          { map: fl.map, roughnessMap: fl.rough, bumpMap: fl.map, bumpScale: 0.03, roughness: 1, metalness: 0.05 },
          LT.fm,
        ),
      ),
    ),
  );
  floor.userData.noLift = 1;
  world.add(floor);
  if (Mp.ramps.size) {
    const stMs = [mc(hexOf(def.pal, 0.95)), mc(hexOf(def.pal, 0.8))],
      N = 7,
      steps = new THREE.Group(); // every step of every stair, merged below into one mesh per material
    steps.userData.noLift = 1;
    for (const [i, r] of Mp.ramps) {
      const tx = i % GW,
        ty = (i - tx) / GW,
        cx = tx * TILE + 2,
        cz = ty * TILE + 2,
        lo = Math.min(r.h0, r.h1);
      for (let k = 0; k < N; k++) {
        const t0 = k / N,
          t1 = (k + 1) / N,
          top = Math.max(r.h0 + (r.h1 - r.h0) * t0, r.h0 + (r.h1 - r.h0) * t1),
          hh = top - lo + 0.04,
          tm = (t0 + t1) / 2 - 0.5,
          len = TILE / N;
        const s = bx(r.ax ? len : TILE, hh, r.ax ? TILE : len, stMs[k % 2]);
        s.position.set(cx + r.ax * tm * TILE, lo - 0.04 + hh / 2, cz + r.ay * tm * TILE);
        steps.add(s);
      }
    }
    mergeStatic(steps);
    world.add(steps);
  }
  ct.repeat.set(GW / 2, GH / 2);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(GW * TILE, GH * TILE),
    lookT(new THREE.MeshStandardMaterial(Object.assign({ map: ct, roughness: 1 }, LT.cm))),
  );
  ceil.rotation.x = PI / 2;
  ceil.position.set((GW * TILE) / 2, WH, (GH * TILE) / 2);
  ceil.userData.noLift = 1;
  world.add(ceil);
  // secret rooms
  const doorMat = wallMat.clone();
  doorMat.color.setRGB(0.93, 0.9, 0.88);
  for (const s of Mp.secrets) {
    const [dx, dy] = s.door,
      nx = -s.dir[0],
      nz = -s.dir[1];
    const mesh = new THREE.Mesh(wallG, doorMat);
    mesh.position.set(dx * TILE + 2, WH / 2, dy * TILE + 2);
    world.add(mesh);
    s.mesh = mesh;
    const fx = dx * TILE + 2 + nx * 2.05,
      fz = dy * TILE + 2 + nz * 2.05,
      yaw = Math.atan2(nx, nz);
    if (s.type === 'brick') {
      const br = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.42, 0.14),
        mc(hexOf(def.pal, 1.32), { flatShading: false }),
      );
      br.position.set(nx * 2.03, 1.25 - WH / 2, nz * 2.03);
      br.rotation.y = yaw;
      mesh.add(br);
      addI({
        x: fx,
        z: fz,
        r: 1.7,
        label: () => 'Press upon the loose brick',
        act() {
          this.off = true;
          SFX.lever();
          tween(br.position, 'x', br.position.x - nx * 0.12, 0.3);
          tween(br.position, 'z', br.position.z - nz * 0.12, 0.3);
          setTimeout(() => openSecret(s), 380);
        },
      });
    } else if (s.type === 'riddle') {
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.85, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x9a9080, roughness: 0.8, emissive: 0x221830, emissiveMap: runeTexP }),
      );
      tab.position.set(nx * 2.04, 1.65 - WH / 2, nz * 2.04);
      tab.rotation.y = yaw;
      mesh.add(tab);
      addI({
        x: fx,
        z: fz,
        r: 2.4,
        label: () => ddRiddleLabel(s, 'Read the graven tablet'),
        act() {
          const me = this;
          openRiddle(
            'A graven tablet asketh',
            () => {
              me.off = true;
              openSecret(s);
            },
            s,
          );
        },
      });
    } else if (s.type === 'illusion') {
      ddIllusionAdd(s, mesh);
    } else {
      const f = s.lever,
        lv = makeLever(0xc8a060);
      lv.g.position.set(f.x, 1.3, f.z);
      lv.g.rotation.y = f.yaw;
      world.add(lv.g);
      addI({
        x: f.x,
        z: f.z,
        r: 2.2,
        label: () => 'Pull yon old lever',
        act() {
          this.off = true;
          SFX.lever();
          tween(lv.piv.rotation, 'x', PI - 0.55, 0.4, () => openSecret(s));
        },
      });
    }
    const [cx, cy] = s.center,
      chx = cx * TILE + 2,
      chz = cy * TILE + 2,
      chest = makeChest();
    chest.g.position.set(chx, 0, chz);
    chest.g.rotation.y = Math.atan2(nx, nz);
    world.add(chest.g);
    props.push({ x: chx, z: chz, r: 0.55 });
    const ci = addI({
      x: chx,
      z: chz,
      r: 2.1,
      label: () => 'Open the coffer',
      act() {
        if (s.mimic && mimicSpring(s, this)) return;
        this.off = true;
        s.opened = true; // checkpoints keep the lid open (74-checkpoints.js)
        chest.gl.visible = false;
        tween(chest.lid.rotation, 'x', -1.2, 0.5);
        SFX.lever();
        openLoot('A hidden coffer', s.loot, () => (this.off = false));
      },
    });
    s.chest = chest;
    if (s.mimic) mimicAdd(s, ci, chest.g, 'coffer', chest);
    const sk = makeSkeleton();
    const ox = s.dir[0] * 1.3 + (s.dir[1] ? 1.2 : 0),
      oz = s.dir[1] * 1.3 + (s.dir[0] ? 1.2 : 0);
    sk.position.set(chx + ox, 0, chz + oz);
    sk.rotation.y = Math.atan2(-s.dir[0], -s.dir[1]);
    world.add(sk);
  }
  // gate + portal + boss
  gateObj = makeGate(Mp.puzzles.length);
  gateObj.g.position.set(Mp.gate[0] * TILE + 2, 0, Mp.gate[1] * TILE + 2);
  world.add(gateObj.g);
  addI({
    x: Mp.gate[0] * TILE,
    z: Mp.gate[1] * TILE + 2,
    r: 2.8,
    label: () => `Iron gate: ${solvedN()}/${Mp.puzzles.length} seals lit`,
    act() {
      if (Mp.g[Mp.gate[1] * GW + Mp.gate[0]] !== 0)
        toast(
          `The gate budgeth not. Solve thou ${Mp.puzzles.length - solvedN()} more puzzle${Mp.puzzles.length - solvedN() === 1 ? '' : 's'} to kindle its seals.`,
        );
    },
  });
  portalObj = makePortal();
  portalObj.g.position.set(Mp.portal.x, 1.75, Mp.portal.z);
  portalObj.g.rotation.y = -PI / 2;
  world.add(portalObj.g);
  portalL.intensity = 0;
  portalL.position.set(Mp.portal.x - 1.2, 1.8, Mp.portal.z);
  // puzzles
  for (const pz of Mp.puzzles) {
    const c = pz.cell,
      cx = c.tx * TILE + 2,
      cz = c.ty * TILE + 2;
    if (pz.type === 'levers') {
      pz.levers.forEach((L) => {
        const lv = makeLever(GEMC[L.gem], typeof GEM_SHAPE !== 'undefined' && GEM_SHAPE[L.gem]);
        lv.g.position.set(L.f.x, 1.3, L.f.z);
        lv.g.rotation.y = L.f.yaw;
        world.add(lv.g);
        L.obj = lv;
        addI({
          x: L.f.x,
          z: L.f.z,
          r: 2.3,
          label: () =>
            `Pull the ${L.gem} ${typeof GEM_GLYPH !== 'undefined' ? GEM_GLYPH[L.gem] + ' ' : ''}lever (${GEMP[L.gem]}): it is ${L.down ? 'down' : 'up'}`,
          act() {
            if (pz.solved) {
              toast('The levers are held fast.');
              return;
            }
            L.down = !L.down;
            SFX.lever();
            tween(lv.piv.rotation, 'x', L.down ? PI - 0.55 : 0.55, 0.3, () => checkLevers(pz));
          },
        });
      });
    } else if (pz.type === 'relics') {
      const f = pz.f,
        g = makeShrine(pz.ids.length);
      g.position.set(f.x, 0, f.z);
      g.rotation.y = f.yaw;
      world.add(g);
      pz.obj = g;
      [-0.55, 0.55].forEach((lx) => {
        const [x, z] = wloc(f, lx, 0.4);
        props.push({ x, z, r: 0.5 });
      });
      const [ix, iz] = wloc(f, 0, 1.0);
      pz.it = addI({
        x: ix,
        z: iz,
        r: 2.4,
        label: () => `Approach the shrine of relics (${Object.keys(pz.held).length}/${pz.ids.length} found)`,
        act() {
          if (!pz.solved) openRelics(pz);
        },
      });
    } else if (pz.type === 'mosaic') {
      const f = pz.f,
        g = new THREE.Group();
      g.position.set(f.x, 0, f.z);
      g.rotation.y = f.yaw;
      world.add(g);
      pz.obj = g;
      g.add(put(bx(1.95, 1.35, 0.08, mc(0x5a3e22)), 0, 1.7, 0.04));
      const tex = muralTex(pz, false);
      pz.mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.12,
        roughness: 0.9,
      });
      g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.17), pz.mat), 0, 1.7, 0.085));
      const [ix, iz] = wloc(f, 0, 1.0);
      pz.it = addI({
        x: ix,
        z: iz,
        r: 2.4,
        label: () => 'Mend the shattered mosaic',
        act() {
          if (!pz.solved) openMosaic(pz);
        },
      });
    } else if (pz.type === 'gears') {
      const f = pz.f,
        L = gearLayout(pz),
        g = new THREE.Group();
      g.position.set(f.x, 0, f.z);
      g.rotation.y = f.yaw;
      world.add(g);
      pz.obj = g;
      pz.L = L;
      g.add(put(bx(L.span / 100 + 0.45, 1.15, 0.08, mc(0x3a3028, { metalness: 0.3 })), 0, 1.6, 0.04));
      L.xs.forEach((x) =>
        g.add(put(cyl(0.03, 0.03, 0.14, mc(0x8a8a90, { metalness: 0.7 }), 8), x / 100, 1.6, 0.12, PI / 2)),
      );
      const cr = makeGear3D(0.2, 0x8a8a90);
      cr.position.set(L.xs[0] / 100, 1.6, 0.14);
      cr.add(put(bx(0.04, 0.2, 0.04, mc(0x4a2e18)), 0, 0.14, 0.06));
      cr.add(put(cyl(0.035, 0.035, 0.14, mc(0x4a2e18)), 0, 0.24, 0.13, PI / 2));
      g.add(cr);
      pz.crank = cr;
      const [ix, iz] = wloc(f, 0, 1.0);
      pz.it = addI({
        x: ix,
        z: iz,
        r: 2.4,
        label: () => 'Mend the geared contraption',
        act() {
          if (!pz.solved) openGears(pz);
        },
      });
    } else {
      const alt = makeAltar(pz.type === 'riddle' ? runeTexP : runeTexC);
      alt.position.set(cx, 0, cz);
      world.add(alt);
      props.push({ x: cx, z: cz, r: 0.5 });
      pz.alt = alt;
      pz.it = addI({
        x: cx,
        z: cz,
        r: 2.4,
        label: () => (pz.type === 'riddle' ? ddRiddleLabel(pz, 'Read the altar of riddles') : altarLabel(pz)),
        act() {
          if (pz.solved) return;
          if (pz.type === 'riddle') openRiddle('The altar whispereth a riddle', () => solvePuzzle(pz), pz);
          else openAltar(pz);
        },
      });
    }
  }
  // skeletons
  for (const s of Mp.skeletons) {
    const g = makeSkeleton();
    g.position.set(s.x - Math.sin(s.yaw) * 0.15, 0, s.z - Math.cos(s.yaw) * 0.15);
    g.rotation.y = s.yaw;
    world.add(g);
    const bi = addI({
      x: s.x,
      z: s.z,
      r: 2.1,
      label: () => 'Search the bones',
      act() {
        if (s.mimic && mimicSpring(s, this)) return;
        this.off = true;
        s.looted = true;
        openLoot('Remains of a fallen wayfarer', s.loot, () => {
          this.off = false;
          s.looted = false;
        });
      },
    });
    if (s.mimic) mimicAdd(s, bi, g, 'bones');
  }
  for (const o of Mp.items) addGroundItem(o.it, o.x, o.z);
  // sconces
  for (const f of Mp.sconces) {
    const sc = makeSconce(f.lit);
    sc.g.position.set(f.x, 2.15, f.z);
    sc.g.rotation.y = f.yaw;
    world.add(sc.g);
    const o = {
      x: f.x,
      z: f.z,
      lx: f.lx,
      lz: f.lz,
      ly: floorAt(f.lx, f.lz) + 2.45,
      lit: f.lit,
      flame: sc.flame,
      stick: sc.stick,
      ph: Math.random() * 10,
      d2: 0,
    };
    sconcesW.push(o);
    if (f.lit)
      o.it = addI({
        x: f.x,
        z: f.z,
        r: 2.2,
        label: () => 'Take up the burning torch',
        act() {
          this.off = true;
          o.lit = false;
          o.flame.visible = false;
          o.stick.visible = false;
          litList = sconcesW.filter((s) => s.lit);
          P.torches++;
          SFX.pick();
          if (!pl.torchLit) {
            P.torches--;
            pl.fuel = TORCH_FUEL;
            pl.torchLit = true;
            toast('Thou takest the torch from the wall and holdest it high.');
          } else toast('Thou takest the torch. Torches: ' + P.torches);
        },
      });
  }
  litList = sconcesW.filter((s) => s.lit);
  // drips, stalactites, puddles
  const stM = mc(hexOf(def.pal, 0.55)),
    pudM = new THREE.MeshStandardMaterial({
      color: 0x080a0e,
      roughness: 0.04,
      metalness: 0.4,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
  const dripG = new THREE.Group(); // stalactites and puddles, merged below into one mesh each
  dripG.userData.noLift = 1;
  for (const d of Mp.drips) {
    dripPts.push({ x: d.x, z: d.z, t: d.t, fy: floorAt(d.x, d.z) });
    dripG.add(put(cone(0.07, 0.34, stM, 5), d.x, WH - 0.17, d.z, PI));
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.4 + R() * 0.5, 18), pudM);
    p.rotation.x = -PI / 2;
    p.position.set(d.x, 0.012 + floorAt(d.x, d.z), d.z);
    dripG.add(p);
  }
  mergeStatic(dripG);
  world.add(dripG);
  // monsters
  const ros =
    typeof rollRoster === 'function' ? rollRoster(li, def, Mp.mons, mulberry((runSeed * 31 + li * 7919) ^ 0xe11e)) : [];
  Mp.mons.forEach((m, i) => spawnMonster(m.kind, m.x, m.z, ros[i] || {}));
  boss = spawnMonster(def.boss.k, Mp.bossHome.x, Mp.bossHome.z, { boss: def.boss });
  boss.yaw = -PI / 2;
  spawnGuards();
  // level modules: booby traps and themed decor
  if (typeof buildTraps === 'function') {
    try {
      buildTraps();
    } catch (e) {
      console.error(e);
    }
  }
  if (typeof buildDecor === 'function') {
    try {
      buildDecor();
    } catch (e) {
      console.error(e);
    }
  }
  // lift everything onto raised floors (objects are built relative to a floor at y=0)
  if (Mp.ramps.size || Mp.hgt.some((v) => v))
    for (const o of world.children) {
      if (o.userData.noLift) continue;
      const h = floorAt(o.position.x, o.position.z);
      if (h) o.position.y += h;
    }
  seen = new Uint8Array(GW * GH);
  perfWarm();
}

function addGroundItem(it, x, z) {
  const g = makeItemModel(it);
  g.position.set(x, 0, z);
  world.add(g);
  const o = { it, g, ph: Math.random() * 6, by: floorAt(x, z) };
  items3.push(o);
  addI({
    x,
    z,
    r: 1.9,
    label: () => 'Take up: ' + itemLabel(it),
    act() {
      this.off = true;
      world.remove(g);
      items3.splice(items3.indexOf(o), 1);
      grant(it);
    },
  });
  return o;
}
