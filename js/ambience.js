// Ambient colour grade + weather + all the little living touches.
// Screen-space: per-preset tint, an atmosphere grade, an always-on vignette,
// rain streaks and the lightning flash. In-world: rain splashes & puddles,
// warm light pools at dusk/night, drifting fireflies, and crawling cloud
// shadows by day. Everything melts back to the current baseline at noon/sun.
const Ambience = (() => {
  // per-preset screen tint (rgb + target alpha). noon is basically nothing.
  const PRESETS = {
    morning:   { r: 255, g: 214, b: 150, a: 0.10 },
    noon:      { r: 255, g: 255, b: 245, a: 0.02 },
    afternoon: { r: 255, g: 206, b: 150, a: 0.09 },
    golden:    { r: 255, g: 186, b: 112, a: 0.17 },
    storm:     { r:  84, g:  96, b: 120, a: 0.30 },
    dusk:      { r: 128, g:  92, b: 146, a: 0.22 },
    night:     { r:  40, g:  52, b:  96, a: 0.32 },
  };

  // how strongly each preset lights warm pools, grades the sky, or hangs clouds.
  // (kept as plain lookups so update() just lerps toward them — smooth & cheap.)
  function lightAmtFor(l) {
    return l === "night" ? 1 : l === "dusk" ? 0.75 : l === "storm" ? 0.35 : 0;
  }
  // fireflies only come out after the sun's gone — never in a daytime storm.
  // (lightAmt drives warm pools incl. storm=0.35; firefly presence is its own knob.)
  function fireflyAmtFor(l) {
    return l === "night" ? 1 : l === "dusk" ? 0.8 : 0;
  }
  function atmosFor(l) {
    return l === "night" ? 0.26 : l === "storm" ? 0.22 : l === "dusk" ? 0.17
      : l === "golden" ? 0.10 : l === "afternoon" ? 0.06 : l === "morning" ? 0.05 : 0;
  }
  function cloudAmtFor(l) {
    // gentle by day; whisper-faint at noon so the baseline look survives.
    return l === "golden" ? 0.65 : l === "morning" ? 0.55 : l === "noon" ? 0.28 : 0;
  }
  function windTargetFor(w, l) {
    if (w === "storm") return 0.9;
    if (w === "rain") return 0.45;
    return l === "golden" ? 0.22 : l === "afternoon" ? 0.16 : l === "dusk" ? 0.14
      : l === "morning" ? 0.10 : l === "night" ? 0.06 : 0.08;
  }

  const state = {
    light: "noon",
    weather: null,     // null | "rain" | "storm" | "sun" (sun == no weather fx)
    wind: 0.08,        // current lerped wind 0..1 (world foliage may read this)
    windTarget: 0.08,
    windExplicit: null,
    // current (lerped) tint, starts neutral
    cur: { r: 255, g: 255, b: 245, a: 0.02 },
    lightAmt: 0, atmos: 0, cloudAmt: 0.28,   // lerped mood strengths
    fireflyAmt: 0,     // lerped firefly presence (dusk/night only)
    lights: [],        // {x,y,r,color,_grad} radial pools (drawn dusk/night)
    fireflies: null,   // lazily-built pool, reused forever
    flash: 0,          // lightning flash, 0..1
    flashPend: 0,      // queued second-pulse intensity (double-clap)
    flashPendT: 0,     // countdown to the second pulse
    clapIn: 0,         // seconds until next self-scheduled thunderclap
    _cam: null,        // last camera seen by drawWorld (for firefly spawns)
  };

  // ---- tiny helpers (no per-frame allocations in the hot paths) ----
  function rain() { return state.weather === "rain" || state.weather === "storm"; }
  function hash(n) {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  }
  function parseRGBA(str) {
    const m = /rgba?\(([^)]+)\)/.exec(str || "");
    if (!m) return { r: 255, g: 210, b: 140, a: 0.5 };
    const p = m[1].split(",").map(Number);
    return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p[3] == null ? 1 : p[3] };
  }

  function set(o = {}) {
    if (o.light && PRESETS[o.light]) state.light = o.light;

    if ("weather" in o) {
      const wasRain = rain();
      state.weather = o.weather || null;
      const nowRain = rain();
      // start/stop the looped rain bed only on an actual transition (guarded —
      // audio.js grows these in Phase 2; never assume they exist).
      if (typeof AudioKit !== "undefined") {
        if (nowRain && !wasRain && AudioKit.rainStart) AudioKit.rainStart();
        if (!nowRain && wasRain && AudioKit.rainStop) AudioKit.rainStop();
      }
    }

    state.windExplicit = "wind" in o ? o.wind : null;
    state.windTarget = state.windExplicit != null
      ? state.windExplicit : windTargetFor(state.weather, state.light);

    state.lights = []; // each day re-registers its own lamps/lanterns/windows
    if (state.weather === "storm") state.clapIn = 4 + Math.random() * 6;
    if (typeof AudioKit !== "undefined" && AudioKit.setMood && o.mood) AudioKit.setMood(o.mood);
  }

  function addLight(x, y, r, color = "rgba(255,210,140,0.5)") {
    state.lights.push({ x, y, r, color, _grad: null });
  }

  function target() { return PRESETS[state.light] || PRESETS.noon; }

  function update(dt, t) {
    const tg = target();
    const k = Math.min(1, dt * 0.5); // ~2s lerp
    state.cur.r += (tg.r - state.cur.r) * k;
    state.cur.g += (tg.g - state.cur.g) * k;
    state.cur.b += (tg.b - state.cur.b) * k;
    state.cur.a += (tg.a - state.cur.a) * k;

    // mood strengths ease toward their targets on the same ~2s clock
    state.lightAmt += (lightAmtFor(state.light) - state.lightAmt) * k;
    state.atmos    += (atmosFor(state.light)    - state.atmos)    * k;
    state.cloudAmt += (cloudAmtFor(state.light)  - state.cloudAmt) * k;
    state.fireflyAmt += (fireflyAmtFor(state.light) - state.fireflyAmt) * k;
    state.wind     += (state.windTarget - state.wind) * k;

    // lightning: primary pulse decays fast (~130ms); a queued second pulse
    // pops shortly after for the classic double-clap.
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 7);
    if (state.flashPendT > 0) {
      state.flashPendT -= dt;
      if (state.flashPendT <= 0) { state.flash = Math.max(state.flash, state.flashPend); state.flashPend = 0; }
    }

    // fireflies drift when the world wants them (dusk/night). Spawn/cull happens
    // in drawWorld where the camera is known; motion integrates here.
    if (state.fireflyAmt > 0.02 && state.fireflies) {
      for (const f of state.fireflies) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx += (Math.sin(t * 0.7 + f.seed) * 6 - f.vx) * dt * 0.8;
        f.vy += (Math.cos(t * 0.5 + f.seed * 1.7) * 5 - f.vy) * dt * 0.8;
      }
    }

    // storm self-schedules its thunder, and exposes seconds-since-clap
    if (state.weather === "storm") {
      state.clapIn -= dt;
      if (state.clapIn <= 0) { thunderClap(); state.clapIn = 8 + Math.random() * 8; }
      if (typeof G !== "undefined") G.thunderT = (G.thunderT || 0) + dt;
    }
  }

  function thunderClap() {
    state.flash = 1;
    state.flashPend = 0.75;   // second, softer pulse ~110ms later
    state.flashPendT = 0.11;
    if (typeof G !== "undefined") G.thunderT = 0;
    if (typeof AudioKit !== "undefined" && AudioKit.thunder) AudioKit.thunder();
  }

  // ---- in-world layer (world CTM active): light pools, splashes, puddles,
  // fireflies, cloud shadows. All camera-culled against the visible rect. ----
  function drawWorld(ctx, t, cam) {
    state._cam = cam;
    const G_ = typeof G !== "undefined" ? G : null;
    const vw = (G_ && G_.viewW) || 1400;
    const vh = (G_ && G_.viewH) || 900;
    const cx = cam ? cam.x : 0, cy = cam ? cam.y : 0;
    const Wd = typeof World !== "undefined" ? World.width : 3400;
    const Hd = typeof World !== "undefined" ? World.height : 2800;

    // --- drifting cloud shadows (morning / golden / a whisper at noon) ---
    if (state.cloudAmt > 0.01) {
      const clouds = 3;
      ctx.save();
      for (let i = 0; i < clouds; i++) {
        const speed = 9 + i * 4;                    // px/s, slow crawl
        const span = Wd + 900;
        const cxw = ((t * speed + hash(i) * span) % span) - 300;
        const cyw = hash(i + 20) * Hd;
        const rx = 300 + hash(i + 7) * 220, ry = rx * 0.5;
        if (cxw < cx - rx || cxw > cx + vw + rx || cyw < cy - ry || cyw > cy + vh + ry) continue;
        const g = ctx.createRadialGradient(cxw, cyw, ry * 0.2, cxw, cyw, rx);
        const a = state.cloudAmt * 0.12;
        g.addColorStop(0, `rgba(60,72,50,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(60,72,50,0)");
        ctx.fillStyle = g;
        ell(ctx, cxw, cyw, rx, ry);
        ctx.fill();
      }
      ctx.restore();
    }

    // --- warm light pools (dusk / night / a little in storm) ---
    if (state.lightAmt > 0.01 && state.lights.length) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = state.lightAmt;
      for (const L of state.lights) {
        if (L.x < cx - L.r || L.x > cx + vw + L.r || L.y < cy - L.r || L.y > cy + vh + L.r) continue;
        if (!L._grad) {
          const c = parseRGBA(L.color);
          const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
          g.addColorStop(0, `rgba(${c.r|0},${c.g|0},${c.b|0},${c.a})`);
          g.addColorStop(0.5, `rgba(${c.r|0},${c.g|0},${c.b|0},${(c.a * 0.35).toFixed(3)})`);
          g.addColorStop(1, `rgba(${c.r|0},${c.g|0},${c.b|0},0)`);
          L._grad = g;
        }
        ctx.fillStyle = L._grad;
        ctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
      }
      ctx.restore();
    }

    // --- rain on the ground: puddle glints + popping splash rings ---
    if (rain()) {
      const storm = state.weather === "storm";

      // puddles: a deterministic world scatter, only the near ones drawn.
      ctx.save();
      for (let i = 0; i < 60; i++) {
        const px = hash(i * 1.3) * Wd, py = hash(i * 2.7 + 4) * Hd;
        if (px < cx - 40 || px > cx + vw + 40 || py < cy - 40 || py > cy + vh + 40) continue;
        const pr = 16 + hash(i + 11) * 20;
        ctx.fillStyle = "rgba(150,175,195,0.22)";
        ell(ctx, px, py, pr, pr * 0.42);
        ctx.fill();
        // a shivering glint riding the surface
        const gl = 0.18 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3 + i));
        ctx.fillStyle = `rgba(232,242,250,${gl.toFixed(3)})`;
        ell(ctx, px - pr * 0.2, py - pr * 0.1, pr * 0.4, pr * 0.14);
        ctx.fill();
      }
      ctx.restore();

      // splash rings: each index cycles through short pops at fresh spots.
      const M = storm ? 46 : 24;
      ctx.save();
      ctx.lineWidth = 1.4;
      for (let i = 0; i < M; i++) {
        const life = (t * 1.7 + hash(i)) % 1;         // 0..1 progress
        const cyc = Math.floor(t * 1.7 + hash(i));    // which drop instance
        const px = cx + hash(cyc * 1.7 + i) * vw;
        const py = cy + hash(cyc * 3.3 + i * 1.9) * vh;
        const r = 2 + life * 11;
        const a = (1 - life) * 0.33;
        ctx.strokeStyle = `rgba(226,238,250,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --- fireflies (dusk / night, drifting near the camera) ---
    if (state.fireflyAmt > 0.02) {
      if (!state.fireflies) {
        state.fireflies = [];
        for (let i = 0; i < 20; i++) {
          state.fireflies.push({
            x: cx + Math.random() * vw, y: cy + Math.random() * vh,
            vx: 0, vy: 0, seed: Math.random() * 100,
            blink: Math.random() * 6.28, bspd: 1.6 + Math.random() * 1.8,
          });
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const f of state.fireflies) {
        // respawn any that have wandered out of the (padded) view
        if (f.x < cx - 30 || f.x > cx + vw + 30 || f.y < cy - 30 || f.y > cy + vh + 30) {
          f.x = cx + Math.random() * vw; f.y = cy + Math.random() * vh;
          f.vx = 0; f.vy = 0;
        }
        const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * f.bspd + f.blink));
        const a = state.fireflyAmt * blink;
        if (a < 0.02) continue;
        ctx.fillStyle = `rgba(255,238,150,${(a * 0.28).toFixed(3)})`;
        ell(ctx, f.x, f.y, 7, 7); ctx.fill();       // soft halo
        ctx.fillStyle = `rgba(255,250,196,${a.toFixed(3)})`;
        ell(ctx, f.x, f.y, 1.9, 1.9); ctx.fill();   // bright core
      }
      ctx.restore();
    }
  }

  // ---- screen-space layer (identity transform): tint, atmosphere grade,
  // always-on vignette, rain streaks, lightning flash. ----
  function drawOverlay(ctx, canvas, t) {
    const W = canvas.width, H = canvas.height;
    const c = state.cur;

    // flat colour grade
    if (c.a > 0.005) {
      ctx.fillStyle = `rgba(${c.r | 0}, ${c.g | 0}, ${c.b | 0}, ${c.a.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // atmosphere: a soft top-down darkening in the preset's own hue, so dusk
    // reads violet-at-the-sky, night deep-blue, storm slate — auto-transitions
    // because it's derived from the already-lerped tint.
    if (state.atmos > 0.005) {
      const tr = (c.r * 0.45) | 0, tg = (c.g * 0.45) | 0, tb = (c.b * 0.55) | 0;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, `rgba(${tr},${tg},${tb},${state.atmos.toFixed(3)})`);
      g.addColorStop(0.6, `rgba(${tr},${tg},${tb},${(state.atmos * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${tr},${tg},${tb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // gentle vignette, always on — deepens a touch for darker moods.
    // the gradient is cached: rebuild only when the canvas or mood shifts.
    const outer = 0.16 + state.atmos * 0.5;
    const vigKey = W + "x" + H + "@" + outer.toFixed(3);
    if (state._vigKey !== vigKey) {
      const g2 = ctx.createRadialGradient(
        W / 2, H / 2, Math.min(W, H) * 0.42,
        W / 2, H / 2, Math.max(W, H) * 0.72
      );
      g2.addColorStop(0, "rgba(30, 30, 20, 0)");
      g2.addColorStop(1, `rgba(24, 26, 30, ${outer.toFixed(3)})`);
      state._vigKey = vigKey;
      state._vigGrad = g2;
    }
    ctx.fillStyle = state._vigGrad;
    ctx.fillRect(0, 0, W, H);

    // rain streaks — one batched path, slanted by wind, scrolling with time.
    if (rain()) {
      const storm = state.weather === "storm";
      const N = storm ? 190 : 90;
      const slant = 4 + state.wind * 22;   // horizontal drift per streak
      ctx.strokeStyle = storm ? "rgba(210,224,240,0.34)" : "rgba(214,228,244,0.26)";
      ctx.lineWidth = storm ? 1.6 : 1.2;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const x0 = hash(i) * (W + 80) - 40;
        const speed = 1100 + hash(i + 9) * 700;
        const len = (storm ? 20 : 14) + hash(i + 3) * 12;
        const y = ((hash(i + 5) * (H + 60) + t * speed) % (H + 60)) - 30;
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + slant * (len / 20), y + len);
      }
      ctx.stroke();
    }

    // lightning flash (double-pulse handled in update)
    if (state.flash > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(state.flash * 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return {
    set, addLight, update, drawWorld, drawOverlay, thunderClap, state,
    get wind() { return state.wind; },
  };
})();
