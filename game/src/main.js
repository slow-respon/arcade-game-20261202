// NEON TIDE — boot, game loop, screens and the deterministic screenshot modes.
// The loop is the only place that touches the canvas size, the best score and the
// mode changes; the simulation lives in world.js, the drawing in render.js.
import { TUNE } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createWorld,
  startRun,
  updateWorld,
  spawnOrb,
  spawnUrchin,
  spawnMine,
} from './world.js';
import { render } from './render.js';
import { mulberry32, range } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const BEST_KEY = 'neon-tide-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage unavailable (private mode, file://): the best score just isn't kept.
  }
}

let world = null;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (world) {
    world.width = window.innerWidth;
    world.height = window.innerHeight;
  }
}

/** A silent audio stub for screenshot mode, where no gesture ever unlocks sound. */
function silentAudio() {
  const noop = () => {};
  return {
    unlock: noop,
    setMuted: noop,
    collect: noop,
    hit: noop,
    dash: noop,
    wave: noop,
    gameOver: noop,
    click: noop,
  };
}

/** Scatter a few entities across the screen for a screenshot backdrop. */
function scatter(state, orbs, urchins, mines) {
  const rng = state.rng;
  for (let i = 0; i < orbs; i++) {
    spawnOrb(state, range(rng, 30, state.width - 30), range(rng, 80, state.height - 120));
  }
  for (let i = 0; i < urchins; i++) {
    spawnUrchin(state, range(rng, 30, state.width - 30), range(rng, 80, state.height - 160));
  }
  for (let i = 0; i < mines; i++) {
    spawnMine(state, range(rng, 30, state.width - 30), range(rng, 120, state.height - 200));
  }
}

/** Render one deterministic frame for ?shot=start|play|end&seed=N. */
function renderShot(kind) {
  resize();
  const rng = mulberry32(seed);
  world = createWorld(window.innerWidth, window.innerHeight, rng);
  world.best = 2480;
  if (kind === 'start') {
    scatter(world, 6, 3, 0);
    world.time = 1.2;
  } else if (kind === 'play') {
    startRun(world);
    world.score = 1250;
    world.combo = 3;
    world.comboTimer = 2.2;
    world.lives = 3;
    world.elapsed = 25;
    world.wave = 2;
    world.player.invuln = 3;
    world.player.x = world.width * 0.45;
    world.player.y = world.height * 0.62;
    scatter(world, 7, 4, 1);
    // Simulate two and a half seconds of play with a gentle scripted course,
    // so the frame is a lived-in mid-game moment, not a posed still.
    let step = 0;
    const fakeInput = {
      keysVector() {
        step += 1;
        return { x: Math.sin(step * 0.05) * 0.7, y: Math.cos(step * 0.03) * 0.45 };
      },
      wasPressed() {
        return false;
      },
      pointer: { inside: false, x: 0, y: 0, down: false },
    };
    for (let i = 0; i < 150; i++) updateWorld(world, 1 / 60, fakeInput, silentAudio());
  } else {
    // end
    startRun(world);
    world.mode = 'over';
    world.score = 2480;
    world.finalScore = 2480;
    world.finalWave = 4;
    world.wave = 4;
    world.best = 2480;
    world.lives = 0;
    world.time = 3.5;
    scatter(world, 4, 3, 1);
  }
  render(ctx, world);
  window.__shotReady = true;
}

if (shot === 'start' || shot === 'play' || shot === 'end') {
  renderShot(shot);
} else {
  startGame();
}

function startGame() {
  resize();
  window.addEventListener('resize', resize);
  const rng = mulberry32((Math.random() * 1e9) | 0);
  world = createWorld(window.innerWidth, window.innerHeight, rng);
  world.best = loadBest();
  // A few drifting orbs behind the title screen.
  for (let i = 0; i < 5; i++) {
    spawnOrb(world, range(rng, 30, world.width - 30), range(rng, 60, world.height - 100));
  }
  for (let i = 0; i < 2; i++) {
    spawnUrchin(world, range(rng, 40, world.width - 40), range(rng, 100, world.height - 200));
  }

  const input = createInput(canvas);
  const audio = createAudio();
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  let last = performance.now();
  let prevMode = world.mode;

  function handleGlobalKeys() {
    if (world.mode === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Pointer')) {
        audio.unlock();
        audio.click();
        startRun(world);
        input.pressed.delete('Pointer');
      }
    } else if (world.mode === 'playing') {
      if (input.wasPressed('KeyP')) world.mode = 'paused';
    } else if (world.mode === 'paused') {
      if (input.wasPressed('KeyP')) world.mode = 'playing';
      if (input.wasPressed('KeyR')) {
        audio.click();
        startRun(world);
      }
    } else if (world.mode === 'over') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Pointer')) {
        audio.unlock();
        audio.click();
        startRun(world);
        input.pressed.delete('Pointer');
      }
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleGlobalKeys();
    updateWorld(world, dt, input, audio);
    if (prevMode !== 'over' && world.mode === 'over' && world.best > 0) saveBest(world.best);
    prevMode = world.mode;
    render(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
