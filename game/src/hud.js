// hud.js — everything drawn over the world: quest tracker, minimap, the
// big parchment map, dialogue, prompts, banners and the title/help/end
// screens. All panels share one warm parchment-and-ink style.
import { WORLD, ROADS, LANDMARKS, LAKE, riverCenterX } from "./world.js";

const INK = "#2e2a20";
const PARCH = "rgba(250,243,222,0.94)";
const GOLD = "#c98a2d";

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = "rgba(30,40,32,0.35)";
  ctx.beginPath(); ctx.roundRect(x + 3, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = PARCH;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, r - 3); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineH;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// Top-left: current quest, objective, distance; coins and level beneath.
export function drawQuestTracker(ctx, state) {
  const { quest, questIndex, questTotal, objectiveDist, coins, level, shardsHeld } = state;
  panel(ctx, 18, 18, 352, quest ? 128 : 96);
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "700 13px Georgia, serif";
  ctx.fillText(quest ? `QUEST ${questIndex + 1} OF ${questTotal}` : "THE VALE IS LIT", 38, 46);
  ctx.fillStyle = INK;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(quest ? quest.title : "Free roam — the valley is yours", 38, 72);
  ctx.font = "15.5px Georgia, serif";
  ctx.fillStyle = "#57492e";
  if (quest) {
    let line = quest.text;
    if (quest.kind === "collect") line += `  (${shardsHeld}/${quest.need})`;
    wrapText(ctx, line, 38, 96, 316, 19);
    if (objectiveDist !== null) {
      ctx.fillStyle = "#8c5a1d";
      ctx.font = "700 14.5px Georgia, serif";
      ctx.fillText(`◆ objective ${Math.round(objectiveDist)} paces away`, 38, 136);
    }
  } else {
    ctx.fillText("Visit every landmark, gather the coins,", 38, 96);
    ctx.fillText("and watch the lighthouse sweep the lake.", 38, 116);
  }
  // Coin purse and level, just under the tracker.
  const y = quest ? 158 : 126;
  panel(ctx, 18, y, 232, 42, 12);
  ctx.fillStyle = "#b8860b";
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText(`¢ ${coins} coins`, 38, y + 28);
  ctx.fillStyle = INK;
  ctx.fillText(`★ Level ${level}`, 152, y + 28);
}

// Bottom-left: where you are, the hour, the weather, driving speed.
export function drawStatusBar(ctx, canvas, state) {
  const { zone, clock, weather, speedKmh, inCar } = state;
  panel(ctx, 18, canvas.height - 64, 392, 46, 12);
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "700 16.5px Georgia, serif";
  ctx.fillText(`⌂ ${zone}`, 38, canvas.height - 35);
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "#57492e";
  const wx = { clear: "☀ clear", cloudy: "☁ cloudy", rain: "☂ rain" }[weather];
  ctx.fillText(`${clock} · ${wx}`, 252, canvas.height - 35);
  if (inCar) {
    panel(ctx, canvas.width - 196, canvas.height - 84, 178, 66, 12);
    ctx.textAlign = "center";
    ctx.fillStyle = INK;
    ctx.font = "700 30px Georgia, serif";
    ctx.fillText(`${speedKmh}`, canvas.width - 107, canvas.height - 44);
    ctx.font = "13px Georgia, serif";
    ctx.fillStyle = "#57492e";
    ctx.fillText("km/h · E to step out", canvas.width - 107, canvas.height - 26);
  }
}

// Centre-bottom prompt: "[E] Talk to Elder Mara" and friends.
export function drawPrompt(ctx, canvas, text) {
  if (!text) return;
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(text).width + 44;
  const x = canvas.width / 2 - w / 2, y = canvas.height - 118;
  panel(ctx, x, y, w, 42, 12);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.fillText(text, canvas.width / 2, y + 28);
}

// Dialogue box with speaker name and a continue hint.
export function drawDialogue(ctx, canvas, npc, lineIndex) {
  const w = Math.min(760, canvas.width - 80), h = 132;
  const x = canvas.width / 2 - w / 2, y = canvas.height - h - 34;
  panel(ctx, x, y, w, h, 16);
  ctx.textAlign = "left";
  ctx.fillStyle = npc.color;
  ctx.beginPath(); ctx.arc(x + 42, y + 46, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(x + 42, y + 38, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = "700 20px Georgia, serif";
  ctx.fillText(`${npc.name} — ${npc.role}`, x + 82, y + 42);
  ctx.font = "17.5px Georgia, serif";
  ctx.fillStyle = "#453a26";
  wrapText(ctx, npc.lines[lineIndex], x + 82, y + 72, w - 116, 23);
  ctx.font = "13.5px Georgia, serif";
  ctx.fillStyle = "#8c7a52";
  ctx.textAlign = "right";
  ctx.fillText(lineIndex + 1 < npc.lines.length ? "E / click ▸" : "E / click to close", x + w - 26, y + h - 18);
}

// A golden banner across the top third: quest complete, level up, and so on.
export function drawBanner(ctx, canvas, banner, t) {
  if (!banner) return;
  const age = t - banner.at;
  if (age > 3.6) return;
  const alpha = age < 0.35 ? age / 0.35 : age > 3 ? Math.max(0, (3.6 - age) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 560, x = canvas.width / 2 - w / 2, y = 96;
  panel(ctx, x, y, w, 92, 16);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(banner.kicker, canvas.width / 2, y + 34);
  ctx.fillStyle = INK;
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText(banner.title, canvas.width / 2, y + 68);
  ctx.restore();
}

// Shared map drawing: parchment land, river, lake, roads, landmarks.
// Used small for the minimap and large for the M map, so the map always
// matches the world the player walks.
function drawMapBase(ctx, x, y, w, h, detailed) {
  const mx = (wx) => x + (wx / WORLD.w) * w;
  const my = (wy) => y + (wy / WORLD.h) * h;
  ctx.fillStyle = "#a9c98a";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#8fb573";
  ctx.beginPath(); ctx.ellipse(mx(1500), my(520), w * 0.22, h * 0.17, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#c2b8a6";
  ctx.beginPath(); ctx.ellipse(mx(3000), my(360), w * 0.16, h * 0.15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e6d29a";
  ctx.beginPath();
  ctx.ellipse(mx(LAKE.x), my(LAKE.y), (LAKE.rx + 46) / WORLD.w * w, (LAKE.ry + 40) / WORLD.h * h, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#5ea4d6";
  ctx.beginPath();
  ctx.ellipse(mx(LAKE.x), my(LAKE.y), LAKE.rx / WORLD.w * w, LAKE.ry / WORLD.h * h, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "#5ea4d6";
  ctx.lineWidth = Math.max(3, w * 0.016);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD.h; wy += 90) {
    if (wy === 0) ctx.moveTo(mx(riverCenterX(wy)), my(wy));
    else ctx.lineTo(mx(riverCenterX(wy)), my(wy));
  }
  ctx.stroke();
  ctx.strokeStyle = "#e8d5a0";
  ctx.lineWidth = Math.max(2.4, w * 0.011);
  ctx.lineJoin = "round";
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([wx, wy], i) => {
      if (i === 0) ctx.moveTo(mx(wx), my(wy));
      else ctx.lineTo(mx(wx), my(wy));
    });
    ctx.stroke();
  }
  // Landmark dots and (on the big map) their names.
  ctx.textAlign = "center";
  for (const l of LANDMARKS) {
    ctx.fillStyle = "#fff6e0";
    ctx.beginPath(); ctx.arc(mx(l.x), my(l.y), detailed ? 13 : 7.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#8c5a1d";
    ctx.font = `${detailed ? 15 : 10.5}px Georgia, serif`;
    ctx.fillText(l.icon, mx(l.x), my(l.y) + (detailed ? 5.4 : 3.6));
    if (detailed) {
      ctx.fillStyle = INK;
      ctx.font = "700 16.5px Georgia, serif";
      ctx.fillText(l.name, mx(l.x), my(l.y) + 34);
    }
  }
  return { mx, my };
}

function mapMarkers(ctx, mx, my, state, big) {
  const { player, car, objective, t } = state;
  if (objective) {
    const pulse = 1 + Math.sin(t * 3.4) * 0.25;
    ctx.strokeStyle = "#e8a81c";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(mx(objective.x), my(objective.y), (big ? 17 : 11) * pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "#e8a81c";
    ctx.font = `${big ? 22 : 15}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("◆", mx(objective.x), my(objective.y) + (big ? 7 : 5));
  }
  if (!player.inCar) {
    ctx.fillStyle = "#c23b2e";
    ctx.beginPath(); ctx.roundRect(mx(car.x) - 6, my(car.y) - 4, 12, 8, 3); ctx.fill();
  }
  // The traveller as a teal arrow pointing the way they face.
  const px = mx(player.x), py = my(player.y);
  const a = player.inCar ? car.angle : player.angle;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a);
  ctx.fillStyle = "#14655e";
  ctx.strokeStyle = "#fff6e0";
  ctx.lineWidth = 2;
  const s = big ? 13 : 9.5;
  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(-s * 0.75, -s * 0.62); ctx.lineTo(-s * 0.38, 0);
  ctx.lineTo(-s * 0.75, s * 0.62); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Top-right minimap with a compass rose.
export function drawMinimap(ctx, canvas, state) {
  const w = 252, h = 184, x = canvas.width - w - 18, y = 18;
  panel(ctx, x - 6, y - 6, w + 12, h + 34, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.clip();
  const { mx, my } = drawMapBase(ctx, x, y, w, h, false);
  mapMarkers(ctx, mx, my, state, false);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = "700 14px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("LANTERN VALE", x + 4, y + h + 22);
  ctx.textAlign = "right";
  ctx.fillStyle = "#8c5a1d";
  ctx.fillText("N ↑ · M map", x + w - 2, y + h + 22);
}

// The full parchment map (M): every road, landmark and the route ahead.
export function drawBigMap(ctx, canvas, state) {
  ctx.fillStyle = "rgba(20,30,26,0.62)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const w = Math.min(canvas.width - 90, (canvas.height - 150) * (WORLD.w / WORLD.h));
  const h = w * (WORLD.h / WORLD.w);
  const x = canvas.width / 2 - w / 2, y = canvas.height / 2 - h / 2 + 16;
  panel(ctx, x - 14, y - 52, w + 28, h + 86, 18);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText("✷  Lantern Vale  ✷", canvas.width / 2, y - 18);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  const { mx, my } = drawMapBase(ctx, x, y, w, h, true);
  // Route line from traveller to objective.
  if (state.objective) {
    ctx.strokeStyle = "rgba(232,168,28,0.85)";
    ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(mx(state.player.x), my(state.player.y));
    ctx.lineTo(mx(state.objective.x), my(state.objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  mapMarkers(ctx, mx, my, state, true);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = "#57492e";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("◆ objective   ▲ you   ▬ your car   ·   M or Esc to close", canvas.width / 2, y + h + 26);
}

const CONTROLS = [
  ["W A S D / arrows", "walk · drive (W/S throttle, A/D steer)"],
  ["Shift", "sprint on foot"],
  ["E", "talk · enter / leave the car · continue dialogue"],
  ["Mouse click", "walk toward the point · advance dialogue"],
  ["Mouse wheel", "zoom the camera"],
  ["M", "big map of the vale"],
  ["H", "help · N mute · P pause"],
];

// Title screen: the valley name over a dusk gradient, lanterns rising.
export function drawTitle(ctx, canvas, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#1d2f4a");
  grad.addColorStop(0.55, "#3d5a54");
  grad.addColorStop(1, "#79b364");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Rolling hills and a lighthouse silhouette.
  ctx.fillStyle = "#2c4a3a";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height * 0.78);
  for (let x = 0; x <= canvas.width; x += 60) {
    ctx.lineTo(x, canvas.height * 0.78 - Math.sin(x / 240) * 42 - Math.sin(x / 97) * 14);
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.closePath(); ctx.fill();
  const lx = canvas.width * 0.82, ly = canvas.height * 0.78;
  ctx.fillStyle = "#16281f";
  ctx.beginPath();
  ctx.moveTo(lx - 26, ly); ctx.lineTo(lx - 14, ly - 190); ctx.lineTo(lx + 14, ly - 190);
  ctx.lineTo(lx + 26, ly); ctx.closePath(); ctx.fill();
  const beam = ctx.createRadialGradient(lx, ly - 205, 4, lx, ly - 205, 340);
  beam.addColorStop(0, "rgba(255,233,163,0.85)");
  beam.addColorStop(1, "rgba(255,233,163,0)");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.arc(lx, ly - 205, 340, 0, 6.29); ctx.fill();
  // Drifting lanterns.
  for (let i = 0; i < 26; i++) {
    const x = (i * 263.7 + Math.sin(t * 0.6 + i) * 22) % canvas.width;
    const y = canvas.height - ((t * 24 + i * 97) % (canvas.height * 0.9));
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
    glow.addColorStop(0, "rgba(255,214,120,0.9)");
    glow.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#ffd66e";
    ctx.beginPath(); ctx.roundRect(x - 5, y - 7, 10, 14, 4); ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd66e";
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText("✷  A N   O P E N   W O R L D   ✷", canvas.width / 2, canvas.height * 0.2);
  ctx.fillStyle = "#fff6e0";
  ctx.font = "700 84px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 18;
  ctx.fillText("Lantern Vale", canvas.width / 2, canvas.height * 0.2 + 92);
  ctx.shadowBlur = 0;
  ctx.font = "italic 21px Georgia, serif";
  ctx.fillStyle = "#e8dfc2";
  ctx.fillText("Five lights have gone dark. Walk, drive, and relight the valley —",
    canvas.width / 2, canvas.height * 0.2 + 136);
  ctx.fillText("from Emberwick Village to the lighthouse on the lake.",
    canvas.width / 2, canvas.height * 0.2 + 164);
  const pulse = 0.72 + Math.sin(t * 3) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffd66e";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText("Click or press Enter to begin", canvas.width / 2, canvas.height * 0.66);
  ctx.globalAlpha = 1;
  ctx.font = "15.5px Georgia, serif";
  ctx.fillStyle = "rgba(255,246,224,0.85)";
  ctx.fillText("WASD walk · E talk & drive · M map · H help", canvas.width / 2, canvas.height * 0.66 + 34);
}

export function drawHelp(ctx, canvas) {
  ctx.fillStyle = "rgba(20,30,26,0.62)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const w = 620, h = 470, x = canvas.width / 2 - w / 2, y = canvas.height / 2 - h / 2;
  panel(ctx, x, y, w, h, 18);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 29px Georgia, serif";
  ctx.fillText("How to wander the vale", canvas.width / 2, y + 54);
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillStyle = "#57492e";
  ctx.fillText("Follow the golden ◆ from village to lighthouse, or roam free.", canvas.width / 2, y + 84);
  ctx.textAlign = "left";
  let yy = y + 132;
  for (const [key, what] of CONTROLS) {
    ctx.fillStyle = "#8c5a1d";
    ctx.font = "700 16.5px Georgia, serif";
    ctx.fillText(key, x + 56, yy);
    ctx.fillStyle = INK;
    ctx.font = "16.5px Georgia, serif";
    ctx.fillText(what, x + 252, yy);
    yy += 36;
  }
  ctx.fillStyle = "#57492e";
  ctx.font = "15.5px Georgia, serif";
  wrapText(ctx,
    "Roads are fastest for the car; rivers and the lake stop wheels and boots alike — " +
    "cross at Lantern Bridge. Day turns to night, weather rolls in, and lamps, windows " +
    "and headlights answer the dark. Coins and quests raise your level.",
    x + 56, yy + 8, w - 112, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8c7a52";
  ctx.font = "14px Georgia, serif";
  ctx.fillText("H or Esc to close", canvas.width / 2, y + h - 24);
}

// Story-complete screen; free roam continues behind it.
export function drawStoryComplete(ctx, canvas, stats, t) {
  ctx.fillStyle = "rgba(16,24,40,0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const w = 640, h = 400, x = canvas.width / 2 - w / 2, y = canvas.height / 2 - h / 2;
  panel(ctx, x, y, w, h, 20);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText("✷  T H E   V A L E   I S   L I T  ✷", canvas.width / 2, y + 58);
  ctx.fillStyle = INK;
  ctx.font = "700 38px Georgia, serif";
  ctx.fillText("The lighthouse burns again", canvas.width / 2, y + 108);
  ctx.font = "italic 17.5px Georgia, serif";
  ctx.fillStyle = "#57492e";
  ctx.fillText("Every lantern from Emberwick to Gullhaven answers its beam.", canvas.width / 2, y + 142);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = INK;
  ctx.fillText(`¢ ${stats.coins} coins gathered      ★ Level ${stats.level}`, canvas.width / 2, y + 198);
  ctx.fillText(`${stats.questsDone} quests completed      ${stats.minutes} minutes in the vale`,
    canvas.width / 2, y + 232);
  const pulse = 0.72 + Math.sin(t * 3) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#8c5a1d";
  ctx.font = "700 20px Georgia, serif";
  ctx.fillText("Click or press Enter to keep roaming", canvas.width / 2, y + 308);
  ctx.globalAlpha = 1;
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "#8c7a52";
  ctx.fillText("The valley stays open: coins, landmarks and weather await.", canvas.width / 2, y + 340);
}

export function drawPaused(ctx, canvas) {
  ctx.fillStyle = "rgba(20,30,26,0.5)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6e0";
  ctx.font = "700 44px Georgia, serif";
  ctx.fillText("Paused", canvas.width / 2, canvas.height / 2);
  ctx.font = "17px Georgia, serif";
  ctx.fillText("P or Esc to return to the vale", canvas.width / 2, canvas.height / 2 + 40);
}
