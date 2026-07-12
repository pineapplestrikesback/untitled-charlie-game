// Untitled Charlie Game — main loop.
// It is a lovely morning in the garden, and you are a very good dog.
(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const G = {
    state: "title", // title | play | ending
    chapter: 1,     // current day (1..7). G.act is a legacy alias, see below.
    playT: 0,
    dayT: 0,        // seconds since the current day started
    charlie: {
      x: 460, y: 880, dir: 1, walk: 0,
      barking: 0, fear: 0, proud: 0, carrying: null,
      idleT: 0, wet: 0, hat: null, lying: false,
    },
    items: [],
    particles: [],
    barkRings: [],
    courage: { zoneKey: null, value: 0, visible: false },
    checkup: { running: false },
    cam: { x: 0, y: 0, zoom: 1 },
    tasks: {},
    todoOpen: false,
    bannerT: 0,
    bones: new Set(),   // ids of bones dug up
    dug: new Set(),     // ids of non-bone dig spots already opened (runtime only)
    fearT: 0,           // this-frame fear accumulator (chapters call addFear)
    advanceT: -1,       // >0 counts down to the day-complete auto-advance
    sniffing: false,
    touchSniff: false,
    cardUp: false,      // day title card on screen
    dig: null,          // { t, spot } while digging
    cutscene: { active: false },
    thunderT: 0,
    viewW: 0, viewH: 0,
  };
  window.G = G; // for curious consoles
  // legacy alias: old code (npcs.js, etc.) reads g.act; it just means the day.
  Object.defineProperty(G, "act", { get() { return G.chapter; }, configurable: true });

  const inputBlocked = () => G.cutscene.active || G.cardUp || !!G.dig;

  initTasks(G);
  Chapters.boot();

  // ---------------- game API used by npcs/tasks/chapters ----------------
  const spawnItem = (kind, x, y) => G.items.push({ kind, x, y, held: false });
  G.dropItem = (kind, x, y) => spawnItem(kind, x, y);
  G.removeItem = (it) => { G.items = G.items.filter((i) => i !== it); };
  G.itemAt = (kind, x, y, r) =>
    G.items.some((i) => i.kind === kind && !i.held && Math.hypot(i.x - x, i.y - y) < r);
  G.takeCarried = () => {
    G.items = G.items.filter((i) => !i.held);
    G.charlie.carrying = null;
  };
  G.addFear = (v) => { if (v > G.fearT) G.fearT = v; };

  G.spawnHearts = (x, y, n, glyph = "♥") => {
    for (let i = 0; i < n; i++) {
      G.particles.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y + (Math.random() - 0.5) * 20,
        vy: -30 - Math.random() * 30,
        vx: (Math.random() - 0.5) * 24,
        life: 1.4 + Math.random() * 0.5,
        maxLife: 1.8,
        size: 14 + Math.random() * 10,
        glyph,
        color: glyph === "♥" ? "#e8788a" : "#e8b23a",
      });
    }
  };

  G.banner = (html) => {
    const el = document.getElementById("banner");
    el.innerHTML = html;
    el.classList.remove("hidden");
    G.bannerT = 3.2;
  };

  G.completeTask = (id) => {
    const task = G.tasks[id];
    if (!task || task.done) return;
    task.done = true;
    AudioKit.taskDone();
    const def = TASK_DEFS[task.act] && TASK_DEFS[task.act].tasks.find(([tid]) => tid === id);
    if (def) G.banner(`<span class="strike">${def[1]}</span> &nbsp;✓`);
    G.charlie.proud = Math.max(G.charlie.proud, 2.5);
    renderTodo();
    const ch = Chapters.current();
    if (ch && ch.onTaskDone) ch.onTaskDone(G, id);
    Save.write(G);
    // when the whole day's list is ticked off, drift into the next day
    if (G.state === "play" && chapterComplete(G, G.chapter)) G.advanceT = 0.8;
  };

  G.startEnding = () => {
    if (G.state === "ending") return;
    G.state = "ending";
    if (G.syncTouchUI) G.syncTouchUI();
    G.finished = true;
    Save.write(G); // remember the week is done — no dead "continue" later
    AudioKit.fanfare();
    G.spawnHearts(G.charlie.x, G.charlie.y - 80, 12);
    setTimeout(showEnding, 900);
  };

  // let chapters.js poke the to-do UI (they live outside this closure)
  G.renderTodo = () => renderTodo();
  G.openTodo = (s) => openTodo(s);
  G.toggleTodo = (f) => toggleTodo(f);

  // ---------------- input ----------------
  const keys = {};
  window.addEventListener("keydown", (e) => {
    if (["Tab", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
      e.preventDefault();
    if (G.state === "title") { titleKey(); return; }
    if (G.state === "ending") {
      if (e.key.toLowerCase() === "r") location.reload();
      return;
    }
    if (e.repeat) return;
    keys[e.key.toLowerCase()] = true;
    if (G.cutscene.active) { Cutscene.skip(); return; }
    if (G.cardUp) return;
    if (e.key === "Tab") toggleTodo();
    if (e.key === " ") bark();
    if (e.key.toLowerCase() === "e") grabOrDrop();
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
  // cmd-tabbing away strands held keys "down" (their keyup fires in another
  // app) and Charlie walks on alone — let go of everything on focus loss
  window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  // one tap/click handler for every surface (pointerdown fires for touch too);
  // taps on real buttons (continue / new game / day chips) keep their own clicks
  window.addEventListener("pointerdown", (e) => {
    const onButton = e.target && e.target.closest && e.target.closest("button");
    if (G.state === "title") { if (!onButton) titleKey(); return; }
    if (G.state === "play" && G.cutscene.active) { Cutscene.skip(); return; }
    if (G.state === "ending" && G.endShownAt && performance.now() - G.endShownAt > 1500)
      location.reload();
  });

  // ---------------- touch controls ----------------
  const isTouch = window.matchMedia("(pointer: coarse)").matches ||
                  "ontouchstart" in window || location.search.includes("touch");
  G.isTouch = isTouch; // chapters phrase their tutorial nudges around this
  G.touch = { id: null, sx: 0, sy: 0, dx: 0, dy: 0, active: false };
  // buttons + joystick only belong on the play field — not over the title card
  const syncTouchUI = () => {
    if (isTouch) document.getElementById("touch-ui").classList.toggle("hidden", G.state !== "play");
  };
  G.syncTouchUI = syncTouchUI;
  if (isTouch) {
    document.getElementById("todo-hint").classList.add("hidden");
    document.querySelector("#title-screen .press").textContent = "tap to start";
    document.querySelector("#title-screen .controls").textContent =
      "drag — move · WOOF! — bark · ✋ — grab · 👃 — sniff · 📝 — to-do list";
    document.getElementById("ending-restart").textContent = "tap to play again";

    const joy = document.getElementById("joy");
    const knob = document.getElementById("joy-knob");
    const JR = 52; // joystick radius in px

    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault(); // title/ending/cutscene taps are the pointerdown handler's job
      if (G.state !== "play") return;
      if (G.todoOpen) toggleTodo(false); // touching the world puts the list away…
      if (G.touch.id !== null) return;   // …and the same drag keeps moving Charlie
      const t = e.changedTouches[0];
      G.touch.id = t.identifier;
      G.touch.sx = t.clientX; G.touch.sy = t.clientY;
      G.touch.dx = 0; G.touch.dy = 0; G.touch.active = true;
      joy.classList.remove("hidden");
      joy.style.left = t.clientX + "px";
      joy.style.top = t.clientY + "px";
      knob.style.transform = "translate(-50%, -50%)";
    }, { passive: false });

    canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== G.touch.id) continue;
        let dx = (t.clientX - G.touch.sx) / JR;
        let dy = (t.clientY - G.touch.sy) / JR;
        const m = Math.hypot(dx, dy);
        if (m > 1) {
          dx /= m; dy /= m;
          // floating stick: past full deflection the anchor trails the finger,
          // so reversing direction never needs a re-grip (and a stick planted
          // at the screen edge walks itself back into reach)
          G.touch.sx = t.clientX - dx * JR;
          G.touch.sy = t.clientY - dy * JR;
          joy.style.left = G.touch.sx + "px";
          joy.style.top = G.touch.sy + "px";
        }
        G.touch.dx = dx; G.touch.dy = dy;
        knob.style.transform = `translate(calc(-50% + ${dx * JR}px), calc(-50% + ${dy * JR}px))`;
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== G.touch.id) continue;
        G.touch.id = null; G.touch.active = false;
        G.touch.dx = 0; G.touch.dy = 0;
        joy.classList.add("hidden");
      }
    };
    canvas.addEventListener("touchend", endTouch);
    canvas.addEventListener("touchcancel", endTouch);

    // pointer events so the buttons also answer mice/styluses on touch laptops;
    // preventDefault keeps the compatibility click from double-firing
    const bindBtn = (id, fn) => {
      document.getElementById(id).addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (G.state === "play" && !inputBlocked()) fn();
      });
    };
    bindBtn("btn-bark", bark);
    bindBtn("btn-grab", grabOrDrop);
    bindBtn("btn-todo", toggleTodo);

    // sniff is a hold button, not a tap
    const sniffBtn = document.getElementById("btn-sniff");
    const sniffOn = (e) => { e.preventDefault(); e.stopPropagation(); G.touchSniff = true; sniffBtn.classList.add("on"); };
    const sniffOff = () => { G.touchSniff = false; sniffBtn.classList.remove("on"); };
    sniffBtn.addEventListener("pointerdown", sniffOn);
    sniffBtn.addEventListener("pointerup", sniffOff);
    sniffBtn.addEventListener("pointercancel", sniffOff);
    sniffBtn.addEventListener("pointerleave", sniffOff);
  }

  // ---------------- title screen ----------------
  const daySpawn = (n) => ({
    1: { x: 460, y: 880 }, 2: { x: 1700, y: 900 }, 3: { x: 1700, y: 900 },
    4: { x: 640, y: 1500 }, 5: { x: 2260, y: 1500 },
  }[n] || { x: 460, y: 880 });

  // all three ways into play (new / continue / replay) come through here,
  // and each sets G.state = "play" first — so this is where the touch UI wakes
  function hideTitle() {
    document.getElementById("title-screen").classList.add("hidden");
    syncTouchUI();
  }

  function mkBtn(label, cls, fn) {
    const b = document.createElement("button");
    b.className = "tbtn" + (cls ? " " + cls : "");
    b.textContent = label;
    b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
    return b;
  }

  function setupTitle() {
    const tb = document.getElementById("title-buttons");
    const press = document.querySelector("#title-screen .press");
    tb.innerHTML = "";
    if (!Save.has()) { tb.classList.add("hidden"); return; }
    const d = Save.read();
    tb.classList.remove("hidden");
    if (d.finished) {
      // the week is complete — offer replays, not a dead "continue"
      press.textContent = isTouch ? "tap to relive the week" : "press any key to relive the week";
      tb.appendChild(mkBtn("▶ play again (day 1)", "primary", () => replayDay(1)));
      tb.appendChild(mkBtn("＋ fresh start (clears bones)", "small", newGame));
      const chips = document.createElement("div");
      chips.className = "chips";
      const top = Math.max(...Object.keys(TASK_DEFS).map(Number));
      for (let day = 1; day <= top; day++) chips.appendChild(mkBtn("day " + day, "small", () => replayDay(day)));
      tb.appendChild(chips);
      return;
    }
    press.textContent = isTouch ? "tap to continue" : "press any key to continue";
    tb.appendChild(mkBtn("▶ continue (day " + d.chapter + ")", "primary", continueGame));
    tb.appendChild(mkBtn("＋ new game", "small", newGame));
    if (d.chapter > 1) {
      const chips = document.createElement("div");
      chips.className = "chips";
      for (let day = 1; day < d.chapter; day++) chips.appendChild(mkBtn("day " + day, "small", () => replayDay(day)));
      tb.appendChild(chips);
    }
  }

  function titleKey() {
    const d = Save.read();
    if (d && d.finished) replayDay(1);
    else if (d) continueGame();
    else newGame();
  }

  function resetCharlie(x, y) {
    const C = G.charlie;
    C.x = x; C.y = y; C.dir = 1; C.carrying = null;
    C.fear = 0; C.proud = 0; C.wet = 0; C.lying = false; C.barking = 0;
  }

  function setFlags(gate, park, market, party) {
    World.gateOpen = gate; World.vetDoorOpen = false;
    World.parkGateOpen = park; World.marketGateOpen = market; World.partyMode = party;
  }

  function newGame() {
    AudioKit.ensure();
    Save.clear();
    G.state = "play";
    hideTitle();
    G.finished = false;
    initTasks(G);
    G.items = []; G.bones = new Set(); G.dug = new Set();
    G.charlie.hat = null;
    resetCharlie(460, 880);
    setFlags(false, false, false, false);
    Chapters.start(1);
  }

  function continueGame() {
    AudioKit.ensure();
    const d = Save.read();
    if (!d) { newGame(); return; }
    G.state = "play";
    hideTitle();
    G.finished = !!d.finished;
    initTasks(G);
    for (const id in d.tasks) if (G.tasks[id]) G.tasks[id].done = !!d.tasks[id];
    G.bones = new Set(d.bones || []);
    G.dug = new Set(d.bones || []); // found bones' mounds stay filled in
    G.items = [];
    const f = d.flags || {};
    setFlags(!!f.gateOpen, !!f.parkGateOpen, !!f.marketGateOpen, !!f.partyMode);
    World.vetDoorOpen = !!f.vetDoorOpen;
    const sp = (d.charlie && typeof d.charlie.x === "number") ? d.charlie : daySpawn(d.chapter);
    resetCharlie(sp.x, sp.y);
    G.charlie.hat = f.partyMode ? "party" : null;
    Chapters.start(d.chapter, { restored: true });
    // If we're continuing INTO an already-finished day — tab closed during the
    // outro, or the last available day was completed — the usual auto-advance
    // (armed only in completeTask) never fires on restore, and Charlie would be
    // stranded on a done day with nowhere to go. Re-arm it here. On the final
    // day this rolls straight into the ending. Wait out the title card first.
    if (G.state === "play" && chapterComplete(G, d.chapter)) G.advanceT = 3.0;
  }

  function replayDay(n) {
    AudioKit.ensure();
    G.state = "play";
    hideTitle();
    initTasks(G);
    // days before n stay done; day n onward start fresh (bones are kept)
    for (const id in TASK_DEFS)
      if (+id < n) for (const [tid] of TASK_DEFS[id].tasks) if (G.tasks[tid]) G.tasks[tid].done = true;
    const saved = Save.read();
    G.finished = !!(saved && saved.finished);
    G.bones = new Set((saved && saved.bones) || []);
    G.dug = new Set((saved && saved.bones) || []);
    G.items = [];
    G.charlie.hat = null;
    setFlags(n >= 2, n >= 4, n >= 5, false);
    const sp = daySpawn(n);
    resetCharlie(sp.x, sp.y);
    Chapters.start(n);
  }

  // ---------------- bark ----------------
  function bark() {
    if (inputBlocked()) return;
    const C = G.charlie;
    if (C.barking > 0) return;
    C.barking = 0.28;
    AudioKit.bark(true);
    G.barkRings.push({ x: C.x + C.dir * 40, y: C.y - 46, r: 12, alpha: 0.9 });
    handleBark(G);
    const ch = Chapters.current();
    if (ch && ch.onBark) ch.onBark(G);
    // barking at scary things helps. obviously.
    if (G.courage.zoneKey && COURAGE_ZONES[G.courage.zoneKey] && COURAGE_ZONES[G.courage.zoneKey].inside(G))
      G.courage.value = Math.min(1, G.courage.value + 0.07);
  }

  // ---------------- grab / drop / dig ----------------
  function grabOrDrop() {
    if (inputBlocked()) return;
    const C = G.charlie;
    if (C.carrying) {
      const it = G.items.find((i) => i.held);
      if (it) {
        it.held = false;
        it.x = C.x + C.dir * 52;
        it.y = C.y - 4;
      }
      C.carrying = null;
      AudioKit.drop();
      return;
    }
    let best = null, bestD = 80;
    for (const it of G.items) {
      if (it.held) continue;
      const d = Math.hypot(it.x - C.x, it.y - C.y);
      if (d < bestD) { best = it; bestD = d; }
    }
    if (best) {
      best.held = true;
      C.carrying = best.kind;
      AudioKit.grab();
      AudioKit.poke(0.4);
      const ch = Chapters.current();
      if (ch && ch.onGrab) ch.onGrab(G, best.kind);
      return;
    }
    // nothing in reach? maybe there's something buried here
    const spot = DigSpots.under(G);
    if (spot) { G.dig = { t: 1.2, spot }; (AudioKit.dig || AudioKit.grab)(); }
  }

  // ---------------- collision ----------------
  function dynamicColliders() {
    const cols = [];
    for (const g of World.gates) if (!World[g.flag]) cols.push({ x: g.x, y: g.y, w: g.w, h: g.h });
    return cols;
  }

  function collide(px, py, r) {
    const all = World.colliders.concat(dynamicColliders());
    let x = px, y = py;
    for (const c of all) {
      const nx = Math.max(c.x, Math.min(x, c.x + c.w));
      const ny = Math.max(c.y, Math.min(y, c.y + c.h));
      const dx = x - nx, dy = y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 0.001;
        const push = (r - d) / d;
        x += dx * push;
        y += dy * push;
      }
    }
    return [x, y];
  }

  // ---------------- update ----------------
  function update(dt, t) {
    if (G.state !== "play" && G.state !== "ending") return;
    G.playT += dt;
    if (G.state === "play") G.dayT += dt;
    const C = G.charlie;

    G.sniffing = G.state === "play" && !inputBlocked() && (!!keys["q"] || G.touchSniff);
    C.sprinting = false; // re-earned every frame in the movement block below

    // digging locks Charlie in place for a moment, kicking up dirt
    if (G.dig) {
      C.movingNow = false;
      G.dig.t -= dt;
      if (Math.random() < dt * 26) {
        G.particles.push({
          x: C.x + (Math.random() - 0.5) * 30, y: C.y - 2,
          vx: (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 50,
          life: 0.5, maxLife: 0.5, size: 9, glyph: "・", color: "#8a6038",
        });
      }
      if (G.dig.t <= 0) { const spot = G.dig.spot; G.dig = null; DigSpots.finish(G, spot); }
    }

    if (G.state === "play" && !inputBlocked()) {
      // movement
      let mx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
      let my = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0);
      let sprint = keys["shift"];
      if (G.touch.active) {
        const m = Math.hypot(G.touch.dx, G.touch.dy);
        if (m > 0.18) {
          mx = G.touch.dx; my = G.touch.dy;
          if (m > 0.92) sprint = true; // push to the edge for zoomies
        }
      }
      // wading: the shallows are for splashing in (waterAt arrives with the park)
      const water = World.waterAt ? World.waterAt(C.x, C.y) : null;
      G.wading = water === "shallow";

      const len = Math.hypot(mx, my);
      C.movingNow = len > 0;
      // chapters need to know about zoomies (the kitten has OPINIONS on fast)
      C.sprinting = sprint && len > 0;
      if (len > 0) {
        mx /= len; my /= len;
        let speed = (sprint ? 350 : 225) * (1 - C.fear * 0.4) *
          (G.sniffing ? 0.55 : 1) * (G.wading ? 0.72 : 1);
        C.x += mx * speed * dt;
        C.y += my * speed * dt;
        if (mx !== 0) C.dir = mx > 0 ? 1 : -1;
        C.walk += dt * speed * 0.055;
        C.idleT = 0;
        if (sprint && !G.sniffing && Math.random() < 0.3) {
          G.particles.push({
            x: C.x - C.dir * 30, y: C.y, vx: -C.dir * 20, vy: -8,
            life: 0.5, maxLife: 0.5, size: 10, glyph: "・", color: "#c9bda0",
          });
        }
      } else {
        C.idleT += dt;
      }
      [C.x, C.y] = collide(C.x, C.y, 17);
      C.x = Math.max(50, Math.min(World.width - 50, C.x));
      C.y = Math.max(60, Math.min(World.height - 30, C.y));

      if (G.wading) {
        C.wet = Math.min(1, C.wet + dt * 0.7);
        if (C.movingNow && Math.random() < dt * 9) {
          G.particles.push({
            x: C.x + (Math.random() - 0.5) * 34, y: C.y + 4,
            vx: (Math.random() - 0.5) * 50, vy: -50 - Math.random() * 40,
            life: 0.45, maxLife: 0.45, size: 9, glyph: "・", color: "#a7d2e0",
          });
          if (Math.random() < 0.15 && AudioKit.splash) AudioKit.splash();
        }
      } else if (C.wet > 0.5) {
        // out of the pond, soaking — the moment anyone is tragically close,
        // the shake happens. it is involuntary. she is a dog.
        let victim = null;
        for (const key in NPCS) {
          const n = NPCS[key];
          if (!n.spec || n.active === false) continue;
          if (n.chapter && G.chapter !== n.chapter) continue; // same gate the draw loop uses
          if (Math.hypot(n.x - C.x, n.y - C.y) < 130) { victim = n; break; }
        }
        if (victim) {
          C.shakeT = 0.8;
          C.wet = 0.15;
          say(victim, ["CHARLIE!! 💦", "ah!! wet dog!!", "nooo my cardigan!"][Math.floor(Math.random() * 3)], 2, true);
          if (AudioKit.shake) AudioKit.shake();
          for (let i = 0; i < 14; i++) {
            G.particles.push({
              x: C.x + (Math.random() - 0.5) * 40, y: C.y - 20 - Math.random() * 30,
              vx: (Math.random() - 0.5) * 160, vy: -30 - Math.random() * 60,
              life: 0.6, maxLife: 0.6, size: 9, glyph: "・", color: "#a7d2e0",
            });
          }
          const ch = Chapters.current();
          if (ch && ch.onShake) ch.onShake(G, victim);
        }
      }
      C.shakeT = Math.max(0, (C.shakeT || 0) - dt);
    }

    C.barking = Math.max(0, C.barking - dt);
    C.proud = Math.max(0, C.proud - dt);
    C.wet = Math.max(0, C.wet - dt / 20); // dries over ~20s

    // fear is accumulated by chapters (addFear); recompute the target each frame
    G.fearT = 0;
    Ambience.update(dt, t);
    updateNPCs(dt, t, G);
    if (G.state === "play" && !G.cutscene.active) {
      const ch = Chapters.current();
      if (ch && ch.onUpdate) ch.onUpdate(G, dt, t);
    }
    Cutscene.update(dt, t);

    const fearTarget = Math.max(0, Math.min(1, G.fearT));
    C.fear += (fearTarget - C.fear) * Math.min(1, dt * 4);
    if (C.fear > 0.5 && Math.random() < dt * 0.7) AudioKit.whine();

    // courage zones (only while actually playing the day)
    if (G.state === "play" && !G.cutscene.active) {
      let activeZone = null;
      for (const key in COURAGE_ZONES) {
        if (COURAGE_ZONES[key].active(G)) { activeZone = key; break; }
      }
      G.courage.zoneKey = activeZone;
      if (activeZone) {
        const z = COURAGE_ZONES[activeZone];
        const inside = z.inside(G);
        G.checkup.running = activeZone === "checkup" && inside;
        // temptation zones fail if you grab the very thing you're resisting
        // (the gag fires once per grab — not sixty times a second)
        if (z.temptation && z.guardItem && C.carrying === z.guardItem) {
          G.courage.value = 0;
          if (G.courage.tempted !== z.guardItem) {
            G.courage.tempted = z.guardItem;
            G.banner(z.failText || "…you ate it. it's fine. she's still a good girl.");
          }
        } else if (inside && (!z.still || !C.movingNow)) {
          G.courage.tempted = null;
          G.courage.value = Math.min(1, G.courage.value + z.rate * dt);
          if (G.courage.value >= 1) {
            AudioKit.braveDing();
            G.spawnHearts(C.x, C.y - 80, 6, "✦");
            z.onDone(G);
            G.courage.value = 0;
          }
        } else {
          G.courage.tempted = null;
          G.courage.value = Math.max(0, G.courage.value - dt * 0.25);
        }
        const el = document.getElementById("courage");
        if (inside) {
          el.classList.remove("hidden");
          el.querySelector(".courage-label").textContent = z.label;
          document.getElementById("courage-fill").style.width = `${G.courage.value * 100}%`;
        } else el.classList.add("hidden");
      } else {
        G.checkup.running = false;
        document.getElementById("courage").classList.add("hidden");
      }
    } else {
      G.checkup.running = false;
      document.getElementById("courage").classList.add("hidden");
    }

    // day complete → drift into the next day after the last jingle
    if (G.advanceT > 0) {
      G.advanceT -= dt;
      if (G.advanceT <= 0) { G.advanceT = -1; Chapters.advance(); }
    }

    // held item follows the mouth (drawn there, keep coords roughly synced)
    const held = G.items.find((i) => i.held);
    if (held) { held.x = C.x + C.dir * 46; held.y = C.y - 44; }

    // particles & rings
    for (const p of G.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    for (const ring of G.barkRings) { ring.r += 320 * dt; ring.alpha -= dt * 2.2; }
    G.barkRings = G.barkRings.filter((r) => r.alpha > 0);

    // proud sparkles while carrying the biscuit
    if (C.carrying === "biscuit" && Math.random() < dt * 6)
      G.spawnHearts(C.x, C.y - 60, 1, "✦");

    // banner timer
    if (G.bannerT > 0) {
      G.bannerT -= dt;
      if (G.bannerT <= 0) document.getElementById("banner").classList.add("hidden");
    }
    if (G.todoAutoT > 0) {
      G.todoAutoT -= dt;
      if (G.todoAutoT <= 0 && G.todoOpen) toggleTodo(false);
    }

    // camera — follows Charlie, unless a cutscene has taken the reins
    G.viewW = canvas.clientWidth / G.cam.zoom;
    G.viewH = canvas.clientHeight / G.cam.zoom;
    if (!G.cutscene.active) {
      const tx = Math.max(0, Math.min(World.width - G.viewW, C.x - G.viewW / 2));
      const ty = Math.max(0, Math.min(World.height - G.viewH, C.y - G.viewH / 2));
      G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
      G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5);
    }
  }

  // ---------------- todo UI ----------------
  function renderTodo() {
    const list = document.getElementById("todo-list");
    const def = TASK_DEFS[G.chapter];
    if (!def) return;
    document.getElementById("todo-title").textContent = def.title;
    list.innerHTML = "";
    for (const [id, text] of def.tasks) {
      const li = document.createElement("li");
      li.textContent = text;
      if (G.tasks[id] && G.tasks[id].done) li.classList.add("done");
      list.appendChild(li);
    }
    const foot = document.querySelector(".todo-foot");
    if (foot) foot.textContent = `🦴 ${G.bones.size}/14   ·   — Charlie 🐾`;
  }

  function toggleTodo(force, opts = {}) {
    G.todoOpen = force !== undefined ? force : !G.todoOpen;
    const el = document.getElementById("todo");
    el.classList.toggle("hidden", !G.todoOpen);
    el.classList.toggle("interactive", G.todoOpen && !opts.auto);
    if (G.todoOpen) renderTodo();
  }

  function openTodo(seconds) {
    renderTodo();
    toggleTodo(true, { auto: true });
    G.todoAutoT = seconds;
  }

  // an interactive (deliberately opened) list scrolls under the finger and
  // dismisses on a tap — scroll drags travel too far to count as one
  {
    const paper = document.querySelector(".todo-paper");
    let tapStart = null;
    paper.addEventListener("pointerdown", (e) => {
      tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    paper.addEventListener("pointerup", (e) => {
      if (!tapStart) return;
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      const held = performance.now() - tapStart.t;
      tapStart = null;
      if (moved < 12 && held < 600) toggleTodo(false);
    });
  }

  // ---------------- ending ----------------
  function showEnding() {
    const lines = [
      "she stole the chicken.",
      "she defended the house. repeatedly. professionally.",
      "she was helpful. mostly.",
      "she made a friend at the park. it honked at her.",
      "she carried a kitten through a storm.",
      "she had a birthday. everyone came. even the goose.",
      "she was scared — and she powered through anyway. every time.",
      "she got the biscuit. she earned the biscuit.",
      "",
      G.bones.size >= 14
        ? "bones found: 14/14. every single one."
        : `bones found: ${G.bones.size}/14`,
      "",
      "for Charlie 🐾",
      "defender of the house, connoisseur of chicken and ice cream,",
      "never a dickhead (that's the goose's department), forever a very good girl.",
    ];
    const holder = document.getElementById("ending-lines");
    holder.innerHTML = "";
    lines.forEach((txt, i) => {
      const div = document.createElement("div");
      div.className = "line";
      div.style.animationDelay = `${0.6 + i * 0.9}s`;
      div.textContent = txt;
      if (!txt) div.style.height = "14px";
      holder.appendChild(div);
    });
    document.getElementById("ending-screen").classList.remove("hidden");
    G.endShownAt = performance.now();
  }

  // ---------------- render ----------------
  function render(t) {
    // dpr 3 phones don't need 3x pixels of procedural shapes — cap at 2
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    }
    // phones bottom out at 0.5 zoom with the desktop floor, which shrinks the
    // world to squint-size — hold them a notch closer instead
    const zoomFloor = isTouch ? 0.62 : 0.5;
    G.cam.zoom = Math.max(zoomFloor, Math.min(1.25, Math.min(ch / 860, cw / 720)));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr * G.cam.zoom, dpr * G.cam.zoom);
    ctx.translate(-G.cam.x, -G.cam.y);

    drawGround(ctx, t);
    Scents.draw(ctx, t, G);
    DigSpots.draw(ctx, t, G);

    // y-sorted drawing: props + npcs + items + charlie
    const drawables = [];
    // static props are anchored; a generous pad covers the widest ones (the vet)
    for (const p of World.props) if (inView(p.x, p.y, 480)) drawables.push(p);
    for (const d of drawNPCs(NPCS, t)) drawables.push(d);
    for (const it of G.items) {
      if (it.held) continue;
      drawables.push({ y: it.y, draw: (c) => drawItemIcon(c, it.kind, it.x, it.y, t) });
    }
    const C = G.charlie;
    drawables.push({
      y: C.y,
      draw: (c) => {
        const zone = G.courage.zoneKey;
        const sitting = G.checkup.running && !C.movingNow;
        const shaking = (C.shakeT || 0) > 0;
        if (shaking) {
          c.save();
          c.translate(C.x, C.y);
          c.rotate(Math.sin(t * 42) * 0.09);
          c.translate(-C.x, -C.y);
        }
        drawCharlie(c, C.x, C.y, C.dir, t, {
          walk: C.movingNow ? C.walk : 0,
          barking: C.barking > 0,
          fear: C.fear,
          carrying: C.carrying,
          wag: C.proud > 0 || C.carrying === "chicken" || C.carrying === "biscuit",
          proud: C.proud > 0 && C.fear < 0.3,
          sitting,
          pant: C.idleT > 3,
          sniff: G.sniffing || !!G.dig,
          wet: C.wet,
          hat: C.hat,
          lying: C.lying,
        });
        if (shaking) c.restore();
        if (C.barking > 0.1)
          drawBubble(c, C.x + C.dir * 30, C.y - 96, "WOOF!!", { big: true });
      },
    });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw(ctx, t);

    // bark rings
    for (const ring of G.barkRings) {
      ctx.strokeStyle = `rgba(255, 252, 240, ${ring.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // particles
    for (const p of G.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color || "#e8788a";
      ctx.font = `${p.size}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(p.glyph, p.x, p.y);
      ctx.restore();
    }

    // gate hint arrow (day two: the street is that way)
    if (G.chapter === 2 && !chapterComplete(G, 2) && C.x < 1200) {
      ctx.fillStyle = "rgba(253, 248, 236, 0.9)";
      ctx.font = "bold 30px 'Avenir Next', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("→", 1210, 600 + Math.sin(t * 3) * 6);
    }

    // in-world ambience (rain splashes, fireflies… Phase 2)
    Ambience.drawWorld(ctx, t, G.cam);

    // screen-space overlays
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    Ambience.drawOverlay(ctx, canvas, t);

    // fear vignette
    if (C.fear > 0.05) {
      const g2 = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.3,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75
      );
      g2.addColorStop(0, "rgba(40, 35, 60, 0)");
      g2.addColorStop(1, `rgba(40, 35, 60, ${C.fear * 0.55})`);
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  // ---------------- debug helpers (harmless in prod) ----------------
  G.debug = {
    goDay(n) {
      for (const id in TASK_DEFS)
        for (const [tid] of TASK_DEFS[id].tasks)
          if (G.tasks[tid]) G.tasks[tid].done = +id < n;
      setFlags(n >= 2, n >= 4, n >= 5, false);
      G.items = [];
      const sp = daySpawn(n);
      resetCharlie(sp.x, sp.y);
      G.state = "play";
      hideTitle();
      Chapters.start(n);
    },
    done(id) { G.completeTask(id); },
    give(kind) { spawnItem(kind, G.charlie.x + G.charlie.dir * 40, G.charlie.y - 4); },
  };

  // ---------------- loop ----------------
  // rAF when visible; timer fallback when the tab is hidden/throttled
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    update(dt, t);
    render(t);
    scheduleFrame();
  }
  function scheduleFrame() {
    if (document.hidden) setTimeout(() => frame(performance.now()), 33);
    else requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) last = performance.now();
  });

  setupTitle();
  scheduleFrame();
})();
