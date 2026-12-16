// Smoke test: serves a built index.html over localhost, drives it in headless Chrome (software GL) and checks
// for errors, basic play, the menu, and that renderer memory stays bounded while cycling levels 0..8.
// Usage: node tests/smoke.mjs [rootDir=repo root] [--out results.json] [--shot level0.png]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args.splice(i, 2)[1] : null;
};
const outFile = opt('--out');
const shotFile = opt('--shot') || path.join(here, 'artifacts', 'level0.png');
const root = path.resolve(args[0] || path.join(here, '..'));
const SEED = 424242;
const LEVELS = 9; // 0..8
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';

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
const url = `http://127.0.0.1:${server.address().port}/?test`;

const fail = [];
const errors = [];
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const result = { levels: [] };
try {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  // deterministic Math.random so both builds see the same sequence
  await ctx.addInitScript(() => {
    let a = 12345;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  // external fonts are not needed for the test (and may be blocked in CI): answer with empty CSS
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  const page = await ctx.newPage();
  const ignorable = (t) =>
    /favicon|GPU stall|GL_CLOSE_PATH|performance warning|WebGL-[0-9a-f]+.*(Performance|warning)/i.test(t);
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !ignorable(m.text())) errors.push('console.error: ' + m.text());
  });

  await page.goto(url);
  await page.waitForFunction(
    () => !document.getElementById('title').hidden && document.getElementById('loading').hidden,
    null,
    {
      timeout: 90000,
    },
  );
  result.title = await page.title();
  result.titleVisible = true;
  log('title visible:', result.title);

  await page.click('#bnew');
  await page.waitForFunction(() => window.__DD_TEST__.getState().running && !window.__DD_TEST__.getState().modal);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(900);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyA');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  if ((await page.evaluate(() => window.__DD_TEST__.getState().modal)) !== 'menu')
    fail.push('Escape did not open the menu');
  if (await page.locator('#menu').isHidden()) fail.push('#menu not visible');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  if ((await page.evaluate(() => window.__DD_TEST__.getState().modal)) !== null)
    fail.push('Escape did not close the menu');
  log('moved, menu opened and closed');

  const visit = async (i) => {
    await page.evaluate(
      ([i, s]) => {
        window.__DD_TEST__.setSeed(s);
        window.__DD_TEST__.startLevel(i);
      },
      [i, SEED],
    );
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const T = window.__DD_TEST__,
        inf = T.renderer.info;
      return {
        ...T.getState(),
        geometries: inf.memory.geometries,
        textures: inf.memory.textures,
        programs: inf.programs ? inf.programs.length : null,
        calls: inf.render.calls,
        triangles: inf.render.triangles,
      };
    });
  };
  for (let i = 0; i < LEVELS; i++) {
    const r = await visit(i);
    result.levels.push(r);
    log(
      `level ${i} ${r.name}: geo ${r.geometries} tex ${r.textures} prog ${r.programs} calls ${r.calls} tris ${r.triangles}`,
    );
    if (i === 0) {
      fs.mkdirSync(path.dirname(shotFile), { recursive: true });
      await page.screenshot({ path: shotFile });
    }
  }
  const again = await visit(0);
  result.level0Again = again;
  log(`level 0 again: geo ${again.geometries} tex ${again.textures}`);
  const first = result.levels[0];
  if (again.geometries > first.geometries * 1.15 + 40)
    fail.push(`geometries grew: ${first.geometries} -> ${again.geometries}`);
  if (again.textures > first.textures * 1.15 + 20) fail.push(`textures grew: ${first.textures} -> ${again.textures}`);
  const maxGeo = Math.max(...result.levels.map((l) => l.geometries));
  if (maxGeo > 20000) fail.push('geometry count unbounded: ' + maxGeo);
  result.levels.forEach((l, i) => {
    if (l.li !== i || !l.running) fail.push(`level ${i} did not start`);
  });
} catch (e) {
  fail.push('exception: ' + (e.stack || e));
} finally {
  await browser.close();
  server.close();
}
result.errors = errors;
result.fail = fail.concat(errors);
result.seconds = (Date.now() - t0) / 1000;
if (outFile) fs.writeFileSync(outFile, JSON.stringify(result, null, 1));
if (result.fail.length) {
  console.error('SMOKE FAILED:\n  ' + result.fail.join('\n  '));
  process.exit(1);
}
log('SMOKE OK');
