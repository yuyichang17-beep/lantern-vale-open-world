// world.js — the valley itself: seeded terrain, landmarks, roads, water,
// buildings and every solid thing the player can bump into. Pure data plus
// small geometry helpers; drawing lives in render.js, movement in player.js.

export const WORLD = { w: 3600, h: 2600 };

// Deterministic random source so every visitor walks the same valley.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const LANDMARKS = [
  { id: "village", name: "Emberwick Village", x: 900, y: 1300, icon: "⌂" },
  { id: "windmill", name: "Hollow Windmill", x: 600, y: 500, icon: "✦" },
  { id: "forest", name: "Pinewhisper Forest", x: 1500, y: 560, icon: "♣" },
  { id: "bridge", name: "Lantern Bridge", x: 1980, y: 1300, icon: "═" },
  { id: "keep", name: "Stormwatch Keep", x: 2720, y: 660, icon: "♜" },
  { id: "peaks", name: "Greyhorn Peaks", x: 3050, y: 380, icon: "▲" },
  { id: "shrine", name: "Sunmeadow Shrine", x: 680, y: 2080, icon: "☀" },
  { id: "harbor", name: "Gullhaven Harbor", x: 2620, y: 1980, icon: "⚓" },
  { id: "lighthouse", name: "Vale Lighthouse", x: 3280, y: 1720, icon: "✷" },
];

export function landmark(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Roads are polylines joining the landmarks; the route a traveller follows.
export const ROADS = [
  // The great east road: village -> bridge -> harbor.
  [[900, 1300], [1300, 1310], [1650, 1290], [1980, 1300], [2300, 1420], [2520, 1700], [2620, 1980]],
  // North road: village -> windmill -> forest edge -> down the west bank.
  [[900, 1300], [820, 950], [600, 560], [950, 470], [1500, 540], [1760, 740], [1810, 1020], [1830, 1300]],
  // East-bank climb from the bridge's far end up to the keep.
  [[2180, 1300], [2290, 1010], [2420, 820], [2720, 700]],
  // South road: village -> shrine -> harbor.
  [[900, 1300], [800, 1700], [680, 2040], [1150, 2220], [1800, 2180], [2300, 2080], [2620, 1980]],
  // Harbor -> lighthouse shore road.
  [[2620, 1980], [2950, 1900], [3240, 1780]],
  // Keep -> harbor cliff road.
  [[2720, 700], [2850, 1150], [2760, 1600], [2620, 1980]],
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

export function distToRoad(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const d = distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

// The river runs north to south; the lake fills the south-east.
export function riverCenterX(y) {
  return 1980 + Math.sin(y / 420) * 130 + Math.sin(y / 173) * 40;
}
export const LAKE = { x: 3050, y: 2150, rx: 620, ry: 430 };

export function inWater(x, y) {
  const onBridge = Math.abs(y - 1300) < 52 && x > 1760 && x < 2220;
  const onDock = x > 2700 && x < 2980 && Math.abs(y - 2020) < 34;
  if (onBridge || onDock) return false;
  if (Math.abs(x - riverCenterX(y)) < 78) return true;
  const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
  return lx * lx + ly * ly < 1;
}

export function zoneName(x, y) {
  let best = null, bestD = 620;
  for (const l of LANDMARKS) {
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < bestD) { bestD = d; best = l.name; }
  }
  if (best) return best;
  if (Math.abs(x - riverCenterX(y)) < 220) return "River Lume";
  return "Lantern Vale Wilds";
}

// Buildings: x,y is the centre, w/h the footprint, roof/wall colours, label
// shown on the big map for the special ones.
function house(x, y, w, h, roof, wall, label = "") {
  return { x, y, w, h, roof, wall, label, kind: "house" };
}

export const BUILDINGS = [
  // Emberwick Village around its well and market square.
  house(760, 1160, 150, 110, "#b5523c", "#f2e3c2", "Bakery"),
  house(1040, 1150, 160, 115, "#7a4a8c", "#efe0ee", "Inn"),
  house(730, 1440, 140, 105, "#3f7d6b", "#e8efdc"),
  house(1070, 1450, 150, 110, "#c98a2d", "#f6ead2", "Smithy"),
  house(900, 1030, 170, 120, "#8c3b3b", "#f4e8d8", "Town Hall"),
  house(620, 1300, 120, 95, "#4a6fa5", "#e6ecf4"),
  house(1180, 1300, 120, 95, "#a55a7a", "#f4e6ec"),
  // Gullhaven Harbor cottages.
  house(2480, 1860, 130, 100, "#2f6f8f", "#eaf2f2", "Fishmonger"),
  house(2500, 2120, 140, 105, "#c96f2d", "#f6ead2"),
  house(2760, 1860, 120, 95, "#5a7d3c", "#edf2df"),
  // Lone farmhouse on the south road.
  house(1500, 2050, 150, 110, "#96613a", "#f2e7d2", "Farmhouse"),
];

export const SPECIALS = {
  windmill: { x: 600, y: 500, r: 62 },
  keep: { x: 2720, y: 660, w: 240, h: 190 },
  lighthouse: { x: 3280, y: 1720, r: 46 },
  shrine: { x: 680, y: 2080, r: 54 },
  well: { x: 900, y: 1300, r: 34 },
};

// Scenery scattered once at load: pines, oaks, rocks, flowers, lamps,
// signposts, market stalls, boats and sheep. Placement respects roads,
// water and buildings so the valley always stays walkable.
export function buildScenery() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], flowers = [], tufts = [], lamps = [], signs = [];
  const clearOf = (x, y, pad) =>
    !inWater(x, y) && distToRoad(x, y) > pad &&
    BUILDINGS.every((b) => Math.abs(x - b.x) > b.w / 2 + pad && Math.abs(y - b.y) > b.h / 2 + pad) &&
    // Keep landmark silhouettes clear of canopies.
    Math.hypot(x - 3280, y - 1720) > 210 && Math.hypot(x - 600, y - 500) > 200 &&
    Math.hypot(x - 2720, y - 660) > 280 && Math.hypot(x - 680, y - 2080) > 190;

  const scatter = (count, accept, place) => {
    let guard = count * 40;
    while (count > 0 && guard-- > 0) {
      const x = 60 + rng() * (WORLD.w - 120);
      const y = 60 + rng() * (WORLD.h - 120);
      if (!accept(x, y)) continue;
      place(x, y);
      count--;
    }
  };

  // Dense pine forest in the north, oaks dotted over the meadows.
  scatter(340, (x, y) => y < 1050 && clearOf(x, y, 58),
    (x, y) => trees.push({ x, y, r: 26 + rng() * 16, kind: "pine", sway: rng() * 6.28 }));
  scatter(190, (x, y) => clearOf(x, y, 66) && Math.hypot(x - 900, y - 1300) > 330,
    (x, y) => trees.push({ x, y, r: 30 + rng() * 18, kind: "oak", sway: rng() * 6.28 }));
  scatter(90, (x, y) => clearOf(x, y, 44),
    (x, y) => rocks.push({ x, y, r: 14 + rng() * 22, seed: rng() * 9 }));
  scatter(420, (x, y) => !inWater(x, y),
    (x, y) => flowers.push({ x, y, c: ["#f6d365", "#ef8fb5", "#ffffff", "#b39ddb"][Math.floor(rng() * 4)] }));
  scatter(500, (x, y) => !inWater(x, y),
    (x, y) => tufts.push({ x, y, s: rng() }));

  // Lamps line the village square and every road junction.
  for (const road of ROADS) {
    for (const [x, y] of road) lamps.push({ x: x + 44, y: y - 40 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    lamps.push({ x: 900 + Math.cos(a) * 150, y: 1300 + Math.sin(a) * 150 });
  }
  // Signposts where roads fork, naming where each road leads.
  signs.push(
    { x: 1120, y: 1385, text: "Bridge →  Harbor →" },
    { x: 745, y: 1215, text: "← Windmill" },
    { x: 2245, y: 1215, text: "↑ Keep   Harbor ↓" },
    { x: 2560, y: 1920, text: "Lighthouse →" },
    { x: 760, y: 1980, text: "Shrine ↓" },
  );

  const stalls = [
    { x: 820, y: 1370, c: "#c94f4f" }, { x: 980, y: 1370, c: "#3f7d9b" },
    { x: 900, y: 1445, c: "#d9a441" },
  ];
  const boats = [
    { x: 2920, y: 2070, a: 0.4, c: "#b5523c" }, { x: 3000, y: 1960, a: -0.3, c: "#3f7d9b" },
    { x: 3120, y: 2240, a: 0.9, c: "#5a7d3c" },
  ];
  const sheep = [];
  for (let i = 0; i < 9; i++) {
    sheep.push({ x: 420 + rng() * 520, y: 1900 + rng() * 420, ph: rng() * 6.28 });
  }
  const peaks = [];
  for (let i = 0; i < 14; i++) {
    peaks.push({ x: 2620 + rng() * 880, y: 90 + rng() * 560, r: 90 + rng() * 130 });
  }
  return { trees, rocks, flowers, tufts, lamps, signs, stalls, boats, sheep, peaks };
}

// True when a circle of radius r at (x, y) hits something solid.
export function blocked(x, y, r, scenery) {
  if (x < r + 24 || y < r + 24 || x > WORLD.w - r - 24 || y > WORLD.h - r - 24) return true;
  if (inWater(x, y)) return true;
  for (const b of BUILDINGS) {
    if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(y - b.y) < b.h / 2 + r) return true;
  }
  const k = SPECIALS.keep;
  if (Math.abs(x - k.x) < k.w / 2 + r && Math.abs(y - k.y) < k.h / 2 + r) return true;
  for (const key of ["windmill", "lighthouse", "well"]) {
    const s = SPECIALS[key];
    if (Math.hypot(x - s.x, y - s.y) < s.r * 0.72 + r) return true;
  }
  for (const t of scenery.trees) {
    if (Math.abs(x - t.x) < 60 && Math.abs(y - t.y) < 60 &&
        Math.hypot(x - t.x, y - t.y) < t.r * 0.42 + r) return true;
  }
  for (const rock of scenery.rocks) {
    if (Math.hypot(x - rock.x, y - rock.y) < rock.r * 0.7 + r) return true;
  }
  return false;
}
