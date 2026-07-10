# PLAN.md — Execution plan & review gates

Phases run in order; each phase is built by subagents with a reviewer loop
(builder → reviewer → fixer, up to 2 review rounds), then verified in the live
browser by the orchestrator before the next phase starts. Git commit after each
verified phase (rollback points).

## Phase 1 — Engine (sequential, one builder + reviewer loop)
New: js/chapters.js, js/save.js, js/cutscene.js, js/ambience.js (API + minimal
visuals), js/chapters/day1.js day2.js day3.js (port existing acts). Edits:
main.js, npcs.js, tasks.js, world.js (gates registry only), index.html, style.css
(daycard, letterbox, sniff button, title-screen buttons).
**Gate:** days 1–3 fully playable exactly as before (same tasks/feel), plus:
save/continue works, day title cards show, cutscene skip works, sniff pose works,
dig tutorial-ready plumbing, no console errors, node --check clean.

## Phase 2 — World, Sprites, Ambience visuals, Audio (4 parallel builders,
each with own reviewer loop; disjoint file ownership)
- world.js: height 2800, park + high street districts per SPEC §4, hedge gaps,
  clothesline/porch/party props, vet scale+sandwich, camera-culling of scatter.
- sprites.js: SPEC §7 creatures, human spec extensions, Charlie extensions, items.
- ambience.js: full visuals per ENGINE §Ambience (tints, rain, lightning,
  lights, fireflies, cloud shadows).
- audio.js: SPEC §8 sfx + moods.
**Gate:** screenshots of park/high street/night/storm look on-palette; 60fps
feel preserved; all new draw calls exercised without errors via debug console.

## Phase 3 — Content (5 parallel builder+reviewer pipelines)
- day1-3 enrichment (edits js/chapters/day1-3.js only) per SPEC §6.
- day4.js, day5.js, day6.js, day7.js (new files, one agent each) per SPEC §6.
Each owns exactly its file(s); NPCs added via addNPC in the chapter file;
zero edits to shared files (if an agent believes a shared edit is needed, it
reports it back instead of editing).
**Gate:** every day completable start→finish via scripted browser playthrough;
tone check (reads funny, canon-true); no cross-day id collisions.

## Phase 4 — Integration & full review
- Orchestrator: full playthrough day 1→7 in browser (debug-assisted), fix bugs.
- Final review workflow: parallel reviewers over the whole diff (correctness,
  performance, save-integrity, tone/canon) with adversarial verify; fixes applied.
- README + og description updates; bones count; ending stats.
- Post-game save UX: after the Day-7 ending, mark the save finished — title
  should stop offering a dead "continue" (chips + new game instead).
**Gate:** clean full run, no console errors, save/restore mid-day works, deploy.

## Phase 5 — Ship
Commit, push, verify GitHub Pages serves the new build, spot-check live URL.

## Model policy (per user rules)
Builders & reviewers: opus (judgment-heavy creative/code work). Mechanical
syntax/smoke checks: sonnet. No Fable subagents.
