/* ---------- spoken text: reads on-screen text aloud with the Web Speech API (no server) ----------
   Hooks: openModal/closeModal call voiceModal(id); MutationObservers on the live regions (#toasts, #hint, #lore,
   #tip, #encalert, #banner, #pzs, #shops) speak what they show; a focusin listener reads menu focus (opt-in);
   a 250 ms poll warns of low health and a dying torch. The pure rules are in 78-voice-core.js. */
function voiceSupported() {
  try {
    return (
      typeof window !== 'undefined' && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function'
    );
  } catch (e) {
    return false;
  }
}
const VSUP = voiceSupported();
const VOICE_KEY = 'dungeon-deception-voice'; // { asked: 1 } once the title prompt has been answered
const VS = {
  Q: vqNew(),
  tok: 0,
  chunks: [],
  ci: 0,
  last: '',
  voices: [],
  unlocked: false,
  held: null,
  wd: 0,
  wdN: 0,
  modalAt: -1e9,
  hpArm: { 0.5: true, 0.25: true, 0.1: true },
  torchArm: true,
  ducked: false,
  undT: 0,
  utt: null,
};
const vNow = () => performance.now();
VS.wasOn = !!getSetting('voiceOn');
VS.wasWhat = getSetting('voiceWhat');
const vOn = () => VSUP && !!getSetting('voiceOn');
const vSynth = () => window.speechSynthesis;
// 'plain' speaks archaic lines in plain modern English (always, whatever the Plain speech setting)
function vStyled(s) {
  if (getSetting('voiceStyle') !== 'plain') return s;
  const t = plainLookup(s);
  return t !== s ? t : plainify(s);
}
// queue a line. o: { pri, chan, imp, replace, gap, dedupe, force, modal (only while this modal is open), html }
function voiceSay(text, o) {
  if (!vOn()) return false;
  o = o || {};
  const t = vSpeechText(o.html ? text : String(text == null ? '' : text).replace(/</g, '&lt;'));
  if (!t) return false;
  const it = Object.assign({}, o, { text: vStyled(t) });
  if (o.modal) it.valid = () => modal === o.modal;
  if (!vWanted(getSetting('voiceWhat'), it)) return false;
  const r = vqPush(VS.Q, it, vNow());
  if (r === 'drop') return false;
  if (r === 'interrupt') vCut();
  vPump();
  return true;
}

/* ---- the engine: one utterance per chunk, a token so stale callbacks do nothing, a watchdog for lost onend ---- */
function vCut() {
  VS.tok++;
  clearTimeout(VS.wd);
  VS.Q.cur = null;
  VS.chunks = [];
  try {
    vSynth().cancel();
  } catch (e) {}
}
function vPump() {
  if (!VSUP || VS.Q.cur || !VS.unlocked || document.hidden) return;
  const it = vqNext(VS.Q);
  if (!it) return vDuck(false);
  const rate = getSetting('voiceRate');
  VS.chunks = vChunks(it.text, Math.round(150 * Math.min(1.3, rate)));
  VS.ci = 0;
  if (!it.noRepeat) VS.last = it.text;
  vDuck(true);
  vSpeakChunk();
}
function vSpeakChunk() {
  const it = VS.Q.cur;
  if (!it) return;
  const text = VS.chunks[VS.ci];
  if (text == null) return vAdvance(VS.tok, true);
  const tok = ++VS.tok,
    rate = getSetting('voiceRate');
  let u;
  try {
    u = new SpeechSynthesisUtterance(text);
    const lang = (navigator.language || document.documentElement.lang || 'en').toString(),
      v = vPickVoice(VS.voices, getSetting('voiceName'), lang);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = lang;
    u.rate = rate;
    u.pitch = getSetting('voicePitch');
    u.volume = getSetting('voiceVol');
    u.onend = () => vAdvance(tok);
    u.onerror = () => vAdvance(tok);
    VS.utt = u; // keep a reference: Chrome can drop onend for utterances that were garbage-collected
    const s = vSynth();
    if (s.paused) s.resume();
    s.speak(u);
  } catch (e) {
    return vAdvance(tok, true);
  }
  // onend sometimes never comes (Chrome, Safari): move on once the line has surely finished
  VS.wdN = 0;
  const est = (text.length / (14 * rate)) * 1000 + 2500;
  const dog = () => {
    if (tok !== VS.tok) return;
    let busy = false;
    try {
      busy = vSynth().speaking;
    } catch (e) {}
    if (busy && VS.wdN++ < 3) VS.wd = setTimeout(dog, est / 2);
    else vAdvance(tok);
  };
  clearTimeout(VS.wd);
  VS.wd = setTimeout(dog, est);
}
function vAdvance(tok, now) {
  if (tok !== VS.tok) return;
  clearTimeout(VS.wd);
  VS.ci++;
  if (VS.Q.cur && VS.ci < VS.chunks.length) return vSpeakChunk();
  VS.Q.cur = null;
  VS.chunks = [];
  if (now) setTimeout(vPump, 0);
  else vPump();
}
// stop everything (the Stop key, turning voice off)
function voiceStop() {
  vqClear(VS.Q);
  VS.held = null;
  vCut();
  vDuck(false);
}
// pause: keep the line that was cut (from its current chunk) and everything waiting, for vResume
function vHold() {
  const keep = [];
  const cur = VS.Q.cur;
  if (cur && VS.ci < VS.chunks.length && !cur.modal)
    keep.push(Object.assign({}, cur, { text: VS.chunks.slice(VS.ci).join(' '), at: vNow() }));
  keep.push(...VS.Q.q.filter((x) => !x.modal));
  VS.held = (VS.held || []).concat(keep);
  vqClear(VS.Q, (x) => !x.modal);
  if (cur) vCut();
}
function vResume() {
  const h = VS.held;
  VS.held = null;
  if (!h) return;
  const t = vNow();
  VS.Q.q = VS.Q.q.concat(h.filter((x) => t - x.at < 30000)).slice(0, VQ_CAP);
  vPump();
}
// duck the music bus a little while speaking (restored to the Music volume setting, never above it)
function vDuck(on) {
  clearTimeout(VS.undT);
  if (!on) {
    VS.undT = setTimeout(() => {
      VS.ducked = false;
      vDuckApply();
    }, 350);
    return;
  }
  VS.ducked = true;
  vDuckApply();
}
function vDuckApply() {
  try {
    if (typeof MUSB !== 'undefined' && MUSB) MUSB.gain.value = SETTINGS.volMusic * (VS.ducked ? 0.6 : 1);
  } catch (e) {}
}

/* ---- voices load asynchronously (voiceschanged); some browsers need a first speak() inside a user gesture ---- */
function vLoadVoices() {
  try {
    VS.voices = vSynth().getVoices() || [];
  } catch (e) {
    VS.voices = [];
  }
  const open = modal === 'sett' || (modal === 'menu' && mtab === 'settings'),
    a = document.activeElement;
  if (open && typeof refreshSettings === 'function' && !(a && a.dataset && a.dataset.set === 'voiceName'))
    refreshSettings(); // new voices for the picker (not while the picker itself is in use)
}
function vUnlock() {
  if (VS.unlocked || !VSUP) return;
  VS.unlocked = true;
  try {
    if (vOn()) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      vSynth().speak(u);
    }
  } catch (e) {}
  setTimeout(vPump, 0);
}
if (VSUP) {
  vLoadVoices();
  try {
    if (vSynth().addEventListener) vSynth().addEventListener('voiceschanged', vLoadVoices);
    else vSynth().onvoiceschanged = vLoadVoices;
  } catch (e) {}
  try {
    if (navigator.userActivation && navigator.userActivation.hasBeenActive) VS.unlocked = true;
  } catch (e) {}
  for (const ev of ['pointerdown', 'keydown', 'touchend'])
    addEventListener(ev, vUnlock, { capture: true, passive: true });
  // the settings fragment resets the music bus on pointerdown and volume changes: keep the duck in step
  addEventListener('pointerdown', () => VS.ducked && vDuckApply(), { capture: true, passive: true });
  onSetting('volMusic', () => VS.ducked && vDuckApply());
  // tab hidden: stop and keep what was being said; visible again: carry on
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) vHold();
    else {
      try {
        vSynth().resume(); // Chrome can leave the synthesiser paused after a tab switch
      } catch (e) {}
      setTimeout(() => {
        if (!(modal === 'menu' && running)) vResume();
        else vPump();
      }, 150);
    }
  });
  addEventListener('pagehide', () => {
    try {
      vSynth().cancel();
    } catch (e) {}
  });
}
// (the panel sends both input and change events: act on real changes only)
onSetting('voiceOn', (v) => {
  if (v === VS.wasOn) return;
  VS.wasOn = v;
  if (!v) return voiceStop();
  vUnlock();
  voiceSay('Spoken text is on.', { pri: VPRI.urgent, chan: 'sys', force: true, noRepeat: true });
  if (modal) setTimeout(() => modal && vReadModal(modal), 0);
  vSyncTouch();
});
onSetting('voiceWhat', (v) => {
  if (!vOn() || v === VS.wasWhat) return;
  VS.wasWhat = v;
  voiceSay(
    {
      important: 'Reading important things only.',
      all: 'Reading everything on screen.',
      menus: 'Reading everything, and menu items as you move through them.',
    }[v],
    { pri: VPRI.urgent, chan: 'focus', replace: true, force: true, noRepeat: true },
  );
});

/* ---- modals: what each card says when it opens ---- */
// visible text of an element (hidden parts, inputs, the title's controls list removed), as HTML for vSpeechText
function vVisHtml(el, drop) {
  if (!el) return '';
  const c = el.cloneNode(true);
  for (const x of c.querySelectorAll(
    '[hidden],[aria-hidden="true"],svg,input,select,.keys,.kh' + (drop ? ',' + drop : ''),
  ))
    x.remove();
  if (!isTouch()) for (const x of c.querySelectorAll('.touch-only')) x.remove();
  else for (const x of c.querySelectorAll('.kb-only')) x.remove();
  return c.innerHTML;
}
const vVisible = (el) => el && !el.hidden && !el.disabled && el.getClientRects().length > 0;
function vButtons(box) {
  const bs = [...box.querySelectorAll('button')]
    .filter(vVisible)
    .map((b) => vSpeechText(b.innerHTML).replace(/[.]$/, ''))
    .filter(Boolean);
  return bs.length ? 'Choices: ' + bs.join(', ') + '.' : '';
}
function vModalText(id) {
  const box = $(id);
  if (!box) return '';
  const txt = (sel) => vSpeechText(vVisHtml(typeof sel === 'string' ? box.querySelector(sel) : sel));
  if (id === 'menu')
    return `Paused. Satchel, ${(($('mtabs') && $('mtabs').querySelector('[aria-selected="true"]')) || {}).textContent || ''} tab.`;
  if (id === 'sett') return 'Settings.';
  if (id === 'title') {
    const h = box.querySelector('h1');
    return [
      h ? h.textContent.replace(/\s+/g, ' ').trim() + '.' : '',
      txt('.lede'),
      txt('#vprompt'),
      vButtons(box.querySelector('.btns') || box),
    ]
      .filter(Boolean)
      .join(' ');
  }
  if (id === 'puz') {
    const pzb = $('pzb'),
      opts =
        pzb && pzb.classList.contains('opts')
          ? [...pzb.querySelectorAll('button')].map((b) => vSpeechText(b.innerHTML))
          : [];
    return [txt('#pzt'), txt('#pzq'), opts.length ? 'Answers: ' + opts.join(' ') : '', txt('#pzs')]
      .filter(Boolean)
      .join(' ');
  }
  if (id === 'shop') {
    const rows = (typeof SHOP !== 'undefined' && SHOP.rows) || [];
    const wares = rows.filter((r) => r.ok).map((r) => r.name);
    return [
      txt('#shopt'),
      txt('#shopq'),
      wares.length
        ? `On offer: ${wares.slice(0, 8).join(', ')}${wares.length > 8 ? ', and more' : ''}.`
        : 'Nothing left to buy.',
      txt('#shops'),
    ]
      .filter(Boolean)
      .join(' ');
  }
  // the rest (title, confirm, encounter, loot, skill card, level summary, death recap, cards other fragments add):
  // the card's visible text without its buttons, then the buttons as choices
  const card = box.querySelector('.card') || box;
  let body = vSpeechText(vVisHtml(card, 'button,.btns'));
  if (body.length > 900) body = vChunks(body, 900)[0];
  return [body, vButtons(card)].filter(Boolean).join(' ');
}
function vReadModal(id) {
  if (!vOn() || modal !== id) return;
  const t = vModalText(id);
  if (!t) return;
  const death = id === 'endc' && typeof endAction !== 'undefined' && endAction === 'retry';
  voiceSay(t, {
    pri: death ? VPRI.urgent : VPRI.modal,
    chan: 'modal',
    replace: true,
    imp: true,
    modal: id,
    dedupe: 1500,
  });
}
// called at the end of openModal(id) and closeModal() (id null)
function voiceModal(id) {
  if (!VSUP) return;
  if (!id) {
    setTimeout(() => {
      if (modal) return;
      if (VS.Q.cur && VS.Q.cur.modal) {
        vCut(); // the card it was reading has gone
        vqClear(VS.Q, (x) => !!x.modal);
      }
      if (VS.held) vResume();
      else vPump();
    }, 0);
    return;
  }
  VS.modalAt = vNow();
  VS.skipFocus = id;
  if (VS.Q.cur && VS.Q.cur.chan === 'modal') vCut(); // the previous card's reading ends here
  if (id === 'menu' && running) vHold(); // the game is paused: so is its speech (the menu is still read)
  vqClear(VS.Q, (x) => x.pri <= VPRI.ambient || (x.modal && x.modal !== id));
  // most cards fill in their content just after openModal: read it a moment later
  setTimeout(() => vReadModal(id), 40);
}

/* ---- live regions: toasts, the Use prompt, lore, tips, the encounter alert, banners, puzzle and shop status ---- */
function vObserve(id, fn, opts) {
  const el = $(id);
  if (!el || typeof MutationObserver !== 'function') return;
  new MutationObserver((recs) => {
    if (vOn()) fn(el, recs);
  }).observe(el, opts || { childList: true, characterData: true, subtree: true });
}
if (VSUP) {
  vObserve('toasts', (el, recs) => {
    for (const r of recs)
      for (const n of r.addedNodes)
        if (n.nodeType === 1) {
          const bad = n.classList.contains('bad'),
            gold = n.classList.contains('gold');
          voiceSay(n.textContent, {
            pri: bad ? VPRI.modal : VPRI.event,
            chan: 'toast',
            imp: bad || gold,
            dedupe: 5000,
          });
        }
  });
  vObserve('hint', (el) => {
    if (!el.hidden && !modal)
      voiceSay(el.innerHTML, { html: true, pri: VPRI.ambient, chan: 'hint', replace: true, gap: 1500, dedupe: 10000 });
  });
  vObserve('lore', (el) => {
    if (!el.hidden && !modal && el.textContent)
      voiceSay(el.textContent, { pri: VPRI.ambient, chan: 'lore', replace: true, gap: 3000, dedupe: 20000 });
  });
  vObserve('tip', (el) => {
    if (el.innerHTML)
      voiceSay(el.innerHTML, { html: true, pri: VPRI.event, chan: 'tip', replace: true, dedupe: 120000 });
  });
  vObserve('encalert', (el) => {
    if (!el.hidden && el.innerHTML)
      voiceSay(el.innerHTML, { html: true, pri: VPRI.urgent, chan: 'alert', replace: true, imp: true, dedupe: 4000 });
  });
  vObserve(
    'banner',
    (el) => {
      if (el.hidden) return;
      const lvl = /Labyrinth/.test($('bn1').textContent);
      voiceSay(el.innerHTML, {
        html: true,
        pri: lvl ? VPRI.event : VPRI.urgent,
        chan: 'banner',
        replace: true,
        imp: true,
        dedupe: 3000,
      });
    },
    { attributes: true, attributeFilter: ['hidden'] },
  );
  vObserve('pzs', (el) => {
    if (modal === 'puz' && vNow() - VS.modalAt > 200)
      voiceSay(el.innerHTML, {
        html: true,
        pri: VPRI.event,
        chan: 'status',
        replace: true,
        imp: true,
        modal: 'puz',
        dedupe: 2000,
      });
  });
  vObserve('shops', (el) => {
    if (modal === 'shop' && vNow() - VS.modalAt > 200)
      voiceSay(el.textContent, {
        pri: VPRI.event,
        chan: 'status',
        replace: true,
        imp: true,
        modal: 'shop',
        dedupe: 2000,
      });
  });
}

/* ---- focus in menus and cards: the focused control's label and state (voiceWhat 'menus'; the pedlar's wares in 'all') ---- */
function vLabelOf(el) {
  if (el.getAttribute('aria-label')) return el.getAttribute('aria-label');
  const lb = el.getAttribute('aria-labelledby');
  if (lb)
    return lb
      .split(/\s+/)
      .map((i) => ($(i) ? vSpeechText($(i).innerHTML) : ''))
      .filter(Boolean)
      .join(', ');
  if (el.id) {
    const l = document.querySelector(`label[for="${el.id}"]`);
    if (l) return l.textContent;
  }
  return vSpeechText(el.innerHTML);
}
function vFocusText(el) {
  if (!el || !el.matches) return '';
  // the pedlar: name, price, then what it does
  if (el.closest('#shopb') && el.classList.contains('opt')) {
    const g = (s) => (el.querySelector(s) ? vSpeechText(el.querySelector(s).innerHTML) : '');
    const n = g('.k'),
      price = g('.pr');
    return `${n ? n.replace(/\.$/, '') + ': ' : ''}${g('b').replace(/\.$/, '')}, ${price.replace(/\.$/, '')}. ${g('small')}${
      el.disabled ? (el.classList.contains('sold') ? ' Sold out.' : ' You cannot afford it.') : ''
    }`;
  }
  let t = vLabelOf(el).replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  const st = [];
  if (el.type === 'checkbox') st.push(el.checked ? 'on' : 'off');
  else if (el.type === 'range') st.push(el.getAttribute('aria-valuetext') || el.value);
  else if (el.tagName === 'SELECT') st.push(el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '');
  if (
    el.getAttribute('aria-selected') === 'true' ||
    el.getAttribute('aria-pressed') === 'true' ||
    el.classList.contains('on')
  )
    st.push('selected');
  if (el.getAttribute('aria-expanded')) st.push(el.getAttribute('aria-expanded') === 'true' ? 'expanded' : 'collapsed');
  if (el.disabled) st.push('unavailable');
  if (el.getAttribute('role') === 'tab') t += ' tab';
  return t + (st.filter(Boolean).length ? ', ' + st.filter(Boolean).join(', ') : '') + '.';
}
function vFocusSay(el, change) {
  if (!vOn() || !el || !el.closest || !el.closest('.modal')) return;
  // the card that just opened reads its own choices: skip the automatic first focus
  // (several openers focus twice: a11yModal's default, then their own first item)
  if (!change && vNow() - VS.modalAt < 600) return;
  if (!change && VS.skipFocus) {
    const auto = VS.skipFocus === modal && vNow() - VS.modalAt < 1500;
    VS.skipFocus = null;
    if (auto) return;
  }
  const t = vFocusText(el);
  if (t)
    voiceSay(t, {
      html: false,
      pri: VPRI.modal,
      chan: 'focus',
      replace: true,
      dedupe: 0,
      shopFocus: !!el.closest('#shopb'),
      modal: modal || undefined,
    });
}
if (VSUP) {
  document.addEventListener('focusin', (e) => vFocusSay(e.target, false));
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el && el.dataset && el.dataset.set)
      setTimeout(
        () =>
          vFocusSay(
            document.activeElement && document.activeElement.dataset.set === el.dataset.set
              ? document.activeElement
              : el,
            true,
          ),
        0,
      );
  });
}

/* ---- warnings the HUD shows only as bars: low health (once per threshold), a dying torch ---- */
function vWatch() {
  if (!vOn() || !running || modal || !P || typeof maxHp !== 'function') return;
  const f = P.hp / Math.max(1, maxHp());
  const lines = { 0.5: 'Health at half.', 0.25: 'Health low: a quarter left.', 0.1: 'Health critical!' };
  let said = false;
  for (const th of [0.1, 0.25, 0.5]) {
    if (f > th + 0.08) VS.hpArm[th] = true;
    else if (f <= th && VS.hpArm[th] && P.hp > 0) {
      VS.hpArm[th] = false;
      if (!said) voiceSay(lines[th], { pri: th < 0.5 ? VPRI.urgent : VPRI.event, chan: 'hp', imp: true, dedupe: 0 });
      said = true; // one line, the most urgent, when several thresholds are crossed at once
      for (const t2 of [0.25, 0.5]) if (t2 > th) VS.hpArm[t2] = false;
    }
  }
  if (typeof pl !== 'undefined' && pl) {
    if (!pl.torchLit || pl.fuel > 25) VS.torchArm = true;
    else if (pl.fuel <= 20 && VS.torchArm) {
      VS.torchArm = false;
      voiceSay('Torch running low.', { pri: VPRI.modal, chan: 'torch', imp: true, dedupe: 0 });
    }
  }
}
if (VSUP) setInterval(vWatch, 250);

/* ---- keys (remappable: KEY_ACTIONS voiceRepeat / voiceStop / voiceToggle) and the touch speaker ---- */
function voiceRepeat() {
  if (!vOn()) return;
  voiceSay(VS.last || 'Nothing has been said yet.', {
    pri: VPRI.urgent,
    chan: 'repeat',
    force: true,
    replace: true,
    noRepeat: !VS.last,
  });
}
function voiceToggle() {
  if (!VSUP) return toast('Spoken text is not supported in this browser.');
  const on = !getSetting('voiceOn');
  if (!on) {
    voiceStop();
    try {
      const u = new SpeechSynthesisUtterance('Spoken text is off.');
      u.rate = getSetting('voiceRate');
      u.volume = getSetting('voiceVol');
      vSynth().speak(u);
    } catch (e) {}
  }
  setSetting('voiceOn', on);
}
addEventListener(
  'keydown',
  (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = kcode(e);
    if (g !== 'KeyL' && g !== 'KeyK' && g !== 'KeyN') return;
    if (g === 'KeyN') voiceToggle();
    else if (!vOn()) return;
    else if (g === 'KeyL') voiceRepeat();
    else voiceStop();
  },
  { capture: true },
);
function vSyncTouch() {
  const b = $('tvoice');
  if (!b) return;
  const on = vOn();
  b.setAttribute('aria-pressed', String(on));
  b.classList.toggle('on', on);
}
if (VSUP)
  (() => {
    const sec = document.querySelector('#touch .tsec');
    if (!sec) return;
    const b = document.createElement('button');
    b.id = 'tvoice';
    b.type = 'button';
    b.dataset.t = 'voice';
    b.setAttribute('aria-label', 'Spoken text on or off');
    b.textContent = 'Voice';
    sec.appendChild(b);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      vUnlock();
      voiceToggle();
    });
    vSyncTouch();
  })();

/* ---- the Voice section of the Settings panel ---- */
function vVoiceRow(pfx) {
  const id = `${pfx}-s-voiceName`,
    cur = getSetting('voiceName'),
    lang = navigator.language || 'en',
    list = vRankVoices(VS.voices, lang).slice(0, 60);
  const opts = [['', VS.voices.length ? 'Automatic (best for your language)' : 'Browser default']].concat(
    list.map((v) => [v.name, `${v.name} (${v.lang})`]),
  );
  if (cur && !list.some((v) => v.name === cur)) opts.push([cur, `${cur} (not on this device)`]);
  return `<div class="srow"><label for="${id}">Voice</label><select id="${id}" data-set="voiceName" aria-describedby="${id}-n">${opts
    .map(([v, l]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`)
    .join('')}</select><span></span></div><p class="note" id="${id}-n">${
    VS.voices.length
      ? `${VS.voices.length} voices on this device; voices in your language come first.`
      : 'Voices are still loading, or this device has none installed.'
  }</p>`;
}
function vTestRow() {
  return `<div class="btns"><button type="button" class="btn sm" data-vtest="1">Test voice</button></div>`;
}
function vUnsupRow() {
  return `<p class="note">Spoken text is not supported in this browser.</p>`;
}
if (typeof SET_UI !== 'undefined') {
  const rows = VSUP
    ? [
        [
          'voiceOn',
          'Spoken text',
          'check',
          null,
          'Reads on-screen text aloud. L repeats the last line, K stops, N turns it on or off.',
        ],
        vVoiceRow,
        ['voiceRate', 'Speech rate', 'range', 0.6, 1.6, 0.05, (v) => v.toFixed(2) + '×'],
        ['voicePitch', 'Speech pitch', 'range', 0.5, 1.5, 0.05, (v) => v.toFixed(2)],
        ['voiceVol', 'Speech volume', 'range', 0, 1, 0.05, pctS],
        [
          'voiceWhat',
          'What to read',
          'select',
          [
            ['important', 'Important only: cards, danger and goals'],
            ['all', 'Everything on screen'],
            ['menus', 'Everything, plus menu items as you move'],
          ],
          'If you use a screen reader, it already reads menu items: keep this off "plus menu items".',
        ],
        [
          'voiceStyle',
          'Spoken style',
          'select',
          [
            ['flavour', 'Story voice (old-fashioned English)'],
            ['plain', 'Plain modern English'],
          ],
        ],
        vTestRow,
      ]
    : [vUnsupRow];
  const i = SET_UI.findIndex((g) => g[0] === 'Audio');
  SET_UI.splice(i < 0 ? SET_UI.length : i + 1, 0, ['Voice', rows]);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-vtest]');
  if (!b) return;
  vUnlock();
  if (!getSetting('voiceOn')) {
    if (typeof announce === 'function') announce('Turn on Spoken text first.');
    return;
  }
  voiceSay('This is how spoken text will sound in the dungeon. Thou art an elf, and the labyrinth lieth.', {
    pri: VPRI.urgent,
    chan: 'test',
    force: true,
    replace: true,
  });
});

/* ---- first visit: ask on the title screen ---- */
function vAsked() {
  try {
    return !!(JSON.parse(localStorage.getItem(VOICE_KEY) || '{}') || {}).asked;
  } catch (e) {
    return true;
  }
}
function vSetAsked() {
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify({ asked: 1 }));
  } catch (e) {}
}
if (VSUP && !vAsked() && !getSetting('voiceOn'))
  (() => {
    const btns = document.querySelector('#title .btns');
    if (!btns) return;
    const d = document.createElement('div');
    d.id = 'vprompt';
    d.className = 'vprompt';
    d.setAttribute('role', 'group');
    d.setAttribute('aria-labelledby', 'vprompt-q');
    d.innerHTML =
      '<p id="vprompt-q">Turn on spoken text?</p><small>Reads cards, alerts and prompts aloud. You can change this later in Settings.</small><div class="vpb"><button type="button" class="btn sm" id="vpy">Yes</button><button type="button" class="btn sm" id="vpn">Not now</button></div>';
    btns.before(d);
    const done = (on) => {
      vSetAsked();
      d.remove();
      if (on) {
        vUnlock();
        setSetting('voiceOn', true);
      }
      if (typeof focusTitle === 'function' && (modal === 'title' || modal === 'confirm')) focusTitle();
    };
    $('vpy').onclick = () => done(true);
    $('vpn').onclick = () => done(false);
  })();
(() => {
  const st = document.createElement('style');
  st.textContent =
    '.vprompt{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px;margin:12px 0 0;padding:6px 6px 6px 12px;border:1px solid rgba(240,200,130,.35);border-radius:8px;background:rgba(0,0,0,.3)}' +
    '.vprompt p{margin:0;font-weight:700;flex:1 1 12em}.vprompt small{flex:1 1 100%;order:3;opacity:.8;font-size:13px}.vprompt .vpb{display:flex;gap:8px}' +
    '#tvoice{font-size:11px!important}#tvoice.on{border-color:#ffd27a!important;box-shadow:0 0 6px rgba(255,210,122,.6)}';
  document.head.appendChild(st);
})();

function voiceTestApi() {
  return {
    supported: VSUP,
    say: voiceSay,
    stop: voiceStop,
    repeat: voiceRepeat,
    last: () => VS.last,
    queue: () => ({
      cur: VS.Q.cur && VS.Q.cur.text,
      q: VS.Q.q.map((x) => x.text),
      held: (VS.held || []).map((x) => x.text),
    }),
    modalText: vModalText,
    unlocked: () => VS.unlocked,
  };
}
setTimeout(() => {
  if (window.__DD_TEST__) window.__DD_TEST__.voice = voiceTestApi();
}, 0);
