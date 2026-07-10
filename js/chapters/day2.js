// DAY TWO — the street. The gate is open. There is ice cream out there.
// (Ported from the old Act II: ball, ice cream, and the tiny dog. Again.)
// govet has MOVED to Day 3, where it belongs.
Chapters.register({
  id: 2,
  title: "DAY TWO",
  subtitle: "the street",
  todoTitle: "to do (on the street)",
  ambience: { light: "noon", weather: null, mood: "street" },

  tasks: [
    ["ball",     "help the kid find their ball"],
    ["icecream", "acquire an ice cream (you've earned it)"],
    ["tinydog2", "see off the tiny dog. again."],
  ],

  items: [
    ["ball", 2302, 1072, "ball"],
  ],

  intro: [],
  outro: [],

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

    if (g.tasks.ball.done) NPCS.kid.happy = true;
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
});
