// player.js — the traveller on foot and the little red car. Walking is
// free in any direction; driving carries momentum, turns with the wheel,
// runs fast on roads and labours across grass. Both respect the same
// collision world: buildings, trees, rocks and deep water stop you.
import { blocked, distToRoad } from "./world.js";

export function makePlayer() {
  return {
    x: 900, y: 1360, r: 16, angle: -Math.PI / 2, walkPhase: 0,
    moving: false, sprinting: false, inCar: false,
  };
}

export function makeCar() {
  return { x: 985, y: 1300, angle: 0, speed: 0, r: 26, color: "#c23b2e" };
}

// Slide along obstacles: try the full step, then each axis on its own.
function tryMove(body, dx, dy, scenery) {
  if (!blocked(body.x + dx, body.y + dy, body.r, scenery)) {
    body.x += dx; body.y += dy; return true;
  }
  if (!blocked(body.x + dx, body.y, body.r, scenery)) { body.x += dx; return true; }
  if (!blocked(body.x, body.y + dy, body.r, scenery)) { body.y += dy; return true; }
  return false;
}

export function updateOnFoot(player, axis, sprint, dt, scenery, clickTarget) {
  let ax = axis.x, ay = axis.y;
  if (!ax && !ay && clickTarget) {
    const dx = clickTarget.x - player.x, dy = clickTarget.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 14) { ax = dx / d; ay = dy / d; }
  }
  player.moving = Boolean(ax || ay);
  player.sprinting = sprint && player.moving;
  if (!player.moving) return false;
  const speed = sprint ? 335 : 205;
  player.angle = Math.atan2(ay, ax);
  player.walkPhase += dt * (sprint ? 13 : 9);
  return tryMove(player, ax * speed * dt, ay * speed * dt, scenery);
}

// axis.y is throttle (W = -1 forward), axis.x steers. Returns km/h for HUD.
export function updateDriving(car, axis, dt, scenery) {
  const onRoad = distToRoad(car.x, car.y) < 52;
  const topSpeed = onRoad ? 560 : 300;
  const throttle = -axis.y;
  if (throttle > 0) car.speed += 340 * dt;
  else if (throttle < 0) car.speed -= (car.speed > 0 ? 520 : 220) * dt;
  else car.speed -= car.speed * 0.9 * dt; // engine braking / rolling drag
  car.speed = Math.max(-170, Math.min(topSpeed, car.speed));
  if (Math.abs(car.speed) < 4 && !throttle) car.speed = 0;

  const steer = axis.x * Math.min(1, Math.abs(car.speed) / 220) * 2.1;
  car.angle += steer * dt * Math.sign(car.speed || 1);

  const dx = Math.cos(car.angle) * car.speed * dt;
  const dy = Math.sin(car.angle) * car.speed * dt;
  if ((dx || dy) && !tryMove(car, dx, dy, scenery)) {
    car.speed *= -0.18; // a soft bounce off whatever stopped us
  }
  return Math.round(Math.abs(car.speed) * 0.16);
}

export function enterCar(player, car) {
  player.inCar = true;
  player.x = car.x; player.y = car.y;
}

export function exitCar(player, car, scenery) {
  player.inCar = false;
  car.speed = 0;
  // Step out on whichever side is clear of walls and water.
  for (const side of [1, -1]) {
    const x = car.x + Math.cos(car.angle + side * Math.PI / 2) * 52;
    const y = car.y + Math.sin(car.angle + side * Math.PI / 2) * 52;
    if (!blocked(x, y, player.r, scenery)) { player.x = x; player.y = y; return; }
  }
  player.x = car.x; player.y = car.y + 56;
}
