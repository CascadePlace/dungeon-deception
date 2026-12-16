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
const MODALS = ['title', 'enc', 'menu', 'loot', 'puz', 'endc'];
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
}
function toast(msg, cls) {
  const box = $('toasts');
  const d = document.createElement('div');
  d.className = 'toast ' + (cls || '');
  d.textContent = msg;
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
    taken = (hits * 0.8 * m.dmg * 30) / (30 + armor()),
    r = taken / Math.max(1, P.hp);
  return r < 0.25
    ? ['Meagre', 'low']
    : r < 0.6
      ? ['A fair match', 'even']
      : r < 1
        ? ['Perilous', 'high']
        : ['Most deadly', 'deadly'];
}
function openEncounter(m) {
  encM = m;
  $('ek').textContent = m.boss
    ? 'The warden of this labyrinth' + guardNote()
    : m.kind === 'orc'
      ? 'An orc barreth thy path'
      : 'A goblin creepeth nigh';
  $('en').textContent = m.name;
  $('ed').textContent =
    `${m.boss ? 'Boss' : m.kind === 'orc' ? 'Orc' : 'Goblin'} · ${Math.ceil(m.hp)} health · striketh for about ${Math.round(m.dmg)}${m.boss ? ' · beware its ground slam: leap with Shift' + (m.kind === 'orc' ? ' · it casteth binding circles' : '') : m.kind === 'orc' ? ' · its slam sendeth forth a shockwave: leap it · it casteth binding circles: step forth ere they close' : ' · it hurleth daggers from afar: sidestep or parry them'}`;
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
    ? items.map((it) => `<li><span class="ic ${it.k}"></span>${esc(itemLabel(it))}</li>`).join('')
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
function openRiddle(title, onOk) {
  const tok = ++puzToken;
  const r = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  const opts = r[1].map((t, i) => ({ t, ok: i === 0 })).sort(() => Math.random() - 0.5);
  $('pzt').textContent = title;
  $('pzq').textContent = '“' + r[0] + '”';
  $('pzs').textContent = 'Answer with a click or keys 1–3. A false answer springeth a trap.';
  $('pzb').className = 'opts';
  $('pzb').innerHTML = opts
    .map((o, i) => `<button class="btn" data-i="${i}"><span class="k">${i + 1}</span>${esc(o.t)}</button>`)
    .join('');
  openModal('puz');
  puzToken = tok;
  puzCtx = {
    pick(i) {
      const o = opts[i];
      if (!o) return;
      if (o.ok) {
        closeModal();
        onOk();
      } else {
        SFX.fail();
        toast('Thou art mistaken! Darts hiss forth from the walls.', 'bad');
        closeModal();
        hurtPlayer(8 + li * 2, null, 'Darts from a riddle door');
        if (P.hp > 0 && modal === null) openRiddle(title, onOk);
      }
    },
  };
}
function openRunes(pz) {
  const n = Math.min(7, 3 + Math.floor(li / 2)),
    seq = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
  let inp = 0,
    phase = 'show';
  $('pzt').textContent = 'The rune altar';
  $('pzq').textContent = 'Mark the runes as they flare, then touch them in the selfsame order.';
  $('pzb').className = 'runes';
  $('pzb').innerHTML = RUNES.map(
    (d, i) =>
      `<button class="rune" data-i="${i}" disabled aria-label="Rune ${i + 1}"><svg viewBox="0 0 40 40"><path d="${d}"/></svg></button>`,
  ).join('');
  openModal('puz');
  const tok = ++puzToken;
  const btns = [...$('pzb').children];
  const flash = (i) => {
    btns[i].classList.add('lit');
    SFX.rune(i);
    setTimeout(() => btns[i].classList.remove('lit'), 380);
  };
  const play = () => {
    phase = 'show';
    $('pzs').textContent = `Watch thou closely… (${seq.length} runes)`;
    btns.forEach((b) => (b.disabled = true));
    seq.forEach((r, k) =>
      setTimeout(
        () => {
          if (tok === puzToken) flash(r);
        },
        700 + k * 640,
      ),
    );
    setTimeout(
      () => {
        if (tok !== puzToken) return;
        phase = 'input';
        inp = 0;
        $('pzs').textContent = 'Thy turn: touch the runes in order (or keys 1–6).';
        btns.forEach((b) => (b.disabled = false));
      },
      700 + seq.length * 640,
    );
  };
  puzCtx = {
    pick(i) {
      if (phase !== 'input' || i < 0 || i > 5) return;
      flash(i);
      if (seq[inp] === i) {
        inp++;
        if (inp === seq.length) {
          phase = 'done';
          $('pzs').textContent = 'The runes hum in sweet harmony.';
          setTimeout(() => {
            if (tok !== puzToken) return;
            closeModal();
            solvePuzzle(pz);
          }, 500);
        }
      } else {
        phase = 'fail';
        SFX.fail();
        $('pzs').textContent = 'A false rune! The altar flareth and burneth thee.';
        hurtPlayer(5 + li * 2, null, 'A burning rune altar');
        if (P.hp <= 0) return;
        setTimeout(() => {
          if (tok !== puzToken) return;
          for (let k = 0; k < seq.length; k++) seq[k] = Math.floor(Math.random() * 6);
          play();
        }, 1200);
      }
    },
  };
  play();
}
const pzStatus = (t) => {
  $('pzs').textContent = t;
};
function pzShake(el) {
  el.classList.remove('no');
  void el.getBoundingClientRect();
  el.classList.add('no');
}
function openRelics(pz) {
  const n = pz.ids.length,
    have = pz.ids.filter((r) => pz.held[r]).length,
    all = have === n;
  let placed = [],
    busy = false;
  $('pzt').textContent = 'The shrine of relics';
  $('pzq').textContent = pz.hint;
  const render = () => {
    $('pzb').className = 'relics';
    $('pzb').innerHTML =
      `<div class="sockets">${Array.from({ length: n }, (_, j) => `<div class="sock${placed[j] ? ' full' : ''}"><span class="ord">${j === n - 1 ? 'Last' : ORD[j]}</span>${placed[j] ? relicIcon(placed[j]) : ''}</div>`).join('')}</div>` +
      `<div class="tray">${pz.ids.map((r, i) => (pz.held[r] ? `<button class="piece" data-p="${i}" ${!all || busy || placed.includes(r) ? 'disabled' : ''}>${relicIcon(r)}<small><span class="k">${i + 1}</span>${RELICS[r].n}</small></button>` : '<div class="piece miss"><b>?</b><small>Not yet found</small></div>')).join('')}</div>` +
      (all
        ? `<div class="btns"><button class="btn" data-x="clear" ${placed.length && !busy ? '' : 'disabled'}>Take back the relics</button></div>`
        : '');
  };
  openModal('puz');
  const tok = ++puzToken;
  render();
  pzStatus(
    all
      ? `Click the relics (or keys 1–${n}) to set them in the sockets, from left to right.`
      : `Thou hast found ${have} of ${n} relics. The rest lie hidden in this labyrinth: seek the golden marks upon thy map.`,
  );
  puzCtx = {
    piece(i) {
      const r = pz.ids[i];
      if (!all || busy || !r || placed.includes(r)) return;
      placed.push(r);
      SFX.rune(placed.length + 1);
      render();
      if (placed.length < n) return;
      busy = true;
      render();
      if (placed.every((x, j) => x === pz.order[j])) {
        pzStatus('The relics blaze with holy light!');
        setTimeout(() => {
          if (tok !== puzToken) return;
          closeModal();
          placeRelics3D(pz);
          solvePuzzle(pz);
        }, 900);
      } else {
        SFX.fail();
        pzStatus('The relics flicker and fall dark. That is not the order the shrine demandeth.');
        setTimeout(() => {
          if (tok !== puzToken) return;
          placed = [];
          busy = false;
          render();
          pzStatus('Read thou the inscription anew, and try once more.');
        }, 1500);
      }
    },
    pick(i) {
      this.piece(i);
    },
    extra(x) {
      if (x === 'clear' && !busy) {
        placed = [];
        render();
      }
    },
  };
}
function placeRelics3D(pz) {
  pz.spin = pz.spin || [];
  const S = pz.obj.userData.sockets;
  pz.order.forEach((r, j) => {
    const o = makeRelic(r);
    o.position.set(S[j], 1.2, 0.42);
    pz.obj.add(o);
    pz.spin.push({ o, v: 1.3, ax: 'y' });
  });
}
function openMosaic(pz) {
  const C = pz.cols,
    Rw = pz.rows,
    N = C * Rw,
    url = mosaicURL(pz.pic),
    tray = shuffleM(Array.from({ length: N }, (_, i) => i)),
    done = new Array(N).fill(false);
  let sel = -1,
    fin = false;
  $('pzt').textContent = 'The broken mosaic';
  $('pzq').textContent =
    `“${MOSAICS[pz.pic].n}” lieth shattered. Take up a tile, then set it in its rightful place within the frame.`;
  const box = $('pzb');
  box.className = 'mosaic';
  box.innerHTML =
    `<div class="mframe" style="grid-template-columns:repeat(${C},1fr);grid-template-rows:repeat(${Rw},1fr)"><img alt="">${Array.from({ length: N }, (_, i) => `<button class="mslot" data-s="${i}" aria-label="Empty space ${i + 1}"></button>`).join('')}</div>` +
    `<div class="tray">${tray.map((p, k) => `<button class="mpiece" data-p="${p}" style="aspect-ratio:${300 / C / (200 / Rw)};width:${C < 3 ? 128 : 96}px" aria-label="Tile ${k + 1}"><span class="k">${k + 1}</span></button>`).join('')}</div>`;
  box.querySelector('img').src = url;
  const bg = (el, p) => {
    el.style.backgroundImage = `url("${url}")`;
    el.style.backgroundSize = `${C * 100}% ${Rw * 100}%`;
    el.style.backgroundPosition = `${C > 1 ? ((p % C) / (C - 1)) * 100 : 0}% ${Rw > 1 ? (Math.floor(p / C) / (Rw - 1)) * 100 : 0}%`;
  };
  box.querySelectorAll('.mpiece').forEach((el) => bg(el, +el.dataset.p));
  openModal('puz');
  pzWide(true);
  const tok = ++puzToken;
  pzStatus(`The faint picture showeth where each tile belongeth. Keys 1–${N} take up a tile.`);
  puzCtx = {
    piece(p) {
      if (fin || done[p]) return;
      sel = sel === p ? -1 : p;
      box.querySelectorAll('.mpiece').forEach((el) => el.classList.toggle('sel', +el.dataset.p === sel));
      SFX.pick();
    },
    pick(k) {
      if (k < N) this.piece(tray[k]);
    },
    slot(s) {
      if (fin || done[s]) return;
      if (sel < 0) {
        pzStatus('First take up a tile from below.');
        return;
      }
      const el = box.querySelector(`.mslot[data-s="${s}"]`);
      if (sel !== s) {
        SFX.fail();
        pzShake(el);
        pzStatus('That tile fitteth not there. Compare it with the faint picture.');
        return;
      }
      done[s] = true;
      bg(el, s);
      el.classList.add('full');
      el.setAttribute('aria-label', 'Placed tile');
      const pe = box.querySelector(`.mpiece[data-p="${s}"]`);
      pe.disabled = true;
      pe.classList.remove('sel');
      pe.classList.add('used');
      sel = -1;
      SFX.rune(s);
      const left = done.filter((x) => !x).length;
      if (left) {
        pzStatus(`It fitteth! ${left} tile${left > 1 ? 's' : ''} to go.`);
        return;
      }
      fin = true;
      box.querySelector('.mframe').classList.add('whole');
      pzStatus('The mosaic is made whole once more!');
      setTimeout(() => {
        if (tok !== puzToken) return;
        closeModal();
        finishMosaic(pz);
        solvePuzzle(pz);
      }, 1100);
    },
  };
}
function finishMosaic(pz) {
  const t = muralTex(pz, true);
  pz.mat.map = t;
  pz.mat.emissiveMap = t;
  pz.mat.emissiveIntensity = 0.3;
  pz.mat.needsUpdate = true;
}
function openGears(pz) {
  const L = gearLayout(pz),
    K = pz.sizes.length,
    placed = new Array(K).fill(false);
  let sel = -1,
    fin = false;
  let pool = pz.sizes.slice();
  if (pz.decoy) {
    const d = [16, 22, 28, 34, 40].find((s) => !pz.sizes.includes(s));
    if (d) pool.push(d);
  }
  pool = shuffleM(pool.map((r, id) => ({ r, id, used: false })));
  const SC = 1.25,
    maxR = Math.max(...L.rs),
    W = L.span + 12,
    H = maxR * 2 + 12;
  $('pzt').textContent = 'The gear mechanism';
  $('pzq').textContent =
    'The crank turneth, but its gears lie scattered. Rebuild the gear train outward from the crank; each gear must fill its worn outline.';
  const box = $('pzb');
  box.className = 'gearsP';
  box.innerHTML =
    `<svg class="gtrain" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" style="width:${Math.round(W * SC)}px">` +
    `<g transform="translate(${L.xs[0]} 0)"><g class="spin" style="--d:2.5s">${gearSVG(20, '#a4a4ac')}</g><circle r="2.5" fill="#eee"/></g>` +
    pz.sizes
      .map(
        (r, j) =>
          `<g class="slotg" data-s="${j}" transform="translate(${L.xs[j + 1]} 0)"><g class="ghostg"><circle r="${r}" class="ghost"/><circle r="3" fill="#9a8a70"/></g><g class="gearg"><g class="spin${j % 2 ? '' : ' rev'}" style="--d:${(r / 8).toFixed(2)}s">${gearSVG(r)}</g></g></g>`,
      )
      .join('') +
    '</svg>' +
    `<div class="tray">${pool.map((g, k) => `<button class="gpiece" data-p="${g.id}" aria-label="Gear ${k + 1}"><svg viewBox="${-g.r - 2} ${-g.r - 2} ${2 * g.r + 4} ${2 * g.r + 4}" style="width:${Math.round((2 * g.r + 4) * SC)}px">${gearSVG(g.r)}</svg><span class="k">${k + 1}</span></button>`).join('')}</div>`;
  const mark = () =>
    box.querySelectorAll('.gpiece').forEach((el) => {
      const g = pool.find((o) => o.id === +el.dataset.p);
      el.classList.toggle('sel', g.id === sel);
      el.disabled = g.used || fin;
      el.classList.toggle('used', g.used);
    });
  openModal('puz');
  pzWide(true);
  const tok = ++puzToken;
  pzStatus(`Take up a gear (or keys 1–${pool.length}), then click the peg whereon it belongeth.`);
  const bad = (el, msg) => {
    SFX.fail();
    pzShake(el.querySelector('.ghost'));
    pzStatus(msg);
  };
  puzCtx = {
    piece(id) {
      if (fin) return;
      const g = pool.find((o) => o.id === id);
      if (!g || g.used) return;
      sel = sel === id ? -1 : id;
      mark();
      SFX.pick();
    },
    pick(k) {
      if (pool[k]) this.piece(pool[k].id);
    },
    slot(j) {
      if (fin || placed[j]) return;
      if (sel < 0) {
        pzStatus('First take up a gear from the pile.');
        return;
      }
      const g = pool.find((o) => o.id === sel),
        next = placed.indexOf(false),
        el = box.querySelector(`.slotg[data-s="${j}"]`);
      if (j !== next) {
        bad(el, 'Power floweth from the crank. Fill first the empty peg nearest the turning gears.');
        return;
      }
      if (g.r !== pz.sizes[j]) {
        bad(
          el,
          g.r > pz.sizes[j] ? 'Too great: it jammeth against its neighbours.' : 'Too small: its teeth cannot reach.',
        );
        return;
      }
      placed[j] = true;
      g.used = true;
      sel = -1;
      el.classList.add('on');
      mark();
      SFX.lever();
      const left = placed.filter((x) => !x).length;
      if (left) {
        pzStatus(`It mesheth and turneth! ${left} more peg${left > 1 ? 's' : ''} to fill.`);
        return;
      }
      fin = true;
      mark();
      pzStatus('Clank… whirr… the whole contraption spinneth to life!');
      setTimeout(() => {
        if (tok !== puzToken) return;
        closeModal();
        gears3D(pz);
        solvePuzzle(pz);
      }, 1300);
    },
  };
}
function gears3D(pz) {
  const L = pz.L;
  pz.spin = pz.spin || [];
  pz.spin.push({ o: pz.crank, v: -1.6, ax: 'z' });
  pz.sizes.forEach((s, j) => {
    const r = s / 100,
      g = makeGear3D(r);
    g.position.set(L.xs[j + 1] / 100, 1.6, 0.14);
    g.rotation.z = j * 0.3;
    pz.obj.add(g);
    pz.spin.push({ o: g, v: ((j % 2 ? -1 : 1) * 1.6 * 0.2) / r, ax: 'z' });
  });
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
  $('endt').textContent = 'Thou hast fallen';
  $('endb').innerHTML =
    `<ul class="sum"><li><span>Cause of death</span><b>${esc(cause || 'Unknown')}</b></li><li><span>Labyrinth reached</span><b>${li + 1}: ${esc(def.n)}</b></li>${levelSummaryRows()}</ul>` +
    `<p class="sub">The dungeon claimeth another wanderer… yet elves are a stubborn folk. Rise once more at the threshold of <b>${esc(def.n)}</b> bearing the gear thou hadst when first thou camest in. Gold and items found on this attempt are lost.</p>`;
  $('endbtn').textContent = 'Rise once more';
  endAction = 'retry';
  openModal('endc');
}
function completeLevel() {
  SFX.portal();
  const nd = levelDef(li + 1);
  $('endt').textContent = 'Thou hast escaped the labyrinth';
  $('endb').innerHTML =
    `<p class="sub">Thou steppest through the portal and leavest <b>${esc(def.n)}</b> behind.</p><ul class="sum">${levelSummaryRows()}</ul><p class="sub">Hereafter: <b>${esc(nd.n)}</b>${nd.dark ? '. A lightless labyrinth; bring torches.' : '.'}</p>`;
  $('endbtn').textContent = 'Descend ever deeper';
  endAction = 'next';
  openModal('endc');
}
function renderMenu() {
  const W = WEAP[P.equip.weapon];
  $('mstats').textContent =
    `Level ${P.lvl} · ${Math.ceil(P.hp)}/${maxHp()} health · ${W.n} (${W.dmg} damage) · Armour ${armor()} · ${P.coins} gold`;
  [...$('mtabs').children].forEach((b) => b.classList.toggle('on', b.dataset.a === 'tab:' + mtab));
  let h = '';
  if (mtab === 'combat') {
    h =
      '<h3>Choose the attack thy left click unleasheth</h3>' +
      ATT_ORDER.map((id, i) => {
        const a = ATT[id],
          has = P.learned.includes(id),
          on = P.attack === id;
        return `<button class="opt ${on ? 'on' : ''}" ${has ? `data-a="att:${id}"` : 'disabled'}><span class="k">${i + 1}</span><span class="t"><b>${a.n}</b><small>${has ? `${a.desc} ${Math.round(a.mult * 100)}% power${a.hits.length > 1 ? ' ×' + a.hits.length : ''}, ${(a.cd / W.spd).toFixed(1)}s recovery.` : `Learnt at level ${a.lv}, or sooner from a scroll of ancient arts.`}</small></span>${on ? '<em>Active</em>' : ''}</button>`;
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
          return `<button class="opt" ${has && cd <= 0 ? `data-a="tech:${id}"` : 'disabled'}><span class="k">${t.key}</span><span class="t"><b>${t.n}</b><small>${has ? t.desc + (cd > 0 ? ` Ready in ${Math.ceil(cd)}s.` : '') : 'Learnt at level ' + t.lv + '.'}</small></span>${has && cd <= 0 ? '<em>Use</em>' : ''}</button>`;
        })
        .join('');
  } else if (mtab === 'potions') {
    h =
      ['minor', 'greater']
        .map(
          (k) =>
            `<button class="opt" ${P.potions[k] > 0 ? `data-a="pot:${k}"` : 'disabled'}><span class="k">${P.potions[k] || 0}</span><span class="t"><b>${potName(k)}</b><small>Restoreth ${k === 'greater' ? 80 : 35} health.${P.potions[k] > 0 ? '' : ' Thou hast none.'}</small></span>${P.potions[k] > 0 ? '<em>Quaff</em>' : ''}</button>`,
        )
        .join('') +
      `<h3>Torchlight</h3><button class="opt" data-a="torch"><span class="k">${P.torches}</span><span class="t"><b>${pl.torchLit ? 'Snuff out thy torch' : 'Kindle a torch'}</b><small>${pl.torchLit ? `Thy torch hath about ${Math.ceil(pl.fuel)}s of flame left.` : P.torches > 0 || pl.fuel > 0 ? 'Each torch burneth nigh on three minutes. Dark labyrinths are deadly without one.' : 'Thou carriest no torches. Take burning ones from the wall sconces with Enter.'}</small></span><em>${pl.torchLit ? 'Snuff' : 'Kindle'}</em></button>`;
  } else if (mtab === 'spells') h = spellsMenuHtml();
  else {
    h =
      '<h3>Arms</h3>' +
      P.weapons
        .map((id) => {
          const w = WEAP[id],
            on = P.equip.weapon === id;
          return `<button class="opt ${on ? 'on' : ''}" data-a="eqw:${id}"><span class="t"><b>${w.n}</b><small>${w.dmg} damage · reach ${w.reach} · speed ${Math.round(w.spd * 100)}%${w.fire ? ' · setteth goblins and orcs aflame · burneth thy torches' : ''}</small></span>${on ? '<em>Wielded</em>' : ''}</button>`;
        })
        .join('') +
      '<h3>Garb</h3>' +
      (P.gear.length
        ? P.gear
            .map((id) => {
              const g = GEAR[id],
                on = P.equip[g.s] === id;
              return `<button class="opt ${on ? 'on' : ''}" data-a="eqg:${id}"><span class="t"><b>${g.n}</b><small>${g.s === 'head' ? 'Head' : g.s === 'body' ? 'Body' : 'Feet'} · +${g.ar} armour${g.spd ? ' · +' + Math.round(g.spd * 100) + '% speed' : ''}${g.hp ? ' · +' + g.hp + ' max health' : ''}</small></span><em>${on ? 'Worn (click to doff)' : 'Don'}</em></button>`;
            })
            .join('')
        : '<p class="sub">Thou hast no garb yet. Search the bones of the dead and secret coffers.</p>') +
      `<p class="sub">Beasts slain in all: ${P.kills}. Experience: ${Math.floor(P.xp)} / ${xpNeed(P.lvl)} to level ${P.lvl + 1}.</p>`;
  }
  $('mbody').innerHTML = h;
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
  const d = b.dataset;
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
  closeModal();
  if (endAction === 'next') {
    startLevel(li + 1);
  } else {
    P = JSON.parse(JSON.stringify(levelStartP));
    startLevel(li);
  }
};
