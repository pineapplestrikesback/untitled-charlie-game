// Everyone Charlie shares her world with, and how they feel about
// being barked at. Each NPC is a little state machine.

function makeNPC(x, y, spec, extra = {}) {
  return Object.assign({
    x, y, dir: 1, walk: 0, moving: false,
    state: "idle", timer: 0,
    bubble: null, bubbleT: 0,
    spec,
  }, extra);
}

function say(npc, text, dur = 2.2, big = false) {
  npc.bubble = text;
  npc.bubbleT = dur;
  npc.bubbleBig = big;
}

function stepToward(npc, tx, ty, speed, dt) {
  const dx = tx - npc.x, dy = ty - npc.y;
  const d = Math.hypot(dx, dy);
  if (d > 3) {
    npc.x += (dx / d) * speed * dt;
    npc.y += (dy / d) * speed * dt;
    if (Math.abs(dx) > 2) npc.dir = dx > 0 ? 1 : -1;
    npc.walk += dt * speed * 0.06;
    npc.moving = true;
  } else {
    npc.moving = false;
  }
  return d;
}

const NPCS = {
  // your human: beard, glasses, red shirt, master of the barbecue
  man: makeNPC(700, 560, {
    shirt: "#b2543f", pants: "#5f6d7d", hair: "#6a4a32",
    beard: true, glasses: true,
  }),

  // your other human: long curls, tends the flowers
  lady: makeNPC(320, 1020, {
    shirt: "#5c6f8a", pants: "#8a7660", hair: "#6a4630", hairStyle: "long",
  }),

  postman: makeNPC(-300, -300, {
    shirt: "#4a6a94", pants: "#3d5878", hairStyle: "cap", hat: "#3d5878",
  }, { active: false, barks: 0, droppedLetter: false }),

  tinydog: makeNPC(260, 960, null, { yapping: true, fled1: false, fled2: false }),

  vacuum: makeNPC(560, 660, null, {
    active: true, angle: 0, defeated: false,
    homeX: 560, homeY: 660,
  }),

  vendor: makeNPC(2080, 420, {
    shirt: "#f7f3ea", pants: "#8a7660", hairStyle: "bun", hair: "#4a3826",
    apron: "#f2b8cf",
  }, { scoopsLeft: 1 }),

  kid: makeNPC(1720, 1010, {
    shirt: "#e8b23a", pants: "#b2543f", hair: "#3f3128", size: 0.68,
  }, { happy: false }),

  vetA: makeNPC(3060, 430, {
    shirt: PAL.vetTeal, pants: "#7fa8a0", hairStyle: "bun", hair: "#2f2620",
  }, { greeted: false }),

  vetB: makeNPC(2840, 470, {
    shirt: PAL.vetTeal, pants: "#7fa8a0", hairStyle: "long", hair: "#7a4a28",
  }, { greeted: false }),
};

// chapters place their own NPCs (ducks, geese, a horrible goose…) with this.
// kind drives the default draw/behaviour; a per-npc draw/update override wins.
function addNPC(key, npc) {
  NPCS[key] = Object.assign({
    x: 0, y: 0, dir: 1, walk: 0, moving: false,
    state: "idle", timer: 0, bubble: null, bubbleT: 0, active: true,
  }, npc);
  return NPCS[key];
}

// The existing cast keep their bespoke looks as per-npc draw overrides, so the
// draw loop below can stay data-driven. (Visuals are byte-for-byte the same.)
NPCS.lady.bubbleY = 110;
NPCS.lady.draw = (ctx, l, t) => {
  const kneel = l.state === "idle";
  ctx.save();
  if (kneel) { ctx.translate(l.x, l.y); ctx.scale(1, 0.82); ctx.translate(-l.x, -l.y); }
  drawHuman(ctx, l.x, l.y, l.dir, t, l.spec, { walk: l.moving ? l.walk : 0 });
  ctx.restore();
};

NPCS.postman.draw = (ctx, pm, t) => {
  drawHuman(ctx, pm.x, pm.y, pm.dir, t, pm.spec, { walk: pm.moving || pm.state === "flee" ? pm.walk : 0 });
  ctx.save();
  ctx.translate(pm.x, pm.y);
  ctx.scale(pm.dir, 1);
  ctx.fillStyle = "#c89a62";
  rr(ctx, -26, -58, 18, 22, 5);
  ctx.fill();
  ctx.restore();
};

NPCS.tinydog.bubbleY = 46;
NPCS.tinydog.draw = (ctx, td, t) => {
  drawTinyDog(ctx, td.x, td.y, td.dir, t, {
    walk: td.walk, yapping: td.state === "idle" || td.state === "street",
  });
};

NPCS.vacuum.draw = (ctx, v, t) => {
  drawVacuum(ctx, v.x, v.y, t, { active: v.active && !v.defeated });
  if (v.state === "docked") {
    ctx.fillStyle = "rgba(74,66,56,0.5)";
    ctx.font = "12px 'Avenir Next', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("zzz", v.x, v.y - 34);
  }
};

NPCS.vendor.draw = (ctx, vd, t) =>
  drawHuman(ctx, vd.x, vd.y, vd.dir, t, vd.spec, { armsUp: vd.state === "grumble" });

NPCS.kid.bubbleY = 95;
NPCS.kid.draw = (ctx, k, t) => {
  const hop = k.happy ? Math.abs(Math.sin(k.bounce || 0)) * 10 : 0;
  drawHuman(ctx, k.x, k.y - hop, k.dir, t, k.spec, { armsUp: k.happy });
  if (!k.happy) {
    ctx.fillStyle = "#7ab8d4";
    ell(ctx, k.x + 8, k.y - 78 + Math.abs(Math.sin(t * 2.5)) * 6, 2.5, 4);
    ctx.fill();
  }
};

// ------------------------------------------------------------------
function updateNPCs(dt, t, g) {
  for (const key in NPCS) {
    const n = NPCS[key];
    if (n.bubbleT > 0) { n.bubbleT -= dt; if (n.bubbleT <= 0) n.bubble = null; }
    n.timer -= dt;
    n.moving = false;
    // chapter-added NPCs bring their own brains
    if (n.update && n.active !== false) n.update(dt, t, g);
  }

  const C = g.charlie;

  // ---- the man ----
  const man = NPCS.man;
  if (man.state === "idle") {
    man.dir = man.x > 800 ? -1 : 1;
    if (man.timer < 0) { man.timer = 4 + Math.random() * 4; if (Math.random() < 0.3) say(man, "🎵"); }
  } else if (man.state === "chase") {
    const d = stepToward(man, C.x, C.y, 150, dt);
    man.chaseT -= dt;
    // the catch only counts once the chase has actually RUN a beat (0.8s) —
    // a point-blank snap must lunge, not end the same frame it began
    const caught = d < 60 && man.chaseT < (man.chaseT0 || 4.5) - 0.8;
    if (man.chaseT <= 0 || caught) {
      man.state = "return";
      man.caughtHer = caught;
      say(man, caught ? "…fine." : "🙄", 2);
    }
  } else if (man.state === "return") {
    if (stepToward(man, 700, 560, 90, dt) < 6) man.state = "idle";
  } else if (man.state === "readLetter") {
    man.timer2 = (man.timer2 || 0) + dt;
    if (man.timer2 > 1.2 && !man.saidVet) { say(man, "the vet. tomorrow.", 3); man.saidVet = true; AudioKit.poke(0.4); }
  } else if (man.state === "toVet") {
    walkConvoy(man, [[1000, 660], [1280, 660], [2450, 640], [2545, 590]], 130, dt);
  }

  // ---- the lady ----
  const lady = NPCS.lady;
  if (lady.state === "idle") {
    lady.dir = -1;
    if (lady.timer < 0 && !g.tasks.trowel.done) {
      lady.timer = 5 + Math.random() * 3;
      say(lady, "where is that trowel…?", 2.6);
    }
  } else if (lady.state === "toVet") {
    walkConvoy(lady, [[700, 900], [1000, 700], [1280, 700], [2450, 740], [2545, 790]], 130, dt);
  }

  // ---- postman ----
  const pm = NPCS.postman;
  if (pm.active) {
    if (pm.state === "arrive") {
      if (stepToward(pm, 470, 620, 110, dt) < 8) {
        pm.state = "sort";
        say(pm, "📬", 2);
      }
    } else if (pm.state === "sort") {
      pm.dir = -1;
      // he just… stands there. menacingly. sorting mail.
    } else if (pm.state === "flee") {
      const d = stepToward(pm, 1330, 680, 260, dt);
      pm.walk += dt * 8;
      if (d < 20) { pm.active = false; pm.x = -500; }
    }
  }

  // ---- tiny dog ----
  const td = NPCS.tinydog;
  if (td.state === "idle") {
    // pesters the garden
    td.wanderT = (td.wanderT || 0) - dt;
    if (td.wanderT <= 0) {
      td.wanderT = 1.5 + Math.random() * 2;
      td.tx = 200 + Math.random() * 250;
      td.ty = 900 + Math.random() * 120;
      if (Math.random() < 0.4) { say(td, "yip yip!", 1.4); AudioKit.yip(); }
    }
    if (td.tx) stepToward(td, td.tx, td.ty, 60, dt);
    const dC = Math.hypot(C.x - td.x, C.y - td.y);
    if (dC < 110) fleeTinyDog1(g);
  } else if (td.state === "flee1") {
    const d = stepToward(td, 1244, 690, 300, dt);
    td.walk += dt * 10;
    if (td.x > 1235) {
      // slips between the pickets, the little rat
      td.state = "street";
      td.x = 1870; td.y = 690;
      if (!td.fled1) { td.fled1 = true; g.completeTask("tinydog1"); }
    }
  } else if (td.state === "street") {
    td.dir = C.x > td.x ? 1 : -1;
    if (td.timer < 0) { td.timer = 2 + Math.random() * 2; say(td, "yip!", 1.2); if (g.chapter >= 2) AudioKit.yip(); }
    if (g.chapter >= 2) {
      const dC = Math.hypot(C.x - td.x, C.y - td.y);
      if (dC < 110) fleeTinyDog2(g);
    }
  } else if (td.state === "flee2") {
    const d = stepToward(td, 1590, 260, 300, dt);
    td.walk += dt * 10;
    if (d < 14) {
      td.state = "home";
      if (!td.fled2) { td.fled2 = true; g.completeTask("tinydog2"); }
      say(td, "hmph.", 2);
    }
  } else if (td.state === "home") {
    td.dir = -1;
  }

  // ---- vacuum ----
  const v = NPCS.vacuum;
  if (v.active && !v.defeated) {
    v.angle += dt * 0.7;
    v.x = v.homeX + Math.cos(v.angle) * 130;
    v.y = v.homeY + Math.sin(v.angle * 1.3) * 70;
  } else if (v.defeated && v.state !== "docked") {
    if (stepToward(v, 1065, 330, 120, dt) < 10) { v.state = "docked"; }
  }

  // ---- vendor ----
  const vd = NPCS.vendor;
  if (vd.state === "grumble") {
    vd.timer2 = (vd.timer2 || 0) + dt;
    vd.dir = C.x > vd.x ? 1 : -1;
    if (vd.timer2 > 3) { vd.state = "idle"; vd.timer2 = 0; }
  } else {
    vd.dir = -1;
    if (vd.timer < 0) { vd.timer = 6 + Math.random() * 4; say(vd, "🍦", 1.8); }
  }

  // ---- kid ----
  const kid = NPCS.kid;
  if (!kid.happy) {
    if (kid.timer < 0 && g.chapter >= 2) { kid.timer = 4 + Math.random() * 2; say(kid, "my ball…", 2.4); }
  } else {
    kid.bounce = (kid.bounce || 0) + dt * 9;
  }

  // ---- vet ladies ----
  for (const key of ["vetA", "vetB"]) {
    const vl = NPCS[key];
    if (g.chapter === 3) {
      const dC = Math.hypot(C.x - vl.x, C.y - vl.y);
      if (dC < 85 && !vl.greeted && g.tasks.vetdoor.done) {
        vl.greeted = true;
        say(vl, "ooh, hello sweetheart!", 2.6);
        AudioKit.hearts();
        g.spawnHearts(C.x, C.y - 70, 5);
        if (NPCS.vetA.greeted && NPCS.vetB.greeted) g.completeTask("ladies");
      }
    }
  }
  // vetB conducts the checkup
  const vb = NPCS.vetB;
  if (g.checkup.running) {
    stepToward(vb, C.x + 70, C.y + 6, 90, dt);
    vb.dir = -1;
  } else if (g.tasks.checkup.done && vb.x > 2900) {
    // she went to fetch the biscuit — stands by the counter
    vb.dir = -1;
  }

  // (chapter-placed NPCs drive themselves — n.update runs once, in the header loop)
}

function walkConvoy(npc, waypoints, speed, dt) {
  npc.wp = npc.wp || 0;
  if (npc.wp >= waypoints.length) { npc.moving = false; return; }
  const [tx, ty] = waypoints[npc.wp];
  if (stepToward(npc, tx, ty, speed, dt) < 10) npc.wp++;
}

function fleeTinyDog1(g) {
  const td = NPCS.tinydog;
  if (td.state !== "idle") return;
  td.state = "flee1";
  say(td, "YIP!!", 1.5);
  AudioKit.yip();
  AudioKit.poke(0.6);
}

function fleeTinyDog2(g) {
  const td = NPCS.tinydog;
  if (td.state !== "street") return;
  td.state = "flee2";
  say(td, "YIP YIP!!", 1.5);
  AudioKit.yip();
  AudioKit.poke(0.6);
}

// ------------------------------------------------------------------
// bark reactions
function handleBark(g) {
  const C = g.charlie;
  const near = (n, r) => Math.hypot(C.x - n.x, C.y - n.y) < r;

  // postman: three barks and he's done
  const pm = NPCS.postman;
  if (pm.active && pm.state === "sort" && near(pm, 300)) {
    pm.barks++;
    AudioKit.startle();
    if (pm.barks === 1) say(pm, "!", 1.2, true);
    else if (pm.barks === 2) say(pm, "nice doggy…?", 1.6);
    if (pm.barks >= 3 && !pm.droppedLetter) {
      pm.droppedLetter = true;
      say(pm, "OKAY OKAY!", 1.5, true);
      g.dropItem("letter", pm.x - 20, pm.y + 10);
      pm.state = "flee";
      g.completeTask("postman");
    }
  }

  // tiny dog scares easily
  if (NPCS.tinydog.state === "idle" && near(NPCS.tinydog, 240)) fleeTinyDog1(g);
  if (g.chapter >= 2 && NPCS.tinydog.state === "street" && near(NPCS.tinydog, 240)) fleeTinyDog2(g);

  // vendor drops a scoop (a day-2 mechanic only — no phantom scoops later)
  const vd = NPCS.vendor;
  if (g.chapter === 2 && vd.scoopsLeft > 0 && near(vd, 230)) {
    vd.scoopsLeft--;
    vd.state = "grumble";
    say(vd, "MY SCOOP!", 2, true);
    AudioKit.startle();
    g.dropItem("scoop", vd.x + 40 + Math.random() * 40, vd.y + 170);
  }

  // the man tuts at indoor voices
  if (near(NPCS.man, 160) && NPCS.man.state === "idle" && Math.random() < 0.5) {
    say(NPCS.man, "indoor voice, Charlie", 2);
  }

  // kid giggles
  if (near(NPCS.kid, 200) && NPCS.kid.happy) say(NPCS.kid, "hehe!", 1.5);

  // vet ladies think it's adorable
  if (g.chapter === 3) {
    for (const key of ["vetA", "vetB"]) {
      if (near(NPCS[key], 200)) say(NPCS[key], "big voice!", 1.6);
    }
  }
}

// ------------------------------------------------------------------
// data-driven: iterate NPCS, dispatch on a per-npc draw override or `kind`.
// inactive NPCs are skipped; the default is drawn (humans via spec).
function drawOneNPC(ctx, n, t) {
  // day-locked NPCs (n.chapter) only render on their own day, even if a day
  // transition forgot to deactivate them
  if (n.chapter && G.chapter !== n.chapter) return;
  if (n.draw) {
    n.draw(ctx, n, t);
  } else {
    switch (n.kind) {
      case "tinydog":
        drawTinyDog(ctx, n.x, n.y, n.dir, t, { walk: n.walk, yapping: n.yapping }); break;
      case "duck":
        drawDuck(ctx, n.x, n.y, n.dir, t, { swimming: n.swimming }); break;
      case "goose":
        drawGoose(ctx, n.x, n.y, n.dir, t, { honking: n.honking, menacing: n.menacing }); break;
      case "pigeon":
        drawPigeon(ctx, n.x, n.y, n.dir, t, { pecking: n.pecking, fleeing: n.fleeing }); break;
      case "squirrel":
        drawSquirrel(ctx, n.x, n.y, n.dir, t, { bounding: n.bounding || n.moving }); break;
      case "kitten":
        drawKitten(ctx, n.x, n.y, n.dir, t, { sitting: n.sitting }); break;
      default:
        if (n.spec) drawHuman(ctx, n.x, n.y, n.dir, t, n.spec, {
          walk: n.moving ? n.walk : 0, armsUp: n.armsUp,
        });
    }
  }
  if (n.drawExtra) n.drawExtra(ctx, n, t);
  if (n.bubble) drawBubble(ctx, n.x, n.y - (n.bubbleY || 118), n.bubble, { big: n.bubbleBig });
}

function drawNPCs(list, t) {
  const out = [];
  for (const key in NPCS) {
    const n = NPCS[key];
    if (n.active === false) continue;
    if (n.chapter && G.chapter !== n.chapter) continue;   // day-locked, wrong day
    if (!inView(n.x, n.y, 320)) continue;                 // far off-camera
    out.push({ y: n.y, draw: (ctx) => drawOneNPC(ctx, n, t) });
  }
  return out;
}
