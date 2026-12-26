// main.js — Lantern Vale's heartbeat: game state, the day/night and weather
// cycles, quest progression, NPC wandering, camera, and the frame loop
// that ties world, render, player, quests, hud, input and audio together.
import { WORLD, buildScenery, makeRng, distToRoad, inWater, zoneName, blocked } from "./world.js";
import {
  drawTerrain, drawStructures, drawNature, drawPerson, drawCar,
  drawPickupsAndBeacon, drawSkyAndWeather, nightAmount, viewTransform,
} from "./render.js";
import { makePlayer, makeCar, updateOnFoot, updateDriving, enterCar, exitCar } from "./player.js";
import { NPCS, QUESTS, scatterPickups, levelForXp } from "./quests.js";
import {
  drawQuestTracker, drawStatusBar, drawPrompt, drawDialogue, drawBanner,
  drawMinimap, drawBigMap, drawTitle, drawHelp, drawStoryComplete, drawPaused,
} from "./hud.js";
import { input, attachInput, moveAxis, sprintHeld, drainPressed } from "./input.js";
import {
  ensureAudio, toggleMute, playPickup, playCoin, playQuestDone,
  playTalk, playDoor, playBird,
} from "./audio.js";

const canvas = document.getElementById("vale");
const ctx = canvas.getContext("2d");
attachInput(canvas);

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", fitCanvas);
fitCanvas();

const scenery = buildScenery();
const pickups = scatterPickups(makeRng(777), distToRoad, inWater);
const player = makePlayer();
const car = makeCar();
const npcs = NPCS.map((n) => ({ ...n, angle: 0, walkPhase: 0, moving: false, retarget: 0, tx: n.x, ty: n.y }));

const game = {
  mode: "title",            // title | play | complete (overlay, world runs)
  startedAt: 0,
  questIndex: 0,
  shardsHeld: 0,
  coins: 0,
  xp: 0,
  level: 1,
  dayFrac: 0.36,            // mid-morning
  weather: "clear",
  weatherTimer: 70,
  dialogue: null,           // {npc, line}
  banner: null,             // {kicker, title, at}
  showMap: false,
  showHelp: false,
  paused: false,
  clickTarget: null,
  speedKmh: 0,
  birdTimer: 6,
  prompt: "",
  nearNpc: null,
  nearCar: false,
};
const cam = { x: player.x, y: player.y, zoom: 0.92 };
let elapsed = 0;

function currentQuest() {
  return game.questIndex < QUESTS.length ? QUESTS[game.questIndex] : null;
}
function objectivePoint() {
  const q = currentQuest();
  if (!q) return null;
  if (q.kind === "talk") {
    const npc = npcs.find((n) => n.id === q.npc);
    return { x: npc.x, y: npc.y };
  }
  if (q.kind === "collect") {
    const next = pickups.shards.find((s) => !s.taken);
    return next ? { x: next.x, y: next.y } : { x: q.x, y: q.y };
  }
  return { x: q.x, y: q.y };
}

function showBanner(kicker, title) {
  game.banner = { kicker, title, at: elapsed };
}

function gainXp(amount) {
  game.xp += amount;
  const level = levelForXp(game.xp);
  if (level > game.level) {
    game.level = level;
    showBanner("LEVEL UP", `★ You reach level ${level}`);
  }
}

function completeQuest() {
  const q = currentQuest();
  if (!q) return;
  game.coins += q.coins;
  gainXp(q.xp);
  game.questIndex += 1;
  playQuestDone();
  if (game.questIndex >= QUESTS.length) {
    game.mode = "complete";
  } else {
    showBanner("QUEST COMPLETE", `${q.title}  ·  +${q.coins} coins`);
  }
}

// Demo presets for screenshots (?shot=village|drive|night|map): each puts
// the real game into a real state — position, quest, hour, weather — and
// lets the normal renderer paint it. No staging beyond honest state.
function applyShotPreset(name) {
  game.mode = "play";
  game.startedAt = elapsed;
  if (name === "village") {
    player.x = 798; player.y = 1288; player.angle = -0.6;
    car.x = 985; car.y = 1300; car.angle = 0;
    game.dayFrac = 0.38; game.weather = "clear"; cam.zoom = 0.92;
  } else if (name === "drive") {
    game.questIndex = 2; game.coins = 55; game.xp = 110; game.level = levelForXp(110);
    car.x = 1760; car.y = 1300; car.angle = 0.02; car.speed = 500;
    enterCar(player, car);
    game.dayFrac = 0.44; game.weather = "clear"; cam.zoom = 0.8;
  } else if (name === "night") {
    game.questIndex = 4; game.coins = 180; game.xp = 410; game.level = levelForXp(410);
    player.x = 3130; player.y = 1845; player.angle = -0.7;
    car.x = 3060; car.y = 1895; car.angle = -0.35;
    game.dayFrac = 0.93; game.weather = "clear"; cam.zoom = 0.9;
  } else if (name === "map") {
    game.questIndex = 2; game.coins = 55; game.xp = 110; game.level = levelForXp(110);
    player.x = 1500; player.y = 1305; player.angle = 0;
    car.x = 1440; car.y = 1300; car.angle = 0;
    game.dayFrac = 0.4; game.weather = "cloudy"; game.showMap = true;
  }
  cam.x = player.x; cam.y = player.y;
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyShotPreset(shot);

function clockText() {
  const mins = Math.floor(game.dayFrac * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// What E would do right now, and the words that offer it.
function refreshProximity() {
  game.nearNpc = null;
  game.nearCar = false;
  game.prompt = "";
  if (game.dialogue) return;
  if (player.inCar) {
    game.prompt = "[E] Step out of the car";
    return;
  }
  let bestD = 92;
  for (const npc of npcs) {
    const d = Math.hypot(player.x - npc.x, player.y - npc.y);
    if (d < bestD) { bestD = d; game.nearNpc = npc; }
  }
  if (Math.hypot(player.x - car.x, player.y - car.y) < 96) game.nearCar = true;
  if (game.nearNpc) game.prompt = `[E] Talk to ${game.nearNpc.name}`;
  else if (game.nearCar) game.prompt = "[E] Drive the little red car";
}

function interact() {
  if (game.dialogue) {
    game.dialogue.line += 1;
    playTalk();
    if (game.dialogue.line >= game.dialogue.npc.lines.length) {
      const npc = game.dialogue.npc;
      game.dialogue = null;
      const q = currentQuest();
      if (q && q.kind === "talk" && q.npc === npc.id) completeQuest();
    }
    return;
  }
  if (player.inCar) {
    exitCar(player, car, scenery);
    playDoor();
    return;
  }
  if (game.nearNpc) {
    game.dialogue = { npc: game.nearNpc, line: 0 };
    playTalk();
  } else if (game.nearCar) {
    enterCar(player, car);
    playDoor();
  }
}

function handleActions() {
  for (const action of drainPressed()) {
    ensureAudio();
    if (game.mode === "title") {
      if (action === "confirm" || action === "interact") {
        game.mode = "play";
        game.startedAt = elapsed;
      }
      continue;
    }
    if (game.mode === "complete" && action === "confirm") {
      game.mode = "play";
      showBanner("FREE ROAM", "The vale is yours to wander");
      continue;
    }
    if (action === "map") game.showMap = !game.showMap;
    else if (action === "help") game.showHelp = !game.showHelp;
    else if (action === "mute") showBanner("SOUND", toggleMute() ? "Muted" : "Sound on");
    else if (action === "pause") game.paused = !game.paused;
    else if (action === "escape") {
      if (game.showMap) game.showMap = false;
      else if (game.showHelp) game.showHelp = false;
      else if (game.dialogue) game.dialogue = null;
      else game.paused = !game.paused;
    } else if (action === "interact" || (action === "confirm" && game.dialogue)) {
      if (!game.showMap && !game.showHelp && !game.paused) interact();
    }
  }
  if (input.click) {
    ensureAudio();
    const click = input.click;
    input.click = null;
    if (game.mode === "title") {
      game.mode = "play";
      game.startedAt = elapsed;
    } else if (game.mode === "complete") {
      game.mode = "play";
      showBanner("FREE ROAM", "The vale is yours to wander");
    } else if (game.dialogue) {
      interact();
    } else if (!player.inCar && !game.showMap && !game.showHelp) {
      // Click-to-walk: convert the screen point back into the world.
      game.clickTarget = {
        x: cam.x + (click.x - canvas.width / 2) / cam.zoom,
        y: cam.y + (click.y - canvas.height / 2) / cam.zoom,
      };
    }
  }
  if (input.wheel) {
    cam.zoom = Math.max(0.5, Math.min(1.5, cam.zoom - input.wheel * 0.09));
    input.wheel = 0;
  }
}

function updateNpcs(dt) {
  for (const npc of npcs) {
    npc.retarget -= dt;
    const d = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
    if (d < 12 || npc.retarget <= 0) {
      npc.retarget = 3 + Math.random() * 5;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * npc.wander;
      npc.tx = npc.homeX + Math.cos(a) * r;
      npc.ty = npc.homeY + Math.sin(a) * r;
      npc.moving = Math.random() > 0.35;
    }
    const talking = game.dialogue && game.dialogue.npc === npc;
    if (npc.moving && !talking && d >= 12) {
      const speed = 52;
      const dx = (npc.tx - npc.x) / d, dy = (npc.ty - npc.y) / d;
      const nx = npc.x + dx * speed * dt, ny = npc.y + dy * speed * dt;
      if (!blocked(nx, ny, 14, scenery)) { npc.x = nx; npc.y = ny; }
      else npc.retarget = 0;
      npc.angle = Math.atan2(dy, dx);
      npc.walkPhase += dt * 7;
    }
  }
}

function updatePickupsAndQuests() {
  const px = player.x, py = player.y;
  for (const coin of pickups.coins) {
    if (!coin.taken && Math.hypot(px - coin.x, py - coin.y) < 40) {
      coin.taken = true;
      game.coins += 5;
      gainXp(4);
      playCoin();
    }
  }
  const q = currentQuest();
  if (!q) return;
  if (q.kind === "collect") {
    for (const shard of pickups.shards) {
      if (!shard.taken && Math.hypot(px - shard.x, py - shard.y) < 46) {
        shard.taken = true;
        game.shardsHeld += 1;
        playPickup();
        showBanner("GLOWSHARD", `${game.shardsHeld} of ${q.need} gathered`);
        if (game.shardsHeld >= q.need) completeQuest();
      }
    }
  } else if (q.kind === "drive") {
    if (player.inCar && Math.hypot(px - q.x, py - q.y) < 150) completeQuest();
  } else if (q.kind === "reach") {
    if (!player.inCar && Math.hypot(px - q.x, py - q.y) < 95) completeQuest();
  }
}

function update(dt) {
  handleActions();
  if (game.mode === "title" || game.paused || game.showMap || game.showHelp) return;

  // A full day lasts four minutes; weather turns every minute or so.
  game.dayFrac = (game.dayFrac + dt / 240) % 1;
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    game.weatherTimer = 55 + Math.random() * 45;
    const roll = Math.random();
    game.weather = roll < 0.55 ? "clear" : roll < 0.82 ? "cloudy" : "rain";
  }
  game.birdTimer -= dt;
  if (game.birdTimer <= 0) {
    game.birdTimer = 5 + Math.random() * 9;
    if (nightAmount(game.dayFrac) < 0.3 && game.weather === "clear") playBird();
  }

  const axis = moveAxis();
  if (axis.x || axis.y) game.clickTarget = null;
  if (game.dialogue) {
    player.moving = false;
    if (player.inCar) car.speed = 0;
  } else if (player.inCar) {
    game.speedKmh = updateDriving(car, axis, dt, scenery);
    player.x = car.x; player.y = car.y; player.angle = car.angle;
  } else {
    game.speedKmh = 0;
    updateOnFoot(player, axis, sprintHeld(), dt, scenery, game.clickTarget);
    if (game.clickTarget &&
        Math.hypot(game.clickTarget.x - player.x, game.clickTarget.y - player.y) < 16) {
      game.clickTarget = null;
    }
  }
  updateNpcs(dt);
  refreshProximity();
  updatePickupsAndQuests();

  // Camera glides after the traveller, looking a little way ahead.
  const lookX = player.x + Math.cos(player.angle) * (player.inCar ? 130 : 46);
  const lookY = player.y + Math.sin(player.angle) * (player.inCar ? 130 : 46);
  const ease = 1 - Math.pow(0.0018, dt);
  cam.x += (lookX - cam.x) * ease;
  cam.y += (lookY - cam.y) * ease;
  const halfW = canvas.width / 2 / cam.zoom, halfH = canvas.height / 2 / cam.zoom;
  cam.x = Math.max(halfW - 240, Math.min(WORLD.w - halfW + 240, cam.x));
  cam.y = Math.max(halfH - 240, Math.min(WORLD.h - halfH + 240, cam.y));
}

function draw() {
  if (game.mode === "title") {
    drawTitle(ctx, canvas, elapsed);
    return;
  }
  const night = nightAmount(game.dayFrac);
  const objective = objectivePoint();
  drawTerrain(ctx, canvas, cam, scenery, elapsed);
  drawNature(ctx, canvas, cam, scenery, elapsed, night);
  drawStructures(ctx, canvas, cam, scenery, elapsed, night);
  drawPickupsAndBeacon(ctx, canvas, cam, pickups, objective, elapsed);

  const v = viewTransform(canvas, cam);
  // People and car sorted by depth so nearer figures overlap farther ones.
  const figures = npcs.map((npc) => ({ y: npc.y, npc }));
  figures.push({ y: car.y, car: true });
  if (!player.inCar) figures.push({ y: player.y, player: true });
  figures.sort((a, b) => a.y - b.y);
  for (const f of figures) {
    if (f.car) drawCar(ctx, canvas, cam, car, night, player.inCar);
    else if (f.player) {
      drawPerson(ctx, v.sx(player.x), v.sy(player.y), cam.zoom, "#14655e",
        player.angle, player.walkPhase, player.moving, null, true);
    } else {
      drawPerson(ctx, v.sx(f.npc.x), v.sy(f.npc.y), cam.zoom, f.npc.color,
        f.npc.angle, f.npc.walkPhase, f.npc.moving, f.npc.name, false);
      const q = currentQuest();
      if (q && q.kind === "talk" && q.npc === f.npc.id) {
        ctx.fillStyle = "#ffd66e";
        ctx.font = `700 ${Math.round(30 * cam.zoom)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText("!", v.sx(f.npc.x), v.sy(f.npc.y) - 76 * cam.zoom + Math.sin(elapsed * 3.4) * 5);
      }
    }
  }

  drawSkyAndWeather(ctx, canvas, cam, game.dayFrac, game.weather, elapsed);

  // Off-screen objective arrow at the screen edge.
  if (objective && !game.showMap) drawObjectiveArrow(objective);

  const q = currentQuest();
  drawQuestTracker(ctx, {
    quest: q, questIndex: game.questIndex, questTotal: QUESTS.length,
    objectiveDist: objective ? Math.hypot(objective.x - player.x, objective.y - player.y) : null,
    coins: game.coins, level: game.level, shardsHeld: game.shardsHeld,
  });
  drawMinimap(ctx, canvas, { player, car, objective, t: elapsed });
  drawStatusBar(ctx, canvas, {
    zone: zoneName(player.x, player.y), clock: clockText(),
    weather: game.weather, speedKmh: game.speedKmh, inCar: player.inCar,
  });
  if (game.dialogue) drawDialogue(ctx, canvas, game.dialogue.npc, game.dialogue.line);
  else drawPrompt(ctx, canvas, game.prompt);
  drawBanner(ctx, canvas, game.banner, elapsed);

  if (game.showMap) drawBigMap(ctx, canvas, { player, car, objective, t: elapsed });
  if (game.showHelp) drawHelp(ctx, canvas);
  if (game.paused) drawPaused(ctx, canvas);
  if (game.mode === "complete") {
    drawStoryComplete(ctx, canvas, {
      coins: game.coins, level: game.level, questsDone: QUESTS.length,
      minutes: Math.max(1, Math.round((elapsed - game.startedAt) / 60)),
    }, elapsed);
  }
}

function drawObjectiveArrow(objective) {
  const v = viewTransform(canvas, cam);
  const x = v.sx(objective.x), y = v.sy(objective.y);
  const margin = 54;
  if (x > margin && x < canvas.width - margin && y > margin && y < canvas.height - margin) return;
  const cx = Math.max(margin, Math.min(canvas.width - margin, x));
  const cy = Math.max(margin + 60, Math.min(canvas.height - margin, y));
  const angle = Math.atan2(y - canvas.height / 2, x - canvas.width / 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = "#ffd66e";
  ctx.strokeStyle = "#8c5a1d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-12, -13); ctx.lineTo(-5, 0); ctx.lineTo(-12, 13);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
