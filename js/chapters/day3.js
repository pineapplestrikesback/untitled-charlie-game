// DAY THREE — the v-e-t. Deep breath. You are a brave doggy.
// (Ported from the old Act III, enriched: a reluctant departure, a dignified
//  weigh-in, and a sandwich that must — MUST — go uneaten.)
Chapters.register({
  id: 3,
  title: "DAY THREE",
  subtitle: "the v-e-t",
  todoTitle: "to do (at the vet)",
  ambience: { light: "afternoon", weather: null, mood: "vet" },

  tasks: [
    ["govet",    "follow your humans to the vet  :("],
    ["refuse",   "refuse to leave the garden (briefly)"],
    ["vetdoor",  "be brave about the door"],
    ["ladies",   "say hi to the nice ladies"],
    ["scale",    "sit on the scale with dignity"],
    ["checkup",  "sit still for the checkup"],
    ["sandwich", "do NOT eat the receptionist's sandwich"],
    ["biscuit",  "collect your well-earned biscuit"],
    ["home",     "trot home, proud of yourself"],
  ],

  // the receptionist's sandwich, waiting on its plate to test your character
  items: [
    ["sandwich", 3020, 270, "sandwich"],
  ],

  // the humans announce v-e-t time and set off; Charlie is asked to follow
  intro: [
    { do: (g) => {
        NPCS.man.state = "toVet"; NPCS.man.wp = 0; NPCS.man.timer = 99;
        NPCS.lady.state = "toVet"; NPCS.lady.wp = 0;
    } },
    { say: ["man", "Charlie! come! v-e-t time", 3] },
    { wait: 2.6 },
  ],
  outro: [],

  onEnter(g, restored) {
    World.gateOpen = true;

    // the tiny dog has long since gone home; keep the vacuum docked
    const v = NPCS.vacuum;
    v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;
    const td = NPCS.tinydog;
    td.state = "home"; td.x = 1590; td.y = 260; td.fled1 = true; td.fled2 = true;

    // the ladies remember you if you've already said hello
    NPCS.vetA.greeted = g.tasks.ladies.done;
    NPCS.vetB.greeted = g.tasks.ladies.done;

    if (restored) {
      // no intro on restore, so put the humans where the convoy would leave them
      const man = NPCS.man; man.state = "idle"; man.wp = 0; man.x = 2545; man.y = 590; man.dir = -1;
      const lady = NPCS.lady; lady.state = "idle"; lady.wp = 0; lady.x = 2545; lady.y = 790; lady.dir = -1;
      // the biscuit must survive any restore until it's HOME — carrying isn't
      // persisted, so a quit after collecting it would otherwise strand the day
      if (g.tasks.checkup.done && !g.tasks.home.done && g.charlie.carrying !== "biscuit"
          && !g.items.some((i) => i.kind === "biscuit")) {
        // back on the counter pre-collection; by Charlie's paws post-collection
        if (g.tasks.biscuit.done) g.dropItem("biscuit", g.charlie.x + 30, g.charlie.y);
        else g.dropItem("biscuit", 3140, 420);
      }
    } else {
      // a fresh afternoon: everyone starts in the garden, for the long walk out
      const man = NPCS.man; man.state = "idle"; man.wp = 0; man.x = 700; man.y = 560; man.dir = 1; man.timer = 1e9; man.saidVet = false;
      const lady = NPCS.lady; lady.state = "idle"; lady.wp = 0; lady.x = 420; lady.y = 900; lady.dir = -1; lady.timer = 1e9;
      g.charlie.x = 520; g.charlie.y = 760; g.charlie.dir = 1;
    }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // follow the humans to the vet
    if (!g.tasks.govet.done && near(2570, 690, 170)) {
      g.completeTask("govet");
    }

    // the door: fear ramps up the closer you get, until you're brave about it
    if (!g.tasks.vetdoor.done) {
      g.addFear(1 - Math.hypot(C.x - 2610, C.y - 690) / 220);
    }
    if (g.checkup.running) g.addFear(0.45);

    // the well-earned biscuit
    if (!g.tasks.biscuit.done && C.carrying === "biscuit") {
      g.completeTask("biscuit");
      say(NPCS.vetA, "what a brave patient!", 2.4);
    }

    // safety net: if she somehow made it out to the road without dawdling at the
    // gate, count the departure done — refuse gates vetdoor, so it must never hang
    if (!g.tasks.refuse.done && C.x > 2200) {
      g.completeTask("refuse");
      g.banner("she left. reluctantly, and with great courage.");
    }

    // trot home, proud — and this ends the day (Chapters.advance → the next day)
    if (!g.tasks.home.done &&
        ((C.carrying === "biscuit" && near(380, 830, 110)) || g.itemAt("biscuit", 380, 830, 110))) {
      g.completeTask("home");
    }
  },

  onGrab(g, kind) {
    if (kind === "biscuit") g.charlie.proud = 999; // proud the whole way home
    if (kind === "sandwich" && !g.tasks.sandwich.done) {
      say(NPCS.vetB, "not the PASTRY—!", 1.8, true);
    }
  },

  courage: {
    // right after the day starts: be brave about leaving the garden at all
    refuse: {
      label: "be brave about… leaving",
      active: (g) => !g.tasks.refuse.done,
      inside: (g) => Math.hypot(g.charlie.x - 1240, g.charlie.y - 690) < 190,
      rate: 1 / 1.0,   // it finishes quickly. leaving is only a LITTLE scary.
      onDone: (g) => {
        g.completeTask("refuse");
        g.banner("she was brave about leaving. it was, frankly, heroic.");
      },
    },
    vetdoor: {
      label: "the door is scary. be brave…",
      active: (g) => g.tasks.refuse.done && !g.tasks.vetdoor.done,
      inside: (g) => Math.hypot(g.charlie.x - 2600, g.charlie.y - 690) < 160,
      rate: 1 / 3.2,
      onDone: (g) => {
        World.vetDoorOpen = true;
        g.completeTask("vetdoor");
        g.banner("she powered through! the door is open");
        say(NPCS.man, "good girl. in we go.", 2.4);
      },
    },
    // the weigh-in: sit still on the scale and be measured (in good girl)
    scale: {
      label: "sit on the scale. with dignity…",
      active: (g) => g.tasks.ladies.done && !g.tasks.scale.done,
      inside: (g) => Math.hypot(g.charlie.x - 3150, g.charlie.y - 700) < 56,
      rate: 1 / 3,
      still: true,
      onDone: (g) => {
        g.completeTask("scale");
        say(NPCS.vetA, "seven kilos of pure good girl.", 2.8);
        AudioKit.hearts();
        g.spawnHearts(g.charlie.x, g.charlie.y - 60, 5);
      },
    },
    checkup: {
      label: "sit still… you are doing amazing…",
      active: (g) => g.tasks.vetdoor.done && !g.tasks.checkup.done,
      inside: (g) =>
        g.charlie.x > 2780 && g.charlie.x < 2960 &&
        g.charlie.y > 470 && g.charlie.y < 600,
      rate: 1 / 4,
      still: true,
      onDone: (g) => {
        g.completeTask("checkup");
        g.checkup.running = false;
        say(NPCS.vetB, "all done! SUCH a good girl!", 2.8, true);
        AudioKit.hearts();
        g.spawnHearts(g.charlie.x, g.charlie.y - 70, 8);
        g.dropItem("biscuit", 3140, 420);
        say(NPCS.vetA, "🦴 this is for you!", 3);
      },
    },
    // the receptionist's sandwich. it is right there. it smells incredible. you must not.
    sandwich: {
      label: "do NOT eat the receptionist's sandwich…",
      temptation: true,
      guardItem: "sandwich",
      failText: "…you ate the receptionist's sandwich. SCANDALOUS. (she forgives you.)",
      active: (g) => g.tasks.checkup.done && !g.tasks.sandwich.done,
      inside: (g) => {
        const d = Math.hypot(g.charlie.x - 3020, g.charlie.y - 270);
        return d > 40 && d < 150;
      },
      rate: 1 / 3.5,
      onDone: (g) => {
        g.completeTask("sandwich");
        say(NPCS.vetB, "such RESTRAINT. good girl.", 2.6);
        g.banner("the sandwich remains uneaten. a triumph of the will.");
        // the receptionist wisely reclaims her lunch before the will wavers
        const sw = g.items.find((i) => i.kind === "sandwich" && !i.held);
        if (sw) g.removeItem(sw);
      },
    },
  },
});
