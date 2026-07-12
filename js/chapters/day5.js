// DAY FIVE — market day. The lady has The List. You have Ambitions.
// (A high street full of butchers, bakers, pigeons and one dropped wallet.)

// ---- key coordinates, named once so the whole day reads cleanly ----
const D5POS = {
  ladyGap:   [2260, 1470],   // the lady's post — leads you in, waits for the shopping
  butcher:   [1900, 2030],   sitSpot:  [1900, 2100],
  bakery:    [2350, 2030],   charmSpot:[2350, 2100],
  tourist:   [2820, 2330],
  photoSpot: [2882, 2600],
  kid:       [2720, 2432],   coin:     [2900, 2502],   // the kid's coin, rim pool
  decoyA:    [2856, 2470],   decoyB:   [2938, 2432],   // other people's wishes
  counter:   [1932, 2004],                             // the butcher's sausage display
  stall1:    [2000, 2400],   baguette: [2000, 2470],
  stall2:    [2450, 2400],   wallet:   [2540, 2472],
  bell:      [1980, 1992],                             // the service bell (east end of the counter)
  coverSpot: [1988, 2028],   // where the bakery lady stands when she minds his till
  sulk:      [2260, 1300],   // the evicted pigeons regroup here, on the street
  doghouse:  [380, 830],     // where bells (and biscuits, and Charlies) belong
};

// the bakery display spots the revenge flock raids (the old peck spots)
const D5_RAID = [[2300, 2140], [2362, 2172], [2412, 2132]];

// day-5 transient state (reset in onEnter, rebuilt from what's done)
const D5 = {
  chaseT: 0,     // seconds left on the butcher's pursuit
  kidFretT: 2,   // the kid's lost-wish moping cadence
  // ---- the bell heist ----
  coverArrived: false,  // the bakery lady has reached his counter
  noticeT: 0,           // seconds of unanswered pecking before she notices
  shooT: 0,             // small beat between raiders landing and a home shoo
  saidPutAway: false,   // one-time "bell's put away" nudge at the bare counter
  saidCoverBounce: false, // one-time "hers is minding itself" banner
  saidGuardBounce: false, // one-time "he has legs" banner
  saidRaidLanded: false,  // one-time "grudge, redeployed" banner
  saidBellGone: false,    // the butcher's post-heist line, once
};

// pigeons + the two market tiny dogs are day-5 residents; their draw/update
// no-op on every other day (mirrors the day-7 party cast pattern).
function d5Pigeons() { return [NPCS.mktPigeon1, NPCS.mktPigeon2, NPCS.mktPigeon3]; }
function d5Dogs()    { return [NPCS.mktDog1, NPCS.mktDog2]; }

function d5ScatterPigeon(p) {
  if (p.fleeing || p.fled) return;
  p.fleeing = true;
  p.fx = p.x + (Math.random() - 0.5) * 280;
  if (AudioKit.poke) AudioKit.poke(0.5);
}

function d5FleeDog(g, d) {
  if (d.fleeing || d.fled) return;
  d.fleeing = true;
  say(d, "YIP!!", 1.4);
  if (AudioKit.yip) AudioKit.yip();
  if (AudioKit.poke) AudioKit.poke(0.6);
}

Chapters.register({
  id: 5,
  title: "DAY FIVE",
  subtitle: "market day",
  todoTitle: "to do (at the market)",
  ambience: { light: "noon", weather: "sun", mood: "market" },

  tasks: [
    ["gomarket",   "follow the lady to market (she has The List)"],
    ["sitbutcher", "sit nicely outside the butcher (the performance of a lifetime)"],
    ["wallet",     "return the dropped wallet (hero behaviour)"],
    ["pigeons2",   "clear the bakery of pigeons. again."],
    ["pastry",     "acquire a pastry via charm"],
    ["tinydogs",   "see off the tiny dog AND its associate (they're feeling brave)"],
    ["fountain",   "fish the kid's wish out of the fountain"],
    ["photo",      "pose for the tourist's photo (majestically)"],
    ["basket",     "deliver the baguette to the lady with honour"],
    ["bellsteal",  "the butcher's service bell. it dings. it must be yours"],
    ["bellhome",   "escort the bell home. it lives with you now"],
  ],

  // wallet, coins and baguette wait in the world (skipped on restore if done).
  // two of the fountain coins are strangers' wishes — sniff for the right one.
  // the counter sausage is stampede bait (the tiny dogs fear no mere woof today).
  items: [
    ["wallet",   D5POS.wallet[0],   D5POS.wallet[1],   "wallet"],
    ["coin",     D5POS.coin[0],     D5POS.coin[1],     "fountain"],
    ["coin",     D5POS.decoyA[0],   D5POS.decoyA[1],   "fountain"],
    ["coin",     D5POS.decoyB[0],   D5POS.decoyB[1],   "fountain"],
    // the sausage is bait twice over (the stampede, then the heist) — it
    // respawns until the LATER of its two jobs is done
    ["sausage",  D5POS.counter[0],  D5POS.counter[1],  "bellsteal"],
    ["baguette", D5POS.baguette[0], D5POS.baguette[1], "basket"],
  ],

  // the lady leads Charlie down through the market gap; the gate opens in a
  // do-step (skip-safe), the camera pans to the gap so it isn't off-screen.
  intro: [
    { do: (g) => { World.marketGateOpen = true; } },
    { pan: [2260, 1440] },
    { say: ["lady", "market day, Charlie. best behaviour, please.", 2.6] },
    { walk: ["lady", 2260, 1360, 130] },
    { walk: ["lady", D5POS.ladyGap[0], D5POS.ladyGap[1], 130] },
    { say: ["lady", "in we go — and we do NOT steal the sausages.", 2.4] },
    { do: (g) => { const l = NPCS.lady; l.x = D5POS.ladyGap[0]; l.y = D5POS.ladyGap[1]; l.state = "market"; l.dir = 1; } },
    { panBack: true },
  ],
  outro: [],

  onEnter(g, restored) {
    // today's gate is open no matter what — the intro do-step can be skipped or
    // (mid-day reload) never have run; the save may hold gate=false. Open it here.
    World.marketGateOpen = true;
    World.gateOpen = true;

    // --- shared cast that other days leave lying around: pin them out of frame ---
    const v = NPCS.vacuum;                       // the robot vacuum, still asleep
    v.defeated = true; v.state = "docked"; v.x = 1065; v.y = 330;
    const td = NPCS.tinydog;                      // the garden tiny dog — long gone home
    td.state = "home"; td.x = 1590; td.y = 260; td.fled1 = true; td.fled2 = true;
    const man = NPCS.man; man.state = "idle"; man.x = 700; man.y = 560; man.timer = 1e9;
    NPCS.vendor.scoopsLeft = 0; NPCS.vendor.timer = 1e9;

    // --- the lady: guide, then keeper of the market gap for the shopping ---
    const lady = NPCS.lady;
    lady.state = "market"; lady.dir = 1; lady.timer = 1e9; lady.bubble = null; lady.moving = false;
    if (restored) { lady.x = D5POS.ladyGap[0]; lady.y = D5POS.ladyGap[1]; }
    else          { lady.x = 2260; lady.y = 1240; }   // walks down during the intro

    // --- the kid, wishing into the fountain until the coin comes home ---
    const kid = NPCS.kid;
    kid.x = D5POS.kid[0]; kid.y = D5POS.kid[1]; kid.dir = 1; kid.timer = 1e9;
    kid.happy = g.tasks.fountain.done;

    // --- the shopkeepers and the tourist (new faces, day-5 only) ---
    const butcher = NPCS.butcher; butcher.active = true; butcher.x = D5POS.butcher[0]; butcher.y = D5POS.butcher[1]; butcher.dir = 1;
    const baker = NPCS.bakeryLady; baker.active = true; baker.x = D5POS.bakery[0]; baker.y = D5POS.bakery[1]; baker.dir = -1;
    const tour = NPCS.tourist; tour.active = true; tour.x = D5POS.tourist[0]; tour.y = D5POS.tourist[1]; tour.dir = 1; tour.armsUp = false;
    NPCS.shopperA.active = true; NPCS.shopperB.active = true;

    // --- the bakery pigeons: pecking the bakery (uncleared), sulking on the
    // street with a grudge (cleared, heist pending), or gone for good ---
    const pspots = D5_RAID;
    d5Pigeons().forEach((p, i) => {
      const cleared = g.tasks.pigeons2.done;
      p.fleeing = false; p.fled = cleared; p.flying = false;
      if (!cleared) {
        p.active = true; p.mode = null;
        p.x = pspots[i][0]; p.y = pspots[i][1]; p.dir = i % 2 ? 1 : -1; p.pecking = true;
      } else if (!g.tasks.bellsteal.done) {
        // the evicted flock, regrouped in plain sight — a tool with wings
        p.active = true; p.mode = "sulk"; p.pecking = true;
        p.x = D5POS.sulk[0] + (i - 1) * 46; p.y = D5POS.sulk[1] + (i % 2) * 26;
        p.dir = i % 2 ? 1 : -1;
      } else {
        p.active = false; p.mode = null; // revenge had; retired with honours
      }
    });

    // --- the tiny dog AND its associate, loitering by the stalls ---
    // emboldened by the crowd: the first woof each just gets yapped back at
    const dspots = [[2060, 2500], [2500, 2500]];
    d5Dogs().forEach((d, i) => {
      const seenOff = g.tasks.tinydogs.done;
      d.active = !seenOff;
      d.fleeing = false; d.fled = seenOff; d.walk = 0; d.bravado = 1;
      d.x = dspots[i][0]; d.y = dspots[i][1]; d.dir = i ? -1 : 1; d.wanderT = 0;
    });

    // the butcher stands down from any half-finished pursuit
    D5.chaseT = 0;
    D5.kidFretT = 2;
    butcher.state = "idle"; butcher.walk = 0;

    // --- the bell heist: everyone back to their marks, nudges re-armed ---
    baker.guard = "post";
    D5.coverArrived = false; D5.noticeT = 0; D5.shooT = 0;
    D5.saidPutAway = false; D5.saidCoverBounce = false; D5.saidGuardBounce = false;
    D5.saidRaidLanded = false; D5.saidBellGone = false;
    // the bell itself is dynamic (its existence depends on TWO tasks, so it
    // can't live in the items array). rebuild it wherever the tasks say it is:
    if (!g.items.some((i) => i.kind === "bell") && g.charlie.carrying !== "bell") {
      if (g.tasks.bellhome.done) g.dropItem("bell", 404, 856);           // installed at home
      else if (g.tasks.bellsteal.done) g.dropItem("bell", g.charlie.x + 30, g.charlie.y); // mid-escort quit
      else if (g.tasks.pigeons2.done) g.dropItem("bell", D5POS.bell[0], D5POS.bell[1]);   // out on the counter
      // (pigeons2 undone: the bell is put away — it doesn't exist yet)
    }
  },

  onUpdate(g, dt, t) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // ---- gomarket: you followed her into the high street (x-check matters:
    // a forward-advance start leaves Charlie in the park, already y>1900) ----
    if (!g.tasks.gomarket.done && World.marketGateOpen && C.x > 1780 && C.y > 1920) {
      g.completeTask("gomarket");
      g.banner("into the market. sausages. everywhere. focus, Charlie.");
    }

    // ---- wallet: sniff it out by stall 2, carry it to the tourist ----
    if (!g.tasks.wallet.done && C.carrying === "wallet" && near(D5POS.tourist[0], D5POS.tourist[1], 110)) {
      g.takeCarried();
      say(NPCS.tourist, "my wallet!! what a professional.", 2.8, true);
      AudioKit.hearts && AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 70, 6);
      g.completeTask("wallet");
    }

    // ---- pigeons2: approaching (or barking near) scatters the loiterers ----
    if (!g.tasks.pigeons2.done) {
      let fledN = 0;
      for (const p of d5Pigeons()) {
        if (p.fled) { fledN++; continue; }
        if (!p.fleeing && near(p.x, p.y, 150)) d5ScatterPigeon(p);
      }
      if (fledN >= 3) {
        g.completeTask("pigeons2");
        g.banner("bakery cleared of pigeons. the eternal war continues.");
      }
    }

    // ---- pastry: eat the hard-won croissant (flavour; the task's already ticked) ----
    const pastry = g.items.find((i) => i.kind === "pastry");
    if (pastry && (pastry.held || near(pastry.x, pastry.y, 54))) {
      if (pastry.held) g.takeCarried(); else g.removeItem(pastry);
      AudioKit.munch && AudioKit.munch();
      g.spawnHearts(C.x, C.y - 58, 5);
      g.banner("one (1) croissant. gone. no regrets. flaky, though.");
    }

    // ---- the butcher's scrap: a quiet, illicit snack ----
    const scrap = g.items.find((i) => i.kind === "scrap");
    if (scrap && (scrap.held || near(scrap.x, scrap.y, 54))) {
      if (scrap.held) g.takeCarried(); else g.removeItem(scrap);
      AudioKit.munch && AudioKit.munch();
      g.spawnHearts(C.x, C.y - 58, 4);
      g.banner("scrap acquired. wife: not told. (heroic discretion.)");
    }

    // ---- the butcher's pursuit: a large cross man is a tiny dog's nightmare ----
    const butcher = NPCS.butcher;
    if (butcher.state === "d5chase") {
      stepToward(butcher, C.x, C.y, 165, dt);
      butcher.moving = true; butcher.walk += dt * 8;
      // the stampede: any loitering tiny dog in his path bolts for the gap
      for (const d of d5Dogs())
        if (!d.fled && !d.fleeing && d.active &&
            Math.hypot(butcher.x - d.x, butcher.y - d.y) < 180) d5FleeDog(g, d);
      D5.chaseT -= dt;
      // 0.8s of lunge before a catch can land — grabbing the bait right under
      // his nose must start a chase, not end one (same grace as the day-1 cook)
      const caught = D5.chaseT < 8.2 && Math.hypot(butcher.x - C.x, butcher.y - C.y) < 55;
      if (caught || D5.chaseT <= 0) {
        const baitStillNeeded = !g.tasks.tinydogs.done || !g.tasks.bellsteal.done;
        if (caught && C.carrying === "sausage") {
          g.takeCarried();
          if (baitStillNeeded) g.dropItem("sausage", D5POS.counter[0], D5POS.counter[1]);
          say(butcher, "…mine, I believe. the NERVE.", 2.6, true);
        } else {
          say(butcher, "…the DIGNITY of the thing.", 2.4);
        }
        // any sausage dropped mid-chase goes back on the counter with him
        const loose = g.items.find((i) => i.kind === "sausage" && !i.held);
        if (loose && baitStillNeeded) {
          g.removeItem(loose);
          if (!g.itemAt("sausage", D5POS.counter[0], D5POS.counter[1], 8))
            g.dropItem("sausage", D5POS.counter[0], D5POS.counter[1]);
        }
        butcher.state = "d5return";
      }
    } else if (butcher.state === "d5return") {
      butcher.moving = true; butcher.walk += dt * 6;
      if (stepToward(butcher, D5POS.butcher[0], D5POS.butcher[1], 110, dt) < 8) {
        butcher.state = "idle"; butcher.dir = 1;
        // home again — and the counter is one bell lighter
        if (g.tasks.bellsteal.done && !g.tasks.bellhome.done && !D5.saidBellGone) {
          D5.saidBellGone = true;
          say(butcher, "…the BELL as well. the sheer NERVE of the dog. (…keep it. it suits you.)", 3.6);
        }
      }
    }

    // ================= the bell heist =================
    const baker = NPCS.bakeryLady;

    // the bell, self-healing wherever the tasks say it should be (a dropped
    // or quit-on bell must never strand the chain — day-6 chicken precedent)
    if (!g.items.some((i) => i.kind === "bell") && C.carrying !== "bell") {
      if (g.tasks.bellhome.done) {
        if (!g.itemAt("bell", 404, 856, 8)) g.dropItem("bell", 404, 856);
      } else if (g.tasks.bellsteal.done) g.dropItem("bell", C.x + 30, C.y);
      else if (g.tasks.pigeons2.done) g.dropItem("bell", D5POS.bell[0], D5POS.bell[1]);
    }

    // nosing the bare counter before the pigeons are dealt with: a pointer
    if (!g.tasks.pigeons2.done && !D5.saidPutAway && near(D5POS.bell[0], D5POS.bell[1], 130)) {
      D5.saidPutAway = true;
      say(butcher, "bell's put away till those pigeons clear off my street.", 2.8);
    }

    if (g.tasks.pigeons2.done && !g.tasks.bellsteal.done) {
      // ---- the cover: his chase starts, she minds his till ----
      if (baker.guard === "post") {
        if (butcher.state === "d5chase") {
          baker.guard = "cover"; D5.coverArrived = false; D5.noticeT = 0;
          say(baker, "go on, chase her — I've got your till.", 2.4);
        }
      } else if (baker.guard === "cover") {
        if (!D5.coverArrived) {
          baker.moving = true; baker.walk = (baker.walk || 0) + dt * 7;
          if (stepToward(baker, D5POS.coverSpot[0], D5POS.coverSpot[1], 170, dt) < 8) {
            D5.coverArrived = true; baker.dir = -1;
          }
        }
        // hand-back: he's home and idle again, nothing to mind
        if (butcher.state === "idle" &&
            Math.hypot(butcher.x - D5POS.butcher[0], butcher.y - D5POS.butcher[1]) < 14) {
          baker.guard = "recall";
          say(baker, "all quiet. NOTHING happened.", 2.2);
        }
        // raiders pecking her unminded display: she notices in a beat
        if (d5Pigeons().some((p) => p.mode === "peck")) {
          D5.noticeT += dt;
          if (D5.noticeT > 1.2) {
            baker.guard = "recall";
            say(baker, "the ÉCLAIRS—", 2, true);
            if (AudioKit.startle) AudioKit.startle();
          }
        }
      } else if (baker.guard === "recall") {
        baker.moving = true; baker.walk = (baker.walk || 0) + dt * 7;
        if (stepToward(baker, D5POS.bakery[0], D5POS.bakery[1], 170, dt) < 8) {
          baker.guard = "post"; baker.dir = -1; D5.noticeT = 0;
        }
      }

      // ---- the flock: sulks on the street, raids on YOUR say-so ----
      for (let i = 0; i < 3; i++) {
        const p = d5Pigeons()[i];
        if (p.active === false && p.mode) p.active = true;
        if (p.mode === "sulk") {
          p.flying = false; p.pecking = true;
          const hx = D5POS.sulk[0] + (i - 1) * 46, hy = D5POS.sulk[1] + (i % 2) * 26;
          if (Math.hypot(p.x - hx, p.y - hy) > 4) stepToward(p, hx, hy, 60, dt);
        } else if (p.mode === "raid") {
          p.flying = true; p.pecking = false;
          if (stepToward(p, D5_RAID[i][0], D5_RAID[i][1], 260, dt) < 8) {
            p.mode = "peck"; p.flying = false; p.pecking = true;
            D5.shooT = 0.8;   // even a home shoo lets them LAND first (readability)
            if (!D5.saidRaidLanded && baker.guard !== "post") {
              D5.saidRaidLanded = true;
              g.banner("the pigeons you evicted, redeployed. today the grudge works for YOU.");
            }
          }
        } else if (p.mode === "home") {
          p.flying = true; p.pecking = false;
          if (stepToward(p, D5POS.sulk[0] + (i - 1) * 46, D5POS.sulk[1] + (i % 2) * 26, 260, dt) < 8)
            p.mode = "sulk";
        }
      }
      // a raid against a MINDED bakery gets exactly nowhere
      if (d5Pigeons().some((p) => p.mode === "peck") && baker.guard === "post") {
        D5.shooT -= dt;
        if (D5.shooT <= 0) {
          say(baker, "NOT today, gentlemen.", 2, true);
          for (const p of d5Pigeons()) if (p.mode === "peck" || p.mode === "raid") p.mode = "home";
        }
      }
    } else if (g.tasks.bellsteal.done) {
      // heist done: the flock retires; a stranded cover walks home
      for (const p of d5Pigeons()) {
        if (p.mode === "sulk") { p.active = false; p.mode = null; }
        else if (p.mode === "raid" || p.mode === "peck") p.mode = "home";
        else if (p.mode === "home" &&
                 Math.hypot(p.x - D5POS.sulk[0], p.y - D5POS.sulk[1]) < 90) { p.active = false; p.mode = null; }
        else if (p.mode === "home") { p.flying = true; stepToward(p, D5POS.sulk[0], D5POS.sulk[1], 260, dt); }
      }
      if (baker.guard && baker.guard !== "post") {
        baker.moving = true;
        if (stepToward(baker, D5POS.bakery[0], D5POS.bakery[1], 170, dt) < 8) {
          baker.guard = "post"; baker.dir = -1;
        }
      }
    }

    // ---- bellhome: the long escort ends at the doghouse (carried in, or
    // dropped within the radius — the day-3 biscuit convention) ----
    if (g.tasks.bellsteal.done && !g.tasks.bellhome.done &&
        ((C.carrying === "bell" && near(D5POS.doghouse[0], D5POS.doghouse[1], 110)) ||
         g.itemAt("bell", D5POS.doghouse[0], D5POS.doghouse[1], 110))) {
      if (C.carrying === "bell") g.takeCarried();
      else { const b = g.items.find((i) => i.kind === "bell" && !i.held); if (b) g.removeItem(b); }
      g.dropItem("bell", 404, 856);   // its spot now. forever.
      if (AudioKit.braveDing) AudioKit.braveDing();
      if (AudioKit.hearts) AudioKit.hearts();
      g.spawnHearts(404, 830, 6, "🔔");
      g.completeTask("bellhome");
      g.banner("the bell lives here now. you may ring it whenever you like. (you will.)");
    }
    // ================= end bell heist =================

    // ---- tinydogs: both must scurry north past the gap (y<1560) ----
    if (!g.tasks.tinydogs.done) {
      let goneN = 0;
      for (const d of d5Dogs()) if (d.fled) goneN++;
      if (goneN >= 2) {
        g.completeTask("tinydogs");
        g.banner("both seen off at once. the butcher helped. he doesn't know that.");
      }
    }

    // ---- the kid mopes over the lost wish until it's fished out ----
    if (!g.tasks.fountain.done && C.carrying !== "coin") {
      D5.kidFretT -= dt;
      if (D5.kidFretT <= 0 && near(D5POS.kid[0], D5POS.kid[1], 260)) {
        D5.kidFretT = 9 + Math.random() * 3;
        say(NPCS.kid, ["dropped my wish in there. it was a GOOD one, too.",
                       "it's the one with the scratch. they all look the same…"][Math.floor(Math.random() * 2)], 2.8);
      }
    }

    // ---- fountain: wade the rim, sniff out the RIGHT coin, bring the wish home ----
    if (!g.tasks.fountain.done && C.carrying === "coin" && near(D5POS.kid[0], D5POS.kid[1], 120)) {
      g.takeCarried();
      NPCS.kid.happy = true;
      say(NPCS.kid, "…the wish was for a puppy, you know. you'll do.", 3.4, true);
      AudioKit.hearts && AudioKit.hearts();
      g.spawnHearts(NPCS.kid.x, NPCS.kid.y - 80, 7);
      g.completeTask("fountain");
      g.banner("wish retrieved. wish, arguably, already granted.");
    }

    // ---- photo: the tourist raises the camera whenever you hit your mark ----
    if (!g.tasks.photo.done) {
      const onMark = near(D5POS.photoSpot[0], D5POS.photoSpot[1], 110);
      NPCS.tourist.armsUp = onMark;
      NPCS.tourist.dir = C.x > NPCS.tourist.x ? 1 : -1;
    }

    // ---- basket: carry the baguette ALL the way back to the lady at the gap ----
    // (radius 150: the gap spans x 2180-2340 and the old 120 could miss a
    //  Charlie hugging its east edge; the park gap also lets her route around
    //  the lady entirely, which is why the grab banner + scent name the target)
    if (!g.tasks.basket.done && C.carrying === "baguette" && near(D5POS.ladyGap[0], D5POS.ladyGap[1], 150)) {
      g.takeCarried();
      say(NPCS.lady, "…not a single tooth mark. Charlie, I'm astonished.", 3.2, true);
      AudioKit.hearts && AudioKit.hearts();
      g.spawnHearts(C.x, C.y - 70, 8);
      g.completeTask("basket");
    }
  },

  onBark(g) {
    const C = g.charlie;
    const near = (x, y, r) => Math.hypot(C.x - x, C.y - y) < r;

    // a good loud woof scatters the bakery pigeons…
    if (!g.tasks.pigeons2.done)
      for (const p of d5Pigeons())
        if (!p.fleeing && !p.fled && near(p.x, p.y, 260)) d5ScatterPigeon(p);

    // the sulking flock: these are not pigeons that scatter. these are pigeons
    // WAITING FOR A SIGNAL. a woof within earshot deploys the grudge at the
    // bakery display — where it lands depends on who's minding the éclairs.
    if (g.tasks.pigeons2.done && !g.tasks.bellsteal.done) {
      let deployed = false;
      for (const p of d5Pigeons()) {
        if (p.mode !== "sulk" || Math.hypot(C.x - p.x, C.y - p.y) > 220) continue;
        p.mode = "raid";
        deployed = true;
      }
      if (deployed) {
        say(NPCS.mktPigeon2, "coo. (at LAST.)", 1.6);
        if (AudioKit.poke) AudioKit.poke(0.5);
      }
    }

    // the installed bell: barking near it DINGS it. this serves no purpose.
    if (g.tasks.bellhome.done) {
      const b = g.items.find((i) => i.kind === "bell" && !i.held);
      if (b && Math.hypot(C.x - b.x, C.y - b.y) < 140) {
        if (AudioKit.braveDing) AudioKit.braveDing();
        g.spawnHearts(b.x, b.y - 14, 1, "🔔");
      }
    }

    // …and the tiny dogs? feeling brave today. the first woof gets sass back;
    // it takes a second to actually move each one. (a stampeding butcher is faster.)
    if (!g.tasks.tinydogs.done)
      for (const d of d5Dogs())
        if (!d.fleeing && !d.fled && d.active && near(d.x, d.y, 220)) {
          if (d.bravado > 0) {
            d.bravado--;
            say(d, "yip! yip! (not scared.)", 1.6);
            if (AudioKit.yip) AudioKit.yip();
          } else d5FleeDog(g, d);
        }
  },

  onGrab(g, kind) {
    if (kind === "wallet") say(NPCS.tourist, "is that— my WALLET?!", 2.2, true);
    if (kind === "baguette") {
      say(NPCS.lady, "carry it NICELY, please.", 2.0);
      g.banner("to the lady at the market gap — and not a single tooth mark.");
    }

    // the sausage: bait, and the butcher knows EXACTLY who took it.
    // (it stays bait for the bell heist even after the stampede is done)
    if (kind === "sausage" && (!g.tasks.tinydogs.done || !g.tasks.bellsteal.done) &&
        NPCS.butcher.state !== "d5chase") {
      NPCS.butcher.state = "d5chase";
      D5.chaseT = 9;
      say(NPCS.butcher, "OI!! COME BACK WITH THAT—", 2.4, true);
      if (AudioKit.startle) AudioKit.startle();
      if (AudioKit.poke) AudioKit.poke(1);
    }

    // the bell: guarded by whoever is nearest — HIS post, or HER solidarity.
    // the grab only sticks when both keepers are genuinely elsewhere.
    if (kind === "bell" && !g.tasks.bellsteal.done) {
      const bx = D5POS.bell[0], by = D5POS.bell[1];
      const dButcher = Math.hypot(NPCS.butcher.x - bx, NPCS.butcher.y - by);
      const dBaker = Math.hypot(NPCS.bakeryLady.x - bx, NPCS.bakeryLady.y - by);
      if (Math.min(dButcher, dBaker) < 240) {
        g.takeCarried();
        g.dropItem("bell", bx, by);
        if (AudioKit.poke) AudioKit.poke(0.6);
        if (dButcher <= dBaker) {
          say(NPCS.butcher, "paws OFF the bell, madam.", 2.2, true);
          if (!D5.saidGuardBounce) {
            D5.saidGuardBounce = true;
            g.banner("guarded. of course. he has legs, though — and you know what makes them GO.");
          }
        } else {
          say(NPCS.bakeryLady, "not on MY watch, pet.", 2.2, true);
          if (!D5.saidCoverBounce) {
            D5.saidCoverBounce = true;
            g.banner("she's minding HIS counter. hers is minding itself.");
          }
        }
      } else {
        g.completeTask("bellsteal");
        if (AudioKit.braveDing) AudioKit.braveDing();
        g.spawnHearts(g.charlie.x, g.charlie.y - 60, 5, "🔔");
        g.banner("the bell is YOURS. now — home, with honour and at speed.");
      }
    }

    // fountain coins: strangers' wishes go straight back where they were.
    // (decoys always sit at their spots — they bounce back on every grab — so
    //  "was picked up from a decoy spot" is the reliable test, and the kid's
    //  coin stays acceptable even after being dropped and re-grabbed.)
    if (kind === "coin" && !g.tasks.fountain.done) {
      const held = g.items.find((i) => i.held);
      const isDecoy = held &&
        [D5POS.decoyA, D5POS.decoyB].some(([dx, dy]) => Math.hypot(held.x - dx, held.y - dy) < 30);
      if (isDecoy) {
        const [hx, hy] = [held.x, held.y];
        g.takeCarried();
        g.dropItem("coin", hx, hy);
        say(NPCS.kid, "…that's not mine. mine's got the scratch on it.", 2.6);
      } else {
        say(NPCS.kid, "that's IT! that's the one!!", 2.2, true);
      }
    }
  },

  // wet from the fountain, then shaking off next to someone: pure bonus hearts
  onShake(g, npc) {
    g.spawnHearts(npc.x, npc.y - 60, 3);
  },

  onTaskDone(g, id) {
    // the pigeons clear off → the bell comes out. and somewhere north of the
    // gap, three evictees regroup and start holding a grudge.
    if (id === "pigeons2" && !g.tasks.bellsteal.done) {
      if (!g.items.some((i) => i.kind === "bell") && g.charlie.carrying !== "bell")
        g.dropItem("bell", D5POS.bell[0], D5POS.bell[1]);
      say(NPCS.butcher, "right. pigeons gone. the bell comes back out.", 2.8);
      g.banner("a service bell has appeared at the butcher's. it dings. you hear it from HERE.");
      d5Pigeons().forEach((p, i) => {
        p.active = true; p.fleeing = false; p.flying = true; p.mode = "home";
        p.x = D5POS.sulk[0] + (i - 1) * 60; p.y = D5POS.sulk[1] - 240 - i * 40;
      });
    }
  },

  scents: [
    {
      id: "wallet",
      points: [[2712, 2244], [2660, 2308], [2612, 2366], [2572, 2418], [2548, 2458]],
      activeWhen: (g) => !g.tasks.wallet.done && g.charlie.carrying !== "wallet",
    },
    // the kid's coin among the strangers' coins — the nose knows which
    {
      id: "kidcoin",
      points: [[2758, 2446], [2804, 2464], [2848, 2482], [2878, 2494], [2896, 2500]],
      activeWhen: (g) => !g.tasks.fountain.done && g.charlie.carrying !== "coin",
    },
    // baguette in mouth: the nose points up the alley to the lady at the gap
    // (there are two ways out of the south — without this, "home" via the park
    //  gap walks the shopping right past nobody)
    {
      id: "ladygap",
      points: [[2125, 2150], [2125, 1980], [2140, 1820], [2185, 1660], [2235, 1525]],
      activeWhen: (g) => !g.tasks.basket.done && g.charlie.carrying === "baguette",
    },
    // bell in mouth: the long way home — alley, gap, street, garden, doghouse
    {
      id: "bellhome",
      points: [
        [2050, 1975], [2125, 1800], [2125, 1620], [2140, 1490], [2260, 1440],
        [2260, 1330], [2260, 1120], [2230, 930], [2120, 760], [1900, 700],
        [1600, 690], [1320, 672], [1140, 700], [900, 790], [620, 825], [460, 830],
      ],
      activeWhen: (g) => !g.tasks.bellhome.done && g.charlie.carrying === "bell",
    },
  ],

  courage: {
    // three still-zones, all live at once — proximity is folded into `active`
    // so the main.js "first-active-wins" loop only ever selects the one Charlie
    // is actually standing at. (Centres are 300px+ apart: mutually exclusive.)
    sitbutcher: {
      label: "sit nicely… hold the pose… you magnificent creature…",
      // no performance for a butcher who's mid-pursuit (or stomping back)
      active: (g) => !g.tasks.sitbutcher.done && NPCS.butcher.state === "idle" &&
        Math.hypot(g.charlie.x - D5POS.sitSpot[0], g.charlie.y - D5POS.sitSpot[1]) < 112,
      inside: (g) => Math.hypot(g.charlie.x - D5POS.sitSpot[0], g.charlie.y - D5POS.sitSpot[1]) < 92,
      rate: 1 / 3,
      still: true,
      onDone: (g) => {
        const C = g.charlie, b = NPCS.butcher;
        b.dir = C.x > b.x ? 1 : -1;
        say(b, "…go on then. don't tell the wife.", 2.8);
        g.dropItem("scrap", C.x + C.dir * 22, C.y - 4);
        g.completeTask("sitbutcher");
        g.banner("the performance of a lifetime. reviews: a scrap.");
      },
    },

    pastry: {
      label: "tilt the head… deploy the charm… almost…",
      // no charming an absent baker — she must be at her post (the guard
      // machine ALWAYS walks her back, so this can never strand the task)
      active: (g) => !g.tasks.pastry.done &&
        (NPCS.bakeryLady.guard || "post") === "post" &&
        Math.hypot(g.charlie.x - D5POS.charmSpot[0], g.charlie.y - D5POS.charmSpot[1]) < 112,
      inside: (g) => Math.hypot(g.charlie.x - D5POS.charmSpot[0], g.charlie.y - D5POS.charmSpot[1]) < 92,
      rate: 1 / 3,
      still: true,
      onDone: (g) => {
        const C = g.charlie, b = NPCS.bakeryLady;
        b.dir = C.x > b.x ? 1 : -1;
        say(b, "…fine. ONE croissant. that FACE.", 2.8);
        g.dropItem("pastry", C.x + C.dir * 22, C.y - 4);
        g.completeTask("pastry");
        g.banner("charm: deployed. croissant: acquired via diplomacy.");
      },
    },

    photo: {
      label: "hold it… majestically… hoooold…",
      active: (g) => !g.tasks.photo.done &&
        Math.hypot(g.charlie.x - D5POS.photoSpot[0], g.charlie.y - D5POS.photoSpot[1]) < 112,
      inside: (g) => Math.hypot(g.charlie.x - D5POS.photoSpot[0], g.charlie.y - D5POS.photoSpot[1]) < 92,
      rate: 1 / 3,
      still: true,
      onDone: (g) => {
        const tour = NPCS.tourist;
        tour.armsUp = true;
        setTimeout(() => { tour.armsUp = false; }, 2200); // shot taken, camera down
        if (AudioKit.camera) AudioKit.camera();
        say(tour, "majestic!! don't move— PERFECT.", 2.8, true);
        g.completeTask("photo");
        g.banner("the photo is majestic. she was always going to be.");
      },
    },
  },
});

// ---- day-5 NPCs, created up front (inert / off-screen until the day begins) ----
// helper: a chapter-gated human draw (armsUp for the camera/charm beats)
function d5DrawHuman(ctx, n, t) {
  if (G.chapter !== 5 || n.active === false) return;
  drawHuman(ctx, n.x, n.y, n.dir, t, n.spec, { walk: n.moving ? n.walk : 0, armsUp: n.armsUp });
}

addNPC("butcher", {
  chapter: 5, active: false, bubbleY: 118,
  spec: { shirt: "#a34b3f", pants: "#4f4a42", hair: "#3a2c20", beard: true, apron: "#f0e9db" },
  draw: d5DrawHuman,
});
addNPC("bakeryLady", {
  chapter: 5, active: false, bubbleY: 118, guard: "post",
  spec: { shirt: "#e0a3c0", pants: "#7a6a58", hairStyle: "bun", hair: "#5a4230", apron: "#f5eede" },
  draw: d5DrawHuman,
});
addNPC("tourist", {
  chapter: 5, active: false, bubbleY: 122,
  spec: { shirt: "#5aa0b0", pants: "#caa76a", hair: "#4a3a28", hat: "straw", camera: true },
  draw: d5DrawHuman,
});

// two background shoppers, drifting stall to stall
function d5Shopper(n, dt) {
  if (G.chapter !== 5 || n.active === false) return;
  n.wanderT = (n.wanderT || 0) - dt;
  if (n.wanderT <= 0) {
    n.wanderT = 2.5 + Math.random() * 3;
    n.tx = 1960 + Math.random() * 560;
    n.ty = 2300 + Math.random() * 240;
  }
  if (n.tx != null) stepToward(n, n.tx, n.ty, 46, dt);
}
addNPC("shopperA", {
  chapter: 5, active: false, bubbleY: 116, tx: null,
  spec: { shirt: "#8a7ab0", pants: "#6a5c4a", hairStyle: "long", hair: "#3a2c20", dress: true },
  update: (dt, t, g) => d5Shopper(NPCS.shopperA, dt),
  draw: d5DrawHuman,
});
addNPC("shopperB", {
  chapter: 5, active: false, bubbleY: 116, tx: null,
  spec: { shirt: "#c98a5a", pants: "#5a6a7a", hair: "#4a3a28" },
  update: (dt, t, g) => d5Shopper(NPCS.shopperB, dt),
  draw: d5DrawHuman,
});

// the bakery pigeons — peck idly, then flap off north when disturbed
function d5PigeonUpdate(n, dt) {
  if (G.chapter !== 5 || n.active === false) return;
  if (n.fleeing) {
    const dx = (n.fx != null ? n.fx : n.x) - n.x, dy = 1640 - n.y, d = Math.hypot(dx, dy);
    if (d > 6) { n.x += (dx / d) * 260 * dt; n.y += (dy / d) * 260 * dt; if (Math.abs(dx) > 2) n.dir = dx > 0 ? 1 : -1; }
    if (n.y < 1720) { n.active = false; n.fled = true; n.fleeing = false; }
  }
}
function d5PigeonDraw(ctx, n, t) {
  if (G.chapter !== 5 || n.active === false) return;
  // `flying` is the revenge flock's wings-out pose (chapter-driven flight,
  // no d5PigeonUpdate involvement — `fleeing` would double-move them)
  drawPigeon(ctx, n.x, n.y, n.dir, t, { pecking: n.pecking && !n.fleeing && !n.flying, fleeing: n.fleeing || n.flying });
}
addNPC("mktPigeon1", { active: false, kind: "pigeon", update: (dt) => d5PigeonUpdate(NPCS.mktPigeon1, dt), draw: d5PigeonDraw });
addNPC("mktPigeon2", { active: false, kind: "pigeon", update: (dt) => d5PigeonUpdate(NPCS.mktPigeon2, dt), draw: d5PigeonDraw });
addNPC("mktPigeon3", { active: false, kind: "pigeon", update: (dt) => d5PigeonUpdate(NPCS.mktPigeon3, dt), draw: d5PigeonDraw });

// the two market tiny dogs — yap by the stalls, bolt north through the gap
function d5DogUpdate(n, dt) {
  if (G.chapter !== 5 || n.active === false) return;
  if (n.fleeing) {
    // straight up the butcher-bakery alley (x 2080-2170 is clear of facades)
    stepToward(n, 2125, 1490, 240, dt);
    n.walk += dt * 10;
    if (n.y < 1560) { n.active = false; n.fled = true; n.fleeing = false; say(n, "hmph.", 1.4); }
    return;
  }
  n.wanderT = (n.wanderT || 0) - dt;
  if (n.wanderT <= 0) {
    n.wanderT = 1.6 + Math.random() * 2;
    n.tx = 2000 + Math.random() * 520; n.ty = 2440 + Math.random() * 110;
    if (Math.random() < 0.4) { say(n, "yip yip!", 1.3); if (AudioKit.yip) AudioKit.yip(); }
  }
  if (n.tx != null) stepToward(n, n.tx, n.ty, 58, dt);
}
function d5DogDraw(ctx, n, t) {
  if (G.chapter !== 5 || n.active === false) return;
  drawTinyDog(ctx, n.x, n.y, n.dir, t, { walk: n.walk, yapping: !n.fleeing });
}
addNPC("mktDog1", { active: false, kind: "tinydog", walk: 0, bubbleY: 46, update: (dt) => d5DogUpdate(NPCS.mktDog1, dt), draw: d5DogDraw });
addNPC("mktDog2", { active: false, kind: "tinydog", walk: 0, bubbleY: 46, update: (dt) => d5DogUpdate(NPCS.mktDog2, dt), draw: d5DogDraw });
