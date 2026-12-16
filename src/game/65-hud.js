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
          `<div class="slot tech" data-t="${id}"><i></i><span class="k">${esc(techKeyLbl(id))}</span><span class="n">${TECH[id].n}</span></div>`,
      )
      .join('');
  barEls = [...el.children];
  spellsBar(el);
}
// the key a technique is bound to now (Q/E/R by default; remappable in Settings)
function techKeyLbl(id) {
  const t = TECH[id];
  if (!t) return '';
  return typeof boundKeyLabel === 'function' ? boundKeyLabel('Key' + t.key, t.key) : t.key;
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
// per-frame HUD writes only touch the DOM when the value changed (style writes invalidate style even when equal)
function setW(id, f, prop) {
  const v = (Math.round(clamp(f, 0, 1) * 10000) / 100).toFixed(2) + '%',
    k = id + (prop || 'width');
  if (hudCache[k] !== v) {
    hudCache[k] = v;
    $(id).style[prop || 'width'] = v;
  }
}
function setHid(el, v) {
  if (el.hidden !== v) el.hidden = v; // others also show and hide these, so compare with the element itself
}
function updateHUD() {
  const mh = maxHp();
  setTxt('plv', 'Lv ' + P.lvl);
  setW('hpb', P.hp / mh);
  setTxt('hpt', Math.ceil(P.hp) + ' / ' + mh);
  setW('xpb', P.xp / xpNeed(P.lvl));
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
  setHid($('bossbar'), !bb);
  if (bb) {
    setTxt('bossn', boss.name);
    setW('bossb', boss.hp / boss.maxHp);
  }
  for (const s of barEls) {
    const id = s.dataset.id,
      t = s.dataset.t;
    let f;
    if (id) {
      const on = P.attack === id;
      if (s._on !== on) s.classList.toggle('on', (s._on = on));
      f = (pl.cd[id] || 0) / attackCd(id);
    } else f = (pl.tcd[t] || 0) / TECH[t].cd;
    const h = (Math.round(clamp(f, 0, 1) * 1000) / 10).toFixed(1) + '%';
    if (s._h !== h) s.firstChild.style.height = s._h = h;
  }
  const hint = $('hint');
  if (focus && !modal) {
    setHtml(
      'hint',
      `<kbd>${isTouch() ? 'Use' : esc(keyOf('use', 'Enter'))}</kbd>` +
        esc(typeof plainText === 'function' ? plainText(focus.label(), true) : focus.label()),
    );
    setHid(hint, false);
  } else setHid(hint, true);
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
  setTxt('lore', typeof plainText === 'function' ? plainText(lore) : lore);
  setHid($('lore'), !lore || !!modal);
  setHid($('lockhint'), !!modal || locked || lockFailed || !!focus); // never on top of the Use prompt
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
  // illusory walls already walked through show as passages
  const ill = typeof DD !== 'undefined' && DD.ills && DD.ills.length ? DD.ills.filter((r) => r.found) : null,
    illSet = ill && ill.length ? new Set(ill.map((r) => r.s.door[1] * GW + r.s.door[0])) : null;
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (!seen[i]) continue;
      const v = illSet && illSet.has(i) ? 0 : map.g[i];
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
