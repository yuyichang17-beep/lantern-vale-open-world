// render.js — painting the valley on a 2D canvas: meadows and forest floor,
// the River Lume and its bridge, roads with signposts, roofed buildings,
// landmarks, people, the car, then weather and the light of the hour.
import { WORLD, ROADS, BUILDINGS, SPECIALS, LAKE, riverCenterX } from "./world.js";

// Camera: world point at screen centre, zoom in pixels per world unit.
export function viewTransform(canvas, cam) {
  return {
    sx: (x) => (x - cam.x) * cam.zoom + canvas.width / 2,
    sy: (y) => (y - cam.y) * cam.zoom + canvas.height / 2,
    halfW: canvas.width / 2 / cam.zoom,
    halfH: canvas.height / 2 / cam.zoom,
  };
}

function visible(v, cam, x, y, pad = 160) {
  return Math.abs(x - cam.x) < v.halfW + pad && Math.abs(y - cam.y) < v.halfH + pad;
}

export function drawTerrain(ctx, canvas, cam, scenery, t) {
  const v = viewTransform(canvas, cam);
  // Meadow base with soft patchwork fields.
  ctx.fillStyle = "#79b364";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const patches = [
    [300, 300, 1500, 900, "#6aa657"], [2100, 150, 1400, 800, "#84bb6d"],
    [150, 1500, 1500, 1000, "#8abd72"], [200, 1750, 900, 700, "#a8c96e"],
    [2300, 1100, 1200, 700, "#74ad60"], [0, 0, 3600, 240, "#5f9a55"],
  ];
  for (const [x, y, w, h, c] of patches) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(v.sx(x + w / 2), v.sy(y + h / 2), (w / 2) * cam.zoom, (h / 2) * cam.zoom, 0, 0, 6.29);
    ctx.fill();
  }
  // Forest floor in the north.
  ctx.fillStyle = "rgba(46,94,52,0.55)";
  ctx.beginPath();
  ctx.ellipse(v.sx(1500), v.sy(520), 780 * cam.zoom, 430 * cam.zoom, 0, 0, 6.29);
  ctx.fill();
  // Sandy shore, then the lake.
  ctx.fillStyle = "#e6d29a";
  ctx.beginPath();
  ctx.ellipse(v.sx(LAKE.x), v.sy(LAKE.y), (LAKE.rx + 46) * cam.zoom, (LAKE.ry + 40) * cam.zoom, 0, 0, 6.29);
  ctx.fill();
  drawWater(ctx, v, cam, t);
  // Grass tufts and wildflowers.
  ctx.strokeStyle = "rgba(52,110,52,0.42)";
  ctx.lineWidth = Math.max(1, 2 * cam.zoom);
  ctx.beginPath();
  for (const g of scenery.tufts) {
    if (!visible(v, cam, g.x, g.y, 30)) continue;
    const x = v.sx(g.x), y = v.sy(g.y), s = (5 + g.s * 5) * cam.zoom;
    ctx.moveTo(x, y); ctx.lineTo(x - s * 0.5, y - s);
    ctx.moveTo(x, y); ctx.lineTo(x + s * 0.5, y - s * 1.1);
  }
  ctx.stroke();
  for (const f of scenery.flowers) {
    if (!visible(v, cam, f.x, f.y, 30)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(v.sx(f.x), v.sy(f.y), Math.max(1.6, 3.4 * cam.zoom), 0, 6.29);
    ctx.fill();
  }
  drawRoads(ctx, v, cam);
  drawPeaks(ctx, v, cam, scenery);
}

function drawWater(ctx, v, cam, t) {
  // River Lume as a ribbon following its meander.
  ctx.strokeStyle = "#3e7fbf";
  ctx.lineCap = "round";
  ctx.lineWidth = 156 * cam.zoom;
  ctx.beginPath();
  for (let y = -80; y <= WORLD.h + 80; y += 60) {
    const x = v.sx(riverCenterX(y)), yy = v.sy(y);
    if (y === -80) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(140,200,240,0.5)";
  ctx.lineWidth = 92 * cam.zoom;
  ctx.stroke();
  // Lake.
  const grad = ctx.createRadialGradient(
    v.sx(LAKE.x - 150), v.sy(LAKE.y - 120), 60 * cam.zoom,
    v.sx(LAKE.x), v.sy(LAKE.y), LAKE.rx * cam.zoom);
  grad.addColorStop(0, "#5ea4d6");
  grad.addColorStop(1, "#2f6aa8");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(v.sx(LAKE.x), v.sy(LAKE.y), LAKE.rx * cam.zoom, LAKE.ry * cam.zoom, 0, 0, 6.29);
  ctx.fill();
  // Moving sparkle lines on both waters.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(1, 2.4 * cam.zoom);
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const y = ((i * 173 + t * 26) % (WORLD.h + 200)) - 100;
    const x = riverCenterX(y) + Math.sin(i * 7.3) * 42;
    if (!visible(v, cam, x, y, 60)) continue;
    ctx.moveTo(v.sx(x - 22), v.sy(y));
    ctx.lineTo(v.sx(x + 22), v.sy(y));
  }
  for (let i = 0; i < 18; i++) {
    const x = LAKE.x + Math.sin(i * 12.9 + t * 0.14) * LAKE.rx * 0.72;
    const y = LAKE.y + Math.cos(i * 9.1) * LAKE.ry * 0.66;
    if (!visible(v, cam, x, y, 60)) continue;
    ctx.moveTo(v.sx(x - 30), v.sy(y));
    ctx.lineTo(v.sx(x + 30), v.sy(y));
  }
  ctx.stroke();
  // Lantern Bridge deck over the river.
  ctx.fillStyle = "#9a6b43";
  ctx.fillRect(v.sx(1760), v.sy(1248), 460 * cam.zoom, 104 * cam.zoom);
  ctx.fillStyle = "#7d5533";
  for (let x = 1780; x < 2200; x += 46) {
    ctx.fillRect(v.sx(x), v.sy(1248), 5 * cam.zoom, 104 * cam.zoom);
  }
  ctx.fillStyle = "#6b4729";
  ctx.fillRect(v.sx(1760), v.sy(1240), 460 * cam.zoom, 12 * cam.zoom);
  ctx.fillRect(v.sx(1760), v.sy(1348), 460 * cam.zoom, 12 * cam.zoom);
  // Harbor dock planks into the lake.
  ctx.fillStyle = "#9a6b43";
  ctx.fillRect(v.sx(2700), v.sy(1992), 290 * cam.zoom, 56 * cam.zoom);
  ctx.fillStyle = "#7d5533";
  for (let x = 2720; x < 2980; x += 40) {
    ctx.fillRect(v.sx(x), v.sy(1992), 4 * cam.zoom, 56 * cam.zoom);
  }
}

function drawRoads(ctx, v, cam) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const pass of [[86, "#c9a86a"], [70, "#dcbf85"]]) {
    ctx.strokeStyle = pass[1];
    ctx.lineWidth = pass[0] * cam.zoom;
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(v.sx(x), v.sy(y));
        else ctx.lineTo(v.sx(x), v.sy(y));
      });
      ctx.stroke();
    }
  }
  // Wheel ruts down the middle of each road.
  ctx.strokeStyle = "rgba(160,128,78,0.55)";
  ctx.lineWidth = Math.max(1, 3 * cam.zoom);
  ctx.setLineDash([16 * cam.zoom, 20 * cam.zoom]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(v.sx(x), v.sy(y));
      else ctx.lineTo(v.sx(x), v.sy(y));
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawPeaks(ctx, v, cam, scenery) {
  const sorted = [...scenery.peaks].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    if (!visible(v, cam, p.x, p.y, 320)) continue;
    const x = v.sx(p.x), y = v.sy(p.y), r = p.r * cam.zoom;
    ctx.fillStyle = "rgba(60,70,60,0.25)";
    ctx.beginPath(); ctx.ellipse(x + r * 0.24, y + r * 0.52, r * 0.95, r * 0.3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#8d99a6";
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.55); ctx.lineTo(x, y - r * 0.95); ctx.lineTo(x + r, y + r * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#77828f";
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.95); ctx.lineTo(x + r, y + r * 0.55); ctx.lineTo(x + r * 0.18, y + r * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4f8fb";
    ctx.beginPath();
    ctx.moveTo(x - r * 0.3, y - r * 0.52); ctx.lineTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.3, y - r * 0.52);
    ctx.lineTo(x + r * 0.1, y - r * 0.42); ctx.lineTo(x - r * 0.08, y - r * 0.55);
    ctx.closePath(); ctx.fill();
  }
}

// Buildings and landmarks, drawn with roofs and long soft shadows so the
// valley reads as a place, not a diagram. Windows glow after dark.
export function drawStructures(ctx, canvas, cam, scenery, t, night) {
  const v = viewTransform(canvas, cam);
  const z = cam.zoom;
  for (const b of BUILDINGS) {
    if (!visible(v, cam, b.x, b.y, 260)) continue;
    const x = v.sx(b.x), y = v.sy(b.y), w = b.w * z, h = b.h * z;
    ctx.fillStyle = "rgba(50,70,45,0.28)";
    ctx.fillRect(x - w / 2 + 14 * z, y - h / 2 + 20 * z, w, h);
    ctx.fillStyle = b.wall;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    // Pitched roof: two slopes meeting at a ridge.
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 8 * z, y - h / 2);
    ctx.lineTo(x, y - h / 2 - h * 0.34);
    ctx.lineTo(x + w / 2 + 8 * z, y - h / 2);
    ctx.lineTo(x + w / 2, y + h * 0.08);
    ctx.lineTo(x - w / 2, y + h * 0.08);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = Math.max(1, 2 * z);
    ctx.beginPath(); ctx.moveTo(x - w / 2, y + h * 0.08); ctx.lineTo(x + w / 2, y + h * 0.08); ctx.stroke();
    // Door and windows.
    ctx.fillStyle = "#6b4729";
    ctx.fillRect(x - 11 * z, y + h / 2 - 34 * z, 22 * z, 34 * z);
    for (const side of [-1, 1]) {
      ctx.fillStyle = night > 0.35 ? "#ffd97a" : "#bcd9e8";
      ctx.fillRect(x + side * w * 0.3 - 10 * z, y + h * 0.16, 20 * z, 20 * z);
      ctx.strokeStyle = "#6b4729";
      ctx.strokeRect(x + side * w * 0.3 - 10 * z, y + h * 0.16, 20 * z, 20 * z);
    }
    if (b.label && z > 0.55) {
      ctx.fillStyle = "rgba(40,32,20,0.85)";
      ctx.font = `600 ${Math.round(15 * z)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText(b.label, x, y + h / 2 + 20 * z);
    }
  }
  drawWindmill(ctx, v, z, t);
  drawKeep(ctx, v, z, night);
  drawLighthouse(ctx, v, z, t, night);
  drawShrineAndWell(ctx, v, z, t);
  // Market stalls with striped awnings.
  for (const s of scenery.stalls) {
    if (!visible(v, cam, s.x, s.y, 160)) continue;
    const x = v.sx(s.x), y = v.sy(s.y);
    ctx.fillStyle = "#8a5f3a";
    ctx.fillRect(x - 42 * z, y - 8 * z, 84 * z, 34 * z);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#f6efe0" : s.c;
      ctx.fillRect(x - 48 * z + i * 16 * z, y - 40 * z, 16 * z, 34 * z);
    }
    ctx.fillStyle = "#e8b64c";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(x - 30 * z + i * 15 * z, y + 8 * z, 6 * z, 0, 6.29); ctx.fill();
    }
  }
  // Signposts naming the roads.
  ctx.textAlign = "center";
  for (const s of scenery.signs) {
    if (!visible(v, cam, s.x, s.y, 200)) continue;
    const x = v.sx(s.x), y = v.sy(s.y);
    ctx.fillStyle = "#6b4729";
    ctx.fillRect(x - 3 * z, y - 34 * z, 6 * z, 40 * z);
    ctx.font = `600 ${Math.max(11, Math.round(14 * z))}px Georgia, serif`;
    const w = ctx.measureText(s.text).width + 18;
    ctx.fillStyle = "#a87c4f";
    ctx.fillRect(x - w / 2, y - 62 * z, w, 26 * z);
    ctx.fillStyle = "#fff6e0";
    ctx.fillText(s.text, x, y - 44 * z);
  }
  // Boats bobbing at the harbor.
  for (const boat of scenery.boats) {
    if (!visible(v, cam, boat.x, boat.y, 200)) continue;
    const x = v.sx(boat.x), y = v.sy(boat.y + Math.sin(t * 1.3 + boat.x) * 4);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(boat.a); ctx.scale(z, z);
    ctx.fillStyle = boat.c;
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.lineTo(-34, -17); ctx.lineTo(38, -15); ctx.lineTo(56, 0);
    ctx.lineTo(38, 15); ctx.lineTo(-34, 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f6efe0";
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -58); ctx.lineTo(30, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6b4729"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -60); ctx.stroke();
    ctx.restore();
  }
}

function drawWindmill(ctx, v, z, t) {
  const s = SPECIALS.windmill, x = v.sx(s.x), y = v.sy(s.y);
  ctx.fillStyle = "rgba(50,70,45,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 26 * z, y + 52 * z, 62 * z, 20 * z, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#efe6d2";
  ctx.beginPath();
  ctx.moveTo(x - 44 * z, y + 56 * z); ctx.lineTo(x - 26 * z, y - 74 * z);
  ctx.lineTo(x + 26 * z, y - 74 * z); ctx.lineTo(x + 44 * z, y + 56 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8c5a3b";
  ctx.beginPath();
  ctx.moveTo(x - 36 * z, y - 72 * z); ctx.lineTo(x, y - 118 * z); ctx.lineTo(x + 36 * z, y - 72 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6b4729";
  ctx.fillRect(x - 12 * z, y + 16 * z, 24 * z, 40 * z);
  // Four sails turning slowly in the valley wind.
  ctx.save();
  ctx.translate(x, y - 62 * z);
  ctx.rotate(t * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#f8f2e2";
    ctx.fillRect(6 * z, -104 * z, 26 * z, 96 * z);
    ctx.strokeStyle = "#8a6a45"; ctx.lineWidth = Math.max(1, 3 * z);
    ctx.strokeRect(6 * z, -104 * z, 26 * z, 96 * z);
  }
  ctx.restore();
  ctx.fillStyle = "#5d4028";
  ctx.beginPath(); ctx.arc(x, y - 62 * z, 9 * z, 0, 6.29); ctx.fill();
}

function drawKeep(ctx, v, z, night) {
  const k = SPECIALS.keep, x = v.sx(k.x), y = v.sy(k.y);
  const w = k.w * z, h = k.h * z;
  ctx.fillStyle = "rgba(50,70,45,0.3)";
  ctx.fillRect(x - w / 2 + 18 * z, y - h / 2 + 26 * z, w, h);
  ctx.fillStyle = "#9aa3ad";
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = "#868f99";
  for (let i = 0; i < 8; i++) ctx.fillRect(x - w / 2 + i * w / 8, y - h / 2 - 14 * z, w / 14, 16 * z);
  // Corner towers with conical roofs.
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const tx = x + dx * w / 2, ty = y + dy * h / 2;
    ctx.fillStyle = "#a7b0ba";
    ctx.beginPath(); ctx.arc(tx, ty, 34 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#5a4a7a";
    ctx.beginPath(); ctx.arc(tx, ty, 26 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffd97a";
    ctx.beginPath(); ctx.arc(tx, ty, 5 * z, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = "#7d8791";
  ctx.fillRect(x - 52 * z, y - 58 * z, 104 * z, 116 * z);
  ctx.fillStyle = "#5a4a7a";
  ctx.beginPath();
  ctx.moveTo(x - 62 * z, y - 56 * z); ctx.lineTo(x, y - 122 * z); ctx.lineTo(x + 62 * z, y - 56 * z);
  ctx.closePath(); ctx.fill();
  // Banner and gate.
  ctx.fillStyle = "#b5523c";
  ctx.fillRect(x - 14 * z, y - 30 * z, 28 * z, 52 * z);
  ctx.fillStyle = "#ffd97a";
  ctx.font = `${Math.round(22 * z)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("✷", x, y + 2 * z);
  ctx.fillStyle = "#4c4238";
  ctx.beginPath();
  ctx.arc(x, y + h / 2, 30 * z, Math.PI, 0);
  ctx.rect(x - 30 * z, y + h / 2 - 2 * z, 60 * z, 4 * z);
  ctx.fill();
  ctx.fillStyle = night > 0.35 ? "#ffd97a" : "#bcd9e8";
  for (const dx of [-78, 78]) ctx.fillRect(x + dx * z - 8 * z, y - 8 * z, 16 * z, 24 * z);
}

function drawLighthouse(ctx, v, z, t, night) {
  const s = SPECIALS.lighthouse, x = v.sx(s.x), y = v.sy(s.y);
  ctx.fillStyle = "rgba(50,70,45,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 30 * z, y + 58 * z, 58 * z, 18 * z, 0, 0, 6.29); ctx.fill();
  // Red and white bands tapering upward.
  for (let i = 0; i < 5; i++) {
    const y0 = y + 56 * z - i * 34 * z;
    const half = (40 - i * 4) * z;
    ctx.fillStyle = i % 2 ? "#f6efe0" : "#c23b2e";
    ctx.beginPath();
    ctx.moveTo(x - half, y0); ctx.lineTo(x - half + 4 * z, y0 - 34 * z);
    ctx.lineTo(x + half - 4 * z, y0 - 34 * z); ctx.lineTo(x + half, y0);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#3c4652";
  ctx.fillRect(x - 24 * z, y - 140 * z, 48 * z, 30 * z);
  ctx.fillStyle = night > 0.3 ? "#ffe9a3" : "#cfe6f2";
  ctx.fillRect(x - 16 * z, y - 134 * z, 32 * z, 18 * z);
  ctx.fillStyle = "#c23b2e";
  ctx.beginPath();
  ctx.moveTo(x - 30 * z, y - 140 * z); ctx.lineTo(x, y - 172 * z); ctx.lineTo(x + 30 * z, y - 140 * z);
  ctx.closePath(); ctx.fill();
  if (night > 0.25) {
    // The great lamp sweeps the lake.
    const a = t * 0.5;
    const grad = ctx.createRadialGradient(x, y - 125 * z, 4, x, y - 125 * z, 520 * z);
    grad.addColorStop(0, `rgba(255,233,163,${0.5 * night})`);
    grad.addColorStop(1, "rgba(255,233,163,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 125 * z);
    ctx.arc(x, y - 125 * z, 520 * z, a - 0.16, a + 0.16);
    ctx.closePath(); ctx.fill();
  }
}

function drawShrineAndWell(ctx, v, z, t) {
  const s = SPECIALS.shrine, x = v.sx(s.x), y = v.sy(s.y);
  ctx.fillStyle = "#d9c9a3";
  ctx.beginPath(); ctx.ellipse(x, y, 96 * z, 70 * z, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const sx = x + Math.cos(a) * 72 * z, sy = y + Math.sin(a) * 50 * z;
    ctx.fillStyle = "#9aa3ad";
    ctx.fillRect(sx - 10 * z, sy - 44 * z, 20 * z, 48 * z);
    ctx.fillStyle = "#868f99";
    ctx.fillRect(sx - 13 * z, sy - 52 * z, 26 * z, 10 * z);
  }
  const glow = 0.65 + Math.sin(t * 2.4) * 0.3;
  ctx.fillStyle = `rgba(255,214,110,${glow})`;
  ctx.beginPath(); ctx.arc(x, y - 26 * z, 15 * z, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8a6a45";
  ctx.fillRect(x - 4 * z, y - 14 * z, 8 * z, 26 * z);
  // Village well.
  const w = SPECIALS.well, wx = v.sx(w.x), wy = v.sy(w.y);
  ctx.fillStyle = "#9aa3ad";
  ctx.beginPath(); ctx.arc(wx, wy, 34 * z, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#3e7fbf";
  ctx.beginPath(); ctx.arc(wx, wy, 24 * z, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8c5a3b";
  ctx.beginPath();
  ctx.moveTo(wx - 40 * z, wy - 34 * z); ctx.lineTo(wx, wy - 62 * z); ctx.lineTo(wx + 40 * z, wy - 34 * z);
  ctx.closePath(); ctx.fill();
}

// Trees, rocks, sheep and lamps — drawn after buildings so canopies can
// overlap roofs, before people so the traveller stays readable.
export function drawNature(ctx, canvas, cam, scenery, t, night) {
  const v = viewTransform(canvas, cam);
  const z = cam.zoom;
  for (const rock of scenery.rocks) {
    if (!visible(v, cam, rock.x, rock.y, 120)) continue;
    const x = v.sx(rock.x), y = v.sy(rock.y), r = rock.r * z;
    ctx.fillStyle = "#98a0a8";
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.5); ctx.lineTo(x - r * 0.4, y - r * 0.7);
    ctx.lineTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x + r, y + r * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y - r * 0.7); ctx.lineTo(x + r * 0.5, y - r * 0.5);
    ctx.lineTo(x, y + r * 0.2); ctx.closePath(); ctx.fill();
  }
  const trees = scenery.trees
    .filter((tr) => visible(v, cam, tr.x, tr.y, 140))
    .sort((a, b) => a.y - b.y);
  for (const tr of trees) {
    const x = v.sx(tr.x), y = v.sy(tr.y), r = tr.r * z;
    const sway = Math.sin(t * 1.1 + tr.sway) * 2.2 * z;
    ctx.fillStyle = "rgba(50,70,45,0.25)";
    ctx.beginPath(); ctx.ellipse(x + r * 0.5, y + r * 0.34, r * 0.9, r * 0.3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(x - 4 * z, y - r * 0.2, 8 * z, r * 0.55);
    if (tr.kind === "pine") {
      for (let i = 0; i < 3; i++) {
        const w = r * (1.05 - i * 0.26), top = y - r * (0.55 + i * 0.62);
        ctx.fillStyle = ["#2f6b3e", "#37804a", "#419455"][i];
        ctx.beginPath();
        ctx.moveTo(x - w + sway * i * 0.4, top + r * 0.72);
        ctx.lineTo(x + sway * (i + 1) * 0.4, top - r * 0.5);
        ctx.lineTo(x + w + sway * i * 0.4, top + r * 0.72);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = "#4c8a44";
      ctx.beginPath(); ctx.arc(x + sway, y - r * 0.72, r * 0.95, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#5da353";
      ctx.beginPath(); ctx.arc(x - r * 0.42 + sway, y - r * 0.98, r * 0.62, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.45 + sway, y - r * 1.02, r * 0.58, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#7cc46a";
      ctx.beginPath(); ctx.arc(x + sway, y - r * 1.24, r * 0.45, 0, 6.29); ctx.fill();
    }
  }
  // Sheep grazing the south meadow.
  for (const sheep of scenery.sheep) {
    if (!visible(v, cam, sheep.x, sheep.y, 100)) continue;
    const x = v.sx(sheep.x + Math.sin(t * 0.24 + sheep.ph) * 26);
    const y = v.sy(sheep.y + Math.cos(t * 0.19 + sheep.ph) * 16);
    ctx.fillStyle = "rgba(50,70,45,0.22)";
    ctx.beginPath(); ctx.ellipse(x + 6 * z, y + 12 * z, 24 * z, 8 * z, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#f4f1e8";
    ctx.beginPath(); ctx.ellipse(x, y, 25 * z, 17 * z, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#4c4238";
    ctx.beginPath(); ctx.arc(x + 25 * z, y - 2 * z, 8 * z, 0, 6.29); ctx.fill();
  }
  // Street lamps; their halos bloom as night falls.
  for (const lamp of scenery.lamps) {
    if (!visible(v, cam, lamp.x, lamp.y, 160)) continue;
    const x = v.sx(lamp.x), y = v.sy(lamp.y);
    if (night > 0.15) {
      const grad = ctx.createRadialGradient(x, y - 40 * z, 2, x, y - 40 * z, 86 * z);
      grad.addColorStop(0, `rgba(255,214,120,${0.55 * night})`);
      grad.addColorStop(1, "rgba(255,214,120,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y - 40 * z, 86 * z, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#3c4652";
    ctx.fillRect(x - 2.4 * z, y - 40 * z, 4.8 * z, 42 * z);
    ctx.fillStyle = night > 0.15 ? "#ffd97a" : "#e8e2cc";
    ctx.beginPath(); ctx.arc(x, y - 44 * z, 7 * z, 0, 6.29); ctx.fill();
  }
}

// One little person: cloak, head, swinging arms when walking, name overhead
// for the valley folk. The traveller wears teal with a golden scarf.
export function drawPerson(ctx, x, y, z, color, angle, walkPhase, moving, name, isPlayer) {
  ctx.fillStyle = "rgba(40,60,40,0.3)";
  ctx.beginPath(); ctx.ellipse(x + 5 * z, y + 17 * z, 16 * z, 6 * z, 0, 0, 6.29); ctx.fill();
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.4 * z : 0;
  const swing = moving ? Math.sin(walkPhase) * 9 * z : 0;
  // Legs.
  ctx.strokeStyle = "#4c4238";
  ctx.lineWidth = 6 * z; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 4 * z - bob); ctx.lineTo(x + swing * 0.7, y + 18 * z);
  ctx.moveTo(x, y + 4 * z - bob); ctx.lineTo(x - swing * 0.7, y + 18 * z);
  ctx.stroke();
  // Cloak body leaning into the facing direction.
  const leanX = Math.cos(angle) * 3.4 * z;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 13 * z + leanX, y + 12 * z - bob);
  ctx.quadraticCurveTo(x - 14 * z + leanX, y - 16 * z - bob, x + leanX, y - 19 * z - bob);
  ctx.quadraticCurveTo(x + 14 * z + leanX, y - 16 * z - bob, x + 13 * z + leanX, y + 12 * z - bob);
  ctx.closePath(); ctx.fill();
  // Arms.
  ctx.strokeStyle = color;
  ctx.lineWidth = 6.4 * z;
  ctx.beginPath();
  ctx.moveTo(x - 10 * z + leanX, y - 10 * z - bob);
  ctx.lineTo(x - 16 * z + leanX - swing * 0.5, y + 4 * z - bob);
  ctx.moveTo(x + 10 * z + leanX, y - 10 * z - bob);
  ctx.lineTo(x + 16 * z + leanX + swing * 0.5, y + 4 * z - bob);
  ctx.stroke();
  // Head, hair, and the traveller's scarf.
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(x + leanX, y - 27 * z - bob, 10.5 * z, 0, 6.29); ctx.fill();
  ctx.fillStyle = isPlayer ? "#5d4028" : "#3c3226";
  ctx.beginPath(); ctx.arc(x + leanX, y - 31 * z - bob, 10.5 * z, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (isPlayer) {
    ctx.fillStyle = "#e8b64c";
    ctx.fillRect(x - 10 * z + leanX, y - 19 * z - bob, 20 * z, 6 * z);
    ctx.fillRect(x - 14 * z + leanX - Math.cos(angle) * 6 * z, y - 15 * z - bob, 7 * z, 15 * z);
  }
  if (name) {
    ctx.font = `600 ${Math.max(11, Math.round(13.5 * z))}px Georgia, serif`;
    ctx.textAlign = "center";
    const w = ctx.measureText(name).width + 14;
    ctx.fillStyle = "rgba(24,34,28,0.62)";
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 62 * z - bob, w, 20, 9); ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.fillText(name, x, y - 48 * z - bob);
  }
}

export function drawCar(ctx, canvas, cam, car, night, occupied) {
  const v = viewTransform(canvas, cam);
  const x = v.sx(car.x), y = v.sy(car.y), z = cam.zoom;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(car.angle);
  ctx.scale(z, z);
  if (night > 0.2 && occupied) {
    const grad = ctx.createRadialGradient(46, 0, 6, 46, 0, 300);
    grad.addColorStop(0, `rgba(255,238,180,${0.42 * night})`);
    grad.addColorStop(1, "rgba(255,238,180,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(40, -14); ctx.lineTo(310, -86); ctx.lineTo(310, 86); ctx.lineTo(40, 14);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(40,60,40,0.32)";
  ctx.beginPath(); ctx.roundRect(-46, -20, 100, 48, 14); ctx.fill();
  ctx.fillStyle = "#2c2c30";
  for (const [wx, wy] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) {
    ctx.beginPath(); ctx.roundRect(wx - 11, wy - 6, 22, 12, 5); ctx.fill();
  }
  ctx.fillStyle = car.color;
  ctx.beginPath(); ctx.roundRect(-50, -24, 100, 48, 15); ctx.fill();
  ctx.fillStyle = "#a52f24";
  ctx.beginPath(); ctx.roundRect(-50, -24, 26, 48, 13); ctx.fill();
  ctx.fillStyle = "#d84a38";
  ctx.beginPath(); ctx.roundRect(24, -21, 24, 42, 10); ctx.fill();
  // Cabin glass and roof.
  ctx.fillStyle = "#bfe0ee";
  ctx.beginPath(); ctx.roundRect(-22, -19, 44, 38, 9); ctx.fill();
  ctx.fillStyle = "#8f2a20";
  ctx.beginPath(); ctx.roundRect(-15, -16, 28, 32, 8); ctx.fill();
  if (occupied) {
    ctx.fillStyle = "#f2c79b";
    ctx.beginPath(); ctx.arc(2, -7, 7, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = night > 0.2 ? "#ffe9a3" : "#f2e3ae";
  ctx.beginPath(); ctx.arc(49, -15, 5.4, 0, 6.29); ctx.arc(49, 15, 5.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#7d1f16";
  ctx.beginPath(); ctx.arc(-49, -15, 4.4, 0, 6.29); ctx.arc(-49, 15, 4.4, 0, 6.29); ctx.fill();
  ctx.restore();
}

// Coins, glowshards and the golden beacon over the current objective.
export function drawPickupsAndBeacon(ctx, canvas, cam, pickups, objective, t) {
  const v = viewTransform(canvas, cam);
  const z = cam.zoom;
  for (const c of pickups.coins) {
    if (c.taken || !visible(v, cam, c.x, c.y, 80)) continue;
    const x = v.sx(c.x), y = v.sy(c.y) + Math.sin(t * 3 + c.x) * 3 * z;
    ctx.fillStyle = "#f2c94c";
    ctx.beginPath(); ctx.arc(x, y, 8.5 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath(); ctx.arc(x, y, 5.4 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#b8860b";
    ctx.font = `700 ${Math.round(10 * z)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("¢", x, y + 3.4 * z);
  }
  for (const s of pickups.shards) {
    if (s.taken || !visible(v, cam, s.x, s.y, 110)) continue;
    const x = v.sx(s.x), y = v.sy(s.y) + Math.sin(t * 2.2 + s.x) * 5 * z;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 40 * z);
    grad.addColorStop(0, "rgba(150,230,255,0.75)");
    grad.addColorStop(1, "rgba(150,230,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, 40 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#aee9ff";
    ctx.beginPath();
    ctx.moveTo(x, y - 17 * z); ctx.lineTo(x + 10 * z, y); ctx.lineTo(x, y + 17 * z);
    ctx.lineTo(x - 10 * z, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x, y - 10 * z); ctx.lineTo(x + 5 * z, y); ctx.lineTo(x, y + 10 * z);
    ctx.lineTo(x - 5 * z, y); ctx.closePath(); ctx.fill();
  }
  if (objective) {
    const x = v.sx(objective.x), y = v.sy(objective.y);
    const pulse = 1 + Math.sin(t * 3.2) * 0.14;
    const grad = ctx.createLinearGradient(x, y - 330 * z, x, y);
    grad.addColorStop(0, "rgba(255,214,110,0)");
    grad.addColorStop(1, "rgba(255,214,110,0.5)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - 15 * z, y - 330 * z, 30 * z, 330 * z);
    ctx.strokeStyle = "#ffd66e";
    ctx.lineWidth = Math.max(2, 3.4 * z);
    ctx.beginPath(); ctx.ellipse(x, y, 44 * z * pulse, 20 * z * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "#ffd66e";
    ctx.font = `${Math.round(34 * z)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("◆", x, y - 56 * z + Math.sin(t * 3.2) * 7 * z);
  }
}

// Sky light and weather laid over the world: dusk tint, night blue, drifting
// cloud shadows, rain streaks, and stars after dark.
export function drawSkyAndWeather(ctx, canvas, cam, dayFrac, weather, t) {
  const night = nightAmount(dayFrac);
  if (night > 0.02) {
    ctx.fillStyle = `rgba(18,26,64,${night * 0.52})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (night > 0.55 && weather !== "rain") {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (let i = 0; i < 70; i++) {
        const x = ((i * 397.3) % canvas.width);
        const y = ((i * 211.7) % (canvas.height * 0.7));
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        ctx.globalAlpha = (night - 0.5) * tw;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }
  const dusk = Math.max(0, 1 - Math.abs(dayFrac - 0.78) * 9) +
               Math.max(0, 1 - Math.abs(dayFrac - 0.27) * 9);
  if (dusk > 0.03) {
    ctx.fillStyle = `rgba(255,138,76,${Math.min(0.22, dusk * 0.2)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (weather === "cloudy" || weather === "rain") {
    ctx.fillStyle = weather === "rain" ? "rgba(70,84,104,0.3)" : "rgba(90,104,120,0.16)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 6; i++) {
      const x = ((i * 460 + t * 22) % (canvas.width + 560)) - 280;
      const y = (i * 173) % canvas.height;
      ctx.fillStyle = "rgba(60,72,88,0.13)";
      ctx.beginPath();
      ctx.ellipse(x, y, 240, 74, 0, 0, 6.29);
      ctx.ellipse(x + 130, y + 26, 170, 58, 0, 0, 6.29);
      ctx.fill();
    }
  }
  if (weather === "rain") {
    ctx.strokeStyle = "rgba(190,220,245,0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = (i * 137.5 + t * 420) % (canvas.width + 60) - 30;
      const y = (i * 89.3 + t * 780) % (canvas.height + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  return night;
}

// 0 at noon, 1 in deep night. dayFrac 0 = midnight, 0.5 = noon.
export function nightAmount(dayFrac) {
  const sun = Math.sin((dayFrac - 0.25) * Math.PI * 2); // -1 midnight, 1 noon
  return Math.max(0, Math.min(1, (0.18 - sun) / 0.75));
}
