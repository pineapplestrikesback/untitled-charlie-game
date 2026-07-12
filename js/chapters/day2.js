// DAY TWO — the street. The gate is open. There is ice cream out there.
// (Ported from the old Act II, enriched: a bench granny, a lucky coin, a mail
//  van that had it coming, and one small human who needs walking home.)
// govet has MOVED to Day 3, where it belongs.

// ---- day-2 transient state (reset in onEnter, rebuilt from what's done) ----
const D2 = {
  vanBarks: 0,      // barks landed on the mail van (0..3)
  grannyStage: 0,   // 0 not greeted · 1 pigeon trouble · 2 biscuit ceremony · 3 done
  pigeonShoos: 0,   // times the bench pigeon has been seen off (2 settles it)
  pigeonT: 0,       // swoop-return countdown
  fretT: 0,         // granny's fretting cadence while the pigeon pecks
  biscuitT: 0,      // game-time since peace broke out (paces the ceremony)
  invited: false,   // she's offered the half (only then can it be eaten)
  kidFretT: 3,      // the kid's ball-under-the-van moping cadence
  yapLineT: 0,      // the frozen kid's complaints, paced
  ambushBanner: false,  // the one-time "escort has stalled" nudge
  vanBallBanner: false, // the one-time "it's under the van" explainer
  scoopBanner: false,   // the one-time "repeat offender" pointer at the granny
};

const D2_VAN_BALL = [1500, 668];   // the ball, wedged under the mail van

const D2_PECK = { x: 1668, y: 948 };   // the biscuit end of the bench (pigeon target)

const D2_BENCH = { x: 1620, y: 960 };   // the street bench (granny sits, coin lurks)
const D2_DOOR  = { x: 1760, y: 540 };   // the kid's front step, north sidewalk

// a cheerful little post van, parked and asking for it
function d2drawVan(ctx, n, t) {
  if (G.chapter !== 2 || n.active === false) return;
  const jitter = n.state === "drive" ? Math.sin(t * 34) * 0.7 : 0;
  ctx.save();
  ctx.translate(n.x, n.y + jitter);
  // shadow
  ctx.fillStyle = "rgba(60,50,40,0.16)";
  ell(ctx, 4, 6, 68, 12); ctx.fill();
  // body + cream roof
  ctx.fillStyle = "#eadfce";
  rr(ctx, -62, -58, 124, 60, 11); ctx.fill();
  ctx.fillStyle = "#f4ecdd";
  rr(ctx, -50, -64, 84, 16, 8); ctx.fill();
  // a jaunty red livery stripe
  ctx.fillStyle = "#c25b4e";
  rr(ctx, -62, -28, 124, 12, 3); ctx.fill();
  // windows (cab to the right — it's pointed east, ready to flee)
  ctx.fillStyle = "#bfe0e8";
  rr(ctx, 22, -50, 32, 20, 4); ctx.fill();
  rr(ctx, -48, -48, 28, 18, 4); ctx.fill();
  // little envelope emblem on the flank
  ctx.fillStyle = "#f4ecdd";
  rr(ctx, -20, -46, 24, 16, 2); ctx.fill();
  ctx.strokeStyle = "#c25b4e"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-20, -46); ctx.lineTo(-8, -36); ctx.lineTo(4, -46); ctx.stroke();
  // wheels
  ctx.fillStyle = "#3a332b";
  ell(ctx, -34, 2, 13, 13); ctx.fill();
  ell(ctx, 40, 2, 13, 13); ctx.fill();
  ctx.fillStyle = "#7a6f62";
  ell(ctx, -34, 2, 5, 5); ctx.fill();
  ell(ctx, 40, 2, 5, 5); ctx.fill();
  ctx.restore();
}

function d2vanUpdate(n, dt, t, g) {
  if (G.chapter !== 2 || n.active === false) return;
  if (n.state === "drive") {
    n.x += 250 * dt;
    if (n.x > 2700) { n.active = false; n.state = "gone"; }
  }
}

Chapters.register({
  id: 2,
  title: "DAY TWO",
  subtitle: "the street",
  todoTitle: "to do (on the street)",
  ambience: { light: "noon", weather: null, mood: "street" },

  tasks: [
    ["ball",     "return the kid's ball (currently under public property)"],
    ["granny",   "sit with the bench granny (mind her biscuit)"],
    ["coin",     "find the vendor's lucky coin (it rolled. coins roll.)"],
    ["mailvan",  "bark at the mail van (it deserves it)"],
    ["walkkid",  "walk the kid home like a professional"],
    ["tinydog2", "see off the tiny dog. again."],
    ["icecream", "acquire an ice cream (you've earned it)"],
  ],

  items: [
    ["ball",      D2_VAN_BALL[0], D2_VAN_BALL[1], "ball"],   // it rolled. under the van.
    ["coin",      1690, 1016, "coin"],   // rolled under the bench, glinting
    ["grannyPet", 1600, 945,  "granny"], // invisible nuzzle target — grab = a hello
  ],

  intro: [],
  // the man re-reads the letter; the word "vet" lands, and Charlie's ears drop
  outro: [
    { do: (g) => {
        const m = NPCS.man;
        m.x = g.charlie.x + 72; m.y = g.charlie.y; m.dir = -1;
        m.state = "readLetter"; m.timer2 = 0; m.saidVet = false;
    } },
    { wait: 1.7 },   // "the vet. tomorrow." fires from the readLetter state machine
    { do: (g) => {
        g.charlie.fear = 0.85;              // a brief, decaying fear pulse — ears down
        if (AudioKit.whine) AudioKit.whine();
    } },
    { wait: 1.3 },
  ],

  // dotted trails: down to the lucky coin, and along the kerb to the trapped ball
  scents: [
    {
      id: "coin2",
      activeWhen: (g) => !g.tasks.coin.done && g.charlie.carrying !== "coin",
      points: [[1884, 764], [1812, 858], [1742, 952], [1702, 1006]],
    },
    {
      id: "ball2",
      activeWhen: (g) => !g.tasks.ball.done && g.charlie.carrying !== "ball",
      points: [[1668, 942], [1612, 852], [1560, 768], [1516, 700]],
    },
  ],

  onEnter(g, restored) {
    // yesterday's garden is done; the gate swings open onto the street
    World.gateOpen = true;

    // keep the vacuum asleep and the tiny dog on the street (they carry over
    // on a forward run; this rebuilds them after a restore reload)
    const v = NPCS.vacuum;
    v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;

    const td = NPCS.tinydog;
    if (g.tasks.tinydog2.done) { td.state = "home"; td.x = 1590; td.y = 260; td.fled1 = true; td.fled2 = true; }
    else { td.state = "street"; td.x = 1870; td.y = 690; td.fled1 = true; }

    // ---- the kid: at their spot, or already walked home ----
    const kid = NPCS.kid;
    kid.happy = g.tasks.ball.done;
    if (g.tasks.walkkid.done) { kid.x = D2_DOOR.x; kid.y = D2_DOOR.y; kid.dir = -1; }
    else { kid.x = 1720; kid.y = 1010; kid.dir = -1; }

    // ---- the bench granny: always on her bench, delighted to be visited ----
    const gr = NPCS.grannyBench;
    gr.active = true; gr.x = D2_BENCH.x; gr.y = D2_BENCH.y - 2; gr.dir = 1;

    // her biscuit saga, rebuilt from the task: done → all quiet, pigeon long gone
    D2.grannyStage = g.tasks.granny.done ? 3 : 0;
    D2.pigeonShoos = 0; D2.pigeonT = 0; D2.fretT = 0;
    D2.biscuitT = 0; D2.invited = false;
    const bp = NPCS.benchPigeon;
    bp.active = false; bp.state = "off"; bp.x = D2_PECK.x + 260; bp.y = D2_PECK.y - 320;

    // ---- the mail van: parked and insolent, or long since fled east ----
    const van = NPCS.mailvan;
    D2.vanBarks = g.tasks.mailvan.done ? 3 : 0;
    if (g.tasks.mailvan.done) { van.active = false; van.state = "gone"; }
    else { van.active = true; van.state = "idle"; van.x = 1500; van.y = 640; van.dir = 1; }

    // ambush bookkeeping: all transient. a save mid-ambush restores the dog to
    // its street post (above) and the escort simply meets it again.
    D2.kidFretT = 3; D2.yapLineT = 0; D2.ambushBanner = false; D2.vanBallBanner = false;
    D2.scoopBanner = false;

    // the vendor's scoop supply: day 5 and day 7 pin scoopsLeft to 0, so a
    // replayed day 2 would leave the icecream task unbarkable without this
    NPCS.vendor.scoopsLeft = g.tasks.icecream.done ? 0 : 1;
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // the kid's ball, triumphantly returned
    if (!g.tasks.ball.done && C.carrying === "ball" && near(NPCS.kid.x, NPCS.kid.y, 95)) {
      g.takeCarried();
      NPCS.kid.happy = true;
      say(NPCS.kid, "MY BALL!! good dog!!", 2.6, true);
      AudioKit.hearts();
      g.spawnHearts(NPCS.kid.x, NPCS.kid.y - 80, 7);
      g.completeTask("ball");
    }

    // the lucky coin, restored to a very relieved ice cream vendor
    if (!g.tasks.coin.done && C.carrying === "coin" && near(NPCS.vendor.x, NPCS.vendor.y, 100)) {
      g.takeCarried();
      say(NPCS.vendor, "my LUCKY COIN! oh, you clever thing", 2.8, true);
      AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 70, 6);
      g.completeTask("coin");
    }

    // the kid mopes about the trapped ball until the van's been dealt with
    if (!g.tasks.ball.done && NPCS.mailvan.active && NPCS.mailvan.state === "idle") {
      D2.kidFretT -= dt;
      if (D2.kidFretT <= 0 && near(NPCS.kid.x, NPCS.kid.y, 260)) {
        D2.kidFretT = 9 + Math.random() * 3;
        say(NPCS.kid, ["my ball went under the mail van…",
                       "the van just PARKED on it. rude."][Math.floor(Math.random() * 2)], 2.8);
      }
    }

    // walk the kid home: once the ball's back, they trail you to their door.
    // unless a certain tiny dog decides today is the day it CHOOSES VIOLENCE
    // (loudly, from a safe distance) — then the escort stalls until Charlie
    // removes the obstruction. the dog is driven here in "d2ambush"/"d2yap"
    // (states npcs.js doesn't know), so the legacy 110px street-flee can't
    // defuse the beat before it lands.
    if (g.tasks.ball.done && !g.tasks.walkkid.done) {
      const kid = NPCS.kid;
      const td = NPCS.tinydog;
      if (!g.tasks.tinydog2.done && td.state === "street" &&
          Math.hypot(td.x - kid.x, td.y - kid.y) < 420) {
        td.state = "d2ambush";
        say(td, "yip yip yip!!", 1.6);
        if (AudioKit.yip) AudioKit.yip();
      }
      let frozen = false;
      if (td.state === "d2ambush" || td.state === "d2yap") {
        const dKid = Math.hypot(td.x - kid.x, td.y - kid.y);
        if (td.state === "d2ambush") {
          stepToward(td, kid.x, kid.y, 190, dt);   // faster than the kid: no outrunning this
          td.walk += dt * 10;
          if (dKid < 160) td.state = "d2yap";
        } else {
          td.dir = kid.x > td.x ? 1 : -1;
        }
        frozen = td.state === "d2yap" && dKid < 200;
        // Charlie looming close is all it actually takes. it knows. it goes.
        if (Math.hypot(C.x - td.x, C.y - td.y) < 110) d2SeeOffAmbush(g);
      }
      if (frozen) {
        kid.dir = NPCS.tinydog.x > kid.x ? 1 : -1;
        D2.yapLineT -= dt;
        if (D2.yapLineT <= 0) {
          D2.yapLineT = 4 + Math.random() * 2;
          say(kid, ["it won't let me PAST—", "Charlieee. it's doing a menace."][Math.floor(Math.random() * 2)], 2.4);
        }
        if (!D2.ambushBanner) {
          D2.ambushBanner = true;
          g.banner("the escort has stalled. remove the yapping obstruction.");
        }
      } else if (Math.hypot(kid.x - C.x, kid.y - C.y) > 60) {
        stepToward(kid, C.x, C.y, 150, dt);
      }
      if (Math.hypot(kid.x - D2_DOOR.x, kid.y - D2_DOOR.y) < 85) {
        kid.x = D2_DOOR.x; kid.y = D2_DOOR.y; kid.dir = -1;
        say(kid, "this is me!! thanks Charlie!!", 3, true);
        AudioKit.hearts();
        g.spawnHearts(kid.x, kid.y - 90, 6);
        g.completeTask("walkkid");
      }
    }
    // an ambush with no escort left to ambush stands down to its street post
    if (g.tasks.walkkid.done &&
        (NPCS.tinydog.state === "d2ambush" || NPCS.tinydog.state === "d2yap"))
      NPCS.tinydog.state = "street";

    // ---- the granny's biscuit: a cheeky pigeon wants it; you disagree ----
    if (!g.tasks.granny.done && D2.grannyStage >= 1) {
      const bp = NPCS.benchPigeon;
      const gr = NPCS.grannyBench;
      if (D2.grannyStage === 1) {
        if (bp.state === "off") {
          D2.pigeonT -= dt;
          if (D2.pigeonT <= 0) {
            bp.active = true; bp.state = "swoop";
            bp.x = D2_PECK.x + 220 + Math.random() * 80; bp.y = D2_PECK.y - 300;
          }
        } else if (bp.state === "swoop") {
          if (stepToward(bp, D2_PECK.x, D2_PECK.y, 190, dt) < 6) { bp.state = "peck"; bp.pecking = true; }
        } else if (bp.state === "peck") {
          // pecking at her biscuit; she frets and shoos, weakly, at the BIRD
          D2.fretT -= dt;
          if (D2.fretT <= 0) {
            D2.fretT = 3.5 + Math.random() * 2;
            say(gr, ["oh— shoo— that's my biscuit—", "you rascal, that's not YOURS—"][Math.floor(Math.random() * 2)], 2.2);
          }
          // looming close works as well as a woof (day-1 pigeon rules apply)
          if (Math.hypot(C.x - bp.x, C.y - bp.y) < 90) d2ShooBenchPigeon(g);
        } else if (bp.state === "flee") {
          bp.x += bp.dir * 175 * dt; bp.y -= 150 * dt;
          if (bp.y < D2_PECK.y - 340) {
            bp.active = false;
            bp.state = D2.pigeonShoos >= 2 ? "gone" : "off";
            if (D2.pigeonShoos >= 2 && D2.grannyStage === 1) {
              // peace at the bench — the ceremony follows, one beat at a time
              D2.grannyStage = 2;
              D2.biscuitT = 0;
              say(gr, "there we are. peace at last.", 2.4);
            }
          }
        }
      } else if (D2.grannyStage === 2) {
        // she lets the moment settle, THEN halves the biscuit and means it —
        // paced on game time so every line gets read (no wall-clock races)
        D2.biscuitT += dt;
        if (!D2.invited && D2.biscuitT >= 2.6) {
          D2.invited = true;
          say(gr, "go on then. you earned half.", 2.6);
          g.dropItem("biscuit", D2_BENCH.x - 26, D2_BENCH.y + 26);
        }
        // the shared half, eaten in good company — that's the whole visit.
        // (the offer gets a readable moment even with Charlie already on the spot)
        const half = D2.invited && D2.biscuitT >= 4.2 && g.items.find((i) => i.kind === "biscuit");
        if (half && (half.held || near(half.x, half.y, 46))) {
          if (half.held) g.takeCarried(); else g.removeItem(half);
          AudioKit.munch();
          D2.grannyStage = 3;
          say(gr, "…had a shepherd once. big soft thing, like you.", 3.6);
          AudioKit.hearts();
          g.spawnHearts(gr.x, gr.y - 50, 6);
          g.completeTask("granny");
          g.banner("you sat with the granny. the biscuit was excellent. so was the company.");
        }
      }
    }

    // ---- the repeat offender: the biscuit-thief has NOTICED your ice cream ----
    // one villain, two puzzles: the granny's pigeon problem and your dessert
    // problem are the same problem. settle her saga (it leaves for GOOD) and the
    // scoop is safe forever — or be quick, or be loud.
    const bp = NPCS.benchPigeon;
    if (!g.tasks.icecream.done && bp.state !== "gone") {
      const scoop = g.items.find((i) => i.kind === "scoop" && !i.held);
      if (scoop && (bp.state === "off" || bp.state === "peck")) {
        // it spots the upgrade. it abandons everything. it has no shame.
        if (bp.state === "peck" && D2.grannyStage === 1)
          say(NPCS.grannyBench, "…it's after someone ELSE'S lunch now. the CHEEK.", 2.6);
        if (bp.state === "off") { bp.x = scoop.x + 240; bp.y = scoop.y - 320; }
        bp.active = true; bp.state = "scoopDive"; bp.pecking = false;
        bp.dir = scoop.x > bp.x ? 1 : -1;
      }
    }
    // the dive and the getaway run OUTSIDE the granny gate — a stage-0 or
    // post-saga pigeon must still fly its own errands (and exits) cleanly
    if (bp.state === "scoopDive") {
      const scoop = g.items.find((i) => i.kind === "scoop" && !i.held);
      if (!scoop) {
        bp.state = "scoopFlee"; bp.dir = 1;   // snatched from under it. it wasn't even hungry.
      } else if (stepToward(bp, scoop.x, scoop.y - 6, 240, dt) < 12) {
        g.removeItem(scoop);
        bp.carryScoop = true;
        bp.state = "scoopFlee"; bp.dir = bp.x < 1600 ? 1 : -1;
        NPCS.vendor.scoopsLeft++;   // she scoops another, muttering — never a dead end
        NPCS.vendor.state = "grumble"; NPCS.vendor.timer2 = 0;
        say(NPCS.vendor, "the PIGEON. the ABSOLUTE—", 2.4, true);
        if (AudioKit.startle) AudioKit.startle();
        if (!D2.scoopBanner) {
          D2.scoopBanner = true;
          g.banner("your ice cream, airlifted. that pigeon is a REPEAT OFFENDER — ask the bench granny.");
        }
      }
    } else if (bp.state === "scoopFlee") {
      bp.x += bp.dir * 190 * dt; bp.y -= 165 * dt;
      if (bp.y < 320) {
        bp.active = false; bp.carryScoop = false;
        bp.state = (D2.pigeonShoos >= 2 || g.tasks.granny.done) ? "gone" : "off";
        D2.pigeonT = Math.max(D2.pigeonT, 3 + Math.random() * 2);   // biscuit rounds resume politely
      }
    }

    // the ice cream, richly deserved
    if (!g.tasks.icecream.done) {
      const scoop = g.items.find((i) => i.kind === "scoop");
      if (scoop && (scoop.held || near(scoop.x, scoop.y, 42))) {
        if (scoop.held) g.takeCarried(); else g.removeItem(scoop);
        AudioKit.munch();
        g.spawnHearts(C.x, C.y - 60, 5);
        g.completeTask("icecream");
        g.banner("ice cream acquired 🍦 she loves ice cream");
      }
    }
  },

  onBark(g) {
    const C = g.charlie;

    // a woof also settles the escort ambush (looming works too; see onUpdate)
    const td = NPCS.tinydog;
    if ((td.state === "d2ambush" || td.state === "d2yap") &&
        Math.hypot(C.x - td.x, C.y - td.y) < 240)
      d2SeeOffAmbush(g);

    // a woof sees the biscuit-thief off the bench
    const bp = NPCS.benchPigeon;
    if (bp.active && bp.state === "peck" && Math.hypot(C.x - bp.x, C.y - bp.y) < 240)
      d2ShooBenchPigeon(g);

    // …and a woof at the dive-bomber aborts the heist. the scoop is SAVED.
    // (no shoo tally — that ledger is strictly biscuit business)
    if (bp.active && bp.state === "scoopDive" && Math.hypot(C.x - bp.x, C.y - bp.y) < 240) {
      bp.state = "scoopFlee";
      bp.dir = C.x > bp.x ? -1 : 1;
      if (AudioKit.startle) AudioKit.startle();
    }

    // three barks at the mail van and it thinks better of the whole street
    const van = NPCS.mailvan;
    if (!g.tasks.mailvan.done && van.active && van.state === "idle" &&
        Math.hypot(C.x - van.x, C.y - van.y) < 220) {
      D2.vanBarks++;
      if (AudioKit.honkVan) AudioKit.honkVan();
      if (D2.vanBarks >= 3) {
        van.state = "drive";
        say(van, "*HONK HONK*", 1.6, true);
        g.completeTask("mailvan");
        g.banner("the van has fled east, honking. the street is yours.");
      } else {
        say(van, "*honk*", 1.1);
      }
    }
  },

  onGrab(g, kind) {
    // the ball stays wedged while the van squats on it — the van has to GO.
    // (the mailvan task is the key; barking it off frees the ball. interlock!)
    if (kind === "ball" && !g.tasks.ball.done) {
      const van = NPCS.mailvan;
      if (van.active && van.state !== "gone" && van.x < 1600) {
        g.takeCarried();
        g.dropItem("ball", D2_VAN_BALL[0], D2_VAN_BALL[1]);
        say(NPCS.kid, "it's UNDER the van!!", 2.2);
        if (AudioKit.poke) AudioKit.poke(0.5);
        if (!D2.vanBallBanner) {
          D2.vanBallBanner = true;
          g.banner("the ball is under the van. the van has to GO. (it deserves a barking-at anyway.)");
        }
        return;
      }
    }

    // an empty-mouthed E next to the granny = a very good hello (mirrors digging).
    // the hello starts the visit — and the visit has an uninvited guest.
    if (kind === "grannyPet" && !g.tasks.granny.done) {
      g.takeCarried();
      say(NPCS.grannyBench, "ooh, hello you. good GIRL.", 2.8);
      AudioKit.hearts();
      g.spawnHearts(NPCS.grannyBench.x, NPCS.grannyBench.y - 46, 5);
      if (D2.grannyStage === 0) {
        D2.grannyStage = 1;
        D2.pigeonT = 1.6;   // and here comes trouble
      }
    }
    if (kind === "coin") g.banner("someone's lucky coin. return it to the ice cream vendor.");
  },

  onTaskDone(g, id) {
    if (id === "ball" && !g.tasks.walkkid.done) {
      say(NPCS.kid, "walk me home? this way!", 2.6);
      g.banner("the kid wants walking home. lead on, professional.");
    }
  },
});

// ---- day-2 NPCs, created up front (inert until the day begins) ----

// the yapping obstruction stands down: hand the dog straight to the legacy
// "flee2" runner (npcs.js), which walks it home and ticks tinydog2 on arrival
function d2SeeOffAmbush(g) {
  const td = NPCS.tinydog;
  if (td.state !== "d2ambush" && td.state !== "d2yap") return;
  td.state = "flee2";
  say(td, "YIP—", 1.2);
  if (AudioKit.yip) AudioKit.yip();
  if (AudioKit.startle) AudioKit.startle();
  g.banner("obstruction removed. the escort resumes.");
}

// send the biscuit-thief packing; two shoos and it gives the bench up for good
function d2ShooBenchPigeon(g) {
  const bp = NPCS.benchPigeon;
  if (bp.state !== "peck") return;
  bp.state = "flee";
  bp.pecking = false;
  bp.dir = bp.x < g.charlie.x ? -1 : 1;
  D2.pigeonShoos++;
  D2.pigeonT = 4 + Math.random() * 2;   // it'll be back. once.
  if (AudioKit.startle) AudioKit.startle();
  if (D2.pigeonShoos < 2) say(NPCS.grannyBench, "ha! see it off, pet!", 2.2);
}

// the biscuit-thief itself — one cheeky pigeon with a plan and no shame
addNPC("benchPigeon", {
  chapter: 2, active: false, kind: "pigeon", state: "off", pecking: false, carryScoop: false, bubbleY: 40,
  draw: (ctx, n, t) => {
    if (G.chapter !== 2 || n.active === false) return;
    drawPigeon(ctx, n.x, n.y, n.dir, t, {
      pecking: n.pecking,
      fleeing: n.state === "flee" || n.state === "scoopDive" || n.state === "scoopFlee",
    });
    if (n.carryScoop) {   // the loot, clutched in tiny triumphant feet
      ctx.fillStyle = "#f6d8e0";
      ell(ctx, n.x, n.y + 10, 6, 5); ctx.fill();
      ctx.fillStyle = "#e8b7c6";
      ell(ctx, n.x - 2, n.y + 8, 2.5, 2); ctx.fill();
    }
  },
});

// the bench granny — a new face, stooped and lovely, in her Sunday skirt
addNPC("grannyBench", {
  chapter: 2, active: false, bubbleY: 96,
  spec: { shirt: "#b9a0c4", pants: "#8a7660", hair: "#cfc7bd", hairStyle: "bun", elderly: true, dress: true },
  draw: (ctx, n, t) => {
    if (G.chapter !== 2 || n.active === false) return;
    drawHuman(ctx, n.x, n.y, n.dir, t, n.spec, { walk: 0 });
  },
});

// the mail van — fully custom-drawn, all bark and no bite
const d2van = addNPC("mailvan", {
  active: false, state: "gone", bubbleY: 84, draw: d2drawVan,
});
d2van.update = (dt, t, g) => d2vanUpdate(d2van, dt, t, g);
