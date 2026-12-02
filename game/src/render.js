// NEON TIDE — every pixel the game draws: the reef, the ray, the hazards, the
// particles, the HUD and the screens. Rendering never changes the world.
import { COLORS, TUNE } from './config.js';

/** Draw one frame of the whole game. */
export function render(ctx, state) {
  const { width, height } = state;
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 22;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, state);
  drawCorals(ctx, state);
  drawBubbles(ctx, state);
  for (const o of state.orbs) drawOrb(ctx, o, state.time);
  for (const u of state.urchins) drawUrchin(ctx, u);
  for (const m of state.mines) drawMine(ctx, m, state.time);
  if (state.mode === 'playing' || state.mode === 'paused') drawRay(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  if (state.mode === 'playing' && state.bannerTimer > 0 && state.banner) drawBanner(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'paused') drawPaused(ctx, state);
  else if (state.mode === 'over') drawGameOver(ctx, state);
  ctx.restore();
}

function drawBackground(ctx, state) {
  const { width, height, time } = state;
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, COLORS.deepTop);
  g.addColorStop(1, COLORS.deepBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  // God rays drifting slowly from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#bfe9ff';
  for (const r of state.rays) {
    const x = (r.x + time * r.speed) % (width + 200) - 100;
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + r.w, -10);
    ctx.lineTo(x + r.w + 90, height);
    ctx.lineTo(x + 90, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Current streaks: faint lines flowing with the push of the water.
  if (Math.abs(state.current) > 6) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#9be8ff';
    ctx.lineWidth = 2;
    const dir = state.current > 0 ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const y = ((i * 137 + time * 40) % height) + 20;
      const x = (i * 251 + time * 90 * dir) % width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * 70, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCorals(ctx, state) {
  const { height } = state;
  const palette = [COLORS.coralA, COLORS.coralB, COLORS.coralC];
  ctx.save();
  ctx.lineCap = 'round';
  for (const c of state.corals) {
    ctx.strokeStyle = palette[c.hue];
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 7;
    const baseY = height + 6;
    for (const b of c.branches) {
      ctx.beginPath();
      ctx.moveTo(c.x, baseY);
      ctx.quadraticCurveTo(
        c.x + b.dx * 0.4,
        baseY - b.len * 0.6,
        c.x + b.dx + Math.sin(b.ang) * b.len * 0.5,
        baseY - b.len,
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = palette[c.hue];
    ctx.beginPath();
    ctx.ellipse(c.x, baseY + 4, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBubbles(ctx, state) {
  ctx.save();
  ctx.strokeStyle = COLORS.bubble;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  for (const b of state.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrb(ctx, o, time) {
  const pulse = 1 + Math.sin(time * 5 + o.phase) * 0.12;
  ctx.save();
  ctx.shadowColor = COLORS.orbGlow;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.orb;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(o.x - 2, o.y - 2, o.r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUrchin(ctx, u) {
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.rotate(u.rot);
  ctx.strokeStyle = COLORS.urchin;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const spikes = 11;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * u.r * 0.55, Math.sin(a) * u.r * 0.55);
    ctx.lineTo(Math.cos(a) * (u.r + 7), Math.sin(a) * (u.r + 7));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.urchinCore;
  ctx.beginPath();
  ctx.arc(0, 0, u.r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9ebb';
  ctx.beginPath();
  ctx.arc(-u.r * 0.25, -u.r * 0.25, u.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, m, time) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  ctx.arc(0, 0, m.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#565d6e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * m.r * 0.8, Math.sin(a) * m.r * 0.8);
    ctx.lineTo(Math.cos(a) * (m.r + 6), Math.sin(a) * (m.r + 6));
    ctx.stroke();
  }
  const blink = 0.45 + 0.55 * Math.sin(time * 4 + m.phase);
  ctx.shadowColor = COLORS.mineLight;
  ctx.shadowBlur = 10 * blink;
  ctx.fillStyle = COLORS.mineLight;
  ctx.globalAlpha = blink;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRay(ctx, state) {
  const p = state.player;
  const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // Dash trail.
  if (p.dashTimer > 0) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = COLORS.rayGlow;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-i * 18, 0, 14 - i * 3, 7 - i, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = blink ? 0.35 : 1;
  }
  const flap = Math.sin(state.time * 7) * 5;
  ctx.shadowColor = COLORS.rayGlow;
  ctx.shadowBlur = 16;
  // Wings.
  ctx.fillStyle = COLORS.rayBody;
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.quadraticCurveTo(-6, -22 - flap, -20, -26 - flap);
  ctx.quadraticCurveTo(-12, -8, -2, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.quadraticCurveTo(-6, 22 + flap, -20, 26 + flap);
  ctx.quadraticCurveTo(-12, 8, -2, 2);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.quadraticCurveTo(6, -11, -14, -6);
  ctx.quadraticCurveTo(-21, 0, -14, 6);
  ctx.quadraticCurveTo(6, 11, 21, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Belly stripe.
  ctx.fillStyle = COLORS.rayBelly;
  ctx.globalAlpha = (blink ? 0.35 : 1) * 0.85;
  ctx.beginPath();
  ctx.ellipse(2, 0, 12, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = COLORS.rayBody;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.quadraticCurveTo(-30, Math.sin(state.time * 3) * 5, -38, Math.sin(state.time * 3 + 1) * 7);
  ctx.stroke();
  // Eye.
  ctx.fillStyle = '#062033';
  ctx.beginPath();
  ctx.arc(11, -3.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  ctx.save();
  for (const pt of state.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    if (pt.text) {
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.text, pt.x, pt.y);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function pill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3.2);
  ctx.bezierCurveTo(-5.4, -1.8, -3.4, -6.4, 0, -3.2);
  ctx.bezierCurveTo(3.4, -6.4, 5.4, -1.8, 0, 3.2);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff5d6c';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,93,108,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  const { width } = state;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Score, top centre, on a dark pill.
  const scoreText = `SCORE ${state.score.toLocaleString('en-US')}`;
  ctx.font = '700 26px system-ui, sans-serif';
  const sw = ctx.measureText(scoreText).width;
  ctx.fillStyle = 'rgba(2, 12, 30, 0.55)';
  pill(ctx, width / 2 - sw / 2 - 16, 12, sw + 32, 38, 19);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  ctx.fillText(scoreText, width / 2, 32);
  // Lives, top left.
  for (let i = 0; i < TUNE.lives; i++) {
    drawHeart(ctx, 30 + i * 30, 31, 11, i < state.lives);
  }
  // Wave and best, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, width - 24, 26);
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`BEST ${Math.max(state.best, state.score).toLocaleString('en-US')}`, width - 24, 48);
  // Combo, under the score.
  if (state.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`COMBO ×${state.combo}`, width / 2, 66);
    const bw = 90;
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    pill(ctx, width / 2 - bw / 2, 76, bw, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    pill(ctx, width / 2 - bw / 2, 76, bw * Math.max(0, state.comboTimer / TUNE.comboWindow), 5, 2.5);
    ctx.fill();
  }
  // Dash readiness, bottom left.
  const ready = state.player.dashCd <= 0;
  ctx.textAlign = 'left';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = ready ? COLORS.rayGlow : COLORS.dim;
  ctx.fillText(ready ? 'DASH READY — SPACE' : 'DASH…', 24, state.height - 24);
  const dw = 110;
  ctx.fillStyle = 'rgba(47,216,255,0.22)';
  pill(ctx, 24, state.height - 18, dw, 5, 2.5);
  ctx.fill();
  if (!ready) {
    ctx.fillStyle = COLORS.rayGlow;
    pill(ctx, 24, state.height - 18, dw * (1 - state.player.dashCd / TUNE.dashCooldown), 5, 2.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, state) {
  const { width } = state;
  const a = Math.min(1, state.bannerTimer);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(state.banner).width;
  ctx.fillStyle = 'rgba(2, 12, 30, 0.6)';
  pill(ctx, width / 2 - w / 2 - 22, 108, w + 44, 48, 24);
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(state.banner, width / 2, 133);
  ctx.restore();
}

function drawTitle(ctx, state) {
  const { width, height } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 10, 30, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.rayGlow;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('NEON TIDE', width / 2, height * 0.3);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('R E E F   R U N N E R', width / 2, height * 0.3 + 46);
  ctx.fillStyle = COLORS.text;
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Swim with WASD / arrows / mouse — SPACE or click to dash', width / 2, height * 0.52);
  ctx.fillText('Collect glowing orbs · dodge urchins and mines · near misses pay', width / 2, height * 0.52 + 30);
  ctx.fillText('Combos multiply your score · each wave the water gets faster', width / 2, height * 0.52 + 60);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '500 15px system-ui, sans-serif';
  if (state.best > 0) ctx.fillText(`BEST ${state.best.toLocaleString('en-US')}`, width / 2, height * 0.52 + 96);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.fillText('ENTER or CLICK to start', width / 2, height * 0.72);
  ctx.restore();
}

function drawPaused(ctx, state) {
  const { width, height } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 10, 30, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', width / 2, height * 0.42);
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('P — resume · R — restart', width / 2, height * 0.42 + 44);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  const { width, height } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 10, 30, 0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('GAME OVER', width / 2, height * 0.34);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE ${state.finalScore.toLocaleString('en-US')}`, width / 2, height * 0.34 + 58);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText(
    `WAVE ${state.finalWave} · BEST ${state.best.toLocaleString('en-US')}`,
    width / 2,
    height * 0.34 + 94,
  );
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.fillText('R or ENTER — swim again', width / 2, height * 0.34 + 140);
  ctx.restore();
}
