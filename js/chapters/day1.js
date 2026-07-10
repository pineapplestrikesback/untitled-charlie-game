// DAY ONE — the garden. It is a lovely morning, and you are a very good dog.
// (Ported from the old Act I: chicken, postman, letter, tiny dog, vacuum, trowel.)
Chapters.register({
  id: 1,
  title: "DAY ONE",
  subtitle: "the garden",
  todoTitle: "to do (as a dog)",
  ambience: { light: "morning", weather: null, mood: "garden" },

  tasks: [
    ["chicken",  "steal a chicken leg, hide it in your doghouse"],
    ["postman",  "defend the house from the postman"],
    ["letter",   "helpfully deliver the mail"],
    ["tinydog1", "escort the tiny dog off the property"],
    ["vacuum",   "be brave about the robot vacuum"],
    ["trowel",   "help find the missing trowel"],
  ],

  items: [
    ["chicken", 946, 446, "chicken"],
    ["trowel",  962, 1012, "trowel"],
  ],

  intro: [],
  outro: [],

  onEnter(g, restored) {
    // reconstruct garden NPCs to match what's already been done (matters on
    // a mid-day restore; harmless on a fresh forward start)
    const v = NPCS.vacuum;
    if (g.tasks.vacuum.done) { v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330; }
    const td = NPCS.tinydog;
    if (g.tasks.tinydog1.done && td.state === "idle") { td.state = "street"; td.x = 1870; td.y = 690; td.fled1 = true; }
    const pm = NPCS.postman;
    if (g.tasks.postman.done) { pm.everActive = true; pm.active = false; pm.x = -500; }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // the chicken, spirited away to the doghouse
    if (!g.tasks.chicken.done && !C.carrying && g.itemAt("chicken", 380, 810, 100)) {
      g.completeTask("chicken");
      say(NPCS.man, "…where did the chicken go?", 2.6);
    }

    // the mail, helpfully returned
    if (!g.tasks.letter.done && C.carrying === "letter" && near(NPCS.man.x, NPCS.man.y, 95)) {
      g.takeCarried();
      NPCS.man.state = "readLetter";
      say(NPCS.man, "oh! thank you Charlie", 2.2);
      g.spawnHearts(C.x, C.y - 70, 3);
      g.completeTask("letter");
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
    }
  },

  onGrab(g, kind) {
    if (kind === "chicken" && !g.tasks.chicken.done && NPCS.man.state === "idle") {
      say(NPCS.man, "HEY!! the chicken!!", 1.8, true);
      NPCS.man.state = "chase";
      NPCS.man.chaseT = 2.4;
      AudioKit.startle();
      AudioKit.poke(1);
    }
  },

  courage: {
    vacuum: {
      label: "be brave about the vacuum…",
      active: (g) => !g.tasks.vacuum.done && NPCS.vacuum.active && !NPCS.vacuum.defeated,
      inside: (g) => Math.hypot(g.charlie.x - NPCS.vacuum.x, g.charlie.y - NPCS.vacuum.y) < 170,
      rate: 1 / 3,
      onDone: (g) => {
        NPCS.vacuum.defeated = true;
        g.completeTask("vacuum");
        g.banner("the vacuum has been dealt with. so brave.");
      },
    },
  },
});
