"use strict";

const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d", { alpha: false });
const game = document.querySelector(".game");
const action = document.querySelector("#action");
const status = document.querySelector("#status");

const W = 288;
const TITO_X = 83;
const TITO_SCALE = 1.375;
const EAR_CLEARANCE = Math.ceil(22 * TITO_SCALE);
const LANDING_OFFSET = Math.floor(12 * TITO_SCALE);
const PIPE_WIDTH = 54;
const SPEED = 105;
const SPACING = 151;
const STEP = 1 / 120;
const BEST_KEY = "tito-flap-best";
const tiers = [
  { threshold: 40, name: "PLATINUM", rim: "#567d91", base: "#a5e1e3", shine: "#efffff" },
  { threshold: 30, name: "GOLD", rim: "#ad661f", base: "#ffcb52", shine: "#fff297" },
  { threshold: 20, name: "SILVER", rim: "#67777b", base: "#bfcfd5", shine: "#f6feff" },
  { threshold: 10, name: "BRONZE", rim: "#97522c", base: "#da9055", shine: "#ffce92" },
];

let height = 512;
let floor = 446;
let safeTop = 0;
let state = "ready";
let y = 0;
let velocity = 0;
let tilt = 0;
let pipes = [];
let scroll = 0;
let time = 0;
let hitTime = 0;
let score = 0;
let best = 0;
let newBest = false;
let audio;

try {
  best = Math.max(0, parseInt(localStorage.getItem(BEST_KEY), 10) || 0);
} catch {}

function sizeScene() {
  const { width, height: displayHeight } = game.getBoundingClientRect();
  const scale = width / W;
  const style = getComputedStyle(game);
  safeTop = Math.ceil((parseFloat(style.getPropertyValue("--safe-top")) || 0) / scale);
  const safeBottom = Math.ceil((parseFloat(style.getPropertyValue("--safe-bottom")) || 0) / scale);
  height = Math.round(displayHeight / scale);
  const oldFloor = floor;
  floor = height - 65 - safeBottom;
  y *= floor / oldFloor;
  for (const pipe of pipes) pipe.center *= floor / oldFloor;
  canvas.height = height;
  game.style.setProperty("--play-top", `${(resultsTop() + 128) / height * 100}%`);
  game.style.setProperty("--play-height", `${36 / height * 100}%`);
  draw();
}

function unlockAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {}
}

function sound(effect) {
  if (!audio || audio.state !== "running") return;
  const notes = {
    flap: [[0, .10, 540, 300, "triangle", .14]],
    point: [[0, .09, 680, 880, "square", .045], [.075, .14, 1040, 1350, "square", .035]],
    hit: [[0, .15, 165, 56, "sawtooth", .13]],
    die: [[0, .20, 430, 94, "triangle", .14]],
  };
  for (const [delay, length, start, end, shape, volume] of notes[effect]) {
    const when = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(start, when);
    oscillator.frequency.exponentialRampToValueAtTime(end, when + length);
    gain.gain.setValueAtTime(.001, when);
    gain.gain.linearRampToValueAtTime(volume, when + .008);
    gain.gain.exponentialRampToValueAtTime(.001, when + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(when);
    oscillator.stop(when + length);
  }
}

function setState(next) {
  state = next;
  action.classList.toggle("replay", state === "over");
  action.setAttribute("aria-label",
    state === "over" ? "Play again" : state === "ready" ? "Start game" : "Flap");
}

function newPipe(x, first = false) {
  const gap = Math.max(94, 111 - score * .5);
  const low = Math.max(safeTop + gap / 2 + 52, floor * .29);
  const high = Math.min(floor - gap / 2 - 45, floor * .72);
  const previous = pipes.at(-1);
  const min = previous ? Math.max(low, previous.center - 72) : low;
  const max = previous ? Math.min(high, previous.center + 72) : high;
  return { x, gap, center: first ? floor * .45 : min + Math.random() * (max - min), scored: false };
}

function flap() {
  if (state === "falling") return;
  unlockAudio();
  if (state === "ready" || state === "over") {
    score = 0;
    newBest = false;
    y = floor * .45;
    pipes = [newPipe(W + 6, true)];
    setState("playing");
    status.textContent = "Playing. Tap or press Space to flap.";
  }
  velocity = -246;
  tilt = -.32;
  sound("flap");
}

function crash() {
  if (state !== "playing") return;
  hitTime = time;
  velocity = Math.max(70, velocity);
  setState("falling");
  sound("hit");
}

function medal() {
  return tiers.find(tier => score >= tier.threshold);
}

function finish() {
  newBest = score > best;
  if (newBest) {
    best = score;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch {}
  }
  sound("die");
  setState("over");
  const award = medal();
  status.textContent = `Game over. Score ${score}. Best ${best}.${award ? ` ${award.name} medal.` : ""} Play again.`;
}

function touchesPipe(pipe, centerY, angle) {
  const cos = Math.cos(angle) * TITO_SCALE;
  const sin = Math.sin(angle) * TITO_SCALE;
  function overlaps(dx, dy, radius) {
    const x = TITO_X + dx * cos - dy * sin;
    const cy = centerY + dx * sin + dy * cos;
    const horizontal = Math.max(0, pipe.x - x, x - (pipe.x + PIPE_WIDTH));
    const vertical = Math.max(0, pipe.gap / 2 - Math.abs(cy - pipe.center));
    return horizontal ** 2 + vertical ** 2 < (radius * TITO_SCALE) ** 2;
  }
  // Follow the head and torso, leaving the ears and moving paws forgiving.
  return overlaps(4, -1, 8) || overlaps(-6, 5, 5);
}

function simulate() {
  time += STEP;
  if (state === "ready") {
    scroll += SPEED * STEP;
    return;
  }
  if (state === "over") return;
  if (state === "falling") {
    velocity += 820 * STEP;
    y = Math.min(floor - LANDING_OFFSET, y + velocity * STEP);
    tilt = Math.min(1.45, tilt + 5 * STEP);
    if (y === floor - LANDING_OFFSET && time - hitTime >= .38) finish();
    return;
  }

  scroll += SPEED * STEP;
  velocity = Math.min(455, velocity + 825 * STEP);
  y += velocity * STEP;
  tilt = Math.min(1.27, tilt + (velocity > 0 ? 3.1 : .32) * STEP);
  if (y < safeTop + EAR_CLEARANCE) {
    y = safeTop + EAR_CLEARANCE;
    velocity = Math.max(0, velocity);
  }
  if (y >= floor - LANDING_OFFSET) {
    y = floor - LANDING_OFFSET;
    crash();
    return;
  }

  for (const pipe of pipes) {
    pipe.x -= SPEED * STEP;
    if (touchesPipe(pipe, y, tilt)) {
      crash();
      return;
    }
    if (!pipe.scored && pipe.x + PIPE_WIDTH < TITO_X - 13 * TITO_SCALE) {
      pipe.scored = true;
      score++;
      status.textContent = `Score ${score}.`;
      sound("point");
    }
  }
  if (pipes[0].x < -PIPE_WIDTH) pipes.shift();
  const last = pipes.at(-1);
  if (!last || last.x < W - SPACING) pipes.push(newPipe(W));
}

const r = (color, x, y, w, h) => rect(ctx, color, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
const text = (value, x, y, size, fill, outline, align) => letters(ctx, value, x, y, size, fill, outline, align);

function cloud(x, y, scale) {
  const block = (color, dx, dy, w, h) => r(color, x + dx * scale, y + dy * scale, w * scale, h * scale);
  block("#bde6dd", 0, 13, 66, 10);
  block("#bde6dd", 6, 23, 53, 4);
  block("#edf7dd", 3, 12, 59, 9);
  block("#edf7dd", 10, 7, 41, 14);
  block("#edf7dd", 23, 1, 19, 16);
  block("#f8fbe7", 25, 1, 15, 3);
  block("#f8fbe7", 10, 7, 14, 3);
  block("#f8fbe7", 45, 8, 8, 5);
}

const buildings = [
  [0,17,28], [19,19,44], [40,14,32], [57,17,20], [76,18,39], [96,14,28],
  [111,20,49], [133,17,31], [153,14,23], [170,23,40], [195,15,29],
  [211,17,47], [230,18,34], [251,20,22], [274,14,39],
];

function backdrop() {
  r("#66b9c8", 0, 0, W, height);
  r("#70c4ce", 0, floor * .24, W, height);
  r("#7dced1", 0, floor * .50, W, height);
  r("#8bd5d2", 0, floor * .72, W, height);
  const drift = (scroll * .10) % W;
  for (const offset of [-drift, W - drift]) {
    cloud(offset + 26, floor * .20, .68);
    cloud(offset + 202, floor * .28, 1);
    cloud(offset - 20, floor * .69, .83);
    cloud(offset + 74, floor * .73, 1.17);
    cloud(offset + 168, floor * .70, .87);
    cloud(offset + 248, floor * .66, .76);
  }

  const skyline = (scroll * .22) % W;
  for (const offset of [-skyline, W - skyline]) {
    for (const [x0, width, tall] of buildings) {
      const x = offset + x0;
      const top = floor - tall - 19;
      r("#afdaca", x + 3, top - 3, width - 6, 3);
      r("#9dcfc1", x, top, width, tall + 19);
      r("#c3e3ca", x + 1, top, 2, tall);
      for (let dy = 5; dy < tall; dy += 7) {
        for (let dx = 4; dx < width - 2; dx += 6) {
          r("#d9ebce", x + dx, top + dy, 3, 3);
        }
      }
    }
  }

  const hedges = (scroll * .39) % 48;
  for (let x = -hedges - 12; x < W; x += 24) {
    const rise = (Math.round((x + hedges + 12) / 24) % 2) * 5;
    r("#a0cd87", x, floor - 14 - rise, 22, 14 + rise);
    r("#a0cd87", x + 4, floor - 18 - rise, 14, 5);
    r("#89ba77", x, floor - 7, 24, 7);
    r("#bde099", x + 5, floor - 15 - rise, 9, 2);
  }
}

function pipeShaft(x, top, h) {
  r(ink, x, top, 46, h);
  r("#6baa2b", x + 2, top, 42, h);
  r("#b8df54", x + 2, top, 10, h);
  r("#e1f287", x + 5, top, 3, h);
  r("#90c83b", x + 12, top, 19, h);
  r("#4f912b", x + 36, top, 8, h);
  r("#36702a", x + 41, top, 3, h);
}

function pipeCap(x, top) {
  r(ink, x, top, PIPE_WIDTH, 21);
  r("#78b832", x + 2, top + 2, PIPE_WIDTH - 4, 17);
  r("#bfe45a", x + 2, top + 2, 11, 15);
  r("#e4f48b", x + 5, top + 3, 4, 12);
  r("#9ed043", x + 13, top + 2, 25, 13);
  r("#518e2c", x + 43, top + 2, 9, 17);
  r("#d2eb70", x + 2, top + 2, PIPE_WIDTH - 4, 2);
  r("#538c2c", x + 2, top + 17, PIPE_WIDTH - 4, 2);
}

function drawPipes() {
  for (const pipe of pipes) {
    const edge = pipe.center - pipe.gap / 2;
    const lower = pipe.center + pipe.gap / 2;
    pipeShaft(pipe.x + 4, 0, edge - 15);
    pipeCap(pipe.x, edge - 21);
    pipeShaft(pipe.x + 4, lower + 19, floor - lower - 19);
    pipeCap(pipe.x, lower);
  }
}

function ground() {
  r(ink, 0, floor, W, 3);
  r("#d9ed77", 0, floor + 3, W, 4);
  r("#9fcb48", 0, floor + 7, W, 10);
  const tread = scroll % 16;
  for (let x = -tread - 16; x < W; x += 16) {
    for (let stripe = 0; stripe < 5; stripe++) {
      r("#7bad3d", x - stripe * 2, floor + 7 + stripe * 2, 7, 2);
    }
  }
  r("#628c39", 0, floor + 17, W, 2);
  r("#b59756", 0, floor + 19, W, 3);
  r("#ead49a", 0, floor + 22, W, height - floor - 22);
  r("#f8e7b2", 0, floor + 22, W, 3);
  for (let x = 0; x < W; x += 19) {
    r("#d5bd83", x, floor + 32 + (x % 3) * 3, 5, 2);
    r("#f6e5b1", x + 8, floor + 48 - (x % 4), 4, 2);
  }
  if (state === "ready") text("TITO FLAP", W / 2, floor + 39, 1, "#8d6c42");
}

function badge(x, y) {
  r("#36747c", x - 56, y - 4, 112, 15);
  r("#36747c", x - 53, y - 6, 106, 19);
  text("POCKET ARCADE", x, y, 1, cream);
}

function tapIcon(x, y) {
  r(ink, x - 4, y, 7, 15);
  r(ink, x - 10, y + 10, 24, 10);
  r(ink, x - 7, y + 19, 18, 6);
  r(cream, x - 2, y + 2, 3, 16);
  r(cream, x - 8, y + 12, 20, 6);
  r(cream, x - 5, y + 18, 14, 5);
  r("#e8b885", x + 1, y + 14, 11, 4);
  r(cream, x - 1, y - 8, 2, 4);
  r(cream, x - 9, y - 4, 3, 3);
  r(cream, x + 7, y - 4, 3, 3);
}

function readyScreen() {
  const x = W / 2;
  const title = Math.max(safeTop + 34, Math.round(floor * .16));
  badge(x, title - 24);
  text("TITO FLAP", x, title, 4, "#ffedac", ink);
  text("GET READY", x, floor * .322, 3, "#b5ed68", ink);
  const previewScale = Math.min(3, (floor * .116 - 16) / 14);
  drawTito(ctx, x, floor * .475 + Math.sin(time * 5) * 4, previewScale, 0, Math.floor(time * 7) % 2 === 0);
  tapIcon(x, floor * .591);
  text("TAP TO FLAP", x, floor * .654, 2, cream, ink);
}

function resultsTop() {
  return Math.round(Math.max(safeTop + 68, floor * .36));
}

function drawMedal(x, y, award) {
  const rim = award?.rim ?? "#aa8353";
  const base = award?.base ?? "#cfac73";
  r(rim, x - 17, y - 12, 34, 24);
  r(rim, x - 12, y - 17, 24, 34);
  r(base, x - 14, y - 10, 28, 20);
  r(base, x - 10, y - 14, 20, 28);
  if (award) {
    r(award.shine, x - 8, y - 12, 16, 3);
    r(award.shine, x - 10, y - 9, 3, 7);
    r(rim, x - 7, y - 2, 14, 7);
    r(rim, x - 5, y + 5, 10, 3);
    for (const dx of [-7, -2, 3, 8]) r(rim, x + dx - 2, y - 8 + Math.abs(dx) / 4, 4, 4);
  } else {
    r(rim, x - 5, y - 1, 10, 2);
  }
}

function results() {
  const x = W / 2;
  const top = resultsTop();
  r("rgba(42, 70, 62, .17)", 0, 0, W, floor);
  text("GAME OVER", x, top - 34, 4, "#ffba6b", ink);
  r("#896440", 35, top + 4, 218, 103);
  r(ink, 31, top, 226, 104);
  r("#f5de9c", 34, top + 3, 220, 98);
  r("#e8c785", 36, top + 7, 216, 91);
  r("#f7dea0", 39, top + 9, 210, 86);
  r("#cc9d64", 117, top + 14, 1, 74);
  const award = medal();
  text("MEDAL", 77, top + 15, 1, "#895136");
  drawMedal(77, top + 52, award);
  text(award?.name ?? "10 TO WIN", 77, top + 78, 1, "#895136");
  text("SCORE", 241, top + 13, 1, "#895136", null, "right");
  text(score, 241, top + 25, 3, cream, ink, "right");
  text("BEST", 241, top + 54, 1, "#895136", null, "right");
  text(best, 241, top + 66, 3, cream, ink, "right");
  if (newBest) {
    r("#b85236", 127, top + 63, 25, 11);
    text("NEW", 139, top + 65, 1, cream);
  }
  r(ink, 94, top + 128, 100, 36);
  r("#ac5b32", 97, top + 131, 94, 30);
  r("#ea8543", 98, top + 132, 92, 24);
  r("#f9ba73", 98, top + 132, 92, 3);
  text("PLAY", x, top + 139, 2, cream, ink);
}

function draw() {
  backdrop();
  if (state !== "ready") {
    drawPipes();
    drawTito(ctx, TITO_X, y, TITO_SCALE, tilt, state === "playing" && Math.floor(time * 13) % 2 === 0);
  }
  ground();
  if (state === "ready") readyScreen();
  if (state === "playing" || state === "falling") {
    text(score, W / 2, safeTop + 24, 5, "#fffdf1", ink);
  }
  if (state === "falling" && time - hitTime < .09) {
    r("rgba(255, 255, 255, .43)", 0, 0, W, height);
  }
  if (state === "over") results();
}

let previous = 0;
let accumulated = 0;
let renderedState;
function frame(now) {
  accumulated += previous ? Math.min(.05, (now - previous) / 1000) : 0;
  previous = now;
  while (accumulated >= STEP) {
    simulate();
    accumulated -= STEP;
  }
  if (state !== "over" || renderedState !== state) draw();
  renderedState = state;
  requestAnimationFrame(frame);
}

action.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" && event.isPrimary && event.button === 0 && state !== "over") {
    event.preventDefault();
    flap();
  }
});
action.addEventListener("pointerup", event => {
  if (event.pointerType !== "mouse" && event.isPrimary && state !== "over") flap();
});
action.addEventListener("click", event => {
  if (state === "over" || event.detail === 0) flap();
});
window.addEventListener("keydown", event => {
  if (event.code !== "Space" && event.code !== "ArrowUp") return;
  event.preventDefault();
  if (!event.repeat) flap();
});
document.addEventListener("visibilitychange", () => {
  previous = 0;
  accumulated = 0;
});
new ResizeObserver(sizeScene).observe(game);
sizeScene();
requestAnimationFrame(frame);

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
      .catch(error => console.warn("Offline play unavailable:", error));
  });
}
