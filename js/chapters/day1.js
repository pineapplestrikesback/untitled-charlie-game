// DAY ONE — the garden. It is a lovely morning, and you are a very good dog.
// (Ported from the old Act I, now enriched: a tutorial dig, a sock with a
//  destiny, and three pigeons who have overstayed their welcome.)

// ---- day-1 transient state (reset in onEnter, rebuilt from what's done) ----
const D1 = {
  pigeonsFled: 0,     // pigeons shooed off the lawn (0..3)
  hintPending: false, // the one-time "hold Q to sniff" nudge is still owed
  peckChatT: 3,       // idle "coo" cadence for the flock
  grillBarks: 0,      // barks landed in the cook's face (3 = he snaps and chases)
  caughtHint: false,  // the one-time "his back is turned" nudge after a catch
  sockEaten: false,   // the vacuum got the sock (a woof will get it back)
  sockWarned: false,  // the one-time "mind the robot" nudge has fired
  mmfT: 2,            // the sock-holding vacuum's smug "*mmf*" cadence
};

// the vacuum's real home — its orbit centre drifts while it stalks the sock,
// so onEnter must be able to put the centre back where it belongs
const D1_VAC_HOME = { x: 560, y: 660 };

// the robot surrenders the sock (barked at, or bested by a brave dog)
function d1VacDropSock(g, line) {
  if (!D1.sockEaten) return;
  D1.sockEaten = false;
  const v = NPCS.vacuum;
  g.dropItem("sock", v.x, v.y + 24);
  say(v, line, 1.8);
  if (AudioKit.startle) AudioKit.startle();
}

// the cook's post: planted right by the chicken platter until it's been stolen
const D1_GRILL = { x: 1010, y: 490 };

// the three lawn pigeons' pecking spots, just off the patio
const D1_PIGEON_HOME = [[600, 606], [676, 596], [644, 660]];

// the tutorial dig by the flowerbed — one const object, reused each frame
const D1_DIG = { id: "digintroDig", x: 512, y: 1082, item: "biscuit" };

// send one pigeon flapping off the lawn; tally it, and call the day when it's three
function d1pigeonFlee(n, g) {
  if (n.fleeing || n.gone) return;
  n.fleeing = true;
  n.pecking = false;
  n.dir = n.x < g.charlie.x ? -1 : 1;   // away from the terrifying dog
  if (AudioKit.startle) AudioKit.startle();
  if (g.tasks.pigeons.done) return;
  D1.pigeonsFled++;
  if (D1.pigeonsFled >= 3) {
    g.completeTask("pigeons");
    g.banner("lawn secured. three pigeons, zero survivors. (they're all fine.)");
  } else {
    g.banner("that's " + D1.pigeonsFled + " of 3 pigeons. keep at it.");
  }
}

// a lawn pigeon: pecks and coos until a dog looms, then flaps off in a huff
function d1pigeon(n, dt, t, g) {
  if (G.chapter !== 1 || n.active === false) return;
  if (n.fleeing) {
    n.x += n.dir * 155 * dt;
    n.y -= 130 * dt;
    n.walk += dt * 12;
    if (n.y < n.homeY - 260) { n.active = false; n.gone = true; }
    return;
  }
  // bob between peck and up, drift gently back toward the home spot
  n.peckT = (n.peckT || 0) - dt;
  if (n.peckT <= 0) { n.peckT = 0.5 + Math.random() * 0.7; n.pecking = !n.pecking; }
  const hx = n.homeX + Math.sin(t * 0.7 + n.phase) * 14;
  if (Math.abs(n.x - hx) > 2) { n.x += (hx > n.x ? 1 : -1) * 16 * dt; n.dir = hx > n.x ? 1 : -1; }
  if (Math.hypot(g.charlie.x - n.x, g.charlie.y - n.y) < 122) d1pigeonFlee(n, g);
}

Chapters.register({
  id: 1,
  title: "DAY ONE",
  subtitle: "the garden",
  todoTitle: "to do (as a dog)",
  ambience: { light: "morning", weather: null, mood: "garden" },

  tasks: [
    ["chicken",  "steal a chicken leg (the cook won't just hand it over)"],
    ["digintro", "dig up your old bone (you know where you left it)"],
    ["pigeons",  "chase the pigeons off the lawn"],
    ["postman",  "defend the house from the postman"],
    ["letter",   "helpfully deliver the mail"],
    ["laundry0", "helpfully redistribute a sock"],
    ["tinydog1", "escort the tiny dog off the property"],
    ["vacuum",   "be brave about the robot vacuum"],
    ["trowel",   "help find the missing trowel (you buried it)"],
  ],

  items: [
    ["chicken", 946, 446, "chicken"],
    ["sock",    820, 470, "laundry0"],   // pegged on the line by the shed
    ["trowel",  962, 1012, "trowel"],
  ],

  intro: [],
  outro: [],

  // the tutorial dig by the flowerbed — present only until it's unearthed, so a
  // restore (which rebuilds g.dug from saved bones alone) can't resurrect the mound
  get digs() {
    if (typeof G === "undefined" || !G.tasks || !G.tasks.digintro) return [];
    return G.tasks.digintro.done ? [] : [D1_DIG];
  },

  // dotted trails: to the missing trowel, and to that old buried bone
  scents: [
    {
      id: "trowel1",
      activeWhen: (g) => !g.tasks.trowel.done && g.charlie.carrying !== "trowel",
      points: [[760, 900], [830, 950], [900, 985], [945, 1004]],
    },
    {
      id: "digintro1",
      activeWhen: (g) => !g.tasks.digintro.done && !(g.dug && g.dug.has("digintroDig")),
      points: [[760, 980], [680, 1020], [600, 1055], [540, 1076]],
    },
  ],

  onEnter(g, restored) {
    // reconstruct garden NPCs to match what's already been done (matters on
    // a mid-day restore; harmless on a fresh forward start)
    const v = NPCS.vacuum;
    if (g.tasks.vacuum.done) { v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330; }
    const td = NPCS.tinydog;
    if (g.tasks.tinydog1.done && td.state === "idle") { td.state = "street"; td.x = 1870; td.y = 690; td.fled1 = true; }
    else if (!g.tasks.tinydog1.done) {
      // back to pestering the garden (a replayed later day may have moved it)
      td.active = true; td.state = "idle"; td.x = 260; td.y = 960;
      td.fled1 = false; td.fled2 = false; td.wanderT = 0;
    }
    // also reset the vacuum for a true fresh morning: replaying day 1 with the
    // vacuum already docked would make its task uncompletable. the orbit centre
    // drifts during the sock hunt, so it goes back where it belongs here too.
    v.homeX = D1_VAC_HOME.x; v.homeY = D1_VAC_HOME.y;
    if (!g.tasks.vacuum.done) {
      v.defeated = false; v.active = true; v.state = "idle";
      v.x = v.homeX; v.y = v.homeY;
    }
    D1.sockEaten = false; D1.sockWarned = false; D1.mmfT = 2;
    const pm = NPCS.postman;
    if (g.tasks.postman.done) { pm.everActive = true; pm.active = false; pm.x = -500; }
    else { pm.everActive = false; pm.active = false; pm.barks = 0; pm.droppedLetter = false; pm.x = -300; pm.y = -300; }
    // the dropped letter must survive a restore until it's delivered — the
    // postman won't be coming back to drop another one
    if (g.tasks.postman.done && !g.tasks.letter.done && g.charlie.carrying !== "letter"
        && !g.items.some((i) => i.kind === "letter")) {
      g.dropItem("letter", 450, 630); // where he fled from, mail abandoned
    }

    // ---- the pigeons: pecking the lawn, or long since scattered ----
    D1.pigeonsFled = g.tasks.pigeons.done ? 3 : 0;
    const pigs = [NPCS.d1pigeonA, NPCS.d1pigeonB, NPCS.d1pigeonC];
    pigs.forEach((p, i) => {
      p.homeX = D1_PIGEON_HOME[i][0];
      p.homeY = D1_PIGEON_HOME[i][1];
      if (g.tasks.pigeons.done) { p.active = false; p.gone = true; }
      else {
        p.active = true; p.gone = false; p.fleeing = false; p.pecking = true;
        p.x = p.homeX; p.y = p.homeY; p.peckT = Math.random(); p.dir = 1;
      }
    });

    // the one-time sniff nudge — only on a fresh morning, never mid-restore
    D1.hintPending = !restored;
    D1.peckChatT = 3;

    // the cook takes his post by the platter until the chicken's been had
    D1.grillBarks = 0;
    D1.caughtHint = false;
    if (!g.tasks.chicken.done) {
      const man = NPCS.man;
      man.state = "idle";
      man.caughtHer = false;
      man.x = D1_GRILL.x; man.y = D1_GRILL.y; man.dir = -1;
    }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // the chicken, spirited away to the doghouse
    if (!g.tasks.chicken.done && !C.carrying && g.itemAt("chicken", 380, 810, 100)) {
      g.completeTask("chicken");
      say(NPCS.man, "…where did the chicken go?", 2.6);
      g.banner("the chicken has been liberated. the cook suspects nothing. (he suspects everything.)");
    }

    // the cook drifts back to his post whenever the chase-machinery lets him go
    // (npcs.js returns him to the lawn; the platter is what he's meant to guard)
    if (!g.tasks.chicken.done) {
      const man = NPCS.man;
      if (man.state === "idle" && Math.hypot(man.x - D1_GRILL.x, man.y - D1_GRILL.y) > 12) {
        stepToward(man, D1_GRILL.x, D1_GRILL.y, 70, dt);
        man.moving = true;
      }
      // caught mid-chase: he's walking it off, and that walk is a window
      if (man.state === "return" && man.caughtHer && !D1.caughtHint) {
        D1.caughtHint = true;
        g.banner("caught. he's walking it off. his back — you'll note — is turned.");
      }
    }

    // the old bone, remembered and unearthed (the dig itself is the whole task).
    // finish() drops a bone-shaped treat; tidy it away this same frame (before it
    // ever draws) so it can't rattle loose into later days — the joy is the dig.
    if (!g.tasks.digintro.done && g.dug && g.dug.has("digintroDig")) {
      g.completeTask("digintro");
      const treat = g.items.find((i) => i.kind === "biscuit" && !i.held);
      if (treat) g.removeItem(treat);
      g.spawnHearts(512, 1052, 5, "✦");
      g.banner("there it is. exactly where you left it. impeccable filing.");
    }

    // the mail, helpfully returned (not to a man mid-lunge — rage and gratitude
    // don't share a beat; he'll accept it once he's back at his post)
    if (!g.tasks.letter.done && C.carrying === "letter" &&
        NPCS.man.state === "idle" && near(NPCS.man.x, NPCS.man.y, 95)) {
      g.takeCarried();
      // do NOT enter the shared "readLetter" state here — that branch (npcs.js)
      // fires "the vet. tomorrow." ~1.2s later, and that beat is reserved for the
      // Day 2 outro (which re-arms saidVet=false to fire it there). keep the man
      // idle and pre-set saidVet so the line can never pre-fire on a Day 1 morning.
      NPCS.man.state = "idle";
      NPCS.man.saidVet = true;
      say(NPCS.man, "oh! thank you Charlie", 2.2);
      g.spawnHearts(C.x, C.y - 70, 3);
      g.completeTask("letter");
    }

    // the sock, helpfully redistributed to the lady (it was clean)
    if (!g.tasks.laundry0.done && C.carrying === "sock" && near(NPCS.lady.x, NPCS.lady.y, 95)) {
      g.takeCarried();
      say(NPCS.lady, "…that was the CLEAN washing. (good girl.)", 2.8);
      g.spawnHearts(C.x, C.y - 70, 4);
      g.completeTask("laundry0");
    }

    // the trowel, gardener reunited
    if (!g.tasks.trowel.done && C.carrying === "trowel" && near(NPCS.lady.x, NPCS.lady.y, 95)) {
      g.takeCarried();
      say(NPCS.lady, "my trowel! good girl!!", 2.6);
      AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 70, 6);
      g.completeTask("trowel");
    }

    // the postman shows up a little way into the morning
    const pm = NPCS.postman;
    if (!pm.everActive && !g.tasks.postman.done && (g.dayT > 16 || Chapters.doneCount(1) >= 2)) {
      pm.everActive = true;
      pm.active = true;
      pm.state = "arrive";
      pm.x = 1256; pm.y = 688;
    }

    // the robot vacuum is, frankly, terrifying
    const v = NPCS.vacuum;
    if (v.active && !v.defeated) {
      g.addFear(1 - Math.hypot(C.x - v.x, C.y - v.y) / 200);

      // …and it has OPINIONS about laundry. npcs.js re-plots the orbit from
      // homeX/homeY every frame, so the stalk drifts the CENTRE, not the body —
      // the whole orbit slides after a sock-carrying dog. outrunnable, but
      // crossing its territory with washing is a gamble.
      const driftTo = (tx, ty, rate) => {
        const dx = tx - v.homeX, dy = ty - v.homeY, d = Math.hypot(dx, dy);
        if (d > 6) { v.homeX += (dx / d) * rate * dt; v.homeY += (dy / d) * rate * dt; }
      };
      if (!g.tasks.laundry0.done && !D1.sockEaten && C.carrying === "sock") {
        if (Math.hypot(C.x - v.x, C.y - v.y) < 320) driftTo(C.x, C.y, 70);
        else driftTo(D1_VAC_HOME.x, D1_VAC_HOME.y, 60);
        // close enough: the slurp. it is involuntary. it is a robot.
        // (55px: it has to practically nose her. a sprint through the territory
        //  usually makes it; an amble through the middle is asking for it.)
        if (Math.hypot(C.x - v.x, C.y - v.y) < 55) {
          g.takeCarried();
          D1.sockEaten = true;
          say(v, "*sluuurp*", 1.6);
          if (AudioKit.poke) AudioKit.poke(0.8);
          g.banner("the sock is GONE. the robot has TASTE. (a firm woof might negotiate.)");
        }
      } else {
        driftTo(D1_VAC_HOME.x, D1_VAC_HOME.y, 60);
      }
      if (D1.sockEaten) {
        D1.mmfT -= dt;
        if (D1.mmfT <= 0) {
          D1.mmfT = 4 + Math.random() * 2;
          say(v, "*mmf*", 1.3);
          g.spawnHearts(v.x, v.y - 22, 1, "🧦");   // it can't quite keep it down
        }
      }
    }

    // the flock coos amongst itself until it's dealt with
    if (!g.tasks.pigeons.done) {
      D1.peckChatT -= dt;
      if (D1.peckChatT <= 0) {
        D1.peckChatT = 4 + Math.random() * 3;
        const p = [NPCS.d1pigeonA, NPCS.d1pigeonB, NPCS.d1pigeonC].find((q) => q.active && !q.fleeing);
        if (p) say(p, "coo.", 1.2);
      }
    }

    // the one-time sniff tutorial, once the morning's had a moment to settle
    if (D1.hintPending && g.dayT > 3) {
      D1.hintPending = false;
      g.banner(g.isTouch
        ? "psst — hold 👃 to sniff. dotted trails lead to lost things."
        : "psst — hold <b>Q</b> to sniff. dotted trails lead to lost things.");
    }
  },

  onBark(g) {
    // a bark near the lawn scatters every pigeon within earshot
    const C = g.charlie;

    // a firm woof at the sock-thief: negotiation successful
    if (D1.sockEaten && Math.hypot(C.x - NPCS.vacuum.x, C.y - NPCS.vacuum.y) < 200) {
      d1VacDropSock(g, "ptooey.");
      g.banner("sock recovered. the robot will pretend this never happened.");
    }
    if (!g.tasks.pigeons.done) {
      for (const key of ["d1pigeonA", "d1pigeonB", "d1pigeonC"]) {
        const p = NPCS[key];
        if (p.active && !p.fleeing && Math.hypot(C.x - p.x, C.y - p.y) < 210) d1pigeonFlee(p, g);
      }
    }

    // barking in the cook's face: his patience visibly frays, then snaps.
    // the snap is the whole trick — a chasing cook is a cook who left his post.
    if (!g.tasks.chicken.done) {
      const man = NPCS.man;
      const dMan = Math.hypot(C.x - man.x, C.y - man.y);
      if (man.state === "idle" && dMan < 150) {
        D1.grillBarks++;
        if (D1.grillBarks === 1) say(man, "indoor voice, Charlie.", 2);
        else if (D1.grillBarks === 2) say(man, "Charlie— I mean it.", 2);
        else {
          say(man, "RIGHT. that's IT—", 1.8, true);
          man.state = "chase";
          man.chaseT = 4.5;
          man.chaseT0 = 4.5;   // npcs.js grants a 0.8s lunge before a catch can land
          man.caughtHer = false;
          AudioKit.startle();
          D1.grillBarks = 0;
        }
      } else if (man.state === "chase" && dMan < 260) {
        man.chaseT = Math.max(man.chaseT, 2.2);   // keep him committed while you lead him
      }
    }
  },

  onGrab(g, kind) {
    if (kind === "chicken" && !g.tasks.chicken.done) {
      const man = NPCS.man;
      // grabbed in his eyeline: straight back on the platter, no harm done.
      // mid-chase he's committed to the pursuit; mid-return his back is
      // TURNED — either way, a nimble dog may nab it.
      const attending = man.state !== "chase" && man.state !== "return";
      if (attending && Math.hypot(man.x - 946, man.y - 446) < 240) {
        say(man, "HEY!! the chicken!!", 2, true);
        AudioKit.startle();
        AudioKit.poke(0.8);
        g.takeCarried();
        g.dropItem("chicken", 946, 446);
        g.banner("caught red-pawed. the chicken remains under guard.");
      } else {
        if (man.state === "return" && Math.hypot(man.x - 946, man.y - 446) < 240)
          say(man, "—oh you absolute MENACE.", 2.2);
        else
          say(NPCS.lady, "…Charlie has the chicken. Charlie has the CHICKEN.", 2.4);
        AudioKit.poke(1);
      }
    }
    if (kind === "sock") {
      if (Math.random() < 0.5) say(NPCS.lady, "Charlie — not the washing—", 1.8);
      // the route to the lady crosses vacuum territory. forewarned is forepawed.
      if (!D1.sockWarned && NPCS.vacuum.active && !NPCS.vacuum.defeated) {
        D1.sockWarned = true;
        g.banner("mind the robot. it has OPINIONS about laundry.");
      }
    }
  },

  courage: {
    vacuum: {
      label: "be brave about the vacuum…",
      active: (g) => !g.tasks.vacuum.done && NPCS.vacuum.active && !NPCS.vacuum.defeated,
      inside: (g) => Math.hypot(g.charlie.x - NPCS.vacuum.x, g.charlie.y - NPCS.vacuum.y) < 170,
      rate: 1 / 3,
      onDone: (g) => {
        // a bested robot keeps no trophies
        d1VacDropSock(g, "…*mmf*. fine.");
        NPCS.vacuum.defeated = true;
        g.completeTask("vacuum");
        g.banner("the vacuum has been dealt with. so brave.");
      },
    },
  },
});

// ---- day-1 NPCs, created up front (inert until the morning begins) ----
// three lawn pigeons — grey, cooing, and completely unbothered until they aren't
["d1pigeonA", "d1pigeonB", "d1pigeonC"].forEach((key, i) => {
  const p = addNPC(key, {
    active: false, kind: "pigeon", bubbleY: 40,
    pecking: true, fleeing: false, gone: false, phase: i * 2.1,
    homeX: D1_PIGEON_HOME[i][0], homeY: D1_PIGEON_HOME[i][1],
    draw: (ctx, n, t) => {
      if (G.chapter !== 1 || n.active === false) return;
      drawPigeon(ctx, n.x, n.y, n.dir, t, { pecking: n.pecking, fleeing: n.fleeing });
    },
  });
  p.update = (dt, t, g) => d1pigeon(p, dt, t, g);
});
