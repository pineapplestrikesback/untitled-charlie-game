// Tiny WebAudio toolkit — synthesized barks, jingles and a gentle
// reactive piano loop in the spirit of you-know-which-goose-game.
const AudioKit = (() => {
  let ctx = null;
  let master = null;
  let musicOn = true;
  let musicTimer = null;
  let intensity = 0; // 0 calm … 1 mischief afoot

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      startMusic();
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  function blip(freq, t0, dur, type = "sine", vol = 0.2, glideTo = null) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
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
  function bark(big = true) {
    ensure();
    const t = ctx.currentTime;
    // a woof: low pitch drop + throaty noise
    blip(big ? 190 : 420, t, 0.13, "sawtooth", 0.16, big ? 82 : 260);
    blip(big ? 130 : 330, t + 0.01, 0.11, "square", 0.07, big ? 70 : 220);
    noiseBurst(t, 0.09, 0.12, big ? 500 : 1400);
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

  // ---- reactive not-quite-Debussy ----
  const scale = [220, 246.94, 277.18, 329.63, 370, 440, 493.88, 554.37, 659.25, 740];
  let step = 0;

  function poke(amount) {
    intensity = Math.min(1, intensity + amount);
  }

  function startMusic() {
    if (musicTimer) return;
    const tick = () => {
      if (musicOn && ctx && ctx.state === "running") {
        const t = ctx.currentTime;
        intensity = Math.max(0, intensity - 0.06);
        const busy = intensity > 0.25;
        const chance = busy ? 0.85 : 0.4;
        if (Math.random() < chance) {
          const idx = Math.max(0, Math.min(scale.length - 1,
            step + Math.floor((Math.random() - 0.5) * (busy ? 6 : 3))));
          step = idx;
          blip(scale[idx], t, busy ? 0.35 : 1.4, "sine", busy ? 0.05 : 0.038);
          if (Math.random() < 0.25) blip(scale[idx] / 2, t, 1.6, "sine", 0.025);
        }
      }
      musicTimer = setTimeout(tick, intensity > 0.25 ? 170 : 420);
    };
    tick();
  }

  return { ensure, bark, yip, whine, grab, drop, munch, startle, hearts, taskDone, fanfare, braveDing, poke };
})();
