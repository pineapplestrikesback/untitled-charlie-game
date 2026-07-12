// All the drawing. Soft pastel shapes, thick-ish rounded forms,
// minimal faces — the goose-game look, but starring a German Shepherd.
const PAL = {
  grass:  "#b5d99c",
  grass2: "#a8cf8e",
  path:   "#e9ddc0",
  pathEdge: "#d9c9a4",
  road:   "#cdc7b8",
  roadLine: "#e7e2d4",
  fence:  "#d9c39a",
  fenceDark: "#c4ab7f",
  houseWall: "#f3e7d1",
  houseTrim: "#e0cba6",
  roof:   "#cd7250",
  roofDark: "#b95f40",
  shedWall: "#cbb489",
  water:  "#a7d2e0",
  ink:    "#4a4238",

  charlieTan:  "#cf9354",
  charlieTan2: "#b87c40",
  charlieDark: "#43392f",
  charlieCream:"#ecdcba",
  collar: "#c8503e",

  skin:  "#ecc9a3",
  skin2: "#d9a97c",

  vetTeal: "#8fc4ba",
  white: "#f7f3ea",

  // critters
  pigeon:     "#9aa2ab",
  pigeonDark: "#7d8792",
  beak:       "#e6a24a",   // duck & general orange bill
  duckBody:   "#e7dcc2",
  duckWing:   "#cbb98f",
  duckHead:   "#93b79c",   // pastel mallard green
  gooseBeak:  "#e8912f",
  squirrel:      "#c07a3e",
  squirrelDark:  "#a1602a",
  squirrelCream: "#ecdcba",
  kitten:     "#a9a6a0",   // grey tabby
  kittenDark: "#7c7a75",
  bone:       "#cbc0a8",   // weathered, distinct from the warm fresh biscuit
  boneDark:   "#b3a887",
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ell(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function shadow(ctx, x, y, rx, ry = rx * 0.38) {
  ctx.fillStyle = "rgba(70, 90, 50, 0.18)";
  ell(ctx, x, y, rx, ry);
  ctx.fill();
}

// mix two #rrggbb colours (f: 0 → a, 1 → b). Only called off the hot path
// (Charlie's wet-coat tint, a handful of colours per frame when wet > 0).
function hexMix(a, b, f) {
  const ar = parseInt(a.slice(1, 3), 16), ag = parseInt(a.slice(3, 5), 16), ab = parseInt(a.slice(5, 7), 16);
  const br = parseInt(b.slice(1, 3), 16), bg = parseInt(b.slice(3, 5), 16), bb = parseInt(b.slice(5, 7), 16);
  return `rgb(${(ar + (br - ar) * f) | 0}, ${(ag + (bg - ag) * f) | 0}, ${(ab + (bb - ab) * f) | 0})`;
}

// ===================== CHARLIE =====================
// anchor: (x, y) = ground under her chest. dir: 1 right, -1 left.
// o = { walk, barking, fear (0..1), carrying, wag, proud, sitting, sniff }
function drawCharlie(ctx, x, y, dir, t, o = {}) {
  const walk = o.walk || 0;           // walk cycle phase
  const fear = o.fear || 0;
  const sitting = !!o.sitting;
  const bob = Math.sin(walk * 2) * 1.5;
  const tremble = fear > 0.15 ? Math.sin(t * 55) * fear * 1.6 : 0;
  const lying = !!o.lying;

  // wet coat: lerp the four coat tones a touch darker (0 wet ⇒ identical to before)
  const wet = Math.max(0, Math.min(1, o.wet || 0));
  const wf = wet * 0.30;
  const cTan   = wet ? hexMix(PAL.charlieTan,   "#4b4535", wf) : PAL.charlieTan;
  const cTan2  = wet ? hexMix(PAL.charlieTan2,  "#3d3426", wf) : PAL.charlieTan2;
  const cDark  = wet ? hexMix(PAL.charlieDark,  "#231e17", wf) : PAL.charlieDark;
  const cCream = wet ? hexMix(PAL.charlieCream, "#b7a988", wf) : PAL.charlieCream;

  ctx.save();
  ctx.translate(x + tremble, y);
  shadow(ctx, 0, 2, 40, 13);
  ctx.scale(dir, 1);

  const bodyY = -34 + bob + (lying ? 14 : 0);

  // tail — wags when happy, tucks when scared
  ctx.save();
  const wagSpeed = o.wag ? 14 : 5;
  const wag = Math.sin(t * wagSpeed) * (o.wag ? 0.5 : 0.14);
  const tuck = fear * 1.1;
  ctx.translate(-36, bodyY - 4);
  ctx.rotate(wag + 0.55 - (o.proud ? 0.5 : 0) + tuck);
  ctx.fillStyle = cDark;
  rr(ctx, -6, -5, 34, 11, 6);
  ctx.fill();
  ctx.fillStyle = cTan2;
  rr(ctx, 16, -5, 12, 11, 6);
  ctx.fill();
  ctx.restore();

  // legs (simple trotting sticks with paws)
  ctx.strokeStyle = cTan2;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  if (lying) {
    // sphinx: front legs stretched forward, rear tucked under
    ctx.beginPath(); ctx.moveTo(8, bodyY + 12); ctx.lineTo(30, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, bodyY + 12); ctx.lineTo(20, -2); ctx.stroke();
    ctx.fillStyle = cTan2;
    ell(ctx, 30, -2, 5, 3.5); ctx.fill();
    ell(ctx, 20, -2, 5, 3.5); ctx.fill();
  } else {
    const pairs = sitting
      ? [[24, 0], [18, 0]]
      : [
          [26, Math.sin(walk) * 9],
          [16, Math.sin(walk + Math.PI) * 9],
          [-20, Math.sin(walk + Math.PI * 0.9) * 9],
          [-29, Math.sin(walk + 0.3) * 9],
        ];
    for (const [lx, swing] of pairs) {
      ctx.beginPath();
      ctx.moveTo(lx, bodyY + 12);
      ctx.lineTo(lx + swing, -2);
      ctx.stroke();
    }
  }

  // haunch when sitting or lying (rounds off the resting silhouette)
  if (sitting) {
    ctx.fillStyle = cTan;
    ell(ctx, -24, bodyY + 8, 20, 22);
    ctx.fill();
  } else if (lying) {
    ctx.fillStyle = cTan;
    ell(ctx, -22, bodyY + 10, 24, 14);
    ctx.fill();
  }

  // body
  ctx.fillStyle = cTan;
  ell(ctx, -2, bodyY, 40, 20);
  ctx.fill();
  // black saddle
  ctx.fillStyle = cDark;
  ctx.beginPath();
  ctx.ellipse(-8, bodyY - 6, 30, 13, -0.12, Math.PI * 0.95, Math.PI * 2.02);
  ctx.fill();
  // cream chest
  ctx.fillStyle = cCream;
  ell(ctx, 26, bodyY + 8, 12, 12);
  ctx.fill();

  // head group
  const headX = 34, headY = bodyY - 22 + (o.proud ? -4 : 0) + fear * 6 + (lying ? -6 : 0);
  ctx.save();
  ctx.translate(headX, headY);
  if (o.sniff) ctx.rotate(0.35);
  if (o.proud) ctx.rotate(-0.12);
  if (o.headTilt) ctx.rotate(o.headTilt);

  // ears — up normally, pinned back when scared
  const earBack = fear * 0.9;
  ctx.fillStyle = cDark;
  ctx.save();
  ctx.translate(-4, -14);
  ctx.rotate(-0.25 - earBack);
  ctx.beginPath();
  ctx.moveTo(-7, 4); ctx.lineTo(0, -20); ctx.lineTo(8, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a6a4f";
  ctx.beginPath();
  ctx.moveTo(-3, 0); ctx.lineTo(0, -12); ctx.lineTo(4, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = cDark;
  ctx.save();
  ctx.translate(-14, -12);
  ctx.rotate(-0.5 - earBack);
  ctx.beginPath();
  ctx.moveTo(-7, 4); ctx.lineTo(0, -19); ctx.lineTo(8, 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // skull
  ctx.fillStyle = cTan;
  ell(ctx, -6, -4, 15, 13);
  ctx.fill();

  // snout
  ctx.fillStyle = cTan;
  const jawDrop = o.barking ? 6 : 0;
  rr(ctx, 2, -8, 22, 12, 6);
  ctx.fill();
  // nose
  ctx.fillStyle = "#2e2a26";
  ell(ctx, 23, -4, 4.5, 4);
  ctx.fill();
  // mouth / bark
  if (o.barking) {
    ctx.fillStyle = "#5e3438";
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.quadraticCurveTo(16, 3 + jawDrop * 1.6, 24, 2);
    ctx.quadraticCurveTo(15, 10 + jawDrop, 6, 5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = "#2e2a26";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(23, 1);
    ctx.quadraticCurveTo(17, 4, 12, 2.5);
    ctx.stroke();
    if (o.pant) {
      ctx.fillStyle = "#d67f8a";
      ell(ctx, 15, 5, 3.5, 5);
      ctx.fill();
    }
  }

  // eye + brow (worried when scared)
  ctx.fillStyle = "#2e2a26";
  ell(ctx, -4, -7, 2.6, 2.8);
  ctx.fill();
  if (fear > 0.2) {
    ctx.strokeStyle = "#2e2a26";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -13);
    ctx.lineTo(-1, -11);
    ctx.stroke();
  }

  // party hat — tiny jaunty cone, wedged between the ears, survives every pose
  if (o.hat === "party") {
    ctx.save();
    ctx.translate(-8, -15);
    ctx.rotate(0.12);
    ctx.fillStyle = "#e58fb0";
    ctx.beginPath();
    ctx.moveTo(-7, 2); ctx.lineTo(1, -18); ctx.lineTo(7, 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f7d774";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(3, -10); ctx.stroke();
    ctx.fillStyle = "#d97a9e";
    rr(ctx, -8, 0, 16, 3, 1.5); ctx.fill();
    ctx.fillStyle = PAL.white;
    ell(ctx, 1, -18, 3, 3); ctx.fill();
    ctx.restore();
  }
  ctx.restore(); // head

  // sniff: dotted scent line running from the lowered snout all the way to the
  // ground (body-space, so it truly reaches the turf, not just under the nose)
  if (o.sniff) {
    ctx.fillStyle = "rgba(74, 66, 56, 0.30)";
    const nx = headX + 15, ny = headY + 6, gx = headX + 8, gy = -2;
    for (let i = 0; i <= 4; i++) {
      const f = i / 4;
      ell(ctx, nx + (gx - nx) * f, ny + (gy - ny) * f, 1.5, 1.5);
      ctx.fill();
    }
  }

  // collar
  ctx.fillStyle = PAL.collar;
  ctx.save();
  ctx.translate(26, bodyY - 10);
  ctx.rotate(0.5);
  rr(ctx, -3, -2, 8, 18, 4);
  ctx.fill();
  ctx.restore();

  // carried item in mouth (the kitten is a special guest — she dangles, she is fine)
  if (o.carrying) {
    if (o.carrying === "kitten" || o.carrying === "kittenItem") {
      drawKitten(ctx, 44, headY + 2, 1, t, { carried: true });
    } else {
      drawItemIcon(ctx, o.carrying, 46, headY + 4, t, true);
    }
  }

  // wet coat: the odd droplet flicking off the flank while she trots
  if (wet > 0.2 && !sitting && !lying) {
    ctx.fillStyle = "rgba(150, 205, 225, 0.75)";
    for (let i = 0; i < 2; i++) {
      const p = (t * 1.4 + i * 0.5) % 1;
      ell(ctx, -34 - p * 12, bodyY - 6 - Math.sin(p * Math.PI) * 15, 1.8, 2.3);
      ctx.fill();
    }
  }

  ctx.restore();
}

// ===================== HUMANS =====================
// Goose-game people: rounded bodies, tiny heads, no fuss.
// spec = { shirt, pants, hair, hairStyle, hat, skin, apron, scrubs, size }
function drawHuman(ctx, x, y, dir, t, spec, o = {}) {
  const s = spec.size || 1;
  const walk = o.walk || 0;
  const bob = Math.abs(Math.sin(walk)) * 2;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 2, 20 * s, 7 * s);
  ctx.scale(dir * s, s);

  // legs
  ctx.lineCap = "round";
  const la = Math.sin(walk) * 8;
  const footL = spec.dress ? -5 + la * 0.6 : -6 + la;
  const footR = spec.dress ? 5 - la * 0.6 : 6 - la;
  if (spec.dress) {
    // slimmer legs that peek beneath the skirt hem (skirt itself drawn below)
    ctx.strokeStyle = spec.skin || PAL.skin;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(footL, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -18); ctx.lineTo(footR, -4); ctx.stroke();
  } else {
    ctx.strokeStyle = spec.pants || "#6b7a8c";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(footL, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -34); ctx.lineTo(footR, -4); ctx.stroke();
  }
  // shoes
  ctx.fillStyle = "#5a4d3f";
  ell(ctx, footL + 2, -3, 7, 4); ctx.fill();
  ell(ctx, footR + 2, -3, 7, 4); ctx.fill();

  // the elderly stoop: a gentle forward lean of everything above the feet
  if (spec.elderly) { ctx.save(); ctx.transform(1, 0, -0.12, 1, 0, 0); }

  const torsoY = -62 - bob;

  // torso
  ctx.fillStyle = spec.shirt || "#b2543f";
  rr(ctx, -16, torsoY, 32, 34, 13);
  ctx.fill();
  if (spec.apron) {
    ctx.fillStyle = spec.apron;
    rr(ctx, -11, torsoY + 8, 22, 26, 6);
    ctx.fill();
  }
  if (spec.dress) {
    // a-line skirt flaring from the waist down over the leg tops
    ctx.fillStyle = spec.pants || "#c97b9a";
    ctx.beginPath();
    ctx.moveTo(-15, torsoY + 22);
    ctx.lineTo(-22, -6);
    ctx.quadraticCurveTo(0, -1, 22, -6);
    ctx.lineTo(15, torsoY + 22);
    ctx.closePath();
    ctx.fill();
  }

  // arms
  ctx.strokeStyle = spec.shirt || "#b2543f";
  ctx.lineWidth = 8;
  const armSwing = o.armsUp ? -1.9 : Math.sin(walk + Math.PI) * 0.3;
  ctx.save();
  ctx.translate(-13, torsoY + 8);
  ctx.rotate(0.5 + armSwing * 0.4);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.fillStyle = spec.skin || PAL.skin;
  ell(ctx, 0, 24, 4.5, 4.5); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(13, torsoY + 8);
  ctx.rotate(-0.5 + (o.armsUp ? -0.9 : -armSwing * 0.4));
  ctx.strokeStyle = spec.shirt || "#b2543f";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.fillStyle = spec.skin || PAL.skin;
  ell(ctx, 0, 24, 4.5, 4.5); ctx.fill();
  ctx.restore();

  // head
  const headY = torsoY - 12;
  ctx.fillStyle = spec.skin || PAL.skin;
  ell(ctx, 0, headY, 12, 12.5);
  ctx.fill();

  // hair
  ctx.fillStyle = spec.hair || "#5a4632";
  if (spec.hairStyle === "long") {
    ctx.beginPath();
    ctx.ellipse(-2, headY - 4, 13, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    rr(ctx, -14, headY - 6, 9, 26, 5); ctx.fill();
  } else if (spec.hairStyle === "bun") {
    ctx.beginPath();
    ctx.ellipse(0, headY - 5, 12.5, 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ell(ctx, -10, headY - 12, 5, 5); ctx.fill();
  } else if (spec.hairStyle === "cap") {
    ctx.fillStyle = spec.hat || "#4a6a94";
    ctx.beginPath();
    ctx.ellipse(0, headY - 5, 13, 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    rr(ctx, 2, headY - 9, 16, 5, 2.5);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(1, headY - 4, 12, 9, 0, Math.PI * 0.95, Math.PI * 2.1);
    ctx.fill();
  }

  // straw sunhat (keyword, kept well clear of the "cap" branch's spec.hat colour)
  if (spec.hat === "straw") {
    ctx.fillStyle = "#e3c982";
    ell(ctx, 0, headY - 6, 18, 5); ctx.fill();          // wide brim
    ctx.fillStyle = "#d8ba6a";
    rr(ctx, -8, headY - 15, 16, 10, 4); ctx.fill();     // low crown
    ctx.fillStyle = "#b98f52";
    rr(ctx, -8, headY - 8, 16, 2.5, 1); ctx.fill();     // band
  }

  // beard + glasses (a certain gentleman)
  if (spec.beard) {
    ctx.fillStyle = spec.hair;
    ctx.beginPath();
    ctx.ellipse(5, headY + 7, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.skin || PAL.skin;
    ell(ctx, 6, headY + 4, 4, 2.6);
    ctx.fill();
  }
  if (spec.glasses) {
    ctx.strokeStyle = "#3a352e";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(1, headY - 4, 8, 6);
    ctx.beginPath(); ctx.moveTo(1, headY - 1); ctx.lineTo(-4, headY - 2); ctx.stroke();
  }

  // simple eye
  ctx.fillStyle = "#3a352e";
  ell(ctx, 7, headY - 2, 1.8, 2.2);
  ctx.fill();

  // camera on a chest strap (tourist) — rides on the torso, stoop and all
  if (spec.camera) {
    ctx.strokeStyle = "#4a4238";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, torsoY + 2); ctx.lineTo(9, torsoY + 20); ctx.stroke();
    ctx.fillStyle = "#3f4750";
    rr(ctx, -2, torsoY + 16, 16, 11, 2.5); ctx.fill();
    ctx.fillStyle = "#20262c"; ell(ctx, 7, torsoY + 22, 4, 4); ctx.fill();
    ctx.fillStyle = "#8fb7d6"; ell(ctx, 7, torsoY + 22, 2, 2); ctx.fill();
    ctx.fillStyle = "#e8e2d0"; rr(ctx, 0, torsoY + 17, 3, 2.5, 1); ctx.fill();
  }

  if (spec.elderly) ctx.restore(); // end the stoop lean

  // walking cane, planted upright and unbothered by the stoop
  if (spec.elderly) {
    ctx.strokeStyle = "#8a6b45";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(15, torsoY + 20);
    ctx.lineTo(18, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15, torsoY + 20);
    ctx.quadraticCurveTo(10, torsoY + 16, 11, torsoY + 21);
    ctx.stroke();
  }

  ctx.restore();
}

// ===================== TINY DOG =====================
function drawTinyDog(ctx, x, y, dir, t, o = {}) {
  const walk = o.walk || 0;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 1, 14, 5);
  ctx.scale(dir, 1);
  const bob = Math.sin(walk * 3) * 1;
  // legs
  ctx.strokeStyle = "#e0d5c2";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(-5 + Math.sin(walk * 2) * 4, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -8); ctx.lineTo(5 - Math.sin(walk * 2) * 4, 0); ctx.stroke();
  // body
  ctx.fillStyle = "#efe6d4";
  ell(ctx, 0, -11 + bob, 12, 8);
  ctx.fill();
  ctx.fillStyle = "#cfa06a";
  ell(ctx, -5, -14 + bob, 6, 4);
  ctx.fill();
  // tail (aggressive little flag)
  ctx.strokeStyle = "#efe6d4";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-11, -14 + bob);
  ctx.quadraticCurveTo(-16, -22 + Math.sin(t * 18) * 2, -13, -24);
  ctx.stroke();
  // head — mostly ears
  const headY = -20 + bob;
  ctx.fillStyle = "#efe6d4";
  ell(ctx, 8, headY, 7.5, 7);
  ctx.fill();
  // giant chihuahua ears
  ctx.fillStyle = "#e0d0b8";
  ctx.beginPath(); ctx.moveTo(2, headY - 3); ctx.lineTo(-1, headY - 17); ctx.lineTo(8, headY - 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(9, headY - 5); ctx.lineTo(12, headY - 18); ctx.lineTo(15, headY - 4); ctx.closePath(); ctx.fill();
  // face
  ctx.fillStyle = "#2e2a26";
  ell(ctx, 14.5, headY + 1, 2, 2); ctx.fill();
  ell(ctx, 9, headY - 1, 1.6, 1.9); ctx.fill();
  if (o.yapping) {
    ctx.fillStyle = "#5e3438";
    ell(ctx, 13, headY + 4, 2.5, 2 + Math.abs(Math.sin(t * 20)) * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ===================== PIGEON =====================
// grey, pecks at the lawn, erupts into a panic of flaps when shooed.
function drawPigeon(ctx, x, y, dir, t, o = {}) {
  const pecking = !!o.pecking, fleeing = !!o.fleeing;
  ctx.save();
  ctx.translate(x, y);
  const lift = fleeing ? 8 + Math.abs(Math.sin(t * 18)) * 6 : 0;
  shadow(ctx, 0, 1, 12, fleeing ? 3 : 4);
  ctx.translate(0, -lift);
  ctx.scale(dir, 1);
  const peck = pecking ? -Math.abs(Math.sin(t * 7)) * 6 : 0; // head dips to the ground
  // spindly feet (only while grounded)
  if (!fleeing) {
    ctx.strokeStyle = "#d0863f";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(-2, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -3); ctx.lineTo(3, 0); ctx.stroke();
  }
  // tail
  ctx.fillStyle = PAL.pigeonDark;
  ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(-18, -7); ctx.lineTo(-9, -5); ctx.closePath(); ctx.fill();
  // body
  ctx.fillStyle = PAL.pigeon;
  ell(ctx, 0, -9, 11, 8); ctx.fill();
  // wing — flaps hard when fleeing, folded otherwise
  const flap = fleeing ? Math.sin(t * 18) * 0.9 : 0.18;
  ctx.save();
  ctx.translate(-2, -10);
  ctx.rotate(-flap);
  ctx.fillStyle = PAL.pigeonDark;
  ell(ctx, -2, 0, 8, 4); ctx.fill();
  ctx.restore();
  // head
  const hx = 9, hy = -16 + peck;
  ctx.fillStyle = PAL.pigeon;
  ell(ctx, hx, hy, 5, 5); ctx.fill();
  // iridescent neck dab
  ctx.fillStyle = "rgba(150, 190, 165, 0.5)";
  ell(ctx, hx - 2, hy + 3, 2.5, 2); ctx.fill();
  // beak
  ctx.fillStyle = "#d0863f";
  ctx.beginPath(); ctx.moveTo(hx + 4, hy); ctx.lineTo(hx + 10, hy + 1); ctx.lineTo(hx + 4, hy + 2.5); ctx.closePath(); ctx.fill();
  // eye
  ctx.fillStyle = "#2e2a26";
  ell(ctx, hx + 2, hy - 1, 1.2, 1.2); ctx.fill();
  ctx.restore();
}

// ===================== DUCK =====================
// pastel mallard: cream body, soft-green head, orange bill. drifts on the pond.
function drawDuck(ctx, x, y, dir, t, o = {}) {
  const swim = !!o.swimming;
  ctx.save();
  ctx.translate(x, y);
  const bobY = swim ? Math.sin(t * 2) * 1.2 : 0;
  if (swim) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.5;
    ell(ctx, 0, 2, 16, 4); ctx.stroke(); // waterline ripple
  } else {
    shadow(ctx, 0, 1, 15, 5);
  }
  ctx.translate(0, bobY);
  ctx.scale(dir, 1);
  // little orange feet (paddling only shows when waddling)
  if (!swim) {
    ctx.strokeStyle = PAL.beak;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    const la = Math.sin(t * 6) * 3;
    ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-2 + la, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(3 - la, 0); ctx.stroke();
  }
  // body
  ctx.fillStyle = PAL.duckBody;
  ell(ctx, 0, -10, 15, 9); ctx.fill();
  // cheeky tail curl
  ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(-20, -16); ctx.lineTo(-12, -9); ctx.closePath(); ctx.fill();
  // folded wing + a hint of speculum
  ctx.fillStyle = PAL.duckWing;
  ell(ctx, -2, -11, 8, 5); ctx.fill();
  ctx.fillStyle = "rgba(140, 170, 200, 0.7)";
  ell(ctx, -6, -9, 3, 2); ctx.fill();
  // neck + head
  ctx.fillStyle = PAL.duckHead;
  rr(ctx, 10, -22, 7, 15, 3.5); ctx.fill();
  ell(ctx, 15, -24, 6.5, 6); ctx.fill();
  // white neck ring
  ctx.strokeStyle = PAL.white;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(11, -18); ctx.lineTo(17, -18); ctx.stroke();
  // bill
  ctx.fillStyle = PAL.beak;
  rr(ctx, 19, -26, 9, 5, 2.5); ctx.fill();
  // eye
  ctx.fillStyle = "#2e2a26";
  ell(ctx, 17, -25, 1.3, 1.4); ctx.fill();
  ctx.restore();
}

// ===================== THE GOOSE =====================
// white, orange bill, long S-neck, taller than the ducks, one very mean little eye.
// It is horrible. It honks.
function drawGoose(ctx, x, y, dir, t, o = {}) {
  const honking = !!o.honking, menacing = !!o.menacing;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 1, 17, 5);
  ctx.scale(dir, 1);
  // tall orange legs
  ctx.strokeStyle = PAL.gooseBeak;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  const la = Math.sin(t * 4) * 2;
  ctx.beginPath(); ctx.moveTo(-2, -14); ctx.lineTo(-3 + la, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -14); ctx.lineTo(3 - la, 0); ctx.stroke();
  ctx.fillStyle = PAL.gooseBeak;
  ell(ctx, -3 + la, 0, 3.5, 1.6); ctx.fill();
  ell(ctx, 3 - la, 0, 3.5, 1.6); ctx.fill();
  // big white body
  ctx.fillStyle = PAL.white;
  ell(ctx, 0, -20, 18, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(-26, -24); ctx.lineTo(-15, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(210, 205, 195, 0.9)";
  ctx.lineWidth = 1.5;
  ell(ctx, -2, -20, 11, 7); ctx.stroke();
  // the neck: forward and low when menacing, thrust out when honking
  const thrust = honking ? 6 : 0;
  const lower = menacing ? 10 : 0;
  const hx = 24 + thrust + lower, hy = -46 + lower * 1.2;
  ctx.strokeStyle = PAL.white;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(10, -26);
  ctx.quadraticCurveTo(20 + lower * 0.4, -44 + lower, hx, hy);
  ctx.stroke();
  // head
  ctx.fillStyle = PAL.white;
  ell(ctx, hx, hy, 6, 5.5); ctx.fill();
  // bill — a gaping two-part honk, or a smug closed wedge
  ctx.fillStyle = PAL.gooseBeak;
  if (honking) {
    ctx.beginPath(); ctx.moveTo(hx + 3, hy - 2); ctx.lineTo(hx + 16, hy - 4); ctx.lineTo(hx + 4, hy - 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 3, hy + 1); ctx.lineTo(hx + 16, hy + 3); ctx.lineTo(hx + 4, hy + 2); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(hx + 3, hy - 2); ctx.lineTo(hx + 15, hy); ctx.lineTo(hx + 3, hy + 2.5); ctx.closePath(); ctx.fill();
  }
  ell(ctx, hx + 3, hy - 3, 2.5, 2.5); ctx.fill(); // bill-base knob
  // the mean little eye + an unmistakably cross brow
  ctx.fillStyle = "#2e2a26";
  ell(ctx, hx + 1, hy - 2, 1.5, 1.7); ctx.fill();
  ctx.strokeStyle = "#2e2a26";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(hx - 3, hy - 5); ctx.lineTo(hx + 3, hy - 3); ctx.stroke();
  ctx.restore();
}

// ===================== SQUIRREL =====================
// russet, enormous tail, bounds in little arcs.
function drawSquirrel(ctx, x, y, dir, t, o = {}) {
  const bounding = !!o.bounding;
  ctx.save();
  ctx.translate(x, y);
  const hop = bounding ? Math.abs(Math.sin(t * 8)) * 7 : 0;
  shadow(ctx, 0, 1, 10, 3.5);
  ctx.translate(0, -hop);
  ctx.scale(dir, 1);
  // the tail — a great curling plume behind
  ctx.save();
  ctx.translate(-8, -8);
  ctx.rotate(Math.sin(t * 6) * (bounding ? 0.15 : 0.05));
  ctx.fillStyle = PAL.squirrel;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(-16, 4, -14, -14);
  ctx.quadraticCurveTo(-12, -26, -2, -22);
  ctx.quadraticCurveTo(-10, -18, -8, -6);
  ctx.quadraticCurveTo(-6, 2, 0, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.squirrelCream;
  ell(ctx, -8, -14, 3.5, 7); ctx.fill();
  ctx.restore();
  // legs
  ctx.strokeStyle = PAL.squirrelDark;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(6, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-6, 0); ctx.stroke();
  // body
  ctx.fillStyle = PAL.squirrel;
  ell(ctx, 0, -9, 9, 7); ctx.fill();
  ctx.fillStyle = PAL.squirrelCream;
  ell(ctx, 4, -6, 4, 4); ctx.fill();
  // head
  const hx = 8, hy = -15;
  ctx.fillStyle = PAL.squirrel;
  ell(ctx, hx, hy, 5.5, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx - 2, hy - 4); ctx.lineTo(hx - 3, hy - 9); ctx.lineTo(hx + 1, hy - 5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 2, hy - 4); ctx.lineTo(hx + 4, hy - 9); ctx.lineTo(hx + 5, hy - 4); ctx.closePath(); ctx.fill();
  // nose + eye
  ctx.fillStyle = "#2e2a26";
  ell(ctx, hx + 5, hy, 1.4, 1.4); ctx.fill();
  ell(ctx, hx + 1, hy - 1, 1.4, 1.6); ctx.fill();
  ctx.restore();
}

// ===================== KITTEN =====================
// small grey tabby. sits, meows, or dangles limply-but-perfectly-fine by the
// scruff when Charlie is carrying it (carried mode anchors at the scruff pinch).
function drawKitten(ctx, x, y, dir, t, o = {}) {
  const carried = !!o.carried, sitting = !!o.sitting;
  ctx.save();
  ctx.translate(x, y);

  if (carried) {
    ctx.rotate(Math.sin(t * 2) * 0.08 - 0.05); // a resigned little sway
    // scruff, pinched at the anchor
    ctx.fillStyle = PAL.kittenDark;
    ell(ctx, 0, 0, 3, 2.5); ctx.fill();
    // body, hanging vertically
    ctx.fillStyle = PAL.kitten;
    ell(ctx, 0, 11, 7, 10); ctx.fill();
    ctx.strokeStyle = PAL.kittenDark;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5, 6 + i * 5); ctx.lineTo(5, 6 + i * 5); ctx.stroke(); }
    // limp dangling legs
    ctx.strokeStyle = PAL.kitten;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-3, 17); ctx.lineTo(-4, 25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, 17); ctx.lineTo(4, 25); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 19); ctx.quadraticCurveTo(9, 21, 7, 13); ctx.stroke(); // tail curl
    // head, hanging, thoroughly content
    ctx.fillStyle = PAL.kitten;
    ell(ctx, -2, -2, 6, 5.5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(-9, -10); ctx.lineTo(-3, -6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(3, -11); ctx.lineTo(5, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#2e2a26";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(-3, -2, 1.6, 0.2, Math.PI - 0.2); ctx.stroke(); // blissful closed eye
    ctx.restore();
    return;
  }

  // grounded — sitting neatly or standing
  shadow(ctx, 0, 1, 9, 3);
  ctx.scale(dir, 1);
  // tail, held up with a hopeful little quiver
  ctx.strokeStyle = PAL.kitten;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.quadraticCurveTo(-14, -6, -11, -14 + Math.sin(t * 3) * 2);
  ctx.stroke();
  if (!sitting) {
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(5, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-4, 0); ctx.stroke();
  }
  // body
  ctx.fillStyle = PAL.kitten;
  if (sitting) ell(ctx, -1, -8, 8, 10); else ell(ctx, 0, -7, 10, 7);
  ctx.fill();
  // tabby stripes
  ctx.strokeStyle = PAL.kittenDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(-6, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-2, -5); ctx.stroke();
  // head
  const hx = sitting ? 3 : 8, hy = sitting ? -16 : -12;
  ctx.fillStyle = PAL.kitten;
  ell(ctx, hx, hy, 6, 5.5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx - 5, hy - 3); ctx.lineTo(hx - 7, hy - 9); ctx.lineTo(hx - 1, hy - 5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 2, hy - 5); ctx.lineTo(hx + 4, hy - 10); ctx.lineTo(hx + 5, hy - 4); ctx.closePath(); ctx.fill();
  // big green eyes + pink nose
  ctx.fillStyle = "#3f6b52";
  ell(ctx, hx - 1, hy - 1, 1.4, 1.8); ctx.fill();
  ell(ctx, hx + 4, hy - 1, 1.4, 1.8); ctx.fill();
  ctx.fillStyle = "#d67f8a";
  ell(ctx, hx + 2, hy + 2, 1.2, 1); ctx.fill();
  ctx.restore();
}

// ===================== DIG MOUND =====================
// a subtle scratch of turned earth. {visible} controls prominence — the engine
// decides *when* (distance + sniff); this just draws faint vs. clear.
function drawDigMound(ctx, x, y, t, o = {}) {
  const vis = o.visible ? 1 : 0.4;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.5 * vis;
  ctx.fillStyle = "#8a6b45";
  ell(ctx, 0, 0, 15, 6); ctx.fill();
  ctx.globalAlpha = 0.85 * vis;
  ctx.fillStyle = "#75542f";
  ell(ctx, 0, -2, 11, 4.5); ctx.fill();
  // a couple of turned clods
  ctx.fillStyle = "#5f4526";
  ell(ctx, -6, -1, 2.5, 2); ctx.fill();
  ell(ctx, 5, 0, 2, 1.6); ctx.fill();
  if (o.visible) {
    // a faint sparkle so the player clocks it while sniffing
    ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3;
    ctx.fillStyle = "#f4ead2";
    ell(ctx, 7, -5, 1.4, 1.4); ctx.fill();
  }
  ctx.restore();
}

// ===================== ROBOT VACUUM =====================
function drawVacuum(ctx, x, y, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 3, 26, 9);
  const spin = o.active ? t * 2 : 0;
  ctx.fillStyle = "#7d8288";
  ell(ctx, 0, -8, 26, 14);
  ctx.fill();
  ctx.fillStyle = "#9aa0a6";
  ell(ctx, 0, -11, 22, 11);
  ctx.fill();
  ctx.fillStyle = "#5d6166";
  ell(ctx, 0, -12, 9, 5);
  ctx.fill();
  ctx.fillStyle = o.active ? "#d6564a" : "#6a6e73";
  ell(ctx, 0, -12, 2.6, 2.2);
  ctx.fill();
  if (o.active) {
    // menacing whirr lines
    ctx.strokeStyle = "rgba(90,95,100,0.5)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, -8, 30 + Math.sin(t * 6 + i) * 2, a, a + 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ===================== ITEMS =====================
function drawItemIcon(ctx, kind, x, y, t, held = false) {
  // invisible gameplay targets: no icon, and no orphaned bobbing shadow either
  if ((kind === "kittenItem" || kind === "grannyPet") && !held) return;
  ctx.save();
  ctx.translate(x, y);
  if (!held) {
    shadow(ctx, 0, 6, 13, 5);
    ctx.translate(0, Math.sin(t * 2.4) * 1.6);
  } else {
    ctx.rotate(0.3);
  }
  switch (kind) {
    case "chicken": {
      ctx.fillStyle = "#d8934f";
      ell(ctx, 0, -4, 12, 8.5);
      ctx.fill();
      ctx.fillStyle = "#eec489";
      ell(ctx, -3, -7, 6, 3.5);
      ctx.fill();
      ctx.strokeStyle = "#f4ead2";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(18, 2); ctx.stroke();
      ctx.fillStyle = "#f4ead2";
      ell(ctx, 19, 2, 3.4, 3); ctx.fill();
      break;
    }
    case "letter": {
      ctx.fillStyle = "#f6efdd";
      ctx.save();
      ctx.rotate(-0.08);
      rr(ctx, -12, -9, 24, 16, 2);
      ctx.fill();
      ctx.strokeStyle = "#c9b98f";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-12, -9); ctx.lineTo(0, 1); ctx.lineTo(12, -9); ctx.stroke();
      ctx.fillStyle = "#8fc4ba";
      ell(ctx, 6, -1, 3, 3); ctx.fill();
      ctx.restore();
      break;
    }
    case "trowel": {
      ctx.save();
      ctx.rotate(0.5);
      ctx.fillStyle = "#b2543f";
      rr(ctx, -14, -3, 12, 6, 3);
      ctx.fill();
      ctx.fillStyle = "#9aa0a6";
      ctx.beginPath();
      ctx.moveTo(-2, -5); ctx.lineTo(14, -3); ctx.lineTo(14, 3); ctx.lineTo(-2, 5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }
    case "ball": {
      ctx.fillStyle = "#d6564a";
      ell(ctx, 0, -4, 9, 9);
      ctx.fill();
      ctx.fillStyle = "#f4ead2";
      ctx.beginPath();
      ctx.ellipse(0, -4, 9, 9, 0, -0.6, 0.7);
      ctx.ellipse(0, -4, 4, 9, 0, 0.7, -0.6, true);
      ctx.fill();
      break;
    }
    case "icecream": {
      ctx.fillStyle = "#e8b87c";
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(0, 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f7ddea";
      ell(ctx, 0, -12, 8, 7); ctx.fill();
      ctx.fillStyle = "#fdf3f8";
      ell(ctx, -2, -14, 3, 2.5); ctx.fill();
      break;
    }
    case "scoop": {
      ctx.fillStyle = "#f7ddea";
      ell(ctx, 0, -4, 8, 7); ctx.fill();
      ctx.fillStyle = "#fdf3f8";
      ell(ctx, -2, -6, 3, 2.5); ctx.fill();
      break;
    }
    case "biscuit": {
      ctx.fillStyle = "#c99a5e";
      // bone shape
      rr(ctx, -10, -6, 20, 7, 3.5);
      ctx.fill();
      ell(ctx, -10, -5, 4, 4.5); ctx.fill();
      ell(ctx, -10, 0, 4, 4.5); ctx.fill();
      ell(ctx, 10, -5, 4, 4.5); ctx.fill();
      ell(ctx, 10, 0, 4, 4.5); ctx.fill();
      break;
    }
    case "bone": {
      // a proper old buried bone — grey-tan and weathered, unlike the fresh biscuit
      ctx.save();
      ctx.rotate(-0.35);
      ctx.fillStyle = PAL.bone;
      rr(ctx, -11, -3, 22, 6, 3); ctx.fill();
      ell(ctx, -11, -4, 4, 4); ctx.fill();
      ell(ctx, -11, 1, 4, 4); ctx.fill();
      ell(ctx, 11, -4, 4, 4); ctx.fill();
      ell(ctx, 11, 1, 4, 4); ctx.fill();
      ctx.strokeStyle = PAL.boneDark;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(3, 1); ctx.stroke();
      ctx.restore();
      break;
    }
    case "sock": {
      ctx.fillStyle = "#dfe6ea";
      rr(ctx, -4, -12, 8, 14, 4); ctx.fill();  // leg
      rr(ctx, -4, 0, 14, 7, 4); ctx.fill();    // foot
      ell(ctx, 9, 3, 4, 4); ctx.fill();        // toe
      ctx.fillStyle = "#c7d3d9";
      rr(ctx, -4, -10, 8, 3, 1.5); ctx.fill(); // cuff stripe
      break;
    }
    case "laundryShirt": {
      ctx.fillStyle = "#8fb7d6";
      rr(ctx, -8, -6, 16, 14, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-14, -1); ctx.lineTo(-8, 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(14, -1); ctx.lineTo(8, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7aa6c8";
      ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(0, -2); ctx.lineTo(4, -6); ctx.closePath(); ctx.fill();
      break;
    }
    case "sausage": {
      ctx.save();
      ctx.rotate(-0.25);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#b5623f";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, -8, 10, 2); ctx.stroke();
      ctx.strokeStyle = "#8f4a2e";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-11, 1); ctx.lineTo(-13, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, 1); ctx.lineTo(13, 4); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 220, 200, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-8, -1); ctx.quadraticCurveTo(0, -8, 8, -1); ctx.stroke();
      ctx.restore();
      break;
    }
    case "pastry": {
      // a plump croissant
      ctx.fillStyle = "#e0a862";
      ctx.beginPath();
      ctx.moveTo(-11, 4);
      ctx.quadraticCurveTo(-6, -10, 6, -8);
      ctx.quadraticCurveTo(12, -7, 11, 3);
      ctx.quadraticCurveTo(4, -2, -11, 4);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#c98a44";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-2, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -7); ctx.lineTo(4, 1); ctx.stroke();
      ctx.fillStyle = "rgba(255, 240, 210, 0.5)";
      ell(ctx, 0, -6, 5, 2); ctx.fill();
      break;
    }
    case "coin": {
      ctx.fillStyle = "#d3a93a";
      ell(ctx, 0, -2, 9, 9); ctx.fill();
      ctx.fillStyle = "#efce62";
      ell(ctx, 0, -2, 6.5, 6.5); ctx.fill();
      ctx.fillStyle = "#c69a2e";
      ell(ctx, 0, -2, 3.4, 4.4); ctx.fill();   // engraved boss (no per-frame text)
      // a glint that skates across the face
      const gp = Math.sin(t * 3) * 0.5 + 0.5;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ell(ctx, -4 + gp * 8, -6 + gp * 3, 1.6, 1.6); ctx.fill();
      break;
    }
    case "wallet": {
      ctx.fillStyle = "#7a5233";
      rr(ctx, -11, -8, 22, 16, 3); ctx.fill();
      ctx.fillStyle = "#bcd6b0";
      rr(ctx, 4, -9, 7, 4, 1); ctx.fill();     // a peeking note
      ctx.fillStyle = "#8a5f3d";
      rr(ctx, -11, -8, 22, 8, 3); ctx.fill();  // flap
      ctx.fillStyle = "#d3a93a";
      rr(ctx, -3, -2, 6, 4, 1.5); ctx.fill();  // clasp
      ctx.strokeStyle = "rgba(60, 40, 25, 0.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-9, -6, 18, 12);
      break;
    }
    case "glassesItem": {
      ctx.fillStyle = "rgba(180, 210, 220, 0.35)";
      ell(ctx, -6, -2, 4, 4); ctx.fill();
      ell(ctx, 6, -2, 4, 4); ctx.fill();
      ctx.strokeStyle = "#3a352e";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(-6, -2, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, -2, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1, -2); ctx.lineTo(1, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, -3); ctx.lineTo(-15, -5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -3); ctx.lineTo(15, -5); ctx.stroke();
      break;
    }
    case "flashlight": {
      const night = (typeof Ambience !== "undefined" && Ambience.state &&
                     (Ambience.state.light === "dusk" || Ambience.state.light === "night"));
      ctx.save();
      ctx.rotate(-0.3);
      if (night) {
        // warm cone, cheap translucent wedges (no gradient)
        ctx.fillStyle = "rgba(255, 236, 170, 0.28)";
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(30, -12); ctx.lineTo(30, 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255, 244, 200, 0.22)";
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(24, -7); ctx.lineTo(24, 7); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#4a5560";
      rr(ctx, -12, -4, 16, 8, 3); ctx.fill();
      ctx.fillStyle = "#69747f";
      rr(ctx, 2, -6, 8, 12, 2); ctx.fill();
      ctx.fillStyle = night ? "#fff6cf" : "#cdd6dc";
      ell(ctx, 9, 0, 3.5, 5); ctx.fill();
      ctx.restore();
      break;
    }
    case "baguette": {
      ctx.save();
      ctx.rotate(-0.5);
      ctx.fillStyle = "#d8a860";
      rr(ctx, -15, -4, 30, 8, 4); ctx.fill();
      ctx.fillStyle = "#c08a44";
      ell(ctx, -14, 0, 3, 4); ctx.fill();
      ell(ctx, 14, 0, 3, 4); ctx.fill();
      ctx.strokeStyle = "#b5813f";
      ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5 - 1, -3); ctx.lineTo(i * 5 + 2, 1); ctx.stroke(); }
      ctx.restore();
      break;
    }
    case "bell": {
      // the butcher's brass service bell. it dings. it must be yours.
      ctx.fillStyle = "#6a5136";
      ell(ctx, 0, 2, 10, 3); ctx.fill();               // wooden base
      ctx.fillStyle = "#d3a93a";
      ctx.beginPath(); ctx.arc(0, -2, 8.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#efce62";
      ctx.beginPath(); ctx.arc(-2, -3, 5.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#b8922e";
      rr(ctx, -2, -13, 4, 3.5, 1.5); ctx.fill();       // the button. the DINGER.
      const bg = Math.sin(t * 3.2) * 0.5 + 0.5;        // a proud little glint
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ell(ctx, -5 + bg * 9, -6, 1.5, 1.5); ctx.fill();
      break;
    }
    case "scrap": {
      // a butcher's meat scrap
      ctx.fillStyle = "#c56b52";
      ell(ctx, 0, -2, 8, 6); ctx.fill();
      ctx.fillStyle = "#e08b72";
      ell(ctx, -2, -4, 3.5, 2.5); ctx.fill();
      ctx.strokeStyle = "#9c4d38";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, -1); ctx.stroke();
      break;
    }
    case "sandwich": {
      // the receptionist's lunch. do NOT.
      ctx.fillStyle = "#e8c98a";                       // top slice
      rr(ctx, -11, -10, 22, 6, 3); ctx.fill();
      ctx.fillStyle = "#8fbf78";                       // lettuce frill
      for (let i = -2; i <= 2; i++) { ell(ctx, i * 4.4, -4, 3, 2); ctx.fill(); }
      ctx.fillStyle = "#d88a7a";                       // something pink and delicious
      rr(ctx, -10, -4, 20, 3, 1.5); ctx.fill();
      ctx.fillStyle = "#e8c98a";                       // bottom slice
      rr(ctx, -11, -1, 22, 5, 3); ctx.fill();
      ctx.fillStyle = "#d9b06c";
      ell(ctx, -5, -12, 1.2, 1.2); ctx.fill();         // seeds
      ell(ctx, 3, -11.5, 1.2, 1.2); ctx.fill();
      break;
    }
    case "breadstick": {
      ctx.save();
      ctx.rotate(-0.55);
      ctx.fillStyle = "#dcb673";
      rr(ctx, -13, -2.5, 26, 5, 2.5); ctx.fill();
      ctx.fillStyle = "#c79a52";
      for (let i = -2; i <= 2; i++) { ell(ctx, i * 5, 0, 1, 1.2); ctx.fill(); }
      ctx.restore();
      break;
    }
    case "wholeChicken": {
      // a whole roast bird — bigger, glorious, faintly absurd
      ctx.fillStyle = "#d69a54";
      ell(ctx, 0, -2, 16, 12); ctx.fill();
      ctx.fillStyle = "#e7b877";
      ell(ctx, -4, -6, 9, 5); ctx.fill();
      ctx.fillStyle = "#c98a48";
      ctx.save(); ctx.translate(-6, -10); ctx.rotate(-0.5); rr(ctx, -3, -8, 6, 12, 3); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(6, -10); ctx.rotate(0.5); rr(ctx, -3, -8, 6, 12, 3); ctx.fill(); ctx.restore();
      ctx.fillStyle = "#f4ead2";
      ell(ctx, -11, -16, 2.5, 2.5); ctx.fill();
      ell(ctx, 11, -16, 2.5, 2.5); ctx.fill();
      ctx.strokeStyle = "#7fae5f";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(2, -11); ctx.lineTo(6, -16); ctx.stroke();
      ctx.fillStyle = "#8fc06a";
      ell(ctx, 6, -16, 2, 2.5); ctx.fill();
      break;
    }
    case "invitation": {
      ctx.save();
      ctx.rotate(-0.06);
      ctx.fillStyle = "#fbeef0";
      rr(ctx, -12, -9, 24, 17, 2); ctx.fill();
      ctx.strokeStyle = "#e0b7c2";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-10, -7, 20, 13);
      ctx.restore();
      // a little red bow, tied dead centre
      ctx.fillStyle = "#d0424f";
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(-8, -5); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(8, -5); ctx.lineTo(8, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#b8323e";
      ell(ctx, 0, -1, 2.5, 2.5); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

// ===================== BUBBLES =====================
function drawBubble(ctx, x, y, text, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  // bubbles live in world space, so a zoomed-out camera (small phones) shrinks
  // the dialogue below reading size — swell them back toward a constant
  // on-screen size, tail staying pinned at (x, y)
  const zoom = (typeof G !== "undefined" && G.cam && G.cam.zoom) || 1;
  const k = Math.min(1.6, 1 / Math.max(0.62, zoom));
  if (k > 1) ctx.scale(k, k);
  const fs = o.big ? 26 : 19;
  ctx.font = `${o.emoji ? fs + 4 : fs}px "Avenir Next", sans-serif`;
  const w = Math.max(34, ctx.measureText(text).width + 18);
  const h = fs + 16;
  ctx.fillStyle = "rgba(253, 250, 240, 0.96)";
  ctx.strokeStyle = "rgba(74, 66, 56, 0.25)";
  ctx.lineWidth = 2;
  rr(ctx, -w / 2, -h - 12, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, -13);
  ctx.lineTo(0, -2);
  ctx.lineTo(7, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, -12 - h / 2 + 2);
  ctx.restore();
}

// floating hearts / sparks
function drawParticle(ctx, p) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
  ctx.font = `${p.size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(p.glyph, p.x, p.y);
  ctx.restore();
}
