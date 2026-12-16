// Evaluate selected game fragments in ONE function scope (as the build does), without WebGL or a DOM.
// Fragments share a scope in the real game, so names that a fragment needs but that live in fragments we do not
// load must be declared in `prelude` (e.g. `let li = 0, map = null;`).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const GAME_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/game');
export const manifest = () => JSON.parse(fs.readFileSync(path.join(GAME_DIR, 'manifest.json'), 'utf8'));

export function loadFragments(files, { prelude = '', expose = [], globals = {} } = {}) {
  const order = manifest();
  for (const f of files) if (!order.includes(f)) throw new Error(`${f} is not in manifest.json`);
  const sorted = [...files].sort((a, b) => order.indexOf(a) - order.indexOf(b)); // keep build order
  const body = sorted.map((f) => `//# fragment ${f}\n` + fs.readFileSync(path.join(GAME_DIR, f), 'utf8')).join('\n');
  const ret = `\nreturn {${expose.join(',')}};`;
  const g = { THREE: {}, document: { getElementById: () => ({}) }, ...globals };
  const fn = new Function(...Object.keys(g), `'use strict';\n${prelude}\n${body}${ret}`);
  return fn(...Object.values(g));
}
