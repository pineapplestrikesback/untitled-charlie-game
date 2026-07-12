// DAY SEVEN — a very good day. The humans are whispering. Something is up.
// (They are being SUSPICIOUS. It is, of course, a party. It is your party.)

// ---- day-7 transient state (reset in onEnter, reconstructed from tasks) ----
const D7 = {
  invited:  { kid: false, granny: false, vet: false },
  supplied: { sausage: false, breadstick: false },
  entertainCount: 0,
  cakeClose: false,
  gooseArrived: false,
  hbdStarted: false,
  shooT: 0,
  huddling: false,   // the conspirators are mid-whisper by the table (pile unwatched)
  huddleT: 3,        // countdown to the next huddle (or its end, while huddling)
  flinched: false,   // the tiny dogs' it's-a-WELCOME-woof lesson has landed
  // ---- the supply raid ----
  raider: null,      // the guest currently running Charlie's own playbook
  raidPhase: null,   // "run" (closing in) | "drag" (making off with the goods)
  raidItem: null,    // the fumbled supply, riding along in tiny triumph
  raidCd: 0,         // breather between raids
  raidBanner: false, // the one-time "your own playbook" teacher
  dragX: 0, dragY: 0,
};

// the raid stands down (woofed at, delighted, out-sprinted, or out of season)
function d7AbortRaid() {
  D7.raider = null; D7.raidPhase = null; D7.raidItem = null;
  D7.raidCd = 6;
}

// the invitation pile and where the conspirators drift to whisper about cake
const D7_PILE   = { x: 700, y: 608 };
const D7_HUDDLE = { man: [862, 508], lady: [882, 538] };

// the three suspicious, drifting balloons (custom-drawn party guests)
function d7balloons() { return [NPCS.balloon1, NPCS.balloon2, NPCS.balloon3]; }

// straight-line nudge for a balloon toward (tx,ty); returns remaining distance
function d7moveBalloon(b, tx, ty, sp, dt) {
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
  if (d > 1) { b.x += (dx / d) * sp * dt; b.y += (dy / d) * sp * dt; }
  return d;
}

// a pastel balloon on a string, bobbing on the breeze
function d7drawBalloon(ctx, b, t) {
  if (G.chapter !== 7 || b.active === false) return;
  const bob = Math.sin(t * 1.4 + b.phase) * 5;
  const sway = Math.sin(t * 0.9 + b.phase) * 0.10;
  const bx = b.x, by = b.y + bob;
  ctx.save();
  // string down to the anchor
  ctx.strokeStyle = "rgba(120,105,80,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx, by + 15);
  ctx.quadraticCurveTo(bx + Math.sin(t + b.phase) * 5, by + 40, bx, by + 62);
  ctx.stroke();
  // the balloon itself
  ctx.translate(bx, by);
  ctx.rotate(sway);
  ctx.fillStyle = "rgba(60,50,40,0.12)";
  ell(ctx, 2, 4, 16, 19); ctx.fill();
  ctx.fillStyle = b.col;
  ell(ctx, 0, 0, 16, 19); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ell(ctx, -5, -7, 4.5, 6); ctx.fill();
  ctx.fillStyle = b.col;
  ctx.beginPath();
  ctx.moveTo(-4, 17); ctx.lineTo(4, 17); ctx.lineTo(0, 22);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (b.tethered) {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(t * 4 + b.phase) * 0.3;
    ctx.fillStyle = "#e8b23a";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", bx + 16, by - 12);
    ctx.restore();
  }
}

// snap the whole guest list into a warm little ring around a point
function d7gather(cx, cy, spread) {
  const ring = [
    ["man",       -1.4], ["lady", 1.3], ["kid", -0.5],
    ["granny",     0.6], ["vetA", -2.0], ["vetB", 2.1],
    ["tinydog",   -0.9], ["partyDog2", 0.9],
  ];
  for (const [key, a] of ring) {
    const n = NPCS[key];
    if (!n) continue;
    n.active = true;
    n.state = key === "tinydog" || key === "partyDog2" ? "party" : "idle";
    n.wp = 0;
    n.timer = 1e9;   // no ambient "🎵" bubble stomping the scripted birthday beat
    n.bubble = null; n.bubbleT = 0;
    n.x = cx + Math.cos(a) * spread;
    n.y = cy + Math.sin(a) * (spread * 0.55) + 40;
    n.dir = n.x > cx ? -1 : 1;
  }
}

// ---- the surprise. all `do` steps, so a skip still fires every effect. ----
const d7hbdScene = [
  { do: (g) => {
      NPCS.man.state = "idle"; NPCS.lady.state = "idle";
      NPCS.man.dir = -1; NPCS.lady.dir = 1;
  } },
  { pan: [890, 560] },
  { say: ["lady", "…now. NOW.", 1.1] },
  { do: (g) => {
      Ambience.set({ light: "dusk" });
      World.registerNightLights();
      World.partyMode = true;
      if (AudioKit.setMood) AudioKit.setMood("party");
      if (AudioKit.partyHorn) AudioKit.partyHorn();
      d7gather(890, 560, 200);
  } },
  { banner: "🎉 SURPRISE 🎉" },
  { say: ["man", "happy birthday, Charlie", 2.6] },
  { wait: 0.6 },
  { do: (g) => {
      if (AudioKit.fireworkPop) AudioKit.fireworkPop();
      g.spawnHearts(g.charlie.x - 30, g.charlie.y - 90, 6);
  } },
  { banner: "✨ HAPPY BIRTHDAY CHARLIE ✨" },
  { do: (g) => {
      g.charlie.hat = "party";
      if (AudioKit.fireworkPop) AudioKit.fireworkPop();
      g.spawnHearts(g.charlie.x + 30, g.charlie.y - 80, 8, "✦");
      if (!g.itemAt("wholeChicken", 890, 470, 8)) g.dropItem("wholeChicken", 890, 470);
      g.completeTask("hbd");
  } },
  { wait: 1.2 },
];

Chapters.register({
  id: 7,
  title: "DAY SEVEN",
  subtitle: "a very good day",
  todoTitle: "to do (it's a secret)",
  ambience: { light: "golden", weather: "sun", mood: "garden" },

  tasks: [
    ["invites",    "sneak the invitations out (do NOT read them)"],
    ["supplies",   "help carry the important supplies"],
    ["balloons",   "escort the balloons (they are suspicious)"],
    ["nocake",     "do NOT investigate the cake"],
    ["entertain",  "make the tiny dogs feel welcome"],
    ["goosecrash", "the goose crashed the party. handle it professionally"],
    ["hbd",        "it's your birthday. it was always your birthday"],
    ["feast",      "eat your birthday chicken"],
    ["sleep",      "fall asleep, surrounded by your people"],
  ],

  // invitations wait with the man; the supplies wait on the cart
  items: [
    ["invitation", 648, 604, "invites"],
    ["invitation", 700, 612, "invites"],
    ["invitation", 752, 604, "invites"],
    ["sausage",    2052, 522, "supplies"],
    ["breadstick", 2112, 522, "supplies"],
  ],

  // Charlie stirs; the humans scramble to look innocent
  intro: [
    { say: ["man",  "psst — she's up! everyone act natural", 2.6] },
    { say: ["lady", "the invitations! guard the invitations—", 2.8] },
    { wait: 0.7 },
  ],
  outro: [],

  onEnter(g, restored) {
    // every gate is open today — there are people to fetch from all over
    World.gateOpen = true;
    World.parkGateOpen = true;
    World.marketGateOpen = true;

    // reset the day's sub-progress, then rebuild it from what's already ticked off
    D7.invited = { kid: g.tasks.invites.done, granny: g.tasks.invites.done, vet: g.tasks.invites.done };
    D7.supplied = { sausage: g.tasks.supplies.done, breadstick: g.tasks.supplies.done };
    D7.entertainCount = g.tasks.entertain.done ? 3 : 0;
    D7.cakeClose = false;
    D7.shooT = 0;
    D7.hbdStarted = g.tasks.hbd.done;
    D7.huddling = false; D7.huddleT = 3;
    D7.flinched = g.tasks.entertain.done;
    D7.raider = null; D7.raidPhase = null; D7.raidItem = null;
    D7.raidCd = 0; D7.raidBanner = false;

    // shared cast that goDay(7) leaves at their constructor defaults — pin them.
    const v = NPCS.vacuum;                       // the robot vacuum: fast asleep
    v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;
    NPCS.vendor.scoopsLeft = 0;                   // no stray scoops near the cart

    // keep man/lady idle but silent (their ambient chatter — the man's "🎵",
    // the lady's trowel line — would talk over today's scripted moments)
    const man = NPCS.man;  man.state = "idle";  man.wp = 0; man.x = 700; man.y = 560; man.dir = -1; man.timer = 1e9;
    const lady = NPCS.lady; lady.state = "idle"; lady.wp = 0; lady.x = 604; lady.y = 632; lady.dir = 1; lady.timer = 1e9;

    // guests, out at their delivery spots until the big reveal
    const kid = NPCS.kid; kid.happy = true; kid.x = 1400; kid.y = 2400; kid.dir = -1;
    const vetA = NPCS.vetA; vetA.x = 2540; vetA.y = 690; vetA.dir = -1; vetA.greeted = true;
    const vetB = NPCS.vetB; vetB.x = 2604; vetB.y = 704; vetB.dir = -1; vetB.greeted = true;

    // the tiny dogs are GUESTS today — the growth arc, complete. two of them,
    // milling by the doghouse. (tinydog is repurposed; partyDog2 is its plus-one.)
    const d1 = NPCS.tinydog; d1.state = "party"; d1.x = 470; d1.y = 900; d1.dir = -1; d1.zoom = g.tasks.entertain.done;
    const d2 = NPCS.partyDog2; d2.active = true; d2.state = "party"; d2.x = 300; d2.y = 910; d2.dir = 1; d2.zoom = g.tasks.entertain.done;

    // the granny (a new face) settles on the far park bench
    const gr = NPCS.granny; gr.active = true; gr.x = 280; gr.y = 2362; gr.dir = 1;

    // balloons adrift over the garden (or already tethered, on a restore)
    const spots = [[820, 432], [890, 416], [960, 432]];
    d7balloons().forEach((b, i) => {
      b.active = true;
      b.summoned = g.tasks.balloons.done;
      b.tethered = g.tasks.balloons.done;
      b.tetherX = spots[i][0]; b.tetherY = spots[i][1];
      if (g.tasks.balloons.done) { b.x = spots[i][0]; b.y = spots[i][1]; }
      else { b.x = 560 + i * 190; b.y = 360 + (i % 2) * 120; }
      b.tx = b.x; b.ty = b.y; b.wanderT = 0;
    });

    // the goose: mid-crash on a restore, otherwise waiting in the wings
    const goose = NPCS.partyGoose;
    if (g.tasks.nocake.done && g.tasks.entertain.done && !g.tasks.goosecrash.done) {
      D7.gooseArrived = true;
      goose.active = true; goose.state = "advance"; goose.x = 1200; goose.y = 690; goose.dir = -1;
    } else {
      D7.gooseArrived = g.tasks.goosecrash.done;
      goose.active = false; goose.state = "gone";
    }

    // RESTORE RECOVERY: a reload can land mid-reveal. When the 6th prep task
    // completes, main.js fires the reveal cutscene and THEN writes the save — so
    // for the ~9s reveal the persisted state is "all six prep done, hbd not".
    // hbd only ticks inside the cutscene's `do` step, so a reload in that window
    // would restore with hbd.done=false and nothing left to re-fire it: feast
    // (needs hbd) and sleep (needs feast) never unlock — an unrecoverable
    // softlock. Detect it here and tick hbd directly; the block below then
    // rebuilds the party exactly as the finished cutscene would have left it.
    const prep = ["invites", "supplies", "balloons", "nocake", "entertain", "goosecrash"];
    if (restored && !g.tasks.hbd.done && prep.every((k) => g.tasks[k] && g.tasks[k].done)) {
      D7.hbdStarted = true;              // block onTaskDone from replaying the cutscene
      g.completeTask("hbd");             // sets hbd.done before onTaskDone runs → guard holds
    }

    // reconstruct the evening if we're restoring into (or past) the reveal
    if (g.tasks.hbd.done) {
      World.partyMode = true;
      g.charlie.hat = "party";
      const night = g.tasks.feast.done;
      Ambience.set({ light: night ? "night" : "dusk" });
      World.registerNightLights();
      if (AudioKit.setMood) AudioKit.setMood(night ? "night" : "party");
      // the birthday chicken is on the table until it's eaten
      if (!g.tasks.feast.done && !g.itemAt("wholeChicken", 890, 470, 8))
        g.dropItem("wholeChicken", 890, 470);
      if (night) d7gather(380, 800, 190); else d7gather(890, 560, 200);
    }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;
    const nnear = (n, r) => n && Math.hypot(C.x - n.x, C.y - n.y) < r;

    // ---- the conspirators: flank the pile, drift off to whisper, drift back.
    //      the whisper is the window — nobody's watching the invitations. ----
    if (!g.tasks.invites.done && !g.cutscene.active) {
      const man = NPCS.man, lady = NPCS.lady;
      D7.huddleT -= dt;
      if (!D7.huddling && D7.huddleT <= 0) {
        D7.huddling = true;
        D7.huddleT = 2.8 + Math.random() * 1.4;
        say(Math.random() < 0.5 ? man : lady,
          ["psst— about the cake—", "(whisper whisper)", "shh. details. DETAILS."][Math.floor(Math.random() * 3)], 2);
      } else if (D7.huddling) {
        stepToward(man, D7_HUDDLE.man[0], D7_HUDDLE.man[1], 62, dt);
        stepToward(lady, D7_HUDDLE.lady[0], D7_HUDDLE.lady[1], 62, dt);
        man.dir = 1; lady.dir = -1;   // heads together, backs to the pile
        if (D7.huddleT <= 0) { D7.huddling = false; D7.huddleT = 5 + Math.random() * 4; }
      } else {
        stepToward(man, 700, 560, 62, dt);
        stepToward(lady, 604, 632, 62, dt);
      }
    }

    // ---- invites: one letter each to the kid, the granny, the vet ladies ----
    if (!g.tasks.invites.done && C.carrying === "invitation") {
      const deliver = (who) => { g.takeCarried(); g.spawnHearts(C.x, C.y - 60, 4); };
      if (!D7.invited.kid && nnear(NPCS.kid, 110)) {
        D7.invited.kid = true; deliver();
        say(NPCS.kid, "a party?! for CHARLIE?! YES", 2.6, true);
      } else if (!D7.invited.granny && nnear(NPCS.granny, 110)) {
        D7.invited.granny = true; deliver();
        say(NPCS.granny, "ooh. how lovely, pet.", 2.6);
      } else if (!D7.invited.vet && near(2570, 692, 150)) {
        D7.invited.vet = true; deliver();
        say(NPCS.vetA, "us? we wouldn't MISS it.", 2.8);
      }
      if (D7.invited.kid && D7.invited.granny && D7.invited.vet) {
        AudioKit.hearts();
        g.completeTask("invites");
        g.banner("all three invited. (she did not read them. mostly.)");
      }
    }

    // ---- supplies: sausages + a mystery breadstick, cart → table ----
    if (!g.tasks.supplies.done) {
      if (C.carrying === "sausage" && !D7.supplied.sausage && near(890, 500, 96)) {
        g.takeCarried(); D7.supplied.sausage = true; g.spawnHearts(C.x, C.y - 60, 3);
      }
      if (C.carrying === "breadstick" && !D7.supplied.breadstick && near(890, 500, 96)) {
        g.takeCarried(); D7.supplied.breadstick = true; g.spawnHearts(C.x, C.y - 60, 3);
      }
      if (D7.supplied.sausage && D7.supplied.breadstick) {
        g.completeTask("supplies");
        say(NPCS.man, "perfect. right on the table.", 2.4);
        g.banner("supplies delivered. you carried them the WHOLE way.");
      }
    }

    // ---- balloons: herd each drifter to its tether over the table ----
    if (!g.tasks.balloons.done) {
      let tethered = 0;
      for (const b of d7balloons()) {
        if (b.tethered) { tethered++; continue; }
        if (b.summoned) {
          if (d7moveBalloon(b, b.tetherX, b.tetherY, 95, dt) < 16) {
            b.x = b.tetherX; b.y = b.tetherY; b.tethered = true;
            g.spawnHearts(b.x, b.y - 10, 3, "✦");
          }
        } else {
          b.wanderT -= dt;
          if (b.wanderT <= 0) {
            b.wanderT = 2 + Math.random() * 2.5;
            b.tx = 520 + Math.random() * 520;
            b.ty = 330 + Math.random() * 340;
          }
          d7moveBalloon(b, b.tx, b.ty, 26, dt);
        }
      }
      if (tethered >= 3) {
        g.completeTask("balloons");
        g.banner("balloons secured. the perimeter is safe.");
      }
    }

    // ---- nocake: resist the (imaginary but very real) cake on the table ----
    if (g.tasks.supplies.done && !g.tasks.nocake.done) {
      const dCake = Math.hypot(C.x - 890, C.y - 500);
      if (dCake <= 62) {
        if (!D7.cakeClose) { g.banner("SO close. too close."); AudioKit.poke && AudioKit.poke(0.5); }
        D7.cakeClose = true;
        g.courage.value = 0;
      } else {
        D7.cakeClose = false;
      }
    }

    // ---- suspicious humans: whisper Charlie away from the table (pre-reveal) --
    if (!g.tasks.hbd.done && !G.cutscene.active && near(890, 500, 215)) {
      D7.shooT -= dt;
      if (D7.shooT <= 0) {
        D7.shooT = 3.6 + Math.random() * 2.6;
        const lines = ["shh — not yet!", "away from the table, you", "she's onto us…", "act normal, act normal"];
        const who = Math.random() < 0.5 ? NPCS.man : NPCS.lady;
        say(who, lines[Math.floor(Math.random() * lines.length)], 2.2);
      }
    }

    // ---- the supply raid: your own playbook, used against you ----
    // all week she stole from guards. today the BORED guests try her tricks on
    // the party supplies — and the real counter isn't a chase, it's a welcome.
    const raidOn = !g.tasks.supplies.done && !g.tasks.entertain.done && !g.cutscene.active;
    D7.raidCd = Math.max(0, D7.raidCd - dt);
    const carryingSupply = C.carrying === "sausage" || C.carrying === "breadstick";
    if (raidOn && !D7.raider && D7.raidCd <= 0 && carryingSupply &&
        C.x < 1230 &&                              // garden only — no fence-clipping chases
        Math.hypot(C.x - 890, C.y - 500) > 150) {  // deliveries get to LAND
      const cands = [NPCS.tinydog, NPCS.partyDog2]
        .filter((d) => d && d.active !== false && !(d.cowerT > 0))
        .sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y) - Math.hypot(b.x - C.x, b.y - C.y));
      if (cands[0]) {
        D7.raider = cands[0]; D7.raidPhase = "run";
        say(D7.raider, "yip!!", 1.2);
        if (AudioKit.yip) AudioKit.yip();
      }
    }
    if (D7.raider) {
      const d = D7.raider;
      if (d.cowerT > 0 || !raidOn) {
        // a woof said WELCOME instead — or the season's over. either way: joy.
        if (D7.raidItem) D7.raidItem = null;   // whatever it held stays where it lies
        d7AbortRaid();
      } else if (D7.raidPhase === "run") {
        if (!carryingSupply) d7AbortRaid();    // nothing to fumble — game off
        else if (Math.hypot(C.x - 890, C.y - 500) < 150) d7AbortRaid();  // loses its nerve near the ADULTS' table
        else {
          stepToward(d, C.x, C.y, 240, dt);
          d.walk = (d.walk || 0) + dt * 10;
          if (Math.hypot(d.x - C.x, d.y - C.y) < 46) {
            const kind = C.carrying;
            g.takeCarried();
            g.dropItem(kind, C.x + 10, C.y + 6);
            D7.raidItem = g.items.find((i) => i.kind === kind && !i.held &&
              Math.hypot(i.x - C.x, i.y - C.y) < 40) || null;
            const ang = Math.atan2(880 - C.y, 430 - C.x);   // 260px toward the doghouse, no further
            D7.dragX = C.x + Math.cos(ang) * 260;
            D7.dragY = C.y + Math.sin(ang) * 260;
            D7.raidPhase = "drag";
            say(d, "yip!! (got one!!)", 1.6, true);
            if (AudioKit.yip) AudioKit.yip();
            if (!D7.raidBanner) {
              D7.raidBanner = true;
              g.banner("your own playbook, used against you. (it has never been invited to ANYTHING. a gentle woof might fix that.)");
            }
          }
        }
      } else if (D7.raidPhase === "drag") {
        const it = D7.raidItem;
        if (!it || it.held || !g.items.includes(it)) d7AbortRaid();   // snatched back off its back
        else {
          const dd = stepToward(d, D7.dragX, D7.dragY, 200, dt);
          d.walk = (d.walk || 0) + dt * 9;
          it.x = d.x - d.dir * 14; it.y = d.y + 10;
          if (dd < 12) { say(d, "(…for the pile.)", 1.6); d7AbortRaid(); }
        }
      }
    }

    // ---- the tiny dogs: gentle wander by the doghouse, zoomies when delighted -
    if (!g.tasks.feast.done) {
      for (const d of [NPCS.tinydog, NPCS.partyDog2]) {
        if (!d || d.active === false) continue;
        if (d === D7.raider) continue;             // mid-heist; the machine above drives it
        if (d.cowerT > 0) { d.cowerT -= dt; continue; }   // frozen mid-flinch, briefly
        d.wanderT = (d.wanderT || 0) - dt;
        const sp = d.zoom ? 130 : 42;
        if (d.wanderT <= 0) {
          d.wanderT = d.zoom ? 0.5 + Math.random() * 0.6 : 1.6 + Math.random() * 1.8;
          d.tx = 300 + Math.random() * 220;
          d.ty = 860 + Math.random() * 90;
        }
        const dx = (d.tx || d.x) - d.x, dy = (d.ty || d.y) - d.y, dd = Math.hypot(dx, dy);
        if (dd > 3) {
          d.x += (dx / dd) * sp * dt; d.y += (dy / dd) * sp * dt;
          d.dir = dx > 0 ? 1 : -1; d.walk = (d.walk || 0) + dt * sp * 0.08;
        }
      }
    }

    // ---- goosecrash: the goose advances; its movement lives here ----
    const goose = NPCS.partyGoose;
    if (!g.tasks.goosecrash.done && g.tasks.nocake.done && g.tasks.entertain.done && !D7.gooseArrived) {
      D7.gooseArrived = true;
      goose.active = true; goose.state = "advance"; goose.x = 1200; goose.y = 690; goose.dir = -1;
      if (AudioKit.HONK) AudioKit.HONK();
      say(goose, "HONK.", 1.8, true);
      g.banner("a goose has entered the party. uninvited.");
    }
    if (goose.active && goose.state === "advance") {
      goose.menacing = true;
      const blocking = nnear(goose, 130);
      const reached = Math.hypot(goose.x - 1002, goose.y - 548) < 40;
      if (!blocking && !reached) stepToward(goose, 1002, 548, 44, dt);
      goose.honkT = (goose.honkT || 0) - dt;
      goose.honking = goose.honkT > -0.4;
      if (goose.honkT <= 0) {
        goose.honkT = 1.5 + Math.random();
        if (AudioKit.HONK) AudioKit.HONK();
      }
    } else if (goose.active && goose.state === "retreat") {
      goose.menacing = false; goose.honking = false;
      if (stepToward(goose, 1280, 690, 80, dt) < 12) { goose.active = false; goose.state = "gone"; }
    }

    // ---- feast: the birthday chicken. it is a whole chicken. it is yours. ----
    if (g.tasks.hbd.done && !g.tasks.feast.done) {
      const ch = g.items.find((i) => i.kind === "wholeChicken");
      if (ch && (ch.held || Math.hypot(C.x - ch.x, C.y - ch.y) < 76)) {
        if (ch.held) g.takeCarried(); else g.removeItem(ch);
        AudioKit.munch && AudioKit.munch();
        g.spawnHearts(C.x, C.y - 60, 8);
        g.completeTask("feast");
        g.banner("it is a whole chicken. it is all yours. you have never been happier.");
      }
    }
  },

  onBark(g) {
    const C = g.charlie;
    const nnear = (n, r) => n && Math.hypot(C.x - n.x, C.y - n.y) < r;

    // herd the nearest loose balloon toward the table
    if (!g.tasks.balloons.done) {
      let best = null, bd = 150;
      for (const b of d7balloons()) {
        if (b.tethered || b.summoned) continue;
        const d = Math.hypot(C.x - b.x, C.y - b.y);
        if (d < bd) { best = b; bd = d; }
      }
      if (best) { best.summoned = true; g.spawnHearts(best.x, best.y - 8, 2, "✦"); }
    }

    // delight the tiny-dog guests — but the FIRST woof lands wrong: they
    // flinch, remembering every seeing-off. the lesson: this one's a welcome.
    if (!g.tasks.entertain.done) {
      const d1 = NPCS.tinydog, d2 = NPCS.partyDog2;
      if (!D7.flinched && (nnear(d1, 200) || nnear(d2, 200))) {
        D7.flinched = true;
        for (const d of [d1, d2]) { if (d) { say(d, "!!", 1.4, true); d.cowerT = 2; } }
        if (AudioKit.yip) AudioKit.yip();
        g.banner("…they flinched. not a seeing-off woof, then. a GENTLE one. an invitation.");
        return;
      }
      if (nnear(d1, 200) || nnear(d2, 200)) {
        D7.entertainCount++;
        // a welcomed dog forgets whatever heist it was mid-way through
        if (D7.raider && nnear(D7.raider, 200)) d7AbortRaid();
        const who = Math.random() < 0.5 ? d1 : d2;
        if (who) say(who, "yip! yip!", 1.2);
        if (AudioKit.yip) AudioKit.yip();
        if (D7.entertainCount >= 3) {
          if (d1) d1.zoom = true;
          if (d2) d2.zoom = true;
          g.spawnHearts(((d1 ? d1.x : 0) + (d2 ? d2.x : 0)) / 2, 840, 6);
          g.completeTask("entertain");
          g.banner("the tiny dogs are having the best day of their lives. zoomies.");
        }
      }
    }
  },

  onGrab(g, kind) {
    // an invitation, lifted from under the conspiracy's nose — or not
    if (kind === "invitation" && !g.tasks.invites.done) {
      const held = g.items.find((i) => i.held);
      const watched = !D7.huddling && held &&
        [NPCS.man, NPCS.lady].some((h) => Math.hypot(h.x - held.x, h.y - held.y) < 170);
      if (watched) {
        const [hx, hy] = [held.x, held.y];
        g.takeCarried();
        g.dropItem("invitation", hx, hy);
        say(Math.random() < 0.5 ? NPCS.man : NPCS.lady,
          ["ah— not THAT one—", "nothing! that's nothing! drop it!"][Math.floor(Math.random() * 2)], 2.2, true);
        if (AudioKit.poke) AudioKit.poke(0.6);
      } else {
        say(NPCS.man, "…don't READ it. just deliver it. quickly.", 2.2);
      }
    }
    if (kind === "sausage" || kind === "breadstick")
      if (Math.random() < 0.5) say(NPCS.lady, "careful with those!", 1.8);
  },

  onTaskDone(g, id) {
    // the sun goes down once the birthday chicken is gone: night, and bedtime
    if (id === "feast") {
      Ambience.set({ light: "night" });
      World.registerNightLights();
      if (AudioKit.setMood) AudioKit.setMood("night");
      d7gather(380, 800, 190);
      g.banner("the sun goes down on a very good day.");
    }
    // the reveal fires the instant every party-prep job is finished
    const prep = ["invites", "supplies", "balloons", "nocake", "entertain", "goosecrash"];
    if (!g.tasks.hbd.done && !D7.hbdStarted && prep.every((k) => g.tasks[k] && g.tasks[k].done)) {
      D7.hbdStarted = true;
      Cutscene.play(d7hbdScene);
    }
  },

  courage: {
    nocake: {
      label: "do NOT investigate the cake…",
      active: (g) => g.tasks.supplies.done && !g.tasks.nocake.done,
      inside: (g) => {
        const d = Math.hypot(g.charlie.x - 890, g.charlie.y - 500);
        return d > 62 && d < 178;
      },
      rate: 1 / 3.5,
      onDone: (g) => {
        g.completeTask("nocake");
        say(NPCS.man, "…good GIRL. (phew.)", 2.4);
        g.banner("you did NOT investigate the cake. heroic, frankly.");
      },
    },

    goosecrash: {
      label: "hold the line. protect the cake…",
      active: (g) =>
        g.tasks.nocake.done && g.tasks.entertain.done && !g.tasks.goosecrash.done &&
        NPCS.partyGoose.active && NPCS.partyGoose.state === "advance",
      inside: (g) => Math.hypot(g.charlie.x - NPCS.partyGoose.x, g.charlie.y - NPCS.partyGoose.y) < 132,
      rate: 1 / 3.5,
      onDone: (g) => {
        const goose = NPCS.partyGoose;
        goose.state = "retreat";
        const bs = g.items.find((i) => i.kind === "breadstick" && !i.held);
        if (bs) g.removeItem(bs);
        // if the park toll was ever paid, this is the SECOND time bread has
        // settled things between these two — and the goose knows she knows
        say(goose, g.tasks.goosetoll && g.tasks.goosetoll.done
          ? "…you allowed this. (the usual arrangement. tell no one.)"
          : "…you allowed this. one professional to another.", 3.6);
        g.completeTask("goosecrash");
        g.banner("the goose took one breadstick and left with its dignity.");
      },
    },

    sleep: {
      label: "settle down… you did so well today…",
      active: (g) => g.tasks.feast.done && !g.tasks.sleep.done,
      inside: (g) => Math.hypot(g.charlie.x - 380, g.charlie.y - 812) < 64,
      rate: 1 / 4,
      still: true,
      onDone: (g) => {
        g.charlie.lying = true;
        if (AudioKit.snore) AudioKit.snore();
        g.spawnHearts(g.charlie.x, g.charlie.y - 44, 5);
        g.completeTask("sleep");
        g.banner("goodnight, Charlie. you are a very good girl.");
      },
    },
  },
});

// ---- day-7 NPCs, created up front (inert until the day begins) ----
// balloons: no `kind`, so a custom draw override drives them entirely.
addNPC("balloon1", { active: false, col: "#e8a0bc", phase: 0.0, draw: d7drawBalloon });
addNPC("balloon2", { active: false, col: "#9ec9e8", phase: 2.1, draw: d7drawBalloon });
addNPC("balloon3", { active: false, col: "#f2cf7a", phase: 4.2, draw: d7drawBalloon });

// the granny (bench guest) and the plus-one tiny dog
addNPC("granny", {
  chapter: 7, active: false, bubbleY: 96,
  spec: { shirt: "#b9a0c4", pants: "#8a7660", hair: "#cfc7bd", hairStyle: "bun", elderly: true },
  draw: (ctx, n, t) => {
    if (G.chapter !== 7 || n.active === false) return;
    drawHuman(ctx, n.x, n.y, n.dir, t, n.spec, { walk: 0 });
  },
});
addNPC("partyDog2", {
  chapter: 7, active: false, kind: "tinydog", walk: 0,
  draw: (ctx, n, t) => {
    if (G.chapter !== 7 || n.active === false) return;
    drawTinyDog(ctx, n.x, n.y, n.dir, t, { walk: n.walk, yapping: false });
  },
});

// the horrible goose, guest of honour to no one
addNPC("partyGoose", {
  active: false, kind: "goose", state: "gone",
  draw: (ctx, n, t) => {
    if (G.chapter !== 7 || n.active === false) return;
    drawGoose(ctx, n.x, n.y, n.dir, t, { honking: n.honking, menacing: n.menacing });
  },
});
