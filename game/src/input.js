// input.js — keyboard and mouse state. Movement keys are held state;
// one-shot actions (talk, map, help) queue up for the main loop to consume.

export const input = {
  keys: new Set(),
  pressed: [],          // one-shot action names, drained each frame
  click: null,          // {x, y} in canvas pixels, consumed by main
  wheel: 0,             // accumulated zoom steps
  mouse: { x: 0, y: 0 },
};

const ACTIONS = {
  KeyE: "interact", KeyM: "map", KeyH: "help", KeyN: "mute",
  KeyP: "pause", Escape: "escape", Enter: "confirm", Space: "confirm",
};

export function attachInput(canvas) {
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.keys.add(e.code);
      const action = ACTIONS[e.code];
      if (action) input.pressed.push(action);
    }
  });
  window.addEventListener("keyup", (e) => input.keys.delete(e.code));
  window.addEventListener("blur", () => input.keys.clear());
  canvas.addEventListener("mousemove", (e) => {
    input.mouse.x = e.clientX;
    input.mouse.y = e.clientY;
  });
  canvas.addEventListener("mousedown", (e) => {
    input.click = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("wheel", (e) => {
    input.wheel += Math.sign(e.deltaY);
  }, { passive: true });
}

// Movement direction from WASD / arrow keys, normalised.
export function moveAxis() {
  const k = input.keys;
  let x = 0, y = 0;
  if (k.has("KeyA") || k.has("ArrowLeft")) x -= 1;
  if (k.has("KeyD") || k.has("ArrowRight")) x += 1;
  if (k.has("KeyW") || k.has("ArrowUp")) y -= 1;
  if (k.has("KeyS") || k.has("ArrowDown")) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function sprintHeld() {
  return input.keys.has("ShiftLeft") || input.keys.has("ShiftRight");
}

export function drainPressed() {
  const out = input.pressed;
  input.pressed = [];
  return out;
}
