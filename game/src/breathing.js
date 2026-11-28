// Breathing cue: the close of the session. Four slow breaths — four seconds
// in, six seconds out — while a soft circle grows and shrinks with the breath.
// Then a quiet goodnight and a gentle way to begin again.

export const BREATHS_TOTAL = 4;
export const BREATHE_IN_SECONDS = 4;
export const BREATHE_OUT_SECONDS = 6;

export function createBreathing() {
  return {
    breath: 0,
    phase: 'in', // 'in' | 'out' | 'done'
    phaseTime: 0,
    radius: 0.32, // 0 = smallest circle, 1 = fullest
  };
}

export function updateBreathing(breathing, dt) {
  if (breathing.phase === 'done') return breathing;
  breathing.phaseTime += dt;
  const span = breathing.phase === 'in' ? BREATHE_IN_SECONDS : BREATHE_OUT_SECONDS;
  const t = Math.min(1, breathing.phaseTime / span);
  // Smoothstep so the circle never starts or stops abruptly.
  const eased = t * t * (3 - 2 * t);
  breathing.radius = breathing.phase === 'in' ? 0.32 + 0.68 * eased : 1 - 0.68 * eased;
  if (t >= 1) {
    if (breathing.phase === 'in') {
      breathing.phase = 'out';
      breathing.phaseTime = 0;
    } else {
      breathing.breath += 1;
      breathing.phaseTime = 0;
      if (breathing.breath >= BREATHS_TOTAL) {
        breathing.phase = 'done';
        breathing.radius = 0.32;
      } else {
        breathing.phase = 'in';
      }
    }
  }
  return breathing;
}

export function breathingLine(breathing) {
  if (breathing.phase === 'done') return 'Sleep well.';
  if (breathing.phase === 'in') return 'Breathe in…';
  return 'Breathe out…';
}

export function breathingHint(breathing) {
  if (breathing.phase === 'done') return 'The night is yours. Rest now.';
  return `Breath ${Math.min(breathing.breath + 1, BREATHS_TOTAL)} of ${BREATHS_TOTAL} — slow and easy`;
}

export function breathsRemaining(breathing) {
  if (breathing.phase === 'done') return 0;
  return BREATHS_TOTAL - breathing.breath;
}
