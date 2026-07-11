# ENGINE.md — API contract for the chapter system

This is the contract between the engine (js/chapters.js, js/save.js, js/cutscene.js,
js/ambience.js + edits to main.js/npcs.js/tasks.js) and the content
(js/chapters/day1.js … day7.js). Implement exactly these names. Chapter authors:
code ONLY against what's documented here + existing helpers (say, stepToward,
walkConvoy, drawHuman, drawItemIcon, G.dropItem, G.itemAt, G.takeCarried,
G.spawnHearts, G.banner, G.completeTask, AudioKit.*).

## Script load order (index.html)

audio.js, sprites.js, world.js, ambience.js, npcs.js, cutscene.js, save.js,
chapters.js, chapters/day1.js … day7.js, tasks.js, main.js.
`buildWorld()` keeps running at world.js load. Chapter registration happens at
dayN.js load. `Chapters.boot()` is called by main.js after everything loads.

## Chapter definition

```js
Chapters.register({
  id: 4,                          // 1..7
  title: "DAY FOUR",              // title card, big
  subtitle: "the park",           // title card, small
  todoTitle: "to do (at the park)",
  ambience: { light: "golden", weather: "sun", mood: "park" },
  tasks: [ ["fetch", "fetch. three times. you make the rules"], ... ],
  items: [ ["ball", 1450, 2350], ... ],       // spawned on day start (not on restore if task done — guard in onEnter)
  intro: [ /* cutscene steps, see below */ ],
  outro: [ ... ],
  onEnter(g, restored) {},        // set flags/NPC states. MUST be idempotent and
                                  // respect already-done tasks when restored===true
  onUpdate(g, dt, t) {},          // per-frame chapter logic (zones, counters)
  onBark(g) {},                   // called on every bark, after global handleBark
  onGrab(g, item) {},             // called after Charlie picks up `item`
  onTaskDone(g, id) {},           // react to task completion
  courage: { zoneKey: {...} },    // merged into COURAGE_ZONES while day active
  scents: [ {id, points: [[x,y],...], activeWhen(g)} ],   // sniff trails
  digs:   [ {id, x, y, item: "bone"|kind, taskId?, hidden?} ],
})
```

## Chapters runtime

- `G.chapter` — current day id. `G.act` remains as a legacy ALIAS (getter) so old
  code (`g.act === 3`) keeps working for days 1–3; new code uses `G.chapter`.
- `Chapters.current()` → active def.
- `Chapters.start(id, {restored})` — applies ambience, merges courage zones,
  spawns items (skipping ones whose taskId is already done), runs onEnter, shows
  the title card overlay (DOM `#daycard`, ~2.2s), then plays `intro` cutscene.
- `Chapters.advance()` — plays `outro`, saves, `start(id+1)`. Day 7 outro leads to
  `G.startEnding()` instead.
- Day completion: when all of a day's tasks are done, main.js calls
  `Chapters.advance()` automatically (0.8s delay for the last jingle).
- Old ACT plumbing: TASK_DEFS becomes 1..7 (built from chapter defs by
  chapters.js — tasks.js keeps `initTasks`, `chapterComplete(g, id)`;
  `actComplete` alias retained). Hardcoded act logic in npcs.js/tasks.js for
  days 1–3 is MOVED into day1–3 chapter modules (hooks above) — npcs.js keeps only
  generic NPC machinery + the legacy day-1/2/3 NPC state machines it already has,
  gated by `g.chapter` instead of `g.act`.

## Cutscene steps

`Cutscene.play(steps, onDone)`; during a cutscene `G.cutscene.active === true`
(main.js blocks player input, hides touch joystick, shows letterbox bars via
DOM `#letterbox`). Any key/tap skips. Steps (executed sequentially):

```js
{ walk: [actor, x, y, speed?] }   // actor: NPC key string or "charlie"
{ say:  [actor, text, dur?] }
{ wait: seconds }
{ pan:  [x, y] }                  // camera glides there
{ panBack: true }                 // camera back to Charlie
{ do:   (g) => {} }               // side effects (open gates, set states)
{ banner: "text" }
```

## Save (js/save.js)

`Save.write(g)` / `Save.read()` / `Save.has()` / `Save.clear()`.
Payload v1: `{v:1, chapter, tasks:{id:bool}, bones:[digIds], charlie:{x,y},
flags:{gateOpen, vetDoorOpen, parkGateOpen, marketGateOpen, partyMode}}`.
Auto-write inside `G.completeTask` and `Chapters.advance()`. On boot with a save:
title screen shows Continue (default) + "new game" + chips for completed days
(replay: starts that day fresh, keeps bones). Restoring: apply flags, set tasks,
`Chapters.start(chapter, {restored:true})`, place Charlie at saved x,y, skip intro.

## Gates (generalized dynamic colliders)

`World.gates = [{ flag: "gateOpen", x, y, w, h }, ...]` — main.js
`dynamicColliders()` returns rects whose `World[flag]` is falsy. world.js
registers: garden gate (existing rect), vet door (existing rect), park gap
(x 560..720 hedge line), market gap (x 2180..2340). Flags default false except
via chapter onEnter/cutscene `do` steps.

## Ambience (js/ambience.js)

- `Ambience.set({light, weather, wind})` — light: morning|noon|afternoon|golden|
  storm|dusk|night; weather: null|rain|storm; transitions lerp over ~2s.
- `Ambience.update(dt, t)`; `Ambience.drawWorld(ctx, t, cam)` (in-world: rain
  splashes, puddles, fireflies, cloud shadows); `Ambience.drawOverlay(ctx, canvas, t)`
  (screen-space tint + vignette + rain streaks + lightning flash).
- `Ambience.addLight(x, y, r, color)` / used by lampposts, lanterns, windows —
  drawn as warm radial pools when light is dusk/night.
- `Ambience.thunderClap()` fires flash + `AudioKit.thunder()`; storm weather
  self-schedules claps every 8–16s and sets `G.thunderT` (seconds since last clap)
  for the Day-6 courage zone.
- main.js calls update/drawWorld/drawOverlay at the right points (engine task).

## Sniff, digs, scents, bones

- Input: hold `q` (desktop) or hold 👃 touch button → `G.sniffing`. Charlie speed
  ×0.55, `o.sniff` pose. Managed by main.js.
- `Scents` (in chapters.js): active chapter's scents with `activeWhen(g)` true are
  drawn (dotted paw prints fading toward target) only while `G.sniffing`.
- `DigSpots`: chapter digs + the global BONES table (14 entries, ids "bone1".."bone14",
  coordinates chosen across all districts). A mound is visible when Charlie is
  within 260px AND sniffing, or within 70px always (subtle). Grab key (E) on a
  mound (no carryable in reach, not carrying) → 1.2s dig (input locked, dirt
  particles, AudioKit.dig()) → item spawns / bone collected (`G.bones` set,
  sparkle + counter bump). Bones persist via save; todo paper footer shows 🦴 n/14.
- Temptation zones = courage zones with `temptation: true`: meter drains to fail
  (reset + comedy banner) if the player grabs the guarded item; zone def gets
  `guardItem: kind`.

## Charlie state additions (main.js)

`charlie.wet` (0..1, dries 1/20s), `charlie.hat` ("party"|null, persisted),
`charlie.lying`, auto-shake: while soaked (wet>0.5) and out of the water, the
moment any human is within 130px → shake anim 0.8s + shriek + wet drops to 0.15
+ `chapter.onShake?.(g, npc)`. (It is involuntary. She is a dog.)

## NPC extensions (npcs.js)

- `addNPC(key, npc)` — chapters add NPCs at load or onEnter; npc gets optional
  `kind: "human"|"tinydog"|"duck"|"goose"|"pigeon"|"squirrel"|"kitten"`,
  `update(dt,t,g)` (called by updateNPCs), and `drawExtra(ctx,t)`.
- `drawNPCs` becomes data-driven: it iterates NPCS, dispatching on `kind`
  (existing bespoke draws for man/lady/postman/etc. keep their special bits via
  per-npc `draw` override). Any NPC with `active === false` is skipped; default
  active is true.
- New creatures' default behaviors (duck drift, pigeon peck/flee, goose menace,
  squirrel dart, kitten sit/meow) are implemented as `kind` defaults in npcs.js
  so chapters just place them.

## Debug helpers (main.js, dev only — keep in prod, harmless)

`G.debug.goDay(n)` — mark days < n complete, start day n, teleport near its area.
`G.debug.done(id)` — complete task. `G.debug.give(kind)`. Used by playtests.

## Testing expectations for every code change

- `node --check js/**/*.js` passes (run per file; no modules/imports — everything
  is global scripts, keep it that way).
- No console errors on load; title → new game reaches Day 1 with todo showing.
- Old saves absent/invalid → clean new-game boot (never throw on bad JSON).
