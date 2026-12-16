/* ---------- Elven Memory at runtime: game event bus, achievements + toasts, codex sightings, seeded level streams,
   curses and perks in play, Daily records, Ironman, lore and the true ending ----------
   Data and pure logic live in 04-seeds.js and 04-meta-data.js. Other fragments call emitGame(ev, data) with a
   `typeof emitGame === 'function'` check; listeners register with onGame(ev, fn). */
ddMeta = metaValidate(ddMeta); // v1 (deception seen/hints only) -> v2; keeps the same object for noteSeen
ddMetaSave();
const DAILY_KEY = 'dungeon-deception-daily';
const GAME_BUS = {};
function onGame(ev, fn) {
  (GAME_BUS[ev] || (GAME_BUS[ev] = [])).push(fn);
}
function emitGame(ev, data) {
  try {
    const got = metaApply(ddMeta, ev, data || {});
    ddMetaSave();
    got.forEach(achToast);
    for (const fn of GAME_BUS[ev] || []) fn(data);
  } catch (e) {
    console.error(e);
  }
}
/* ---- toasts that show on the title as well as in play ---- */
const achBox = document.createElement('div');
achBox.id = 'achtoasts';
achBox.setAttribute('role', 'status');
document.body.appendChild(achBox);
function achToast(id) {
  const a = ACH_BY[id];
  if (!a) return;
  const d = document.createElement('div');
  d.className = 'achtoast';
  d.innerHTML = `<small>Achievement unlocked · +5 memory shards</small><b>${esc(a.n)}</b><span>${esc(a.d)}</span>`;
  achBox.appendChild(d);
  try {
    tone(880, 0.25, 'triangle', 0.06, 1320);
    tone(1320, 0.3, 'sine', 0.05, 0, 0.12);
  } catch (e) {}
  setTimeout(() => d.remove(), 5200);
}
function codexSee(sec, id) {
  if (id == null) return;
  if (codexMark(ddMeta, sec, String(id))) ddMetaSave();
}

/* ---- seeded streams for this level: runSeed + level index + tag (+ key) ---- */
const LVS = { n: 0, fooled: false, boss: null, flawless: false, hp: 0, sightT: 0, nth: 0, mimics: 0 };
const gRng = (tag, key) => seedStream(runSeed, li, tag, key);
// a stable key for a puzzle or secret: its index in the map
function hostKey(h) {
  if (!map || !h) return 'x';
  const p = map.puzzles.indexOf(h);
  if (p >= 0) return 'p' + p;
  const s = map.secrets.indexOf(h);
  if (s >= 0) return 's' + s;
  const k = map.skeletons.indexOf(h);
  return k >= 0 ? 'k' + k : 'x';
}
// affixes: items placed by mapgen carry a roll seed; others (drops) take the level's next affix roll
function affixRng(it) {
  if (it && it.rs != null) return mulberry(it.rs >>> 0);
  return gRng('affix', LVS.n++);
}
// called by startLevel after the map is built (or reused)
function seedLevel() {
  R = gRng('live'); // runtime rolls that still use R (warden drops) follow the level, not the mapgen leftovers
  LVS.n = 0;
  LVS.fooled = false;
  LVS.boss = null;
  LVS.flawless = false;
  LVS.fight = false;
  LVS.nth = 0;
  LVS.mimics = map.skeletons.concat(map.secrets).filter((o) => o.mimic).length;
  let k = 0;
  const tag = (it) => {
    if (it && typeof it === 'object' && it.rs == null) it.rs = streamSeed(runSeed, li, 'item', k);
    k++;
  };
  for (const s of map.skeletons) (s.loot || []).forEach(tag);
  for (const s of map.secrets) (s.loot || []).forEach(tag);
  for (const o of map.items) tag(o.it);
  if (P && P.run) emitGame('depth', { li, iron: P.run.iron });
  if (P && P.run && P.run.perks.includes('reveal')) setTimeout(revealOne, 400);
  runBadge();
}
// the "Elven sight" perk: the first illusory wall of the level shows itself for good
function revealOne() {
  if (typeof DD === 'undefined' || !DD.ills || !DD.ills.length) return;
  const r = DD.ills.find((x) => !x.found);
  if (r) r.ghostT = 1e9;
}

/* ---- curses and perks in play ---- */
const runOf = () => (typeof P !== 'undefined' && P && P.run ? P.run : null);
const curseOn = (k) => {
  const r = runOf();
  return !!r && r.curses.includes(k);
};
const ngpOf = () => (runOf() && runOf().ngp) || 0;
// monster health and damage multiplier for New Game+ (50-monster-ai.js)
const ngpK = () => ngpScale(ngpOf());
function curseK(kind) {
  if (kind === 'mimic') return (curseOn('bite') ? 2 : 1) * ngpMimicK(ngpOf());
  if (kind === 'traps') return curseOn('traps') ? 2 : 1;
  return 1;
}
// torch fuel drain multiplier (68-player-update.js)
function fuelMul() {
  const r = runOf();
  return (curseOn('torch') ? 1.6 : 1) / (r && r.perks.includes('fuel') ? 1.1 : 1);
}
// grant() filter: the no-potion curse, the gold perk, relic sightings. Returning false drops the item.
function grantFilter(it) {
  const r = runOf();
  if (it.k === 'potion' && curseOn('nopot') && !it.shop) {
    toast('The potion crumbleth to dust in thy hand (curse: no potions from loot).', 'bad');
    return false;
  }
  if (it.k === 'coins' && r && r.perks.includes('gold') && !it.gp) {
    it.a = Math.round(it.a * 1.05);
    it.gp = 1;
  }
  if (it.k === 'relic') codexSee('relic', it.id);
  return true;
}
// "the HUD lies": the minimap flickers false walls and drops the player arrow now and then
function miniLie(ctx, ox, oy, s) {
  if (!curseOn('hud') || !map) return;
  const t = performance.now() / 1000,
    r = mulberry(Math.floor(t * 1.5));
  ctx.fillStyle = '#2a1f15';
  for (let i = 0; i < 6; i++) ctx.fillRect(ox + Math.floor(r() * map.GW) * s, oy + Math.floor(r() * map.GH) * s, s, s);
  ctx.fillStyle = '#6e5a40';
  for (let i = 0; i < 4; i++) ctx.fillRect(ox + Math.floor(r() * map.GW) * s, oy + Math.floor(r() * map.GH) * s, s, s);
  if (Math.sin(t * 2.3) > 0.85) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}

/* ---- the run badge on the HUD ---- */
function runBadgeText() {
  const r = runOf();
  if (!r) return '';
  const b = [];
  if (r.mode === 'daily') b.push('Daily ' + r.day);
  if (r.mode === 'seed') b.push('Seed ' + (r.seedText || runSeed));
  if (r.iron) b.push('Ironman');
  if (r.curses.length) b.push('Cursed ×' + curseMult(r.curses));
  if (r.ngp) b.push('New Game+ ' + r.ngp + ' (foes +' + Math.round((ngpScale(r.ngp) - 1) * 100) + '%)');
  return b.join(' · ');
}
function runBadge() {
  let el = $('runbadge');
  if (!el) {
    el = document.createElement('div');
    el.id = 'runbadge';
    const st = $('stats');
    if (st) st.appendChild(el);
  }
  const t = runBadgeText();
  el.textContent = t;
  el.hidden = !t;
  document.body.classList.toggle('c-nosec', curseOn('nosec'));
}

/* ---- every 0.3 s while playing: codex sightings, the flawless-warden watch, sharpening ---- */
function metaTick(dt) {
  if (!map || !P) return;
  const r = runOf();
  // a warden fight counts as flawless only if the player loses no health from its start to the kill
  const boss = LVS.boss || (LVS.boss = monsters.find((m) => m.boss) || null);
  if (boss && !boss.dead && boss.state === 'fight') {
    if (!LVS.fight) ((LVS.fight = true), (LVS.flawless = true), (LVS.hp = P.hp));
    if (P.hp < LVS.hp - 0.01) LVS.flawless = false;
    LVS.hp = P.hp;
  }
  LVS.sightT -= dt;
  if (LVS.sightT > 0) return;
  LVS.sightT = 0.3;
  const px = pl.pos.x,
    pz = pl.pos.z;
  for (const m of monsters) {
    if (m.dead || m.summon) continue;
    const d = Math.hypot(m.x - px, m.z - pz);
    if (d > 16 || (d > 3 && !los(px, pz, m.x, m.z))) continue;
    if (m.boss) codexSee('boss', m.kit && m.kit.id !== 'endless' ? m.kit.id : null);
    else codexSee('enemy', m.type || m.kind);
    if (m.elite) codexSee('elite', m.elite);
  }
  for (const t of map.traps || [])
    if (Math.hypot(t.tx * TILE + 2 - px, t.ty * TILE + 2 - pz) < 9) codexSee('trap', t.type);
  const sh = P.sharp ? Math.max(0, ...Object.values(P.sharp)) : 0;
  if (sh > ddMeta.st.sharp) emitGame('sharp', { n: sh });
}

/* ---- hooks the other fragments call through emitGame ---- */
onGame('kill', (m) => {
  if (!m || !m.boss) return;
  if (LVS.fight && LVS.flawless) emitGame('flawless', { bossId: m.kit && m.kit.id });
  LVS.fight = false;
});
onGame('seen', (d) => {
  if (d && d.kind === 'mimic' && d.ev === 'fooled') LVS.fooled = true;
  if (d && d.kind === 'liar' && d.ev === 'unmasked') giveLore(loreForTablet(ddMeta));
});
onGame('solve', (d) => {
  if (!d) return;
  codexSee('puzzle', d.type);
  if (d.type === 'mosaic' && d.pz && d.pz.pic != null) codexSee('mosaic', d.pz.pic);
});
onGame('riddle', (d) => {
  if (d && d.i != null && !d.liar) codexSee('riddle', d.i);
});
onGame('secret', () => {
  giveLore(loreFor(ddMeta, li, LVS.nth++));
});
function giveLore(k) {
  if (k < 0 || k >= LORE.length || (ddMeta.codex.lore && ddMeta.codex.lore[k])) return;
  codexSee('lore', k);
  const n = Object.keys(ddMeta.codex.lore).length;
  setTimeout(
    () => toast(`A lore fragment: “${LORE[k][0]}” (${n}/${LORE.length}). Read it in the Codex.`, 'gold'),
    2400,
  );
  emitGame('lore', { n });
}

/* ---- level complete (end of completeLevel): records, the Daily best, the story ---- */
function metaLevelDone() {
  const r = runOf();
  if (!r) return;
  const s = typeof objStats === 'function' ? objStats() : stats;
  r.t += s.playT || 0;
  r.secrets += stats.secrets || 0;
  emitGame('level', {
    li,
    dark: !!def.dark,
    torchT: s.torchT || 0,
    mimics: LVS.mimics,
    fooled: LVS.fooled,
    secrets: stats.secrets,
    secretsTotal: map.secrets.length,
    time: s.playT || 0,
    mode: r.mode,
  });
  if (r.mode === 'daily') dailyRecord(li + 1, 0, 0);
  const add = [];
  if (li === 7) {
    emitGame('finish', { diff: P.diff, iron: r.iron });
    add.push(`<p class="story">${esc(STORY.morvak)}</p>`);
    if (trueEndReady(ddMeta)) {
      emitGame('trueEnd');
      add.push(`<p class="story true">${esc(STORY.trueEnd)}</p>`);
      add.push(
        `<p class="sub">The true ending. Begin <b>New Game+</b> to start again with your Elven Memory, or descend into the Endless Depths.</p>`,
      );
      endExtra('ngp');
    } else {
      const lo = Object.keys(ddMeta.codex.lore || {}).length;
      add.push(
        `<p class="sub">Lore fragments found: ${lo}/${LORE.length}. Gather them all, and every relic, to see the true ending.</p>`,
      );
    }
  }
  add.push(runSummaryHtml(li + 1));
  $('endb').insertAdjacentHTML('beforeend', add.join(''));
}
function runSummaryHtml(depth) {
  const r = runOf();
  if (!r || (r.mode === 'normal' && !r.iron && !r.curses.length)) return '';
  const sc = runScore({ depth, secrets: r.secrets, kills: P.kills, curses: r.curses });
  return `<ul class="sum run"><li><span>Run score${r.curses.length ? ' (curses ×' + curseMult(r.curses) + ')' : ''}</span><b>${sc}</b></li><li><span>Run time</span><b>${fmtT(r.t)}</b></li><li><span>Foes slain in the run</span><b>${P.kills}</b></li></ul>`;
}
// store the best Daily result for today (depth = labyrinths finished)
function dailyRecord(depth, extraT, extraSec) {
  const r = runOf();
  if (!r || r.mode !== 'daily' || !r.day) return;
  const rec = { depth, t: Math.round(r.t + extraT), kills: P.kills, secrets: r.secrets + extraSec };
  rec.score = runScore({ depth, secrets: rec.secrets, kills: rec.kills, curses: [] });
  ddMeta.daily[r.day] = betterDaily(ddMeta.daily[r.day], rec);
  ddMetaSave();
  emitGame('daily', { streak: dailyStreak(ddMeta.daily, dayKey()) });
}

/* ---- death (end of die()): the Daily record, Ironman wipes the run ---- */
function metaOnDeath() {
  const r = runOf();
  if (!r) return;
  if (r.mode === 'daily') dailyRecord(li, (stats.playT || 0) | 0, stats.secrets || 0);
  if (!r.iron) return;
  try {
    localStorage.removeItem(saveSlotKey());
  } catch (e) {}
  levelStartP = null;
  $('endt').textContent = 'Thy run is ended';
  $('endb').insertAdjacentHTML(
    'beforeend',
    `<p class="sub"><b>Ironman:</b> death is final. This run has been wiped. Your Elven Memory (achievements, codex, shards) remains.</p>` +
      runSummaryHtml(li),
  );
  $('endb')
    .querySelectorAll('p.sub')
    .forEach((p) => {
      if (/Rise once more|stubborn folk/.test(p.textContent)) p.remove();
    });
  $('endbtn').textContent = 'Return to the title';
  endAction = 'ironman';
}
// the end card's button for our own end actions (60-puzzles-modals.js asks first)
function endHook(a) {
  if (a === 'ironman') {
    toTitleFresh();
    return true;
  }
  return false;
}
function toTitleFresh() {
  running = false;
  $('hud').hidden = true;
  $('bossbar').hidden = true;
  boot({}); // reads the normal save again (the Ironman run is gone) and shows the title
  if (typeof titleExtras === 'function') titleExtras();
}
// extra buttons on the end card: copy seed link (always) and New Game+ after the true ending
function endExtra(kind) {
  const b = $('endngp');
  if (b) b.hidden = kind !== 'ngp';
}

/* ---- starting a run: mode, Ironman, perks, pre-chosen curses ---- */
// called by newGame() (76-title-pause.js) and by the Daily / seed / New Game+ starts
function runStartHook(p, mode, o) {
  o = o || {};
  p.run = newRun();
  p.run.mode = mode || 'normal';
  if (p.run.mode === 'daily') p.run.day = o.day || dayKey();
  if (o.seedText) p.run.seedText = o.seedText;
  p.run.ngp = o.ngp || 0;
  const forced = ngpCurse(p.run.ngp, runSeed); // New Game+ always carries one curse
  if (p.run.mode !== 'daily') {
    const iron = $('tiron');
    p.run.iron = !!(iron && iron.checked);
    p.run.perks = perksOn(ddMeta);
    if (ddMeta.asc.length) {
      p.run.curses = ddMeta.asc.slice();
      p.run.asked = true;
      previewOf = null; // curses change the map (mimics, traps): never reuse the title backdrop level
    }
    if (forced && !p.run.curses.includes(forced)) p.run.curses = cleanCurses(p.run.curses.concat(forced));
    if (p.run.ngp) previewOf = null;
  }
  if (p.run.perks.includes('potion')) p.potions.minor++;
  if (p.run.perks.includes('torch')) p.torches++;
  if (p.run.perks.includes('stance') && !p.stances.includes('aggressive')) p.stances.push('aggressive');
  return p;
}
function startRun(seed, mode, o) {
  initAudio();
  runSeed = seed >>> 0;
  titleSave = null;
  P = newPlayer();
  runStartHook(P, mode, o);
  pl.fuel = 0;
  pl.torchLit = false;
  closeModal();
  startLevel(0);
  const r = P.run;
  if (r.ngp) {
    const c = ngpCurse(r.ngp, runSeed);
    toast(
      `New Game+ ${r.ngp}: monsters have ${Math.round((ngpScale(r.ngp) - 1) * 100)}% more health and damage, mimics are more common` +
        (c ? `, and the curse “${CURSES[c].n}” is on.` : '.'),
      'bad',
    );
  }
}
// the Daily Descent keeps its own save slot, so it never overwrites the normal save
const saveSlotKey = () => {
  const r = (levelStartP && levelStartP.run) || runOf();
  return r && r.mode === 'daily' ? DAILY_KEY : SAVE_KEY;
};
function readDaily() {
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null'),
      s = raw ? validateSave(raw) : null;
    if (s && s.P.run && s.P.run.mode === 'daily' && s.P.run.day === dayKey()) return s;
    if (raw) localStorage.removeItem(DAILY_KEY); // yesterday's Daily cannot be continued
  } catch (e) {}
  return null;
}
function startDaily() {
  const s = readDaily();
  if (s) {
    initAudio();
    closeModal();
    resumeSave(s);
    return;
  }
  const k = dayKey();
  startRun(dailySeed(k), 'daily', { day: k, seedText: k });
}

/* ---- ascension: the curse picker on entering the Endless Depths ---- */
function ascendGate(n) {
  const r = runOf();
  if (n < 8 || !r || r.asked) return false;
  r.asked = true;
  cursePicker(
    'The Endless Depths',
    'Below the eighth labyrinth the stair goeth on for ever. Take on curses for a higher score, or descend as thou art.',
    (list) => {
      const forced = ngpCurse(r.ngp, runSeed);
      r.curses = forced && !list.includes(forced) ? cleanCurses(list.concat(forced)) : list;
      emitGame('ascend', { n: r.curses.length });
      closeModal();
      startLevel(n);
    },
    r.curses,
  );
  return true;
}

/* ---- test-only API (window.__DD_TEST__.meta when the URL carries ?test) ---- */
function metaTestApi() {
  return {
    meta: () => ddMeta,
    emit: emitGame,
    run: () => runOf(),
    runSeed: () => runSeed,
    startRun: (seed, mode, o) => startRun(seed, mode, o),
    startDaily,
    ascendGate,
    seedLink: () => seedLink(location.href, typeof seedTextNow === 'function' ? seedTextNow() : String(runSeed)),
    completeLevel: () => completeLevel(),
    die: (c) => die(c || 'A test'),
    lootOf: () =>
      map.skeletons
        .concat(map.secrets)
        .map((s) => (s.loot || []).map((it) => (ensureAffixes(it), { k: it.k, id: it.id, a: it.a, af: it.af }))),
    riddles: () => map.puzzles.filter((p) => p.type === 'riddle').map((p) => p.riddle),
    photoEnter: () => (typeof photoEnter === 'function' ? photoEnter() : false),
    photoSave: () => (typeof photoSave === 'function' ? photoSave() : null),
    photoExit: () => typeof photoExit === 'function' && photoExit(),
  };
}
