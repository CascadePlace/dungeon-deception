/* ---------- HUD ---------- */
let barEls = [],
  miniN = 0,
  hudCache = {};
function rebuildBar() {
  const el = $('abar');
  const at = ATT_ORDER.filter((id) => P.learned.includes(id)),
    tc = Object.keys(TECH).filter((id) => P.techs.includes(id));
  el.innerHTML =
    at
      .map(
        (id) =>
          `<div class="slot ${P.attack === id ? 'on' : ''}" data-id="${id}"><i></i><span class="k">${ATT_ORDER.indexOf(id) + 1}</span><span class="n">${ATT[id].n}</span></div>`,
      )
      .join('') +
    tc
      .map(
        (id) =>
          `<div class="slot tech" data-t="${id}"><i></i><span class="k">${TECH[id].key}</span><span class="n">${TECH[id].n}</span></div>`,
      )
      .join('');
  barEls = [...el.children];
  spellsBar(el);
}
function setTxt(id, v) {
  if (hudCache[id] !== v) {
    hudCache[id] = v;
    $(id).textContent = v;
  }
}
function setHtml(id, v) {
  if (hudCache[id] !== v) {
    hudCache[id] = v;
    $(id).innerHTML = v;
  }
}
function updateHUD() {
  const mh = maxHp();
  setTxt('plv', 'Lv ' + P.lvl);
  $('hpb').style.width = (P.hp / mh) * 100 + '%';
  setTxt('hpt', Math.ceil(P.hp) + ' / ' + mh);
  $('xpb').style.width = (P.xp / xpNeed(P.lvl)) * 100 + '%';
  setTxt('xpt', `XP ${Math.floor(P.xp)} / ${xpNeed(P.lvl)}`);
  setTxt('coins', P.coins);
  setTxt('pots', (P.potions.minor || 0) + (P.potions.greater || 0));
  setTxt('tch', P.torches);
  const bf = [];
  if (pl.torchLit) bf.push(`<span class="lit">Torch ${Math.ceil(pl.fuel)}s</span>`);
  combatHud(bf);
  if (pl.parryT > 0) bf.push('<span class="lit">Parry at the ready</span>');
  if (pl.ironT > 0) bf.push(`<span class="lit">Iron Skin ${Math.ceil(pl.ironT)}s</span>`);
  if (pl.mendT > 0) bf.push('<span class="lit">Mending</span>');
  if (pl.boostT > 0) bf.push('<span>Fleeing</span>');
  spellsHud(bf);
  setHtml('buffs', bf.join(''));
  setTxt('lvname', `${li + 1}. ${def.n}`);
  const K = map.puzzles.length,
    sv = solvedN(),
    gOpen = map.g[map.gate[1] * map.GW + map.gate[0]] === 0;
  setHtml(
    'goals',
    `<div>Seals kindled <b class="${sv === K ? 'ok' : ''}">${sv}/${K}</b></div><div class="hsec">Secrets found <b>${stats.secrets} / ?</b></div><div>Warden <b class="${boss && boss.dead ? 'ok' : ''}">${boss && boss.dead ? 'slain: seek the portal' : gOpen ? 'awaiteth beyond the gate' : 'behind the iron gate'}</b></div>` +
      (typeof objGoalsHtml === 'function' ? objGoalsHtml() : ''),
  );
  const bb = boss && !boss.dead && boss.state === 'fight';
  $('bossbar').hidden = !bb;
  if (bb) {
    setTxt('bossn', boss.name);
    $('bossb').style.width = (boss.hp / boss.maxHp) * 100 + '%';
  }
  barEls.forEach((s) => {
    const id = s.dataset.id,
      t = s.dataset.t;
    let f;
    if (id) {
      s.classList.toggle('on', P.attack === id);
      f = (pl.cd[id] || 0) / attackCd(id);
    } else f = (pl.tcd[t] || 0) / TECH[t].cd;
    s.firstChild.style.height = clamp(f, 0, 1) * 100 + '%';
  });
  const hint = $('hint');
  if (focus && !modal) {
    setHtml(
      'hint',
      `<kbd>${isTouch() ? 'Use' : esc(keyOf('use', 'Enter'))}</kbd>` +
        esc(typeof plainText === 'function' ? plainText(focus.label(), true) : focus.label()),
    );
    hint.hidden = false;
  } else hint.hidden = true;
  let lore = '';
  const cx = tl(pl.pos.x),
    cz = tl(pl.pos.z);
  for (const pz of map.puzzles)
    if ((pz.type === 'levers' || pz.type === 'relics') && !pz.solved && pz.cell.tx === cx && pz.cell.ty === cz)
      lore = pz.hint;
  if (!lore && def.dark && !pl.torchLit)
    lore =
      P.torches > 0
        ? '’Tis too dark to see. Press T to kindle a torch.'
        : 'Darkness… seek a torch: the burning wall sconces (Enter), or the pockets of the dead.';
  if (!lore && map.portalActive && inBossRoom())
    lore = 'The portal at the chamber’s end shimmereth. Step within to make thine escape.';
  setTxt('lore', lore);
  $('lore').hidden = !lore || !!modal;
  $('lockhint').hidden = !!modal || locked || lockFailed || !!focus; // never on top of the Use prompt
}
const mini = $('mini'),
  mctx = mini.getContext('2d');
function drawMini() {
  const GW = map.GW,
    GH = map.GH,
    n = mini.width,
    zm = document.body.classList.contains('touch'),
    s = zm ? n / 15 : Math.min(n / GW, n / GH),
    ox = zm ? n / 2 - (pl.pos.x / TILE) * s : (n - GW * s) / 2,
    oy = zm ? n / 2 - (pl.pos.z / TILE) * s : (n - GH * s) / 2,
    cx = tl(pl.pos.x),
    cz = tl(pl.pos.z),
    rad = def.dark && !pl.torchLit ? 1 : 2;
  for (let y = cz - rad; y <= cz + rad; y++)
    for (let x = cx - rad; x <= cx + rad; x++) if (x >= 0 && y >= 0 && x < GW && y < GH) seen[y * GW + x] = 1;
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, n, n);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (!seen[i]) continue;
      const v = map.g[i];
      mctx.fillStyle =
        v === 0
          ? map.ramps.has(i)
            ? '#b09060'
            : map.hgt[i] > 0
              ? '#8c7452'
              : '#6e5a40'
          : v === 3
            ? '#a8321e'
            : '#2a1f15';
      mctx.fillRect(ox + x * s, oy + y * s, Math.ceil(s), Math.ceil(s));
    }
  for (const pz of map.puzzles) {
    const i = pz.cell.ty * GW + pz.cell.tx;
    if (!pz.solved && seen[i]) {
      mctx.fillStyle = '#c48aff';
      mctx.beginPath();
      mctx.arc(ox + (pz.cell.tx + 0.5) * s, oy + (pz.cell.ty + 0.5) * s, s * 0.55, 0, 7);
      mctx.fill();
    }
  }
  mctx.fillStyle = '#ffd040';
  for (const o of items3)
    if (o.it.k === 'relic') {
      mctx.beginPath();
      mctx.arc(ox + (o.g.position.x / TILE) * s, oy + (o.g.position.z / TILE) * s, Math.max(2.5, s * 0.5), 0, 7);
      mctx.fill();
    }
  if (map.portalActive) {
    mctx.fillStyle = '#7ad8ff';
    mctx.fillRect(ox + (map.gateX + 8) * s, oy + (map.gate[1] - 0.5) * s, s * 1.5, s * 2);
  }
  if (typeof miniCB === 'function') miniCB(ox, oy, s);
  if (typeof drawMiniExtra === 'function') drawMiniExtra(mctx, ox, oy, s);
  if (typeof miniLie === 'function') miniLie(mctx, ox, oy, s); // the "HUD lies" curse
  const px = ox + (pl.pos.x / TILE) * s,
    py = oy + (pl.pos.z / TILE) * s,
    fx = Math.sin(pl.yaw),
    fz = Math.cos(pl.yaw),
    k = Math.max(4, s * 1.3);
  mctx.fillStyle = '#ffd27a';
  mctx.beginPath();
  mctx.moveTo(px + fx * k, py + fz * k);
  mctx.lineTo(px - fx * k * 0.6 + fz * k * 0.6, py - fz * k * 0.6 - fx * k * 0.6);
  mctx.lineTo(px - fx * k * 0.6 - fz * k * 0.6, py - fz * k * 0.6 + fx * k * 0.6);
  mctx.closePath();
  mctx.fill();
}
