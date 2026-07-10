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

// ===================== CHARLIE =====================
// anchor: (x, y) = ground under her chest. dir: 1 right, -1 left.
// o = { walk, barking, fear (0..1), carrying, wag, proud, sitting, sniff }
function drawCharlie(ctx, x, y, dir, t, o = {}) {
  const walk = o.walk || 0;           // walk cycle phase
  const fear = o.fear || 0;
  const sitting = !!o.sitting;
  const bob = Math.sin(walk * 2) * 1.5;
  const tremble = fear > 0.15 ? Math.sin(t * 55) * fear * 1.6 : 0;

  ctx.save();
  ctx.translate(x + tremble, y);
  shadow(ctx, 0, 2, 40, 13);
  ctx.scale(dir, 1);

  const bodyY = -34 + bob;

  // tail — wags when happy, tucks when scared
  ctx.save();
  const wagSpeed = o.wag ? 14 : 5;
  const wag = Math.sin(t * wagSpeed) * (o.wag ? 0.5 : 0.14);
  const tuck = fear * 1.1;
  ctx.translate(-36, bodyY - 4);
  ctx.rotate(wag + 0.55 - (o.proud ? 0.5 : 0) + tuck);
  ctx.fillStyle = PAL.charlieDark;
  rr(ctx, -6, -5, 34, 11, 6);
  ctx.fill();
  ctx.fillStyle = PAL.charlieTan2;
  rr(ctx, 16, -5, 12, 11, 6);
  ctx.fill();
  ctx.restore();

  // legs (simple trotting sticks with paws)
  ctx.strokeStyle = PAL.charlieTan2;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  const legLen = sitting ? 14 : 24;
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

  // haunch when sitting
  if (sitting) {
    ctx.fillStyle = PAL.charlieTan;
    ell(ctx, -24, bodyY + 8, 20, 22);
    ctx.fill();
  }

  // body
  ctx.fillStyle = PAL.charlieTan;
  ell(ctx, -2, bodyY, 40, 20);
  ctx.fill();
  // black saddle
  ctx.fillStyle = PAL.charlieDark;
  ctx.beginPath();
  ctx.ellipse(-8, bodyY - 6, 30, 13, -0.12, Math.PI * 0.95, Math.PI * 2.02);
  ctx.fill();
  // cream chest
  ctx.fillStyle = PAL.charlieCream;
  ell(ctx, 26, bodyY + 8, 12, 12);
  ctx.fill();

  // head group
  const headX = 34, headY = bodyY - 22 + (o.proud ? -4 : 0) + fear * 6;
  ctx.save();
  ctx.translate(headX, headY);
  if (o.sniff) ctx.rotate(0.35);
  if (o.proud) ctx.rotate(-0.12);

  // ears — up normally, pinned back when scared
  const earBack = fear * 0.9;
  ctx.fillStyle = PAL.charlieDark;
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
  ctx.fillStyle = PAL.charlieDark;
  ctx.save();
  ctx.translate(-14, -12);
  ctx.rotate(-0.5 - earBack);
  ctx.beginPath();
  ctx.moveTo(-7, 4); ctx.lineTo(0, -19); ctx.lineTo(8, 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // skull
  ctx.fillStyle = PAL.charlieTan;
  ell(ctx, -6, -4, 15, 13);
  ctx.fill();

  // snout
  ctx.fillStyle = PAL.charlieTan;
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
  ctx.restore(); // head

  // collar
  ctx.fillStyle = PAL.collar;
  ctx.save();
  ctx.translate(26, bodyY - 10);
  ctx.rotate(0.5);
  rr(ctx, -3, -2, 8, 18, 4);
  ctx.fill();
  ctx.restore();

  // carried item in mouth
  if (o.carrying) {
    drawItemIcon(ctx, o.carrying, 46, headY + 4, t, true);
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
  ctx.strokeStyle = spec.pants || "#6b7a8c";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  const la = Math.sin(walk) * 8;
  ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(-6 + la, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -34); ctx.lineTo(6 - la, -4); ctx.stroke();
  // shoes
  ctx.fillStyle = "#5a4d3f";
  ell(ctx, -6 + la + 2, -3, 7, 4); ctx.fill();
  ell(ctx, 6 - la + 2, -3, 7, 4); ctx.fill();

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
  }
  ctx.restore();
}

// ===================== BUBBLES =====================
function drawBubble(ctx, x, y, text, o = {}) {
  ctx.save();
  ctx.translate(x, y);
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
