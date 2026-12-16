// Joins the game fragments listed in src/game/manifest.json, in order, into ONE function body.
//
// Why: the game was written as a single 'use strict' IIFE whose ~600 top-level names (many of them mutable `let`s
// assigned from all over) live in one closure scope. The fragments are NOT modules: they share that one scope, so
// any fragment may read or assign any top-level name declared in any other. Splitting them into real ES modules
// would break those live assignments, so instead we concatenate them back at build (and dev) time.
//
// `import runGame from 'virtual:game'` yields `function runGame(THREE) { 'use strict'; <fragments...> }`.
import fs from 'node:fs';
import path from 'node:path';
import MagicString, { Bundle } from 'magic-string';

const VID = 'virtual:game';
const RID = '\0' + VID;

export function readManifest(gameDir) {
  return JSON.parse(fs.readFileSync(path.join(gameDir, 'manifest.json'), 'utf8'));
}

/** Concatenate the fragments into one function body. Returns { code, map, files }. */
export function concatGame(gameDir, { header = 'export default function runGame(THREE) {', footer = '}' } = {}) {
  const files = readManifest(gameDir).map((f) => path.join(gameDir, f));
  const bundle = new Bundle();
  bundle.addSource({ content: new MagicString(`${header}\n'use strict';\n`) });
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    bundle.addSource({
      filename: f,
      content: new MagicString(src.endsWith('\n') ? src : src + '\n'),
    });
  }
  bundle.addSource({ content: new MagicString(`${footer}\n`) });
  return {
    code: bundle.toString(),
    map: bundle.generateMap({ hires: true, includeContent: true }),
    files,
  };
}

export default function gamePlugin({ gameDir }) {
  const manifest = path.join(gameDir, 'manifest.json');
  const isGameFile = (f) => f === manifest || (f.startsWith(gameDir + path.sep) && f.endsWith('.js'));
  return {
    name: 'dd-game-concat',
    resolveId(id) {
      if (id === VID) return RID;
    },
    load(id) {
      if (id !== RID) return;
      const { code, map, files } = concatGame(gameDir);
      this.addWatchFile(manifest);
      files.forEach((f) => this.addWatchFile(f));
      return { code, map };
    },
    // dev: any fragment edit invalidates the joined module and reloads the page (the game has no HMR)
    handleHotUpdate({ file, server }) {
      if (!isGameFile(path.resolve(file))) return;
      const mod = server.moduleGraph.getModuleById(RID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
      return [];
    },
  };
}
