/*@@SPELLCORE*/
/* ===== spell core: mana, learning, casting, spell HUD (spell modules register via defSpell) ===== */
const SPELLS = {}; // id -> def
const SPELL_ORDER = []; // ids in registration order
function defSpell(id, def) {
  if (!SPELLS[id]) SPELL_ORDER.push(id);
  SPELLS[id] = def;
}
const MANA_BASE = 60,
  MANA_PER_LVL = 8,
  MANA_REGEN = 4,
  MANA_REGEN_CALM = 9,
  CAST_DUR = 0.5;
pl.mana = MANA_BASE;
pl.scd = {};
let spellSel = null,
  spellEls = [];
const spellHudC = {},
  spellErrs = {};
const CF = { t: -1, col: 0xb0a0ff, fired: false, spr: null },
  CFa = new THREE.Vector3(),
  CFb = new THREE.Vector3();
function maxMana() {
  return MANA_BASE + MANA_PER_LVL * (((P && P.lvl) || 1) - 1);
}
function spellErr(id, e) {
  if (!spellErrs[id]) {
    spellErrs[id] = 1;
    console.error('spell ' + id, e);
  }
}
function spellKeyLbl(d) {
  if (typeof boundKeyLabel === 'function' && d.key) return boundKeyLabel(d.key, d.keyLabel);
  return d.keyLabel || String(d.key || '').replace(/^Key|^Digit/, '');
}
function spellHex(c) {
  return '#' + ((c == null ? 0xb0a0ff : c) >>> 0).toString(16).padStart(6, '0').slice(-6);
}
function spellIds() {
  return SPELL_ORDER.filter((id) => SPELLS[id]).sort((a, b) => (SPELLS[a].lv || 0) - (SPELLS[b].lv || 0));
}
function spellByKey(c) {
  if (!c) return null;
  for (const id of SPELL_ORDER) if (SPELLS[id] && SPELLS[id].key === c) return id;
  return null;
}
function knowsSpell(id) {
  return !!(P && Array.isArray(P.spells) && P.spells.includes(id));
}
function learnSpells(quiet) {
  if (!P) return 0;
  if (!Array.isArray(P.spells)) P.spells = [];
  let n = 0;
  for (const id of spellIds()) {
    const d = SPELLS[id];
    if ((d.lv || 1) <= P.lvl && !P.spells.includes(id)) {
      P.spells.push(id);
      n++;
      spellSel = id;
      if (!quiet)
        toast(d.learnMsg || `Thou hast learnt the spell of ${d.n}! Press ${spellKeyLbl(d)} to cast it.`, 'gold');
    }
  }
  if (spellSel && !knowsSpell(spellSel)) spellSel = null;
  if (!spellSel) spellSel = P.spells.find((id) => SPELLS[id]) || null;
  return n;
}
function spellsLevelStart() {
  if (!P) return;
  learnSpells(false);
  pl.scd = {};
  pl.mana = maxMana();
  CF.t = -1;
  if (CF.spr) CF.spr.visible = false;
}
function spellsLevelUp() {
  pl.mana = maxMana();
  if (learnSpells(false)) rebuildBar();
}
function castSpell(id) {
  if (!P || !running || modal || P.hp <= 0) return false;
  if (!id || !SPELLS[id]) {
    toast('Thou knowest no spells as yet. They shall come to thee as thou growest in might.');
    return false;
  }
  const d = SPELLS[id];
  if (!knowsSpell(id)) {
    toast(`Thou knowest not the spell of ${d.n}. ’Tis learnt at level ${d.lv}.`, 'bad');
    return false;
  }
  if (pl.anim === 'drink' && pl.animT > 0) {
    toast('Thou canst not weave a spell whilst quaffing a potion.');
    return false;
  }
  const cd = pl.scd[id] || 0;
  if (cd > 0) {
    toast(`${d.n} gathereth its power anew. Wait ${Math.ceil(cd)}s more.`);
    return false;
  }
  if (pl.mana < (d.mana || 0)) {
    toast(`Thou lackest the mana for ${d.n}: it costeth ${d.mana}, and thou hast but ${Math.floor(pl.mana)}.`, 'bad');
    return false;
  }
  const ctx = { x: pl.pos.x, y: pl.pos.y, z: pl.pos.z, yaw: pl.yaw, fx: Math.sin(pl.yaw), fz: Math.cos(pl.yaw) };
  let ok = false;
  try {
    ok = d.cast(ctx);
  } catch (e) {
    spellErr(id, e);
    ok = false;
  }
  if (!ok) return false;
  spellSel = id;
  pl.mana = Math.max(0, pl.mana - (d.mana || 0));
  pl.scd[id] = d.cd || 0;
  pl.anim = 'cast';
  pl.animT = pl.animDur = CAST_DUR;
  CF.t = 0;
  CF.fired = false;
  CF.col = d.color == null ? 0xb0a0ff : d.color;
  SFX.cast();
  return true;
}
function castFx(dt) {
  if (CF.t < 0) return;
  CF.t += dt;
  const p = CF.t / CAST_DUR,
    fx = Math.sin(pl.yaw),
    fz = Math.cos(pl.yaw);
  if (p >= 0.3) {
    if (elf.elbowL && elf.elbowR) {
      elf.elbowL.updateWorldMatrix(true, false);
      elf.elbowR.updateWorldMatrix(true, false);
      CFa.set(0, -0.24, 0);
      elf.elbowL.localToWorld(CFa);
      CFb.set(0, -0.24, 0);
      elf.elbowR.localToWorld(CFb);
    } else {
      CFa.set(pl.pos.x + fx * 0.5 - fz * 0.2, pl.pos.y + 1.45, pl.pos.z + fz * 0.5 + fx * 0.2);
      CFb.set(pl.pos.x + fx * 0.5 + fz * 0.2, pl.pos.y + 1.45, pl.pos.z + fz * 0.5 - fx * 0.2);
    }
    if (!CF.fired) {
      CF.fired = true;
      spawnSparks(CFa.x, CFa.y, CFa.z, 9, CF.col, 2.6, false, [fx, fz]);
      spawnSparks(CFb.x, CFb.y, CFb.z, 9, CF.col, 2.6, false, [fx, fz]);
      if (!CF.spr) {
        CF.spr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: fxTex(),
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            fog: false,
          }),
        );
        scene.add(CF.spr);
      }
      CF.spr.material.color.setHex(CF.col);
      CF.spr.visible = true;
    }
    const q = clamp((p - 0.3) / 0.7, 0, 1),
      s = 0.3 + 1.2 * sm01(q * 2.2);
    CF.spr.position.set((CFa.x + CFb.x) / 2 + fx * 0.12, (CFa.y + CFb.y) / 2, (CFa.z + CFb.z) / 2 + fz * 0.12);
    CF.spr.scale.set(s, s, 1);
    CF.spr.material.opacity = 0.95 * (1 - q * q);
  }
  if (p >= 1) {
    CF.t = -1;
    if (CF.spr) CF.spr.visible = false;
  }
}
function spellsUpdate(dt) {
  if (!P) return;
  for (const id in pl.scd) pl.scd[id] = Math.max(0, pl.scd[id] - dt);
  const mm = maxMana();
  if (pl.mana > mm) pl.mana = mm;
  else if (P.hp > 0 && pl.mana < mm) {
    let fight = false;
    for (const m of monsters)
      if (!m.dead && (m.state === 'chase' || m.state === 'fight')) {
        fight = true;
        break;
      }
    pl.mana = Math.min(mm, pl.mana + (fight ? MANA_REGEN : MANA_REGEN_CALM) * dt * (1 + affixSum('mana')));
  }
  for (const id of SPELL_ORDER) {
    const d = SPELLS[id];
    if (d && d.update) {
      try {
        d.update(dt);
      } catch (e) {
        spellErr(id, e);
      }
    }
  }
  castFx(dt);
}
function spellsClear() {
  for (const id of SPELL_ORDER) {
    const d = SPELLS[id];
    if (d && d.clear) {
      try {
        d.clear();
      } catch (e) {
        spellErr(id, e);
      }
    }
  }
  CF.t = -1;
  if (CF.spr) CF.spr.visible = false;
}
function spellsHurtFilter(dmg, src) {
  for (const id of SPELL_ORDER) {
    const d = SPELLS[id];
    if (!d || !d.hurtFilter) continue;
    try {
      const r = d.hurtFilter(dmg, src);
      if (typeof r === 'number' && !isNaN(r)) dmg = Math.max(0, r);
    } catch (e) {
      spellErr(id, e);
    }
    if (!(dmg > 0)) return 0;
  }
  return dmg;
}
function spellsBar(el) {
  spellEls = [];
  if (!P || !Array.isArray(P.spells)) return;
  for (const id of spellIds()) {
    if (!P.spells.includes(id)) continue;
    const d = SPELLS[id],
      s = document.createElement('div');
    s.className = 'slot spell';
    s.dataset.s = id;
    s.style.borderBottom = '2px solid ' + spellHex(d.color);
    s.innerHTML = `<i></i><span class="k">${esc(spellKeyLbl(d))}</span><b class="mc">${d.mana || 0}</b><span class="n">${esc(d.n)}</span>`;
    el.appendChild(s);
    spellEls.push([s, id, d]);
  }
}
function spellsHud(bf) {
  if (!P) return;
  const has = Array.isArray(P.spells) && P.spells.some((id) => SPELLS[id]),
    mm = maxMana();
  if (spellHudC.has !== has) {
    spellHudC.has = has;
    const w = $('mpw');
    if (w) w.hidden = !has;
    const tb = document.querySelector('#touch [data-t="spell"]');
    if (tb) tb.hidden = !has;
  }
  if (has) {
    setW('mpb', pl.mana / mm);
    setTxt('mpt', Math.floor(pl.mana) + ' / ' + mm + ' mana');
  }
  for (const [s, id, d] of spellEls) {
    const h = (Math.round(clamp((pl.scd[id] || 0) / (d.cd || 1), 0, 1) * 1000) / 10).toFixed(1) + '%';
    if (s._h !== h) s.firstChild.style.height = s._h = h;
    const low = pl.mana < (d.mana || 0);
    if (s._low !== low) {
      s._low = low;
      s.classList.toggle('low', low);
    }
  }
  for (const id of SPELL_ORDER) {
    const d = SPELLS[id];
    if (!d || !d.active) continue;
    let a = false;
    try {
      a = d.active();
    } catch (e) {
      spellErr(id, e);
    }
    if (a)
      bf.push(
        `<span class="lit" style="border-color:${spellHex(d.color)}">${esc(d.n)}${typeof a === 'number' ? ' ' + Math.ceil(a) + 's' : ''}</span>`,
      );
  }
}
function spellsMenuHtml() {
  const ids = spellIds();
  if (!ids.length) return '<p class="sub">No spells are yet inscribed in this realm.</p>';
  return (
    `<h3>Spells · thy mana ${Math.floor(pl.mana)} / ${maxMana()}</h3>` +
    ids
      .map((id) => {
        const d = SPELLS[id],
          has = knowsSpell(id),
          cd = pl.scd[id] || 0,
          ok = has && cd <= 0 && pl.mana >= (d.mana || 0);
        const info = has
          ? `${esc(d.desc || '')} Costeth ${d.mana || 0} mana · ${d.cd || 0}s ere it may be cast again.${cd > 0 ? ` Ready in ${Math.ceil(cd)}s.` : pl.mana < (d.mana || 0) ? ' Thy mana runneth too low.' : ''}`
          : `Learnt at level ${d.lv}. ${esc(d.desc || '')}`;
        return `<button class="opt ${has && spellSel === id ? 'on' : ''}" ${ok ? `data-a="spell:${id}"` : 'disabled'}><span class="k">${esc(spellKeyLbl(d))}</span><span class="t"><b>${esc(d.n)}</b><small>${info}</small></span>${ok ? '<em>Cast</em>' : ''}</button>`;
      })
      .join('') +
    '<p class="sub">Mana returneth slowly in battle and swiftly in quiet, and is wholly restored with each new labyrinth and each level gained.</p>'
  );
}
SFX.cast = () => {
  [392, 494, 587, 784].forEach((f, i) => {
    tone(f, 0.6, 'sine', 0.08, f * 1.5, i * 0.045);
    tone(f * 2.005, 0.5, 'triangle', 0.025, f * 3, i * 0.045 + 0.02);
  });
  noise(0.6, 0.07, 2400, 3, 'bandpass', 7200);
};
/* ===== end spell core ===== */
