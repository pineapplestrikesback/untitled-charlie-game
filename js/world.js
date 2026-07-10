// The world: a garden with a house (Act I), a street (Act II),
// and at the far end — the vet. (Act III. Be brave.)
const World = {
  width: 3400,
  height: 1400,

  // gameplay state the props care about
  gateOpen: false,
  vetDoorOpen: false,
  parkGateOpen: false,     // opens Day 4 (the park gap)
  marketGateOpen: false,   // opens Day 5 (the high-street gap)
  partyMode: false,        // Day 7 decorations
  chickenOnTable: true,

  colliders: [],   // {x,y,w,h} static rects
  props: [],       // {x, y, draw(ctx,t)} y-sorted with entities
  gates: [],       // {flag, x, y, w, h} — dynamic colliders, solid while !World[flag]
};

function addCollider(x, y, w, h) { World.colliders.push({ x, y, w, h }); }
function addProp(x, y, draw) { World.props.push({ x, y, draw }); }

// deterministic scatter
function srand(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// ---------------- ground ----------------
function drawGround(ctx, t) {
  ctx.fillStyle = PAL.grass;
  ctx.fillRect(0, 0, World.width, World.height);

  // mottled grass blobs
  for (let i = 0; i < 220; i++) {
    const gx = srand(i) * World.width;
    const gy = srand(i + 500) * World.height;
    ctx.fillStyle = i % 2 ? PAL.grass2 : "#c0e0a8";
    ell(ctx, gx, gy, 30 + srand(i + 900) * 60, 14 + srand(i + 1300) * 24);
    ctx.fill();
  }

  // patio in front of the house
  ctx.fillStyle = PAL.path;
  rr(ctx, 120, 470, 620, 120, 8); ctx.fill();
  // path: patio → gate
  rr(ctx, 640, 600, 620, 110, 8); ctx.fill();

  // road (street area, runs to the vet)
  ctx.fillStyle = PAL.road;
  ctx.fillRect(1260, 560, 1360, 200);
  // sidewalks
  ctx.fillStyle = PAL.path;
  ctx.fillRect(1260, 520, 1360, 40);
  ctx.fillRect(1260, 760, 1360, 40);
  // dashed centerline (the road dead-ends at the vet's door)
  ctx.fillStyle = PAL.roadLine;
  for (let x = 1300; x < 2540; x += 90) {
    rr(ctx, x, 654, 44, 10, 5);
    ctx.fill();
  }

  // flowerbed soil
  ctx.fillStyle = "#a57c52";
  rr(ctx, 130, 1010, 360, 150, 14);
  ctx.fill();
  ctx.fillStyle = "#946d46";
  rr(ctx, 142, 1022, 336, 126, 12);
  ctx.fill();

  // grass tufts
  ctx.strokeStyle = "rgba(110, 150, 85, 0.7)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 140; i++) {
    const gx = srand(i + 2000) * World.width;
    const gy = srand(i + 2600) * World.height;
    const sway = Math.sin(t * 1.5 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + sway, gy - 7, gx + sway * 1.6, gy - 12);
    ctx.stroke();
  }
}

// ---------------- prop painters ----------------
function propHouse(x, y) {
  addProp(x + 240, y + 350, (ctx) => {
    // walls
    ctx.fillStyle = PAL.houseWall;
    rr(ctx, x, y + 90, 480, 260, 6);
    ctx.fill();
    // door
    ctx.fillStyle = "#a86b48";
    rr(ctx, x + 205, y + 260, 70, 90, [30, 30, 0, 0]);
    ctx.fill();
    ctx.fillStyle = "#e8b23a";
    ell(ctx, x + 262, y + 310, 4, 4);
    ctx.fill();
    // windows
    for (const wx of [x + 60, x + 350]) {
      ctx.fillStyle = "#b8d8e0";
      rr(ctx, wx, y + 160, 70, 60, 6);
      ctx.fill();
      ctx.strokeStyle = PAL.houseTrim;
      ctx.lineWidth = 6;
      ctx.strokeRect(wx, y + 160, 70, 60);
      ctx.beginPath();
      ctx.moveTo(wx + 35, y + 160); ctx.lineTo(wx + 35, y + 220);
      ctx.stroke();
      // window box flowers
      ctx.fillStyle = "#d6564a";
      for (let f = 0; f < 4; f++) { ell(ctx, wx + 10 + f * 17, y + 224, 6, 6); ctx.fill(); }
    }
    // roof
    ctx.fillStyle = PAL.roof;
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 100);
    ctx.lineTo(x + 240, y - 30);
    ctx.lineTo(x + 504, y + 100);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.roofDark;
    rr(ctx, x - 24, y + 88, 528, 18, 8);
    ctx.fill();
    // chimney
    ctx.fillStyle = PAL.roofDark;
    rr(ctx, x + 360, y - 4, 34, 50, 4);
    ctx.fill();
  });
  addCollider(x, y + 90, 480, 250);
}

function propShed(x, y) {
  addProp(x + 115, y + 170, (ctx) => {
    ctx.fillStyle = PAL.shedWall;
    rr(ctx, x, y + 40, 230, 130, 5);
    ctx.fill();
    ctx.fillStyle = "#8a6a45";
    rr(ctx, x + 85, y + 90, 60, 80, [6, 6, 0, 0]);
    ctx.fill();
    ctx.fillStyle = PAL.roofDark;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 48);
    ctx.lineTo(x + 115, y - 16);
    ctx.lineTo(x + 244, y + 48);
    ctx.closePath();
    ctx.fill();
  });
  addCollider(x, y + 40, 230, 122);
}

function propDoghouse(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 4, 66, 18);
    // body
    ctx.fillStyle = "#c1573f";
    rr(ctx, -60, -95, 120, 95, 6);
    ctx.fill();
    // arch door
    ctx.fillStyle = "#5e3428";
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(-28, -40);
    ctx.arc(0, -40, 28, Math.PI, 0);
    ctx.lineTo(28, 0);
    ctx.closePath();
    ctx.fill();
    // roof
    ctx.fillStyle = "#8f3f2e";
    ctx.beginPath();
    ctx.moveTo(-74, -88);
    ctx.lineTo(0, -128);
    ctx.lineTo(74, -88);
    ctx.closePath();
    ctx.fill();
    // name plaque
    ctx.fillStyle = "#f4e6c8";
    rr(ctx, -34, -84, 68, 20, 9);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.font = "bold 13px 'Avenir Next', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CHARLIE", 0, -73.5);
    ctx.restore();
  });
  addCollider(x - 60, y - 80, 120, 70);
}

function propBBQ(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 3, 40, 12);
    ctx.strokeStyle = "#3f3a34";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(-26, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -40); ctx.lineTo(26, 0); ctx.stroke();
    ctx.fillStyle = "#4a453e";
    ell(ctx, 0, -48, 36, 16);
    ctx.fill();
    ctx.fillStyle = "#332f2a";
    ell(ctx, 0, -52, 32, 11);
    ctx.fill();
    // grill marks + sausage
    ctx.fillStyle = "#c76b4a";
    ell(ctx, -8, -53, 10, 4); ctx.fill();
    ell(ctx, 10, -51, 9, 3.5); ctx.fill();
    // smoke
    ctx.fillStyle = "rgba(240, 240, 235, 0.5)";
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.5 + i * 0.33) % 1;
      ell(ctx, Math.sin(ph * 6) * 8, -70 - ph * 46, 8 + ph * 10, 6 + ph * 7);
      ctx.fill();
    }
    ctx.restore();
  });
  addCollider(x - 34, y - 46, 68, 42);
}

function propTable(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 3, 58, 15);
    ctx.strokeStyle = "#8a6a45";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-44, -42); ctx.lineTo(-48, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, -42); ctx.lineTo(48, 0); ctx.stroke();
    ctx.fillStyle = "#c89a62";
    rr(ctx, -56, -56, 112, 18, 6);
    ctx.fill();
    // plate (chicken item itself is drawn by the item system)
    ctx.fillStyle = PAL.white;
    ell(ctx, 0, -56, 22, 8);
    ctx.fill();
    ctx.restore();
  });
  addCollider(x - 56, y - 50, 112, 44);
}

function propFenceV(x, y1, y2) {
  // vertical picket fence run
  addProp(x, y2, (ctx) => {
    ctx.fillStyle = PAL.fenceDark;
    rr(ctx, x - 4, y1 - 34, 8, y2 - y1 + 30, 4);
    ctx.fill();
    ctx.fillStyle = PAL.fence;
    for (let py = y1; py < y2; py += 34) {
      rr(ctx, x - 9, py - 40, 18, 40, [9, 9, 2, 2]);
      ctx.fill();
    }
  });
  addCollider(x - 9, y1 - 20, 18, y2 - y1 + 10);
}

function propGate(x, y1, y2) {
  addProp(x, y2 + 30, (ctx, t) => {
    if (World.gateOpen) {
      // swung-open gate leaf
      ctx.save();
      ctx.translate(x, y1);
      ctx.rotate(1.25);
      ctx.fillStyle = "#b9986a";
      rr(ctx, -6, 0, 12, y2 - y1, 5);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = "#b9986a";
      for (let py = y1 + 6; py < y2; py += 26) {
        rr(ctx, x - 7, py - 34, 14, 36, [7, 7, 2, 2]);
        ctx.fill();
      }
      ctx.fillStyle = "#a3855c";
      rr(ctx, x - 10, y1 + 14, 20, 8, 4); ctx.fill();
      rr(ctx, x - 10, y2 - 30, 20, 8, 4); ctx.fill();
    }
  });
  // collider handled dynamically in main.js (gateCollider)
}

function propBench(x, y) {
  addProp(x, y, (ctx) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 2, 62, 13);
    ctx.strokeStyle = "#6f6a60";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-48, -30); ctx.lineTo(-48, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, -30); ctx.lineTo(48, 0); ctx.stroke();
    ctx.fillStyle = "#b2865a";
    rr(ctx, -60, -40, 120, 14, 6); ctx.fill();
    rr(ctx, -60, -72, 120, 12, 6); ctx.fill();
    ctx.restore();
  });
  addCollider(x - 60, y - 34, 120, 30);
}

function propCart(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 3, 70, 16);
    // wheels
    ctx.fillStyle = "#5a544c";
    ell(ctx, -38, -8, 13, 13); ctx.fill();
    ell(ctx, 38, -8, 13, 13); ctx.fill();
    ctx.fillStyle = "#8c867c";
    ell(ctx, -38, -8, 5, 5); ctx.fill();
    ell(ctx, 38, -8, 5, 5); ctx.fill();
    // body
    ctx.fillStyle = PAL.white;
    rr(ctx, -60, -70, 120, 56, 10);
    ctx.fill();
    ctx.fillStyle = "#f2b8cf";
    rr(ctx, -60, -70, 120, 16, [10, 10, 0, 0]);
    ctx.fill();
    // painted cone
    ctx.fillStyle = "#e8b87c";
    ctx.beginPath();
    ctx.moveTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(0, -18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f7ddea";
    ell(ctx, 0, -38, 9, 8); ctx.fill();
    // awning
    ctx.fillStyle = "#e598b8";
    ctx.beginPath();
    ctx.moveTo(-70, -108);
    ctx.lineTo(70, -108);
    ctx.lineTo(78, -84);
    ctx.lineTo(-78, -84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.white;
    for (let i = -3; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 26, -84);
      ctx.lineTo(i * 26 + 26, -84);
      ctx.lineTo(i * 26 + 13, -74);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#8c867c";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-62, -84); ctx.lineTo(-62, -70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(62, -84); ctx.lineTo(62, -70); ctx.stroke();
    ctx.restore();
  });
  addCollider(x - 60, y - 60, 120, 56);
}

function propTree(x, y, s = 1) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    shadow(ctx, 0, 4, 55, 18);
    ctx.fillStyle = "#9a7350";
    rr(ctx, -10, -60, 20, 60, 6);
    ctx.fill();
    const sway = Math.sin(t * 0.8 + x) * 3;
    ctx.fillStyle = "#7fb069";
    ell(ctx, sway, -100, 58, 44); ctx.fill();
    ctx.fillStyle = "#8fbf78";
    ell(ctx, sway - 20, -120, 40, 32); ctx.fill();
    ell(ctx, sway + 26, -116, 36, 28); ctx.fill();
    ctx.fillStyle = "#a3d18a";
    ell(ctx, sway + 2, -132, 30, 22); ctx.fill();
    ctx.restore();
  });
  addCollider(x - 14, y - 26, 28, 24);
}

function propBush(x, y, s = 1) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    shadow(ctx, 0, 2, 36, 10);
    ctx.fillStyle = "#8fbf78";
    ell(ctx, -14, -14, 22, 17); ctx.fill();
    ell(ctx, 14, -13, 20, 15); ctx.fill();
    ctx.fillStyle = "#a3d18a";
    ell(ctx, 0, -22, 22, 16); ctx.fill();
    ctx.restore();
  });
}

function propFlowers(x, y, w, h) {
  addProp(x + w / 2, y + h, (ctx, t) => {
    const cols = Math.floor(w / 42);
    const rows = Math.floor(h / 40);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const fx = x + 24 + i * 42 + srand(i * 31 + j) * 10;
        const fy = y + 26 + j * 40 + srand(i + j * 47) * 10;
        const sway = Math.sin(t * 2 + i + j) * 1.5;
        ctx.strokeStyle = "#6d9a55";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx + sway, fy - 10, fx + sway, fy - 18);
        ctx.stroke();
        const colors = ["#e8788a", "#e8b23a", "#d6564a", "#c77bb8"];
        ctx.fillStyle = colors[(i + j * 3) % colors.length];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + t * 0.2;
          ell(ctx, fx + sway + Math.cos(a) * 5, fy - 18 + Math.sin(a) * 5, 3.5, 3.5);
          ctx.fill();
        }
        ctx.fillStyle = "#f4e6c8";
        ell(ctx, fx + sway, fy - 18, 3, 3);
        ctx.fill();
      }
    }
  });
}

function propVet(x, y) {
  // x,y = top-left of building. Doll-house style: no roof, walls visible.
  const w = 680, h = 620;
  const doorY1 = y + 440, doorY2 = y + 540; // gap in west wall, facing the road
  addProp(x + w / 2, y + 4, (ctx) => {
    // floor (draw early via low y-sort anchor)
    ctx.fillStyle = "#eef1ea";
    rr(ctx, x, y, w, h, 4);
    ctx.fill();
    // checker tiles
    ctx.fillStyle = "#dde5da";
    for (let i = 0; i < (w - 70) / 55; i++) {
      for (let j = 0; j < (h - 70) / 55; j++) {
        if ((i + j) % 2 === 0) ctx.fillRect(x + 8 + i * 55, y + 8 + j * 55, 48, 48);
      }
    }
  });

  const wallFill = (ctx, wx, wy, ww, wh) => {
    ctx.fillStyle = "#cfd8cf";
    rr(ctx, wx, wy, ww, wh, 5);
    ctx.fill();
    ctx.fillStyle = PAL.vetTeal;
    rr(ctx, wx, wy, ww, Math.min(8, wh), 3);
    ctx.fill();
  };

  // north wall + sign
  addProp(x + w / 2, y + 20, (ctx) => {
    wallFill(ctx, x, y, w, 18);
    // VET sign standing above the north wall
    ctx.fillStyle = PAL.white;
    rr(ctx, x + w / 2 - 110, y - 66, 220, 54, 10);
    ctx.fill();
    ctx.fillStyle = PAL.vetTeal;
    rr(ctx, x + w / 2 - 110, y - 66, 220, 54, 10);
    ctx.strokeStyle = PAL.vetTeal;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#d6564a";
    rr(ctx, x + w / 2 - 92, y - 52, 26, 26, 4); ctx.fill();
    rr(ctx, x + w / 2 - 92 + 8, y - 60, 10, 42, 3); ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.font = "bold 30px 'Avenir Next', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("V E T", x + w / 2 - 44, y - 38);
  });
  // west wall, split by the door (it faces the road)
  addProp(x + 9, y + h, (ctx) => {
    wallFill(ctx, x, y, 18, doorY1 - y);
    wallFill(ctx, x, doorY2, 18, y + h - doorY2);
    if (!World.vetDoorOpen) {
      ctx.fillStyle = PAL.vetTeal;
      rr(ctx, x - 3, doorY1 + 4, 24, doorY2 - doorY1 - 8, 6);
      ctx.fill();
      ctx.fillStyle = PAL.white;
      ell(ctx, x + 9, doorY1 + 22, 4, 4);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(x + 9, doorY2 - 4);
      ctx.rotate(-0.5);
      ctx.fillStyle = PAL.vetTeal;
      rr(ctx, -11, 0, 22, doorY2 - doorY1 - 8, 6);
      ctx.fill();
      ctx.restore();
    }
  });
  // east wall + solid south wall
  addProp(x + w - 9, y + h, (ctx) => wallFill(ctx, x + w - 18, y, 18, h));
  addProp(x + w / 2, y + h + 2, (ctx) => wallFill(ctx, x, y + h - 18, w, 18));

  // reception counter (north-east)
  addProp(x + 500, y + 150, (ctx) => {
    ctx.fillStyle = "#b2865a";
    rr(ctx, x + 380, y + 90, 240, 60, 10);
    ctx.fill();
    ctx.fillStyle = "#c89a62";
    rr(ctx, x + 380, y + 84, 240, 18, 8);
    ctx.fill();
    // jar of biscuits on the counter!
    ctx.fillStyle = "rgba(200, 220, 230, 0.7)";
    rr(ctx, x + 560, y + 62, 36, 34, 6);
    ctx.fill();
    ctx.fillStyle = "#c99a5e";
    ell(ctx, x + 570, y + 86, 6, 4); ctx.fill();
    ell(ctx, x + 584, y + 82, 6, 4); ctx.fill();
    ell(ctx, x + 577, y + 76, 6, 4); ctx.fill();
  });
  addCollider(x + 380, y + 88, 240, 56);

  // exam mat (center)
  addProp(x + 250, y + 330, (ctx) => {
    ctx.fillStyle = PAL.vetTeal;
    rr(ctx, x + 160, y + 280, 180, 110, 14);
    ctx.fill();
    ctx.fillStyle = "#a9d4cc";
    rr(ctx, x + 172, y + 290, 156, 90, 10);
    ctx.fill();
    // little paw print
    ctx.fillStyle = "rgba(74, 66, 56, 0.25)";
    ell(ctx, x + 250, y + 336, 9, 8); ctx.fill();
    for (let i = 0; i < 3; i++) {
      ell(ctx, x + 238 + i * 12, y + 322, 4, 4.5);
      ctx.fill();
    }
  });

  // poster on the north wall area
  addProp(x + 150, y + 30, (ctx) => {
    ctx.fillStyle = PAL.white;
    rr(ctx, x + 110, y + 26, 80, 60, 4);
    ctx.fill();
    ctx.strokeStyle = PAL.vetTeal;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 110, y + 26, 80, 60);
    // a poster of... a good dog
    ctx.fillStyle = PAL.charlieTan;
    ell(ctx, x + 150, y + 60, 16, 12);
    ctx.fill();
    ctx.fillStyle = PAL.charlieDark;
    ctx.beginPath();
    ctx.moveTo(x + 138, y + 52); ctx.lineTo(x + 141, y + 42); ctx.lineTo(x + 147, y + 51);
    ctx.closePath(); ctx.fill();
  });

  // wall colliders
  addCollider(x, y, w, 18);                        // north
  addCollider(x, y, 18, doorY1 - y);               // west, above door
  addCollider(x, doorY2, 18, y + h - doorY2);      // west, below door
  addCollider(x + w - 18, y, 18, h);               // east
  addCollider(x, y + h - 18, w, 18);               // south
}

// small fenced yard for the tiny dog (street area)
function propYard(x, y) {
  // three-sided pen, open on the south
  addProp(x + 90, y + 6, (ctx) => {
    ctx.fillStyle = PAL.fenceDark;
    rr(ctx, x, y - 26, 180, 6, 3); ctx.fill();
    ctx.fillStyle = PAL.fence;
    for (let px = x; px <= x + 180; px += 30) {
      rr(ctx, px - 6, y - 40, 12, 34, [6, 6, 2, 2]);
      ctx.fill();
    }
  });
  addProp(x + 4, y + 130, (ctx) => {
    ctx.fillStyle = PAL.fence;
    for (let py = y; py <= y + 120; py += 30) {
      rr(ctx, x - 6, py - 34, 12, 30, [6, 6, 2, 2]);
      ctx.fill();
    }
  });
  addProp(x + 176, y + 130, (ctx) => {
    ctx.fillStyle = PAL.fence;
    for (let py = y; py <= y + 120; py += 30) {
      rr(ctx, x + 174, py - 34, 12, 30, [6, 6, 2, 2]);
      ctx.fill();
    }
  });
  addCollider(x - 6, y - 34, 192, 12);
  addCollider(x - 6, y - 20, 12, 146);
  addCollider(x + 174, y - 20, 12, 146);
  // food bowl
  addProp(x + 90, y + 70, (ctx) => {
    ctx.fillStyle = "#c77bb8";
    ell(ctx, x + 90, y + 66, 13, 6);
    ctx.fill();
    ctx.fillStyle = "#8a5c80";
    ell(ctx, x + 90, y + 64, 9, 3.5);
    ctx.fill();
  });
}

// hedge ring around the whole world
function propHedges() {
  const H = 46;
  addProp(World.width / 2, H - 4, (ctx, t) => {
    ctx.fillStyle = "#79a86a";
    for (let hx = 0; hx < World.width; hx += 70) {
      ell(ctx, hx + 35, 18 + Math.sin(hx) * 4, 48, 30);
      ctx.fill();
    }
  });
  addProp(World.width / 2, World.height + 30, (ctx) => {
    ctx.fillStyle = "#79a86a";
    for (let hx = 0; hx < World.width; hx += 70) {
      ell(ctx, hx + 35, World.height - 14 + Math.sin(hx) * 4, 48, 30);
      ctx.fill();
    }
  });
  addProp(6, World.height / 2 + 400, (ctx) => {
    ctx.fillStyle = "#79a86a";
    for (let hy = 0; hy < World.height; hy += 60) {
      ell(ctx, 12 + Math.sin(hy) * 4, hy + 30, 30, 40);
      ctx.fill();
    }
  });
  addProp(World.width - 6, World.height / 2 + 401, (ctx) => {
    ctx.fillStyle = "#79a86a";
    for (let hy = 0; hy < World.height; hy += 60) {
      ell(ctx, World.width - 12 + Math.sin(hy) * 4, hy + 30, 30, 40);
      ctx.fill();
    }
  });
  addCollider(-20, 0, World.width + 40, 40);
  addCollider(-20, World.height - 36, World.width + 40, 40);
  addCollider(0, -20, 36, World.height + 40);
  addCollider(World.width - 36, -20, 36, World.height + 40);
}

// ---------------- assemble the world ----------------
const GATE = { x: 1240, y1: 630, y2: 740 };

// Dynamic colliders (generalized gates). main.js dynamicColliders() returns
// the ones whose World[flag] is still falsy. The two southern gaps sit on the
// (future) interior hedge line at y≈1380–1420; while World.height is 1400 the
// bottom hedge already seals the south, so registering them now is harmless.
World.gates = [
  { flag: "gateOpen",       x: 1231, y: GATE.y1 - 14, w: 18,  h: GATE.y2 - GATE.y1 + 20 },
  { flag: "vetDoorOpen",    x: 2614, y: 640,          w: 30,  h: 100 },
  { flag: "parkGateOpen",   x: 560,  y: 1380,         w: 160, h: 40 },
  { flag: "marketGateOpen", x: 2180, y: 1380,         w: 160, h: 40 },
];

function buildWorld() {
  propHedges();
  propHouse(120, 120);
  propShed(950, 140);
  propBBQ(760, 470);
  propTable(890, 500);
  propDoghouse(380, 800);
  propFlowers(140, 1010, 340, 150);
  propTree(680, 1150, 1.1);
  propTree(1080, 950, 0.9);
  propBush(640, 880);
  propBush(940, 1000);   // the trowel hides here
  propBush(180, 640);

  // garden fence (right edge) with gate
  propFenceV(1240, 90, GATE.y1 - 10);
  propFenceV(1240, GATE.y2 + 10, 1330);
  propGate(1240, GATE.y1, GATE.y2);

  // street
  propBench(1620, 960);
  propCart(2080, 480);
  propYard(1500, 170);
  propTree(1420, 1210);
  propTree(1900, 1280, 1.2);
  propTree(2350, 1150, 0.85);
  propBush(2280, 1060);  // the ball hides here
  propBush(1800, 1120);
  propBush(2480, 460);

  // vet
  propVet(2620, 200);
}
buildWorld();
