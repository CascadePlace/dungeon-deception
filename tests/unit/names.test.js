import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// All fragments share ONE function scope, so a second top-level declaration with the same name silently
// replaces the first (this once made monsters run the player's attack code on themselves). Forbid it.
const dir = path.resolve(__dirname, '../../src/game');
const files = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
describe('shared scope', () => {
  it('no two fragments declare the same top-level function or binding', () => {
    const seen = new Map(),
      dups = [];
    for (const f of files) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      const re = /^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/gm;
      let m;
      while ((m = re.exec(src))) {
        const n = m[1] || m[2];
        if (seen.has(n) && seen.get(n) !== f) dups.push(`${n}: ${seen.get(n)} and ${f}`);
        else if (seen.has(n)) dups.push(`${n}: twice in ${f}`);
        seen.set(n, f);
      }
    }
    expect(dups).toEqual([]);
  });
});
