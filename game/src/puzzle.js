// Lullock puzzle state: one slow ring of eight moon petals.
// The player turns the ring; a petal settles into its matching hollow when it
// drifts into place and the ring is nearly still. Settled petals stay put
// while the ring keeps turning with the rest. No score, no timer, no fail.

export const PETAL_COUNT = 8;
export const STEP = (Math.PI * 2) / PETAL_COUNT;
export const SETTLE_TOLERANCE = (5 * Math.PI) / 180;
export const SETTLE_DWELL_SECONDS = 0.6;
export const MAX_TURN_SPEED = (40 * Math.PI) / 180;
export const KEY_TURN_SPEED = (14 * Math.PI) / 180;

// Fixed gentle shuffle: petal i (moon phase i) starts on the ring at slot
// PERMUTATION[i]. Each ring position lines up a different petal with its
// hollow, so a slow full turn finds every petal its home.
const PERMUTATION = [3, 6, 1, 7, 0, 4, 2, 5];

// Soft hues for the eight moon phases, dusk to dawn.
export const PETAL_HUES = [222, 246, 268, 292, 316, 24, 48, 186];

export function slotAngle(slot) {
  return -Math.PI / 2 + slot * STEP;
}

export function angleDistance(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createPuzzle() {
  return {
    phase: 'puzzle', // 'puzzle' | 'breath' | 'rest'
    angle: 0,
    speed: 0,
    dragging: false,
    petals: PETAL_HUES.map((hue, symbol) => ({
      symbol,
      hue,
      homeSlot: PERMUTATION[symbol],
      settled: false,
      dwell: 0,
      settleGlow: 0,
    })),
  };
}

export function petalAngle(puzzle, petal) {
  if (petal.settled) return slotAngle(petal.symbol);
  return puzzle.angle + slotAngle(petal.homeSlot);
}

export function settledCount(puzzle) {
  let n = 0;
  for (const petal of puzzle.petals) if (petal.settled) n += 1;
  return n;
}

export function progressOf(puzzle) {
  return settledCount(puzzle) / PETAL_COUNT;
}

export function isComplete(puzzle) {
  return settledCount(puzzle) === PETAL_COUNT;
}

function nearestMatchingSlot(puzzle, petal) {
  const target = slotAngle(petal.symbol);
  const current = petalAngle(puzzle, petal);
  return { target, gap: angleDistance(current, target) };
}

// Advance the puzzle by dt seconds. Returns the symbols that settled this step.
export function updatePuzzle(puzzle, dt) {
  const settled = [];
  if (puzzle.phase !== 'puzzle') return settled;

  if (!puzzle.dragging) {
    puzzle.angle += puzzle.speed * dt;
    puzzle.speed *= Math.pow(0.12, dt); // soft friction, never a sudden stop
    if (Math.abs(puzzle.speed) < 0.0005) puzzle.speed = 0;
  }

  const slowEnough = Math.abs(puzzle.speed) < (10 * Math.PI) / 180;
  for (const petal of puzzle.petals) {
    if (petal.settled) {
      petal.settleGlow = Math.min(1, petal.settleGlow + dt * 0.5);
      continue;
    }
    const { gap } = nearestMatchingSlot(puzzle, petal);
    if (slowEnough && Math.abs(gap) < SETTLE_TOLERANCE) {
      petal.dwell += dt;
      if (petal.dwell >= SETTLE_DWELL_SECONDS) {
        petal.settled = true;
        petal.settleGlow = 0;
        settled.push(petal.symbol);
      }
    } else {
      petal.dwell = 0;
    }
  }

  if (settledCount(puzzle) === PETAL_COUNT) puzzle.phase = 'breath';
  return settled;
}

// Turn the ring by a small delta, clamped to the gentle pace.
export function nudgeRing(puzzle, deltaAngle) {
  const capped = Math.max(-MAX_TURN_SPEED * 0.016, Math.min(MAX_TURN_SPEED * 0.016, deltaAngle));
  puzzle.angle += capped;
  puzzle.speed = capped / 0.016;
}

// Test and screenshot helper: settle the first n petals by moon phase.
export function settleFirst(puzzle, n) {
  for (const petal of puzzle.petals) {
    petal.settled = petal.symbol < n;
    petal.settleGlow = petal.settled ? 1 : 0;
    petal.dwell = 0;
  }
  if (n >= PETAL_COUNT) puzzle.phase = 'breath';
}
