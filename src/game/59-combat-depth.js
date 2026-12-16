/* ---------- combat depth: weapon classes in play, affix effects, combos, perfect parry, stances, gear choices, talents ---------- */
TECH.parry.desc =
  'Turns aside the next blow within 0.6s and staggers the attacker. Parry in the first 0.2s for a perfect parry: a guaranteed critical riposte.';
TECH.parry.cd = 5;
/* ---- owned items: affixes are stored per item id (spare copies of an id are never kept), so old saves load as "no affixes" ---- */
const getAff = (id) => (P && P.aff && Array.isArray(P.aff[id]) ? P.aff[id] : []);
function setAff(id, af) {
  if (!P.aff) P.aff = {};
  P.aff[id] = affList(af).slice();
}
function equippedItem(slot) {
  if (slot === 'weapon') {
    let id = P.equip.weapon;
    if (id === 'flame_torch') id = P.prevWeapon && P.weapons.includes(P.prevWeapon) ? P.prevWeapon : bestWeapon();
    return { k: 'weapon', id, af: getAff(id) };
  }
  const id = P.equip[slot];
  return id ? { k: 'gear', id, af: getAff(id) } : null;
}
const wAff = () => getAff(P.equip.weapon);
/* sum of one affix stat over the wielded weapon and worn garb */
function affixSum(key) {
  if (!P || !P.equip) return 0;
  let s = 0;
  for (const id of [P.equip.weapon, ...SLOTS.map((k) => P.equip[k])])
    if (id) for (const a of getAff(id)) s += AFFIX[a][key] || 0;
  return s;
}
function affixArmor() {
  if (!P || !P.equip) return 0;
  let s = 0;
  for (const k of SLOTS) {
    const id = P.equip[k];
    if (id && getAff(id).includes('warding')) s += wardAr(GEAR[id].tier);
  }
  return s;
}
const trapDmgMul = () => 1 - Math.min(0.5, affixSum('trap'));
const talent = (id) => (P && P.tal && P.tal[id]) || 0;
const stanceVal = (key) => stanceStat(STANCE[P.stance], key, talent('discipline'), talent('footing'));
function attackCd(id) {
  const W = WEAP[P.equip.weapon];
  return (ATT[id].cd / W.spd) * cdMul(W, wAff(), talent('quick'));
}
/* ---- game clock for combos (pauses with the game, slows with hit-stop) ---- */
const CMB = { gt: 0, c: { n: 0, last: null, t: -99 }, shownN: 0 };
function combatTick(dt) {
  CMB.gt += dt;
  if (CMB.c.n > 0 && CMB.gt - CMB.c.t > COMBO_IDLE) comboReset();
}
function comboHit(a) {
  const before = CMB.c.n;
  CMB.c = comboNext(CMB.c, a, CMB.gt);
  if (CMB.c.n > before) popup('Combo x' + CMB.c.n, pl.pos.x, 2.4, pl.pos.z, 'crit');
  if (CMB.c.n > before && typeof emitGame === 'function') emitGame('combo', { n: CMB.c.n });
}
function comboReset() {
  CMB.c = { n: 0, last: null, t: -99 };
}
/* ---- one blow against one foe ---- */
function playerStrike(m, A, mul, forceCrit) {
  const W = WEAP[P.equip.weapon],
    C = classOf(W),
    af = wAff();
  const crit = forceCrit || Math.random() < critChance(W, af);
  const dmg =
    hitDamage({ weapon: W, att: A, stance: stanceVal('deal'), combo: CMB.c.n, focus: talent('focus'), crit }) *
    (mul || 1) *
    (typeof sharpMul === 'function' ? sharpMul() : 1) *
    (0.88 + Math.random() * 0.24);
  hurtMonster(m, dmg, crit, A.mult >= 1.8);
  if (C.kb && !m.boss) {
    m.kbx = (m.kbx || 0) * C.kb;
    m.kbz = (m.kbz || 0) * C.kb;
  }
  if (C.bleed && !m.dead) applyBleed(m, dmg * C.bleed, C.bleedT);
  const fireable = m.kind === 'goblin' || m.kind === 'orc';
  if (W.fire && pl.torchLit && fireable && !m.dead) ignite(m);
  else if (!m.dead && fireable && affixSum('ignite') > 0 && Math.random() < affixSum('ignite')) ignite(m);
  const leech = affixSum('leech');
  if (leech > 0 && P.hp > 0) heal(Math.max(1, dmg * leech));
  return dmg;
}
/* spear: the next foe behind the first, roughly in line */
function spearPierce(first, d0, reach) {
  let best = null,
    bd = 1e9;
  for (const m of monsters) {
    if (m === first || m.dead || m.fallT != null) continue;
    const dx = m.x - pl.pos.x,
      dz = m.z - pl.pos.z,
      d = Math.hypot(dx, dz);
    if (d <= d0 || d > reach * 1.25 + m.r || d >= bd) continue;
    if (Math.abs(angDiff(Math.atan2(dx, dz), pl.yaw)) > 0.4) continue;
    if (!los(pl.pos.x, pl.pos.z, m.x, m.z)) continue;
    best = m;
    bd = d;
  }
  return best;
}
/* axe: bleeding, ticking like burning (every 0.5s) */
function applyBleed(m, total, dur) {
  const dps = total / dur;
  m.bleedDps = m.bleedT > 0 ? Math.max(m.bleedDps || 0, dps) : dps;
  if (!(m.bleedT > 0)) m.bleedTick = 0.5;
  m.bleedT = dur;
}
function bleedTick(m, dt) {
  m.bleedT -= dt;
  m.bleedTick -= dt;
  if (Math.random() < dt * 5)
    spawnSparks(m.x, floorAt(m.x, m.z) + (0.5 + Math.random() * 0.6) * m.sc, m.z, 1, 0x7a0a10, 1, true);
  if (m.bleedTick <= 0) {
    m.bleedTick = 0.5;
    const d = m.bleedDps * 0.5;
    m.hp -= d;
    m.hurtT = 3;
    popup(Math.round(d), m.x, 1.5 * m.sc + 0.2, m.z, 'bleed');
    if (m.hp <= 0) {
      m.bleedT = 0;
      killMonster(m);
      return;
    }
  }
  if (m.bleedT <= 0) m.bleedT = 0;
}
/* perfect parry: a guaranteed critical riposte, a bright blue-white burst and a ringing chime */
function perfectParry(src) {
  popup('Perfect parry!', pl.pos.x, 2.2, pl.pos.z, 'perfect');
  if (typeof emitGame === 'function') emitGame('parry');
  try {
    tone(2600, 0.4, 'triangle', 0.1, 1300);
    tone(3520, 0.3, 'sine', 0.06, 0, 0.05);
  } catch (e) {}
  const fx = pl.pos.x + Math.sin(pl.yaw) * 0.7,
    fz = pl.pos.z + Math.cos(pl.yaw) * 0.7;
  spawnSparks(fx, pl.pos.y + 1.3, fz, 30, 0x9fe8ff, 6.5);
  spawnSparks(fx, pl.pos.y + 1.3, fz, 12, 0xffffff, 3.5);
  if (src && src.hp != null && !src.dead && src.model) {
    const A = { mult: 1.5 };
    playerStrike(src, A, 1, true);
  }
}
/* ---- stance hotkey: Tab cycles the stances you know; ignored while any window is open ---- */
function cycleStance() {
  const known = Object.keys(STANCE).filter((id) => P.stances.includes(id));
  if (known.length < 2) {
    toast('You know only one stance so far.');
    return;
  }
  P.stance = known[(known.indexOf(P.stance) + 1) % known.length];
  toast(`${STANCE[P.stance].n}: ${stanceSummary(P.stance)}`);
}
function stanceSummary(id) {
  const st = STANCE[id],
    d = talent('discipline'),
    f = talent('footing'),
    pct = (v) => Math.round(Math.abs(v - 1) * 100) + '%',
    out = [],
    deal = stanceStat(st, 'deal', d, f),
    take = stanceStat(st, 'take', d, f),
    spd = stanceStat(st, 'spd', d, f),
    dodge = stanceStat(st, 'dodge', d, f);
  if (deal !== 1) out.push(`deal ${pct(deal)} ${deal > 1 ? 'more' : 'less'} damage`);
  if (take !== 1) out.push(`take ${pct(take)} ${take > 1 ? 'more' : 'less'} damage`);
  if (spd !== 1) out.push(`move ${pct(spd)} ${spd > 1 ? 'faster' : 'slower'}`);
  if (dodge) out.push(`${Math.round(dodge * 100)}% chance to dodge`);
  return out.length ? out.join(', ') + '.' : 'no bonuses or drawbacks.';
}
addEventListener('keydown', (e) => {
  if (kcode(e) !== 'Tab' || modal) return;
  e.preventDefault();
  if (!running || e.repeat || !P) return;
  cycleStance();
});
/* ---- HUD chips: stance (always) and combo ---- */
function combatHud(bf) {
  bf.push(
    `<span class="stance">${STANCE[P.stance].n.replace(' stance', '')}<kbd>${esc(typeof keyOf === 'function' ? keyOf('stance', 'Tab') : 'Tab')}</kbd></span>`,
  );
  if (CMB.c.n > 0) bf.push(`<span class="combo">Combo x${CMB.c.n} +${Math.round(CMB.c.n * COMBO_STEP * 100)}%</span>`);
  if (GC.active && modal !== 'loot') gcRestore();
}
/* ---- taking weapons and garb: auto-equip by score, otherwise ask ---- */
function grantWeapon(it) {
  ensureAffixes(it);
  const w = WEAP[it.id],
    name = affixName(w.n, it.af);
  if (P.weapons.includes(it.id)) {
    const old = { k: 'weapon', id: it.id, af: getAff(it.id) };
    sellSpare(it, old, name);
    if (P.equip.weapon === it.id) applyLook();
    return;
  }
  P.weapons.push(it.id);
  setAff(it.id, it.af);
  SFX.pick();
  const cur = equippedItem('weapon');
  if (!wieldsTorch() && itemScore(it) > itemScore(cur)) {
    P.equip.weapon = it.id;
    applyLook();
    toast(`You now wield the ${name} (${w.dmg} damage, score ${itemScore(it)}).`, 'gold');
  } else queueChoice(it, name);
}
function grantGear(it) {
  ensureAffixes(it);
  const g = GEAR[it.id],
    name = affixName(g.n, it.af);
  if (P.gear.includes(it.id)) {
    sellSpare(it, { k: 'gear', id: it.id, af: getAff(it.id) }, name);
    return;
  }
  P.gear.push(it.id);
  setAff(it.id, it.af);
  SFX.pick();
  const cur = equippedItem(g.s);
  if (!cur || itemScore(it) > itemScore(cur)) {
    P.equip[g.s] = it.id;
    applyLook();
    toast(`You put on the ${name} (+${g.ar} armour, score ${itemScore(it)}).`, 'gold');
  } else queueChoice(it, name);
}
/* a second copy of an item you own: keep whichever copy scores higher, sell the other */
function sellSpare(it, old, name) {
  SFX.coin();
  if (itemScore(it) > itemScore(old)) {
    const v = sellValue(old);
    P.coins += v;
    setAff(it.id, it.af);
    toast(`You keep the better ${name} and sell your old one for ${v} gold.`, 'gold');
  } else {
    const v = sellValue(it);
    P.coins += v;
    toast(`A spare ${name}, sold for ${v} gold.`);
  }
}
function removeOwned(it) {
  const list = it.k === 'weapon' ? P.weapons : P.gear,
    i = list.indexOf(it.id);
  if (i >= 0) list.splice(i, 1);
  if (P.aff) delete P.aff[it.id];
  if (it.k === 'gear' && P.equip[GEAR[it.id].s] === it.id) P.equip[GEAR[it.id].s] = null;
  if (it.k === 'weapon' && P.prevWeapon === it.id) P.prevWeapon = null;
}
function sellOwned(it) {
  if (it.k === 'weapon' && (it.id === 'wood_spear' || it.id === 'flame_torch' || P.equip.weapon === it.id)) return 0;
  const v = sellValue({ ...it, af: getAff(it.id) });
  removeOwned(it);
  P.coins += v;
  P.hp = Math.min(P.hp, maxHp());
  applyLook();
  SFX.coin();
  return v;
}
const GC = { q: [], rows: [], active: false, pend: false, lta: '' };
function queueChoice(it, name) {
  GC.q.push({ it: { k: it.k, id: it.id, af: affList(it.af) }, name });
  if (!GC.pend) {
    GC.pend = true;
    setTimeout(gearChoiceShow, 0);
  }
}
function gearChoiceShow() {
  GC.pend = false;
  const q = GC.q.splice(0);
  if (!q.length) return;
  if (modal || !running) {
    q.forEach((r) => toast(`The ${r.name} is stowed. Equip or sell it from your satchel.`));
    return;
  }
  GC.rows = q;
  GC.active = true;
  lootCtx = [];
  $('lt').textContent = q.length > 1 ? 'New items: equip, keep or sell?' : 'A new item: equip, keep or sell?';
  $('ll').innerHTML = q
    .map((r, i) => {
      const it = r.it,
        v = sellValue(it);
      return `<li class="gc" data-gi="${i}"><span class="ic ${it.k}"></span><span class="gct">${esc(itemLabel(it))}<small class="det">${esc(itemDetail(it))}</small></span><span class="gcb"><button class="btn ember" data-gc="eq:${i}">Equip</button><button class="btn" data-gc="keep:${i}">Keep</button><button class="btn" data-gc="sell:${i}">Sell (${v} gold)</button></span></li>`;
    })
    .join('');
  GC.lta = $('lta').innerHTML;
  $('lta').innerHTML = '<kbd>Enter</kbd>Keep the rest';
  $('ltx').hidden = true;
  openModal('loot');
}
function gcRestore() {
  GC.active = false;
  GC.rows = [];
  if (GC.lta) $('lta').innerHTML = GC.lta;
  $('ltx').hidden = false;
}
function gearChoiceAct(act, i) {
  const r = GC.rows[i];
  if (!r || r.done) return;
  r.done = true;
  const it = r.it;
  let msg = `Kept in your satchel.`;
  if (act === 'eq') {
    if (it.k === 'weapon') equipWeapon(it.id);
    else {
      P.equip[GEAR[it.id].s] = it.id;
      P.hp = Math.min(P.hp, maxHp());
      applyLook();
    }
    msg = 'Equipped.';
  } else if (act === 'sell') msg = `Sold for ${sellOwned(it)} gold.`;
  const li_ = $('ll').querySelector(`[data-gi="${i}"] .gcb`);
  if (li_) li_.innerHTML = `<em>${esc(msg)}</em>`;
  if (GC.rows.every((x) => x.done)) {
    setTimeout(() => {
      if (modal === 'loot' && GC.active) closeModal();
      gcRestore();
    }, 450);
  }
}
$('ll').addEventListener('click', (e) => {
  const b = e.target.closest('[data-gc]');
  if (!b || !GC.active) return;
  const [a, i] = b.dataset.gc.split(':');
  gearChoiceAct(a, +i);
});
function lootDetailHtml(it) {
  const d = itemDetail(it);
  return d ? `<small class="det">${esc(d)}</small>` : '';
}
/* ---- satchel: weapons & loot tab, talents tab ---- */
function gearMenuHtml() {
  const sellBtn = (kind, it, can) =>
    can ? `<button class="btn sell" data-a="sell${kind}:${it.id}">Sell ${sellValue(it)}g</button>` : '';
  return (
    '<h3>Arms</h3>' +
    P.weapons
      .map((id) => {
        const w = WEAP[id],
          it = { k: 'weapon', id, af: getAff(id) },
          on = P.equip.weapon === id,
          extra = w.fire
            ? ' · sets goblins and orcs on fire · burns your torches'
            : ` · ${classOf(w).desc.replace(/\.$/, '')}${affixDesc(it.af, w.tier)
                .map((s) => ' · ' + s)
                .join('')} · score ${itemScore(it)}`;
        return `<div class="kitrow"><button class="opt ${on ? 'on' : ''}" data-a="eqw:${id}" title="${esc(itemDetail(it))}"><span class="t"><b>${esc(affixName(w.n, it.af))}</b><small>${w.dmg} damage · reach ${+effReach(w).toFixed(2)} · speed ${Math.round(w.spd * 100)}%${esc(extra)}</small></span>${on ? '<em>Wielded</em>' : ''}</button>${sellBtn('w', it, !on && id !== 'wood_spear' && id !== 'flame_torch')}</div>`;
      })
      .join('') +
    '<h3>Garb</h3>' +
    (P.gear.length
      ? P.gear
          .map((id) => {
            const g = GEAR[id],
              it = { k: 'gear', id, af: getAff(id) },
              on = P.equip[g.s] === id,
              af = affixDesc(it.af, g.tier)
                .map((s) => ' · ' + s)
                .join('');
            return `<div class="kitrow"><button class="opt ${on ? 'on' : ''}" data-a="eqg:${id}" title="${esc(itemDetail(it))}"><span class="t"><b>${esc(affixName(g.n, it.af))}</b><small>${g.s === 'head' ? 'Head' : g.s === 'body' ? 'Body' : 'Feet'} · +${g.ar} armour${g.spd ? ' · +' + Math.round(g.spd * 100) + '% speed' : ''}${g.hp ? ' · +' + g.hp + ' max health' : ''}${esc(af)} · score ${itemScore(it)}</small></span><em>${on ? 'Worn (click to take off)' : 'Wear'}</em></button>${sellBtn('g', it, !on)}</div>`;
          })
          .join('')
      : '<p class="sub">You have no garb yet. Search the bones of the dead and secret coffers.</p>') +
    `<p class="sub">Beasts slain in all: ${P.kills}. Experience: ${Math.floor(P.xp)} / ${xpNeed(P.lvl)} to level ${P.lvl + 1}.</p>`
  );
}
function talentsMenuHtml() {
  const pts = talentPoints(P.lvl, P.tal, P.talx);
  let h = `<h3>Talents · ${pts} point${pts === 1 ? '' : 's'} to spend</h3><p class="sub">${P.lvl <= TALENT_CAP ? `From level ${TALENT_CAP + 1} on, every level-up gives you one talent point.` : 'You gain one talent point with every level-up.'}</p>`;
  const trees = [...new Set(Object.values(TALENTS).map((t) => t.tree))];
  for (const tr of trees) {
    h += `<h3 class="tal-tree">${tr}</h3>`;
    for (const id of Object.keys(TALENTS).filter((k) => TALENTS[k].tree === tr)) {
      const t = TALENTS[id],
        r = talent(id),
        can = pts > 0 && r < t.max;
      h += `<button class="opt ${r ? 'on' : ''}" ${can ? `data-a="tal:${id}"` : 'disabled'}><span class="k">${r}/${t.max}</span><span class="t"><b>${t.n}</b><small>${t.desc}</small></span>${can ? '<em>Learn</em>' : r >= t.max ? '<em>Mastered</em>' : ''}</button>`;
    }
  }
  return h;
}
function talentBuy(id) {
  const t = TALENTS[id];
  if (!t || talent(id) >= t.max || talentPoints(P.lvl, P.tal, P.talx) <= 0) return false;
  if (!P.tal) P.tal = {};
  P.tal[id] = talent(id) + 1;
  if (id === 'hardy') P.hp += 10;
  SFX.level();
  toast(`${t.n} rank ${P.tal[id]}.`, 'gold');
  return true;
}
function combatMenuAct(k, v) {
  if (k === 'tal') talentBuy(v);
  else {
    const it = { k: k === 'sellw' ? 'weapon' : 'gear', id: v };
    const name = affixName((it.k === 'weapon' ? WEAP : GEAR)[v].n, getAff(v)),
      g = sellOwned(it);
    if (g) toast(`Sold the ${name} for ${g} gold.`);
  }
}
/* test-only accessors (wired into window.__DD_TEST__ when the URL has ?test) */
function combatTestApi() {
  return {
    P: () => P,
    pl: () => pl,
    monsters: () => monsters,
    combo: () => CMB.c,
    grant,
    resolveHit,
    tryAttack,
    hurtPlayer,
    useTech,
    gainXp,
    cycleStance,
    talentBuy,
    saveData,
    openMenu: (tab) => {
      mtab = tab;
      openModal('menu');
      renderMenu();
    },
    attackCd,
    armor,
    maxHp,
    affixSum,
    critChance: () => critChance(WEAP[P.equip.weapon], wAff()),
    applyLook,
    wormReach: typeof wormReach === 'function' ? wormReach : null,
    startLevel,
  };
}
