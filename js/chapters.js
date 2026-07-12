// The chapter system: seven days in the life of a very good dog.
// Each day registers a def; this file wires the to-do lists, the title
// card, the courage zones, the scent trails and the buried bones.

// TASK_DEFS is rebuilt here from chapter defs (1..7). tasks.js/main.js
// still read it by name. COURAGE_ZONES holds only the ACTIVE day's zones.
const TASK_DEFS = {};
const COURAGE_ZONES = {};

// 14 bones buried across the whole (eventual) world — 2-ish per day.
// bones 7..14 sit in districts that don't exist yet (y > 1400); harmless
// to register, they simply can't be reached until the world grows south.
const BONES = [
  { id: "bone1",  x: 250,  y: 550,  item: "bone" },
  { id: "bone2",  x: 1085, y: 1245, item: "bone" },
  { id: "bone3",  x: 620,  y: 1120, item: "bone" },
  { id: "bone4",  x: 1450, y: 1050, item: "bone" },
  { id: "bone5",  x: 2500, y: 980,  item: "bone" },
  { id: "bone6",  x: 2380, y: 330,  item: "bone" },
  { id: "bone7",  x: 160,  y: 1600, item: "bone" },
  { id: "bone8",  x: 700,  y: 2620, item: "bone" },
  { id: "bone9",  x: 1480, y: 2080, item: "bone" },
  { id: "bone10", x: 1150, y: 1520, item: "bone" },
  { id: "bone11", x: 1800, y: 2620, item: "bone" },
  { id: "bone12", x: 2700, y: 2320, item: "bone" },
  { id: "bone13", x: 3230, y: 1620, item: "bone" },
  { id: "bone14", x: 2100, y: 1470, item: "bone" },
];

const Chapters = (() => {
  const REG = {};
  let current = null;

  function register(def) {
    REG[def.id] = def;
    TASK_DEFS[def.id] = { title: def.todoTitle, tasks: def.tasks };
  }

  function currentDef() { return current; }

  function doneCount(id) {
    const d = TASK_DEFS[id];
    if (!d) return 0;
    return d.tasks.filter(([tid]) => G.tasks[tid] && G.tasks[tid].done).length;
  }

  function start(id, opts = {}) {
    const def = REG[id];
    if (!def) return;
    current = def;
    G.chapter = id;
    G.dayT = 0;
    G.advanceT = -1;

    Ambience.set(def.ambience || {});
    // Ambience.set wipes the light pools — the world re-feeds its lampposts
    if (World.registerNightLights) World.registerNightLights();

    // swap in this day's courage zones
    for (const k in COURAGE_ZONES) delete COURAGE_ZONES[k];
    if (def.courage) Object.assign(COURAGE_ZONES, def.courage);

    // each day rebuilds its items from its def; drop anything carried over from
    // the day we just finished (advance()->start() doesn't reset G.items, unlike
    // the manual entry points, so decoy coins, the counter sausage, etc. would
    // otherwise leak forward as grabbable clutter).
    G.items = [];
    G.charlie.carrying = null;
    // …and yesterday's mood: day 3 pins proud at 999 for the biscuit trot home,
    // and only the manual entry points reset it — advance()->start() would
    // otherwise carry a permanent prance into every later day.
    G.charlie.proud = 0;

    // spawn this day's items (skip any whose task is already done)
    if (def.items) {
      for (const [kind, x, y, taskId] of def.items) {
        if (taskId && G.tasks[taskId] && G.tasks[taskId].done) continue;
        if (G.itemAt(kind, x, y, 4)) continue; // don't double-spawn
        G.dropItem(kind, x, y);
      }
    }

    if (def.onEnter) def.onEnter(G, !!opts.restored);
    if (G.renderTodo) G.renderTodo();

    showDayCard(def, () => {
      if (G.openTodo) G.openTodo(3.2);
      if (!opts.restored && def.intro && def.intro.length) Cutscene.play(def.intro);
    });
  }

  function advance() {
    const cur = current;
    const proceed = () => {
      const nextId = cur.id + 1;
      // Advance FIRST, then save — so the write captures the day we're moving
      // into (and the flags its onEnter just set), not the one we just finished.
      // Saving the old, fully-ticked-off day would strand Continue on a chapter
      // with nothing left to do and no way to advance: a very good soft-lock.
      if (REG[nextId]) start(nextId);
      else G.startEnding();
      Save.write(G);
    };
    if (cur && cur.outro && cur.outro.length) Cutscene.play(cur.outro, proceed);
    else proceed();
  }

  function boot() {
    // everything meaningful happens on start(); this is just the handshake
    // main.js asks for after all the day modules have registered.
  }

  return { register, current: currentDef, start, advance, boot, doneCount, REG };
})();

// ---------------- day title card ----------------
function showDayCard(def, onHidden) {
  const el = document.getElementById("daycard");
  if (!el) { if (onHidden) onHidden(); return; }
  el.querySelector(".daycard-title").textContent = def.title || "";
  el.querySelector(".daycard-sub").textContent = def.subtitle || "";
  G.cardUp = true;
  el.classList.remove("hidden");
  // reflow so the transition plays even on rapid re-shows
  void el.offsetWidth;
  el.classList.add("on");
  setTimeout(() => {
    el.classList.remove("on");
    setTimeout(() => {
      el.classList.add("hidden");
      G.cardUp = false;
      if (onHidden) onHidden();
    }, 600);
  }, 2200);
}

// ---------------- scent trails (drawn only while sniffing) ----------------
const Scents = {
  draw(ctx, t, g) {
    if (!g.sniffing) return;
    const c = Chapters.current();
    if (!c || !c.scents) return;
    for (const s of c.scents) {
      if (s.activeWhen && !s.activeWhen(g)) continue;
      const pts = s.points || [];
      for (let i = 0; i < pts.length; i++) {
        const [px, py] = pts[i];
        const fade = 0.16 + 0.5 * (i / Math.max(1, pts.length - 1)); // stronger toward target
        const puff = Math.sin(t * 3 + i) * 1.4;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = "#7a6a52";
        ell(ctx, px, py + puff, 4.5, 3);
        ctx.fill();
        ell(ctx, px - 5, py - 3 + puff, 1.8, 1.4); ctx.fill();
        ell(ctx, px + 5, py - 3 + puff, 1.8, 1.4); ctx.fill();
        ctx.restore();
      }
    }
  },
};

// ---------------- dig spots (bones + chapter dig tasks) ----------------
const DigSpots = {
  DIG_R: 46,

  // iterate every dig spot without allocating a merged array each frame
  // (chapter digs may be dynamic getters, so nothing here can be cached)
  each(g, fn) {
    for (const d of BONES) { const r = fn(d); if (r !== undefined) return r; }
    const c = Chapters.current();
    const digs = c && c.digs ? c.digs : [];
    for (const d of digs) { const r = fn(d); if (r !== undefined) return r; }
    return undefined;
  },

  gone(g, d) {
    if (d.item === "bone") return g.bones && g.bones.has(d.id);
    return g.dug && g.dug.has(d.id);
  },

  // a mound Charlie is standing on and could dig right now
  under(g) {
    const C = g.charlie;
    const hit = this.each(g, (d) => {
      if (this.gone(g, d)) return undefined;
      if (Math.hypot(C.x - d.x, C.y - d.y) < this.DIG_R) return d;
      return undefined;
    });
    return hit || null;
  },

  visible(g, d) {
    const C = g.charlie;
    const dist = Math.hypot(C.x - d.x, C.y - d.y);
    return dist < 70 || (g.sniffing && dist < 260);
  },

  // called by main.js when a 1.2s dig completes
  finish(g, d) {
    if (d.item === "bone") {
      g.bones.add(d.id);
      g.dug.add(d.id);
      g.spawnHearts(d.x, d.y - 30, 5, "✦");
      if (g.banner) g.banner("🦴 a bone! (" + g.bones.size + "/14)");
      if (g.renderTodo) g.renderTodo();
      Save.write(g);
    } else {
      g.dug.add(d.id);
      g.dropItem(d.item, d.x, d.y - 6);
    }
  },

  draw(ctx, t, g) {
    this.each(g, (d) => {
      if (this.gone(g, d)) return undefined;
      if (!this.visible(g, d)) return undefined;
      const C = g.charlie;
      const near = Math.hypot(C.x - d.x, C.y - d.y) < this.DIG_R;
      // two soft soil ellipses
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = "#9c744c";
      ell(ctx, d.x, d.y, 20, 9);
      ctx.fill();
      ctx.fillStyle = "#856038";
      ell(ctx, d.x - 3, d.y + 1, 12, 5.5);
      ctx.fill();
      ctx.restore();
      // subtle sparkle when discoverable / diggable
      if (near || g.sniffing) {
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.3;
        ctx.fillStyle = near ? "#f4e6c8" : "#e8d8b0";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✦", d.x + 12, d.y - 8 + Math.sin(t * 2) * 2);
        ctx.restore();
      }
      return undefined;
    });
  },
};
