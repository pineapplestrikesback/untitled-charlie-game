// DAY SIX — the storm. The sky has OPINIONS. You have a job to do.
// (Rain, wind, thunder, a lost kitten, a soggy tiny dog, and — eventually — chicken.)

// ---- day-6 transient state (reset in onEnter, rebuilt from what's done) ----
const D6 = {
  laundry: 0,        // laundry items returned to the basket (0..3)
  gateBarks: 0,      // ON-BEAT barks landed at the banging gate (the duet)
  gateMiss: 0,       // mistimed barks (2 earns the "bark WHEN it bangs" hint)
  lastClackT: -99,   // g.dayT of the last clack — barks count within 1.1s of it
  manJob: null,      // null | "toGate" | "backFromGate" | "toPorch" | "porched"
  poweredOut: false, // the lights have gone (dusk + gentle rain)
  clackT: 1.5,       // gate-clack cadence
  meowT: 1,          // kitten meow cadence
  kittenSpot: 0,     // which cover the kitten's darted to (0 = her bush)
  dartCd: 0,         // dart cooldown so one zoom can't chain-spook her
  dartBanner: false, // the one-time "try NOT being fast" nudge
  brrT: 2,           // shivering-tiny-dog "brr" cadence
  dogCower: 0,       // seconds the tiny dog freezes after a bark near it
  braveHintT: 0,     // cooldown on the "it needs to see a brave dog" pointer
};

// the kitten's covers: her bush, the hedge, the crate — she cycles when zoomed at
const D6_COVERS = [[180, 640], [690, 1050], [1100, 430]];

// the flashlight only turns up once the storm's been faced AND the chores are in.
function d6powerReady(g) {
  return g.tasks.laundry.done && g.tasks.gate6.done && g.tasks.thunder.done;
}

// key spots
const D6_BASKET = { x: 430, y: 500 };   // laundry basket by the porch
const D6_BUSH   = { x: 180, y: 640 };   // the kitten's hiding place
const D6_GATE   = { x: 1240, y: 685 };  // the banging garden gate
const D6_YARD   = { x: 1590, y: 250 };  // the tiny dog's home yard
const D6_PORCH  = { x: 365, y: 535 };   // huddle spot on the porch
// the buried flashlight by the shed — one const object, reused each frame
const D6_FLASHDIG = { id: "flashDig6", x: 1030, y: 330, item: "flashlight" };

Chapters.register({
  id: 6,
  title: "DAY SIX",
  subtitle: "the storm",
  todoTitle: "to do (before it gets worse)",
  ambience: { light: "storm", weather: "storm", mood: "storm" },

  tasks: [
    ["laundry",     "rescue the laundry from the wind"],
    ["gate6",       "the gate is banging. make it stop"],
    ["thunder",     "be brave about the thunder"],
    ["kitten",      "find the kitten before the rain gets serious"],
    ["tinydoghome", "the tiny dog is lost and scared. be the bigger dog"],
    ["flashlight",  "power's out — find the torch"],
    ["porch",       "keep your humans company until it passes"],
    ["chicken6",    "receive the gratitude chicken"],
  ],

  // three bits of washing flung about the garden + the kitten (invisible on the
  // ground — grabbed via E, then drawn dangling from Charlie's mouth)
  items: [
    ["sock",         300, 700, "laundry"],
    ["laundryShirt", 860, 900, "laundry"],
    ["laundryShirt", 1150, 480, "laundry"],
    ["kittenItem",   180, 640, "kitten"],
  ],

  // wind, a first rumble, and two humans losing to the weather
  intro: [
    { do: (g) => { if (AudioKit.thunder) AudioKit.thunder(); } },
    { say: ["lady", "the washing! it's going EVERYWHERE", 2.6] },
    { say: ["man", "the sky has OPINIONS today", 2.6] },
    { wait: 0.6 },
  ],
  // the worst has passed; credit where it's due
  outro: [
    { do: (g) => { if (AudioKit.rainStop) AudioKit.rainStop(); } },
    { say: ["man", "the house survived. mostly thanks to you.", 3] },
    { wait: 1.0 },
  ],

  // the flashlight dig only exists once the power's out and it's still buried
  get digs() {
    if (typeof G === "undefined" || !G.tasks || !G.tasks.flashlight) return [];
    return (!G.tasks.flashlight.done && d6powerReady(G)) ? [D6_FLASHDIG] : [];
  },

  // sniff trails: to the kitten's bush, and (post-blackout) to the buried torch
  scents: [
    {
      id: "kitten6",
      // only while she's still in her original bush — after a dart the static
      // trail would lie, so the meow (which follows her) takes over as the cue
      activeWhen: (g) => !g.tasks.kitten.done && g.charlie.carrying !== "kittenItem" &&
        D6.kittenSpot === 0,
      points: [[430, 700], [360, 690], [300, 675], [250, 660], [200, 648]],
    },
    {
      id: "flash6",
      activeWhen: (g) => d6powerReady(g) && !g.tasks.flashlight.done && !(g.dug && g.dug.has("flashDig6")),
      points: [[720, 540], [820, 470], [910, 415], [985, 370], [1030, 338]],
    },
  ],

  onEnter(g, restored) {
    // the street stays reachable all day — the tiny dog's yard is out there
    World.gateOpen = true;
    World.vetDoorOpen = false;

    // shared cast from other days, parked out of the way
    const v = NPCS.vacuum; v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;

    // reset day-6 progress, then rebuild it from the ticked-off tasks
    D6.laundry = g.tasks.laundry.done ? 3 : 0;
    D6.gateBarks = g.tasks.gate6.done ? 3 : 0;
    D6.gateMiss = 0; D6.lastClackT = -99;
    D6.clackT = 1.5; D6.meowT = 1; D6.brrT = 2; D6.dogCower = 0; D6.braveHintT = 0;
    D6.kittenSpot = 0; D6.dartCd = 0; D6.dartBanner = false;
    D6.manJob = null;
    D6.poweredOut = d6powerReady(g);

    // the thunder zone should wait for a real clap, not the first 3s of the day
    g.thunderT = 99;

    // rain bed — Ambience.set fires it on the storm transition; this is belt-and-braces
    if (AudioKit.rainStart) AudioKit.rainStart();

    // if we're restoring past the blackout, drop straight into dusk + gentle rain
    if (D6.poweredOut) {
      Ambience.set({ light: "dusk", weather: "rain", mood: "storm" });
      World.registerNightLights();
    }

    // ---- the humans ----
    const man = NPCS.man, lady = NPCS.lady;
    man.state = "idle"; man.timer = 1e9; man.wp = 0;
    lady.state = "idle"; lady.timer = 1e9; lady.wp = 0;
    if (g.tasks.flashlight.done) {
      // they've retreated to the porch to wait it out
      man.x = 300; man.y = 515; man.dir = 1;
      lady.x = 430; lady.y = 515; lady.dir = -1;
      D6.manJob = "porched";
      // the gratitude chicken is on the mat if the porch is settled but it's unclaimed
      if (g.tasks.porch.done && !g.tasks.chicken6.done && !g.itemAt("wholeChicken", 320, 520, 8))
        g.dropItem("wholeChicken", 320, 520);
    } else {
      man.x = 700; man.y = 560; man.dir = -1;
      lady.x = 450; lady.y = 560; lady.dir = -1;
    }

    // ---- the banging gate's invisible bubble holder ----
    NPCS.gate6sign.active = !g.tasks.gate6.done;

    // ---- the lost tiny dog: shivering by the bench, or safely home ----
    const td = NPCS.tinydog;
    if (g.tasks.tinydoghome.done) { td.state = "d6homed"; td.x = D6_YARD.x; td.y = D6_YARD.y; td.dir = -1; }
    else { td.state = "d6shiver"; td.x = 1620; td.y = 960; td.dir = 1; }

    // ---- the kitten: in the bush (ground kittenItem respawns via items) or safe by the lady ----
    const k = NPCS.strayKitten;
    k.active = true; k.sitting = true; k.dir = 1;
    if (g.tasks.kitten.done) { k.x = lady.x + 40; k.y = lady.y + 8; k.dir = -1; }
    else { k.x = D6_BUSH.x; k.y = D6_BUSH.y; }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // ---- the wind HAS the washing: it tumbles until caught, one piece making
    //      a break for the gate (where it snags and waits — never truly lost) ----
    if (!g.tasks.laundry.done) {
      for (const it of g.items) {
        if (it.held || (it.kind !== "sock" && it.kind !== "laundryShirt") || it.snagged) continue;
        if (it.windT == null) {   // first gust: give it a plan of its own
          it.windT = Math.random() * 0.8; it.wx = 0; it.wy = 0;
          it.gateRunner = !g.items.some((o) => o.gateRunner);   // exactly one bolts east
        }
        it.windT -= dt;
        if (it.windT <= 0) {
          it.windT = 1.2 + Math.random() * 1.6;
          const ang = Math.random() * Math.PI * 2;
          it.wx = Math.cos(ang) * 72; it.wy = Math.sin(ang) * 55;
          if (it.gateRunner) { it.wx = it.wx * 0.3 + 62; it.wy = it.wy * 0.3 + (685 - it.y) * 0.06; }
        }
        it.x += it.wx * dt; it.y += it.wy * dt;
        if (it.gateRunner && Math.hypot(it.x - 1235, it.y - 690) < 36) {
          it.snagged = true;
          g.banner("one's snagged on the gate. how convenient. grab it.");
        }
        it.x = Math.max(170, Math.min(1250, it.x));
        it.y = Math.max(380, Math.min(1120, it.y));
      }
    }

    // ---- laundry: sock + two shirts, back to the basket by the porch ----
    if (!g.tasks.laundry.done && (C.carrying === "sock" || C.carrying === "laundryShirt") &&
        near(D6_BASKET.x, D6_BASKET.y, 95)) {
      g.takeCarried();
      D6.laundry++;
      g.spawnHearts(C.x, C.y - 60, 3);
      if (D6.laundry >= 3) {
        g.completeTask("laundry");
        say(NPCS.lady, "…you chased it all down. in THIS. come in, hero.", 3);
        g.banner("laundry caught mid-air, mid-gale. the wind never stood a chance.");
      } else {
        say(NPCS.lady, ["that's one.", "the wind's winning…", "nearly there!"][Math.min(2, D6.laundry - 1)], 1.8);
      }
    }

    // ---- gate6: it clacks in the wind until the man latches it ----
    if (!g.tasks.gate6.done) {
      if (!D6.manJob) {
        D6.clackT -= dt;
        if (D6.clackT <= 0) {
          D6.clackT = 2.2 + Math.random() * 1.5;
          D6.lastClackT = g.dayT;   // the beat: barks land within 1.1s of this
          if (AudioKit.drop) AudioKit.drop();
          say(NPCS.gate6sign, "*clack*", 1.3);
        }
      } else if (D6.manJob === "toGate") {
        if (stepToward(NPCS.man, 1200, 688, 155, dt) < 14) {
          say(NPCS.man, "got it. good alarm system, Charlie.", 3);
          g.completeTask("gate6");
          NPCS.gate6sign.active = false;
          AudioKit.hearts();
          g.spawnHearts(NPCS.man.x, NPCS.man.y - 70, 4);
          D6.manJob = "backFromGate";
        }
      }
    }
    // the man trots home from the gate (independent of gate6's done-ness)
    if (D6.manJob === "backFromGate") {
      if (stepToward(NPCS.man, 700, 560, 120, dt) < 8) { D6.manJob = null; NPCS.man.dir = -1; }
    }

    // ---- kitten: she is very small, and zoomies are very large ----
    // sprint at her and she darts to the next cover (sprite AND the grabbable
    // ground item move in lockstep — they must never desync). walk, and she
    // stays put, exactly as before. day 4 taught Shift; day 6 teaches restraint.
    if (!g.tasks.kitten.done && C.carrying !== "kittenItem") {
      const k = NPCS.strayKitten;
      D6.dartCd = Math.max(0, D6.dartCd - dt);
      if (k.active && C.sprinting && D6.dartCd <= 0 &&
          Math.hypot(C.x - k.x, C.y - k.y) < 130) {
        g.spawnHearts(k.x, k.y - 10, 3, "・");   // dust where she WAS
        D6.kittenSpot = (D6.kittenSpot + 1) % D6_COVERS.length;
        const [nx, ny] = D6_COVERS[D6.kittenSpot];
        k.x = nx; k.y = ny; k.dir = C.x > nx ? 1 : -1;
        const ki = g.items.find((i) => i.kind === "kittenItem" && !i.held);
        if (ki) { ki.x = nx; ki.y = ny; }
        D6.dartCd = 1.2;
        say(k, "!!", 1.2);
        if (AudioKit.meow) AudioKit.meow();
        if (!D6.dartBanner) {
          D6.dartBanner = true;
          g.banner("she is very small and you are very fast. try NOT being fast.");
        }
      }
    }

    // …and the meow cue follows her — to her current cover, or to wherever a
    // mid-carry drop left her. The sprite re-attaches to the ground item too:
    // onGrab hides it and nothing else ever brought it back, so a dropped
    // kitten used to be invisible AND silent (the ground item draws nothing).
    if (!g.tasks.kitten.done && C.carrying !== "kittenItem") {
      const ki = g.items.find((i) => i.kind === "kittenItem" && !i.held);
      if (ki) {
        const k = NPCS.strayKitten;
        if (!k.active) { k.active = true; k.sitting = true; k.dir = C.x > ki.x ? 1 : -1; }
        k.x = ki.x; k.y = ki.y;
      }
      const [kx, ky] = ki ? [ki.x, ki.y] : D6_COVERS[D6.kittenSpot];
      D6.meowT -= dt;
      if (D6.meowT <= 0) {
        D6.meowT = near(kx, ky, 400) ? 2.5 + Math.random() * 2 : 1;
        if (near(kx, ky, 400) && AudioKit.meow) AudioKit.meow();
      }
    }
    // …carried gently to the lady, who is beside herself
    if (!g.tasks.kitten.done && C.carrying === "kittenItem") {
      const l = NPCS.lady;
      if (Math.hypot(C.x - l.x, C.y - l.y) < 100) {
        g.takeCarried();
        g.completeTask("kitten");
        say(l, "oh you HERO", 2.6, true);
        AudioKit.hearts();
        g.spawnHearts(C.x, C.y - 60, 6);
        const k = NPCS.strayKitten;
        k.active = true; k.sitting = true; k.x = l.x + 40; k.y = l.y + 8; k.dir = -1;
      }
    }

    // ---- tinydoghome: the growth arc. no barking at it today. ----
    const td = NPCS.tinydog;
    if (!g.tasks.tinydoghome.done) {
      if (td.state === "d6shiver") {
        td.dir = C.x > td.x ? 1 : -1;
        D6.brrT -= dt;
        if (D6.brrT <= 0) { D6.brrT = 3 + Math.random() * 2; say(td, "brr.", 1.4); }
        D6.braveHintT = Math.max(0, D6.braveHintT - dt);
        if (Math.hypot(C.x - td.x, C.y - td.y) < 90) {
          if (!g.tasks.thunder.done) {
            // it won't follow ANYONE who hasn't faced the sky yet. the pointer
            // re-surfaces on a cooldown — a beat this quiet must never read as a bug
            if (D6.braveHintT <= 0) {
              D6.braveHintT = 25;
              say(td, "!!", 1.4);
              if (AudioKit.whine) AudioKit.whine();
              g.banner("it won't move. the sky is still shouting. it needs to see a dog be BRAVE about that first.");
            }
          } else {
            td.state = "d6follow";
            say(td, "(…you stood right in it. okay. you.)", 2.4);
            g.spawnHearts(td.x, td.y - 40, 2);
          }
        }
      } else if (td.state === "d6follow") {
        if (D6.dogCower > 0) {
          D6.dogCower -= dt;               // frozen, cowering — but never lost
          td.dir = C.x > td.x ? 1 : -1;
        } else {
          if (Math.hypot(C.x - td.x, C.y - td.y) > 60) stepToward(td, C.x, C.y, 155, dt);
          if (Math.hypot(td.x - D6_YARD.x, td.y - D6_YARD.y) < 85) {
            td.state = "d6homed"; td.x = D6_YARD.x; td.y = D6_YARD.y; td.dir = -1;
            g.completeTask("tinydoghome");
            g.banner("(you're alright, small dog.)");
            g.spawnHearts(td.x, td.y - 40, 5);
          }
        }
      }
    }

    // ---- flashlight: dug up by the shed, carried to the man ----
    if (!g.tasks.flashlight.done && C.carrying === "flashlight" && near(NPCS.man.x, NPCS.man.y, 95)) {
      g.takeCarried();
      g.completeTask("flashlight");
      say(NPCS.man, "my hero. my torch-retrieving hero.", 3.2);
      AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 60, 6);
    }

    // ---- humans shuffle to the porch once the torch is found ----
    if (D6.manJob === "toPorch") {
      const md = stepToward(NPCS.man, 300, 515, 100, dt);
      const ld = stepToward(NPCS.lady, 430, 515, 100, dt);
      if (md < 8 && ld < 8) { D6.manJob = "porched"; NPCS.man.dir = 1; NPCS.lady.dir = -1; }
    }

    // ---- chicken6: the man's gift. it is a whole chicken. eat it. ----
    if (g.tasks.porch.done && !g.tasks.chicken6.done) {
      const ch = g.items.find((i) => i.kind === "wholeChicken");
      if (ch && (ch.held || near(ch.x, ch.y, 76))) {
        if (ch.held) g.takeCarried(); else g.removeItem(ch);
        if (AudioKit.munch) AudioKit.munch();
        g.spawnHearts(C.x, C.y - 60, 8);
        g.completeTask("chicken6");
        g.banner("the gratitude chicken. eaten with honour. you earned it.");
      }
    }
  },

  onBark(g) {
    const C = g.charlie;

    // gate6: the duet. the gate clacks on its own beat; a bark COUNTS only in
    // the 1.1s after a clack. mistimed woofs never reset the tally (kindness),
    // they just confuse the household. three on the beat brings the man running.
    if (!g.tasks.gate6.done && !D6.manJob && Math.hypot(C.x - D6_GATE.x, C.y - D6_GATE.y) < 200) {
      if (g.dayT - D6.lastClackT < 1.1) {
        D6.gateBarks++;
        say(NPCS.gate6sign, "*BANG*", 1.2, true);
        if (D6.gateBarks === 1) say(NPCS.man, "…did the gate just answer?", 2.2);
        else if (D6.gateBarks === 2) say(NPCS.man, "is the DOG doing the gate?", 2.2);
        if (D6.gateBarks >= 3) {
          D6.manJob = "toGate";
          say(NPCS.man, "the gate! on it—", 2);
        }
      } else {
        D6.gateMiss++;
        if (D6.gateMiss === 2) g.banner("bark WHEN it bangs. call it a duet.");
        else if (D6.gateMiss > 2 && D6.gateMiss % 3 === 0)
          say(NPCS.lady, "what are we barking at, exactly?", 2.2);
      }
    }

    // barking near the lost tiny dog makes it cower (gentle comedy — never a fail)
    const td = NPCS.tinydog;
    if (!g.tasks.tinydoghome.done && td.state === "d6follow" &&
        Math.hypot(C.x - td.x, C.y - td.y) < 200) {
      D6.dogCower = 3;
      say(td, "!!", 1.2, true);
      if (AudioKit.yip) AudioKit.yip();
    }
  },

  onGrab(g, kind) {
    if (kind === "kittenItem") {
      NPCS.strayKitten.active = false;      // she's in your mouth now, dangling, fine
      if (AudioKit.meow) AudioKit.meow();
      g.spawnHearts(g.charlie.x, g.charlie.y - 50, 3);
      g.banner("found her. she is entirely unbothered. take her to the lady.");
    }
    if (kind === "sock" || kind === "laundryShirt") {
      if (Math.random() < 0.4) say(NPCS.lady, "oh thank goodness", 1.6);
    }
    if (kind === "flashlight") say(NPCS.man, "you FOUND it!", 2);
  },

  onTaskDone(g, id) {
    // storm handled + chores done → the lights go out and the torch hunt begins
    if ((id === "laundry" || id === "gate6" || id === "thunder") && d6powerReady(g) && !D6.poweredOut) {
      D6.poweredOut = true;
      Ambience.set({ light: "dusk", weather: "rain" });
      World.registerNightLights();
      say(NPCS.man, "…and there go the lights.", 2.6);
      say(NPCS.lady, "the torch is in the shed. somewhere.", 3);
      g.banner("power's out. the torch is buried by the shed. sniff it out.");
    }
    // torch retrieved → everyone huddles on the porch
    if (id === "flashlight") D6.manJob = "toPorch";
    // porch settled → out comes the gratitude chicken
    if (id === "porch") {
      if (!g.itemAt("wholeChicken", 320, 520, 8)) g.dropItem("wholeChicken", 320, 520);
      say(NPCS.man, "you earned this. all of it.", 2.6);
    }
  },

  courage: {
    // thunder: be brave anywhere outside during a clap; two claps sees it through
    thunder: {
      label: "the thunder is scary. be brave…",
      active: (g) => !g.tasks.thunder.done && (g.thunderT || 0) < 3,
      inside: () => true,
      rate: 1 / 5,
      onDone: (g) => {
        g.completeTask("thunder");
        say(NPCS.man, "see? just noise. brave girl.", 2.6);
        g.banner("she stood her ground through the thunder. so brave.");
      },
    },
    // porch: sit still with your people while the last of it blows over
    porch: {
      label: "stay close… it'll pass…",
      active: (g) => g.tasks.flashlight.done && !g.tasks.porch.done,
      inside: (g) => Math.hypot(g.charlie.x - D6_PORCH.x, g.charlie.y - D6_PORCH.y) < 64,
      rate: 1 / 4,
      still: true,
      onDone: (g) => {
        g.completeTask("porch");
        say(NPCS.lady, "there. we're all here. it'll pass.", 3);
        AudioKit.hearts();
        g.spawnHearts(g.charlie.x, g.charlie.y - 50, 5);
      },
    },
  },
});

// ---- day-6 NPCs, created up front (inert until the day begins) ----

// the banging gate's voice: an invisible bubble-holder parked at the gate
addNPC("gate6sign", { active: false, x: 1240, y: 690, bubbleY: 64, draw: () => {} });

// the lost kitten — sits in the bush, then safe and sound beside the lady
addNPC("strayKitten", {
  active: false, kind: "kitten", sitting: true, bubbleY: 44,
  draw: (ctx, n, t) => {
    if (G.chapter !== 6 || n.active === false) return;
    drawKitten(ctx, n.x, n.y, n.dir, t, { sitting: n.sitting });
  },
});
