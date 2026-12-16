/* ---------- loot ---------- */
function rollWeapon(t) {
  const ids = Object.keys(WEAP).filter((k) => k !== 'wood_spear' && k !== 'flame_torch');
  const top = li >= 8 ? WEAP_DEEP_TIER : WEAP_MAX_TIER,
    tier = clamp(Math.round(t + (R() * 2 - 1)), 1, top);
  const c = ids.filter((k) => WEAP[k].tier === tier);
  return pick(c.length ? c : ids.filter((k) => WEAP[k].tier <= top));
}
function rollGear(t) {
  const ids = Object.keys(GEAR);
  const tier = clamp(Math.round(t + (R() * 2 - 1)), 0, 7);
  let c = ids.filter((k) => GEAR[k].tier === tier);
  if (!c.length) c = ids.filter((k) => Math.abs(GEAR[k].tier - tier) <= 1);
  return pick(c.length ? c : ids);
}
function rollLoot(rich, d) {
  const items = [],
    f = 1 + li * 0.35;
  items.push({ k: 'coins', a: Math.round(((rich ? 40 : 6) + R() * (rich ? 60 : 22)) * f) });
  if (rich || R() < 0.5) items.push({ k: 'potion', id: rich || R() < 0.15 + li * 0.05 ? 'greater' : 'minor', a: 1 });
  if (R() < (d.dark ? 0.6 : 0.18)) items.push({ k: 'torch', a: rich ? 2 : 1 });
  const t = li * 0.9 + (rich ? 1.3 : 0.2);
  if (rich || R() < 0.32) items.push(R() < 0.5 ? { k: 'weapon', id: rollWeapon(t) } : { k: 'gear', id: rollGear(t) });
  if (rich && R() < 0.45) items.push({ k: 'scroll' });
  return items;
}
function itemLabel(it) {
  switch (it.k) {
    case 'coins':
      return it.a + ' gold coins';
    case 'potion':
      return potName(it.id);
    case 'torch':
      return it.a > 1 ? it.a + ' torches' : 'A torch';
    case 'weapon': {
      ensureAffixes(it);
      const w = WEAP[it.id],
        c = classOf(w);
      return `${affixName(w.n, it.af)} (${w.dmg} damage, reach ${+effReach(w).toFixed(2)}${c.n && w.k !== 'torch' ? ', ' + c.n.toLowerCase() : ''})`;
    }
    case 'gear': {
      ensureAffixes(it);
      const g = GEAR[it.id];
      return `${affixName(g.n, it.af)} (+${g.ar} armour${g.spd ? ', faster feet' : ''}${g.hp ? ', +' + g.hp + ' health' : ''})`;
    }
    case 'relic':
      return RELICS[it.id].n + ' (a holy relic of the shrine)';
    default:
      return 'A scroll of ancient arts';
  }
}
/* affixes are rolled the first time an item is shown or taken (keeps map generation's PRNG sequence unchanged),
   from the item's own seeded stream (affixRng in 78-meta.js), so a seed gives the same affixes whenever they are shown */
function ensureAffixes(it) {
  if (!it || it.af) return it;
  if (it.k === 'weapon')
    it.af =
      WEAP[it.id].k === 'torch' || it.id === 'wood_spear'
        ? []
        : rollAffixes('w', WEAP[it.id].tier, li, typeof affixRng === 'function' ? affixRng(it) : undefined);
  else if (it.k === 'gear')
    it.af = rollAffixes('g', GEAR[it.id].tier, li, typeof affixRng === 'function' ? affixRng(it) : undefined);
  return it;
}
/* longer description for tooltips and the loot list: class trait, affixes, score against what is equipped now */
function itemDetail(it) {
  if (it.k !== 'weapon' && it.k !== 'gear') return '';
  ensureAffixes(it);
  const parts = [];
  if (it.k === 'weapon') {
    const w = WEAP[it.id];
    parts.push(`${classOf(w).n || 'Weapon'}: ${classOf(w).desc || ''}`);
    parts.push(...affixDesc(it.af, w.tier));
  } else parts.push(...affixDesc(it.af, GEAR[it.id].tier));
  if (typeof P !== 'undefined' && P && P.equip) {
    const cur = it.k === 'weapon' ? equippedItem('weapon') : equippedItem(GEAR[it.id].s);
    parts.push(`Score ${itemScore(it)}` + (cur ? ` (yours: ${itemScore(cur)})` : ''));
  }
  return parts.join(' · ');
}
