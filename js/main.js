// Untitled Charlie Game — main loop.
// It is a lovely morning in the garden, and you are a very good dog.
(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const G = {
    state: "title", // title | play | ending
    act: 1,
    playT: 0,
    charlie: {
      x: 460, y: 880, dir: 1, walk: 0,
      barking: 0, fear: 0, proud: 0, carrying: null,
      idleT: 0,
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
  };
  window.G = G; // for curious consoles

  initTasks(G);

  // starting items
  const spawnItem = (kind, x, y) => G.items.push({ kind, x, y, held: false });
  spawnItem("chicken", 946, 446);
  spawnItem("trowel", 962, 1012);
  spawnItem("ball", 2302, 1072);

  // ---------------- game API used by npcs/tasks ----------------
  G.dropItem = (kind, x, y) => spawnItem(kind, x, y);
  G.removeItem = (it) => { G.items = G.items.filter((i) => i !== it); };
  G.itemAt = (kind, x, y, r) =>
    G.items.some((i) => i.kind === kind && !i.held && Math.hypot(i.x - x, i.y - y) < r);
  G.takeCarried = () => {
    G.items = G.items.filter((i) => !i.held);
    G.charlie.carrying = null;
  };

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
    const def = TASK_DEFS[task.act].tasks.find(([tid]) => tid === id);
    if (def) G.banner(`<span class="strike">${def[1]}</span> &nbsp;✓`);
    G.charlie.proud = Math.max(G.charlie.proud, 2.5);
    renderTodo();
    checkActTransitions();
  };

  G.startEnding = () => {
    if (G.state === "ending") return;
    G.state = "ending";
    AudioKit.fanfare();
    G.spawnHearts(G.charlie.x, G.charlie.y - 80, 12);
    setTimeout(showEnding, 900);
  };

  function checkActTransitions() {
    if (G.act === 1 && actComplete(G, 1)) {
      G.act = 2;
      World.gateOpen = true;
      AudioKit.fanfare();
      G.banner("garden: done. the gate is open! →");
      openTodo(3);
    } else if (G.act === 2 && G.tasks.ball.done && G.tasks.icecream.done &&
               G.tasks.tinydog2.done && NPCS.man.state !== "toVet") {
      NPCS.man.state = "toVet"; NPCS.man.wp = 0;
      NPCS.lady.state = "toVet"; NPCS.lady.wp = 0;
      say(NPCS.man, "Charlie! come! v-e-t time", 3);
      G.banner("your humans are heading somewhere… follow them");
    }
    if (G.act === 2 && G.tasks.govet.done) {
      G.act = 3;
      G.banner("deep breath. you are a brave doggy.");
      openTodo(3);
    }
  }

  // ---------------- input ----------------
  const keys = {};
  window.addEventListener("keydown", (e) => {
    if (["Tab", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key))
      e.preventDefault();
    if (G.state === "title") { startGame(); return; }
    if (G.state === "ending") {
      if (e.key.toLowerCase() === "r") location.reload();
      return;
    }
    if (e.repeat) return;
    keys[e.key.toLowerCase()] = true;
    if (e.key === "Tab") toggleTodo();
    if (e.key === " ") bark();
    if (e.key.toLowerCase() === "e") grabOrDrop();
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener("pointerdown", () => {
    if (G.state === "title") startGame();
    else if (G.state === "ending" && G.endShownAt && performance.now() - G.endShownAt > 1500)
      location.reload();
  });

  // ---------------- touch controls ----------------
  const isTouch = window.matchMedia("(pointer: coarse)").matches ||
                  "ontouchstart" in window || location.search.includes("touch");
  G.touch = { id: null, sx: 0, sy: 0, dx: 0, dy: 0, active: false };
  if (isTouch) {
    document.getElementById("touch-ui").classList.remove("hidden");
    document.getElementById("todo-hint").classList.add("hidden");
    document.querySelector("#title-screen .press").textContent = "tap to start";
    document.querySelector("#title-screen .controls").textContent =
      "drag — move · WOOF! — bark · ✋ — grab · 📝 — to-do list";
    document.getElementById("ending-restart").textContent = "tap to play again";

    const joy = document.getElementById("joy");
    const knob = document.getElementById("joy-knob");
    const JR = 52; // joystick radius in px

    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (G.state === "title") { startGame(); return; }
      if (G.state === "ending") {
        if (G.endShownAt && performance.now() - G.endShownAt > 1500) location.reload();
        return;
      }
      if (G.touch.id !== null) return;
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
        if (m > 1) { dx /= m; dy /= m; }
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

    const bindBtn = (id, fn) => {
      document.getElementById(id).addEventListener("touchstart", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (G.state === "title") { startGame(); return; }
        if (G.state === "play") fn();
      }, { passive: false });
    };
    bindBtn("btn-bark", bark);
    bindBtn("btn-grab", grabOrDrop);
    bindBtn("btn-todo", toggleTodo);
  }

  function startGame() {
    AudioKit.ensure();
    document.getElementById("title-screen").classList.add("hidden");
    G.state = "play";
    renderTodo();
    openTodo(4);
  }

  // ---------------- bark ----------------
  function bark() {
    const C = G.charlie;
    if (C.barking > 0) return;
    C.barking = 0.28;
    AudioKit.bark(true);
    G.barkRings.push({ x: C.x + C.dir * 40, y: C.y - 46, r: 12, alpha: 0.9 });
    handleBark(G);
    // barking at scary things helps. obviously.
    if (G.courage.zoneKey && COURAGE_ZONES[G.courage.zoneKey].inside(G))
      G.courage.value = Math.min(1, G.courage.value + 0.07);
  }

  // ---------------- grab / drop ----------------
  function grabOrDrop() {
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
      if (best.kind === "chicken" && !G.tasks.chicken.done && NPCS.man.state === "idle") {
        say(NPCS.man, "HEY!! the chicken!!", 1.8, true);
        NPCS.man.state = "chase";
        NPCS.man.chaseT = 2.4;
        AudioKit.startle();
        AudioKit.poke(1);
      }
      if (best.kind === "biscuit") {
        G.charlie.proud = 999; // proud the whole way home
      }
    }
  }

  // ---------------- collision ----------------
  function dynamicColliders() {
    const cols = [];
    if (!World.gateOpen) cols.push({ x: 1231, y: GATE.y1 - 14, w: 18, h: GATE.y2 - GATE.y1 + 20 });
    if (!World.vetDoorOpen) cols.push({ x: 2614, y: 640, w: 30, h: 100 });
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
    const C = G.charlie;

    if (G.state === "play") {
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
      const len = Math.hypot(mx, my);
      C.movingNow = len > 0;
      if (len > 0) {
        mx /= len; my /= len;
        let speed = (sprint ? 350 : 225) * (1 - C.fear * 0.4);
        C.x += mx * speed * dt;
        C.y += my * speed * dt;
        if (mx !== 0) C.dir = mx > 0 ? 1 : -1;
        C.walk += dt * speed * 0.055;
        C.idleT = 0;
        if (sprint && Math.random() < 0.3) {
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
    }

    C.barking = Math.max(0, C.barking - dt);
    C.proud = Math.max(0, C.proud - dt);

    // fear: what is currently scary?
    let fearTarget = 0;
    const v = NPCS.vacuum;
    if (v.active && !v.defeated) {
      const d = Math.hypot(C.x - v.x, C.y - v.y);
      fearTarget = Math.max(fearTarget, 1 - d / 200);
    }
    if (G.act === 3 && !G.tasks.vetdoor.done) {
      const d = Math.hypot(C.x - 2610, C.y - 690);
      fearTarget = Math.max(fearTarget, 1 - d / 220);
    }
    if (G.checkup.running) fearTarget = Math.max(fearTarget, 0.45);
    fearTarget = Math.max(0, Math.min(1, fearTarget));
    C.fear += (fearTarget - C.fear) * Math.min(1, dt * 4);
    if (C.fear > 0.5 && Math.random() < dt * 0.7) AudioKit.whine();

    // courage zones
    let activeZone = null;
    for (const key in COURAGE_ZONES) {
      if (COURAGE_ZONES[key].active(G)) { activeZone = key; break; }
    }
    G.courage.zoneKey = activeZone;
    if (activeZone) {
      const z = COURAGE_ZONES[activeZone];
      const inside = z.inside(G);
      G.checkup.running = activeZone === "checkup" && inside;
      if (inside && (!z.still || !C.movingNow)) {
        G.courage.value = Math.min(1, G.courage.value + z.rate * dt);
        if (G.courage.value >= 1) {
          AudioKit.braveDing();
          G.spawnHearts(C.x, C.y - 80, 6, "✦");
          z.onDone(G);
          G.courage.value = 0;
        }
      } else {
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

    // postman shows up a little while into the morning
    const pm = NPCS.postman;
    if (G.act === 1 && !pm.everActive && (G.playT > 16 || doneCount(1) >= 2)) {
      pm.everActive = true;
      pm.active = true;
      pm.state = "arrive";
      pm.x = 1256; pm.y = 688;
    }

    updateNPCs(dt, t, G);
    if (G.state === "play") checkTaskZones(G, dt);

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

    // camera
    const viewW = canvas.clientWidth / G.cam.zoom;
    const viewH = canvas.clientHeight / G.cam.zoom;
    const tx = Math.max(0, Math.min(World.width - viewW, C.x - viewW / 2));
    const ty = Math.max(0, Math.min(World.height - viewH, C.y - viewH / 2));
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5);
  }

  function doneCount(act) {
    return TASK_DEFS[act].tasks.filter(([id]) => G.tasks[id].done).length;
  }

  // ---------------- todo UI ----------------
  function renderTodo() {
    const list = document.getElementById("todo-list");
    const def = TASK_DEFS[G.act];
    document.getElementById("todo-title").textContent = def.title;
    list.innerHTML = "";
    for (const [id, text] of def.tasks) {
      const li = document.createElement("li");
      li.textContent = text;
      if (G.tasks[id].done) li.classList.add("done");
      list.appendChild(li);
    }
  }

  function toggleTodo(force) {
    G.todoOpen = force !== undefined ? force : !G.todoOpen;
    document.getElementById("todo").classList.toggle("hidden", !G.todoOpen);
    if (G.todoOpen) renderTodo();
  }

  function openTodo(seconds) {
    renderTodo();
    toggleTodo(true);
    G.todoAutoT = seconds;
  }

  // ---------------- ending ----------------
  function showEnding() {
    const lines = [
      "she stole the chicken.",
      "she defended the house.",
      "she was helpful. mostly.",
      "she was scared — and she powered through anyway.",
      "she got the biscuit. she earned the biscuit.",
      "",
      "for Charlie 🐾",
      "defender of the house, connoisseur of chicken and ice cream,",
      "briefly a bit of a dickhead, forever a very good girl.",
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
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    }
    G.cam.zoom = Math.max(0.5, Math.min(1.25, Math.min(ch / 860, cw / 720)));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr * G.cam.zoom, dpr * G.cam.zoom);
    ctx.translate(-G.cam.x, -G.cam.y);

    drawGround(ctx, t);

    // y-sorted drawing: props + npcs + items + charlie
    const drawables = [];
    for (const p of World.props) drawables.push(p);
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
        drawCharlie(c, C.x, C.y, C.dir, t, {
          walk: C.movingNow ? C.walk : 0,
          barking: C.barking > 0,
          fear: C.fear,
          carrying: C.carrying,
          wag: C.proud > 0 || C.carrying === "chicken" || C.carrying === "biscuit",
          proud: C.proud > 0 && C.fear < 0.3,
          sitting,
          pant: C.idleT > 3,
        });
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

    // gate hint arrow
    if (G.act === 2 && !G.tasks.govet.done && C.x < 1200) {
      ctx.fillStyle = "rgba(253, 248, 236, 0.9)";
      ctx.font = "bold 30px 'Avenir Next', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("→", 1210, 600 + Math.sin(t * 3) * 6);
    }

    // fear vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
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
    // wake the rAF chain promptly when we become visible again
    if (!document.hidden) last = performance.now();
  });
  scheduleFrame();
})();
