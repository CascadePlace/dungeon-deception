import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import gamePlugin from './tools/vite-plugin-game.js';

const here = path.dirname(fileURLToPath(import.meta.url));

// After vite-plugin-singlefile has inlined everything: put the game script back where the original page had it
// (last thing in <body>, after the markup and styles) and drop Vite's internal CSS marker comment.
const placeScript = () => ({
  name: 'dd-place-script',
  enforce: 'post',
  apply: 'build',
  writeBundle(opts) {
    const file = path.join(opts.dir, 'index.html');
    let s = fs.readFileSync(file, 'utf8').replace('/*$vite$:1*/', '');
    const open = '<script type="module" crossorigin>';
    const a = s.indexOf(open);
    const b = a < 0 ? -1 : s.indexOf('</script>', a);
    if (a < 0 || b < 0 || s.indexOf('</body>') < b) throw new Error('dd-place-script: inlined module script not found');
    const tag = s.slice(a, b + '</script>'.length);
    s = s.slice(0, a) + s.slice(b + '</script>'.length).replace(/^\n/, '');
    s = s.replace('</body>', () => tag + '\n</body>'); // function form: the code contains $-patterns
    fs.writeFileSync(file, s);
  },
});

// `npm run build` writes ONE self-contained ../index.html (the repo root, served by GitHub Pages).
// emptyOutDir must stay false: outDir is the repo root.
export default defineConfig({
  root: path.join(here, 'src'),
  base: './',
  publicDir: false,
  plugins: [
    gamePlugin({ gameDir: path.join(here, 'src', 'game') }),
    viteSingleFile({ removeViteModuleLoader: true }),
    placeScript(),
  ],
  build: {
    outDir: here,
    emptyOutDir: false,
    cssMinify: false,
    reportCompressedSize: false,
    copyPublicDir: false,
    chunkSizeWarningLimit: 4000,
  },
});
