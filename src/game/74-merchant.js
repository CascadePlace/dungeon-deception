/* ---------- the merchant between levels: "The Hooded Pedlar" ----------
   Shown after the level-complete card and before the next startLevel; skippable (Descend / Esc). Stock is seeded
   by the run seed and the next level, and scales with depth. Prices are in 44-econ-data.js. */
const SHOP = { n: 0, stock: null, rows: [], msg: '' };
function sharpMul() {
  return sharpMulOf(P && P.sharp && P.equip ? P.sharp[P.equip.weapon] : 0);
}
// the next skill a scroll would teach (as learnScroll picks it), or null
function scrollSkill() {
  const nx = allSkills().find(([k, id]) => !(k === 'a' ? P.learned : k === 't' ? P.techs : P.stances).includes(id));
  if (!nx) return null;
  return (nx[0] === 'a' ? ATT : nx[0] === 't' ? TECH : STANCE)[nx[1]].n;
}
// one shop item at the next level's tier, always with at least one affix; rolled with the shop's own PRNG
function shopItem(n, rng) {
  const oR = R,
    oli = li;
  R = rng;
  li = n;
  try {
    const t = n * 0.9 + 1;
    const it = rng() < 0.5 ? { k: 'weapon', id: rollWeapon(t) } : { k: 'gear', id: rollGear(t) };
    const tier = it.k === 'weapon' ? WEAP[it.id].tier : GEAR[it.id].tier;
    let af = [];
    for (let k = 0; k < 6 && !af.length; k++) af = rollAffixes(it.k === 'weapon' ? 'w' : 'g', tier + 2, n, rng);
    it.af = af;
    return it;
  } finally {
    R = oR;
    li = oli;
  }
}
function shopStock(n) {
  const rng = mulberry((runSeed * 131 + n * 977 + 12345) >>> 0),
    d = levelDef(n),
    c = shopStockCounts(n, rng, d.dark);
  const st = [
    { key: 'minor', left: c.minor },
    { key: 'greater', left: c.greater },
    { key: 'torch', left: c.torch },
    { key: 'scroll', left: c.scroll },
  ];
  for (let k = 0; k < c.items; k++) {
    let it = shopItem(n, rng);
    for (let t = 0; t < 6 && st.some((s) => s.item && s.item.id === it.id); t++) it = shopItem(n, rng);
    st.push({ key: 'item' + k, item: it, left: 1 });
  }
  return st;
}
function openMerchant(n) {
  if (SHOP.n !== n || !SHOP.stock || SHOP.seed !== runSeed) {
    SHOP.n = n;
    SHOP.seed = runSeed;
    SHOP.stock = shopStock(n);
  }
  SHOP.msg = '';
  openModal('shop');
  renderShop();
  setTimeout(() => {
    const b = $('shopb').querySelector('button:not(:disabled)');
    if (b) b.focus();
  }, 0);
}
function leaveMerchant() {
  if (modal !== 'shop') return;
  if (typeof ascendGate === 'function' && ascendGate(SHOP.n)) return; // curse picker for the Endless Depths
  closeModal();
  startLevel(SHOP.n);
}
const potHeal = (k) => Math.round((k === 'greater' ? 80 : 35) * (1 + 0.15 * talent('herbalist')));
function shopRowHtml(r, i) {
  const can = r.ok && P.coins >= r.price;
  return `<button class="opt${r.ok ? '' : ' sold'}" ${can ? `data-b="${i}"` : 'disabled'}><span class="k">${i < 9 ? i + 1 : ''}</span><span class="t"><b>${esc(r.name)}</b><small>${esc(r.desc)}</small></span><span class="pr">${r.free ? 'Free' : r.price + ' gold'}</span></button>`;
}
// every line the pedlar offers right now (services depend on what you wear)
function shopRows() {
  const n = SHOP.n,
    rows = [],
    sec = [];
  const S = (k) => SHOP.stock.find((s) => s.key === k);
  const add = (section, r) => {
    if (!sec.includes(section)) sec.push(section);
    r.section = section;
    rows.push(r);
  };
  for (const k of ['minor', 'greater']) {
    const s = S(k);
    if (!s || (!s.left && k === 'greater' && n < 1)) continue;
    add('Provisions', {
      act: 'stock',
      s,
      name: `${potName(k)} (${s.left} left)`,
      desc: `Restores ${potHeal(k)} health. You have ${P.potions[k] || 0}.`,
      price: shopPrice(k, n),
      ok: s.left > 0,
    });
  }
  const tc = S('torch');
  add('Provisions', {
    act: 'stock',
    s: tc,
    name: `A torch (${tc.left} left)`,
    desc: `Burns about three minutes.${levelDef(n).dark ? ' The next labyrinth is lightless.' : ''} You have ${P.torches}.`,
    price: shopPrice('torch', n),
    ok: tc.left > 0,
  });
  for (const s of SHOP.stock.filter((x) => x.item)) {
    const it = s.item;
    add('Wares', {
      act: 'stock',
      s,
      name: s.left ? itemLabel(it) : 'Sold',
      desc: s.left ? itemDetail(it) : 'You bought this.',
      price: shopPrice('item', n, { sell: sellValue(it) }),
      ok: s.left > 0,
    });
  }
  const sc = S('scroll'),
    sk = scrollSkill();
  if (sc && (sc.left || sc.bought))
    add('Wares', {
      act: 'stock',
      s: sc,
      name: 'A scroll of ancient arts',
      desc: sc.left ? (sk ? `Teaches you ${sk} at once.` : 'You know every art already.') : 'You bought this.',
      price: shopPrice('scroll', n),
      ok: sc.left > 0 && !!sk,
    });
  // smithing: reforge an equipped item's affixes; sharpen the wielded weapon
  const tok = P.reforgeTok || 0;
  for (const slot of ['weapon', 'head', 'body', 'feet']) {
    const it = equippedItem(slot);
    if (!it || (it.k === 'weapon' && (it.id === 'wood_spear' || WEAP[it.id].k === 'torch'))) continue;
    const base = it.k === 'weapon' ? WEAP[it.id] : GEAR[it.id];
    add('Smithing', {
      act: 'reforge',
      it,
      name: `Reforge: ${affixName(base.n, it.af)}`,
      desc: `Rerolls its enchantments (at least one).${tok ? ` You hold ${tok} free reforge${tok > 1 ? 's' : ''}.` : ''}`,
      price: tok ? 0 : shopPrice('reforge', n, { tier: base.tier }),
      free: tok > 0,
      ok: true,
    });
  }
  const w = equippedItem('weapon');
  if (w && w.id !== 'flame_torch' && WEAP[w.id].k !== 'torch') {
    const rank = (P.sharp && P.sharp[w.id]) || 0;
    add('Smithing', {
      act: 'sharpen',
      it: w,
      name: `Sharpen: ${WEAP[w.id].n} (${rank}/${SHARP_MAX})`,
      desc:
        rank >= SHARP_MAX
          ? 'As keen as steel can be.'
          : `+${Math.round(SHARP_STEP * 100)}% damage (now +${Math.round(SHARP_STEP * 100 * rank)}%).`,
      price: shopPrice('sharpen', n, { tier: WEAP[w.id].tier, rank }),
      ok: rank < SHARP_MAX,
    });
  }
  return { rows, sec };
}
function renderShop() {
  const { rows, sec } = shopRows();
  SHOP.rows = rows;
  const nd = levelDef(SHOP.n);
  $('shopq').innerHTML =
    `A hooded figure hath spread a ragged cloth by the stair. “Coin for comfort, wanderer?” You carry <b>${P.coins} gold</b>. Next: <b>${esc(nd.n)}</b>.`;
  $('shopb').innerHTML = sec
    .map(
      (s) =>
        `<h3>${s}</h3>` +
        rows
          .map((r, i) => [r, i])
          .filter(([r]) => r.section === s)
          .map(([r, i]) => shopRowHtml(r, i))
          .join(''),
    )
    .join('');
  $('shops').textContent = SHOP.msg || 'Click an offer or press its number to buy. Esc or Descend moves on.';
}
function shopBuy(i) {
  const r = SHOP.rows[i];
  if (!r || !r.ok || P.coins < r.price) return false;
  P.coins -= r.price;
  SFX.coin();
  if (r.act === 'stock') {
    const k = r.s.key;
    r.s.left--;
    if (k === 'minor' || k === 'greater') {
      P.potions[k] = (P.potions[k] || 0) + 1;
      SHOP.msg = `Bought a ${potName(k)}.`;
    } else if (k === 'torch') {
      P.torches++;
      SHOP.msg = 'Bought a torch.';
    } else if (k === 'scroll') {
      r.s.bought = 1;
      const sk = scrollSkill();
      learnScroll();
      SHOP.msg = `You read the scroll and learn ${sk}.`;
    } else if (r.s.item) {
      const it = { k: r.s.item.k, id: r.s.item.id, af: r.s.item.af.slice() };
      const before = it.k === 'weapon' ? P.equip.weapon : P.equip[GEAR[it.id].s];
      grant(it);
      const now = it.k === 'weapon' ? P.equip.weapon : P.equip[GEAR[it.id].s];
      SHOP.msg =
        now === it.id && before !== it.id
          ? `Bought and equipped: ${itemLabel(it)}.`
          : `Bought: ${itemLabel(it)}. Equip it from your satchel (Esc in the dungeon).`;
    }
  } else if (r.act === 'reforge') {
    if (r.free) P.reforgeTok--;
    const it = r.it,
      base = it.k === 'weapon' ? WEAP[it.id] : GEAR[it.id];
    let af = [];
    for (let k = 0; k < 12; k++) {
      af = rollAffixes(it.k === 'weapon' ? 'w' : 'g', base.tier + 3, SHOP.n);
      if (af.length && af.join() !== affList(it.af).join()) break;
    }
    if (!af.length) af = [Object.keys(AFFIX).find((a) => AFFIX[a].on === (it.k === 'weapon' ? 'w' : 'g'))];
    setAff(it.id, af);
    P.hp = Math.min(P.hp, maxHp());
    SHOP.msg = `The pedlar's hammer rings. It is now the ${affixName(base.n, af)}.`;
  } else if (r.act === 'sharpen') {
    if (!P.sharp) P.sharp = {};
    P.sharp[r.it.id] = ((P.sharp[r.it.id] || 0) + 1) | 0;
    SHOP.msg = `Your ${WEAP[r.it.id].n} is sharpened (${P.sharp[r.it.id]}/${SHARP_MAX}).`;
  }
  renderShop();
  return true;
}
function shopKey(c) {
  if (c === 'Escape') leaveMerchant();
  else if (/^Digit[1-9]$/.test(c)) shopBuy(+c.slice(5) - 1);
}
$('shopb').addEventListener('click', (e) => {
  const b = e.target.closest('[data-b]');
  if (b) shopBuy(+b.dataset.b);
});
$('shopx').onclick = leaveMerchant;
function econTestApi() {
  return {
    openMerchant,
    leaveMerchant,
    shopBuy,
    shopRows: () => shopRows().rows.map((r) => ({ name: r.name, price: r.price, ok: r.ok, act: r.act })),
    openPuzzle: (type) => {
      const pz = map.puzzles.find((p) => p.type === type && !p.solved);
      if (!pz) return false;
      if (type === 'levers') return pz.hint;
      if (type === 'relics') pz.ids.forEach((r) => (pz.held[r] = true));
      ({
        runes: openRunes,
        relics: openRelics,
        mosaic: openMosaic,
        gears: openGears,
        mirrors: openMirrors,
        scale: openScale,
        plates: openPlates,
      })[type](pz);
      return true;
    },
    puzzles: () => map.puzzles.map((p) => p.type),
    levers: () => {
      const pz = map.puzzles.find((p) => p.type === 'levers');
      return pz ? { x: pz.cell.tx * TILE + 2, z: pz.cell.ty * TILE + 2, yaw: pz.levers[0].f.yaw + Math.PI } : null;
    },
    puzCtx: () => puzCtx,
    stats: () => stats,
    objFinish,
    completeLevel,
    die,
    setCoins: (v) => (P.coins = v),
    closeModal,
    pz: (type) => map.puzzles.find((p) => p.type === type),
  };
}
