// Ambient colour grade + weather. Phase 1 keeps it modest: a lerped
// screen tint per light preset, a soft vignette, and a stubbed weather
// hook. Phase 2 fills in the rain, fireflies and warm light pools.
const Ambience = (() => {
  // per-preset screen tint (rgb + target alpha). noon is basically nothing.
  const PRESETS = {
    morning:   { r: 255, g: 214, b: 150, a: 0.10 },
    noon:      { r: 255, g: 255, b: 245, a: 0.02 },
    afternoon: { r: 255, g: 206, b: 150, a: 0.09 },
    golden:    { r: 255, g: 190, b: 120, a: 0.16 },
    storm:     { r:  84, g:  96, b: 120, a: 0.30 },
    dusk:      { r: 120, g:  90, b: 140, a: 0.22 },
    night:     { r:  40, g:  52, b:  96, a: 0.34 },
  };

  const state = {
    light: "noon",
    weather: null,     // null | "rain" | "storm"
    wind: 0,
    // current (lerped) tint, starts neutral
    cur: { r: 255, g: 255, b: 245, a: 0.02 },
    lights: [],        // {x,y,r,color} radial pools (drawn dusk/night)
    flash: 0,          // lightning flash, 0..1
    clapIn: 0,         // seconds until next self-scheduled thunderclap
  };

  function set(o = {}) {
    if (o.light && PRESETS[o.light]) state.light = o.light;
    if ("weather" in o) state.weather = o.weather || null;
    if ("wind" in o) state.wind = o.wind;
    state.lights = []; // each day re-registers its own lamps/lanterns
    if (state.weather === "storm") state.clapIn = 4 + Math.random() * 6;
    if (typeof AudioKit !== "undefined" && AudioKit.setMood && o.mood) AudioKit.setMood(o.mood);
  }

  function addLight(x, y, r, color = "rgba(255,210,140,0.5)") {
    state.lights.push({ x, y, r, color });
  }

  function target() { return PRESETS[state.light] || PRESETS.noon; }

  function update(dt, t) {
    const tg = target();
    const k = Math.min(1, dt * 0.5); // ~2s lerp
    state.cur.r += (tg.r - state.cur.r) * k;
    state.cur.g += (tg.g - state.cur.g) * k;
    state.cur.b += (tg.b - state.cur.b) * k;
    state.cur.a += (tg.a - state.cur.a) * k;

    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);

    // storm self-schedules its thunder, and exposes seconds-since-clap
    if (state.weather === "storm") {
      state.clapIn -= dt;
      if (state.clapIn <= 0) { thunderClap(); state.clapIn = 8 + Math.random() * 8; }
      if (typeof G !== "undefined") G.thunderT = (G.thunderT || 0) + dt;
    }
  }

  function thunderClap() {
    state.flash = 1;
    if (typeof G !== "undefined") G.thunderT = 0;
    if (typeof AudioKit !== "undefined" && AudioKit.thunder) AudioKit.thunder();
  }

  // in-world overlays (rain splashes, puddles, fireflies, cloud shadows).
  // Phase 2 territory — kept a cheap no-op for now.
  function drawWorld(ctx, t, cam) {
    // (intentionally minimal in Phase 1)
  }

  // screen-space: colour grade + always-on vignette + lightning flash.
  function drawOverlay(ctx, canvas, t) {
    const c = state.cur;
    if (c.a > 0.005) {
      ctx.fillStyle = `rgba(${c.r | 0}, ${c.g | 0}, ${c.b | 0}, ${c.a.toFixed(3)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    // gentle vignette, always on
    const g2 = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.42,
      canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.72
    );
    g2.addColorStop(0, "rgba(30, 30, 20, 0)");
    g2.addColorStop(1, "rgba(30, 30, 20, 0.16)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (state.flash > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(state.flash * 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  return { set, addLight, update, drawWorld, drawOverlay, thunderClap, state };
})();
