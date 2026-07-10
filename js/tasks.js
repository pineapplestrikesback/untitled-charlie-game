// The to-do lists. The heart of the game.
// Act I: the garden. Act II: the street. Act III: the vet (be brave).
const TASK_DEFS = {
  1: {
    title: "to do (as a dog)",
    tasks: [
      ["chicken",  "steal a chicken leg, hide it in your doghouse"],
      ["postman",  "defend the house from the postman"],
      ["letter",   "helpfully deliver the mail"],
      ["tinydog1", "escort the tiny dog off the property"],
      ["vacuum",   "be brave about the robot vacuum"],
      ["trowel",   "help find the missing trowel"],
    ],
  },
  2: {
    title: "to do (on the street)",
    tasks: [
      ["ball",     "help the kid find their ball"],
      ["icecream", "acquire an ice cream (you've earned it)"],
      ["tinydog2", "see off the tiny dog. again."],
      ["govet",    "follow your humans to the vet  :("],
    ],
  },
  3: {
    title: "to do (at the vet)",
    tasks: [
      ["vetdoor", "be brave about the door"],
      ["ladies",  "say hi to the nice ladies"],
      ["checkup", "sit still for the checkup"],
      ["biscuit", "collect your well-earned biscuit"],
      ["home",    "trot home, proud of yourself"],
    ],
  },
};

function initTasks(g) {
  g.tasks = {};
  for (const act in TASK_DEFS)
    for (const [id] of TASK_DEFS[act].tasks)
      g.tasks[id] = { done: false, act: +act };
}

function actComplete(g, act) {
  return TASK_DEFS[act].tasks.every(([id]) => g.tasks[id].done);
}

// zone/proximity checks that don't live in NPC logic — called every frame
function checkTaskZones(g, dt) {
  const C = g.charlie;
  const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

  // --- Act I ---
  if (!g.tasks.chicken.done && !C.carrying && g.itemAt("chicken", 380, 810, 100)) {
    g.completeTask("chicken");
    say(NPCS.man, "…where did the chicken go?", 2.6);
  }

  if (!g.tasks.letter.done && C.carrying === "letter" && near(NPCS.man.x, NPCS.man.y, 95)) {
    g.takeCarried();
    NPCS.man.state = "readLetter";
    say(NPCS.man, "oh! thank you Charlie", 2.2);
    g.spawnHearts(C.x, C.y - 70, 3);
    g.completeTask("letter");
  }

  if (!g.tasks.trowel.done && C.carrying === "trowel" && near(NPCS.lady.x, NPCS.lady.y, 95)) {
    g.takeCarried();
    say(NPCS.lady, "my trowel! good girl!!", 2.6);
    AudioKit.hearts();
    g.spawnHearts(C.x, C.y - 70, 6);
    g.completeTask("trowel");
  }

  // --- Act II ---
  if (!g.tasks.ball.done && C.carrying === "ball" && near(NPCS.kid.x, NPCS.kid.y, 95)) {
    g.takeCarried();
    NPCS.kid.happy = true;
    say(NPCS.kid, "MY BALL!! good dog!!", 2.6, true);
    AudioKit.hearts();
    g.spawnHearts(NPCS.kid.x, NPCS.kid.y - 80, 7);
    g.completeTask("ball");
  }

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

  if (!g.tasks.govet.done && g.act === 2 &&
      g.tasks.ball.done && g.tasks.icecream.done && g.tasks.tinydog2.done &&
      near(2570, 690, 170)) {
    g.completeTask("govet");
  }

  // --- Act III ---
  if (!g.tasks.biscuit.done && C.carrying === "biscuit") {
    g.completeTask("biscuit");
    say(NPCS.vetA, "what a brave patient!", 2.4);
  }

  if (!g.tasks.home.done &&
      ((C.carrying === "biscuit" && near(380, 830, 110)) || g.itemAt("biscuit", 380, 830, 110))) {
    g.completeTask("home");
    g.startEnding();
  }
}

// courage challenges: stand your ground, fill the meter, be brave
const COURAGE_ZONES = {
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
  vetdoor: {
    label: "the door is scary. be brave…",
    active: (g) => g.act === 3 && !g.tasks.vetdoor.done,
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
    active: (g) => g.act === 3 && g.tasks.vetdoor.done && !g.tasks.checkup.done,
    inside: (g) =>
      g.charlie.x > 2780 && g.charlie.x < 2960 &&
      g.charlie.y > 470 && g.charlie.y < 600,
    rate: 1 / 4,
    still: true, // must not move
    onDone: (g) => {
      g.completeTask("checkup");
      g.checkup.running = false;
      say(NPCS.vetB, "all done! SUCH a good girl!", 2.8, true);
      AudioKit.hearts();
      g.spawnHearts(g.charlie.x, g.charlie.y - 70, 8);
      // the well-earned biscuit appears by the counter
      g.dropItem("biscuit", 3140, 420);
      say(NPCS.vetA, "🦴 this is for you!", 3);
    },
  },
};
