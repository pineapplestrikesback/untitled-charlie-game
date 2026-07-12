// DAY FOUR — the park. A lovely morning, a new gate, and one horrible goose.
// (Fetch, a squirrel who has OPINIONS, four ducks, a picnic sausage, and — of
//  course — that goose. A very good day for a very good dog.)

// ---- key coordinates, named once so the whole day reads cleanly ----
const D4POS = {
  gap:       [640, 1420],   // the new park gap (opens today)
  oak:       [320, 1800],   // the great oak — a squirrel lives here
  blanket:   [1300, 1720],  // picnic blanket + two picnickers
  sausage:   [1282, 1734],  // the sausage, on the blanket, briefly unguarded
  picnicA:   [1300, 1690],  // the AWAKE picnicker (guards the sausage)
  picnicB:   [1362, 1706],  // the snoozing one
  oldMan:    [450, 2050],   // on the bench by the pond, minus his glasses
  goose:     [620, 2450],   // THE GOOSE. south shore. it is horrible.
  ducks:     [1000, 2090],  // four ducks, drifting on the north water
  duckShore: [1000, 1985],  // the north bank — where you be brave about them
  glasses:   [760, 1990],   // the glasses: in the WEST shallows, under squatting ducks
  kid:       [1250, 2230],  // the kid, with a ball and a plan
  squirrel:  [720, 1930],   // the squirrel starts here, then bolts for the oak
  // ---- the goose toll ----
  claim:     [640, 2408],   // where the victory throw lands — the goose's new post
  breadSpot: [486, 2038],   // the GOOD bread, beside the old man on his bench
  feedSpots: [[585, 2058], [610, 2020], [628, 2044], [655, 2035]],  // the queue (shallow)
};

// ---- day-4 transient state (reset in onEnter, rebuilt from what's done) ----
const D4 = {
  fetchCount: 0,      // balls returned to the kid (0..3)
  throwState: "idle", // idle | flying | waiting
  throwT: 1.2,        // countdown to the next lob
  throwTarget: null,  // [x,y] the ball is sailing toward
  wadeT: 0,           // seconds spent in the shallows (wade task)
  warnT: 0,           // cooldown on the "wet dog incoming" panic line
  zoomHintT: 0,       // counts down to the one-time zoomies nudge (0 = not owed)
  omFretT: 2,         // the old man's can't-see-a-thing fretting cadence
  loomHinted: false,  // the one-time "something LOUDER" nudge at the blanket
  // ---- the goose toll ----
  victoryLineT: 0,    // beat between "BEST at fetch" and the kid's one throw too many
  victoryFly: false,  // the overcooked ball is airborne
  saidClaim: false,   // the one-time "the goose has claimed the ball" banner
  saidNodBounce: false,   // one-time "earn the NOD" teacher
  saidTollBounce: false,  // one-time "a toll, then" teacher
  saidBreadBounce: false, // one-time "not SOUNDPROOF" teacher
  breadWon: false,    // the old man gave it to you fair and square — no re-bounce
  feedScatterT: 0,    // seconds the duck queue stays scattered (the bread window)
  crumbT: 2,          // the old man's crumb-toss cadence
  omBreadChatT: 6,    // his "look at them queue" cadence (the glasses-first bridge)
  kidTollFretT: 4,    // the kid's the-goose-is-standing-on-it moping cadence
};

// the toll is live: the ball is claimed and the goose is owed bread
function d4Claiming(g) { return g.tasks.fetch.done && !g.tasks.goosetoll.done; }
// the bread exists: there's a toll to pay and the old man can SEE his ducks
function d4BreadArmed(g) { return d4Claiming(g) && g.tasks.glasses.done; }

// the four ducks are day-4 residents; their draw/update no-op every other day.
function d4Ducks() { return [NPCS.duck1, NPCS.duck2, NPCS.duck3, NPCS.duck4]; }

Chapters.register({
  id: 4,
  title: "DAY FOUR",
  subtitle: "the park",
  todoTitle: "to do (at the park)",
  ambience: { light: "golden", weather: "sun", mood: "park" },

  tasks: [
    ["gopark",   "follow your humans to the park"],
    ["fetch",    "fetch. three times. you make the rules"],
    ["squirrel", "escort the squirrel up its tree"],
    ["ducks",    "be brave about the ducks"],
    ["goose2",   "pay your respects to the horrible goose"],
    ["sausage",  "acquire the picnic sausage"],
    ["wade",     "test the water (for safety reasons)"],
    ["glasses",  "find the old man's glasses (he came to watch the ducks)"],
    ["shake",    "shake dry next to someone (accidentally)"],
    ["goosetoll", "the goose has claimed the ball. there is a toll. it's bread. it's always bread"],
    ["ballback",  "spring the ball from goose custody. the kid believes in you"],
  ],

  // the sausage waits on the blanket; the glasses in the west shallows (the
  // ducks are sitting on them); a ball for the kid to throw. all skipped on
  // restore if their task is already done.
  items: [
    ["sausage",     D4POS.sausage[0], D4POS.sausage[1], "sausage"],
    ["glassesItem", D4POS.glasses[0], D4POS.glasses[1], "glasses"],
    ["ball",        D4POS.kid[0],     D4POS.kid[1] + 8, "fetch"],
  ],

  // the humans clock the weather and head for the new gap; a do-step opens it
  // (skip-safe), then they stroll on to the blanket. gopark is player-driven:
  // it ticks the moment Charlie crosses into the park (onUpdate).
  intro: [
    { say: ["man",  "look at that sky. park?", 2.2] },
    { say: ["lady", "the park it is. come ON, Charlie.", 2.4] },
    { pan: [D4POS.gap[0], D4POS.gap[1]] },
    { do: (g) => { World.parkGateOpen = true; if (AudioKit.poke) AudioKit.poke(0.4); } },
    { walk: ["man", 660, 1360, 200] },
    { do: (g) => {
        // flanking the blanket, clear of the picnickers already sitting on it
        const m = NPCS.man, l = NPCS.lady;
        m.x = D4POS.blanket[0] - 118; m.y = D4POS.blanket[1] + 44; m.dir = 1; m.state = "idle"; m.timer = 1e9;
        l.x = D4POS.blanket[0] + 124; l.y = D4POS.blanket[1] + 58; l.dir = -1; l.state = "idle"; l.timer = 1e9;
    } },
    { banner: "off to the park — through the new gap." },
    { panBack: true },
  ],
  // a soft close on a very good day at the park
  outro: [
    { say: ["man", "good park. good dog. best girl.", 3] },
    { wait: 0.8 },
  ],

  onEnter(g, restored) {
    // the gap is open all day. the intro's do-step is cosmetic: advance() writes
    // the save right after onEnter (before the intro runs), so a mid-day reload
    // would restore parkGateOpen=false and skip the intro. open it here, always.
    World.parkGateOpen = true;
    World.gateOpen = true;
    World.vetDoorOpen = false;

    // shared cast from other days, parked well out of the way
    const v = NPCS.vacuum; v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;
    const td = NPCS.tinydog; td.state = "home"; td.x = 1590; td.y = 260; td.fled1 = true; td.fled2 = true;

    // the humans settle on the blanket (they walk there in the intro; on a
    // restore they're just already there)
    const man = NPCS.man, lady = NPCS.lady;
    man.state = "idle"; man.timer = 1e9; man.wp = 0; man.dir = -1;
    lady.state = "idle"; lady.timer = 1e9; lady.wp = 0; lady.dir = -1;
    if (restored) {
      man.x = D4POS.blanket[0] - 118; man.y = D4POS.blanket[1] + 44; man.dir = 1;
      lady.x = D4POS.blanket[0] + 124; lady.y = D4POS.blanket[1] + 58;
    } else {
      man.x = 700; man.y = 560; lady.x = 450; lady.y = 560;  // in the garden, pre-stroll
    }

    // the kid, out in the meadow with a ball and a plan
    const kid = NPCS.kid;
    kid.x = D4POS.kid[0]; kid.y = D4POS.kid[1]; kid.dir = -1; kid.timer = 1e9; kid.happy = g.tasks.fetch.done;

    // reset the day's sub-progress, then rebuild it from the ticked-off tasks
    D4.fetchCount = g.tasks.fetch.done ? 3 : 0;
    D4.throwState = "idle"; D4.throwT = 1.2; D4.throwTarget = null;
    D4.wadeT = g.tasks.wade.done ? 2 : 0;
    D4.warnT = 0;
    D4.zoomHintT = 0;
    D4.omFretT = 2;

    // the goose toll: theatre flags are transient; a restore skips straight to
    // wherever the tasks say the chain stands (ball + bread rebuilt below)
    D4.victoryLineT = 0; D4.victoryFly = false; D4.saidClaim = false;
    D4.saidNodBounce = false; D4.saidTollBounce = false; D4.saidBreadBounce = false;
    D4.breadWon = false; D4.feedScatterT = 0; D4.crumbT = 2;
    D4.omBreadChatT = 6; D4.kidTollFretT = 4;
    // the claimed ball can't live in the items array (its taskId would be
    // "fetch", long done) — rebuild it wherever the tasks say it is
    if (g.tasks.fetch.done && !g.tasks.ballback.done &&
        !g.items.some((i) => i.kind === "ball") && g.charlie.carrying !== "ball")
      g.dropItem("ball", D4POS.claim[0], D4POS.claim[1]);
    // …and the GOOD bread, back on the bench (silently — the announcement
    // belongs to the moment he first produces it, not to every reload)
    if (d4BreadArmed(g) &&
        !g.items.some((i) => i.kind === "breadstick") && g.charlie.carrying !== "breadstick")
      g.dropItem("breadstick", D4POS.breadSpot[0], D4POS.breadSpot[1]);

    // the old man, on his bench by the pond, squinting (his glasses are lost)
    const om = NPCS.oldMan;
    om.active = true; om.x = D4POS.oldMan[0]; om.y = D4POS.oldMan[1]; om.dir = 1;

    // the two picnickers: one alert and territorial, one fast asleep
    const pa = NPCS.picnicA;
    pa.active = true; pa.x = D4POS.picnicA[0]; pa.y = D4POS.picnicA[1]; pa.dir = -1; pa.distractT = 0;
    const pb = NPCS.picnicB;
    pb.active = true; pb.x = D4POS.picnicB[0]; pb.y = D4POS.picnicB[1]; pb.dir = 1; pb.snoreT = 2;
    pb.awakeT = 0; pb.armsUp = false;

    // the squirrel — at large in the park, or already scolding from the oak.
    // its hide-behind-the-sleeper saga is transient: rebuilt to "idle" whenever
    // the task's undone, whatever stage a mid-day save was taken in.
    const sq = NPCS.squirrel;
    sq.active = true; sq.spooked = false; sq.bounding = false;
    sq.stage = "idle"; sq.hideSide = 1; sq.swapCd = 0; sq.hideLineSaid = false;
    D4.loomHinted = false;
    if (g.tasks.squirrel.done) { sq.atOak = true; sq.x = D4POS.oak[0]; sq.y = D4POS.oak[1] + 20; sq.dir = 1; }
    else { sq.atOak = false; sq.x = D4POS.squirrel[0]; sq.y = D4POS.squirrel[1]; sq.dir = -1; }

    // four ducks: two drift the north raft; two SQUAT on the old man's glasses
    // in the west shallows until the glasses are recovered (then they rejoin)
    const westDone = g.tasks.glasses.done;
    const dspots = westDone
      ? [[960, 2085], [1032, 2095], [1000, 2110], [1046, 2074]]
      : [[960, 2085], [1032, 2095], [742, 2002], [786, 1984]];
    d4Ducks().forEach((d, i) => {
      d.active = true; d.x = dspots[i][0]; d.y = dspots[i][1];
      d.westSettler = !westDone && i >= 2;
      d.feedIdx = i;   // its place in the crumb queue, should one form
      d.scatterT = 0;
      d.dir = i % 2 ? 1 : -1; d.tx = d.x; d.ty = d.y; d.wanderT = 0; d.quackT = 1 + i;
    });

    // THE GOOSE, on its south-shore patrol — unless it has a ball to stand on
    const goose = NPCS.gooseD4;
    goose.active = true; goose.state = "patrol"; goose.menacing = true; goose.honking = false;
    goose.x = D4POS.goose[0]; goose.y = D4POS.goose[1]; goose.dir = 1;
    goose.honkT = 0; goose.patT = 0; goose.tx = D4POS.goose[0]; goose.nodded = g.tasks.goose2.done;
    if (d4Claiming(g)) {
      goose.x = D4POS.claim[0]; goose.y = D4POS.claim[1] - 8; goose.dir = -1;
    }
  },
  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // ---- gopark: you crossed into the park. that's the whole task. ----
    if (!g.tasks.gopark.done && World.parkGateOpen && C.y > 1430) {
      g.completeTask("gopark");
      g.banner("into the park. so much grass. so many smells. bliss.");
      D4.zoomHintT = 3.8;   // the zoomies nudge, once the banner's had its moment
    }
    if (D4.zoomHintT > 0) {
      D4.zoomHintT -= dt;
      if (D4.zoomHintT <= 0)
        g.banner(g.isTouch
          ? "psst — all this meadow? push the stick to its edge for zoomies."
          : "psst — all this meadow? hold <b>Shift</b> for zoomies.");
    }

    // ---- fetch: the kid lobs the ball into the meadow ×3; you bring it back ----
    // (waits for gopark so the first throw doesn't happen while Charlie's still
    // in the garden watching the title card)
    if (!g.tasks.fetch.done && g.tasks.gopark.done) {
      const kid = NPCS.kid;
      const ball = g.items.find((i) => i.kind === "ball");
      if (ball) {
        if (D4.throwState === "idle" && !ball.held) {
          D4.throwT -= dt;
          if (D4.throwT <= 0) {
            D4.throwState = "flying";
            D4.throwTarget = [1240 + Math.random() * 320, 2280 + Math.random() * 280];
            kid.dir = 1;
            say(kid, ["fetch! go on!", "again! good girl!", "last one — go!"][D4.fetchCount] || "fetch!", 1.8);
            if (AudioKit.poke) AudioKit.poke(0.4);
          }
        } else if (D4.throwState === "flying" && !ball.held) {
          const [tx, ty] = D4.throwTarget;
          const dx = tx - ball.x, dy = ty - ball.y, d = Math.hypot(dx, dy);
          if (d > 8) { ball.x += (dx / d) * 620 * dt; ball.y += (dy / d) * 620 * dt; }
          else { D4.throwState = "waiting"; }
        }
        // brought back to the kid (works whether caught mid-air or on the ground)
        if (D4.throwState !== "idle" && C.carrying === "ball" &&
            Math.hypot(C.x - kid.x, C.y - kid.y) < 120) {
          g.takeCarried();
          D4.fetchCount++;
          g.spawnHearts(kid.x, kid.y - 70, 3);
          if (D4.fetchCount >= 3) {
            kid.happy = true;
            say(kid, "you're the BEST at fetch", 2.4, true);
            if (AudioKit.hearts) AudioKit.hearts();
            g.completeTask("fetch");
            g.banner("fetch: completed. three times. the rules were honoured.");
          } else {
            D4.throwState = "idle"; D4.throwT = 0.7;
            g.dropItem("ball", kid.x, kid.y + 8);   // fresh ball, ready to throw
          }
        }
      }
    }

    // ---- wade: stand in the shallows a couple of seconds ----
    if (!g.tasks.wade.done) {
      if (g.wading) {
        D4.wadeT += dt;
        if (D4.wadeT >= 2) {
          g.completeTask("wade");
          if (AudioKit.splash) AudioKit.splash();
          g.spawnHearts(C.x, C.y - 50, 4);
          g.banner("water: tested. verdict — wet. a thorough, professional inspection.");
        }
      } else {
        D4.wadeT = Math.max(0, D4.wadeT - dt * 0.5);
      }
    }

    // ---- shake: everyone can see the soaked dog coming. everyone objects. ----
    // (the panic line fires outside the 130px splash radius, so the player
    //  hears the warning, keeps walking, and learns exactly what happens next)
    D4.warnT = Math.max(0, D4.warnT - dt);
    if (!g.tasks.shake.done && C.wet > 0.5 && !g.wading && D4.warnT <= 0) {
      for (const key of ["man", "lady", "kid", "oldMan", "picnicA"]) {
        const n = NPCS[key];
        if (!n || n.active === false) continue;
        const d = Math.hypot(n.x - C.x, n.y - C.y);
        if (d < 260 && d > 140) {
          say(n, ["oh no. you stay RIGHT there, wet dog.",
                  "don't you dare. don't you DARE—",
                  "she's soaked. nobody move."][Math.floor(Math.random() * 3)], 2.2);
          D4.warnT = 5;
          break;
        }
      }
    }

    // ---- glasses: the old man frets; the trail leads into duck territory ----
    if (!g.tasks.glasses.done && C.carrying !== "glassesItem") {
      D4.omFretT -= dt;
      if (D4.omFretT <= 0 && near(D4POS.oldMan[0], D4POS.oldMan[1], 280)) {
        D4.omFretT = 8 + Math.random() * 4;
        const frets = ["came to watch the ducks. can't see a blessed thing.",
                       "dropped them by the water somewhere. hopeless.",
                       "…is that a dog or a large brown duck? see, this is the problem."];
        // once the toll is live, his bread joins the rotation — the pointer
        // from "the goose wants bread" to "help HIM first" must exist somewhere
        if (d4Claiming(g)) frets.push("brought the GOOD bread for the ducks, too. can't see a blessed thing.");
        say(NPCS.oldMan, frets[Math.floor(Math.random() * frets.length)], 3);
      }
    }

    // …carried back, dripping. he puts them on. first thing he sees: you.
    if (!g.tasks.glasses.done && C.carrying === "glassesItem" &&
        near(D4POS.oldMan[0], D4POS.oldMan[1], 110)) {
      g.takeCarried();
      say(NPCS.oldMan, "my glasses! …oh. OH. well aren't YOU a handsome thing.", 3.4, true);
      if (AudioKit.hearts) AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 60, 6);
      g.completeTask("glasses");
      g.banner("glasses: recovered from duck territory. he can see the ducks now. and you.");
    }

    // ================= the goose toll =================
    const goose = NPCS.gooseD4;

    // the kid savours the hat-trick, THEN overcooks the victory throw (the beat
    // lets "you're the BEST at fetch" get read before "and the BIG one—!")
    if (D4.victoryLineT > 0) {
      D4.victoryLineT -= dt;
      if (D4.victoryLineT <= 0) {
        say(NPCS.kid, "and the BIG one—!", 2);
        // exactly one ball may fly: a stray loose one (debug day-jumps can
        // leave the items-array ball unconsumed) is the one that gets thrown
        const stray = g.items.find((i) => i.kind === "ball" && !i.held);
        if (stray) g.removeItem(stray);
        g.dropItem("ball", NPCS.kid.x + 10, NPCS.kid.y + 12);
        D4.victoryFly = true;
        if (AudioKit.poke) AudioKit.poke(0.4);
      }
    }
    if (D4.victoryFly) {
      const ball = g.items.find((i) => i.kind === "ball" && !i.held);
      if (!ball) D4.victoryFly = false;   // snatched mid-air — the bounce below sorts it out
      else {
        const [tx, ty] = D4POS.claim;
        const dx = tx - ball.x, dy = ty - ball.y, dd = Math.hypot(dx, dy);
        if (dd > 8) { ball.x += (dx / dd) * 620 * dt; ball.y += (dy / dd) * 620 * dt; }
        else { ball.x = tx; ball.y = ty; D4.victoryFly = false; }
      }
    }

    // the claimed ball must never strand the chain: rebuilt at the goose's feet
    // whenever it's missing (mirrors onEnter — quits, drops, all of it)
    if (g.tasks.fetch.done && !g.tasks.ballback.done && !D4.victoryFly && D4.victoryLineT <= 0 &&
        !g.items.some((i) => i.kind === "ball") && C.carrying !== "ball")
      g.dropItem("ball", D4POS.claim[0], D4POS.claim[1]);

    if (d4Claiming(g)) {
      // the moment it PLANTS on the ball, everyone is told whose ball it is now
      if (!D4.saidClaim && !D4.victoryFly && D4.victoryLineT <= 0) {
        const ball = g.items.find((i) => i.kind === "ball" && !i.held);
        if (ball && Math.hypot(goose.x - ball.x, goose.y - (ball.y - 8)) < 26) {
          D4.saidClaim = true;
          if (AudioKit.HONK) AudioKit.HONK();
          say(goose, "HONK.", 1.6, true);
          g.banner("the goose has claimed the ball. of course it has.");
        }
      }
      // the kid, dispossessed, keeps the situation report coming
      D4.kidTollFretT -= dt;
      if (D4.kidTollFretT <= 0 && near(D4POS.kid[0], D4POS.kid[1], 260)) {
        D4.kidTollFretT = 9 + Math.random() * 3;
        say(NPCS.kid, ["the goose is STANDING on it. geese don't even LIKE fetch.",
                       "I'm not getting it. it knows my FACE."][Math.floor(Math.random() * 2)], 2.8);
      }
      // paying the toll: bread, delivered to goose customs in person
      if (C.carrying === "breadstick" && Math.hypot(C.x - goose.x, C.y - goose.y) < 110) {
        g.takeCarried();
        say(goose, "…acceptable.", 2.8, true);
        goose.tx = 560;   // it waddles off the ball with tremendous dignity
        if (AudioKit.hearts) AudioKit.hearts();
        g.spawnHearts(goose.x, goose.y - 60, 4);
        g.completeTask("goosetoll");
        g.banner("toll paid. the ball is released. the goose will deny this arrangement existed.");
      }
    }

    // the GOOD bread: exists only while there's a toll to pay and he can see.
    // (glasses-first, fetch-first — any order lands here the same)
    if (d4BreadArmed(g)) {
      if (!g.items.some((i) => i.kind === "breadstick") && C.carrying !== "breadstick") {
        g.dropItem("breadstick", D4POS.breadSpot[0], D4POS.breadSpot[1]);
        say(NPCS.oldMan, "now then. ducks. I brought the GOOD bread.", 3);
      }
      D4.feedScatterT = Math.max(0, D4.feedScatterT - dt);
      // crumbs for the queue, while the bread is still his
      if (D4.feedScatterT <= 0 &&
          g.itemAt("breadstick", D4POS.breadSpot[0], D4POS.breadSpot[1], 60)) {
        D4.crumbT -= dt;
        if (D4.crumbT <= 0) {
          D4.crumbT = 2.6 + Math.random() * 1.5;
          g.spawnHearts(548 + Math.random() * 50, 2058 + Math.random() * 24, 1, "·");
          if (Math.random() < 0.4 && AudioKit.quack) AudioKit.quack();
        }
      }
      // the bridge for players who fixed his glasses long ago: he TELLS you
      D4.omBreadChatT -= dt;
      if (D4.omBreadChatT <= 0 && near(D4POS.oldMan[0], D4POS.oldMan[1], 280)) {
        D4.omBreadChatT = 10 + Math.random() * 4;
        say(NPCS.oldMan, ["brought the GOOD bread. they're queuing. look at them queue.",
                          "one slice each. they KNOW the rules."][Math.floor(Math.random() * 2)], 3);
      }
    }

    // the ball, home at last — from goose custody, no less
    if (g.tasks.goosetoll.done && !g.tasks.ballback.done && C.carrying === "ball" &&
        Math.hypot(C.x - NPCS.kid.x, C.y - NPCS.kid.y) < 120) {
      g.takeCarried();
      say(NPCS.kid, "you argued with the GOOSE?! for ME?!", 3, true);
      if (AudioKit.hearts) AudioKit.hearts();
      g.spawnHearts(NPCS.kid.x, NPCS.kid.y - 80, 8);
      g.completeTask("ballback");
      g.banner("ball recovered from goose custody. the kid will tell this story for YEARS.");
    }
    // ================= end goose toll =================
  },
  onBark(g) {
    const C = g.charlie;

    // a woof near the sleeping picnicker evicts his tenant (the squirrel's
    // castle has one weakness: it snores). he's up ~2s, then back to it.
    const sq = NPCS.squirrel;
    if (sq.stage === "hiding" &&
        Math.hypot(C.x - NPCS.picnicB.x, C.y - NPCS.picnicB.y) < 200) {
      const pb = NPCS.picnicB;
      pb.awakeT = 2.2; pb.armsUp = true;
      say(pb, "WUH— SQUIRREL?!", 2.2, true);
      sq.stage = "toOak";
      say(sq, "!!", 1);
      if (AudioKit.startle) AudioKit.startle();
    }

    // sausage: a woof from the FAR side turns the awake picnicker's head for a
    // few seconds. that's your window. (too close and they never look away.)
    if (!g.tasks.sausage.done) {
      const pa = NPCS.picnicA;
      if (Math.hypot(C.x - pa.x, C.y - pa.y) > 120) {
        pa.distractT = 3;
        pa.lookX = C.x;
        say(pa, "hm? what was that?", 1.8);
      }
    }

    // the crumb queue is waterproof, not SOUNDPROOF: a woof scatters the
    // audience, and for a few seconds the bread has no one to be for
    if (d4BreadArmed(g) && D4.feedScatterT <= 0) {
      const heard = d4Ducks().some((d) => d.active && Math.hypot(C.x - d.x, C.y - d.y) < 220);
      if (heard) {
        D4.feedScatterT = 8;
        for (const d of d4Ducks()) {
          d.tx = 960 + Math.random() * 90; d.ty = 2075 + Math.random() * 50;
          d.wanderT = 2 + Math.random();
        }
        if (AudioKit.quack) AudioKit.quack();
        say(NPCS.oldMan, "oh— OFF you go, then.", 2.2);
      }
    }
  },

  onGrab(g, kind) {
    // the claimed ball: the goose is ON it, and grabs bounce until the toll is
    // paid — UNCONDITIONALLY. (a mid-air snatch of the victory throw must land
    // the ball right back under goose custody, or the whole chain strands.)
    if (kind === "ball" && d4Claiming(g)) {
      const goose = NPCS.gooseD4;
      g.takeCarried();
      g.dropItem("ball", D4POS.claim[0], D4POS.claim[1]);
      D4.victoryFly = false;
      if (!goose.nodded) {
        if (AudioKit.HONK) AudioKit.HONK();
        say(goose, "HONK.", 1.6, true);
        if (!D4.saidNodBounce) {
          D4.saidNodBounce = true;
          g.banner("it is standing ON the ball. it does not rate you. hold your ground — earn the NOD.");
        }
      } else {
        say(goose, "…the ball stays. (bread would settle it. tolls are tolls.)", 3.2, true);
        if (AudioKit.poke) AudioKit.poke(0.5);
        if (!D4.saidTollBounce) {
          D4.saidTollBounce = true;
          g.banner("a toll, then. somewhere in this park is a man who came to feed the ducks.");
        }
      }
      return;
    }

    // the GOOD bread: for the ducks while the ducks are there to want it —
    // and honestly yours once he's handed it over (no re-bouncing a gift)
    if (kind === "breadstick" && !g.tasks.goosetoll.done && !D4.breadWon) {
      if (D4.feedScatterT > 0) {
        D4.breadWon = true;
        say(NPCS.oldMan, "…well. SOMEONE should have it. don't tell them.", 3);
        g.spawnHearts(g.charlie.x, g.charlie.y - 55, 3);
      } else {
        g.takeCarried();
        g.dropItem("breadstick", D4POS.breadSpot[0], D4POS.breadSpot[1]);
        say(NPCS.oldMan, "ah-ah. that's for the DUCKS, love.", 2.6);
        if (AudioKit.poke) AudioKit.poke(0.5);
        if (!D4.saidBreadBounce) {
          D4.saidBreadBounce = true;
          g.banner("no bread while the ducks are queuing for it. the queue is waterproof. it is not, however, SOUNDPROOF.");
        }
      }
      return;
    }

    if (kind !== "sausage") return;
    const pa = NPCS.picnicA;
    if (pa.distractT > 0) {
      // they're looking the other way — clean getaway
      say(pa, "…my sausage? MY sausage—", 2, true);
      if (AudioKit.munch) AudioKit.munch();
      g.spawnHearts(g.charlie.x, g.charlie.y - 60, 5);
      g.completeTask("sausage");
      g.banner("the picnic sausage: acquired. via cunning. and a decoy woof.");
    } else {
      // caught red-pawed — tut, and the sausage goes back on the blanket
      say(pa, "oi! that's OURS, madam.", 2.2, true);
      if (AudioKit.poke) AudioKit.poke(0.5);
      g.takeCarried();
      g.dropItem("sausage", D4POS.sausage[0], D4POS.sausage[1]);
    }
  },

  // wet from the pond, then shaking off next to someone: that IS the task.
  onShake(g, npc) {
    if (!g.tasks.shake.done) {
      g.completeTask("shake");
      g.spawnHearts(npc.x, npc.y - 60, 4);
      g.banner("shook dry. entirely by accident. they'll dry off. eventually.");
    } else {
      g.spawnHearts(npc.x, npc.y - 60, 3);
    }
  },

  onTaskDone(g, id) {
    // the hat-trick lands, the kid gets cocky, and the day's real trouble
    // starts 1.8 seconds later (long enough to read the fetch celebration)
    if (id === "fetch" && !g.tasks.goosetoll.done) D4.victoryLineT = 1.8;
  },

  courage: {
    // ducks: stand on the north bank and be brave while they bob and judge you.
    // (centres are 1000px+ from the goose, so the two zones never overlap.)
    ducks: {
      label: "the ducks are RIGHT THERE. be brave…",
      active: (g) => !g.tasks.ducks.done &&
        Math.hypot(g.charlie.x - D4POS.duckShore[0], g.charlie.y - D4POS.duckShore[1]) < 150,
      inside: (g) => Math.hypot(g.charlie.x - D4POS.duckShore[0], g.charlie.y - D4POS.duckShore[1]) < 130,
      rate: 1 / 4,
      onDone: (g) => {
        for (const d of d4Ducks()) if (AudioKit.quack) AudioKit.quack();
        g.completeTask("ducks");
        say(NPCS.oldMan, "they're only ducks, love.", 2.4);
        g.banner("you were brave about the ducks. they remain unimpressed.");
      },
    },

    // goose2: hold your ground while the horrible goose HONKs directly at you.
    // it eventually gives a tiny, grudging nod. one professional to another.
    goose2: {
      label: "hold your ground. do not blink first…",
      active: (g) => !g.tasks.goose2.done &&
        NPCS.gooseD4.active &&
        Math.hypot(g.charlie.x - NPCS.gooseD4.x, g.charlie.y - NPCS.gooseD4.y) < 175,
      inside: (g) => Math.hypot(g.charlie.x - NPCS.gooseD4.x, g.charlie.y - NPCS.gooseD4.y) < 150,
      rate: 1 / 4,
      onDone: (g) => {
        const goose = NPCS.gooseD4;
        goose.nodded = true; goose.honking = false; goose.menacing = false;
        say(goose, "…hm. one professional to another.", 3.4, true);
        if (AudioKit.hearts) AudioKit.hearts();
        g.completeTask("goose2");
        g.banner("the goose nodded. you have earned the goose's respect. terrifying.");
      },
    },
  },

  scents: [
    // the old man's glasses: a trail from his bench along the bank to the
    // west shallows, where the ducks have set up home on top of them
    {
      id: "glasses",
      activeWhen: (g) => !g.tasks.glasses.done && g.charlie.carrying !== "glassesItem",
      points: [[520, 2085], [585, 2060], [650, 2032], [712, 2008], [748, 1994]],
    },
  ],
});

// ---- day-4 NPCs, created up front (inert / off-screen until the day begins) ----
// all default to active:false, so they draw & think only once onEnter wakes them.

// the old man on the pond bench — squinting until his glasses come home
addNPC("oldMan", { chapter: 4,   active: false, bubbleY: 118,
  spec: { shirt: "#7f8a72", pants: "#5a5148", hair: "#cfc7bd", elderly: true },
});

// the awake picnicker: guards the sausage, but a far-off woof turns their head
addNPC("picnicA", { chapter: 4,
  active: false, bubbleY: 112, distractT: 0, lookX: 0,
  spec: { shirt: "#c98a5a", pants: "#5a6a7a", hair: "#4a3a28" },
  update: (dt, t, g) => {
    const n = NPCS.picnicA, C = g.charlie;
    if (G.chapter !== 4) return;
    if (n.distractT > 0) { n.distractT -= dt; n.dir = n.lookX > n.x ? 1 : -1; }
    else if (Math.hypot(C.x - n.x, C.y - n.y) < 240) { n.dir = C.x > n.x ? 1 : -1; }
  },
});

// the snoozing picnicker: does absolutely nothing, gloriously — unless a
// certain woof evicts a certain tenant, at which point he does ONE thing
addNPC("picnicB", { chapter: 4,
  active: false, bubbleY: 108, snoreT: 2, awakeT: 0, armsUp: false,
  spec: { shirt: "#8a7ab0", pants: "#6a5c4a", hairStyle: "bun", hair: "#5a4230" },
  update: (dt, t, g) => {
    const n = NPCS.picnicB;
    if (G.chapter !== 4) return;
    if (n.awakeT > 0) {
      n.awakeT -= dt;
      if (n.awakeT <= 0) {
        n.armsUp = false; n.snoreT = 5;
        say(n, "…as I was saying. zzz.", 2.4);
      }
      return;
    }
    n.snoreT -= dt;
    if (n.snoreT <= 0) { n.snoreT = 4 + Math.random() * 3; say(n, "zzz…", 2.2); if (AudioKit.snore) AudioKit.snore(); }
  },
});

// the squirrel: bolts for cover the instant Charlie gets close — and today's
// cover of choice is the sleeping picnicker. it circles him like furniture.
// looming can't win (it just switches sides); a woof near the sleeper can.
addNPC("squirrel", { chapter: 4,
  active: false, kind: "squirrel", bubbleY: 44, atOak: false, spooked: false, bounding: false,
  stage: "idle", hideSide: 1, swapCd: 0, hideLineSaid: false,
  update: (dt, t, g) => {
    const n = NPCS.squirrel, C = g.charlie, pb = NPCS.picnicB;
    if (G.chapter !== 4 || n.atOak) { if (n.atOak) n.bounding = false; return; }
    const dC = Math.hypot(C.x - n.x, C.y - n.y);
    if (n.stage === "idle") {
      n.bounding = false;
      if (dC < 150) { n.stage = "toBlanket"; n.spooked = true; say(n, "!!", 1); }
    } else if (n.stage === "toBlanket") {
      n.bounding = true;
      const side = C.x > pb.x ? -1 : 1;   // whichever side of the sleeper is away
      if (stepToward(n, pb.x + side * 30, pb.y + 8, 320, dt) < 10) {
        n.stage = "hiding"; n.hideSide = side; n.swapCd = 0;
        say(n, "(you can't see me.)", 2);
        if (!n.hideLineSaid) {
          n.hideLineSaid = true;
          say(NPCS.picnicA, "…it's hiding behind him. the CHEEK.", 2.6);
        }
      }
    } else if (n.stage === "hiding") {
      n.bounding = false;
      n.swapCd = Math.max(0, n.swapCd - dt);
      const away = C.x > pb.x ? -1 : 1;
      // a looming dog just makes it orbit the sleeping man (0.7s hysteresis —
      // standing dead-centre over him mustn't strobe the sides every frame)
      if (away !== n.hideSide && n.swapCd <= 0 && dC < 90) {
        n.hideSide = away; n.swapCd = 0.7;
        say(n, "chk!", 0.8);
        if (!D4.loomHinted) {
          D4.loomHinted = true;
          g.banner("looming won't work. something LOUDER might.");
        }
      }
      stepToward(n, pb.x + n.hideSide * 30, pb.y + 8, 260, dt);
      n.dir = C.x > n.x ? 1 : -1;
    } else if (n.stage === "toOak") {
      n.bounding = true;
      const d = stepToward(n, D4POS.oak[0], D4POS.oak[1] + 20, 320, dt);
      if (d < 40) {
        n.atOak = true; n.bounding = false; n.x = D4POS.oak[0]; n.y = D4POS.oak[1] + 20; n.dir = 1;
        say(n, "CHK-CHK-CHK!!", 2.6, true);
        if (!g.tasks.squirrel.done) {
          g.completeTask("squirrel");
          g.spawnHearts(n.x, n.y - 40, 3);
          g.banner("the squirrel is safely up its tree. it is livid. you're welcome.");
        }
      }
    }
  },
});

// the four ducks — drift on the water, quack when Charlie's about. two of them
// squat the west shallows (on the glasses) until a wading dog says otherwise.
function d4DuckUpdate(n, dt, g) {
  if (G.chapter !== 4) return;
  n.swimming = true;
  const squatting = n.westSettler && !g.tasks.glasses.done;
  // the crumb queue: bread's out and this duck holds its place at the line
  // (needs glasses done, so it can never fight the west squat — exclusive)
  const feeding = !squatting && d4BreadArmed(g);
  // a soggy inspector closing in: paddle off east, with feeling
  if (squatting && (n.scatterT || 0) <= 0 && g.wading &&
      Math.hypot(g.charlie.x - n.x, g.charlie.y - n.y) < 130) {
    n.scatterT = 3;
    n.tx = 980 + Math.random() * 70; n.ty = 2080 + Math.random() * 40;
    if (AudioKit.quack) AudioKit.quack();
  }
  n.scatterT = Math.max(0, (n.scatterT || 0) - dt);
  n.wanderT = (n.wanderT || 0) - dt;
  if (feeding && D4.feedScatterT <= 0) {
    const [fx, fy] = D4POS.feedSpots[n.feedIdx || 0];
    n.tx = fx; n.ty = fy;
  } else if (n.wanderT <= 0 && n.scatterT <= 0) {
    n.wanderT = 2 + Math.random() * 3;
    if (squatting) { n.tx = 738 + Math.random() * 55; n.ty = 1988 + Math.random() * 24; }
    else { n.tx = 960 + Math.random() * 90; n.ty = 2070 + Math.random() * 60; }
  }
  const sp = n.scatterT > 0 ? 90 : feeding ? (D4.feedScatterT > 0 ? 90 : 44) : 14;
  stepToward(n, n.tx != null ? n.tx : n.x, n.ty != null ? n.ty : n.y, sp, dt);
  n.quackT = (n.quackT || 0) - dt;
  if (n.quackT <= 0) {
    n.quackT = 3 + Math.random() * 4;
    if (Math.hypot(g.charlie.x - n.x, g.charlie.y - n.y) < 520 && AudioKit.quack) AudioKit.quack();
  }
}
addNPC("duck1", { chapter: 4, active: false, kind: "duck", swimming: true, bubbleY: 40, update: (dt, t, g) => d4DuckUpdate(NPCS.duck1, dt, g) });
addNPC("duck2", { chapter: 4, active: false, kind: "duck", swimming: true, bubbleY: 40, update: (dt, t, g) => d4DuckUpdate(NPCS.duck2, dt, g) });
addNPC("duck3", { chapter: 4, active: false, kind: "duck", swimming: true, bubbleY: 40, update: (dt, t, g) => d4DuckUpdate(NPCS.duck3, dt, g) });
addNPC("duck4", { chapter: 4, active: false, kind: "duck", swimming: true, bubbleY: 40, update: (dt, t, g) => d4DuckUpdate(NPCS.duck4, dt, g) });

// THE GOOSE — south-shore patrol, HONKs when Charlie's close, nods once bested
function d4goosePatrol(n, dt) {
  n.patT = (n.patT || 0) - dt;
  if (n.patT <= 0) { n.patT = 2 + Math.random() * 2.5; n.tx = 580 + Math.random() * 90; }
  stepToward(n, n.tx != null ? n.tx : D4POS.goose[0], D4POS.goose[1], 24, dt);
}
addNPC("gooseD4", { chapter: 4,
  active: false, kind: "goose", bubbleY: 70, state: "patrol",
  menacing: true, honking: false, nodded: false, honkT: 0, patT: 0,
  update: (dt, t, g) => {
    const n = NPCS.gooseD4, C = g.charlie;
    if (G.chapter !== 4) return;

    // the claim: while the toll's unpaid it stands ON the ball, wherever the
    // ball lies. a nod bought civility, not charity — it plants either way.
    if (d4Claiming(g) && !D4.victoryFly && D4.victoryLineT <= 0) {
      const ball = g.items.find((i) => i.kind === "ball" && !i.held);
      const bx = ball ? ball.x : D4POS.claim[0];
      const by = (ball ? ball.y : D4POS.claim[1]) - 8;
      stepToward(n, bx, by, 90, dt);
      n.dir = C.x > n.x ? 1 : -1;
      if (n.nodded) { n.menacing = false; n.honking = false; return; }
      n.menacing = true;
      const dC = Math.hypot(C.x - n.x, C.y - n.y);
      if (dC < 220) {
        n.honkT -= dt; n.honking = n.honkT > -0.4;
        if (n.honkT <= 0) { n.honkT = 1.4 + Math.random(); if (AudioKit.HONK) AudioKit.HONK(); }
      } else n.honking = false;
      return;
    }

    if (n.nodded) { n.menacing = false; n.honking = false; d4goosePatrol(n, dt); return; }
    n.menacing = true;
    const dC = Math.hypot(C.x - n.x, C.y - n.y);
    if (dC < 220) {
      n.dir = C.x > n.x ? 1 : -1;
      n.honkT -= dt; n.honking = n.honkT > -0.4;
      if (n.honkT <= 0) { n.honkT = 1.4 + Math.random(); if (AudioKit.HONK) AudioKit.HONK(); }
    } else { n.honking = false; d4goosePatrol(n, dt); }
  },
});
