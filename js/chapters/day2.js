// DAY TWO — the street. The gate is open. There is ice cream out there.
// (Ported from the old Act II, enriched: a bench granny, a lucky coin, a mail
//  van that had it coming, and one small human who needs walking home.)
// govet has MOVED to Day 3, where it belongs.

// ---- day-2 transient state (reset in onEnter, rebuilt from what's done) ----
const D2 = {
  vanBarks: 0,   // barks landed on the mail van (0..3)
};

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
    ["ball",     "return the kid's ball (a professional retrieval)"],
    ["granny",   "say hi to the bench granny"],
    ["coin",     "find the vendor's lucky coin (it rolled. coins roll.)"],
    ["mailvan",  "bark at the mail van (it deserves it)"],
    ["walkkid",  "walk the kid home like a professional"],
    ["tinydog2", "see off the tiny dog. again."],
    ["icecream", "acquire an ice cream (you've earned it)"],
  ],

  items: [
    ["ball",      2302, 1072, "ball"],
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

  // dotted trail leading down to the lucky coin under the bench
  scents: [
    {
      id: "coin2",
      activeWhen: (g) => !g.tasks.coin.done && g.charlie.carrying !== "coin",
      points: [[1884, 764], [1812, 858], [1742, 952], [1702, 1006]],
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

    // ---- the mail van: parked and insolent, or long since fled east ----
    const van = NPCS.mailvan;
    D2.vanBarks = g.tasks.mailvan.done ? 3 : 0;
    if (g.tasks.mailvan.done) { van.active = false; van.state = "gone"; }
    else { van.active = true; van.state = "idle"; van.x = 1500; van.y = 640; van.dir = 1; }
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

    // walk the kid home: once the ball's back, they trail you to their door
    if (g.tasks.ball.done && !g.tasks.walkkid.done) {
      const kid = NPCS.kid;
      if (Math.hypot(kid.x - C.x, kid.y - C.y) > 60) stepToward(kid, C.x, C.y, 150, dt);
      if (Math.hypot(kid.x - D2_DOOR.x, kid.y - D2_DOOR.y) < 85) {
        kid.x = D2_DOOR.x; kid.y = D2_DOOR.y; kid.dir = -1;
        say(kid, "this is me!! thanks Charlie!!", 3, true);
        AudioKit.hearts();
        g.spawnHearts(kid.x, kid.y - 90, 6);
        g.completeTask("walkkid");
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
    // an empty-mouthed E next to the granny = a very good hello (mirrors digging)
    if (kind === "grannyPet" && !g.tasks.granny.done) {
      g.takeCarried();
      say(NPCS.grannyBench, "ooh, hello you. good GIRL.", 2.8);
      AudioKit.hearts();
      g.spawnHearts(NPCS.grannyBench.x, NPCS.grannyBench.y - 46, 5);
      g.completeTask("granny");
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

// the bench granny — a new face, stooped and lovely, in her Sunday skirt
addNPC("grannyBench", {
  active: false, bubbleY: 96,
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
