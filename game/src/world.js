// NEON TIDE — the world: game state, spawning, movement, collisions and scoring.
// Everything the game simulates lives here; rendering lives in render.js and the
// loop and screens live in main.js.
import { TUNE } from './config.js';
import { range, int, chance } from './random.js';

/** The wave number for a run that has lasted `elapsed` seconds. */
export function waveOf(elapsed) {
  return 1 + Math.floor(elapsed / TUNE.waveSeconds);
}

/** A fresh world for a canvas of the given size. */
export function createWorld(width, height, rng) {
  const corals = [];
  for (let i = 0; i < 7; i++) {
    const branches = [];
    const n = int(rng, 3, 6);
    for (let b = 0; b < n; b++) {
      branches.push({ dx: range(rng, -36, 36), len: range(rng, 18, 54), ang: range(rng, -0.9, 0.9) });
    }
    corals.push({ x: range(rng, 0, width), h: range(rng, 50, 150), branches, hue: i % 3 });
  }
  const rays = [];
  for (let i = 0; i < 4; i++) {
    rays.push({ x: range(rng, 0, width), w: range(rng, 40, 110), speed: range(rng, 4, 12) });
  }
  return {
    width,
    height,
    rng,
    mode: 'title',
    time: 0,
    elapsed: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    lives: TUNE.lives,
    wave: 1,
    player: {
      x: width / 2,
      y: height * 0.68,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: TUNE.playerRadius,
      dashTimer: 0,
      dashCd: 0,
      invuln: 0,
    },
    orbs: [],
    urchins: [],
    mines: [],
    particles: [],
    bubbles: [],
    corals,
    rays,
    hazardTimer: 0.6,
    orbTimer: 0.3,
    bubbleTimer: 0,
    current: 0,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    finalScore: 0,
    finalWave: 1,
  };
}

/** Reset the world for a new run. */
export function startRun(state) {
  state.mode = 'playing';
  state.elapsed = 0;
  state.score = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.lives = TUNE.lives;
  state.wave = 1;
  state.orbs.length = 0;
  state.urchins.length = 0;
  state.mines.length = 0;
  state.particles.length = 0;
  state.hazardTimer = 0.7;
  state.orbTimer = 0.2;
  state.current = 0;
  state.shake = 0;
  const p = state.player;
  p.x = state.width / 2;
  p.y = state.height * 0.68;
  p.vx = 0;
  p.vy = 0;
  p.angle = -Math.PI / 2;
  p.dashTimer = 0;
  p.dashCd = 0;
  p.invuln = 1.0;
  setBanner(state, 'CURRENT 1 — DIVE IN');
}

export function spawnOrb(state, x, y) {
  state.orbs.push({
    x: x ?? range(state.rng, 16, state.width - 16),
    y: y ?? -14,
    r: 7,
    vy: range(state.rng, 42, 86) + state.wave * 3,
    phase: range(state.rng, 0, Math.PI * 2),
    wobbleFreq: range(state.rng, 1.2, 2.4),
    wobbleAmp: range(state.rng, 8, 26),
    age: 0,
  });
}

export function spawnOrbCluster(state) {
  const cx = range(state.rng, 60, state.width - 60);
  const n = int(state.rng, 3, 5);
  for (let i = 0; i < n; i++) {
    spawnOrb(state, cx + (i - (n - 1) / 2) * 34, -14 - i * 26);
  }
}

export function spawnUrchin(state, x, y) {
  state.urchins.push({
    x: x ?? range(state.rng, 20, state.width - 20),
    y: y ?? -22,
    r: range(state.rng, 13, 18),
    vy: TUNE.hazardSpeedBase + state.wave * TUNE.hazardSpeedPerWave + range(state.rng, -8, 26),
    phase: range(state.rng, 0, Math.PI * 2),
    wobbleFreq: range(state.rng, 0.7, 1.6),
    wobbleAmp: range(state.rng, 10, 34),
    age: 0,
    near: false,
    rot: range(state.rng, 0, Math.PI * 2),
    rotSpeed: range(state.rng, -0.8, 0.8),
  });
}

export function spawnMine(state, x, y) {
  state.mines.push({
    x: x ?? range(state.rng, 24, state.width - 24),
    y: y ?? -22,
    r: 16,
    vy: range(state.rng, 34, 56),
    phase: range(state.rng, 0, Math.PI * 2),
    wobbleFreq: range(state.rng, 0.5, 1.0),
    wobbleAmp: range(state.rng, 6, 18),
    age: 0,
    near: false,
  });
}

function spawnBubble(state) {
  state.bubbles.push({
    x: range(state.rng, 8, state.width - 8),
    y: state.height + 8,
    r: range(state.rng, 2, 6),
    vy: range(state.rng, 18, 46),
    phase: range(state.rng, 0, Math.PI * 2),
  });
}

function burst(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    if (state.particles.length >= TUNE.maxParticles) return;
    const a = state.rng() * Math.PI * 2;
    const s = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(state.rng, 0.35, 0.7),
      maxLife: 0.7,
      r: range(state.rng, 1.5, 3.5),
      color,
      text: null,
    });
  }
}

function floatText(state, x, y, text, color) {
  if (state.particles.length >= TUNE.maxParticles) return;
  state.particles.push({ x, y, vx: 0, vy: -34, life: 0.9, maxLife: 0.9, r: 0, color, text });
}

function setBanner(state, text) {
  state.banner = text;
  state.bannerTimer = 2.2;
}

function hitPlayer(state, audio) {
  const p = state.player;
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  p.invuln = TUNE.hitInvuln;
  state.shake = 0.32;
  burst(state, p.x, p.y, '#ff5d6c', 22, 190);
  audio.hit();
  if (state.lives <= 0) {
    state.mode = 'over';
    state.finalScore = state.score;
    state.finalWave = state.wave;
    if (state.score > state.best) state.best = state.score;
    audio.gameOver();
  }
}

function collectOrb(state, orb, audio) {
  state.combo = Math.min(state.combo + 1, TUNE.comboMax);
  state.comboTimer = TUNE.comboWindow;
  const gained = TUNE.orbScore * state.combo;
  state.score += gained;
  burst(state, orb.x, orb.y, '#ffd166', 10, 120);
  floatText(state, orb.x, orb.y - 12, `+${gained}`, '#ffd166');
  audio.collect(state.combo);
}

/** Advance the world one frame. `input` is the object createInput returns. */
export function updateWorld(state, dt, input, audio) {
  state.time += dt;
  if (state.mode === 'title') {
    updateTitleDrift(state, dt);
    return;
  }
  if (state.mode !== 'playing') return;
  state.elapsed += dt;

  const nextWave = waveOf(state.elapsed);
  if (nextWave !== state.wave) {
    state.wave = nextWave;
    setBanner(state, `CURRENT ${nextWave} — FASTER WATER`);
    audio.wave();
  }

  // The current is a slow horizontal push that changes with time and wave.
  const strength = Math.min(TUNE.currentPerWave * state.wave, TUNE.currentMax);
  const target = Math.sin(state.elapsed * 0.11) * strength;
  state.current += (target - state.current) * Math.min(1, dt * 0.8);

  const p = state.player;
  const kv = input.keysVector();
  let ax = 0;
  let ay = 0;
  if (kv.x !== 0 || kv.y !== 0) {
    ax = kv.x * TUNE.playerAccel;
    ay = kv.y * TUNE.playerAccel;
  } else if (input.pointer.inside) {
    const dx = input.pointer.x - p.x;
    const dy = input.pointer.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      ax = (dx / d) * TUNE.playerAccel * 0.85;
      ay = (dy / d) * TUNE.playerAccel * 0.85;
    }
  }
  ax += state.current;
  p.vx += ax * dt;
  p.vy += ay * dt;

  // Dash: Space or a click, in the direction the ray is moving (or facing).
  if ((input.wasPressed('Space') || input.wasPressed('Pointer')) && p.dashCd <= 0) {
    let dx = p.vx;
    let dy = p.vy;
    const sp = Math.hypot(dx, dy);
    if (sp < 10) {
      dx = Math.cos(p.angle);
      dy = Math.sin(p.angle);
    } else {
      dx /= sp;
      dy /= sp;
    }
    p.vx = dx * TUNE.dashSpeed;
    p.vy = dy * TUNE.dashSpeed;
    p.dashTimer = TUNE.dashTime;
    p.dashCd = TUNE.dashCooldown;
    p.invuln = Math.max(p.invuln, TUNE.dashInvuln);
    burst(state, p.x, p.y, '#2fd8ff', 12, 150);
    audio.dash();
  }

  const drag = Math.exp(-TUNE.playerDrag * dt);
  p.vx *= drag;
  p.vy *= drag;
  const maxSpeed = p.dashTimer > 0 ? TUNE.dashSpeed : TUNE.playerMaxSpeed;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > maxSpeed) {
    p.vx = (p.vx / speed) * maxSpeed;
    p.vy = (p.vy / speed) * maxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.x < p.radius) {
    p.x = p.radius;
    p.vx = Math.max(0, p.vx);
  }
  if (p.x > state.width - p.radius) {
    p.x = state.width - p.radius;
    p.vx = Math.min(0, p.vx);
  }
  if (p.y < p.radius) {
    p.y = p.radius;
    p.vy = Math.max(0, p.vy);
  }
  if (p.y > state.height - p.radius) {
    p.y = state.height - p.radius;
    p.vy = Math.min(0, p.vy);
  }
  if (speed > 40) {
    const want = Math.atan2(p.vy, p.vx);
    let diff = want - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.angle += diff * Math.min(1, dt * 10);
  }
  p.dashTimer = Math.max(0, p.dashTimer - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);

  state.hazardTimer -= dt;
  if (state.hazardTimer <= 0) {
    if (state.wave >= 2 && chance(state.rng, 0.28)) spawnMine(state);
    else spawnUrchin(state);
    const interval = Math.max(
      TUNE.hazardIntervalMin,
      TUNE.hazardIntervalBase * Math.pow(0.92, state.wave - 1),
    );
    state.hazardTimer = interval * range(state.rng, 0.8, 1.25);
  }
  state.orbTimer -= dt;
  if (state.orbTimer <= 0) {
    if (chance(state.rng, 0.4)) spawnOrbCluster(state);
    else spawnOrb(state);
    state.orbTimer = TUNE.orbInterval * range(state.rng, 0.8, 1.3);
  }
  state.bubbleTimer -= dt;
  if (state.bubbleTimer <= 0) {
    spawnBubble(state);
    state.bubbleTimer = 0.28;
  }

  const wobble = (e) => Math.sin(state.time * e.wobbleFreq + e.phase) * e.wobbleAmp;
  for (const o of state.orbs) {
    o.age += dt;
    o.y += o.vy * dt;
    o.x += (wobble(o) + state.current * 0.4) * dt;
  }
  for (const u of state.urchins) {
    u.age += dt;
    u.y += u.vy * dt;
    u.x += (wobble(u) + state.current * 0.35) * dt;
    u.rot += u.rotSpeed * dt;
  }
  for (const m of state.mines) {
    m.age += dt;
    m.y += m.vy * dt;
    m.x += (wobble(m) + state.current * 0.3) * dt;
  }
  state.orbs = state.orbs.filter((o) => o.y < state.height + 24);
  state.urchins = state.urchins.filter((u) => u.y < state.height + 40);
  state.mines = state.mines.filter((m) => m.y < state.height + 40);

  if (p.invuln <= 0) {
    for (const u of state.urchins) {
      if (Math.hypot(u.x - p.x, u.y - p.y) < p.radius + u.r - 2) {
        hitPlayer(state, audio);
        break;
      }
    }
    if (state.mode === 'playing') {
      for (const m of state.mines) {
        if (Math.hypot(m.x - p.x, m.y - p.y) < p.radius + m.r - 2) {
          hitPlayer(state, audio);
          break;
        }
      }
    }
  }
  if (state.mode === 'playing') {
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      if (Math.hypot(o.x - p.x, o.y - p.y) < p.radius + o.r + 4) {
        state.orbs.splice(i, 1);
        collectOrb(state, o, audio);
      }
    }
    // Near miss: a hazard that came close without touching pays for the risk.
    for (const u of [...state.urchins, ...state.mines]) {
      if (u.near || u.age < 0.5) continue;
      const d = Math.hypot(u.x - p.x, u.y - p.y);
      if (d < p.radius + u.r + TUNE.nearMissRadius && d >= p.radius + u.r - 2) {
        u.near = true;
        state.score += TUNE.nearMissScore;
        floatText(state, p.x, p.y - 26, `CLOSE! +${TUNE.nearMissScore}`, '#7df3ff');
        burst(state, u.x, u.y, '#7df3ff', 6, 90);
      }
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 30 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const b of state.bubbles) {
    b.y -= b.vy * dt;
    b.x += Math.sin(state.time * 2 + b.phase) * 12 * dt;
  }
  state.bubbles = state.bubbles.filter((b) => b.y > -12);

  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.shake > 0) state.shake -= dt;
}

/** Slow drift for the title screen backdrop: orbs and bubbles keep moving. */
function updateTitleDrift(state, dt) {
  state.orbTimer -= dt;
  if (state.orbTimer <= 0) {
    spawnOrb(state);
    state.orbTimer = 1.1;
  }
  state.bubbleTimer -= dt;
  if (state.bubbleTimer <= 0) {
    spawnBubble(state);
    state.bubbleTimer = 0.4;
  }
  for (const o of state.orbs) o.y += o.vy * dt * 0.5;
  for (const u of state.urchins) u.y += u.vy * dt * 0.5;
  for (const b of state.bubbles) {
    b.y -= b.vy * dt;
    b.x += Math.sin(state.time * 2 + b.phase) * 12 * dt;
  }
  state.orbs = state.orbs.filter((o) => o.y < state.height + 24);
  state.urchins = state.urchins.filter((u) => u.y < state.height + 40);
  state.bubbles = state.bubbles.filter((b) => b.y > -12);
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
}
