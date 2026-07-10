// DAY THREE — the v-e-t. Deep breath. You are a brave doggy.
// (Ported from the old Act III, now opened by govet: follow your humans.)
Chapters.register({
  id: 3,
  title: "DAY THREE",
  subtitle: "the v-e-t",
  todoTitle: "to do (at the vet)",
  ambience: { light: "afternoon", weather: null, mood: "vet" },

  tasks: [
    ["govet",   "follow your humans to the vet  :("],
    ["vetdoor", "be brave about the door"],
    ["ladies",  "say hi to the nice ladies"],
    ["checkup", "sit still for the checkup"],
    ["biscuit", "collect your well-earned biscuit"],
    ["home",    "trot home, proud of yourself"],
  ],

  items: [],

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

    if (restored) {
      // no intro on restore, so put the humans where the convoy would leave them
      const man = NPCS.man; man.state = "idle"; man.wp = 0; man.x = 2545; man.y = 590; man.dir = -1;
      const lady = NPCS.lady; lady.state = "idle"; lady.wp = 0; lady.x = 2545; lady.y = 790; lady.dir = -1;
      NPCS.vetA.greeted = g.tasks.ladies.done;
      NPCS.vetB.greeted = g.tasks.ladies.done;
      // the biscuit is waiting by the counter if the checkup's done but it's unclaimed
      if (g.tasks.checkup.done && !g.tasks.biscuit.done && g.charlie.carrying !== "biscuit"
          && !g.itemAt("biscuit", 3140, 420, 8)) {
        g.dropItem("biscuit", 3140, 420);
      }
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

    // trot home, proud — and this ends the day (Chapters.advance → the ending)
    if (!g.tasks.home.done &&
        ((C.carrying === "biscuit" && near(380, 830, 110)) || g.itemAt("biscuit", 380, 830, 110))) {
      g.completeTask("home");
    }
  },

  onGrab(g, kind) {
    if (kind === "biscuit") g.charlie.proud = 999; // proud the whole way home
  },

  courage: {
    vetdoor: {
      label: "the door is scary. be brave…",
      active: (g) => !g.tasks.vetdoor.done,
      inside: (g) => Math.hypot(g.charlie.x - 2600, g.charlie.y - 690) < 160,
      rate: 1 / 3.2,
      onDone: (g) => {
        World.vetDoorOpen = true;
        g.completeTask("vetdoor");
        g.banner("she powered through! the door is open");
        say(NPCS.man, "good girl. in we go.", 2.4);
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
  },
});
