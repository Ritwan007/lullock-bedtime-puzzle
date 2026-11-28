// Rendering: everything the player sees, painted on one canvas with soft
// shapes and a low-contrast dusk palette that stays readable as it darkens.

import { PETAL_COUNT, STEP, petalAngle, settledCount, slotAngle } from './puzzle.js';
import { breathingLine, breathingHint } from './breathing.js';

// Fixed stars so the sky never shimmers or startles.
const STARS = [];
for (let i = 0; i < 90; i++) {
  const seed = (i * 2654435761) % 1000 / 1000;
  const seed2 = (i * 40503) % 1000 / 1000;
  STARS.push({ x: seed, y: seed2 * 0.85, r: 0.6 + seed2 * 1.3, twinkle: seed * Math.PI * 2 });
}

function hsl(h, s, l, a = 1) {
  return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

function drawMoonPhase(ctx, x, y, r, phase, hue, glow) {
  // A small moon: lit disc in the petal's hue, shadowed by its phase.
  ctx.save();
  ctx.shadowColor = hsl(hue, 55, 70, 0.8);
  ctx.shadowBlur = glow ? 18 : 6;
  ctx.fillStyle = hsl(hue, 45, 78, 0.95);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  const cover = (phase - 0.5) * 2 * r;
  ctx.fillStyle = 'rgba(24, 30, 62, 0.85)';
  ctx.beginPath();
  ctx.arc(x + cover, y, r * 0.96, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPetal(ctx, cx, cy, angle, radius, petal, dim) {
  const x = cx + Math.cos(angle) * radius;
  const y = cy + Math.sin(angle) * radius;
  const w = radius * 0.30;
  const h = radius * 0.20;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = hsl(petal.hue, 42, 62, 0.92 - dim * 0.25);
  ctx.shadowColor = hsl(petal.hue, 50, 70, 0.7);
  ctx.shadowBlur = petal.settled ? 22 : 8;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.bezierCurveTo(w, -h * 0.7, w, h * 0.7, 0, h);
  ctx.bezierCurveTo(-w, h * 0.7, -w, -h * 0.7, 0, -h);
  ctx.fill();
  ctx.restore();
  const phase = petal.symbol / (PETAL_COUNT - 1);
  drawMoonPhase(ctx, x, y, radius * 0.085, phase, petal.hue, petal.settled);
  if (petal.settled) {
    ctx.save();
    ctx.strokeStyle = hsl(petal.hue, 60, 82, 0.55 + petal.settleGlow * 0.4);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSky(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#232c52');
  sky.addColorStop(0.6, '#1b2340');
  sky.addColorStop(1, '#141a33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (const star of STARS) {
    const twinkle = 0.45 + 0.35 * Math.sin(time * 0.4 + star.twinkle);
    ctx.fillStyle = `rgba(230, 233, 255, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWheel(ctx, cx, cy, radius, puzzle, dim) {
  // The turning ring itself: a soft band the petals ride on.
  ctx.save();
  ctx.strokeStyle = 'rgba(200, 208, 240, 0.28)';
  ctx.lineWidth = radius * 0.045;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Hollows on the outer ring: the homes each petal is looking for.
  for (let slot = 0; slot < PETAL_COUNT; slot++) {
    const a = slotAngle(slot);
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    const taken = puzzle.petals.some((p) => p.settled && p.symbol === slot);
    ctx.save();
    ctx.strokeStyle = taken ? 'rgba(220, 226, 255, 0.15)' : 'rgba(220, 226, 255, 0.5)';
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.155, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const petal of puzzle.petals) {
    drawPetal(ctx, cx, cy, petalAngle(puzzle, petal), radius, petal, dim);
  }

  // The quiet moon at the centre.
  const moon = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, radius * 0.16);
  moon.addColorStop(0, '#f4ead2');
  moon.addColorStop(1, '#d8cba6');
  ctx.save();
  ctx.fillStyle = moon;
  ctx.shadowColor = 'rgba(244, 234, 210, 0.7)';
  ctx.shadowBlur = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDots(ctx, w, h, puzzle) {
  const n = settledCount(puzzle);
  const gap = 26;
  const startX = w / 2 - ((PETAL_COUNT - 1) * gap) / 2;
  const y = h - 64;
  for (let i = 0; i < PETAL_COUNT; i++) {
    ctx.save();
    ctx.fillStyle = i < n ? 'rgba(233, 224, 190, 0.95)' : 'rgba(217, 220, 239, 0.35)';
    ctx.beginPath();
    ctx.arc(startX + i * gap, y, i < n ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTitle(ctx, w, puzzle) {
  ctx.save();
  ctx.fillStyle = 'rgba(233, 236, 255, 0.92)';
  ctx.font = '34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lullock', 28, 52);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = 'rgba(217, 220, 239, 0.75)';
  const n = settledCount(puzzle);
  const line = puzzle.phase === 'puzzle'
    ? (n === 0 ? 'Turn the ring slowly. Let each moon find its hollow.'
      : n < PETAL_COUNT ? 'Softly does it — the night is dimming with you.' : '')
    : 'All eight moons are home.';
  ctx.fillText(line, 28, 80);
  ctx.restore();
}

function drawBreathing(ctx, w, h, breathing, dim) {
  const cx = w / 2;
  const cy = h / 2 - 20;
  const maxR = Math.min(w, h) * 0.26;
  const r = maxR * (0.35 + 0.65 * breathing.radius);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  glow.addColorStop(0, 'rgba(190, 200, 240, 0.55)');
  glow.addColorStop(1, 'rgba(190, 200, 240, 0.05)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 236, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = 'rgba(240, 242, 255, 0.95)';
  ctx.font = '40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(breathingLine(breathing), cx, cy + 14);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = 'rgba(217, 220, 239, 0.8)';
  ctx.fillText(breathingHint(breathing), cx, h - 110);
  ctx.restore();
}

export function drawGame(ctx, w, h, state) {
  const { puzzle, dimming, breathing, time } = state;
  const dim = dimming.level;
  drawSky(ctx, w, h, time);
  const cx = w / 2;
  const cy = h / 2 + 10;
  const radius = Math.min(w, h) * 0.34;

  if (puzzle.phase === 'puzzle') {
    drawWheel(ctx, cx, cy, radius, puzzle, dim);
    drawDots(ctx, w, h, puzzle);
  }

  // The dimming veil: one translucent wash over the whole scene, its depth
  // following the session. It never jumps — dimming.js eases it.
  if (dim > 0.001) {
    ctx.fillStyle = `rgba(8, 10, 26, ${dim})`;
    ctx.fillRect(0, 0, w, h);
  }

  // The breathing cue and the words sit above the veil, so they stay
  // readable even at the darkest point of the session.
  if (puzzle.phase !== 'puzzle') drawBreathing(ctx, w, h, breathing, dim);
  drawTitle(ctx, w, puzzle);
}
