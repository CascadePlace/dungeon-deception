/* ---------- bonus objectives: 1-2 per level (seeded), shown in the goals panel and on the level-complete card ----------
   Data and checks are pure, in 44-econ-data.js. The level's stats object gains: playT (unpaused seconds), potions,
   trapHits, wardenParries, torchT (seconds with a torch lit), secretsTotal. */
function objLevelStart() {
  const rng = mulberry((runSeed * 2654435761 + li * 40503 + 17) >>> 0);
  Object.assign(stats, { playT: 0, potions: 0, trapHits: 0, wardenParries: 0, torchT: 0 });
  stats.obj = pickObjectives(def, li, rng, !!(map.traps && map.traps.length));
  stats.objDone = null;
}
function objStats() {
  return Object.assign({}, stats, {
    time: stats.playT || 0,
    secretsTotal: map ? map.secrets.length : 0,
    potions: stats.potions || 0,
    trapHits: stats.trapHits || 0,
    wardenParries: stats.wardenParries || 0,
    torchT: stats.torchT || 0,
  });
}
function objTick(dt) {
  if (!stats.obj) return;
  stats.playT = (stats.playT || 0) + dt;
  if (pl.torchLit) stats.torchT = (stats.torchT || 0) + dt;
}
const objRewardText = (r) =>
  r.gold ? `${r.gold} gold` : r.token === 'talent' ? 'a talent point' : 'a free reforge at the pedlar';
// rows for the HUD goals panel
function objGoalsHtml() {
  if (!stats.obj || !stats.obj.length) return '';
  const s = objStats();
  return stats.obj
    .map((id) => {
      const o = OBJ[id],
        live = o.live(s, def),
        extra = id === 'par' ? ` (${fmtT(s.time)})` : id === 'secrets' ? ` (${s.secrets}/${s.secretsTotal})` : '';
      return `<div class="bobj">Bonus: ${esc(o.desc(def))}${extra} <b class="${live ? '' : 'bad'}">${live ? (id === 'secrets' && s.secrets >= s.secretsTotal ? 'done' : 'on track') : 'failed'}</b></div>`;
    })
    .join('');
}
// judge the objectives once, grant their rewards, and return the summary rows for the level-complete card
function objFinish() {
  if (!stats.obj) return '';
  if (!stats.objDone) {
    const s = objStats();
    stats.objDone = stats.obj.map((id) => {
      const ok = !!OBJ[id].ok(s, def),
        r = objReward(id, li);
      if (ok) {
        if (r.gold) P.coins += r.gold;
        else if (r.token === 'talent') P.talx = (P.talx || 0) + 1;
        else if (r.token === 'reforge') P.reforgeTok = (P.reforgeTok || 0) + 1;
      }
      return { id, ok, r };
    });
  }
  return stats.objDone
    .map(
      ({ id, ok, r }) =>
        `<li><span>Bonus: ${esc(OBJ[id].n)}<small> · ${esc(OBJ[id].desc(def))}</small></span><b class="${ok ? 'ok' : 'bad'}">${ok ? 'Done: +' + objRewardText(r) : 'Missed'}</b></li>`,
    )
    .join('');
}
