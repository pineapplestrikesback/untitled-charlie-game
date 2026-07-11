// Tiny WebAudio toolkit — synthesized barks, jingles and a gentle
// reactive piano loop in the spirit of you-know-which-goose-game.
const AudioKit = (() => {
  let ctx = null;
  let master = null;
  let musicGain = null;      // separate gain so moods can duck the *music* only
  let musicOn = true;
  let musicTimer = null;
  let intensity = 0; // 0 calm … 1 mischief afoot

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = currentMood.musicVol != null ? currentMood.musicVol : 1;
      musicGain.connect(master);
      startMusic();
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  // dest defaults to the shared sfx bus (master); the music loop routes
  // through musicGain instead so setMood can duck it independently.
  function blip(freq, t0, dur, type = "sine", vol = 0.2, glideTo = null, dest = null) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(dest || master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(t0, dur, vol, filterFreq) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = filterFreq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(t0);
  }

  // ---- sfx ----
  // one synthesized "woof": a sawtooth glottal source with a rise-then-fall
  // pitch contour, ~35Hz amplitude roughness (the growly grain), shaped by two
  // swept bandpass formants (the "w→OO→f" of a real bark), plus breath noise.
  function woofOnce(t, f0, dur, loud) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f0 * 0.8, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.5, t + 0.035);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.62, t + dur);

    // roughness: a subaudio flutter on the source gain
    const rough = ctx.createGain();
    rough.gain.value = 0.8;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 30 + Math.random() * 14;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.3;
    lfo.connect(lfoDepth).connect(rough.gain);

    // vocal tract: two formants that open into the "OO" and close on the "f".
    // envelope holds through the vowel, then lets go — a woof, not a tick.
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(loud, t + 0.014);
    env.gain.linearRampToValueAtTime(loud * 0.55, t + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
    const drift = 0.92 + Math.random() * 0.16;   // each woof's mouth is its own
    [[340 * drift, 560 * drift, 390 * drift, 7, 1.0],
     [760 * drift, 1150 * drift, 820 * drift, 8, 0.55]].forEach(([a, b, c, q, w]) => {
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = q;
      f.frequency.setValueAtTime(a, t);
      f.frequency.exponentialRampToValueAtTime(b, t + 0.05);
      f.frequency.exponentialRampToValueAtTime(c, t + dur);
      const fg = ctx.createGain();
      fg.gain.value = w * 3.4;                   // make up the bandpass loss
      osc.connect(rough).connect(f).connect(fg).connect(env);
    });
    // a little chest under it: the raw source, low-passed, quiet
    const chest = ctx.createBiquadFilter();
    chest.type = "lowpass"; chest.frequency.value = 240; chest.Q.value = 0.6;
    const cg = ctx.createGain(); cg.gain.value = 0.9;
    osc.connect(rough).connect(chest).connect(cg).connect(env);
    env.connect(master);

    // the breathy front edge, and a tiny "f" puff at the tail
    noiseBurst(t, 0.05, loud * 0.28, 1100);
    noiseBurst(t + dur - 0.015, 0.05, loud * 0.1, 2100);

    osc.start(t); lfo.start(t);
    osc.stop(t + dur + 0.12); lfo.stop(t + dur + 0.12);
  }

  function bark(big = true) {
    ensure();
    const t = ctx.currentTime;
    const f0 = (big ? 1 : 2.1) * (96 + Math.random() * 28);  // GSD sits low
    const dur = 0.15 + Math.random() * 0.05;
    woofOnce(t, f0, dur, 0.5);
    // now and then she doubles up — "wuff-WUFF" — a touch higher and softer
    if (Math.random() < 0.22)
      woofOnce(t + dur + 0.07 + Math.random() * 0.04, f0 * 1.12, dur * 0.9, 0.34);
    poke(0.5);
  }

  function yip() {
    ensure();
    const t = ctx.currentTime;
    blip(880, t, 0.07, "square", 0.05, 1300);
    blip(1100, t + 0.09, 0.06, "square", 0.045, 1500);
  }

  function whine() {
    ensure();
    const t = ctx.currentTime;
    blip(600, t, 0.5, "sine", 0.06, 900);
  }

  function grab() {
    ensure();
    const t = ctx.currentTime;
    noiseBurst(t, 0.05, 0.1, 2200);
    blip(300, t, 0.06, "triangle", 0.1, 380);
  }

  function drop() {
    ensure();
    const t = ctx.currentTime;
    blip(240, t, 0.08, "triangle", 0.1, 140);
  }

  function munch() {
    ensure();
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) noiseBurst(t + i * 0.13, 0.06, 0.1, 900 + i * 300);
  }

  function startle() {
    ensure();
    const t = ctx.currentTime;
    blip(520, t, 0.09, "square", 0.08, 700);
    blip(700, t + 0.08, 0.1, "square", 0.07, 520);
  }

  function hearts() {
    ensure();
    const t = ctx.currentTime;
    [660, 830, 990].forEach((f, i) => blip(f, t + i * 0.07, 0.25, "sine", 0.06));
  }

  // pencil strike + happy jingle: a task is done
  function taskDone() {
    ensure();
    const t = ctx.currentTime;
    noiseBurst(t, 0.16, 0.16, 3000); // pencil scratch
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => blip(f, t + 0.22 + i * 0.09, 0.5, "triangle", 0.09));
  }

  function fanfare() {
    ensure();
    const t = ctx.currentTime;
    const seq = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    seq.forEach((f, i) => blip(f, t + i * 0.13, 0.6, "triangle", 0.1));
    seq.forEach((f, i) => blip(f / 2, t + i * 0.13, 0.6, "sine", 0.06));
  }

  function braveDing() {
    ensure();
    const t = ctx.currentTime;
    blip(1046.5, t, 0.8, "sine", 0.1);
    blip(1318.5, t + 0.1, 0.9, "sine", 0.08);
  }

  // ---- new sfx (Phase 2 / SPEC §8) ----

  // layered low rumble, randomized 1.5-3s
  function thunder() {
    ensure();
    const t = ctx.currentTime;
    const dur = 1.5 + Math.random() * 1.5;
    for (let i = 0; i < 3; i++) {
      const f = 38 + Math.random() * 26 + i * 5;
      blip(f, t + Math.random() * 0.18, dur * (0.65 + Math.random() * 0.3), "sine",
        0.09 + Math.random() * 0.03, f * 0.6);
    }
    noiseBurst(t, dur * 0.85, 0.13, 110 + Math.random() * 70);
    noiseBurst(t + dur * 0.18, dur * 0.55, 0.08, 200 + Math.random() * 60);
  }

  // looped filtered noise bed, gain-ramped in/out — quiet rain ambience
  let rainSrc = null, rainFilt = null, rainGain = null, rainOn = false;
  function rainStart() {
    ensure();
    if (rainOn) return;
    rainOn = true;
    const t = ctx.currentTime;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 1700;
    filt.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 1); // quiet bed
    src.connect(filt).connect(g).connect(master);
    src.start(t);
    rainSrc = src; rainFilt = filt; rainGain = g;
  }
  function rainStop() {
    if (!rainOn) return;
    rainOn = false;
    ensure();
    const t = ctx.currentTime;
    const src = rainSrc, g = rainGain;
    rainSrc = null; rainFilt = null; rainGain = null;
    if (g) {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0.0001, t + 1);
    }
    if (src) { try { src.stop(t + 1.05); } catch (e) { /* already stopped, fine */ } }
  }

  function quack() {
    ensure();
    const t = ctx.currentTime;
    blip(320, t, 0.09, "sawtooth", 0.12, 200);
    blip(280, t + 0.11, 0.08, "sawtooth", 0.09, 180);
  }

  // the goose. brash, two-tone, bicycle-horn-with-attitude.
  function HONK() {
    ensure();
    const t = ctx.currentTime;
    blip(340, t, 0.16, "square", 0.22, 300);
    blip(255, t + 0.14, 0.24, "sawtooth", 0.2, 225);
    noiseBurst(t, 0.05, 0.09, 900);
  }

  function meow() {
    ensure();
    const t = ctx.currentTime;
    blip(600, t, 0.22, "sine", 0.09, 900);
    blip(760, t + 0.18, 0.18, "sine", 0.07, 500);
  }

  function splash() {
    ensure();
    const t = ctx.currentTime;
    noiseBurst(t, 0.18, 0.16, 2600);
    blip(180, t, 0.12, "sine", 0.08, 90);
  }

  // 3 rhythmic scratchy bursts
  function dig() {
    ensure();
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      noiseBurst(t + i * 0.14, 0.09, 0.13, 1700 + Math.random() * 600);
      blip(140 + i * 12, t + i * 0.14, 0.07, "square", 0.05, 90);
    }
  }

  // fast flappy flutter (Charlie shaking dry)
  function shake() {
    ensure();
    const t = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      noiseBurst(t + i * 0.045, 0.04, 0.07, 1400 + (i % 2) * 700);
    }
  }

  function honkVan() {
    ensure();
    const t = ctx.currentTime;
    blip(220, t, 0.35, "sawtooth", 0.16);
    blip(220, t + 0.42, 0.35, "sawtooth", 0.16);
  }

  function camera() {
    ensure();
    const t = ctx.currentTime;
    noiseBurst(t, 0.03, 0.14, 4200);
    noiseBurst(t + 0.05, 0.02, 0.1, 3200);
  }

  function partyHorn() {
    ensure();
    const t = ctx.currentTime;
    blip(500, t, 0.4, "sawtooth", 0.14, 640);
    noiseBurst(t, 0.06, 0.08, 3000);
  }

  // soft firework pop
  function fireworkPop() {
    ensure();
    const t = ctx.currentTime;
    noiseBurst(t, 0.12, 0.09, 1800);
    blip(500, t, 0.18, "sine", 0.05, 900);
  }

  // gentle, slow
  function snore() {
    ensure();
    const t = ctx.currentTime;
    blip(140, t, 0.5, "sine", 0.05, 90);
    blip(110, t + 0.55, 0.35, "sine", 0.04, 80);
  }

  // ---- reactive not-quite-Debussy ----
  // per-mood parameter presets for the one generative loop below.
  // "garden" reproduces the original hardcoded defaults exactly.
  const MOODS = {
    garden: {
      scale: [220, 246.94, 277.18, 329.63, 370, 440, 493.88, 554.37, 659.25, 740],
      chanceBusy: 0.85, chanceCalm: 0.4,
      jumpBusy: 6, jumpCalm: 3,
      lenBusy: 0.35, lenCalm: 1.4,
      volBusy: 0.05, volCalm: 0.038,
      octaveChance: 0.25, octaveLen: 1.6, octaveVol: 0.025,
      tempoBusy: 170, tempoCalm: 420,
      musicVol: 1,
    },
    street: { // slightly brighter tempo
      scale: [246.94, 277.18, 329.63, 370, 415.3, 440, 493.88, 554.37, 659.25, 830.61],
      chanceBusy: 0.9, chanceCalm: 0.5,
      jumpBusy: 6, jumpCalm: 4,
      lenBusy: 0.28, lenCalm: 1.0,
      volBusy: 0.05, volCalm: 0.04,
      octaveChance: 0.2, octaveLen: 1.3, octaveVol: 0.025,
      tempoBusy: 130, tempoCalm: 320,
      musicVol: 1,
    },
    vet: { // sparser, hesitant
      scale: [220, 246.94, 261.63, 329.63, 349.23, 392, 440, 466.16, 523.25, 587.33],
      chanceBusy: 0.5, chanceCalm: 0.22,
      jumpBusy: 3, jumpCalm: 2,
      lenBusy: 0.6, lenCalm: 1.8,
      volBusy: 0.045, volCalm: 0.03,
      octaveChance: 0.15, octaveLen: 2.0, octaveVol: 0.02,
      tempoBusy: 260, tempoCalm: 560,
      musicVol: 0.9,
      chords: [0, 2], chordEvery: 10, restChance: 0.22,  // hesitant: two chords, long breaths
    },
    park: { // major, lilting
      scale: [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880],
      chanceBusy: 0.8, chanceCalm: 0.45,
      jumpBusy: 5, jumpCalm: 3,
      lenBusy: 0.4, lenCalm: 1.3,
      volBusy: 0.05, volCalm: 0.04,
      octaveChance: 0.22, octaveLen: 1.6, octaveVol: 0.025,
      tempoBusy: 190, tempoCalm: 400,
      musicVol: 1,
      chords: [0, 3, 4, 1], chordEvery: 10, accent: 3,   // the lilt is a waltz
    },
    market: { // busy, staccato
      scale: [329.63, 370, 415.3, 440, 493.88, 554.37, 622.25, 659.25, 740, 830.61],
      chanceBusy: 0.95, chanceCalm: 0.6,
      jumpBusy: 7, jumpCalm: 5,
      lenBusy: 0.18, lenCalm: 0.5,
      volBusy: 0.05, volCalm: 0.04,
      octaveChance: 0.15, octaveLen: 0.9, octaveVol: 0.02,
      tempoBusy: 110, tempoCalm: 240,
      musicVol: 1,
    },
    storm: { // minor, low, slow — plus the rain bed via rainStart()
      scale: [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392],
      chanceBusy: 0.5, chanceCalm: 0.28,
      jumpBusy: 3, jumpCalm: 2,
      lenBusy: 0.9, lenCalm: 2.2,
      volBusy: 0.045, volCalm: 0.032,
      octaveChance: 0.3, octaveLen: 2.4, octaveVol: 0.025,
      tempoBusy: 340, tempoCalm: 640,
      musicVol: 0.7, // storm mood lowers master *music* volume slightly
      chords: [0, 1], chordEvery: 14, restChance: 0.2,   // brooding: rock between two lows
    },
    party: { // warm waltz-ish
      scale: [293.66, 349.23, 392, 440, 493.88, 587.33, 659.25, 698.46, 783.99, 880],
      chanceBusy: 0.85, chanceCalm: 0.5,
      jumpBusy: 5, jumpCalm: 3,
      lenBusy: 0.45, lenCalm: 1.2,
      volBusy: 0.055, volCalm: 0.042,
      octaveChance: 0.3, octaveLen: 1.6, octaveVol: 0.03,
      tempoBusy: 210, tempoCalm: 380,
      musicVol: 1,
      chords: [0, 3, 4, 1], chordEvery: 9, accent: 3,    // an actual waltz, warmly
    },
    night: { // very sparse + crickets
      scale: [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99],
      chanceBusy: 0.3, chanceCalm: 0.12,
      jumpBusy: 2, jumpCalm: 1,
      lenBusy: 1.0, lenCalm: 2.6,
      volBusy: 0.03, volCalm: 0.022,
      octaveChance: 0.1, octaveLen: 2.8, octaveVol: 0.015,
      tempoBusy: 500, tempoCalm: 900,
      musicVol: 0.6,
      cricketChance: 0.06, // tiny high blip, occasional
      chords: [0, 2], chordEvery: 8, restChance: 0.25,   // barely-there, lots of night air
    },
  };

  let currentMood = MOODS.garden;
  let step = 0;
  // phrase state for the generative loop: a slow chord rotation + breathing room
  let tickN = 0;      // ticks since the mood began
  let chordI = 0;     // which chord of the mood's progression we're on
  let restLeft = 0;   // ticks of deliberate silence (end-of-phrase breath)

  function poke(amount) {
    intensity = Math.min(1, intensity + amount);
  }

  function setMood(name) {
    ensure();
    const m = MOODS[name] || MOODS.garden;
    currentMood = m;
    step = Math.max(0, Math.min(step, m.scale.length - 1));
    tickN = 0; chordI = 0; restLeft = 0;
    if (musicGain && ctx) {
      const t = ctx.currentTime;
      const target = m.musicVol != null ? m.musicVol : 1;
      musicGain.gain.cancelScheduledValues(t);
      musicGain.gain.setValueAtTime(musicGain.gain.value, t);
      musicGain.gain.linearRampToValueAtTime(target, t + 0.8);
    }
  }

  function startMusic() {
    if (musicTimer) return;
    const tick = () => {
      const m = currentMood;
      if (musicOn && ctx && ctx.state === "running") {
        const t = ctx.currentTime;
        intensity = Math.max(0, intensity - 0.06);
        const busy = intensity > 0.25;

        // --- harmonic drift: rotate the chord every so many ticks ---
        const chords = m.chords || [0, 3, 1, 4];       // root indices into the scale
        const chordEvery = m.chordEvery || 12;
        tickN++;
        if (tickN % chordEvery === 0) {
          chordI = (chordI + 1) % chords.length;
          // announce the change with a soft, long bass root (purposeful, not random)
          const root = m.scale[chords[chordI]] / 2;
          blip(root, t, (m.octaveLen || 1.6) * 1.4, "triangle", (m.octaveVol || 0.025) * 1.1, null, musicGain);
        }
        const root = chords[chordI];
        const chordTones = [root, root + 2, root + 4].map((i) => i % m.scale.length);

        // --- phrase breathing: brief rests so it can't run on forever ---
        if (restLeft > 0) {
          restLeft--;
        } else {
          if (tickN % 8 === 0 && Math.random() < (m.restChance != null ? m.restChance : 0.14)) {
            restLeft = 2 + Math.floor(Math.random() * 3);
          }
          const chance = busy ? m.chanceBusy : m.chanceCalm;
          if (restLeft === 0 && Math.random() < chance) {
            const jump = busy ? m.jumpBusy : m.jumpCalm;
            let idx = Math.max(0, Math.min(m.scale.length - 1,
              step + Math.floor((Math.random() - 0.5) * jump)));
            // lean the walk toward the current chord (melody follows the harmony)
            if (Math.random() < 0.6) {
              let bestD = 99, best = idx;
              for (const c of chordTones) if (Math.abs(c - idx) < bestD) { bestD = Math.abs(c - idx); best = c; }
              idx = best;
            }
            step = idx;
            const len = busy ? m.lenBusy : m.lenCalm;
            // humanize: velocity varies note to note; waltz moods accent the "one"
            let vol = (busy ? m.volBusy : m.volCalm) * (0.75 + Math.random() * 0.5);
            if (m.accent && tickN % m.accent === 0) vol *= 1.3;
            const timbre = chordTones.includes(idx) && Math.random() < 0.5 ? "triangle" : "sine";
            blip(m.scale[idx], t, len, timbre, vol, null, musicGain);
            // a quiet echo a beat later — cheap depth, very goose-game
            if (Math.random() < 0.35)
              blip(m.scale[idx], t + 0.22, len * 0.8, "sine", vol * 0.35, null, musicGain);
            if (Math.random() < m.octaveChance) {
              blip(m.scale[idx] / 2, t, m.octaveLen, "sine", m.octaveVol, null, musicGain);
            }
          }
        }
        if (m.cricketChance && Math.random() < m.cricketChance) {
          blip(2200 + Math.random() * 700, t + Math.random() * 0.25, 0.06, "sine", 0.018, null, musicGain);
        }
      }
      musicTimer = setTimeout(tick, intensity > 0.25 ? currentMood.tempoBusy : currentMood.tempoCalm);
    };
    tick();
  }

  return {
    ensure, bark, yip, whine, grab, drop, munch, startle, hearts, taskDone, fanfare, braveDing, poke,
    thunder, rainStart, rainStop, quack, HONK, meow, splash, dig, shake, honkVan, camera, partyHorn,
    fireworkPop, snore, setMood,
  };
})();
