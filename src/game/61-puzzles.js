/* ---------- puzzle modals: runes, relic shrine, mosaic, gears, light-beam mirrors, weight scale ----------
   Generators and solvability checks are pure, in 44-puzzle-gen.js. Puzzle assist (getSetting('puzzleAssist')):
   slower runes with unlimited replays, no damage on a failure, the mosaic guide stays, an extra lever hint. */
const PEG_KEYS = ['KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE'],
  PEG_N = ['A', 'B', 'C', 'D', 'E'];
// the altar puzzles share one interactable in 45-world.js
function altarLabel(pz) {
  if (pz.type === 'mirrors') return 'Study the mirror altar';
  if (pz.type === 'scale') return 'Approach the scale of judgement';
  if (pz.type === 'plates') return 'Study the vault of pressure plates';
  return 'Lay hands upon the rune altar';
}
function openAltar(pz) {
  if (pz.type === 'mirrors' && pz.mir) openMirrors(pz);
  else if (pz.type === 'scale' && pz.scale) openScale(pz);
  else if (pz.type === 'plates' && pz.plates) openPlates(pz);
  else openRunes(pz);
}
// a puzzle failure: hurts, unless puzzle assist is on
function pzFailHurt(dmg, cause) {
  if (pzAssist()) return false;
  hurtPlayer(dmg, null, cause);
  return P.hp <= 0;
}
$('pzb').addEventListener('contextmenu', (e) => {
  if (puzCtx && puzCtx.rclick) {
    e.preventDefault();
    const b = e.target.closest('[data-p]');
    puzCtx.rclick(b ? +b.dataset.p : -1);
  }
});

/* ---- runes: visible numbers 1-6, "Show again", the same sequence again after a mistake ---- */
function openRunes(pz) {
  const assist = pzAssist(),
    n = Math.min(7, 3 + Math.floor(li / 2));
  if (!pz.seq || pz.seq.length !== n) {
    const rr = typeof gRng === 'function' ? gRng('runes', hostKey(pz)) : Math.random;
    pz.seq = Array.from({ length: n }, () => Math.floor(rr() * 6));
  }
  const seq = pz.seq,
    gap = assist ? 1050 : 640,
    litT = assist ? 650 : 380;
  if (pz.replays == null) pz.replays = 2;
  let inp = 0,
    phase = 'show';
  $('pzt').textContent = 'The rune altar';
  $('pzq').textContent = 'Watch the runes light up, then press them in the same order.';
  $('pzb').className = 'runes';
  const againLbl = () =>
    assist ? 'Show again' : pz.replays > 0 ? `Show again (${pz.replays} left)` : 'Show again (none left)';
  $('pzb').innerHTML =
    RUNES.map(
      (d, i) =>
        `<button class="rune" data-i="${i}" disabled aria-label="Rune ${i + 1}"><svg viewBox="0 0 40 40"><path d="${d}"/></svg><span class="rn">${i + 1}</span></button>`,
    ).join('') + `<div class="btns rbtns"><button class="btn sm" data-x="again">${againLbl()}</button></div>`;
  openModal('puz');
  const tok = ++puzToken;
  const btns = [...$('pzb').querySelectorAll('.rune')],
    again = $('pzb').querySelector('[data-x="again"]');
  const flash = (i) => {
    btns[i].classList.add('lit');
    SFX.rune(i);
    setTimeout(() => btns[i].classList.remove('lit'), litT);
  };
  const play = () => {
    phase = 'show';
    inp = 0;
    pzStatus(`Watch closely… (${seq.length} runes)`);
    btns.forEach((b) => (b.disabled = true));
    again.disabled = true;
    seq.forEach((r, k) => setTimeout(() => tok === puzToken && flash(r), 700 + k * gap));
    setTimeout(
      () => {
        if (tok !== puzToken) return;
        phase = 'input';
        pzStatus('Your turn: press the runes in order (or keys 1–6).');
        btns.forEach((b) => (b.disabled = false));
        again.textContent = againLbl();
        again.disabled = !assist && pz.replays <= 0;
      },
      700 + seq.length * gap,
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
          pzStatus('The runes hum in sweet harmony.');
          setTimeout(() => {
            if (tok !== puzToken) return;
            closeModal();
            solvePuzzle(pz);
          }, 500);
        }
      } else {
        phase = 'fail';
        SFX.fail();
        pzStatus(
          assist
            ? 'Wrong rune. Watch the same runes once more.'
            : 'Wrong rune! The altar flares and burns you. Watch the same runes once more.',
        );
        if (pzFailHurt(5 + li * 2, 'A burning rune altar')) return;
        setTimeout(() => tok === puzToken && play(), 1300);
      }
    },
    extra(x) {
      if (x !== 'again' || phase !== 'input' || (!assist && pz.replays <= 0)) return;
      if (!assist) pz.replays--;
      play();
    },
  };
  play();
}

/* ---- relic shrine: an ordering riddle (partial clues, exactly one order fits) ---- */
function openRelics(pz) {
  const n = pz.ids.length,
    have = pz.ids.filter((r) => pz.held[r]).length,
    all = have === n;
  let placed = [],
    busy = false;
  $('pzt').textContent = 'The shrine of relics';
  const clues = pz.rc ? pz.rc.text : [pz.hint];
  $('pzq').innerHTML =
    `The shrine readeth:<ul class="clues">${clues.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` +
    `<small class="sub">Sockets are counted from the left. Every clue is true, and only one order fits them all.</small>`;
  const render = () => {
    $('pzb').className = 'relics';
    $('pzb').innerHTML =
      `<div class="sockets">${Array.from({ length: n }, (_, j) => `<div class="sock${placed[j] ? ' full' : ''}"><span class="ord">${j === n - 1 ? 'Last' : ['First', 'Second', 'Third'][j]}</span>${placed[j] ? relicIcon(placed[j]) : ''}</div>`).join('')}</div>` +
      `<div class="tray">${pz.ids.map((r, i) => (pz.held[r] ? `<button class="piece" data-p="${i}" ${!all || busy || placed.includes(r) ? 'disabled' : ''}>${relicIcon(r)}<small><span class="k">${i + 1}</span>${RELICS[r].n}</small></button>` : '<div class="piece miss"><b>?</b><small>Not yet found</small></div>')).join('')}</div>` +
      (all
        ? `<div class="btns"><button class="btn" data-x="clear" ${placed.length && !busy ? '' : 'disabled'}>Take back the relics</button></div>`
        : '');
  };
  openModal('puz');
  const tok = ++puzToken;
  render();
  const hid = map.secrets.some((s) => s.relic && pz.ids.includes(s.relic) && !pz.held[s.relic]);
  pzStatus(
    all
      ? `Click the relics (or keys 1–${n}) to set them in the sockets, from left to right.`
      : `You have found ${have} of ${n} relics. Seek the rest in this labyrinth (golden marks on your map).` +
          (hid ? ' One lies in a secret chamber.' : ''),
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
        pzStatus('The relics flicker and fall dark: that order breaks at least one clue.');
        setTimeout(() => {
          if (tok !== puzToken) return;
          placed = [];
          busy = false;
          render();
          pzStatus('Read the inscription again, and try once more.');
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

/* ---- mosaic: the guide fades after level 2 (stays with puzzle assist); from level 5 tiles must be turned upright ---- */
function openMosaic(pz) {
  const C = pz.cols,
    Rw = pz.rows,
    N = C * Rw,
    url = mosaicURL(pz.pic),
    tray = shuffleM(Array.from({ length: N }, (_, i) => i)),
    done = new Array(N).fill(false),
    canRot = !!pz.rot && C === 3, // 3x2 tiles are square, so they can be turned
    rot = tray.map(() => (canRot ? Math.floor(Math.random() * 4) : 0)),
    keepGuide = pz.guide !== false || pzAssist();
  if (canRot && rot.every((r) => r === 0)) rot[0] = 1;
  let sel = -1,
    fin = false;
  $('pzt').textContent = 'The broken mosaic';
  $('pzq').textContent =
    `“${MOSAICS[pz.pic].n}” lies shattered. Take up a tile, then set it in its place within the frame.` +
    (canRot ? ' Some tiles are turned: rotate a tile with R, a right-click or the Rotate button.' : '');
  const box = $('pzb');
  box.className = 'mosaic';
  box.innerHTML =
    `<div class="mframe" style="grid-template-columns:repeat(${C},1fr);grid-template-rows:repeat(${Rw},1fr)"><img alt="" class="${keepGuide ? '' : 'fade'}">${Array.from({ length: N }, (_, i) => `<button class="mslot" data-s="${i}" aria-label="Empty space ${i + 1}"></button>`).join('')}</div>` +
    `<div class="tray">${tray.map((p, k) => `<button class="mpiece" data-p="${p}" style="aspect-ratio:${300 / C / (200 / Rw)};width:${C < 3 ? 128 : 96}px" aria-label="Tile ${k + 1}"><span class="mimg"></span><span class="k">${k + 1}</span></button>`).join('')}</div>` +
    (canRot ? '<div class="btns"><button class="btn sm" data-x="rot">Rotate tile (R)</button></div>' : '');
  box.querySelector('img').src = url;
  const bg = (el, p) => {
    el.style.backgroundImage = `url("${url}")`;
    el.style.backgroundSize = `${C * 100}% ${Rw * 100}%`;
    el.style.backgroundPosition = `${C > 1 ? ((p % C) / (C - 1)) * 100 : 0}% ${Rw > 1 ? (Math.floor(p / C) / (Rw - 1)) * 100 : 0}%`;
  };
  const rotOf = (p) => rot[tray.indexOf(p)];
  const showRot = (p) => {
    const el = box.querySelector(`.mpiece[data-p="${p}"]`);
    el.firstChild.style.transform = rotOf(p) ? `rotate(${rotOf(p) * 90}deg)` : '';
    el.setAttribute('aria-label', `Tile ${tray.indexOf(p) + 1}${canRot ? `, turned ${rotOf(p) * 90} degrees` : ''}`);
  };
  box.querySelectorAll('.mpiece').forEach((el) => {
    bg(el.firstChild, +el.dataset.p);
    showRot(+el.dataset.p);
  });
  openModal('puz');
  pzWide(true);
  const tok = ++puzToken;
  pzStatus(
    (keepGuide
      ? 'The faint picture shows where each tile belongs.'
      : 'Mark the faint picture well: it fades away. Match the tiles by their edges.') + ` Keys 1–${N} take up a tile.`,
  );
  const turn = (p) => {
    if (!canRot || fin || p < 0 || done[p]) return;
    rot[tray.indexOf(p)] = (rotOf(p) + 1) % 4;
    showRot(p);
    SFX.pick();
  };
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
    rclick(p) {
      turn(p >= 0 ? p : sel);
    },
    key(c) {
      if (c !== 'KeyR') return false;
      if (sel < 0) pzStatus(canRot ? 'First take up a tile, then turn it with R.' : 'These tiles need no turning.');
      else turn(sel);
      return true;
    },
    extra(x) {
      if (x === 'rot') this.key('KeyR');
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
        pzStatus('That tile does not fit there.');
        return;
      }
      if (rotOf(s) !== 0) {
        SFX.fail();
        pzShake(el);
        pzStatus('It sits crooked there: turn the tile upright first (R).');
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
        pzStatus(`It fits! ${left} tile${left > 1 ? 's' : ''} to go.`);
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

/* ---- gears: free placement on any peg, decoy gears, a meshing check when every peg is full ---- */
function openGears(pz) {
  const L = gearLayout(pz),
    K = pz.sizes.length,
    dists = gearDists(pz.sizes),
    showGhost = li < 2 || pzAssist();
  const nDec = pz.nDecoy != null ? pz.nDecoy : pz.decoy ? 1 : 0;
  const pool = shuffleM(gearPool(pz.sizes, nDec, Math.random).map((r, id) => ({ r, id })));
  const peg = new Array(K).fill(-1); // pool id on each peg
  let sel = -1,
    fin = false;
  const SC = 1.25,
    maxR = Math.max(...L.rs, ...pool.map((g) => g.r)),
    W = L.span + 12,
    H = maxR * 2 + 12;
  const gr = (id) => pool.find((o) => o.id === id);
  $('pzt').textContent = 'The gear mechanism';
  $('pzq').textContent =
    'The crank turns, but its gears lie scattered. Set a gear on every peg so that each one meshes with its neighbours, all the way from the crank. Not every gear in the pile belongs.';
  const box = $('pzb');
  box.className = 'gearsP';
  const render = () => {
    box.innerHTML =
      `<svg class="gtrain" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" style="width:${Math.round(W * SC)}px">` +
      `<g transform="translate(${L.xs[0]} 0)"><g class="${fin ? 'spin' : ''}" style="--d:2.5s">${gearSVG(20, '#a4a4ac')}</g><circle r="2.5" fill="#eee"/></g>` +
      pz.sizes
        .map((r, j) => {
          const g = peg[j] >= 0 ? gr(peg[j]) : null;
          return (
            `<g class="slotg${g ? ' on' : ''}" data-s="${j}" transform="translate(${L.xs[j + 1]} 0)">` +
            `<g class="ghostg">${showGhost ? `<circle r="${r}" class="ghost"/>` : '<circle r="9" class="ghost"/>'}<circle r="3" fill="#9a8a70"/></g>` +
            (g
              ? `<g class="gearg" style="opacity:1"><g class="${fin ? 'spin' + (j % 2 ? '' : ' rev') : ''}" style="--d:${(g.r / 8).toFixed(2)}s">${gearSVG(g.r)}</g></g>`
              : '') +
            `<text class="pegl" y="${-maxR - 1}" text-anchor="middle">${PEG_N[j]}</text></g>`
          );
        })
        .join('') +
      '</svg>' +
      `<div class="pegs">${pz.sizes.map((_, j) => `<button class="btn sm" data-s="${j}" aria-label="Peg ${PEG_N[j]}: ${peg[j] >= 0 ? 'holds gear ' + (pool.indexOf(gr(peg[j])) + 1) : 'empty'}">Peg ${PEG_N[j]}<small>${peg[j] >= 0 ? ' · gear ' + (pool.indexOf(gr(peg[j])) + 1) : ' · empty'}</small></button>`).join('')}</div>` +
      `<div class="tray">${pool
        .map((g, k) => {
          const used = peg.includes(g.id);
          return `<button class="gpiece${used ? ' used' : ''}${g.id === sel ? ' sel' : ''}" data-p="${g.id}" ${used || fin ? 'disabled' : ''} aria-label="Gear ${k + 1}"><svg viewBox="${-g.r - 2} ${-g.r - 2} ${2 * g.r + 4} ${2 * g.r + 4}" style="width:${Math.round((2 * g.r + 4) * SC)}px">${gearSVG(g.r)}</svg><span class="k">${k + 1}</span></button>`;
        })
        .join('')}</div>`;
  };
  openModal('puz');
  pzWide(true);
  const tok = ++puzToken;
  render();
  pzStatus(
    `Take up a gear (keys 1–${pool.length}), then choose a peg (click it, or keys ${PEG_N[0]}–${PEG_N[K - 1]}). Choose a full peg with no gear in hand to take its gear back.`,
  );
  const check = () => {
    const res = gearChainCheck(
      dists,
      peg.map((id) => (id >= 0 ? gr(id).r : 0)),
    );
    if (res.ok) {
      fin = true;
      SFX.lever();
      render();
      pzStatus('Clank… whirr… the whole contraption spins to life!');
      setTimeout(() => {
        if (tok !== puzToken) return;
        closeModal();
        gears3D(pz);
        solvePuzzle(pz);
      }, 1300);
      return;
    }
    SFX.fail();
    const el = box.querySelector(`.slotg[data-s="${res.bad}"] .gearg`);
    if (el) pzShake(el);
    pzStatus(
      `The chain doesn't mesh: the crank turns, but the gears jam at peg ${PEG_N[res.bad]}. Swap some gears and try again.`,
    );
  };
  puzCtx = {
    piece(id) {
      if (fin) return;
      const g = gr(id);
      if (!g || peg.includes(id)) return;
      sel = sel === id ? -1 : id;
      render();
      SFX.pick();
    },
    pick(k) {
      if (pool[k]) this.piece(pool[k].id);
    },
    key(c) {
      const j = PEG_KEYS.indexOf(c);
      if (j < 0 || j >= K) return false;
      this.slot(j);
      return true;
    },
    slot(j) {
      if (fin || j < 0 || j >= K) return;
      if (sel < 0) {
        if (peg[j] >= 0) {
          peg[j] = -1;
          SFX.pick();
          render();
          pzStatus(`You take the gear back from peg ${PEG_N[j]}.`);
        } else pzStatus('First take up a gear from the pile.');
        return;
      }
      peg[j] = sel;
      sel = -1;
      SFX.lever();
      render();
      const left = peg.filter((x) => x < 0).length;
      if (left) pzStatus(`Gear set on peg ${PEG_N[j]}. ${left} empty peg${left > 1 ? 's' : ''} left.`);
      else check();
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

/* ---- light-beam mirrors: turn the mirrors so the beam from the lamp reaches the crystal ---- */
function openMirrors(pz) {
  const M = pz.mir;
  if (!pz.ori) pz.ori = M.start.slice();
  const ori = pz.ori,
    U = 10;
  let fin = false;
  $('pzt').textContent = 'The mirror altar';
  $('pzq').textContent =
    'A lamp shines from the left. Turn the mirrors so its beam strikes the crystal. Dark pillars block the light.';
  const box = $('pzb');
  box.className = 'mirP';
  const cx = (x) => x * U + U / 2;
  const draw = () => {
    const tr = traceBeam(M, ori);
    const pts = tr.pts.map(([x, y]) => [clamp(cx(x), -U / 2, M.w * U + U / 2), clamp(cx(y), 0, M.h * U)]);
    let s = `<svg viewBox="${-U} 0 ${M.w * U + 2 * U} ${M.h * U}" class="mirsvg" aria-hidden="true">`;
    for (let y = 0; y < M.h; y++)
      for (let x = 0; x < M.w; x++)
        s += `<rect x="${x * U + 0.3}" y="${y * U + 0.3}" width="${U - 0.6}" height="${U - 0.6}" class="mcell"/>`;
    s += `<rect x="${-U + 1}" y="${M.row * U + 2}" width="${U - 3}" height="${U - 4}" rx="1.5" class="lamp"/>`;
    s += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="beam${tr.hit ? ' hit' : ''}"/>`;
    M.cells.forEach((c, i) => {
      const x = i % M.w,
        y = Math.floor(i / M.w);
      if (c === '#')
        s += `<rect x="${x * U + 2}" y="${y * U + 2}" width="${U - 4}" height="${U - 4}" rx="1" class="pillar"/>`;
      else if (c === 'C')
        s += `<path d="M${cx(x)} ${y * U + 1.5}L${x * U + 8.5} ${cx(y)}L${cx(x)} ${y * U + 8.5}L${x * U + 1.5} ${cx(y)}Z" class="crystal${tr.hit ? ' lit' : ''}"/>`;
      else if (c === 'm') {
        const o = ori[M.mi.indexOf(i)];
        s +=
          o === '/'
            ? `<line x1="${x * U + 1.5}" y1="${y * U + 8.5}" x2="${x * U + 8.5}" y2="${y * U + 1.5}" class="mirror"/>`
            : `<line x1="${x * U + 1.5}" y1="${y * U + 1.5}" x2="${x * U + 8.5}" y2="${y * U + 8.5}" class="mirror"/>`;
      }
    });
    s += '</svg>';
    const W2 = M.w + 2;
    s += M.mi
      .map((i, k) => {
        const x = i % M.w,
          y = Math.floor(i / M.w);
        return `<button class="mirb" data-p="${k}" style="left:${((x + 1) / W2) * 100}%;top:${(y / M.h) * 100}%;width:${100 / W2}%;height:${100 / M.h}%" aria-label="Mirror ${k + 1}, slanting ${ori[k] === '/' ? 'up to the right' : 'down to the right'}" ${fin ? 'disabled' : ''}><span class="k">${k + 1}</span></button>`;
      })
      .join('');
    box.innerHTML = `<div class="mirgrid" style="aspect-ratio:${W2}/${M.h}">${s}</div>`;
    return tr;
  };
  openModal('puz');
  const tok = ++puzToken;
  draw();
  pzStatus(`Click a mirror (or keys 1–${M.mi.length}) to turn it.`);
  puzCtx = {
    piece(k) {
      if (fin || k < 0 || k >= M.mi.length) return;
      ori[k] = ori[k] === '/' ? '\\' : '/';
      SFX.pick();
      const tr = draw();
      const b = box.querySelector(`.mirb[data-p="${k}"]`);
      if (b) b.focus();
      if (!tr.hit) {
        pzStatus(tr.blocked ? 'The beam strikes a pillar.' : 'The beam misses the crystal.');
        return;
      }
      fin = true;
      draw();
      SFX.solve();
      pzStatus('The crystal drinks the light and blazes!');
      setTimeout(() => {
        if (tok !== puzToken) return;
        closeModal();
        solvePuzzle(pz);
      }, 1100);
    },
    pick(k) {
      this.piece(k);
    },
  };
}

/* ---- weight scale: balance the idol ---- */
function openScale(pz) {
  const S = pz.scale,
    all = S.mode === 'all';
  if (!pz.st) pz.st = S.w.map(() => 0);
  const st = pz.st;
  let fin = false;
  $('pzt').textContent = 'The scale of judgement';
  $('pzq').textContent = all
    ? `An idol of ${S.idol} stone sits on the left pan. Every weight must rest on one pan or the other, and the scale must hang level. Weights set beside the idol add to its side.`
    : `An idol of ${S.idol} stone sits on the left pan. Set weights on the right pan until the scale hangs level.`;
  const box = $('pzb');
  box.className = 'scaleP';
  const draw = () => {
    const b = scaleBalance(S, st),
      ang = clamp(b * 2.2, -16, 16),
      L = S.w.filter((_, i) => st[i] === -1),
      Rr = S.w.filter((_, i) => st[i] === 1);
    const pan = (x, items, idol) => {
      const x0 = idol ? -9 : -(items.length * 8) / 2;
      return (
        `<g transform="translate(${x} 0) rotate(${-ang})"><line x1="-14" y1="21" x2="0" y2="0" class="chain"/><line x1="14" y1="21" x2="0" y2="0" class="chain"/><path d="M-27 22H27L21 29H-21Z" class="pan"/>` +
        (idol
          ? `<path d="M-24 21V11L-17 4L-10 11V21Z" class="idol"/><text x="-17" y="17.5" class="wtxt" text-anchor="middle">${S.idol}</text>`
          : '') +
        items
          .map(
            (v, k) =>
              `<rect x="${x0 + k * 8}" y="14" width="7" height="7.5" rx="1" class="wt"/><text x="${x0 + k * 8 + 3.5}" y="19.8" class="wtxt" text-anchor="middle">${v}</text>`,
          )
          .join('') +
        '</g>'
      );
    };
    box.innerHTML =
      `<svg viewBox="-80 -14 160 64" class="scalesvg" aria-hidden="true"><path d="M-8 48H8L3 4H-3Z" class="post"/>` +
      `<g transform="rotate(${ang})"><line x1="-50" y1="0" x2="50" y2="0" class="arm"/>${pan(-50, L, true)}${pan(50, Rr, false)}</g><circle r="3" class="pivot"/></svg>` +
      `<div class="tray">${S.w.map((v, i) => `<button class="opt wbtn${st[i] ? ' on' : ''}" data-p="${i}" ${fin ? 'disabled' : ''}><span class="k">${i + 1}</span><span class="t"><b>${v} stone</b><small>${st[i] === 1 ? 'On the right pan' : st[i] === -1 ? 'Beside the idol (left pan)' : 'Off the scale'}</small></span></button>`).join('')}</div>`;
    return b;
  };
  openModal('puz');
  const tok = ++puzToken;
  draw();
  pzStatus(
    `Click a weight (or keys 1–${S.w.length}) to move it: ${all ? 'off → right pan → left pan → off' : 'off the scale or onto the right pan'}.`,
  );
  puzCtx = {
    piece(i) {
      if (fin || i < 0 || i >= S.w.length) return;
      st[i] = all ? (st[i] === 0 ? 1 : st[i] === 1 ? -1 : 0) : st[i] ? 0 : 1;
      SFX.pick();
      const b = draw();
      const btn = box.querySelector(`.wbtn[data-p="${i}"]`);
      if (btn) btn.focus();
      if (scaleSolved(S, st)) {
        fin = true;
        draw();
        SFX.solve();
        pzStatus('The scale hangs perfectly level. Judgement is passed!');
        setTimeout(() => {
          if (tok !== puzToken) return;
          closeModal();
          solvePuzzle(pz);
        }, 1100);
        return;
      }
      pzStatus(
        b === 0
          ? 'Level, but some weights are still off the scale. Every weight must be used.'
          : b > 0
            ? 'The right pan sinks: it is too heavy.'
            : 'The idol’s side sinks: the right pan is too light.',
      );
    },
    pick(i) {
      this.piece(i);
    },
  };
}

/* ---- pressure plates: a small vault seen from above (rules and solver in 44-puzzle-gen.js). Every plate needs weight
   at once: push the crate, lure the caged goblin (it steps toward you after each move), drop your coin pouch. ---- */
function openPlates(pz) {
  const PL = pz.plates,
    plates = plateCells(PL),
    hist = [];
  let st = platesStart(PL),
    fin = false,
    stuck = false;
  $('pzt').textContent = 'The vault of pressure plates';
  $('pzq').textContent =
    'Every plate must carry weight at the same time. Push the crate, lure the caged goblin (it steps toward you after each move), or drop your coin pouch. Elves tread too lightly to press a plate.';
  const box = $('pzb');
  box.className = 'plP';
  const has = (i) =>
    i === st.e ? 'elf' : st.c.includes(i) ? 'crate' : i === st.g ? 'gob' : i === st.p && st.p >= 0 ? 'pouch' : '';
  const NAME = { elf: 'You', crate: 'Crate', gob: 'Goblin', pouch: 'Coin pouch' },
    GLY = { elf: '', crate: '', gob: 'G', pouch: '$' };
  const draw = () => {
    let cells = '';
    PL.grid.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const i = y * PL.w + x,
          k = has(i),
          pl = ch === 'o',
          on = pl && k && k !== 'elf';
        cells += `<div class="plc${ch === '#' ? ' wall' : ''}${pl ? ' plate' : ''}${on ? ' down' : ''}">${
          k ? `<span class="pl-${k}">${GLY[k]}</span>` : ''
        }${st.p === i && k === 'elf' ? '<span class="pl-pouch sm">$</span>' : ''}</div>`;
      }),
    );
    const n = platesPressed(PL, st);
    box.innerHTML =
      `<div class="plgrid" style="--plw:${PL.w}" role="img" aria-label="${esc(describe())}">${cells}</div>` +
      `<div class="plside"><div class="plpad" role="group" aria-label="Move">` +
      `<button class="btn sm" data-x="U" aria-label="Move up">Up</button><button class="btn sm" data-x="L" aria-label="Move left">Left</button><button class="btn sm" data-x="D" aria-label="Move down">Down</button><button class="btn sm" data-x="R" aria-label="Move right">Right</button></div>` +
      `<div class="plact"><button class="btn sm" data-x="P" ${st.p === -1 && !fin ? '' : 'disabled'}>Drop pouch</button><button class="btn sm" data-x="undo" ${hist.length && !fin ? '' : 'disabled'}>Undo</button><button class="btn sm" data-x="reset" ${hist.length && !fin ? '' : 'disabled'}>Reset</button></div>` +
      `<p class="plkey"><span class="pl-elf"></span> you <span class="pl-crate"></span> crate <span class="pl-gob">G</span> goblin <span class="pl-pouch">$</span> pouch <i class="plate-k"></i> plate</p>` +
      `<p class="plcount" aria-live="polite">Plates pressed: <b>${n} of ${plates.length}</b>. Moves: ${hist.length}.</p></div>`;
  };
  function describe() {
    const xy = (i) => `row ${Math.floor(i / PL.w)}, column ${i % PL.w}`;
    const parts = [`You at ${xy(st.e)}`];
    st.c.forEach((c) => parts.push(`crate at ${xy(c)}`));
    if (st.g >= 0) parts.push(`goblin at ${xy(st.g)}`);
    if (st.p >= 0) parts.push(`pouch at ${xy(st.p)}`);
    parts.push('plates at ' + plates.map(xy).join('; '));
    return parts.join('. ') + '.';
  }
  const refocus = (x) => {
    const b = box.querySelector(`[data-x="${x}"]`);
    if (b && !b.disabled) b.focus({ preventScroll: true });
  };
  const status = () => {
    if (stuck) pzStatus('Stuck: the plates can no longer all be pressed from here. Undo or reset.');
    else
      pzStatus(
        isTouch()
          ? 'Tap Up, Down, Left and Right to move and push. Drop the pouch on a plate.'
          : `Arrow keys or ${keyOf('forward', 'KeyW')} ${keyOf('left', 'KeyA')} ${keyOf('back', 'KeyS')} ${keyOf('right', 'KeyD')} to move and push. P drops the pouch, U undoes, R resets.`,
      );
  };
  const tok = ++puzToken;
  openModal('puz');
  pzWide(true);
  draw();
  status();
  const act = (mv) => {
    if (fin) return;
    if (mv === 'undo' || mv === 'reset') {
      if (!hist.length) return;
      st = mv === 'undo' ? hist.pop() : hist[0];
      if (mv === 'reset') hist.length = 0;
      stuck = false;
      SFX.pick();
      draw();
      status();
      return refocus(mv === 'undo' && hist.length ? 'undo' : 'U');
    }
    const n = platesStep(PL, st, mv);
    if (!n) {
      pzStatus(mv === 'P' ? 'You have no pouch to drop.' : 'That way is blocked.');
      return;
    }
    const pushed = n.c.join() !== st.c.join();
    hist.push(st);
    st = n;
    if (pushed || mv === 'P') SFX.lever();
    if (platesSolved(PL, st)) {
      fin = true;
      draw();
      SFX.solve();
      pzStatus('Every plate sinks at once. Somewhere a seal kindles!');
      setTimeout(() => {
        if (tok !== puzToken) return;
        closeModal();
        solvePuzzle(pz);
      }, 900);
      return;
    }
    // a crate in a corner or a dropped pouch can make it unsolvable: say so (small vault, so a quick search)
    stuck = (pushed || mv === 'P') && solvePlates(PL, st, 40000) == null;
    draw();
    status();
    refocus(mv);
  };
  puzCtx = {
    extra: act,
    key(c) {
      const k = typeof kcodeOf === 'function' ? kcodeOf(c) : c,
        mv = {
          ArrowUp: 'U',
          ArrowDown: 'D',
          ArrowLeft: 'L',
          ArrowRight: 'R',
          KeyW: 'U',
          KeyS: 'D',
          KeyA: 'L',
          KeyD: 'R',
        }[/^Arrow/.test(c) ? c : k];
      if (mv) return (act(mv), true);
      if (c === 'KeyP') return (act('P'), true);
      if (c === 'KeyU' || c === 'Backspace') return (act('undo'), true);
      if (c === 'KeyR') return (act('reset'), true);
      return false;
    },
    state: () => st,
  };
}
