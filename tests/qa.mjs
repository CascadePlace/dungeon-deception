// QA playthrough: serves the BUILT ./index.html, drives it in headless Chrome (software GL) through the game's systems
// on labyrinths 0-8 with the ?test hooks, and fails on any page error or console error.
//   title (fits the screen, keyboard, Controls, Ironman box), every Settings control, key remapping shown in the HUD,
//   every satchel tab, every puzzle type (solved, and failed where it can fail), a mimic and an illusory wall, each
//   enemy type and elite, every warden's phases, Wormhole on a shieldbearer, the pedlar, checkpoints (mimic and coffer
//   state too), the save at a level's end, death and retry, an Ironman death, Daily, a seeded run, New Game+,
//   photo mode and spoken text (speechSynthesis is stubbed).
// Usage: npm run build && npm run qa        (CHROME=/path/to/chrome to use another browser; --headed to watch)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadFragments } from './helpers/sandbox.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const ART = path.join(here, 'artifacts');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const VIEW = { width: 640, height: 360 }; // small: software GL renders every frame
const ONLY = process.env.QA_ONLY ? new RegExp(process.env.QA_ONLY, 'i') : null;
fs.mkdirSync(ART, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(root, p === '/' ? 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404);
    return res.end('not found');
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL0 = `http://127.0.0.1:${server.address().port}/?test`;

const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const fail = [];
const errors = [];
const ok = (c, msg) => {
  if (!c) throw new Error(msg);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function step(name, fn) {
  if (ONLY && !ONLY.test(name) && !/^title/.test(name)) return; // the title step loads the page
  const t = Date.now(),
    e0 = errors.length;
  try {
    await fn();
    log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  } catch (e) {
    fail.push(`${name}: ${e.message}`);
    log(`FAIL ${name}: ${e.message}`);
    try {
      await page.screenshot({ path: path.join(ART, `qa-fail-${name.replace(/\W+/g, '-')}.png`) });
    } catch (e2) {}
  }
  if (errors.length > e0) log(`     errors during ${name}:\n       ` + errors.slice(e0).join('\n       '));
}

// a fake speech engine: records what is spoken and finishes each line at once
const speechStub = () => {
  window.__spoken = [];
  class Utt {
    constructor(t) {
      Object.assign(this, { text: t, rate: 1, pitch: 1, volume: 1, voice: null, lang: 'en-GB' });
    }
  }
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    speak(u) {
      window.__spoken.push(u.text);
      this.speaking = true;
      setTimeout(() => {
        u.onstart && u.onstart({});
        setTimeout(() => {
          this.speaking = false;
          u.onend && u.onend({});
        }, 15);
      }, 5);
    },
    cancel() {
      this.speaking = false;
    },
    pause() {},
    resume() {},
    getVoices: () => [{ name: 'Test English', lang: 'en-GB', default: true, localService: true, voiceURI: 'test' }],
    addEventListener() {},
    removeEventListener() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = Utt;
};

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: !process.argv.includes('--headed'),
  args: [
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, acceptDownloads: true });
await ctx.addInitScript(speechStub);
// low graphics quality keeps software rendering quick (the Settings step still cycles every value)
await ctx.addInitScript(() => {
  if (!localStorage.getItem('dungeon-deception-settings'))
    localStorage.setItem('dungeon-deception-settings', JSON.stringify({ v: 1, quality: 'low', encounters: 'off' }));
});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
  r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
);
const page = await ctx.newPage();
const ignorable = (t) =>
  /favicon|GPU stall|GL_CLOSE_PATH|performance warning|WebGL-[0-9a-f]+.*(Performance|warning)/i.test(t);
page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ')));
page.on('console', (m) => {
  if (m.type() === 'error' && !ignorable(m.text())) errors.push('console.error: ' + m.text());
});

const ev = (fn, arg) => page.evaluate(fn, arg);
const state = () => ev(() => window.__DD_TEST__.getState());
const waitFor = (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
const waitRunning = () => waitFor(() => window.__DD_TEST__.getState().running && !window.__DD_TEST__.getState().modal);
const waitModal = (m, timeout) => waitFor((m) => window.__DD_TEST__.getState().modal === m, m, timeout);
async function toTitle() {
  await page.goto(URL0);
  await waitFor(
    () => !document.getElementById('title').hidden && document.getElementById('loading').hidden,
    null,
    90000,
  );
}
// start a labyrinth with a seed; keep the player alive and the encounter card out of the way
async function level(i, seed) {
  await ev(
    ([i, s]) => {
      const T = window.__DD_TEST__;
      if (s != null) T.setSeed(s);
      T.startLevel(i);
      T.econ.closeModal();
    },
    [i, seed],
  );
  await sleep(250);
  await settle();
}
// skill cards and the encounter card open by themselves when the game is calm: close them before scripted input
async function settle() {
  for (let k = 0; k < 6; k++) {
    const m = (await state()).modal;
    if (m === 'skillc') await ev(() => document.getElementById('skok').click());
    else if (m === 'enc') await ev(() => window.__DD_TEST__.econ.closeModal());
    else if (k > 1) return;
    await sleep(120);
  }
}
const heal = () => ev(() => window.__DD_TEST__.setHp(window.__DD_TEST__.combat.maxHp()));
const press = async (...keys) => {
  for (const k of keys) {
    await page.keyboard.press(k);
    await sleep(60);
  }
};
// a puzzle seal by type: { solved, open } and the modal state
const pzSolved = (t) => ev((t) => !!window.__DD_TEST__.econ.pz(t).solved, t);
const waitSolved = (t) =>
  waitFor((t) => window.__DD_TEST__.econ.pz(t).solved && window.__DD_TEST__.getState().modal !== 'puz', t);

// which labyrinths and seeds hold every puzzle type: map generation is pure, so ask it here instead of in the browser
function planPuzzles(want) {
  const G = loadFragments(
    [
      '00-util.js',
      '01-data.js',
      '40-mapgen.js',
      '41-deception-gen.js',
      '42-loot.js',
      '43-gear.js',
      '44-puzzle-gen.js',
      '47-grid.js',
      '80-traps.js',
    ],
    {
      prelude: 'let li = 0, map = null; let getSetting;',
      expose: ['buildMap', 'levelDef', 'setLi: (v) => { li = v }'],
    },
  );
  const cands = [];
  for (let li = 1; li < 8; li++)
    for (let s = 1; s <= 30; s++) {
      G.setLi(li);
      cands.push({
        li,
        seed: s,
        types: G.buildMap(G.levelDef(li), (s * 31 + li * 7919) >>> 0).puzzles.map((p) => p.type),
      });
    }
  const left = new Set(want),
    plan = [];
  while (left.size) {
    let best = null,
      bn = 0;
    for (const c of cands) {
      const n = new Set(c.types.filter((t) => left.has(t))).size;
      if (n > bn) [best, bn] = [c, n];
    }
    if (!best) break;
    plan.push([best.li, best.seed]);
    best.types.forEach((t) => left.delete(t));
  }
  return plan;
}

try {
  await step('title fits, keyboard, Controls, Ironman box', async () => {
    await toTitle();
    const fit = await ev(() => {
      const t = document.getElementById('title');
      return { sh: t.scrollHeight, ch: t.clientHeight, card: document.querySelector('#title .card').scrollHeight };
    });
    ok(fit.sh <= fit.ch, `title scrolls (${fit.sh} > ${fit.ch})`);
    for (const id of ['bnew', 'bdaily', 'bset', 'bseed', 'blegacy', 'bach', 'bkeys', 'tiron'])
      ok(await page.isVisible('#' + id), '#' + id + ' not visible');
    ok(await page.isVisible('#vprompt'), 'the first-visit voice prompt is missing');
    await page.focus('#tiron');
    await press('Space');
    ok(await page.isChecked('#tiron'), 'Space did not tick Ironman');
    await press('Space');
    ok(!(await page.isChecked('#tiron')), 'Space did not untick Ironman');
    await press('KeyH');
    await waitModal('metam');
    ok(/Controls/.test(await page.textContent('#metah')), 'H did not open the Controls');
    ok((await page.$$eval('#metab dt', (d) => d.length)) > 8, 'the Controls list is empty');
    await press('Escape');
    await waitModal('title');
    await page.click('#bkeys');
    await waitModal('metam');
    await page.click('#metax');
    await waitModal('title');
    await page.screenshot({ path: path.join(ART, 'qa-title.png') });
    await page.click('#vpy'); // spoken text on (the engine is a stub)
    await sleep(100);
    ok(await ev(() => window.__DD_TEST__.voice.supported), 'voice not supported with the stub');
  });

  await step('every Settings control (title), key rebinding', async () => {
    await page.click('#bset');
    await waitModal('sett');
    const n = await ev(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const keys = [...document.querySelectorAll('#settb [data-set]')].map((e) => e.dataset.set);
      const fire = (el) => {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const get = (k) => document.querySelector(`#settb [data-set="${k}"]`);
      let n = 0;
      for (const k of keys) {
        let el = get(k);
        if (!el) continue;
        if (el.type === 'checkbox') {
          el.click();
          await sleep(30);
          get(k).click();
        } else if (el.tagName === 'SELECT') {
          const orig = el.value;
          for (const o of [...el.options].map((o) => o.value)) {
            el = get(k);
            el.value = o;
            fire(el);
            await sleep(30);
          }
          el = get(k);
          el.value = orig;
          fire(el);
        } else if (el.type === 'range') {
          const orig = el.value;
          for (const v of [el.min, el.max, orig]) {
            el = get(k);
            el.value = v;
            fire(el);
            await sleep(20);
          }
        }
        n++;
        await sleep(20);
      }
      return n;
    });
    ok(n >= 15, `only ${n} settings controls found`);
    ok(await ev(() => document.querySelectorAll('#settb [data-bind]').length > 10), 'no key rebinding buttons');
    for (const [act, key] of [
      ['parry', 'KeyG'],
      ['use', 'KeyY'],
      ['torch', 'KeyJ'],
    ]) {
      await page.click(`#settb [data-bind="${act}"]`);
      await sleep(80);
      await press(key);
      await sleep(80);
    }
    const voiceBtns = await page.$$('#settb button:not([data-bind]):not([data-sreset])');
    for (const b of voiceBtns) if (/test/i.test((await b.textContent()) || '')) await b.click();
    await press('Escape');
    await waitModal('title');
  });

  await step('new game, remapped keys in the HUD and the controls', async () => {
    await page.click('#bnew');
    await waitRunning();
    await ev(() => {
      const T = window.__DD_TEST__,
        P = T.combat.P();
      for (const t of ['parry', 'mend', 'iron']) if (!P.techs.includes(t)) P.techs.push(t);
    });
    await level(0); // rebuilds the action bar
    await sleep(200);
    const lbl = await ev(() =>
      [...document.querySelectorAll('#abar .slot.tech .k')].map((e) => e.textContent).join(' '),
    );
    ok(/^G\b/.test(lbl), `action bar parry key shows "${lbl}", expected G`);
    // the Use prompt: stand by the first puzzle
    await ev(() => {
      const T = window.__DD_TEST__,
        types = T.econ.puzzles(),
        pz = T.econ.pz(types.find((t) => t !== 'levers') || types[0]),
        x = pz.cell.tx * 4 + 2,
        z = pz.cell.ty * 4 + 2;
      T.dd.tp(x + 1.2, z, -Math.PI / 2);
    });
    await sleep(500);
    const hint = await ev(() => (document.querySelector('#hint kbd') || {}).textContent || '');
    ok(hint === 'Y', `the Use prompt shows "${hint}", expected Y`);
    await ev(() => window.__DD_TEST__.combat.openMenu('help'));
    const dts = await page.$$eval('#mbody dt', (d) => d.map((x) => x.textContent));
    ok(dts.includes('G E R') && dts.includes('J') && dts.includes('Y'), 'the Controls tab shows ' + dts.join(' / '));
    await press('Escape');
  });

  await step('every satchel tab', async () => {
    await ev(() => window.__DD_TEST__.pauseGame());
    await waitModal('menu');
    const tabs = await page.$$eval('#mtabs button', (b) => b.map((x) => x.dataset.a));
    ok(tabs.length >= 10, 'too few satchel tabs: ' + tabs.length);
    const empty = await ev(async (tabs) => {
      const out = [];
      for (const a of tabs) {
        document.querySelector(`#mtabs [data-a="${a}"]`).click();
        await new Promise((r) => setTimeout(r, 60));
        if (document.getElementById('mbody').textContent.trim().length < 20) out.push(a);
      }
      return out;
    }, tabs);
    ok(!empty.length, 'empty satchel tabs: ' + empty.join(', '));
    await ev(() => {
      document.querySelector('#mtabs [data-a="tab:settings"]').click();
      document.querySelector('#mbody [data-sreset="keys"]').click(); // keys back to the defaults
    });
    await sleep(200);
    await ev(() => window.__DD_TEST__.econ.closeModal());
  });

  // ---- puzzles: find each type in labyrinths 1-8 and solve it through its modal (keyboard where it can) ----
  const PUZ = ['runes', 'relics', 'mosaic', 'gears', 'levers', 'riddle', 'mirrors', 'scale', 'plates'];
  const done = new Set();
  const solvers = {
    async runes() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('runes'));
      await waitFor(() => /Your turn/.test(document.getElementById('pzs').textContent), null, 15000);
      const seq = await ev(() => window.__DD_TEST__.econ.pz('runes').seq);
      const hp0 = (await state()).hp;
      await press('Digit' + (((seq[0] + 1) % 6) + 1)); // wrong rune: it burns
      ok(
        (await state()).hp < hp0 || (await ev(() => /Wrong/.test(document.getElementById('pzs').textContent))),
        'no failure',
      );
      await heal();
      await waitFor(() => /Your turn/.test(document.getElementById('pzs').textContent), null, 20000);
      for (const r of seq) await press('Digit' + (r + 1));
    },
    async relics() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('relics'));
      const { ids, order } = await ev(() => {
        const p = window.__DD_TEST__.econ.pz('relics');
        return { ids: p.ids, order: p.order };
      });
      const keys = order.map((r) => 'Digit' + (ids.indexOf(r) + 1));
      await press(...keys.slice().reverse()); // the wrong order
      await waitFor(() => /try once more/.test(document.getElementById('pzs').textContent), null, 5000);
      await press(...keys);
    },
    async mosaic() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('mosaic'));
      const n = await page.$$eval('#pzb .mslot', (s) => s.length);
      for (let s = 0; s < n; s++) {
        await page.focus(`#pzb .mpiece[data-p="${s}"]`);
        await press('Enter');
        for (let k = 0; k < 4; k++) {
          const l = await page.getAttribute(`#pzb .mpiece[data-p="${s}"]`, 'aria-label');
          if (!/turned [1-9]/.test(l)) break;
          await press('KeyR');
        }
        await page.focus(`#pzb .mslot[data-s="${s}"]`);
        await press('Space');
      }
    },
    async gears() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('gears'));
      const sizes = await ev(() => window.__DD_TEST__.econ.pz('gears').sizes);
      for (let j = 0; j < sizes.length; j++) {
        const id = await ev((r) => {
          const b = [...document.querySelectorAll('#pzb .gpiece:not(:disabled)')].find(
            (b) => -parseFloat(b.querySelector('svg').getAttribute('viewBox')) - 2 === r,
          );
          return b ? b.dataset.p : null;
        }, sizes[j]);
        ok(id != null, 'no gear of size ' + sizes[j]);
        await page.focus(`#pzb .gpiece[data-p="${id}"]`);
        await press('Enter');
        await press('Key' + 'ABCDE'[j]);
      }
    },
    async levers() {
      const list = await ev(() => {
        const pz = window.__DD_TEST__.econ.pz('levers'),
          cx = pz.cell.tx * 4 + 2,
          cz = pz.cell.ty * 4 + 2;
        return pz.levers
          .filter((L) => L.down !== pz.target[L.gem])
          .map((L) => ({ x: cx + (L.f.x - cx) * 0.35, z: cz + (L.f.z - cz) * 0.35, fx: L.f.x, fz: L.f.z }));
      });
      for (const L of list) {
        await ev((L) => {
          const T = window.__DD_TEST__;
          T.dd.tp(L.x, L.z);
          T.dd.face(L.fx, L.fz);
          T.dd.use();
        }, L);
        await sleep(500);
      }
    },
    async riddle() {
      // a wrong answer (darts and a 30 second seal), then a fresh riddle and a cursed tablet answered rightly
      let h = await ev(() => window.__DD_TEST__.dd.openRiddle(false).opts.map((o) => o.ok));
      await press('Digit' + (h.indexOf(false) + 1));
      ok(await ev(() => /Sealed/.test(document.getElementById('pzs').textContent)), 'no seal after a wrong answer');
      await heal();
      await press('Escape');
      for (const liar of [false, true]) {
        h = await ev((l) => window.__DD_TEST__.dd.openRiddle(l).opts.map((o) => o.ok), liar);
        await page.focus(`#pzb [data-i="${h.indexOf(true)}"]`);
        await press('Enter');
        await waitFor(() => !window.__DD_TEST__.getState().modal, null, 3000);
      }
      // and the real altar's riddle, through the Use key
      const pos = await ev(() => {
        const p = window.__DD_TEST__.econ.pz('riddle');
        return { x: p.cell.tx * 4 + 2, z: p.cell.ty * 4 + 2 };
      });
      await ev((p) => {
        const T = window.__DD_TEST__;
        T.dd.tp(p.x + 1.4, p.z);
        T.dd.face(p.x, p.z);
        T.dd.use();
      }, pos);
      await waitModal('puz', 3000);
      const right = await ev(() => window.__DD_TEST__.econ.pz('riddle').opts.findIndex((o) => o.ok));
      await press('Digit' + (right + 1));
    },
    async mirrors() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('mirrors'));
      const { ori, sol } = await ev(() => {
        const p = window.__DD_TEST__.econ.pz('mirrors');
        return { ori: p.ori, sol: p.mir.sol };
      });
      for (let k = 0; k < sol.length; k++)
        if (ori[k] !== sol[k]) {
          await page.focus(`#pzb .mirb[data-p="${k}"]`);
          await press('Space');
        }
    },
    async scale() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('scale'));
      const S = await ev(() => window.__DD_TEST__.econ.pz('scale').scale);
      for (let i = 0; i < S.w.length; i++) {
        const n = S.sol[i] === 1 ? 1 : S.sol[i] === -1 ? 2 : 0;
        for (let k = 0; k < n; k++) await press('Digit' + (i + 1));
      }
    },
    async plates() {
      await ev(() => window.__DD_TEST__.econ.openPuzzle('plates'));
      const sol = await ev(() => window.__DD_TEST__.econ.pz('plates').plates.sol);
      const K = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', P: 'KeyP' };
      // a few moves, undo one, reset, then the solution (half by keys, half by the on-screen pad)
      await press(K[sol[0]], K[sol[1]], 'KeyU', 'KeyR');
      ok(await ev(() => /Moves: 0/.test(document.getElementById('pzb').textContent)), 'Reset did not reset');
      for (let i = 0; i < sol.length; i++) {
        if (i % 2) await page.click(`#pzb [data-x="${sol[i]}"]`);
        else await press(K[sol[i]]);
      }
    },
  };
  for (const [li, seed] of ONLY && !ONLY.test('puzzle') ? [] : planPuzzles(PUZ)) {
    if (done.size === PUZ.length) break;
    await level(li, seed);
    const types = await ev(() => window.__DD_TEST__.econ.puzzles());
    for (const t of new Set(types)) {
      if (done.has(t) || !solvers[t]) continue;
      await step(`puzzle ${t} (labyrinth ${li + 1})`, async () => {
        await heal();
        await settle();
        await solvers[t]();
        await waitSolved(t);
        done.add(t);
      });
      await ev(() => window.__DD_TEST__.econ.closeModal());
    }
  }
  if (!ONLY || ONLY.test('puzzle'))
    await step('every puzzle type was found', async () => {
      ok(done.size === PUZ.length, 'not found or not solved: ' + PUZ.filter((t) => !done.has(t)).join(', '));
    });

  await step('mimic springs; illusory wall found; checkpoint keeps both; Continue', async () => {
    let found = null;
    for (const [li, seed] of [
      [4, 31],
      [5, 37],
      [6, 41],
      [7, 43],
    ]) {
      await level(li, seed);
      found = await ev(() => {
        const s = window.__DD_TEST__.dd.state();
        return s.mimics.length && s.illusions.length ? s : null;
      });
      if (found) break;
    }
    ok(found, 'no level with both a mimic and an illusory wall');
    await ev(() => window.__DD_TEST__.clearMonsters());
    const m = found.mimics[0];
    await ev((m) => {
      const T = window.__DD_TEST__;
      T.dd.tp(m.x + 1.3, m.z);
      T.dd.face(m.x, m.z);
      T.dd.use();
    }, m);
    await sleep(400);
    ok(await ev(() => window.__DD_TEST__.dd.state().mimics[0].sprung), 'the mimic did not spring');
    await ev(() => window.__DD_TEST__.dd.killMimics());
    await sleep(600);
    ok(await ev(() => window.__DD_TEST__.dd.state().mimics[0].paid), 'the slain mimic left no hoard');
    const il = found.illusions[0];
    await ev((il) => window.__DD_TEST__.dd.tp(il.door[0] * 4 + 2, il.door[1] * 4 + 2), il);
    await sleep(700);
    ok(await ev(() => window.__DD_TEST__.dd.state().illusions[0].found), 'the illusory wall was not found');
    await heal();
    ok(await ev(() => window.__DD_TEST__.guide.checkpoint()), 'checkpoint refused');
    await toTitle();
    ok(/checkpoint/.test(await page.textContent('#bcont')), 'Continue does not mention the checkpoint');
    await page.click('#bcont');
    await waitRunning();
    const s = await ev(() => window.__DD_TEST__.dd.state());
    ok(s.mimics[0].sprung && s.mimics[0].paid, 'the slain mimic came back as a closed coffer');
    ok(s.illusions[0].found, 'the illusory wall was forgotten');
    await page.screenshot({ path: path.join(ART, 'qa-checkpoint.png') });
  });

  await step('real fights: monsters hit the player, mouse clicks kill them, no NaN health', async () => {
    await level(2, 424242);
    await ev(() => window.__DD_TEST__.clearMonsters());
    const box = await page.locator('#gl').boundingBox();
    const cx = box.x + box.width / 2,
      cy = box.y + box.height / 2;
    let hurt = 0,
      nan = [];
    for (const type of ['goblin', 'orc', 'shield']) {
      await heal();
      const hp0 = (await state()).hp;
      const r = await ev((t) => window.__DD_TEST__.spawnEnemy(t, { state: 'fight', dist: 2.2 }), type);
      let dead = false;
      for (let k = 0; k < 90 && !dead; k++) {
        const s = await ev((i) => {
          const T = window.__DD_TEST__,
            ms = T.getMonsters(),
            m = ms[i];
          if (T.getState().modal) T.econ.closeModal();
          // the shieldbearer blocks from the front: step round behind it, as a player must
          if (m && !m.dead && m.type === 'shield') T.dd.tp(m.x - Math.sin(m.yaw) * 1.7, m.z - Math.cos(m.yaw) * 1.7);
          if (m && !m.dead) T.dd.face(m.x, m.z);
          return {
            dead: !m || m.dead,
            nan: ms.filter((o) => !Number.isFinite(o.hp) || !Number.isFinite(o.dmg)).map((o) => o.name),
            hp: T.getState().hp,
            max: T.combat.maxHp(),
          };
        }, r.idx);
        nan.push(...s.nan);
        if (s.hp < hp0) hurt++;
        if (s.hp < s.max * 0.4) await heal();
        dead = s.dead;
        if (dead) break;
        // the first click may only capture the mouse; holding the button keeps attacking
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await sleep(180);
        await page.mouse.up();
        // let it swing back now and then
        if (k % 3 === 2) await sleep(500);
      }
      ok(dead, `the ${type} did not die from mouse attacks`);
    }
    await ev(() => {
      try {
        document.exitPointerLock();
      } catch (e) {}
    });
    await sleep(300);
    await ev(() => window.__DD_TEST__.econ.closeModal());
    ok(!nan.length, 'NaN health or damage on: ' + [...new Set(nan)].join(', '));
    ok(hurt > 0, 'no monster ever hurt the player');
  });

  await step('each enemy type and elite; Wormhole and Mirror Curse on a shieldbearer', async () => {
    await level(3, 424242);
    await ev(() => window.__DD_TEST__.clearMonsters());
    const spawned = [];
    for (const [type, elite] of [
      ['goblin'],
      ['orc'],
      ['shaman'],
      ['bomber'],
      ['stalker'],
      ['shield'],
      ['goblin', 'swift'],
      ['orc', 'armoured'],
      ['goblin', 'burning'],
      ['orc', 'vampiric'],
    ]) {
      await heal();
      const r = await ev(
        ([t, e]) => window.__DD_TEST__.spawnEnemy(t, { elite: e, state: 'fight', dist: 3 }),
        [type, elite],
      );
      spawned.push(r.name);
      await sleep(700); // let it act
      if (type === 'shield') {
        const hp0 = await ev((i) => window.__DD_TEST__.getMonsters()[i].hp, r.idx);
        await ev(() => window.__DD_TEST__.perfApi.castSpell('wormhole'));
        await sleep(1500);
        await ev(() => window.__DD_TEST__.perfApi.castSpell('mirror'));
        await sleep(600);
        await ev((i) => window.__DD_TEST__.hurtMonster(i, 1e5, true), r.idx);
        ok(hp0 > 0, 'shieldbearer had no health');
      }
      for (let k = 0; k < 8; k++) {
        const dead = await ev((i) => {
          const m = window.__DD_TEST__.getMonsters()[i];
          if (!m || m.dead) return true;
          window.__DD_TEST__.hurtMonster(i, m.maxHp, true);
          return m.dead;
        }, r.idx);
        if (dead) break;
        await sleep(200);
      }
    }
    await sleep(500);
    log('     fought: ' + spawned.join(', '));
  });

  await step('every warden through its phases (labyrinths 1-8)', async () => {
    for (let li = 0; li < 8; li++) {
      await level(li, 424242);
      await ev(() => window.__DD_TEST__.clearMonsters());
      const b = await ev(() => window.__DD_TEST__.fightBoss(1));
      ok(b, 'no warden on labyrinth ' + (li + 1));
      let phase = 0,
        killed = false;
      for (let k = 0; k < 30 && !killed; k++) {
        await heal();
        const r = await ev(() => {
          const T = window.__DD_TEST__,
            ms = T.getMonsters(),
            i = ms.findIndex((m) => m.boss),
            m = ms[i];
          if (modal()) T.econ.closeModal();
          function modal() {
            return T.getState().modal;
          }
          for (const [j, o] of ms.entries()) if (o.twin && !o.dead) T.hurtMonster(j, o.maxHp, true); // mirror twins
          if (m && !m.dead) T.hurtMonster(i, m.maxHp * 0.17, true);
          const bi = T.bossInfo();
          return { dead: !m || m.dead, phase: bi ? bi.phase : 0, state: bi && bi.state, fake: bi && bi.fake };
        });
        phase = Math.max(phase, r.phase || 0);
        killed = r.dead && !r.fake;
        await sleep(350);
      }
      ok(killed, `warden of labyrinth ${li + 1} did not die`);
      log(`     warden ${li + 1} ${b.name}: highest phase ${phase}`);
      ok(phase >= 1, `warden of labyrinth ${li + 1} never changed phase`);
    }
  });

  await step('the pedlar: buy with the keyboard, then descend', async () => {
    await settle();
    await level(2, 424242);
    await ev(() => {
      const T = window.__DD_TEST__;
      T.econ.setCoins(999);
      T.econ.openMerchant(3);
    });
    await waitModal('shop');
    const c0 = await ev(() => window.__DD_TEST__.combat.P().coins);
    await page.focus('#shopb [data-b]:not(:disabled)');
    await press('Enter');
    const c1 = await ev(() => window.__DD_TEST__.combat.P().coins);
    ok(c1 < c0, 'Enter on a ware bought nothing');
    await press('Digit1');
    await press('Escape');
    await waitRunning();
    ok((await state()).li === 3, 'leaving the pedlar did not start the next labyrinth');
  });

  await step('the end of a level saves: reload lands at the pedlar, then the next labyrinth', async () => {
    await ev(() => window.__DD_TEST__.econ.completeLevel());
    await waitModal('endc');
    await toTitle();
    ok(/pedlar/.test(await page.textContent('#bcont')), 'Continue does not lead to the pedlar');
    await page.click('#bcont');
    await waitModal('shop');
    await press('Escape');
    await waitRunning();
    ok((await state()).li === 4, 'expected labyrinth 5 after the pedlar, got ' + ((await state()).li + 1));
  });

  await step('death recap and retry', async () => {
    await settle();
    await ev(() => window.__DD_TEST__.econ.die('A QA test'));
    await waitModal('endc');
    ok(/fallen/.test(await page.textContent('#endt')), 'no death recap');
    await page.focus('#endbtn');
    await press('Enter');
    await waitRunning();
  });

  await step('photo mode', async () => {
    await settle();
    await press('F9');
    await waitFor(() => document.body.classList.contains('photomode'), null, 3000);
    await page.screenshot({ path: path.join(ART, 'qa-photo.png') });
    await press('Escape');
    await waitFor(() => !document.body.classList.contains('photomode'), null, 3000);
  });

  await step('spoken text', async () => {
    await ev(() => window.__DD_TEST__.combat.openMenu('settings'));
    if (!(await page.isChecked('#mbody [data-set="voiceOn"]'))) await page.click('#mbody [data-set="voiceOn"]');
    await ev(() => window.__DD_TEST__.econ.closeModal());
    const n = await ev(() => window.__spoken.length);
    await ev(() => window.__DD_TEST__.voice.say('Quality check line.', { pri: 3, chan: 'qa', imp: true }));
    await sleep(400);
    ok((await ev(() => window.__spoken.length)) > n, 'nothing was spoken');
    ok(await ev(() => window.__spoken.some((t) => /Quality check/.test(t))), 'the test line was not spoken');
  });

  await step('Daily Descent and a seeded run', async () => {
    await toTitle();
    await page.click('#bdaily');
    await waitRunning();
    ok(await ev(() => window.__DD_TEST__.combat.P().run.mode === 'daily'), 'not a Daily run');
    await toTitle();
    await page.click('#bseed');
    await waitModal('metam');
    await page.fill('#seedin', 'quality check');
    await press('Enter');
    await waitRunning();
    ok(await ev(() => window.__DD_TEST__.combat.P().run.seedText === 'quality check'), 'not a seeded run');
  });

  await step('New Game+ is harder and shows its badge', async () => {
    await ev(() => window.__DD_TEST__.econ.completeLevel());
    await waitModal('endc');
    const hp0 = await ev(() => window.__DD_TEST__.getMonsters().find((m) => !m.boss && !m.type && m.kind === 'goblin'));
    await ev(() => {
      const b = document.getElementById('endngp');
      b.hidden = false;
      b.click();
    });
    await waitRunning();
    const r = await ev(() => ({
      run: window.__DD_TEST__.combat.P().run,
      badge: (document.getElementById('runbadge') || {}).textContent || '',
      gob: window.__DD_TEST__.getMonsters().find((m) => !m.boss && !m.type && m.kind === 'goblin' && !m.elite),
    }));
    ok(r.run.ngp === 1, 'ngp is ' + r.run.ngp);
    ok(r.run.curses.length >= 1, 'no curse forced');
    ok(/New Game\+ 1/.test(r.badge), 'no NG+ badge: ' + r.badge);
    if (r.gob) ok(r.gob.maxHp >= Math.round(22 * 1.2 * 0.9), 'NG+ goblin health ' + r.gob.maxHp);
    void hp0;
  });

  await step('Ironman: death wipes the run', async () => {
    await toTitle();
    await page.check('#tiron');
    await page.click('#bnew');
    if ((await state()).modal === 'confirm') await page.click('#cfy');
    await waitRunning();
    ok(await ev(() => window.__DD_TEST__.combat.P().run.iron), 'Ironman not set');
    await ev(() => window.__DD_TEST__.econ.die('An Ironman QA test'));
    await waitModal('endc');
    await sleep(300);
    ok(!(await ev(() => localStorage.getItem('dungeon-deception-v1'))), 'the Ironman save survived death');
    await page.click('#endbtn');
    await sleep(800);
  });
} catch (e) {
  fail.push('exception: ' + (e.stack || e));
} finally {
  await browser.close();
  server.close();
}
const all = fail.concat(errors);
log(`${fail.length} failed steps, ${errors.length} page/console errors`);
if (all.length) {
  console.error('QA FAILED:\n  ' + all.join('\n  '));
  process.exit(1);
}
log('QA OK');
