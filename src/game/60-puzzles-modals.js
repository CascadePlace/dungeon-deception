/* ---------- puzzles & secrets ---------- */
function checkLevers(pz) {
  if (pz.solved) return;
  if (pz.levers.every((L) => L.down === pz.target[L.gem])) solvePuzzle(pz);
}
function solvePuzzle(pz) {
  if (pz.solved) return;
  pz.solved = true;
  SFX.solve();
  const n = solvedN();
  const s = gateObj.seals[n - 1];
  if (s) {
    s.material.color.setHex(0x9fefff);
    s.material.emissive.setHex(0x40d0ff);
    s.material.emissiveIntensity = 2;
  }
  if (pz.alt) pz.alt.userData.sp.material.opacity = 0.15;
  if (pz.it) pz.it.off = true;
  gainXp(25 + li * 6);
  if (typeof emitGame === 'function') emitGame('solve', { type: pz.type, pz });
  if (n >= map.puzzles.length) {
    toast('The last seal is kindled! Far off, an iron gate groaneth open.', 'gold');
    openGate();
  } else toast(`The puzzle is solved. A seal upon the iron gate is kindled (${n}/${map.puzzles.length}).`, 'gold');
}
function openGate() {
  SFX.grind();
  shake = 0.6;
  tween(gateObj.g.position, 'y', 3.6, 3, () => {
    map.g[map.gate[1] * map.GW + map.gate[0]] = 0;
  });
}
function openSecret(s) {
  if (s.open) return;
  s.open = true;
  stats.secrets++;
  if (typeof emitGame === 'function') emitGame('secret', s);
  SFX.grind();
  shake = 0.5;
  toast('A hidden passage groaneth open!', 'gold');
  gainXp(15 + li * 4);
  tween(s.mesh.position, 'y', s.mesh.position.y - WH - 0.05, 2.2, () => {
    map.g[s.door[1] * map.GW + s.door[0]] = 0;
    s.mesh.visible = false;
  });
}

/* ---------- UI: modals ---------- */
const MODALS = ['title', 'enc', 'menu', 'loot', 'puz', 'endc', 'shop'];
let puzToken = 0,
  puzCtx = null,
  lootCtx = null,
  lootLeave = null,
  encM = null,
  mtab = 'combat';
let relock = false;
function openModal(id) {
  MODALS.forEach((m) => {
    $(m).hidden = m !== id;
  });
  modal = id;
  mouseHeld = false;
  edgeX = 0;
  $('hint').hidden = true;
  $('banner').hidden = true;
  if (locked) {
    relock = true;
    try {
      document.exitPointerLock();
    } catch (e) {}
  }
  if (typeof a11yModal === 'function') a11yModal(id);
  if (typeof voiceModal === 'function') voiceModal(id);
}
function closeModal() {
  MODALS.forEach((m) => ($(m).hidden = true));
  pzWide(false);
  modal = null;
  puzToken++;
  puzCtx = null;
  if (relock && running) {
    relock = false;
    reqLock(false);
  }
  if (typeof a11yModal === 'function') a11yModal(null);
  if (typeof voiceModal === 'function') voiceModal(null);
}
function toast(msg, cls) {
  const box = $('toasts');
  const d = document.createElement('div');
  d.className = 'toast ' + (cls || '');
  d.textContent = typeof plainText === 'function' ? plainText(msg) : msg;
  box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.remove(), 3800);
}
function popup(txt, x, y, z, cls) {
  tmpV.set(x, y, z).project(camera);
  if (tmpV.z > 1) return;
  const d = document.createElement('div');
  d.className = 'pop ' + (cls || '');
  d.textContent = txt;
  d.style.left = (tmpV.x * 0.5 + 0.5) * innerWidth + 'px';
  d.style.top = (-tmpV.y * 0.5 + 0.5) * innerHeight + 'px';
  $('pops').appendChild(d);
  setTimeout(() => d.remove(), 950);
}
function fleeChance(m) {
  return clamp(
    (m.boss ? 0.32 : m.kind === 'orc' ? 0.55 : 0.72) + (P.stance === 'evasive' ? 0.12 : 0) + (gearSpd() - 1),
    0.1,
    0.95,
  );
}
function threat(m) {
  const W = WEAP[P.equip.weapon],
    hits = m.hp / (W.dmg * STANCE[P.stance].deal),
    taken = (hits * 0.8 * m.dmg * stanceVal('take') * 30) / (30 + armor()),
    r = taken / Math.max(1, P.hp);
  return r < 0.25
    ? ['Meagre', 'low']
    : r < 0.6
      ? ['A fair match', 'even']
      : r < 1
        ? ['Perilous', 'high']
        : ['Most deadly', 'deadly'];
}
// force: always show the card (test hook); otherwise the encounters setting may handle it in real time
function openEncounter(m, force) {
  if (!force && typeof encounterGate === 'function' && encounterGate(m)) return;
  encM = m;
  $('ek').textContent = m.boss
    ? 'The warden of this labyrinth' + guardNote()
    : m.kind === 'orc'
      ? 'An orc barreth thy path'
      : 'A goblin creepeth nigh';
  $('en').textContent = m.name;
  $('ed').textContent =
    `${m.boss ? 'Boss' : m.kind === 'orc' ? 'Orc' : 'Goblin'} · ${Math.ceil(m.hp)} health · striketh for about ${Math.round(m.dmg)}${m.boss ? ' · beware its ground slam: leap with Shift' + (m.kind === 'orc' ? ' · it casteth binding circles' : '') : m.kind === 'orc' ? ' · its slam sendeth forth a shockwave: leap it · it casteth binding circles: step forth ere they close' : ' · it hurleth daggers from afar: sidestep or parry them'}`;
  if (m.xt && typeof enemyEncounter === 'function') enemyEncounter(m);
  const t = threat(m);
  $('et').textContent = t[0];
  $('et').className = t[1];
  $('efl').textContent = `Flee (${Math.round(fleeChance(m) * 100)}% chance)`;
  SFX.growl(m.kind === 'orc' || m.boss);
  openModal('enc');
}
function chooseBattle() {
  const m = encM;
  closeModal();
  if (!m || m.dead) return;
  m.state = 'fight';
  m.cdT = 0.7;
  m.windT = 0;
  if (m.boss) {
    $('bossbar').hidden = false;
  }
}
function chooseFlee() {
  const m = encM;
  closeModal();
  fleeResolve(m);
}
// the flee roll, shared by the card and the real-time Flee key/button (63-encounters.js)
function fleeResolve(m) {
  if (!m || m.dead) return;
  if (Math.random() < fleeChance(m)) {
    pl.boostT = 3;
    toast('Thou slippest away into the shadows.');
    if (m.boss) {
      m.state = 'dormant';
      m.ignoreT = 6;
    } else {
      m.state = 'confused';
      m.confT = 8;
      m.ignoreT = 11;
      m.wt = null;
    }
  } else {
    toast(`${m.name} cutteth off thine escape!`, 'bad');
    m.state = 'fight';
    m.cdT = 0.9;
    const pt = pl.parryT;
    pl.parryT = 0;
    hurtPlayer(m.dmg * 1.15, m);
    pl.parryT = pt;
    if (m.boss) $('bossbar').hidden = false;
  }
}
// onLeave runs when the player leaves the loot ("Leave it be" or Esc): the source stays in the world
function openLoot(title, items, onLeave) {
  lootCtx = items;
  lootLeave = onLeave || null;
  $('lt').textContent = title;
  $('ll').innerHTML = items.length
    ? items.map((it) => `<li><span class="ic ${it.k}"></span>${esc(itemLabel(it))}${lootDetailHtml(it)}</li>`).join('')
    : '<li class="empty">Naught of worth remaineth.</li>';
  openModal('loot');
}
function takeAll() {
  const it = lootCtx || [];
  lootCtx = null;
  lootLeave = null;
  closeModal();
  it.forEach(grant);
  it.length = 0;
}
/* the rune, relic, mosaic, gear, mirror and scale puzzles live in 61-puzzles.js */
const pzStatus = (t) => {
  $('pzs').textContent = t;
};
function pzShake(el) {
  el.classList.remove('no');
  void el.getBoundingClientRect();
  el.classList.add('no');
}
function pzWide(on) {
  $('puz').firstElementChild.classList.toggle('wide', !!on);
}
function shuffleM(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.length > 1 && a.every((v, i) => v === i)) a.push(a.shift());
  return a;
}
// the per-level summary rows shared by the level-complete card and the death recap
function levelSummaryRows() {
  const tsec = (performance.now() - stats.t0) / 1000;
  return `<li><span>Time</span><b>${fmtT(tsec)}</b></li><li><span>Foes slain</span><b>${stats.kills}</b></li><li><span>Secret chambers</span><b>${stats.secrets}/${map.secrets.length}</b></li><li><span>Gold amassed</span><b>${P.coins - stats.coins0}</b></li>`;
}
function die(cause) {
  SFX.die();
  // death's toll: 15% of the gold you carry back to the level's start (taken from the save at once)
  const toll = levelStartP && typeof deathToll === 'function' ? deathToll(levelStartP.coins) : 0;
  if (toll) {
    levelStartP.coins -= toll;
    save();
  }
  $('endt').textContent = 'Thou hast fallen';
  $('endb').innerHTML =
    `<ul class="sum"><li><span>Cause of death</span><b>${esc(cause || 'Unknown')}</b></li><li><span>Labyrinth reached</span><b>${li + 1}: ${esc(def.n)}</b></li>${levelSummaryRows()}${toll ? `<li><span>Death’s toll (15% of your gold)</span><b class="bad">-${toll} gold</b></li>` : ''}</ul>` +
    `<p class="sub">The dungeon claimeth another wanderer… yet elves are a stubborn folk. Rise once more at the threshold of <b>${esc(def.n)}</b> bearing the gear thou hadst when first thou camest in. Gold and items found on this attempt are lost${toll ? `, and death takes ${toll} of the ${toll + levelStartP.coins} gold you came in with` : ''}.</p>`;
  $('endbtn').textContent = 'Rise once more';
  endAction = 'retry';
  if (typeof metaOnDeath === 'function') metaOnDeath(); // Daily record, Ironman wipe (78-meta.js)
  if (typeof endExtra === 'function') endExtra();
  openModal('endc');
}
function completeLevel() {
  SFX.portal();
  const nd = levelDef(li + 1);
  $('endt').textContent = 'Thou hast escaped the labyrinth';
  $('endb').innerHTML =
    `<p class="sub">Thou steppest through the portal and leavest <b>${esc(def.n)}</b> behind.</p><ul class="sum">${levelSummaryRows()}${typeof objFinish === 'function' ? objFinish() : ''}</ul><p class="sub">Hereafter: <b>${esc(nd.n)}</b>${nd.dark ? '. A lightless labyrinth; bring torches.' : '.'}</p>`;
  $('endbtn').textContent = 'Descend ever deeper';
  endAction = 'next';
  if (typeof endExtra === 'function') endExtra();
  if (typeof metaLevelDone === 'function') metaLevelDone(); // achievements, Daily best, story (78-meta.js)
  if (typeof cpLevelDone === 'function') cpLevelDone(); // Continue now lands at the pedlar (74-checkpoints.js)
  openModal('endc');
}
function renderMenu() {
  const W = WEAP[P.equip.weapon];
  $('mstats').textContent =
    `Level ${P.lvl} · ${Math.ceil(P.hp)}/${maxHp()} health · ${W.n} (${W.dmg} damage) · Armour ${armor()} · ${P.coins} gold`;
  if (typeof diffLabel === 'function') $('mstats').textContent += ' · ' + diffLabel();
  [...$('mtabs').children].forEach((b) => {
    b.classList.toggle('on', b.dataset.a === 'tab:' + mtab);
    b.setAttribute('aria-selected', b.dataset.a === 'tab:' + mtab ? 'true' : 'false');
  });
  let h = '';
  if (mtab === 'combat') {
    h =
      '<h3>Choose the attack thy left click unleasheth</h3>' +
      ATT_ORDER.map((id, i) => {
        const a = ATT[id],
          has = P.learned.includes(id),
          on = P.attack === id;
        return `<button class="opt ${on ? 'on' : ''}" ${has ? `data-a="att:${id}"` : 'disabled'}><span class="k">${i + 1}</span><span class="t"><b>${a.n}</b><small>${has ? `${a.desc} ${Math.round(a.mult * 100)}% power${a.hits.length > 1 ? ' ×' + a.hits.length : ''}, ${attackCd(id).toFixed(1)}s recovery.` : `Learnt at level ${a.lv}, or sooner from a scroll of ancient arts.`}</small></span>${on ? '<em>Active</em>' : ''}</button>`;
      }).join('');
  } else if (mtab === 'defense') {
    h =
      '<h3>Stance</h3>' +
      Object.keys(STANCE)
        .map((id) => {
          const s = STANCE[id],
            has = P.stances.includes(id),
            on = P.stance === id;
          return `<button class="opt ${on ? 'on' : ''}" ${has ? `data-a="st:${id}"` : 'disabled'}><span class="t"><b>${s.n}</b><small>${has ? s.desc : 'Learnt at level ' + s.lv + '.'}</small></span>${on ? '<em>Active</em>' : ''}</button>`;
        })
        .join('') +
      '<h3>Arts (wield them now)</h3>' +
      Object.keys(TECH)
        .map((id) => {
          const t = TECH[id],
            has = P.techs.includes(id),
            cd = pl.tcd[id] || 0;
          return `<button class="opt" ${has && cd <= 0 ? `data-a="tech:${id}"` : 'disabled'}><span class="k">${esc(techKeyLbl(id))}</span><span class="t"><b>${t.n}</b><small>${has ? t.desc + (cd > 0 ? ` Ready in ${Math.ceil(cd)}s.` : '') : 'Learnt at level ' + t.lv + '.'}</small></span>${has && cd <= 0 ? '<em>Use</em>' : ''}</button>`;
        })
        .join('');
  } else if (mtab === 'potions') {
    h =
      ['minor', 'greater']
        .map(
          (k) =>
            `<button class="opt" ${P.potions[k] > 0 ? `data-a="pot:${k}"` : 'disabled'}><span class="k">${P.potions[k] || 0}</span><span class="t"><b>${potName(k)}</b><small>Restoreth ${Math.round((k === 'greater' ? 80 : 35) * (1 + 0.15 * talent('herbalist')))} health.${P.potions[k] > 0 ? '' : ' Thou hast none.'}</small></span>${P.potions[k] > 0 ? '<em>Quaff</em>' : ''}</button>`,
        )
        .join('') +
      `<h3>Torchlight</h3><button class="opt" data-a="torch"><span class="k">${P.torches}</span><span class="t"><b>${pl.torchLit ? 'Snuff out thy torch' : 'Kindle a torch'}</b><small>${pl.torchLit ? `Thy torch hath about ${Math.ceil(pl.fuel)}s of flame left.` : P.torches > 0 || pl.fuel > 0 ? 'Each torch burneth nigh on three minutes. Dark labyrinths are deadly without one.' : 'Thou carriest no torches. Take burning ones from the wall sconces with Enter.'}</small></span><em>${pl.torchLit ? 'Snuff' : 'Kindle'}</em></button>`;
  } else if (mtab === 'spells') h = spellsMenuHtml();
  else if (mtab === 'tips' || mtab === 'help') h = typeof guideMenuHtml === 'function' ? guideMenuHtml(mtab) : '';
  else if (mtab === 'talents') h = talentsMenuHtml();
  else if (mtab === 'settings' && typeof settingsHtml === 'function') h = settingsHtml('m');
  else if ((mtab === 'ach' || mtab === 'codex') && typeof metaMenuHtml === 'function') h = metaMenuHtml(mtab);
  else h = gearMenuHtml();
  $('mbody').innerHTML = mtab !== 'settings' && typeof plainHtml === 'function' ? plainHtml(h) : h;
}
function menuAct(a) {
  const [k, v] = a.split(':');
  if (k === 'close') return closeModal();
  if (k === 'tab') mtab = v;
  else if (k === 'att') {
    P.attack = v;
    rebuildBar();
  } else if (k === 'st') {
    P.stance = v;
    toast(STANCE[v].n + ' taken.');
  } else if (k === 'tech') {
    closeModal();
    useTech(v);
    return;
  } else if (k === 'pot') {
    closeModal();
    drink(v);
    return;
  } else if (k === 'spell') {
    closeModal();
    castSpell(v);
    return;
  } else if (k === 'torch') toggleTorch();
  else if (k === 'eqw') equipWeapon(v);
  else if (k === 'sellw' || k === 'sellg' || k === 'tal') combatMenuAct(k, v);
  else if (k === 'eqg') {
    const g = GEAR[v];
    P.equip[g.s] = P.equip[g.s] === v ? null : v;
    P.hp = Math.min(P.hp, maxHp());
    applyLook();
  }
  renderMenu();
}
$('menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) menuAct(b.dataset.a);
});
$('eb').onclick = chooseBattle;
$('ef').onclick = chooseFlee;
$('lta').onclick = takeAll;
function leaveLoot() {
  const f = lootLeave;
  lootCtx = null;
  lootLeave = null;
  closeModal();
  if (f) f();
}
$('ltx').onclick = leaveLoot;
$('pzb').addEventListener('click', (e) => {
  if (!puzCtx) return;
  const b = e.target.closest('[data-i],[data-p],[data-s],[data-x]');
  if (!b) return;
  const d = b.dataset,
    // keep keyboard focus on the same control when the puzzle redraws itself
    sel = ['i', 'p', 's', 'x'].filter((k) => d[k] != null).map((k) => `[data-${k}="${d[k]}"]`)[0];
  setTimeout(() => {
    const box = $('pzb');
    if (modal !== 'puz' || box.contains(document.activeElement)) return;
    const f = (sel && box.querySelector(`button${sel}:not(:disabled)`)) || box.querySelector('button:not(:disabled)');
    if (f) f.focus({ preventScroll: true });
  }, 0);
  if (d.i != null) {
    if (puzCtx.pick) puzCtx.pick(+d.i);
  } else if (d.p != null) {
    if (puzCtx.piece) puzCtx.piece(+d.p);
  } else if (d.s != null) {
    if (puzCtx.slot) puzCtx.slot(+d.s);
  } else if (d.x != null && puzCtx.extra) puzCtx.extra(d.x);
});
$('pzx').onclick = closeModal;
$('endbtn').onclick = () => {
  if (typeof endHook === 'function' && endHook(endAction)) return;
  if (endAction === 'next' && typeof openMerchant === 'function') return openMerchant(li + 1); // the pedlar, then on
  closeModal();
  if (endAction === 'next') {
    startLevel(li + 1);
  } else {
    P = JSON.parse(JSON.stringify(levelStartP));
    startLevel(li);
  }
};
