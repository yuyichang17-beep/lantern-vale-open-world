// audio.js — tiny synthesised sounds, no audio files. A soft chime for
// pickups, a warm arpeggio for finished quests, birdsong-ish blips by day.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, at, dur, type = "sine", gain = 0.08) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playPickup() { tone(880, 0, 0.16); tone(1320, 0.07, 0.2); }
export function playCoin() { tone(1568, 0, 0.1, "triangle", 0.06); tone(2093, 0.05, 0.14, "triangle", 0.05); }
export function playQuestDone() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.42, "triangle", 0.09));
}
export function playTalk() { tone(440, 0, 0.08, "triangle", 0.05); }
export function playDoor() { tone(196, 0, 0.18, "square", 0.04); tone(147, 0.1, 0.2, "square", 0.035); }
export function playBird() {
  const base = 2200 + Math.random() * 900;
  tone(base, 0, 0.09, "sine", 0.025);
  tone(base * 1.18, 0.12, 0.11, "sine", 0.02);
}
