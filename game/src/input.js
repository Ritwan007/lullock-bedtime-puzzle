// Input: drag the ring with the mouse, or nudge it with the arrow keys.
// Everything moves at a gentle pace — the ring caps its own speed, so a
// fast flick still settles into a slow turn.

import { KEY_TURN_SPEED, MAX_TURN_SPEED, angleDistance, nudgeRing } from './puzzle.js';

export function attachInput(canvas, puzzle, hooks) {
  let lastAngle = null;
  let lastMoveAt = 0;
  let velocity = 0;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - (rect.height / 2 + 10);
    return Math.atan2(y, x);
  }

  function onDown(event) {
    hooks.onFirstInteraction();
    if (puzzle.phase !== 'puzzle') return;
    puzzle.dragging = true;
    canvas.classList.add('dragging');
    lastAngle = pointerAngle(event);
    lastMoveAt = performance.now();
    velocity = 0;
    canvas.setPointerCapture(event.pointerId);
  }

  function onMove(event) {
    if (!puzzle.dragging || lastAngle === null) return;
    const now = performance.now();
    const angle = pointerAngle(event);
    const delta = angleDistance(angle, lastAngle);
    const dt = Math.max(1, now - lastMoveAt) / 1000;
    // Cap the turn speed: even a wild flick becomes a slow drift.
    const capped = Math.max(-MAX_TURN_SPEED * dt, Math.min(MAX_TURN_SPEED * dt, delta));
    nudgeRing(puzzle, capped);
    velocity = capped / dt;
    lastAngle = angle;
    lastMoveAt = now;
  }

  function onUp() {
    if (!puzzle.dragging) return;
    puzzle.dragging = false;
    canvas.classList.remove('dragging');
    puzzle.speed = Math.max(-MAX_TURN_SPEED, Math.min(MAX_TURN_SPEED, velocity));
    lastAngle = null;
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      hooks.onFirstInteraction();
      if (puzzle.phase !== 'puzzle') return;
      const dir = event.key === 'ArrowLeft' ? -1 : 1;
      nudgeRing(puzzle, dir * KEY_TURN_SPEED * 0.016);
      puzzle.speed = dir * KEY_TURN_SPEED;
    } else if (event.key === 'm' || event.key === 'M') {
      hooks.onToggleMute();
    } else if (event.key === 'r' || event.key === 'R') {
      hooks.onRestart();
    } else if (event.key === ' ' && puzzle.phase === 'rest') {
      event.preventDefault();
      hooks.onRestart();
    }
  });
}
