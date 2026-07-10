// Scripted little moments between the playing. Letterbox bars slide in,
// actors walk and say things, the camera drifts — and any key skips it.
const Cutscene = (() => {
  let steps = [];
  let idx = 0;
  let stepT = 0;          // countdown for timed steps (say/wait/banner/pan)
  let walk = null;        // { actor, x, y, sp }
  let pan = null;         // { x, y } world point to centre, or null
  let done = null;

  function letterbox(on) {
    const el = document.getElementById("letterbox");
    if (el) el.classList.toggle("on", on);
  }

  function actorOf(name) {
    return name === "charlie" ? G.charlie : NPCS[name];
  }

  function play(script, onDone) {
    steps = script || [];
    idx = 0; stepT = 0; walk = null; pan = null; done = onDone || null;
    G.cutscene.active = true;
    letterbox(true);
    begin();
  }

  function begin() {
    walk = null; pan = null; stepT = 0;
    if (idx >= steps.length) { finish(); return; }
    const st = steps[idx];
    if (st.do) { st.do(G); return next(); }
    if (st.banner) { G.banner(st.banner); stepT = 1.6; return; }
    if (st.say) {
      const [actor, text, dur] = st.say;
      const n = actorOf(actor);
      if (n && n !== G.charlie) say(n, text, dur || 2.4);
      else G.banner(text); // Charlie doesn't do speech bubbles — she barks
      stepT = dur || 2.4;
      return;
    }
    if (st.wait != null) { stepT = st.wait; return; }
    if (st.walk) { const [actor, x, y, sp] = st.walk; walk = { actor, x, y, sp: sp || 120 }; return; }
    if (st.pan) { pan = { x: st.pan[0], y: st.pan[1] }; stepT = 1.2; return; }
    if (st.panBack) { pan = { x: G.charlie.x, y: G.charlie.y, back: true }; stepT = 1.0; return; }
    return next();
  }

  function next() { idx++; begin(); }

  function moveActor(a, tx, ty, sp, dt) {
    if (a === G.charlie) {
      const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
      if (d > 4) {
        a.x += (dx / d) * sp * dt; a.y += (dy / d) * sp * dt;
        if (Math.abs(dx) > 2) a.dir = dx > 0 ? 1 : -1;
        a.walk += dt * sp * 0.055; a.movingNow = true;
      } else a.movingNow = false;
      return d;
    }
    return stepToward(a, tx, ty, sp, dt);
  }

  function camLerp(cx, cy, dt) {
    const vw = G.viewW || window.innerWidth;
    const vh = G.viewH || window.innerHeight;
    const tx = Math.max(0, Math.min(World.width - vw, cx - vw / 2));
    const ty = Math.max(0, Math.min(World.height - vh, cy - vh / 2));
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 3);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 3);
  }

  function update(dt, t) {
    if (!G.cutscene.active) return;
    if (walk) {
      const a = actorOf(walk.actor);
      if (!a) { walk = null; return next(); }
      if (moveActor(a, walk.x, walk.y, walk.sp, dt) < 8) { walk = null; return next(); }
      return;
    }
    if (pan) camLerp(pan.x, pan.y, dt);
    if (stepT > 0) { stepT -= dt; if (stepT <= 0) return next(); }
  }

  function finish() {
    G.cutscene.active = false;
    letterbox(false);
    const cb = done; done = null; steps = []; idx = 0;
    if (cb) cb();
  }

  // skip: fast-forward remaining side effects so the world stays consistent
  function skip() {
    if (!G.cutscene.active) return;
    for (let i = idx; i < steps.length; i++) if (steps[i].do) steps[i].do(G);
    walk = null; pan = null; stepT = 0; idx = steps.length;
    finish();
  }

  return { play, update, skip };
})();
