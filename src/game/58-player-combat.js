/* ---------- player combat ---------- */
function tryAttack(id, silent) {
  if (!P.learned.includes(id)) id = 'thrust';
  const A = ATT[id],
    W = WEAP[P.equip.weapon];
  if (pl.animT > 0) return;
  if ((pl.cd[id] || 0) > 0) {
    if (!silent) toast(A.n + ' doth recover…');
    return;
  }
  if (A.leap && !pl.onGround) return;
  let tgt = null,
    td = 1e9;
  for (const m of monsters) {
    if (m.dead || m.fallT != null) continue;
    const dx = m.x - pl.pos.x,
      dz = m.z - pl.pos.z,
      d = Math.hypot(dx, dz);
    if (
      d < W.reach + 1.4 + m.r &&
      d < td &&
      Math.abs(angDiff(Math.atan2(dx, dz), pl.yaw)) < 1.35 &&
      los(pl.pos.x, pl.pos.z, m.x, m.z)
    ) {
      tgt = m;
      td = d;
    }
  }
  if (tgt) pl.yaw = Math.atan2(tgt.x - pl.pos.x, tgt.z - pl.pos.z);
  pl.cd[id] = A.cd / W.spd;
  pl.anim = A.anim;
  pl.animDur = pl.animT = A.dur / W.spd;
  pl.hitQ = A.hits.map((t) => ({ t: t / W.spd, a: id }));
  if (A.dash) pl.dashT = 0.2;
  if (A.leap) {
    pl.vy = 7.2;
    pl.onGround = false;
  }
  SFX.swing();
}
function resolveHit(a) {
  const A = ATT[a],
    W = WEAP[P.equip.weapon],
    reach = A.rad || W.reach * (A.reach || 1);
  if (a === 'sky') {
    SFX.slam();
    shake = 0.5;
    spawnWave(pl.pos.x, pl.pos.z, A.rad, 0, 0xffd27a);
  }
  let hits = [];
  for (const m of monsters) {
    if (m.dead || m.fallT != null) continue;
    const dx = m.x - pl.pos.x,
      dz = m.z - pl.pos.z,
      d = Math.hypot(dx, dz);
    if (d > reach + m.r) continue;
    const ang = Math.abs(angDiff(Math.atan2(dx, dz), pl.yaw));
    if (ang > A.arc && d > m.r + 0.5) continue;
    if (!los(pl.pos.x, pl.pos.z, m.x, m.z)) continue;
    hits.push([d, m]);
  }
  hits.sort((p, q) => p[0] - q[0]);
  if (!A.multi) hits = hits.slice(0, 1);
  for (const h of hits) {
    const m = h[1];
    let dmg = W.dmg * A.mult * STANCE[P.stance].deal * (0.88 + Math.random() * 0.24);
    const crit = Math.random() < 0.1;
    if (crit) dmg *= 1.75;
    hurtMonster(m, dmg, crit, A.mult >= 1.8);
    if (W.fire && pl.torchLit && (m.kind === 'goblin' || m.kind === 'orc') && !m.dead) ignite(m);
  }
}
// damage flash: an edge vignette capped at 0.45 opacity and at most two flashes a second (photosensitivity)
let hurtFlashT = -1e9;
function flashHurt(k) {
  const now = performance.now();
  if (now - hurtFlashT < 500) return;
  hurtFlashT = now;
  const h = $('hurt');
  h.style.transition = 'none';
  h.style.opacity = Math.min(0.45, 0.45 * (k || 1));
  requestAnimationFrame(() => {
    h.style.transition = 'opacity .5s';
    h.style.opacity = 0;
  });
}
// cause: what to name on the death recap when src (a monster) is null, e.g. 'A spike trap'
function hurtPlayer(dmg, src, cause) {
  if (P.hp <= 0 || pl.invT > 0 || modal === 'endc') return false;
  if (pl.parryT > 0) {
    pl.parryT = 0;
    SFX.parry();
    popup('Parried', pl.pos.x, 2, pl.pos.z, 'good');
    spawnSparks(
      pl.pos.x + Math.sin(pl.yaw) * 0.6,
      pl.pos.y + 1.3,
      pl.pos.z + Math.cos(pl.yaw) * 0.6,
      14,
      0xfff0c0,
      4.5,
    );
    addHitStop(0.1);
    if (src) {
      src.stunT = 1.6;
      src.windT = 0;
      src.charging = 0;
      src.flinchT = 0.25;
    }
    return false;
  }
  const st = STANCE[P.stance];
  if (st.dodge && Math.random() < st.dodge) {
    popup('Evaded', pl.pos.x, 2, pl.pos.z, 'good');
    return false;
  }
  dmg = spellsHurtFilter(dmg, src);
  if (!(dmg > 0)) return false;
  const d = dmg * st.take * (30 / (30 + armor())) * (pl.ironT > 0 ? 0.4 : 1) * (0.9 + Math.random() * 0.2);
  P.hp -= d;
  SFX.hurt();
  shake = Math.max(shake, 0.25);
  flashHurt(1);
  popup('-' + Math.round(d), pl.pos.x, 2, pl.pos.z, 'bad');
  pl.invT = 0.25;
  addHitStop(0.05);
  pl.flinchT = 0.22;
  if (src) {
    const kx = pl.pos.x - src.x,
      kz = pl.pos.z - src.z,
      kd = Math.hypot(kx, kz) || 1;
    pl.kbT = 0.12;
    pl.kb = [(kx / kd) * 4, (kz / kd) * 4];
    spawnSparks(pl.pos.x - (kx / kd) * 0.3, pl.pos.y + 1.2, pl.pos.z - (kz / kd) * 0.3, 5, 0x5a0a06, 2.2, true, [
      kx / kd,
      kz / kd,
    ]);
  }
  if (P.hp <= 0) {
    P.hp = 0;
    die(cause || (src && src.name) || null);
  }
  return true;
}
function pitFall(h) {
  const kind = (h && h.kind) || 'lava',
    dmg = (kind === 'lava' ? 16 : 10) + li * 3;
  P.hp -= dmg;
  SFX.hurt();
  shake = Math.max(shake, 0.5);
  flashHurt(1);
  let tip = '';
  if (typeof trapsOnFall === 'function') {
    try {
      tip = trapsOnFall(h) || '';
    } catch (e) {
      console.error(e);
    }
  }
  if (HEX.c) hexEnd('fizzle');
  if (P.hp <= 0) {
    P.hp = 0;
    die(kind === 'lava' ? 'A fall into lava' : 'A fall into a chasm');
    return;
  }
  toast(
    (kind === 'lava'
      ? `Thou plungest into the lava and scramblest forth, grievously burned! (-${dmg})`
      : `Thou tumblest into the chasm and clawest thy way back up. (-${dmg})`) + (tip ? ' ' + tip : ''),
    'bad',
  );
  const s = pl.safe || map.start;
  pl.pos.set(s.x, floorAt(s.x, s.z), s.z);
  pl.vy = 0;
  pl.onGround = true;
  pl.kbT = 0;
  pl.dashT = 0;
  pl.invT = 1.2;
  camInit = false;
}
function heal(n, quiet) {
  const b = P.hp;
  P.hp = Math.min(maxHp(), P.hp + n);
  if (!quiet && P.hp > b) popup('+' + Math.round(P.hp - b), pl.pos.x, 2, pl.pos.z, 'good');
}
function gainXp(n) {
  P.xp += n;
  let up = false;
  while (P.xp >= xpNeed(P.lvl)) {
    P.xp -= xpNeed(P.lvl);
    P.lvl++;
    up = true;
  }
  if (up) {
    P.hp = maxHp();
    SFX.level();
    toast(`Thou hast reached level ${P.lvl}! Thy vigour is restored and groweth.`, 'gold');
    checkUnlocks();
    spellsLevelUp();
  }
}
function learn(kind, id) {
  if (kind === 'a' && !P.learned.includes(id)) {
    P.learned.push(id);
    toast(
      `Thou hast learnt a new attack: ${ATT[id].n}. Press ${ATT_ORDER.indexOf(id) + 1} or choose it from thy satchel.`,
      'gold',
    );
    return true;
  }
  if (kind === 't' && !P.techs.includes(id)) {
    P.techs.push(id);
    toast(`Thou hast learnt a new defence: ${TECH[id].n} (${TECH[id].key}).`, 'gold');
    return true;
  }
  if (kind === 's' && !P.stances.includes(id)) {
    P.stances.push(id);
    toast(`Thou hast learnt a new stance: ${STANCE[id].n}.`, 'gold');
    return true;
  }
  return false;
}
function allSkills() {
  const a = [];
  ATT_ORDER.forEach((id) => a.push(['a', id, ATT[id].lv]));
  Object.keys(TECH).forEach((id) => a.push(['t', id, TECH[id].lv]));
  Object.keys(STANCE).forEach((id) => a.push(['s', id, STANCE[id].lv]));
  return a.sort((p, q) => p[2] - q[2]);
}
function checkUnlocks() {
  allSkills().forEach(([k, id, lv]) => {
    if (lv <= P.lvl) learn(k, id);
  });
  rebuildBar();
}
function learnScroll() {
  const nxt = allSkills().find(([k, id]) => !(k === 'a' ? P.learned : k === 't' ? P.techs : P.stances).includes(id));
  if (nxt) {
    toast('The scroll’s ancient words sink deep into thy mind…', 'gold');
    learn(nxt[0], nxt[1]);
    rebuildBar();
  } else {
    P.coins += 60;
    toast('Thou knowest every art already. The scroll fetcheth 60 gold.');
  }
}
function useTech(id) {
  if (!P.techs.includes(id)) return;
  if (pl.anim === 'drink' && pl.animT > 0) return;
  if ((pl.tcd[id] || 0) > 0) {
    toast(TECH[id].n + ' is not yet ready.');
    return;
  }
  pl.tcd[id] = TECH[id].cd;
  if (id === 'parry') {
    pl.parryT = 1.0;
    pl.anim = 'parry';
    pl.animT = pl.animDur = 0.35;
    SFX.parry();
  }
  if (id === 'mend') {
    pl.mendT = 5;
    SFX.solve();
    toast('Elven Mend: thy wounds begin to close.');
  }
  if (id === 'iron') {
    pl.ironT = 8;
    SFX.slam();
    toast('Iron Skin! Blows glance off thee.');
  }
}
function drink(kind) {
  if (!kind) kind = P.potions.minor > 0 ? 'minor' : 'greater';
  if (!P.potions[kind]) {
    toast('Thou hast no health potions.');
    return;
  }
  if (P.hp >= maxHp()) {
    toast('Thou art already hale and whole.');
    return;
  }
  if (pl.anim === 'drink' && pl.animT > 0) return;
  P.potions[kind]--;
  pl.hitQ = [];
  pl.anim = 'drink';
  pl.animT = pl.animDur = 1.15;
  pl.drinkKind = kind;
  pl.drinkDone = false;
  elfPot.userData.glass.color.setHex(kind === 'greater' ? 0x6a1aff : 0xd0201a);
  SFX.pick();
}
function toggleTorch() {
  if (pl.torchLit) {
    pl.torchLit = false;
    toast('Thou snuffest out thy torch.');
    return;
  }
  if (pl.fuel <= 0) {
    if (P.torches <= 0) {
      toast('Thou hast no torches. Take one from a wall sconce, or plunder one from the dead.');
      return;
    }
    P.torches--;
    pl.fuel = TORCH_FUEL;
  }
  pl.torchLit = true;
  SFX.crackle(1);
  toast('The torch is kindled.');
}
function grant(it) {
  switch (it.k) {
    case 'coins':
      P.coins += it.a;
      SFX.coin();
      toast(`+${it.a} gold`, 'gold');
      break;
    case 'potion':
      P.potions[it.id] = (P.potions[it.id] || 0) + (it.a || 1);
      SFX.pick();
      toast('Thou foundest a ' + potName(it.id));
      break;
    case 'torch':
      P.torches += it.a || 1;
      SFX.pick();
      toast(
        `+${it.a || 1} torch${(it.a || 1) > 1 ? 'es' : ''}` +
          (def.dark && !pl.torchLit ? ' — press T to kindle one.' : ''),
      );
      break;
    case 'weapon': {
      const w = WEAP[it.id];
      if (P.weapons.includes(it.id)) {
        const v = 12 * w.tier + 8;
        P.coins += v;
        SFX.coin();
        toast(`A spare ${w.n}, sold for scrap at ${v} gold.`);
        break;
      }
      P.weapons.push(it.id);
      SFX.pick();
      const cur = WEAP[P.equip.weapon];
      if (!wieldsTorch() && w.dmg * w.spd > cur.dmg * cur.spd) {
        P.equip.weapon = it.id;
        applyLook();
        toast(`Thou now wieldest the ${w.n} (${w.dmg} damage).`, 'gold');
      } else toast(`The ${w.n} is stowed. Take it up from thy satchel.`);
      break;
    }
    case 'gear': {
      const g = GEAR[it.id];
      if (P.gear.includes(it.id)) {
        const v = 10 * g.tier + 6;
        P.coins += v;
        SFX.coin();
        toast(`A spare ${g.n}, sold for ${v} gold.`);
        break;
      }
      P.gear.push(it.id);
      SFX.pick();
      const cur = P.equip[g.s];
      if (!cur || GEAR[cur].ar < g.ar) {
        P.equip[g.s] = it.id;
        applyLook();
        toast(`Thou donnest the ${g.n} (+${g.ar} armour).`, 'gold');
      } else toast(`The ${g.n} is stowed. Change thy garb from thy satchel.`);
      break;
    }
    case 'relic': {
      const pz = map.puzzles[it.pz];
      pz.held[it.id] = true;
      SFX.pick();
      const n = Object.keys(pz.held).length;
      toast(
        `Thou hast found the ${RELICS[it.id].n}! Shrine relics: ${n}/${pz.ids.length}.` +
          (n === pz.ids.length ? ' Bear them unto the shrine.' : ''),
        'gold',
      );
      break;
    }
    default:
      learnScroll();
  }
}
