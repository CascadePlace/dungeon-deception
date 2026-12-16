/* ---------- Elven Memory UI: title extras (Daily Descent, Enter seed, Legacy, Achievements, Codex, Ironman),
   satchel tabs (Achievements, Codex), curse picker, seed links (#seed= / ?seed=) ---------- */
MODALS.push('metam');
(() => {
  const d = document.createElement('div');
  d.id = 'metam';
  d.className = 'modal';
  d.hidden = true;
  d.innerHTML =
    '<div class="card wide" role="dialog" aria-labelledby="metah"><div class="mhead"><h2 id="metah"></h2><button type="button" class="btn sm" id="metax">Back</button></div><div id="metab"></div><p class="sub">Esc to go back.</p></div>';
  document.body.appendChild(d);
  // title: Daily Descent joins the main actions (before Settings); the rest go in the "More ways to play" group
  const prim = document.querySelector('#title .tprim'),
    sec = $('tsub');
  if (prim && sec) {
    prim.insertAdjacentHTML('beforeend', '<button type="button" class="btn" id="bdaily">Daily Descent</button>');
    const bs = $('bset');
    if (bs) prim.appendChild(bs); // Settings last
    $('bkeys').insertAdjacentHTML(
      'beforebegin',
      '<button type="button" class="btn sm" id="bseed">Enter seed</button><button type="button" class="btn sm" id="blegacy">Legacy</button><button type="button" class="btn sm" id="bach">Achievements &amp; Codex</button>',
    );
    sec.insertAdjacentHTML(
      'afterend',
      '<label class="ironl"><input type="checkbox" id="tiron"> <span><b>Ironman</b>: one life. Death ends the run (New game and seeded runs).</span></label><p id="tdaily" class="sub"></p>',
    );
  }
  const tabs = $('mtabs');
  if (tabs)
    tabs.insertAdjacentHTML(
      'beforeend',
      '<button data-a="tab:ach">Achievements</button><button data-a="tab:codex">Codex</button>',
    );
  const eb = document.querySelector('#endc .btns');
  if (eb)
    eb.insertAdjacentHTML(
      'beforeend',
      '<button type="button" class="btn" id="endngp" hidden>New Game+</button><button type="button" class="btn sm" id="endseed">Copy seed link</button>',
    );
})();
let metaFrom = 'title',
  metaCtx = null;
function openMeta(title, html, ctx) {
  metaFrom = modal && modal !== 'metam' ? modal : metaFrom;
  metaCtx = ctx || null;
  $('metah').textContent = title;
  $('metab').innerHTML = html;
  openModal('metam');
  const f = $('metab').querySelector('input,button:not(:disabled)') || $('metax');
  try {
    f.focus({ preventScroll: true });
  } catch (e) {}
}
function metaBack() {
  const c = metaCtx;
  metaCtx = null;
  if (c && c.back) return c.back();
  openModal(metaFrom || 'title');
  if (modal === 'title') {
    titleExtras();
    focusTitle();
  }
}
$('metax').onclick = metaBack;
$('metab').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]');
  if (b && metaCtx && metaCtx.act) metaCtx.act(b.dataset.m, b);
});
// keys while our card is open: Esc goes back; Enter/Space stay with the focused control; nothing reaches the game
document.addEventListener(
  'keydown',
  (e) => {
    if (modal !== 'metam') return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape' && !e.repeat) metaBack();
    else if (e.code === 'Enter' && metaCtx && metaCtx.enter && !e.repeat && metaCtx.enter()) e.preventDefault();
  },
  true,
);

/* ---- title extras: today's Daily line, Continue Daily, the Legacy shard count ---- */
function titleExtras() {
  const k = dayKey(),
    best = ddMeta.daily[k],
    streak = dailyStreak(ddMeta.daily, k),
    cont = readDaily();
  const bd = $('bdaily');
  if (!bd) return;
  bd.textContent = cont ? 'Continue Daily (' + levelDef(cont.li).n + ')' : 'Daily Descent';
  $('tdaily').textContent =
    `Daily Descent ${k}: ` +
    (best
      ? `today's best: ${best.depth} labyrinth${best.depth === 1 ? '' : 's'}, score ${best.score}, ${fmtT(best.t)}.`
      : 'not played yet today.') +
    ` Streak: ${streak} day${streak === 1 ? '' : 's'}. Memory shards: ${ddMeta.shards}.`;
}
$('bdaily').onclick = startDaily;
$('blegacy').onclick = () => openLegacy();
$('bach').onclick = () => openMeta('Achievements & Codex', achHtml() + codexHtml(), {});
$('bseed').onclick = () => openSeedEntry();
$('endseed').onclick = copySeedLink;
$('endngp').onclick = () => {
  const n = ((runOf() && runOf().ngp) || 0) + 1;
  ddMeta.ngp = Math.max(ddMeta.ngp, n);
  ddMetaSave();
  startRun((Math.random() * 1e9) >>> 0, 'normal', { ngp: n });
};

/* ---- achievements ---- */
function achHtml() {
  const got = ACH.filter((a) => ddMeta.ach[a.id]).length;
  return (
    `<h3>Achievements (${got}/${ACH.length})</h3><div class="achlist">` +
    ACH.map((a) => {
      const on = !!ddMeta.ach[a.id];
      return `<div class="ach ${on ? 'on' : ''}"><b>${on ? '★' : '☆'} ${esc(a.n)}</b><small>${esc(a.d)}${on ? ' Unlocked ' + new Date(ddMeta.ach[a.id]).toLocaleDateString() + '.' : ''}</small></div>`;
    }).join('') +
    '</div>'
  );
}
/* ---- codex and bestiary: locked entries show ??? ---- */
function codexHtml() {
  const c = codexCount(ddMeta);
  return (
    `<h3>Codex (${c.n}/${c.t} entries)</h3>` +
    codexCatalog()
      .map(
        (s) =>
          `<h4>${esc(s.title)}</h4><div class="codex">` +
          s.list
            .map((e) =>
              codexSeen(ddMeta, s.sec, e.id)
                ? `<div class="cx on"><b>${esc(e.n)}</b>${e.tell ? `<small>${esc(e.tell)}</small>` : ''}</div>`
                : '<div class="cx"><b>???</b><small>Not yet found.</small></div>',
            )
            .join('') +
          '</div>',
      )
      .join('')
  );
}
// satchel tabs (renderMenu in 60-puzzles-modals.js asks for these)
function metaMenuHtml(tab) {
  return tab === 'ach' ? `<p class="sub">Memory shards: ${ddMeta.shards}.</p>` + achHtml() : codexHtml();
}

/* ---- legacy: spend memory shards on small permanent perks; pre-choose curses once the game is won ---- */
function legacyHtml(msg) {
  const won = Object.keys(ddMeta.st.fin).length > 0;
  return (
    `<p class="sub">Memory shards: <b>${ddMeta.shards}</b> (earned ${ddMeta.earned} in all). Earn them by going deeper, opening secret chambers, unmasking deceptions and unlocking achievements. Perks apply to new runs (not to the Daily Descent).</p>` +
    (msg ? `<p class="sub" role="status">${esc(msg)}</p>` : '') +
    PERK_IDS.map((id) => {
      const p = PERKS[id],
        own = id in ddMeta.perks,
        on = ddMeta.perks[id] === true;
      return own
        ? `<button class="opt ${on ? 'on' : ''}" data-m="tog:${id}"><span class="t"><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span><em>${on ? 'On' : 'Off'}</em></button>`
        : `<button class="opt" data-m="buy:${id}" ${ddMeta.shards >= p.c ? '' : 'disabled'}><span class="k">${p.c}</span><span class="t"><b>${esc(p.n)}</b><small>${esc(p.d)} Costs ${p.c} shards.</small></span><em>Learn</em></button>`;
    }).join('') +
    (won
      ? `<h3>Ascension</h3><p class="sub">Curses for your next new run, from the first labyrinth: ${ddMeta.asc.length ? ddMeta.asc.map((k) => CURSES[k].n).join(', ') + ' (score ×' + curseMult(ddMeta.asc) + ')' : 'none'}.</p><button class="btn sm" data-m="asc">Choose curses</button>`
      : '<p class="sub">Defeat King Morvak to choose ascension curses from the title.</p>')
  );
}
function openLegacy(msg) {
  openMeta('Legacy: Elven Memory', legacyHtml(msg), {
    act(a) {
      const [k, id] = a.split(':');
      let m = '';
      if (k === 'buy') {
        const err = perkBuy(ddMeta, id);
        m = err || PERKS[id].n + ' learnt.';
        if (!err) emitGame('perk', { id });
      } else if (k === 'tog') ddMeta.perks[id] = !ddMeta.perks[id];
      else if (k === 'asc')
        return cursePicker(
          'Ascension curses',
          'These curses apply to your next new run from the first labyrinth.',
          (list) => {
            ddMeta.asc = list;
            ddMetaSave();
            openLegacy('Curses set.');
          },
          ddMeta.asc,
          () => openLegacy(),
        );
      ddMetaSave();
      $('metab').innerHTML = legacyHtml(m);
    },
  });
}

/* ---- the curse picker (entering the Endless Depths, or Ascension from the title) ---- */
function cursePicker(title, lede, done, cur, back) {
  const sel = new Set(cur || []);
  const html = () =>
    `<p class="sub">${esc(lede)}</p>` +
    CURSE_IDS.map(
      (k) =>
        `<button class="opt ${sel.has(k) ? 'on' : ''}" data-m="c:${k}" aria-pressed="${sel.has(k)}"><span class="k">×${(1 + CURSES[k].m).toFixed(2).replace(/0$/, '')}</span><span class="t"><b>${esc(CURSES[k].n)}</b><small>${esc(CURSES[k].d)}</small></span><em>${sel.has(k) ? 'Cursed' : 'Off'}</em></button>`,
    ).join('') +
    `<p class="sub">Score multiplier: <b>×${curseMult([...sel])}</b></p><div class="btns"><button class="btn ember" data-m="go">${sel.size ? 'Accept the curses' : 'No curses'}</button></div>`;
  openMeta(title, html(), {
    act(a) {
      if (a === 'go') return done(CURSE_IDS.filter((k) => sel.has(k)));
      const k = a.slice(2);
      sel.has(k) ? sel.delete(k) : sel.add(k);
      $('metab').innerHTML = html();
      const b = $('metab').querySelector(`[data-m="c:${k}"]`);
      if (b) b.focus({ preventScroll: true });
    },
    back: back || (() => done(CURSE_IDS.filter((k) => sel.has(k)))),
  });
}

/* ---- seeds: enter one on the title, follow a link, copy a link ---- */
function openSeedEntry(pre, why) {
  const has = !!readSave();
  openMeta(
    'Play a seeded run',
    (why ? `<p class="sub">${esc(why)}</p>` : '') +
      `<p class="sub">Everyone who plays the same seed gets the same labyrinths, loot, riddles, mimics, traps, pedlar stock and bonus objectives. Type a number or any word.</p>` +
      `<label class="seedl">Seed <input id="seedin" type="text" maxlength="64" autocomplete="off" spellcheck="false" value="${esc(pre || '')}"></label>` +
      (has
        ? '<p class="sub bad">Starting a seeded run will overwrite your saved game. This cannot be undone.</p>'
        : '') +
      `<div class="btns"><button class="btn ember" data-m="go">${has ? 'Overwrite and start' : 'Start the run'}</button></div>`,
    {
      act(a) {
        if (a === 'go') goSeed();
      },
      enter() {
        if (document.activeElement && document.activeElement.id === 'seedin') return (goSeed(), true);
        return false;
      },
    },
  );
}
function goSeed() {
  const t = ($('seedin').value || '').trim(),
    s = seedFromText(t);
  if (s == null) {
    $('seedin').focus();
    return;
  }
  startRun(s, 'seed', { seedText: t });
}
function seedTextNow() {
  const r = runOf();
  return (r && (r.seedText || (r.mode === 'daily' && r.day))) || String(runSeed >>> 0);
}
function copySeedLink() {
  const url = seedLink(location.href, seedTextNow()),
    done = (ok) => {
      const b = $('endseed');
      if (b) b.textContent = ok ? 'Link copied' : 'Copy failed';
      if (!ok)
        $('endb').insertAdjacentHTML(
          'beforeend',
          `<p class="sub">Seed link: <input class="seedcopy" readonly value="${esc(url)}"></p>`,
        );
      setTimeout(() => b && (b.textContent = 'Copy seed link'), 2500);
    };
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      done(ok);
    } catch (e) {
      done(false);
    }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(url).then(() => done(true), fallback);
    else fallback();
  } catch (e) {
    fallback();
  }
  return url;
}
// at boot: a #seed= or ?seed= link asks before starting (and warns when a save would be overwritten)
function seedBoot() {
  const t = seedParam(location.search, location.hash);
  if (t == null) return;
  try {
    history.replaceState(
      null,
      '',
      location.pathname + location.search.replace(/([?&])seed=[^&]*&?/, '$1').replace(/[?&]$/, ''),
    );
  } catch (e) {}
  openSeedEntry(t, `You followed a link to a shared run with seed “${t}”.`);
}
addEventListener('hashchange', () => {
  if (modal === 'title') seedBoot();
});
(function waitTitle(n) {
  if (modal === 'title') {
    titleExtras();
    seedBoot();
  } else if (n < 200) setTimeout(() => waitTitle(n + 1), 50);
})(0);
