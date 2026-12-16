/* ---------- onboarding: contextual tips, one-time skill cards, Tips log, Controls help, map key, touch extras ---------- */
// Tips teach one thing at a time in a small HUD box and vanish once the player does the thing. Completed tips are stored
// in guideMeta (63-encounters.js) so they do not come back on later runs; "Reset tutorial tips" clears them.
const GD = {
  cur: null, // the tip on screen
  curT: 0,
  base: null, // values when the tip was shown (to see what changed since)
  acc: 0,
  moved: 0,
  lastPos: null,
  jumped: false,
  used: false,
  lastP: null,
  known: null,
  lvl: 0,
  cards: [], // skill cards waiting for a calm moment
  cardWait: 0,
  firstLvl: false,
  keysSig: '',
};
const kbdK = (a, d) => `<kbd>${esc(keyOf(a, d))}</kbd>`;
const nearFoe = (r, st) =>
  monsters.some(
    (m) =>
      !m.dead &&
      !m.gone &&
      (!st || st.includes(m.state)) &&
      Math.hypot(m.x - pl.pos.x, m.z - pl.pos.z) < r &&
      !(m.dormant || (m.boss && m.state === 'dormant')),
  );
const attacked = () => ATT_ORDER.some((id) => (pl.cd[id] || 0) > 0) || (pl.animT > 0 && pl.anim !== 'drink');
/* each tip: when() starts it, done() completes it for good, ctx() (optional) hides it without completing it, maxT
   (optional) completes it after that many seconds on screen. text() is plain English and follows the key remap. */
const TIPS = [
  {
    id: 'move',
    t: 'Moving and looking',
    when: () => true,
    done: () => GD.moved > 3,
    text: () =>
      isTouch()
        ? 'Drag the round pad at the bottom left to move. Drag anywhere else on the screen to look around.'
        : `Move with ${kbdK('forward', 'KeyW')}${kbdK('left', 'KeyA')}${kbdK('back', 'KeyS')}${kbdK('right', 'KeyD')} or the arrow keys. Move the mouse to look around.`,
  },
  {
    id: 'jump',
    t: 'Jumping',
    when: () => !!guideMeta.tips.move,
    done: () => GD.jumped,
    maxT: 25,
    text: () => (isTouch() ? 'Tap <kbd>Jump</kbd> to jump.' : `Press ${kbdK('jump', 'ShiftLeft')} to jump.`),
  },
  {
    id: 'use',
    t: 'Using things',
    when: () => !!focus,
    done: () => GD.used,
    ctx: () => !!focus,
    text: () =>
      isTouch()
        ? 'Tap <kbd>Use</kbd> to use what is in front of you: open chests, pick things up, pull levers.'
        : `Press ${kbdK('use', 'Enter')} to use what is in front of you: open chests, pick things up, pull levers.`,
  },
  {
    id: 'fight',
    t: 'Fighting',
    when: () => nearFoe(12, ['chase', 'fight']),
    done: () => attacked(),
    ctx: () => nearFoe(20),
    text: () =>
      isTouch()
        ? 'A monster! Tap <kbd>Attack</kbd> to strike. Hold it to keep attacking.'
        : 'A monster! <kbd>Left click</kbd> to attack. Hold the button to keep attacking.',
  },
  {
    id: 'parry',
    t: 'Parrying',
    when: () => P.techs.includes('parry') && nearFoe(7, ['fight']),
    done: () => (pl.tcd.parry || 0) > 0,
    ctx: () => nearFoe(14),
    text: () =>
      isTouch()
        ? 'Tap <kbd>Parry</kbd> just before a blow lands to block it.'
        : `Press ${kbdK('parry', 'KeyQ')} just before a blow lands to parry it.`,
  },
  {
    id: 'trap',
    t: 'Traps',
    when: () => trapNear(8),
    done: () => GD.jumped && GD.base && GD.base.jumpN !== GD.jumpN,
    maxT: 9,
    text: () =>
      `Trap ahead! ${isTouch() ? 'Tap <kbd>Jump</kbd>' : 'Press ' + kbdK('jump', 'ShiftLeft')} to jump over it, or wait for it to reset and run past.`,
  },
  {
    id: 'dark',
    t: 'Dark levels',
    when: () => def.dark && !pl.torchLit && (P.torches > 0 || pl.fuel > 0),
    done: () => pl.torchLit,
    text: () =>
      isTouch()
        ? 'It is dark here. Tap <kbd>Torch</kbd> to light a torch.'
        : `It is dark here. Press ${kbdK('torch', 'KeyT')} to light a torch.`,
  },
  {
    id: 'puzzle',
    t: 'Puzzles and seals',
    when: () => puzzleNear(6),
    done: () => modal === 'puz' || map.puzzles.some((p) => p.solved),
    ctx: () => puzzleNear(10),
    maxT: 30,
    text: () =>
      'This is a puzzle. Solve it to light a seal on the iron gate. Light every seal to open the gate to the boss.',
  },
  {
    id: 'stance',
    t: 'Stances',
    when: () => P.stances.length >= 2,
    done: () => GD.base && P.stance !== GD.base.stance,
    maxT: 40,
    text: () =>
      isTouch()
        ? 'You know more than one stance. Open <kbd>Menu</kbd> and the Defence tab to switch stance.'
        : `You know more than one stance. Press ${kbdK('stance', 'Tab')} to switch stance.`,
  },
  {
    id: 'potion',
    t: 'Potions',
    when: () => P.hp < maxHp() * 0.4 && P.hp > 0 && (P.potions.minor || 0) + (P.potions.greater || 0) > 0,
    done: () => pl.anim === 'drink' && pl.animT > 0,
    ctx: () => P.hp < maxHp() * 0.7,
    text: () =>
      isTouch()
        ? 'Your health is low. Tap <kbd>Potion</kbd> to drink a health potion.'
        : `Your health is low. Press ${kbdK('potion', 'KeyP')} to drink a health potion.`,
  },
];
const TIP_BY = Object.fromEntries(TIPS.map((t) => [t.id, t]));
GD.jumpN = 0;
function trapNear(r) {
  if (typeof trapList === 'undefined' || !trapList || !trapList.length) return false;
  return trapList.some((t) => t.d2 != null && t.d2 < r * r);
}
function puzzleNear(r) {
  if (!map) return false;
  return map.puzzles.some(
    (pz) => !pz.solved && Math.hypot(pz.cell.tx * TILE + 2 - pl.pos.x, pz.cell.ty * TILE + 2 - pl.pos.z) < r,
  );
}
function guideLog(id) {
  if (!guideMeta.log.includes(id)) {
    guideMeta.log.push(id);
    guideSave();
  }
}
function tipShow(tp) {
  GD.cur = tp;
  GD.curT = 0;
  GD.base = { stance: P.stance, jumpN: GD.jumpN };
  if (tp.id === 'use') GD.used = false;
  guideLog('tip:' + tp.id);
  tipRender();
}
function tipRender() {
  const el = $('tip');
  if (!el) return;
  if (!GD.cur) {
    el.hidden = true;
    return;
  }
  el.innerHTML = `<small>Tip</small>${GD.cur.text()}`;
  el.hidden = !!modal;
  tipPlace();
}
// the tip sits just under the vitals panel (whose height changes with buffs and mana)
function tipPlace() {
  const el = $('tip'),
    a = $('stats').getBoundingClientRect(),
    b = isTouch() ? $('obj').getBoundingClientRect() : a;
  el.style.top = Math.round(Math.max(a.bottom, b.bottom) + 8) + 'px';
}
function tipDone(tp) {
  guideMeta.tips[tp.id] = 1;
  guideSave();
  if (GD.cur === tp) {
    GD.cur = null;
    tipRender();
  }
}
function tipsTick(dt) {
  if (GD.cur) {
    const tp = GD.cur;
    GD.curT += dt;
    if (tp.done()) return tipDone(tp);
    if (tp.maxT && GD.curT > tp.maxT) return tipDone(tp);
    if (tp.ctx && !tp.ctx()) {
      GD.cur = null;
      tipRender();
    } else if (GD.curT % 1 < dt)
      tipRender(); // keep the text in step with the key remap
    else if (GD.curT % 0.25 < dt) tipPlace(); // and under the vitals panel as it grows
    return;
  }
  for (const tp of TIPS) {
    if (guideMeta.tips[tp.id]) continue;
    let w = false;
    try {
      w = tp.when();
    } catch (e) {}
    if (!w) continue;
    if (tp.done()) {
      tipDone(tp); // already done before we could teach it
      continue;
    }
    tipShow(tp);
    return;
  }
}

/* ---- one-time cards for each new skill or spell ---- */
function skillSet() {
  const s = [];
  P.learned.forEach((id) => s.push('a:' + id));
  P.techs.forEach((id) => s.push('t:' + id));
  P.stances.forEach((id) => s.push('s:' + id));
  (P.spells || []).forEach((id) => s.push('p:' + id));
  return s;
}
// name, key and what it does, for a skill id like 'a:sweep'
function skillInfo(sid) {
  const [k, id] = sid.split(':');
  const tch = isTouch();
  if (k === 'a' && ATT[id])
    return {
      n: ATT[id].n,
      kind: 'Attack',
      key: tch
        ? 'Skills, then Attack'
        : keyName(keyCode('attack' + (ATT_ORDER.indexOf(id) + 1), 'Digit' + (ATT_ORDER.indexOf(id) + 1))) +
          ' to choose it, then left click',
      d: ATT[id].desc,
    };
  if (k === 't' && TECH[id])
    return {
      n: TECH[id].n,
      kind: 'Defence',
      key: tch ? (id === 'parry' ? 'Parry button' : 'Menu, then Defence') : keyName(keyCode(id, 'Key' + TECH[id].key)),
      d: TECH[id].desc,
    };
  if (k === 's' && STANCE[id])
    return {
      n: STANCE[id].n,
      kind: 'Stance',
      key: tch ? 'Menu, then Defence' : keyName(keyCode('stance', 'Tab')),
      d: STANCE[id].desc,
    };
  if (k === 'p' && typeof SPELLS !== 'undefined' && SPELLS[id])
    return {
      n: SPELLS[id].n,
      kind: 'Spell',
      key: tch ? 'Spell button (Skills to choose)' : spellKeyLbl(SPELLS[id]),
      d: SPELLS[id].desc || '',
    };
  return null;
}
function cardsTick(dt) {
  if (GD.lastP !== P) {
    GD.lastP = P;
    GD.known = new Set(skillSet());
    GD.lvl = P.lvl;
    return;
  }
  const now = skillSet();
  for (const s of now)
    if (!GD.known.has(s)) {
      GD.known.add(s);
      if (!guideMeta.cards[s] && skillInfo(s)) GD.cards.push(s);
    }
  if (P.lvl > GD.lvl) {
    GD.lvl = P.lvl;
    if (!guideMeta.cards.levelup) GD.firstLvl = true;
  }
  if (!GD.cards.length && !GD.firstLvl) return;
  // wait for a calm moment (no foe fighting close by), but not for ever
  GD.cardWait += dt;
  if (modal || (nearFoe(9, ['fight']) && GD.cardWait < 8)) return;
  skillCardOpen();
}
function skillCardOpen() {
  const list = GD.cards.splice(0),
    lv = GD.firstLvl;
  GD.firstLvl = false;
  GD.cardWait = 0;
  if (lv) {
    guideMeta.cards.levelup = 1;
    guideLog('card:levelup');
  }
  list.forEach((s) => {
    guideMeta.cards[s] = 1;
    guideLog('card:' + s);
  });
  guideSave();
  if (!list.length && !lv) return;
  $('skt').textContent = lv ? 'Level up!' : list.length > 1 ? 'New skills' : 'New skill';
  $('skb').innerHTML =
    (lv ? `<p class="sub">${levelUpText()}</p>` : '') +
    list
      .map((s) => skillInfo(s))
      .filter(Boolean)
      .map(
        (i) =>
          `<div class="skrow"><small>${esc(i.kind)}</small><b>${esc(i.n)}</b><span class="skk"><kbd>${esc(i.key)}</kbd></span><p>${esc(i.d)}</p></div>`,
      )
      .join('');
  openModal('skillc');
  try {
    $('skok').focus({ preventScroll: true });
  } catch (e) {}
}
const levelUpText = () =>
  'You gained a level. Your health is restored and your maximum health grows. New attacks, defences and spells unlock as you level up; each one gets a card like this the first time.';
function skillCardClose() {
  if (modal === 'skillc') closeModal();
}
MODALS.push('skillc');
$('skok').onclick = skillCardClose;

/* ---- Tips log and Controls tab in the satchel ---- */
function tipLogText(id) {
  const [k, a, b] = id.split(':');
  if (k === 'tip' && TIP_BY[a]) return { h: TIP_BY[a].t, p: TIP_BY[a].text() };
  if (k === 'card' && a === 'levelup') return { h: 'Levelling up', p: esc(levelUpText()) };
  if (k === 'card') {
    const i = skillInfo(a + ':' + b);
    if (i) return { h: `${i.kind}: ${esc(i.n)}`, p: `<kbd>${esc(i.key)}</kbd>${esc(i.d)}` };
  }
  return null;
}
function guideMenuHtml(tab) {
  if (tab === 'help') return controlsHtml(isTouch()) + legendHtml();
  const rows = guideMeta.log.map(tipLogText).filter(Boolean);
  return (
    `<h3>Tips you have seen</h3>` +
    (rows.length
      ? rows.map((r) => `<div class="tiplog"><b>${r.h}</b><p>${r.p}</p></div>`).join('')
      : '<p class="sub">No tips yet. They appear as you play.</p>') +
    `<button class="btn sm" data-g="reset">Reset tutorial tips</button><p class="sub">Shows every tip and skill card again from the start, and the first-meeting cards for monsters.</p>`
  );
}
// the controls, from the current key map; touch devices get the touch controls instead
function controlsRows(touch) {
  if (touch)
    return [
      ['Move', 'Drag the round pad at the bottom left'],
      ['Look', 'Drag anywhere else on the screen'],
      ['Attack', 'Tap to strike, hold to keep attacking'],
      ['Jump', 'Jump over traps, gaps and shockwaves'],
      ['Use', 'Open, pick up, pull levers, read tablets'],
      ['Potion', 'Drink a health potion'],
      ['Torch', 'Light or put out a torch'],
      ['Parry', 'Block a blow just before it lands (from level 2)'],
      ['Skills', 'Choose your attack or spell'],
      ['Spell', 'Cast the chosen spell'],
      ['Flee', 'Appears when a monster spots you'],
      ['Menu', 'Pause and open your satchel'],
      ['Voice', 'Spoken text on or off (when your browser supports it)'],
    ];
  const k = (a, d) => keyOf(a, d);
  return [
    [
      `${k('forward', 'KeyW')} ${k('left', 'KeyA')} ${k('back', 'KeyS')} ${k('right', 'KeyD')}`,
      'Move (the arrow keys work too)',
    ],
    ['Mouse', 'Look around. Click the game to capture the mouse'],
    ['Left click', 'Attack (hold to keep attacking)'],
    [k('jump', 'ShiftLeft'), 'Jump over traps, gaps and shockwaves'],
    [k('use', 'Enter'), 'Use: open, pick up, pull levers, read tablets'],
    ['1–6', 'Choose your attack'],
    [`${k('parry', 'KeyQ')} ${k('mend', 'KeyE')} ${k('iron', 'KeyR')}`, 'Parry, Elven Mend, Iron Skin (once learnt)'],
    [k('stance', 'Tab'), 'Switch stance'],
    [
      `${k('spell1', 'KeyZ')} ${k('spell2', 'KeyX')} ${k('spell3', 'KeyC')} ${k('spell4', 'KeyV')}`,
      'Cast spells (once learnt)',
    ],
    [k('torch', 'KeyT'), 'Light or put out a torch'],
    [k('potion', 'KeyP'), 'Drink a health potion'],
    [k('flee', 'KeyF'), 'Flee from the monster fighting you'],
    ['Esc · Right click', 'Pause and open your satchel'],
    [`${k('help', 'KeyH')} · F1`, 'This list of controls'],
    [k('music', 'KeyM'), 'Music on or off'],
    [
      `${k('voiceRepeat', 'KeyL')} ${k('voiceStop', 'KeyK')} ${k('voiceToggle', 'KeyN')}`,
      'Spoken text: repeat the last line, stop, turn on or off',
    ],
  ];
}
function controlsHtml(touch) {
  return (
    `<h3>${touch ? 'Touch controls' : 'Keyboard and mouse'}</h3><dl class="keys">` +
    controlsRows(touch)
      .map((r) => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`)
      .join('') +
    '</dl>'
  );
}
const LEGEND = [
  ['you', 'You (the arrow points where you face)'],
  ['puz', 'Puzzle (lights a seal)'],
  ['rel', 'Relic to carry to a shrine'],
  ['chest', 'Chest'],
  ['sec', 'Secret found'],
  ['lava', 'Lava or a pit'],
  ['gate', 'Iron gate (green when open)'],
  ['portal', 'Portal out of the level'],
];
function legendHtml() {
  return (
    '<h3>Map key</h3><ul class="legend">' +
    LEGEND.map(([k, t]) => `<li><i class="lg ${k}"></i>${esc(t)}</li>`).join('') +
    '</ul>'
  );
}
$('menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]');
  if (b && b.dataset.g === 'reset') {
    guideReset();
    toast('Tutorial tips reset. They will show again as you play.');
    renderMenu();
  }
});
// clears every tip, card and first-meeting record (also callable from the settings fragment)
function guideReset() {
  guideMeta = guideFresh();
  guideSave();
  GD.cur = null;
  GD.cards = [];
  GD.firstLvl = false;
  GD.lastP = null;
  GD.moved = 0;
  GD.jumped = GD.used = false;
  tipRender();
}
function openHelp() {
  if (modal === 'title') return openTitleControls();
  if (modal === 'menu' && mtab === 'help') return closeModal();
  if (modal || !running) return;
  mtab = 'help';
  openModal('menu');
  renderMenu();
}

/* ---- keys: Help (H / F1), the skill card, and noticing Use ---- */
addEventListener('keydown', (e) => {
  if (modal === 'skillc') {
    // the card swallows keys so nothing happens in the dungeon behind it
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape' || e.code === 'Space'))
      skillCardClose();
    return;
  }
  if (e.code === 'F1' || (keyIs(e, 'help', 'KeyH') && (!modal || modal === 'menu' || modal === 'title'))) {
    if (e.code === 'F1') e.preventDefault();
    if (!e.repeat) openHelp();
    return;
  }
  if (running && !modal && focus && (keyIs(e, 'use', 'Enter') || e.code === 'NumpadEnter')) GD.used = true;
});

/* ---- touch: Potion, Torch, Parry, Skills chooser, Flee ---- */
$('touch').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const t = b.dataset.t;
  if (t === 'use' && running && !modal && focus) GD.used = true;
  if (b.dataset.ch) {
    e.preventDefault();
    chooseSkill(b.dataset.ch);
    return;
  }
  if (!['pot', 'torch', 'parry', 'skills', 'flee'].includes(t)) {
    if (t !== 'spell') chooserClose();
    return;
  }
  e.preventDefault();
  initAudio();
  if (!running || modal) return;
  if (t === 'pot') drink();
  else if (t === 'torch') toggleTorch();
  else if (t === 'parry') P.techs.includes('parry') ? useTech('parry') : toast('Parry is learnt at level 2.');
  else if (t === 'flee') fleeNow();
  else if (t === 'skills') chooserToggle();
});
// long-press the Spell button to choose a spell
let spellPress = null;
$('touch').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-t="spell"]');
  if (!b) return;
  clearTimeout(spellPress);
  spellPress = setTimeout(() => chooserOpen(), 520);
  const up = () => {
    clearTimeout(spellPress);
    b.removeEventListener('pointerup', up);
    b.removeEventListener('pointercancel', up);
  };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
});
function chooserOpen() {
  const el = $('tchoose');
  if (!el || !P) return;
  const at = ATT_ORDER.filter((id) => P.learned.includes(id)),
    sp = (P.spells || []).filter((id) => typeof SPELLS !== 'undefined' && SPELLS[id]);
  el.innerHTML =
    '<small>Attack</small>' +
    at
      .map((id) => `<button data-ch="a:${id}" class="${P.attack === id ? 'on' : ''}">${esc(ATT[id].n)}</button>`)
      .join('') +
    (sp.length
      ? '<small>Spell</small>' +
        sp
          .map((id) => `<button data-ch="p:${id}" class="${spellSel === id ? 'on' : ''}">${esc(SPELLS[id].n)}</button>`)
          .join('')
      : '');
  el.hidden = false;
}
function chooserClose() {
  const el = $('tchoose');
  if (el) el.hidden = true;
}
function chooserToggle() {
  if ($('tchoose').hidden) chooserOpen();
  else chooserClose();
}
function chooseSkill(ch) {
  const [k, id] = ch.split(':');
  if (k === 'a' && P.learned.includes(id)) {
    P.attack = id;
    rebuildBar();
    toast(ATT[id].n + ' ready.');
  } else if (k === 'p' && knowsSpell(id)) {
    spellSel = id;
    toast(SPELLS[id].n + ' chosen. Tap Spell to cast it.');
  }
  chooserClose();
}

/* ---- minimap: chests, secrets found and the gate (legend in the Controls tab and the Key button) ---- */
function drawMiniExtra(c, ox, oy, s) {
  const GW = map.GW,
    dot = (tx, ty, col, r) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(ox + (tx + 0.5) * s, oy + (ty + 0.5) * s, Math.max(2, s * r), 0, 7);
      c.fill();
    };
  for (const sc of map.secrets) {
    const [cx, cy] = sc.center;
    if (!seen[cy * GW + cx]) continue;
    if (sc.open) dot(cx, cy, '#5fe08a', 0.7);
    c.fillStyle = '#b07a3a';
    c.fillRect(ox + (cx + 0.2) * s, oy + (cy + 0.25) * s, Math.max(3, s * 0.6), Math.max(2, s * 0.5));
  }
  const [gx, gy] = map.gate;
  if (seen[gy * GW + gx]) {
    c.fillStyle = map.g[gy * GW + gx] === 0 ? '#6dbb4f' : '#9aa4b0';
    c.fillRect(ox + gx * s, oy + (gy - 0.1) * s, Math.max(3, s), Math.max(3, s * 1.2));
  }
}
// on a phone held sideways the objectives card is a one-line summary; tap it to see everything
$('obj').addEventListener('click', (e) => {
  if (isTouch() && !e.target.closest('#mkey,#mlegend')) $('obj').classList.toggle('exp');
});
$('mkey').addEventListener('click', (e) => {
  e.stopPropagation();
  const l = $('mlegend');
  if (!l.innerHTML) l.innerHTML = legendHtml();
  l.hidden = !l.hidden;
  $('mkey').setAttribute('aria-expanded', String(!l.hidden));
});

/* ---- title: the Controls button (and H / F1) shows the same Controls help as the satchel; render the backdrop slowly ---- */
function titleKeys() {
  const b = $('bkeys');
  if (b) b.textContent = isTouch() ? 'Touch controls' : 'Controls';
}
function openTitleControls() {
  if (typeof openMeta !== 'function') return;
  openMeta(isTouch() ? 'Touch controls' : 'Controls', controlsHtml(isTouch()) + legendHtml(), {
    back() {
      openModal('title');
      if (typeof titleExtras === 'function') titleExtras();
      const b = $('bkeys');
      if (b) b.focus({ preventScroll: true });
    },
  });
}
if ($('bkeys')) $('bkeys').onclick = openTitleControls;
setTimeout(titleKeys, 0);
// behind the title (no run in progress) the 3D scene renders at about 6 frames a second instead of every frame
let bgLast = 0;
function bgThrottle(now) {
  if (running || !(modal === 'title' || modal === 'confirm')) return false;
  if (now - bgLast < 160) return true;
  bgLast = now;
  return false;
}

/* ---- per frame ---- */
function guideTick(dt, t, live) {
  if (typeof cpTick === 'function') cpTick(dt);
  if (GD.inTitle !== !running) document.body.classList.toggle('intitle', (GD.inTitle = !running)); // no touch pad behind the title
  GD.acc += dt;
  if (modal === 'title' && GD.acc > 1) {
    GD.acc = 0;
    titleKeys();
  }
  if (!running || !P) return;
  if (live) {
    encTick(dt);
    const p = pl.pos;
    if (GD.lastPos) GD.moved += Math.min(1, Math.hypot(p.x - GD.lastPos.x, p.z - GD.lastPos.z));
    GD.lastPos = { x: p.x, z: p.z };
    if (!pl.onGround && pl.vy > 0 && !GD.inAir) {
      GD.jumped = true;
      GD.jumpN++;
    }
    GD.inAir = !pl.onGround;
    tipsTick(dt);
  }
  cardsTick(dt);
  const el = $('tip');
  if (el && GD.cur) el.hidden = !!modal;
  // touch buttons that depend on what you know or carry
  if (isTouch() && GD.acc > 0.25) {
    GD.acc = 0;
    const pb = document.querySelector('#touch [data-t="parry"]');
    if (pb) pb.hidden = !P.techs.includes('parry');
    const sk = document.querySelector('#touch [data-t="skills"]');
    if (sk) sk.hidden = P.learned.length < 2 && !(P.spells || []).length;
    setTxt('tpotn', String((P.potions.minor || 0) + (P.potions.greater || 0)));
    setTxt('ttchn', String(P.torches));
    if (modal) chooserClose();
    const h = $('touch').offsetHeight;
    if (h && h !== GD.padH) {
      GD.padH = h;
      document.documentElement.style.setProperty('--tpadh', h + 'px');
    }
  }
  // the "click to steer" hint must not sit on top of the Use prompt or a tip
  const lh = $('lockhint');
  if (lh && !lh.hidden && (focus || GD.cur)) lh.hidden = true;
}
function guideTestApi() {
  return {
    meta: () => JSON.parse(JSON.stringify(guideMeta)),
    tip: () => (GD.cur ? GD.cur.id : null),
    reset: guideReset,
    encounterMode,
    flee: fleeNow,
    alert: () => (ENC.m ? ENC.m.name : null),
    checkpoint: () => cpSave(),
    cp: () => cpCur,
    help: openHelp,
    pos: () => ({ x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw }),
    move: (x, z) => pl.pos.set(x, pl.pos.y, z),
    solveFirst: () => {
      const pz = map.puzzles.find((p) => !p.solved);
      if (pz) solvePuzzle(pz);
      return !!pz;
    },
    kill: (i) => killMonster(monsters[i]),
    stateOf: () => ({
      solved: map.puzzles.filter((p) => p.solved).length,
      dead: monsters.filter((m) => m.dead).length,
      coins: P.coins,
      items: items3.length,
    }),
    card: (s) => {
      GD.cards.push(s);
      skillCardOpen();
    },
  };
}
