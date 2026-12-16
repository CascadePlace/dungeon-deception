# Dungeon Deception

A third-person dungeon crawler that runs in the browser, built with three.js r187. You play an elf
ranger working through eight procedurally generated labyrinths and then an endless descent. Each level has
puzzles that kindle the seals on the boss gate, secret chambers, traps, goblins and orcs, spells and a warden
at the end. Every labyrinth has its own look (earth cave, basalt and magma, burnt keep, log palisade, crystal
cavern, ossuary, black marble, palace), and procedural music plays throughout.

## Run, build, test

```sh
npm install
npm run dev      # Vite dev server (http://localhost:5173); a change to any fragment reloads the page
npm run build    # writes ./index.html: one self-contained file with three.js inlined
npm test         # vitest unit tests (no browser)
npm run smoke    # headless Chrome smoke test of the BUILT ./index.html (run npm run build first)
npm run qa       # headless QA playthrough of the BUILT ./index.html: every system on labyrinths 0-8 (about 4-6 minutes;
                 # QA_ONLY=regex runs matching steps only); fails on any page or console error
npm run format   # prettier
```

`npm run smoke` uses `/usr/bin/google-chrome` with SwiftShader. Set `CHROME=/path/to/chrome` to use a
different browser. It takes about 40 seconds. It saves a screenshot to `tests/artifacts/` (git-ignored).

## `index.html` at the repo root is a build artefact

GitHub Pages serves `index.html` straight from the root of `main`. That file is **generated**. Never edit it
by hand. Edit the sources under `src/`, run `npm run build`, and commit the regenerated `index.html` together
with your source change.

## How the source is organised

The game was originally one `'use strict'` IIFE with about 600 top-level names in one closure scope. Many of
those names are mutable `let`s that are assigned from everywhere. To keep that behaviour exactly, the code is
**split into fragments that share one scope**. The fragments are not ES modules:

- `src/game/manifest.json` lists the fragments in order.
- `tools/vite-plugin-game.js` provides `virtual:game`. It concatenates the fragments in manifest order into
  one function, `export default function runGame(THREE) { 'use strict'; ...fragments... }`.
- `src/main.js` imports three from npm (pinned to `three@0.187.0`) and calls `runGame(THREE)`.
- Any fragment can use or assign any top-level name from any other fragment. Order matters only for code
  that runs at load time: a `const`/`let` must be initialised before top-level code that runs immediately
  reads it. Function declarations are hoisted.
- Every fragment must be a sequence of complete top-level statements. Never split a statement across two
  files. `npm test` checks this.
- Do not add `import`/`export` to fragments. `three` is available as `THREE`.
- A test-only hook, `window.__DD_TEST__` (`startLevel`, `renderer`, `setSeed`, `getState`, `hurtPlayer`,
  `pauseGame`, `openLoot`, `openEncounter`, `perf`, `getWorld`, `getMonsters`, `cam` (the camera), `perfApi` (light pool,
  culling, sparks, spell and hex triggers for measuring), and `econ` for the merchant, puzzles and objectives, `guide`; `openEncounter` always shows the card), exists only when the URL
  contains `?test`.
- Keys: Esc pauses (opens the satchel menu); losing the pointer lock, window blur and hiding the tab also pause.
  P drinks a health potion and does **not** pause, because one key cannot do both. H or F1 opens the Controls tab; F flees
  in real time. The `encounters` setting (`always` | `smart` | `off`, read with `getSetting` when present) decides when the
  Battle/Flee card appears; `guideReset()` clears the tutorial tips.

### File map (`src/game/`, in load order)

| Fragment                                        | Domain                                                                                                   |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `00-util.js`                                    | `$`, `esc`, constants (`TILE`, `WH`...), math helpers, `mulberry` PRNG, `R`/`ri`/`pick`/`shuffle`        |
| `01-data.js`                                    | data tables: `WEAP`, `GEAR`, `ATT`, `STANCE`, `TECH`, `LV` + `levelDef`, riddles, runes, relics, mosaics |
| `02-errors.js`                                  | `showFatal`: plain-English load errors in `#loading` (no WebGL, uncaught errors during start-up)         |
| `02-enemy-data.js`                              | enemy data (pure): `ETYPE`, `ELITE`, spawn tables `ROSTER`/`rollRoster`, `BOSS_KIT`, boss affixes        |
| `04-seeds.js`                                   | pure: `hashStr`, `seedStream(runSeed, li, tag, key)`, local `dayKey`/`dailySeed`/`dailyStreak`, `seedFromText`/`seedParam`/`seedLink`, `CURSES`, run data `newRun`/`validateRun` (`P.run`), `runScore` |
| `04-meta-data.js`                               | pure: Elven Memory: `ACH` (27 achievements), `metaValidate`, `metaApply` (counters, shards, unlocks), `PERKS`, `LORE`, `STORY`, `codexCatalog` |
| `03-settings.js`                                | settings store (`getSetting`/`setSetting`/`onSetting`), validation and migration, key remap (`kcode`), difficulty, plain speech |
| `05-audio.js`                                   | WebAudio init, `tone`/`noise`, `SFX`                                                                     |
| `10-three-setup.js`                             | renderer, scene, camera, the fixed light pool (`vLight`, `lightReq`, `lightsFlush`)                      |
| `12-textures.js`                                | canvas textures, `LOOK` registry + `lookOf`, default brick/floor/ceiling textures, sprites               |
| `15-model-helpers.js`                           | material/mesh helpers, shared geometries, particle fire                                                  |
| `20-elf.js`                                     | the player elf model (`makeElf`)                                                                         |
| `25-monster-models.js`                          | goblin/orc sculpted models (`mon_geo`, `makeMonster`)                                                    |
| `30-skeleton-weapons.js`                        | skeleton corpses and weapon models (`makeSkeleton`, `makeWeapon`)                                        |
| `35-player.js`                                  | wall LOD, adaptive resolution, player state (`P`, `pl`, `newPlayer`), `applyLook`                        |
| `36-perf.js`                                    | fog/wall culling (`cullTick`), `mergeStatic`, `rigidSkin`, level texture cache (`lookTextures`), `perfWarm` |
| `40-mapgen.js`                                  | `buildMap(def, seed)`: maze, secrets, puzzles, items, monsters, stairs                                   |
| `41-deception-gen.js`                           | deception layer: mimics, illusory walls (tile 4), cursed tablets, liar logic                             |
| `42-loot.js`                                    | loot rolls, item labels                                                                                  |
| `43-gear.js`                                    | weapon classes, affixes, item scores, talents, tiers 8-10 (pure helpers)                                 |
| `44-puzzle-gen.js`                              | puzzle generators + brute-force solvers: lever logic clues, relic order clues, gears, mirrors, scale, pressure plates (`genPlates`/`solvePlates`, from the fifth labyrinth) |
| `44-econ-data.js`                               | economy data (pure): merchant prices/stock, death toll, bonus objectives (`OBJ`, `pickObjectives`)       |
| `45-world.js`                                   | world state lists, `buildWorld`/`clearWorld`, props, interactables                                       |
| `47-grid.js`                                    | `floorAt`/`holeAt`/`groundAt`, collision grid helpers                                                    |
| `50-monster-ai.js`                              | monster spawning and AI                                                                                  |
| `51-enemies.js`                                 | goblin shaman, bomber, shadow stalker, orc shieldbearer, elite modifiers; extra test-hook helpers        |
| `52-bosses.js`                                  | boss phases: enrage moves, Krell's illusion, Morvak's mirrors and false death, Grath, endless affixes    |
| `55-combat-fx.js`                               | hit-stop, sparks, weapon trail, orc binding circles, goblin daggers                                      |
| `56-flame-torch.js`                             | wielding the torch, setting goblins ablaze                                                               |
| `58-player-combat.js`                           | attacks, techniques, damage, granting items                                                              |
| `59-combat-depth.js`                            | class traits in hits, affixes, combos, perfect parry, Tab stances, talents                               |
| `60-puzzles-modals.js`                          | puzzles and secrets, modal UI (title, encounter, menu, loot, puzzle, end)                                |
| `61-puzzles.js`                                 | puzzle modals: runes, relic shrine, mosaic (rotation), gears (free pegs), mirrors, weight scale, pressure plates |
| `62-deception.js`                               | deception runtime: tells, Light Burst reveal, `openRiddle`, `noteSeen`                                   |
| `63-objectives.js`                              | bonus objectives at runtime: extra `stats` fields, goals-panel rows, level-complete rewards              |
| `63-encounters.js`                              | guide memory (`dungeon-deception-guide`), key names/remap, `encounters` setting, real-time alert and Flee (F)        |
| `65-hud.js`                                     | HUD, action bar, minimap                                                                                 |
| `66-guide.js`                                   | contextual tips, one-time skill cards, Tips and Controls tabs (H/F1), map key, touch extras, title backdrop throttle |
| `68-player-update.js`                           | player movement and animation                                                                            |
| `70-camera-lights.js`                           | camera, torch lights, ambience, tweens                                                                   |
| `72-level-flow.js`                              | `startLevel`, save                                                                                       |
| `73-save.js`                                    | save v3 (mid-level checkpoint `cp`): `migrateSave`, `validateSave`, `readSave`, `applySave` (one load path: boot and Continue)       |
| `74-merchant.js`                                | "The Hooded Pedlar" between levels: seeded stock, reforge, sharpening; `econTestApi`                     |
| `74-checkpoints.js`                             | mid-level checkpoints: `cpSave` when a seal is lit or a secret opened (also mimics, coffer lids, objective counters), `cpRestore` on Continue; `cpLevelDone` saves at a level's end so Continue opens the pedlar (`resumeSave`) |
| `75-input.js`                                   | keyboard, mouse, pointer lock, touch joystick                                                            |
| `76-title-pause.js`                             | title screen (Continue/New game, overwrite confirm), `pauseGame` on lock loss/blur/hidden, context lost  |
| `77-settings-ui.js`                             | Settings panel (satchel tab + title), applies settings live, dialog roles, focus, live regions, colour-blind map                |
| `78-voice-core.js`                              | spoken text, pure: HTML to speech text, sentence chunks, priority queue, voice ranking                   |
| `78-voice.js`                                   | spoken text runtime: Web Speech API engine, card/live-region/focus hooks, keys, Voice settings, prompt   |
| `78-meta.js`                                    | event bus `emitGame(ev, data)`/`onGame`, achievement toasts, codex sightings, `seedLevel` (seeded streams per level), curses/perks in play, Daily records, Ironman, lore, true ending, `runStartHook`/`startRun`, Daily save slot |
| `79-meta-ui.js`                                 | title extras (Daily Descent, Enter seed, Legacy, Achievements & Codex, Ironman box), satchel Achievements/Codex tabs, curse picker, seed links |
| `80-traps.js`                                   | booby traps module (`genTraps`, build, update)                                                           |
| `85-themes.js`                                  | level themes: atmosphere tables, instancing helpers, level scan, shared prop builders                    |
| `themes/decor0-mossy.js` ... `decor7-throne.js` | per-theme decor builders (one per labyrinth)                                                             |
| `87-themes-hooks.js`                            | `THEME_BUILD`, decor particles, `buildDecor`/`applyTheme`/`updateDecor`, `modHook`/`runHook`             |
| `looks/look0.js` ... `look7.js`                 | per-labyrinth wall/floor/ceiling textures and wall geometry (`LOOK[n] = {...}`)                          |
| `spells/core.js`                                | mana, learning, casting, spell HUD, `defSpell` registry                                                  |
| `spells/a.js`                                   | Forcefield (Z), Light Burst (X)                                                                          |
| `spells/b.js`                                   | Wormhole (C), Mirror Curse (V)                                                                           |
| `92-bossorcs.js`                                | the warden's orc guard                                                                                   |
| `94-music.js`                                   | procedural music                                                                                         |
| `95-photo.js`                                   | photo mode (F9 or backquote, or the satchel's Photo mode button): orbit camera, PNG download |
| `99-loop-boot.js`                               | main loop `frame()`, `boot()`, the test hook                                                             |

Other source files: `src/index.html` (markup), `src/styles.css` (all CSS), `src/main.js` (entry),
`vite.config.js`, `tools/vite-plugin-game.js`.

## Deterministic runs, Daily Descent and Elven Memory

**Deterministic.** Everything below comes from `runSeed` + level index (plus a tag and a key, via `seedStream` in
`04-seeds.js`), so the same seed gives the same run whatever order you do things in:

- the maze, puzzles, secrets, skeleton/secret loot, traps (`buildMap`, unchanged; the mapgen snapshots did not change);
- mimics, illusory walls, lying tablets (`ddDecorateMap`); enemy roster and elites (`rollRoster`); warden kits;
- item affixes: each item placed by mapgen gets a roll seed `it.rs` in `seedLevel()`, so affixes are the same whenever
  they are first shown; drops without one take the level's next `affix` roll;
- the riddle at each altar/door and its answer order, the lying-tablet puzzle, the mimic's form (keyed by puzzle/secret index);
- the rune sequence of a rune puzzle; merchant stock (`shopStock`) and bonus objectives (`pickObjectives`).

`seedLevel()` also resets the global `R` to a per-level `live` stream, so warden drops follow the seed and the order of
kills. **Not deterministic:** moment-to-moment combat and AI (hit damage, crits, dodges, flee rolls, AI timers, monster
coin/potion drops), the mosaic and gear tray shuffles, the riddle *pick* when earlier riddles were used in a different
order, and all cosmetic effects (sparks, particles, sounds, flicker, names), which stay on `Math.random`.

**Daily Descent:** `runSeed = hashStr(local YYYY-MM-DD)`, a fresh player, no perks, no Ironman. It saves to its own slot,
`localStorage['dungeon-deception-daily']` (only today's can be continued), never the normal save. **Seeds:** `#seed=` or
`?seed=` at boot opens a confirmation (it warns if a save will be overwritten); a number is used as is, any other text is
hashed, and a date gives that day's Daily seed. "Copy seed link" is on the level-complete and death cards.

**Run data** lives in `P.run` (defaults in `newPlayer()`, checked by `validateRun` from `validatePlayer`):
`{ mode: 'normal'|'daily'|'seed', day, seedText, iron, curses: [], asked, perks: [], ngp, t, secrets }`.

**Meta** extends `localStorage['dungeon-deception-meta']` (v1 had only `seen`/`hints`) to v2, validated by `metaValidate`:
`{ v: 2, seen, hints, ach: {id: time}, codex: {enemy|elite|boss|trap|puzzle|relic|mosaic|riddle|lore: {id: time}},
st: {kills, secrets, parries, riddles, combo, sharp, allSec, flawless, levels, maxLi, ironLi, streak, lore, photos,
trueEnd, unmask: {mimic, illusion, liar}, bosses: {}, pz: {}, fin: {story|normal|hard}}, shards, earned,
perks: {id: on}, daily: {'YYYY-MM-DD': {depth, t, kills, secrets, score}}, asc: [curses for the next run], ngp }`.
Fire events with `emitGame(ev, data)` (`kill`, `secret`, `solve`, `seen`, `riddle`, `parry`, `combo`, `sharp`, `depth`,
`level`, `flawless`, `daily`, `finish`, `lore`, `trueEnd`, `photo`, `ascend`, `perk`); `metaApply` counts them,
gives memory shards and unlocks achievements.

**Curses** (picked on entering the Endless Depths, or from Legacy once Morvak is beaten) hook in through `curseK`
(mimic rate in `ddDecorateMap`, trap count in `genTraps`), `fuelMul` (torch drain), `grantFilter` (no potions from
loot; also the gold perk and relic codex) and `miniLie` (minimap). Endless level names have no numeral cap (`toRoman`).

## Settings and accessibility

Settings are stored in `localStorage['dungeon-deception-settings']`, separately from the save. Read them with
`typeof getSetting === 'function' ? getSetting('key') : fallback`; change them with `setSetting(key, value)` (it
validates, saves and notifies) and listen with `onSetting(key, fn)` (`'*'` for all keys). Keyboard handlers must
compare `kcode(e)` (the remapped key, translated to its default code) instead of `e.code` for remappable actions.
Functional text (prompts, failures, labels) goes through `plainText()` at the toast/hint/menu choke points; for
new call sites use `say(archaicText, plainText)`. `src/a11y.css` holds the settings panel, reduced-motion (`body.rm`),
high-contrast (`body.hc`) and text-scale (`--ts`, `body.tsz`) styles.

### Spoken text (voice)

`78-voice.js` reads on-screen text aloud with the browser's Web Speech API (`speechSynthesis`); no server is involved.
When the API is missing, the Voice section of Settings says "not supported in this browser" and nothing else changes.
On the first visit the title screen asks "Turn on spoken text?" (Yes / Not now, reachable with Tab and the arrow keys;
the answer is remembered in `localStorage['dungeon-deception-voice']`).

| Setting      | Values                        | Default   | Meaning                                                                    |
| ------------ | ----------------------------- | --------- | -------------------------------------------------------------------------- |
| `voiceOn`    | `true` / `false`              | `false`   | spoken text on or off                                                      |
| `voiceName`  | a voice name, or `''`         | `''`      | `''` picks the best voice for the player's language, then English          |
| `voiceRate`  | 0.6 to 1.6                    | 1         | speaking rate                                                              |
| `voicePitch` | 0.5 to 1.5                    | 1         | pitch                                                                      |
| `voiceVol`   | 0 to 1                        | 1         | speech volume (music is ducked to 60% of its setting while speaking)       |
| `voiceWhat`  | `important` / `all` / `menus` | `all`     | cards and danger only; everything on screen; everything plus menu focus    |
| `voiceStyle` | `flavour` / `plain`           | `flavour` | `plain` speaks archaic lines in modern English (`plainLookup`/`plainify`)  |

Keys (remappable in Settings): **L** repeats the last line, **K** stops speaking, **N** turns spoken text on or off.
Touch devices get a small **Voice** button in the touch pad. What is read, and how urgently:

- **urgent** (interrupts): the encounter alert, boss phase banners, health at 25% and 10% (once per threshold), the death recap.
- **cards** (interrupt events): every modal when it opens, through one call in `openModal` (`voiceModal`): title, encounter
  card, puzzles with their clues and the cursed tablets' rule lines, riddle answers with their numbers, loot, the pedlar (stock
  in brief; each ware with its price when focused), confirm dialogs, skill cards, the level summary. The pause menu says
  "Paused" and holds the game's speech until it closes; hiding the tab does the same.
- **events**: toasts (objective updates such as "kindled (1 of 2)"), tips, level banners, "Torch running low", health at half.
- **ambient** (rate-limited): the Use prompt and lore lines. They are dropped when something urgent happens.

Live regions are watched with MutationObservers (`#toasts`, `#hint`, `#lore`, `#tip`, `#encalert`, `#banner`, `#pzs`,
`#shops`); nothing else calls the voice directly. The same words are not repeated within a few seconds, a line already inside
a longer one is skipped (a boss banner and its toast), and long text is spoken in sentence chunks of about 150 characters
because Chrome stops an utterance after about 15 seconds. Menu focus reading (`menus`) is opt-in because a screen reader
already does it. Speech starts after the first click, tap or key press (browsers require a user gesture). From new code:
`typeof voiceSay === 'function' && voiceSay(text, { pri: VPRI.event, chan: 'mine', imp: true })`.
With `?test`, `window.__DD_TEST__.voice` exposes `queue()`, `last()`, `say`, `stop` and `modalText(id)`.

## Notes for contributors and agents

- **Put new features in new fragment files where you can** (for example `src/game/spells/c.js` or
  `src/game/looks/look8.js`), and add each one to `manifest.json` at the right point in the order. Register
  through the existing hooks: `defSpell(...)`, `LOOK[n] = {...}`, `THEME_BUILD`, `modHook`, and the
  `typeof fn === 'function'` checks.
- Variants, elites, bosses and their twins carry `m.xt`; `50-monster-ai.js` calls the `enemy*` hooks in
  `51-enemies.js` for them. `spawnMonster(kind, x, z, o)` also takes `o.type` and `o.elite`.
- Keep edits to the hooks in existing files small, such as a one-line call or check, so that parallel work
  on different files merges cleanly.
- Fragments are formatted with prettier (`printWidth` 120). Run `npm run format` before committing.
- Before committing, run `npm test`, `npm run build` and `npm run smoke`, and commit the rebuilt
  `index.html`.
- The smoke test checks that `renderer.info` geometry and texture counts stay bounded. If you add per-level
  GPU resources, dispose of them in `clearWorld` or mark them `userData.keep`.
- **Lights**: never add a `THREE.PointLight` (or any light) to the scene: a new light makes every lit material
  recompile. Ask the fixed pool instead: `const L = vLight(color, intensity, distance, decay, prio)` once at load
  (it has the same `position`/`color`/`intensity`/`distance` fields), or `lightReq(prio, x, y, z, color, intensity,
  distance)` every frame for short effects. `lightsFlush` hands the `LIGHT_N` real lights to the best requests by
  priority (1 sconces .. 10 spell flashes) and distance to the player.
- **Draw calls**: build static multi-part props from plain meshes and call `mergeStatic(group, [parts that move])`
  at the end of the builder (one draw call per material); posable models built from groups use `rigidSkin(group)`.
  Direct children of `world` are culled when they are past the fog or behind walls (`cullTick` switches their
  `layers`, never `.visible`); a child holding fog-free materials is kept out to 36 units.
- **three.js version and the r128 look**: the game was made on r128 and moved to r187. `10-three-setup.js` keeps the
  r128 look, so all colours, light values and bump scales keep their old meaning:
  - `THREE.ColorManagement.enabled = false`: hex colours, vertex colours, fog and background are used as given (no
    sRGB-to-linear conversion). Colour canvas textures set `t.colorSpace = THREE.SRGBColorSpace`; data maps
    (roughness, metalness) leave it unset. `renderer.outputColorSpace = THREE.SRGBColorSpace`.
  - Lights: write intensities in the old (legacy) units, as before. `lightsFlush` and every `hemi.intensity`
    assignment multiply by `LIGHT_K` (= PI) for three's physical units; set hemisphere intensity as
    `x * LIGHT_K` if you add another assignment. The legacy distance falloff `(1 - d/distance)^decay` is patched back
    into `ShaderChunk.lights_pars_begin`, so `distance` and `decay` keep their r128 meaning.
  - `chunkPatch` also restores r128 bump mapping (unnormalised derivatives; an sRGB colour map used as a bump map is
    re-encoded before use) and removes the newer diffuse/specular energy-conservation terms of `MeshStandardMaterial`.
    It warns in the console if a later three changes those chunks.
  - Custom `ShaderMaterial`s that want tone mapping and output conversion end with
    `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` (the old `encodings_fragment` is gone).
  - A `SkinnedMesh` is frustum-culled by its own `boundingSphere`, not its geometry's (`rigidSkin` sets it).
- `tests/baseline/*.json` holds the smoke numbers from before and after the split (seed 424242), for
  reference.
