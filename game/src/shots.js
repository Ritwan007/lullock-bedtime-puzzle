// Screenshot presets: ?shot=start | ?shot=mid | ?shot=breath (with an
// optional &seed= number to vary the ring's resting angle). These only set
// the puzzle's state — the game itself is always the same code path.

import { settleFirst } from './puzzle.js';

export function applyShotPreset(puzzle, breathing) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Math.max(1, Math.min(8, Number(params.get('seed') || '1') || 1));
  puzzle.angle = ((seed % 8) * Math.PI) / 9;

  if (shot === 'start') {
    // Bright opening: nothing settled yet, ring at a gentle angle.
    puzzle.angle = (seed * Math.PI) / 7;
  } else if (shot === 'mid') {
    // Mid-session: five moons home, the room already well dimmed. The ring
    // rests halfway between hollows so no petal crowds a settled one.
    settleFirst(puzzle, 5);
    puzzle.angle = Math.PI / 8;
  } else if (shot === 'breath') {
    // The close: all eight moons home, breathing cue under way.
    settleFirst(puzzle, 8);
    breathing.phase = 'in';
    breathing.phaseTime = 2.0; // circle half grown, "Breathe in…" visible
    breathing.radius = 0.66;
  }
  return true;
}
