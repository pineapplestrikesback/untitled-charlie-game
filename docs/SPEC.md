# Untitled Charlie Game — Expansion Spec: "A Week of Charlie"

This is the source of truth for the big expansion. Read it fully before touching code.
Companion docs: `ENGINE.md` (API contract), `PLAN.md` (execution phases & review gates).

## 1. Vision

The game grows from a 15-minute, 3-act sketch into a **1.5–2 hour cozy story game**:
seven day-chapters in the life of Charlie, a German Shepherd who is a very good girl.
Tone stays exactly as it is: warm, gently funny, Untitled Goose Game by way of a dog
who *helps*. Nothing mean, nothing grim. The player should finish each day smiling.

**Charlie canon (non-negotiable):** loves chicken (favorite) and ice cream; defends
the house; hates small dogs (but grows: Day 6 has her helping one); gets scared easily
but is brave and powers through (courage meter is the signature mechanic); very
helpful; afraid of the vet but loves the ladies there; always earns her biscuit;
forever a very good girl. (The "bit of a dickhead" quote is about UGG's GOOSE, not
Charlie — the whole premise is "UGG, but instead of a malicious goose, a good doggy."
Charlie is never written as mean; her mischief is always well-intentioned.)

## 2. What good looks like (the quality bar)

**Visuals** — every screen should look like a UGG postcard:
- Consistent soft-pastel palette (extend `PAL`, never hardcode one-off colors for
  things that repeat). Rounded shapes, no outlines except soft ink accents.
- Ambient color grade per day (morning gold, noon bright, storm slate, sunset amber,
  night blue w/ warm light pools). Subtle always-on vignette.
- Life everywhere: swaying foliage (exists), plus butterflies, birds that startle,
  drifting cloud shadows, pond ripples, rain with splashes, fireflies at night.
- Charlie reads as *alive*: blink, ear flicks, head tilt near speech, shake-dry when
  wet, party hat on Day 7. Fear/pride poses already exist — keep them prominent.

**Writing** — every task name is a joke or a heart-squeeze. Dog logic throughout
("helpfully deliver the mail" after mugging the postman). NPC bubbles short, lowercase,
funny. British-ish understatement. No lore dumps.

**Feel** — nothing blocks the player for long; courage zones ≤ ~4s of holding;
every task discoverable by wandering + sniffing; the to-do list is the only quest log.

**Performance** — steady 60fps on a mid laptop: cap per-frame allocations, keep
prop draw functions cheap (no offscreen canvases needed; simple shapes only),
world is ~3400×2800 but only draw what's near the camera where it's easy
(ground scatter loops must be camera-culled or deterministic-cheap).

## 3. Structure: 7 days

Each day = a chapter with its own to-do list, ambience, intro/outro cutscene.
Days unlock sequentially; the game auto-saves; title screen offers continue +
replay of any completed day. Existing acts 1–3 become Days 1–3 (same tasks, enriched).

| Day | Title card | Area | Ambience | Music mood |
|-----|-----------|------|----------|------------|
| 1 | DAY ONE — the garden | garden | morning | garden |
| 2 | DAY TWO — the street | garden+street | noon | street |
| 3 | DAY THREE — the v-e-t | +vet | afternoon | vet |
| 4 | DAY FOUR — the park | +park (new) | golden morning | park |
| 5 | DAY FIVE — market day | +high street (new) | bright noon | market |
| 6 | DAY SIX — the storm | garden+street | storm → dusk | storm |
| 7 | DAY SEVEN — a very good day | garden+park | sunset → night | party |

Between days: outro cutscene → fade → title card ("DAY FOUR — the park") → intro
cutscene. Day 7 outro is the game ending (expanded, with stats: bones found).

## 4. World expansion

World grows **south only**: `World.height` 1400 → **2800**. All existing
coordinates stay valid; y 0–1400 is untouched. An interior hedge row along
y≈1380–1420 separates north/south, with two gated gaps:

- **Park gap**: x 560–720 (south of the garden). Flag `World.parkGateOpen` (Day 4+).
- **Market gap**: x 2180–2340 (south of the street). Flag `World.marketGateOpen` (Day 5+).

Gates use the generalized dynamic-collider system (see ENGINE.md §Gates).

### Park district — x 40–1680, y 1430–2760
- Pond: ellipse center **(820, 2160)**, rx 330, ry 190. Water is a collider except
  a **shallow ring** on the north shore (within ~45px of the edge, x 560–1080) where
  Charlie can wade (slow, splash particles, sets `charlie.wet`).
- Great oak: **(320, 1800)** (big tree, squirrel lives here).
- Picnic blanket + two picnickers: **(1300, 1720)**.
- Fetch meadow: open grass **(1200–1600, 2200–2600)**.
- Benches: **(1550, 1900)**, **(200, 2400)**. Old man near **(450, 2050)**.
- Reeds on the south/east shore. 4 ducks around **(1000, 2250)**.
- THE GOOSE: **(620, 2450)**, south shore. White, orange beak, unmistakably *that*
  goose. It is horrible. It honks.

### High street district — x 1720–3360, y 1430–2760
- Cobbled street: horizontal band **y 2000–2220**, x 1760–3300.
- Shops (north side, facades y 1500–2000): **butcher (1900, 1560)**,
  **bakery (2350, 1560)**, **café (2800, 1560)**. Doll-house style like the vet
  or simple facades w/ awnings — facades are fine (Charlie stays outside).
- Market stalls (south side): **(2000, 2400)** and **(2450, 2400)**.
- Fountain: **(2900, 2450)** (round, coins glint, low collider rim).
- Lampposts along the street (x 1850/2250/2650/3050, alternating y 1980/2240) —
  they register as night light sources with Ambience.

### Additions to existing areas
- Garden: clothesline between shed and a new pole (~x 700–950, y 430), porch/awning
  strip at the house door (~460, 470), party decorations (lantern strings
  house→shed→tree) shown only when `World.partyMode`.
- Vet interior: weighing scale **(3150, 700)**, sandwich on the counter end
  **(3020, 270)**.

## 5. New mechanics

- **Save/continue** (localStorage). Auto-save on task complete + day transitions.
  Title screen: Continue (day N) / New game / replay chips for completed days.
- **Cutscenes**: letterbox bars, scripted walk/say/pan/wait steps, tap/key to skip.
  Keep them SHORT (≤12s unskipped).
- **Sniff mode**: hold Q (desktop) / 👃 button (touch). Charlie slows, head down
  (`o.sniff` pose exists); registered scent trails fade in as dotted paw-print
  trails. Used for: trowel (D1, tutorial), coin (D2), glasses (D4), wallet (D5),
  kitten (D6), flashlight (D6).
- **Digging**: dig spots = subtle dirt mounds. Standing on one and pressing E
  (when not carrying and no item in reach) digs: 1.2s scratch animation + dirt
  particles → item pops out. Used for task items and **bones**.
- **Bones collectibles**: 14 buried bones across the world (2 per day, roughly),
  visible as mounds only when near + sniffing. Counter on the to-do paper footer
  ("🦴 3/14"). Persisted in save. Finding all 14 adds an ending line.
- **Weather/ambience**: per-day tint overlay; Day 6 rain (streaks + ground
  splashes + puddles), lightning flash + thunder rumble; Day 7 sunset→night with
  warm light pools (lanterns, windows, lampposts) and fireflies.
- **Wet Charlie**: wading/rain sets `charlie.wet` (0..1, dries over ~20s); droplet
  particles while moving; "shake" happens automatically when leaving water near
  an NPC (they shriek, hearts anyway).
- **Temptation zones**: inverse courage — stand near something delicious WITHOUT
  grabbing it; meter fills while you resist ("do NOT eat the vet's sandwich").
  Implemented as courage zones with `still:false, forbidGrab:true` flavor.

## 6. Day-by-day content briefs

Task ids must be globally unique. Existing ids keep working (day1: chicken,
postman, letter, tinydog1, vacuum, trowel; day2: ball, icecream, tinydog2;
day3: govet, vetdoor, ladies, checkup, biscuit, home — note `govet` MOVES to day 3
as its opener).

### Day 1 — the garden (existing 6 + 3 new = 9)
New: **digintro** "dig up your old bone (you know where you left it)" — tutorial
dig spot by the flowerbed; **laundry0** "helpfully redistribute a sock" — sock on
the clothesline, bring it to the lady, she sighs, hearts; **pigeons** "chase the
pigeons off the lawn" — 3 pigeons peck near the patio, bark/approach scatters them.
Enrich: trowel task gains a scent trail (sniff tutorial banner when day starts).

### Day 2 — the street (existing 3 + 4 new = 7)
Existing: ball, icecream, tinydog2. New: **granny** "say hi to the bench granny"
(nuzzle: press E near her with empty mouth → pets, hearts); **coin** "help find the
vendor's lucky coin" (sniff trail to a coin under the bench, return it);
**mailvan** "bark at the mail van (it deserves it)" (parked van prop honks and
drives off after 3 barks); **walkkid** "walk the kid home like a professional"
(kid follows you; reach their door near the yard; they wave bye).
Outro: the man reads the letter again — "the vet. tomorrow." Charlie's ears drop.

### Day 3 — the v-e-t (existing 6 + 3 new = 9)
Order: **govet** (follow the humans — convoy exists) → **refuse** "refuse to leave
the garden (briefly)" (comedy courage zone AT the gate: 'be brave about… leaving')
happens BEFORE govet completes → vetdoor → ladies → **scale** "sit on the scale
with dignity" (still zone on the new scale prop) → checkup → **sandwich** "do NOT
eat the receptionist's sandwich" (temptation zone) → biscuit → home.
Keep the proud-walk-home ending of the day exactly as-is (it's the best bit).

### Day 4 — the park (9)
**gopark** follow your humans through the new gap (intro cutscene opens it);
**fetch** "fetch. three times. you make the rules" (kid throws ball into the
meadow ×3, bring it back — ball physics simple: lands at random point in meadow);
**squirrel** "escort the squirrel up its tree" (chase it to the oak, it scolds you);
**ducks** "be brave about the ducks" (courage zone at the north shore);
**goose2** "pay your respects to the horrible goose" (approach the goose; it HONKs;
courage zone — hold your ground while it honks at you; it eventually nods.
one professional to another); **sausage** "acquire the picnic sausage" (bark from
the far side so the picnicker turns, then grab it from the blanket);
**wade** "test the water (for safety reasons)" (stand in the shallows);
**glasses** "find the old man's glasses" (sniff trail to reeds, return them);
**shake** "shake dry next to someone (accidentally)" (leave the pond wet, walk
near any human, auto-shake, shriek, hearts).

### Day 5 — market day (9)
**gomarket** follow the lady through the market gap; **sitbutcher** "sit nicely
outside the butcher (the performance of a lifetime)" (still zone → he tosses a
scrap); **wallet** "return the dropped wallet (hero behavior)" (sniff trail,
carry to tourist); **pigeons2** "clear the bakery of pigeons. again." (3 pigeons);
**pastry** "acquire a pastry via charm" (sit near bakery lady, tilt head — timed
zone → she caves, drops one); **tinydogs** "see off the tiny dog AND its associate"
(two tiny dogs now; bark each past the market gap); **fountain** "retrieve the
kid's coin from the fountain" (wade the rim, grab, return); **photo** "pose for the
tourist's photo (majestically)" (still zone in a marked frame spot); **basket**
"carry the baguette home with honor" (carry baguette from stall to the lady at
the garden gate — don't eat it; it's a carry, no temptation meter, but she checks
for tooth marks: comedy line).

### Day 6 — the storm (8)
Slate sky, rain ramps in. **laundry** "rescue the laundry from the wind" (3 items
blown around the garden, bring to basket by the door); **gate6** "the gate is
banging. make it stop" (bark ×3 at the gate → the man runs out and latches it);
**thunder** "be brave about the thunder" (courage zone: during rumbles, anywhere
outside — meter holds through 2 thunderclaps); **kitten** "find the kitten before
the rain gets serious" (meow audio cue + sniff trail to a bush; carry the kitten
GENTLY to the lady — Charlie carries it by the scruff, it dangles, it is fine);
**tinydoghome** "the tiny dog is lost and scared. be the bigger dog" (it's
shivering by the bench; walk close, it follows you; lead it to its yard —
no barking at it today. hearts. growth.); **flashlight** "power's out — find the
flashlight" (dusk drops, sniff trail to the shed, dig it up, bring to the man);
**porch** "keep your humans company until it passes" (still zone on the porch with
both humans, thunder fading); **chicken6** "receive the gratitude chicken" (the
man gives you a whole piece. eat it. you've earned it.)

### Day 7 — a very good day (9, finale)
Humans are acting SUSPICIOUS (whispering, shooing you off). **invites** "deliver
three invitations (do not read them)" (carry letters to the kid, the granny, the
vet ladies — yes they come, Charlie is thrilled); **supplies** "help carry the
important supplies" (carry 2 items from the cart to the garden table: sausages,
a mystery box); **balloons** "escort the balloons (they are suspicious)" (bark at
drifting balloons ×3, they bob); **nocake** "do NOT investigate the cake"
(temptation zone at the table); **entertain** "keep the tiny dogs entertained"
(both tiny dogs are GUESTS; play-bow/bark near them ×3, they zoom happily);
**goosecrash** "the goose has crashed the party. handle it professionally"
(the goose waddles in toward the cake; stand between it and the table, courage
zone; it takes one breadstick and leaves with dignity — you allowed it);
**hbd** cutscene: sunset→dusk, lanterns on, everyone gathers, "HAPPY BIRTHDAY
CHARLIE" banner, party hat appears on Charlie for the rest of the game;
**feast** "eat your birthday chicken" (it's a whole chicken. it's all yours.);
**sleep** "fall asleep in your doghouse, surrounded by your people" (lie in the
doghouse; fireflies; fade to the ending).
Ending: existing lines + new ones (park, storm, kitten, birthday) + stats line
("bones found: N/14") + the existing dedication, unchanged.

## 7. New drawables (sprites.js)

Creatures: **pigeon** (grey, pecks, flies off with flap frames), **duck** (mallard
pastel, waddle + water-drift), **goose** (white, orange beak, taller, mean eyes —
the homage must be instantly readable), **squirrel** (russet, bounding hops, tail),
**kitten** (small grey tabby, sits, dangles limply when carried — draw via
`drawKitten(ctx,x,y,dir,t,{carried})`).
Human spec extensions: `elderly` (slight stoop + cane), `dress` (skirt instead of
pants), `hat:"straw"`, `camera` accessory (tourist), plus reuse existing styles.
Charlie extensions to `drawCharlie` opts: `wet` (0..1, darker coat + droplets),
`sniff` (exists — add ground-level nose line), `hat:"party"` (tiny cone, jaunty),
`lying` (for the finale), `headTilt` (small rotate, used by charm/pastry task).
Items for `drawItemIcon`: **bone** (collectible, weathered grey-tan), **sock**,
**laundryShirt**, **sausage**, **pastry**, **coin** (glint), **wallet**,
**glassesItem**, **flashlight** (emits cone when night), **baguette**, **kittenItem**
(never drawn on ground — carried only, use drawKitten), **scrap** (meat scrap),
**breadstick**, **wholeChicken** (bigger, glorious), **invitation** (letter w/ bow).
Props support: `drawDigMound(ctx,x,y,t,{visible})`, scent trail drawing is engine-side.

## 8. Audio additions (audio.js)

Sfx: `thunder()` (low rumble, random layers), `rainStart()/rainStop()` (looped
filtered noise, gain-ramped), `quack()`, `HONK()` (the goose — brash, two-tone,
must be funny), `meow()`, `splash()`, `dig()` (rhythmic scratch ×3), `shake()`
(flappy flutter), `honkVan()` (van horn), `camera()` (click), `partyHorn()`,
`fireworkPop()` (soft), `snore()` (gentle). Keep everything synthesized, quiet,
pastel-sounding — nothing harsh.
Music moods via `AudioKit.setMood(name)`: `garden` (current), `street` (slightly
brighter tempo), `vet` (sparser, hesitant), `park` (major, lilting), `market`
(busy, staccato), `storm` (minor, low, slow + rain bed), `party` (warm waltz-ish),
`night` (very sparse + crickets). Implement as parameter presets on the existing
generative loop (scale, tempo, octave, note length, chance) — do NOT rewrite the
music engine.

## 9. Out of scope (do not build)

Swimming (wading only), interiors beyond the vet's doll-house style, mobile
gamepad remapping, achievements/Steam-isms, any dialogue system beyond bubbles,
localization, pathfinding (NPCs use straight-line stepToward + waypoints — design
around it: keep NPC routes obstacle-free).
