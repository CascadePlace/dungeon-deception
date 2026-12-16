import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import { GAME_DIR, manifest, loadFragments } from '../helpers/sandbox.js';
import { concatGame } from '../../tools/vite-plugin-game.js';

const walk = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const parse = (src) =>
  acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true });

describe('fragments & manifest', () => {
  it('manifest lists every src/game/**/*.js exactly once', () => {
    const files = walk(GAME_DIR)
      .filter((f) => f.endsWith('.js'))
      .map((f) => path.relative(GAME_DIR, f).split(path.sep).join('/'))
      .sort();
    const m = manifest();
    expect(new Set(m).size).toBe(m.length);
    expect([...m].sort()).toEqual(files);
  });
  it('every fragment parses on its own (top-level statements only, no split statements)', () => {
    for (const f of manifest()) expect(() => parse(fs.readFileSync(path.join(GAME_DIR, f), 'utf8')), f).not.toThrow();
  });
  it('the build joins them, in manifest order, into one function', () => {
    const { code, files } = concatGame(GAME_DIR);
    expect(files.map((f) => path.relative(GAME_DIR, f).split(path.sep).join('/'))).toEqual(manifest());
    const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
    expect(ast.body).toHaveLength(1);
    expect(ast.body[0].type).toBe('ExportDefaultDeclaration');
    expect(ast.body[0].declaration.params.map((p) => p.name)).toEqual(['THREE']);
  });
  it('the test hook is only exposed with ?test', () => {
    const boot = fs.readFileSync(path.join(GAME_DIR, '99-loop-boot.js'), 'utf8');
    expect(boot).toMatch(/location\.search\)\)\s*window\.__DD_TEST__/);
  });
});

describe('data tables & loot', () => {
  const G = loadFragments(['00-util.js', '01-data.js', '42-loot.js', '43-gear.js'], {
    prelude: 'let li = 0;',
    expose: [
      'WEAP',
      'GEAR',
      'ATT',
      'ATT_ORDER',
      'TECH',
      'STANCE',
      'rollWeapon',
      'rollGear',
      'rollLoot',
      'mulberry',
      'setR: (r) => { R = r }',
      'setLi: (v) => { li = v }',
    ],
  });
  it('attack order and tables are consistent', () => {
    expect(Object.keys(G.ATT).sort()).toEqual([...G.ATT_ORDER].sort());
    for (const w of Object.values(G.WEAP))
      (expect(w.tier).toBeGreaterThanOrEqual(0), expect(w.tier).toBeLessThanOrEqual(10));
    for (const g of Object.values(G.GEAR)) expect(['head', 'body', 'feet']).toContain(g.s);
  });
  it('loot rolls only produce known items', () => {
    G.setR(G.mulberry(99));
    for (let li = 0; li < 12; li++) {
      G.setLi(li);
      expect(G.WEAP[G.rollWeapon(li)]).toBeTruthy();
      expect(G.GEAR[G.rollGear(li)]).toBeTruthy();
      for (const it of G.rollLoot(li % 2 === 0, { dark: li % 2 })) {
        expect(['coins', 'potion', 'torch', 'weapon', 'gear', 'scroll']).toContain(it.k);
        if (it.k === 'weapon') expect(G.WEAP[it.id]).toBeTruthy();
        if (it.k === 'gear') expect(G.GEAR[it.id]).toBeTruthy();
      }
    }
  });
});
