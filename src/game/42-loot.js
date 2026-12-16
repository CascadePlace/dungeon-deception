/* ---------- loot ---------- */
function rollWeapon(t) {
  const ids = Object.keys(WEAP).filter((k) => k !== 'wood_spear' && k !== 'flame_torch');
  const tier = clamp(Math.round(t + (R() * 2 - 1)), 1, 7);
  const c = ids.filter((k) => WEAP[k].tier === tier);
  return pick(c.length ? c : ids);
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
      const w = WEAP[it.id];
      return `${w.n} (${w.dmg} damage, reach ${w.reach})`;
    }
    case 'gear': {
      const g = GEAR[it.id];
      return `${g.n} (+${g.ar} armour${g.spd ? ', faster feet' : ''}${g.hp ? ', +' + g.hp + ' health' : ''})`;
    }
    case 'relic':
      return RELICS[it.id].n + ' (a holy relic of the shrine)';
    default:
      return 'A scroll of ancient arts';
  }
}
