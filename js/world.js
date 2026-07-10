// The world: a garden with a house (Act I), a street (Act II),
// and at the far end — the vet. (Act III. Be brave.)
const World = {
  width: 3400,
  height: 2800,   // grew south for the park + high street (y 0..1400 untouched)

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
  nightLights: [], // {x,y,r,color} lamppost/window pools, (re)fed to Ambience each dusk/night
};

function addCollider(x, y, w, h) { World.colliders.push({ x, y, w, h }); }
function addProp(x, y, draw) { World.props.push({ x, y, draw }); }

// deterministic scatter
function srand(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// New-district colours — soft pastels sampled from the PAL family, kept local
// so we never bolt one-off names onto the shared palette.
const C_WATER_DEEP    = "#8fbfd4";  // pond depths (a shade under PAL.water)
const C_WATER_SHALLOW = "#c1e3ee";  // the wadeable north-shore crescent
const C_POND_SAND     = "#e2d2a4";  // sandy shore, a warmer PAL.path
const C_COBBLE        = "#c6bfb0";  // high-street stones (kin to PAL.road)
const C_COBBLE_LINE   = "#b3ab98";  // stone seams
const C_DIRT          = "#bda074";  // trampled market ground
const C_REED          = "#8aa85e";  // pond reeds
const C_OAK_LEAF      = "#79b062";  // the great oak's canopy
const C_STONE         = "#d8d2c4";  // fountain basin / weighing plate
const C_STONE_DK      = "#c3bcab";  // stone shadow
const C_IRON          = "#6a6258";  // lampposts, wrought and tired
const C_BULB          = "#ffe6a6";  // warm lamp glass
const C_AWN_A         = "#e79aa6";  // awning stripe (rose)
const C_AWN_B         = "#f3ddc2";  // awning stripe (cream)
const C_BUTCHER_WALL  = "#eec6bd";
const C_BAKERY_WALL   = "#f1e3c6";
const C_CAFE_WALL     = "#cfe1d5";

// Camera-rect test in WORLD coords. The render ctx is already translated by
// -G.cam, and update() stashes the view size on G. Before the first play frame
// G.viewW is 0 (update bails on the title screen) — draw everything then, so a
// stale zero can never blank the world.
function inView(x, y, pad = 120) {
  if (typeof G === "undefined" || !G.viewW) return true;
  return x > G.cam.x - pad && x < G.cam.x + G.viewW + pad &&
         y > G.cam.y - pad && y < G.cam.y + G.viewH + pad;
}

// Where's the water? "deep" (has colliders, can't be entered),
// "shallow" (wadeable, no collider — main.js splashes & sets charlie.wet), or null.
// The pond's north shore has a shallow crescent; the fountain's rim pool is
// shallow around a deep (collider'd) central pedestal.
World.waterAt = function (x, y) {
  // the park pond — ellipse centre (820, 2160), rx 330, ry 190
  const dx = (x - 820) / 330, dy = (y - 2160) / 190;
  if (dx * dx + dy * dy <= 1) {
    const ix = (x - 820) / (330 - 45), iy = (y - 2160) / (190 - 45);
    const nearEdge = ix * ix + iy * iy > 1;             // within ~45px of the rim
    if (nearEdge && y < 2160 && x > 560 && x < 1080) return "shallow"; // north shore only
    return "deep";
  }
  // the high-street fountain — centre (2900, 2450)
  const fd = Math.hypot(x - 2900, y - 2450);
  if (fd < 28) return "deep";       // the pedestal core (blocked anyway)
  if (fd < 58) return "shallow";    // rim pool — Day 5 wades here for the coin
  return null;
};

// ---------------- ground ----------------
function drawGround(ctx, t) {
  ctx.fillStyle = PAL.grass;
  ctx.fillRect(0, 0, World.width, World.height);

  // mottled grass blobs — positions are static, so compute them exactly once
  if (!World._blobs) {
    World._blobs = [];
    const blobN = Math.round(220 * World.height / 1400);
    for (let i = 0; i < blobN; i++) {
      World._blobs.push({
        x: srand(i) * World.width,
        y: srand(i + 500) * World.height,
        rx: 30 + srand(i + 900) * 60,
        ry: 14 + srand(i + 1300) * 24,
        alt: i % 2,
      });
    }
  }
  for (const b of World._blobs) {
    if (!inView(b.x, b.y, 90)) continue;
    ctx.fillStyle = b.alt ? PAL.grass2 : "#c0e0a8";
    ell(ctx, b.x, b.y, b.rx, b.ry);
    ctx.fill();
  }

  // fetch meadow — a mown, slightly paler clearing (kept clear of props & colliders)
  if (inView(1400, 2400, 260)) {
    ctx.fillStyle = "#bfe1a1";
    ell(ctx, 1400, 2400, 240, 210); ctx.fill();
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

  // grass tufts — camera-culled, scaled to the taller world. Drawn BEFORE the
  // district ground so the pond/cobbles cleanly cover any tufts in their footprint
  // (no grass sprouting out of the water).
  ctx.strokeStyle = "rgba(110, 150, 85, 0.7)";
  ctx.lineWidth = 2;
  if (!World._tufts) {
    World._tufts = [];
    const tuftN = Math.round(140 * World.height / 1400);
    for (let i = 0; i < tuftN; i++) {
      World._tufts.push({ x: srand(i + 2000) * World.width, y: srand(i + 2600) * World.height, i });
    }
  }
  for (const tf of World._tufts) {
    if (!inView(tf.x, tf.y, 30)) continue;
    const sway = Math.sin(t * 1.5 + tf.i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(tf.x, tf.y);
    ctx.quadraticCurveTo(tf.x + sway, tf.y - 7, tf.x + sway * 1.6, tf.y - 12);
    ctx.stroke();
  }

  // the new districts' ground, painted last so water/stone sit over the grass
  // detail (both self-cull if the camera is elsewhere)
  drawPondGround(ctx, t);
  drawHighStreetGround(ctx, t);
}

// the pond, painted at ground level (reeds/ducks/goose sit on top as entities)
function drawPondGround(ctx, t) {
  const PX = 820, PY = 2160, RX = 330, RY = 190;
  if (!inView(PX, PY, RX + 80)) return;
  // sandy shore
  ctx.fillStyle = C_POND_SAND;
  ell(ctx, PX, PY + 4, RX + 40, RY + 30); ctx.fill();
  // deep water body
  ctx.fillStyle = C_WATER_DEEP;
  ell(ctx, PX, PY, RX, RY); ctx.fill();
  // north-shore shallows: a paler wadeable crescent, clipped inside the pond
  ctx.save();
  ctx.beginPath(); ctx.ellipse(PX, PY, RX, RY, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = C_WATER_SHALLOW;
  ctx.fillRect(560, PY - RY - 6, 520, 78);
  ctx.restore();
  // rim highlight + a couple of lazy ripples
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(PX, PY, RX - 4, RY - 4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const rp = (t * 0.22 + i * 0.25) % 1;
    ctx.globalAlpha = (1 - rp) * 0.5;
    const cx = PX + (srand(i * 9 + 1) * 2 - 1) * 150;
    const cy = PY + (srand(i * 9 + 5) * 2 - 1) * 70;
    ell(ctx, cx, cy, 10 + rp * 60, 6 + rp * 34); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// the cobbled high street + trampled market dirt
function drawHighStreetGround(ctx, t) {
  if (!inView(2530, 2110, 820)) return;
  // sidewalks flanking the cobbles (north = shopfronts, south = stalls)
  ctx.fillStyle = PAL.path;
  ctx.fillRect(1760, 1972, 1540, 30);
  ctx.fillRect(1760, 2220, 1540, 30);
  // cobbles
  ctx.fillStyle = C_COBBLE;
  ctx.fillRect(1760, 2000, 1540, 220);
  // stone seams (culled deterministic scatter)
  ctx.fillStyle = C_COBBLE_LINE;
  for (let i = 0; i < 260; i++) {
    const sx = 1760 + srand(i * 3 + 11) * 1540;
    const sy = 2000 + srand(i * 3 + 17) * 220;
    if (!inView(sx, sy, 20)) continue;
    ell(ctx, sx, sy, 7, 4.2); ctx.fill();
  }
  // trampled dirt beneath the two market stalls
  ctx.fillStyle = C_DIRT;
  ell(ctx, 2000, 2408, 130, 62); ctx.fill();
  ell(ctx, 2450, 2408, 130, 62); ctx.fill();
  ctx.fillStyle = "#ad9066";
  for (let i = 0; i < 40; i++) {
    const sx = 1880 + srand(i * 5 + 3) * 690;
    const sy = 2372 + srand(i * 5 + 9) * 72;
    if (!inView(sx, sy, 16)) continue;
    ell(ctx, sx, sy, 4, 2.4); ctx.fill();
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

// interior hedge row (y≈1380–1420) splitting north (garden/street) from the
// south (park/high street), with two gaps: park 560–720, market 2180–2340.
// The gaps stay sealed by the World.gates entries until their flags flip; our
// solid segments fill everything between them.
function propInteriorHedge() {
  // each gap maps to its gate flag: while the flag is false the hedge grows
  // across the gap (a visible seal); when a cutscene flips it, the hedge parts.
  const gaps = [[560, 720, "parkGateOpen"], [2180, 2340, "marketGateOpen"]];
  const gapFlag = (cx) => {
    for (const g of gaps) if (cx >= g[0] - 18 && cx <= g[1] + 18) return g[2];
    return null;
  };
  addProp(World.width / 2, 1418, (ctx) => {
    for (let hx = 0; hx < World.width; hx += 64) {
      const cx = hx + 32;
      const gf = gapFlag(cx);
      if (gf && World[gf]) continue;   // this gap is open — leave a clear doorway
      ctx.fillStyle = "#6b9a5e";
      ell(ctx, cx, 1410, 42, 17); ctx.fill();
      ctx.fillStyle = "#79a86a";
      ell(ctx, cx, 1400 + Math.sin(hx * 0.7) * 4, 44, 27); ctx.fill();
    }
  });
  // solid segments (colliders match the gate rects: gaps 560–720, 2180–2340; band y 1380–1420)
  addCollider(-20, 1380, 580, 40);                       // world-left → 560
  addCollider(720, 1380, 1460, 40);                      // 720 → 2180
  addCollider(2340, 1380, World.width + 20 - 2340, 40);  // 2340 → world-right
}

// a great oak — bigger, knuckly, with a knothole the squirrel calls home
function propOak(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 6, 92, 30);
    const sway = Math.sin(t * 0.6 + x) * 3;
    ctx.fillStyle = "#8a6a48";
    rr(ctx, -22, -122, 44, 124, 10); ctx.fill();
    ctx.fillStyle = "#7a5c3e";
    rr(ctx, -22, -122, 16, 124, [10, 0, 0, 10]); ctx.fill();
    ctx.fillStyle = "#4a3626"; // knothole (mind the squirrel)
    ell(ctx, 4, -62, 8, 11); ctx.fill();
    ctx.fillStyle = C_OAK_LEAF;
    ell(ctx, sway, -182, 112, 86); ctx.fill();
    ctx.fillStyle = "#8bc06e";
    ell(ctx, sway - 58, -208, 68, 52); ctx.fill();
    ell(ctx, sway + 64, -200, 62, 48); ctx.fill();
    ctx.fillStyle = "#a6d488";
    ell(ctx, sway + 4, -236, 54, 40); ctx.fill();
    ctx.restore();
  });
  addCollider(x - 26, y - 40, 52, 40);
}

// picnic blanket + hamper (ground-level, no collider — the sausage is grabbed off it)
function propPicnic(x, y) {
  addProp(x, y - 42, (ctx) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    rr(ctx, -70, -46, 140, 92, 10); ctx.clip();
    ctx.fillStyle = "#e88b8b";
    ctx.fillRect(-70, -46, 140, 92);
    ctx.fillStyle = "rgba(247,243,234,0.55)";
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2 === 0) ctx.fillRect(-70 + i * 28, -46 + j * 23, 28, 23);
    ctx.restore();
    // hamper
    ctx.fillStyle = "#b98a4e"; rr(ctx, 30, -34, 34, 24, 6); ctx.fill();
    ctx.fillStyle = "#a5793f"; rr(ctx, 28, -38, 38, 8, 4); ctx.fill();
    ctx.strokeStyle = "#a5793f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(47, -34, 15, Math.PI, 0); ctx.stroke();
    ctx.restore();
  });
}

// a clump of reeds + cattails on the shore (decorative, no collider)
function propReeds(x, y, n = 6) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const rx = (srand(x + i) * 2 - 1) * 22;
      const h = 30 + srand(x + i + 3) * 24;
      const sway = Math.sin(t * 1.4 + i + x) * 4;
      ctx.strokeStyle = C_REED; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.quadraticCurveTo(rx + sway * 0.5, -h * 0.6, rx + sway, -h);
      ctx.stroke();
      ctx.fillStyle = "#9c7a4e";
      rr(ctx, rx + sway - 2.5, -h - 9, 5, 13, 2.5); ctx.fill();
    }
    ctx.restore();
  });
}

// a shop facade (Charlie stays outside): wall, awning, sign, glowing windows
function propShopFacade(cx, name, wall, roofc, iconFn) {
  const w = 360, top = 1520, h = 440;   // building base at y 1960
  const left = cx - w / 2;
  const winY = top + h - 190;
  addProp(cx, top + h, (ctx, t) => {
    ctx.save();
    // wall + roof band
    ctx.fillStyle = wall; rr(ctx, left, top + 40, w, h - 40, 8); ctx.fill();
    ctx.fillStyle = roofc; rr(ctx, left - 10, top + 24, w + 20, 34, 8); ctx.fill();
    // hanging name board
    ctx.fillStyle = PAL.white; rr(ctx, cx - 92, top + 56, 184, 40, 8); ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.font = "bold 22px 'Avenir Next', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(name, cx, top + 77);
    // door
    ctx.fillStyle = "#a86b48"; rr(ctx, cx - 34, top + h - 120, 68, 120, [10, 10, 0, 0]); ctx.fill();
    ctx.fillStyle = "#e8b23a"; ell(ctx, cx + 22, top + h - 60, 4, 4); ctx.fill();
    // windows
    for (const wx of [left + 40, left + w - 104]) {
      ctx.fillStyle = "#bfe0e6"; rr(ctx, wx, winY, 64, 70, 6); ctx.fill();
      ctx.strokeStyle = roofc; ctx.lineWidth = 5; ctx.strokeRect(wx, winY, 64, 70);
      ctx.beginPath(); ctx.moveTo(wx + 32, winY); ctx.lineTo(wx + 32, winY + 70); ctx.stroke();
    }
    // striped awning across the shopfront
    const ay = top + h - 214, step = (w - 16) / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? C_AWN_A : C_AWN_B;
      ctx.beginPath();
      ctx.moveTo(left + 8 + i * step, ay);
      ctx.lineTo(left + 8 + (i + 1) * step, ay);
      ctx.lineTo(left + 8 + (i + 1) * step - 8, ay + 26);
      ctx.lineTo(left + 8 + i * step - 8, ay + 26);
      ctx.closePath(); ctx.fill();
    }
    if (iconFn) iconFn(ctx, cx, top + 120, t);
    ctx.restore();
  });
  addCollider(left, top + 40, w, h - 70);   // building body; south face ~ y 1930
  // glowing windows for dusk/night
  World.nightLights.push({ x: left + 72, y: winY + 35, r: 130, color: "rgba(255,224,150,0.5)" });
  World.nightLights.push({ x: left + w - 72, y: winY + 35, r: 130, color: "rgba(255,224,150,0.5)" });
}

// a covered market stall with produce (collider on the trestle)
function propStall(x, y, awn) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 3, 74, 16);
    ctx.strokeStyle = "#9a7a4e"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-64, -6); ctx.lineTo(-64, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, -6); ctx.lineTo(64, -96); ctx.stroke();
    ctx.fillStyle = "#c89a62"; rr(ctx, -70, -60, 140, 20, 6); ctx.fill();
    ctx.fillStyle = "#b2865a"; rr(ctx, -70, -44, 140, 40, 4); ctx.fill();
    // heaped produce
    ctx.fillStyle = "#d6564a"; for (let i = 0; i < 3; i++) { ell(ctx, -46 + i * 11, -66, 6, 5); ctx.fill(); }
    ctx.fillStyle = "#e8b23a"; for (let i = 0; i < 3; i++) { ell(ctx, 2 + i * 11, -66, 6, 5); ctx.fill(); }
    ctx.fillStyle = "#c77bb8"; ell(ctx, 48, -66, 7, 6); ctx.fill();
    // scalloped awning
    ctx.fillStyle = awn;
    ctx.beginPath();
    ctx.moveTo(-74, -96); ctx.lineTo(74, -96); ctx.lineTo(82, -72); ctx.lineTo(-82, -72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.white;
    for (let i = -3; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 26, -72); ctx.lineTo(i * 26 + 26, -72); ctx.lineTo(i * 26 + 13, -62);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  });
  addCollider(x - 70, y - 58, 140, 52);
}

// the fountain: shallow rim pool around a blocked central pedestal, coins glinting
function propFountain(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 8, 78, 26);
    ctx.fillStyle = C_STONE_DK; ell(ctx, 0, 2, 70, 42); ctx.fill();
    ctx.fillStyle = C_STONE; ell(ctx, 0, -4, 70, 40); ctx.fill();
    ctx.fillStyle = C_WATER_SHALLOW; ell(ctx, 0, -4, 56, 30); ctx.fill();
    ctx.fillStyle = C_WATER_DEEP; ell(ctx, 0, -6, 30, 16); ctx.fill();
    // wishing coins, glinting in and out
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7 + Math.sin(t * 2 + i) * 0.1;
      ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 3 + i));
      ctx.fillStyle = "rgba(255,224,150,0.95)";
      ell(ctx, Math.cos(a) * 38, -4 + Math.sin(a) * 18, 2.4, 1.6); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // central pedestal + spout + falling droplets
    ctx.fillStyle = C_STONE; ell(ctx, 0, -10, 16, 10); ctx.fill();
    ctx.fillStyle = C_STONE_DK; rr(ctx, -6, -42, 12, 34, 5); ctx.fill();
    ctx.fillStyle = C_STONE; ell(ctx, 0, -44, 12, 7); ctx.fill();
    ctx.fillStyle = "rgba(191,227,238,0.8)";
    for (let i = 0; i < 5; i++) {
      const ph = (t * 1.2 + i * 0.2) % 1;
      ell(ctx, (i - 2) * 4, -48 - Math.sin(ph * Math.PI) * 18, 2, 3); ctx.fill();
    }
    ctx.restore();
  });
  addCollider(x - 24, y - 24, 48, 48);   // pedestal core — must cover waterAt's fd<28 deep circle
}

// a wrought lamppost that pools warm light after dusk
function propLamppost(x, y) {
  addProp(x, y, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 2, 16, 6);
    ctx.fillStyle = C_IRON;
    rr(ctx, -4, -120, 8, 120, 4); ctx.fill();
    rr(ctx, -9, -6, 18, 6, 3); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -120); ctx.lineTo(14, -120); ctx.lineTo(10, -138); ctx.lineTo(-10, -138);
    ctx.closePath(); ctx.fill();
    const lit = typeof Ambience !== "undefined" &&
      (Ambience.state.light === "night" || Ambience.state.light === "dusk");
    ctx.fillStyle = lit ? C_BULB : "#e9e4d4";
    rr(ctx, -9, -132, 18, 16, 4); ctx.fill();
    if (lit) { ctx.fillStyle = "rgba(255,230,166,0.25)"; ell(ctx, 0, -124, 26, 26); ctx.fill(); }
    ctx.restore();
  });
  addCollider(x - 5, y - 8, 10, 8);
  World.nightLights.push({ x, y: y - 124, r: 150, color: "rgba(255,224,150,0.55)" });
}

// a small pole for the clothesline (used in pairs)
function drawPole(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 2, 10, 4);
  ctx.fillStyle = "#b59a6a"; rr(ctx, -3, -82, 6, 82, 3); ctx.fill();
  ctx.fillStyle = "#a5875a"; rr(ctx, -10, -84, 20, 6, 3); ctx.fill();
  ctx.restore();
}

// a clothesline strung between two poles, sock-ready (the sock is a Day-1 item)
function propClothesline(x1, x2, y) {
  addProp(x1, y + 6, (ctx) => drawPole(ctx, x1, y));
  addProp(x2, y + 6, (ctx) => {
    drawPole(ctx, x2, y);
    // the line + laundry, drawn once from the right pole
    ctx.save();
    ctx.strokeStyle = "#cfc3a6"; ctx.lineWidth = 2;
    const midx = (x1 + x2) / 2, midy = y - 78 + 14;
    ctx.beginPath();
    ctx.moveTo(x1, y - 78);
    ctx.quadraticCurveTo(midx, midy, x2, y - 78);
    ctx.stroke();
    ctx.fillStyle = "#bcd3e0"; rr(ctx, midx - 52, midy - 4, 26, 30, 4); ctx.fill(); // shirt
    ctx.fillStyle = "#e8c0b0"; rr(ctx, midx + 30, midy - 2, 20, 26, 4); ctx.fill(); // towel
    ctx.fillStyle = "#d6564a";
    for (const px of [midx - 40, midx + 40]) { ell(ctx, px, midy - 4, 2.5, 3); ctx.fill(); }
    ctx.restore();
  });
  addCollider(x1 - 5, y - 8, 10, 8);
  addCollider(x2 - 5, y - 8, 10, 8);
}

// a little porch awning + doormat over the house door (no collider — you use the door)
function propPorch(x, y) {
  addProp(x, y + 2, (ctx) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#b98a4e"; rr(ctx, -34, -6, 68, 20, 4); ctx.fill();
    ctx.fillStyle = "#a5793f";
    for (let i = -2; i < 3; i++) { rr(ctx, i * 13 - 2, -4, 5, 16, 2); ctx.fill(); }
    ctx.restore();
  });
  // anchor just below the house's (y-sort) so the awning paints over the wall it hangs on
  addProp(x, y + 6, (ctx) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#c4ab7f"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-48, -84); ctx.lineTo(-48, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, -84); ctx.lineTo(48, -2); ctx.stroke();
    ctx.fillStyle = C_AWN_A;
    ctx.beginPath();
    ctx.moveTo(-44, -104); ctx.lineTo(44, -104); ctx.lineTo(52, -84); ctx.lineTo(-52, -84);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.white;
    for (let i = -2; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 26, -84); ctx.lineTo(i * 26 + 26, -84); ctx.lineTo(i * 26 + 13, -74);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  });
}

// party lantern strings (house → shed → garden tree), only when the party's on
function propPartyLights() {
  const anchors = [[360, 150], [1065, 175], [700, 1040]];
  const cols = ["#e8788a", "#e8b23a", "#8fc4ba", "#c77bb8", "#d6564a"];
  addProp(World.width / 2, 40, (ctx, t) => {
    if (!World.partyMode) return;
    for (let s = 0; s < anchors.length - 1; s++) {
      const [ax, ay] = anchors[s], [bx, by] = anchors[s + 1];
      const my = (ay + by) / 2 + 40, mx = (ax + bx) / 2;
      ctx.strokeStyle = "rgba(90,80,60,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
      const n = 6;
      for (let i = 1; i < n; i++) {
        const u = i / n, iu = 1 - u;
        const lx = iu * iu * ax + 2 * iu * u * mx + u * u * bx;
        const ly = iu * iu * ay + 2 * iu * u * my + u * u * by;
        const bob = Math.sin(t * 1.5 + i + s) * 2;
        ctx.fillStyle = cols[(s * 5 + i) % cols.length];
        ell(ctx, lx, ly + 6 + bob, 4, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,240,200,0.5)";
        ell(ctx, lx - 1, ly + 4 + bob, 1.5, 1.8); ctx.fill();
      }
    }
  });
}

// the vet's weighing scale (still zone — Charlie sits ON it, so no collider)
function propVetScale(x, y) {
  addProp(x, y - 8, (ctx, t) => {
    ctx.save();
    ctx.translate(x, y);
    shadow(ctx, 0, 3, 40, 12);
    ctx.fillStyle = C_STONE_DK; rr(ctx, -40, -14, 80, 18, 6); ctx.fill();
    ctx.fillStyle = C_STONE; rr(ctx, -40, -20, 80, 10, 5); ctx.fill();
    ctx.fillStyle = "#9aa0a6"; rr(ctx, 30, -70, 8, 54, 3); ctx.fill();
    ctx.fillStyle = PAL.white; ell(ctx, 34, -74, 16, 16); ctx.fill();
    ctx.strokeStyle = PAL.vetTeal; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(34, -74, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#d6564a"; ctx.lineWidth = 2;
    const a = -Math.PI / 2 + Math.sin(t * 2) * 0.3;
    ctx.beginPath(); ctx.moveTo(34, -74); ctx.lineTo(34 + Math.cos(a) * 11, -74 + Math.sin(a) * 11); ctx.stroke();
    ctx.restore();
  });
}

// a plate on the counter end — the sandwich ITEM is spawned by content (no collider)
function propPlate(x, y) {
  addProp(x, y, (ctx) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = PAL.white; ell(ctx, 0, 0, 20, 8); ctx.fill();
    ctx.fillStyle = "#e9e2d2"; ell(ctx, 0, -1, 14, 5); ctx.fill();
    ctx.restore();
  });
}

// (re)feed the static lamppost/window pools to Ambience. Ambience.set() wipes
// its light list every day, so the engine must call this again after each set.
World.registerNightLights = function () {
  if (typeof Ambience === "undefined" || !Ambience.addLight) return;
  for (const L of World.nightLights) Ambience.addLight(L.x, L.y, L.r, L.color);
};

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

// deep-water colliders, rasterised straight from World.waterAt so the barrier
// can never disagree with the wading test. The north-shore shallow crescent is
// left open (no collider) so Charlie can wade in from the top.
function addPondColliders() {
  const x0 = 490, x1 = 1150, y0 = 1970, y1 = 2350, step = 26;
  for (let cy = y0; cy < y1; cy += step) {
    let start = null;
    for (let cx = x0; cx < x1; cx += step) {
      const deep = World.waterAt(cx + step / 2, cy + step / 2) === "deep";
      if (deep) { if (start === null) start = cx; }
      else if (start !== null) { addCollider(start, cy, cx - start, step); start = null; }
    }
    if (start !== null) addCollider(start, cy, x1 - start, step);
  }
}

// little painted shop emblems (drawn on the wall between sign and awning)
function iconSausage(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = "#d07a58"; ctx.strokeStyle = "#b45f42"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y, 12, 0.4, Math.PI * 2 - 0.4); ctx.stroke();
  ctx.fillStyle = "#e79a86"; ell(ctx, x + 9, y - 8, 3, 3); ctx.fill();
  ctx.restore();
}
function iconLoaf(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = "#d9a55e"; ell(ctx, x, y, 14, 9); ctx.fill();
  ctx.strokeStyle = "#b7863f"; ctx.lineWidth = 2;
  for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6 - 3, y - 6); ctx.lineTo(x + i * 6 + 3, y + 6); ctx.stroke(); }
  ctx.restore();
}
function iconCup(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = PAL.white; rr(ctx, x - 10, y - 8, 20, 16, [4, 4, 8, 8]); ctx.fill();
  ctx.strokeStyle = "#b7a17e"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x + 12, y, 5, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = "rgba(180,150,110,0.7)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 3, y - 14); ctx.lineTo(x - 3, y - 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3, y - 14); ctx.lineTo(x + 3, y - 10); ctx.stroke();
  ctx.restore();
}

function buildWorld() {
  propHedges();
  propInteriorHedge();      // the north/south divide, gated at 560–720 & 2180–2340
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

  // garden additions (expansion)
  propClothesline(700, 950, 430);   // sock lives here on Day 1
  propPorch(360, 470);              // awning + mat over the house door
  propPartyLights();               // strung only when World.partyMode (Day 7)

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

  // vet + its expansion props
  propVet(2620, 200);
  propVetScale(3150, 700);         // sit on the scale with dignity
  propPlate(3020, 270);            // the receptionist's sandwich plate

  // ---- park district (x 40–1680, y 1430–2760) ----
  propOak(320, 1800);              // the great oak (squirrel's tree)
  propPicnic(1300, 1720);          // blanket + hamper (picnickers are NPCs)
  propBench(1550, 1900);
  propBench(200, 2400);
  propReeds(600, 2322);            // south + east shore reeds
  propReeds(760, 2338);
  propReeds(1010, 2318);
  propReeds(1128, 2210);
  propReeds(1132, 2070);
  propReeds(520, 2238);
  addPondColliders();              // deep-water barrier (fetch meadow stays clear)

  // ---- high street district (x 1720–3360, y 1430–2760) ----
  propShopFacade(1900, "BUTCHER", C_BUTCHER_WALL, "#d99a86", iconSausage);
  propShopFacade(2350, "BAKERY",  C_BAKERY_WALL,  "#d8b87a", iconLoaf);
  propShopFacade(2800, "CAFE",    C_CAFE_WALL,    "#8fc4ba", iconCup);
  propStall(2000, 2400, "#e598b8");
  propStall(2450, 2400, "#8fc4ba");
  propFountain(2900, 2450);
  propLamppost(1850, 1980);
  propLamppost(2250, 2240);
  propLamppost(2650, 1980);
  propLamppost(3050, 2240);

  // hand the static lamppost/window pools to Ambience (must be re-called after
  // each Ambience.set — see integration notes)
  World.registerNightLights();
}
buildWorld();
