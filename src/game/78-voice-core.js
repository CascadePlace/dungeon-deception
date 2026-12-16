/* ---------- spoken text, pure part: speech text from HTML, sentence chunks, the speech queue, voice ranking ----------
   No DOM and no speechSynthesis here, so unit tests can load this fragment alone (78-voice.js is the runtime). */

// priorities: ambient (the Use prompt, lore) < event (toasts, tips, banners) < modal (cards) < urgent (danger, death)
const VPRI = { ambient: 1, event: 2, modal: 3, urgent: 4 };
const VQ_CAP = 8; // queued lines at most; the lowest priority, newest goes first
const VQ_HIST_MS = 60000;

/* ---- text: HTML (with <kbd> key caps, option numbers, separators) -> one speakable string ---- */
const V_ENT = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  middot: '·',
  times: '×',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
};
function vDecode(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    const r = V_ENT[e.toLowerCase()];
    return r === undefined ? m : r;
  });
}
// key-cap labels (as keyName() writes them) said aloud
const V_KEYS = {
  '`': 'backtick',
  '-': 'minus',
  '=': 'equals',
  '[': 'left bracket',
  ']': 'right bracket',
  '\\': 'backslash',
  ';': 'semicolon',
  "'": 'quote',
  ',': 'comma',
  '.': 'full stop',
  '/': 'slash',
  Esc: 'Escape',
  'Num Enter': 'numpad Enter',
  Up: 'Up arrow',
  Down: 'Down arrow',
  Left: 'Left arrow',
  Right: 'Right arrow',
  Unbound: 'no key',
};
function vKeyLabel(k) {
  k = String(k).replace(/\s+/g, ' ').trim();
  if (V_KEYS[k] !== undefined) return V_KEYS[k];
  return k
    .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2')
    .replace(/\s*·\s*/g, ' or ')
    .split(' ')
    .map((w) => (V_KEYS[w] !== undefined && w.length === 1 ? V_KEYS[w] : w))
    .join(' ');
}
const vStripTags = (s) => String(s).replace(/<[^>]*>/g, '');
// ensure a line ends a sentence (so the voice pauses between lines)
const vEndLine = (l) => (/[.!?…:;,]$/.test(l) ? l : l + '.');
function vSpeechText(html) {
  if (html == null) return '';
  let s = String(html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(svg|script|style|canvas)\b[\s\S]*?<\/\1>/gi, '');
  // <kbd>F</kbd>to flee -> "press F to flee"; <kbd>Enter</kbd>Pull the lever -> "Enter: Pull the lever"
  s = s.replace(/<kbd\b[^>]*>([\s\S]*?)<\/kbd>\s*/gi, (m, k, off, str) => {
    const lbl = vKeyLabel(vDecode(vStripTags(k)));
    if (!lbl) return '';
    const after = vDecode(vStripTags(str.slice(off + m.length))).trimStart(),
      before = vStripTags(str.slice(0, off)).trimEnd();
    if (/^\s*<kbd\b/i.test(str.slice(off + m.length))) return ' ' + lbl + ' '; // W A S D
    if (/^to\b/i.test(after)) return (/\b(press|tap|hold|click)$/i.test(before) ? ' ' : ' press ') + lbl + ' ';
    if (!after || /^[.,;:)]/.test(after)) return ' ' + lbl;
    if (/^(or|and)\b/i.test(after)) return ' ' + lbl + ' ';
    return ' ' + lbl + ': ';
  });
  // option numbers: <span class="k">2</span>The amber sigil -> "2: The amber sigil"
  s = s.replace(/<span class="k"[^>]*>([^<]*)<\/span>\s*/gi, (m, n) => (n.trim() ? ' ' + n.trim() + ': ' : ' '));
  // aria-label on an element with no text (rune buttons and the like)
  s = s.replace(/<(\w+)\b[^>]*\baria-label="([^"]*)"[^>]*>\s*<\/\1>/gi, ' $2 ');
  // summary rows: <li><span>Time</span><b>1:23</b></li> -> "Time: 1:23"
  s = s.replace(/<\/span>\s*<b\b/gi, '</span>: <b');
  // block ends become line breaks; small print and separators become pauses
  s = s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|li|div|h[1-6]|dd|tr|ul|ol|section|fieldset|legend|label|button|table)\b[^>]*>/gi, '\n')
    .replace(/<\/dt>/gi, ': ')
    .replace(/<span class="(?:dd\w*|sep)"[^>]*>/gi, '\n')
    .replace(/<\/?small\b[^>]*>/gi, ' , ');
  s = vDecode(vStripTags(s));
  s = s
    .replace(/[“”"«»]/g, '')
    .replace(/\s*·\s*/g, ', ')
    .replace(/(\d)\s*×/g, '$1 times')
    .replace(/×\s*(\d)/g, 'times $1')
    .replace(/…/g, '...')
    .replace(/\s+[—–]\s+/g, ', ')
    .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 of $2')
    .replace(/(^|[\s(])\+(\d)/g, '$1plus $2')
    .replace(/(^|[\s(])[-−](\d)/g, '$1minus $2')
    .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2');
  const lines = s
    .split('\n')
    .map((l) =>
      l
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.;:!?)])/g, '$1')
        .replace(/([,;:])(?:\s*[,;:])+/g, '$1')
        .replace(/,\s*([.!?])/g, '$1')
        .replace(/^[\s,;:.]+/, '')
        .replace(/[\s,;:]+$/, '')
        .trim(),
    )
    .filter((l) => /[A-Za-z0-9]/.test(l));
  return lines.map(vEndLine).join(' ');
}
// normalised form for dedupe: case, punctuation and spacing ignored
const vNorm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();

// does the normalised line `big` contain the normalised line `small` as whole words?
const vHas = (big, small) => (' ' + big + ' ').includes(' ' + small + ' ');

/* ---- chunks: Chrome stops an utterance after about 15 seconds, so speak long text in sentence-sized pieces ---- */
function vChunks(text, max) {
  max = Math.max(40, max || 160);
  const t = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t) return [];
  // sentence ends: . ! ? (and closing quotes) followed by a space, so "3.15" stays whole
  const sents = t.split(/(?<=[.!?]["'’”)]*)\s+/);
  const pieces = [];
  for (let s of sents) {
    s = s.trim();
    if (!s) continue;
    if (s.length <= max) {
      pieces.push(s);
      continue;
    }
    // too long: split at commas / semicolons / colons, then at word gaps
    let cur = '';
    for (const part of s.split(/(?<=[,;:])\s+/)) {
      if (part.length > max) {
        for (const w of part.split(' ')) {
          if (cur && (cur + ' ' + w).length > max) {
            pieces.push(cur);
            cur = w;
          } else cur = cur ? cur + ' ' + w : w;
        }
      } else if (cur && (cur + ' ' + part).length > max) {
        pieces.push(cur);
        cur = part;
      } else cur = cur ? cur + ' ' + part : part;
    }
    if (cur) pieces.push(cur);
  }
  // join short sentences up to the limit, so the voice does not stop after every few words
  const out = [];
  for (const p of pieces) {
    if (out.length && (out[out.length - 1] + ' ' + p).length <= max) out[out.length - 1] += ' ' + p;
    else out.push(p);
  }
  return out;
}

/* ---- the queue: priority, interrupt, dedupe, rate limit ----
   item: { text, pri (VPRI), chan ('toast', 'hint', 'modal', 'focus'...), replace (newest of its channel wins),
           gap (ms: at most one line of this channel per gap), dedupe (ms: the same words are not said again within
           this long; default 6000), force (skip dedupe and rate limit: the repeat key, Test voice) }
   vqPush returns 'drop' (nothing to do), 'queue' (start speaking if idle) or 'interrupt' (cancel what is speaking). */
function vqNew() {
  return { cur: null, q: [], hist: [], chanT: {} };
}
function vqPush(Q, it, now) {
  const n = vNorm(it.text);
  if (!n) return 'drop';
  it.norm = n;
  it.pri = it.pri || VPRI.event;
  it.chan = it.chan || 'misc';
  it.at = now;
  Q.hist = Q.hist.filter((h) => now - h.at < VQ_HIST_MS);
  if (!it.force) {
    const dd = it.dedupe == null ? 6000 : it.dedupe;
    // the same words (or words already inside a longer line) speaking, waiting or said a moment ago.
    // dedupe 0 (menu focus) turns this off: moving back to a button reads it again
    if (dd > 0) {
      if (Q.cur && vHas(Q.cur.norm, n)) return 'drop';
      if (Q.q.some((x) => vHas(x.norm, n))) return 'drop';
      if (Q.hist.some((h) => now - h.at < dd && vHas(h.norm, n))) return 'drop';
    }
    // noisy channels: one line per gap; a newer line replaces a waiting one of its channel
    const last = Q.chanT[it.chan];
    if (it.gap && last != null && now - last < it.gap) {
      const i = Q.q.findIndex((x) => x.chan === it.chan);
      if (i < 0) return 'drop';
      Q.q.splice(i, 1);
    }
  }
  Q.chanT[it.chan] = now;
  Q.hist.push({ norm: n, at: now });
  // a longer line supersedes waiting lines it contains (a boss banner and its toast)
  Q.q = Q.q.filter((x) => !(x.pri <= it.pri && x.chan !== 'focus' && vHas(n, x.norm)));
  if (it.replace) Q.q = Q.q.filter((x) => x.chan !== it.chan);
  let cut = false;
  if (Q.cur) {
    if (it.replace && Q.cur.chan === it.chan) cut = true;
    else if (it.pri > Q.cur.pri && it.pri >= VPRI.modal) cut = true;
    else if (it.force && it.pri >= Q.cur.pri) cut = true;
  }
  if (it.pri >= VPRI.urgent) Q.q = Q.q.filter((x) => x.pri > VPRI.ambient); // stale prompts after danger
  if (cut) {
    Q.q.unshift(it);
    vqCap(Q);
    return 'interrupt';
  }
  let i = Q.q.findIndex((x) => x.pri < it.pri);
  if (i < 0) i = Q.q.length;
  Q.q.splice(i, 0, it);
  vqCap(Q);
  return Q.q.includes(it) ? 'queue' : 'drop';
}
function vqCap(Q) {
  while (Q.q.length > VQ_CAP) {
    let lo = Q.q.length - 1;
    for (let i = Q.q.length - 1; i >= 0; i--) if (Q.q[i].pri < Q.q[lo].pri) lo = i;
    Q.q.splice(lo, 1);
  }
}
// the next line to speak (skipping lines whose moment has passed: valid() false), or null
function vqNext(Q) {
  Q.cur = null;
  while (Q.q.length) {
    const it = Q.q.shift();
    if (it.valid && !it.valid()) continue;
    Q.cur = it;
    break;
  }
  return Q.cur;
}
function vqClear(Q, pred) {
  Q.q = pred ? Q.q.filter((x) => !pred(x)) : [];
}

/* ---- what to say for each voiceWhat setting ---- */
// it.imp: important (cards, danger, objectives); it.chan 'focus': menu focus (opt-in); it.shopFocus: merchant wares
function vWanted(what, it) {
  if (it.force) return true;
  if (it.chan === 'focus') return what === 'menus' || (what === 'all' && !!it.shopFocus);
  if (what === 'important') return !!it.imp || it.pri >= VPRI.modal;
  return true;
}

/* ---- voices: prefer the player's language, then other dialects of it, then English ---- */
const vLang = (l) =>
  String(l || '')
    .replace('_', '-')
    .toLowerCase();
function vRankVoices(voices, lang) {
  const L = vLang(lang),
    base = L.split('-')[0];
  const score = (v) => {
    const vl = vLang(v.lang);
    return vl === L ? 0 : vl.split('-')[0] === base ? 1 : vl.split('-')[0] === 'en' ? 2 : 3;
  };
  return [...(voices || [])]
    .filter((v) => v && v.name)
    .map((v, i) => ({ v, i, s: score(v) }))
    .sort((a, b) => a.s - b.s || !!b.v.default - !!a.v.default || !!b.v.localService - !!a.v.localService || a.i - b.i)
    .map((x) => x.v);
}
// the voice to use: the chosen one by name if it exists, else the best ranked (null: let the browser choose)
function vPickVoice(voices, name, lang) {
  const list = voices || [];
  if (name) {
    const v = list.find((x) => x.name === name || x.voiceURI === name);
    if (v) return v;
  }
  return vRankVoices(list, lang)[0] || null;
}
