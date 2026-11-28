// Dimming and quieting: one smooth curve driven by how many petals have
// settled. Light and sound fade together, never in jumps — the scene eases
// from dusk toward night as the session goes on.

export const DIM_START = 0.12; // the room is already a little dim at the start
export const DIM_END = 0.62; // and much darker by the last petal
export const QUIET_START = 1.0;
export const QUIET_END = 0.18; // the drone is a whisper by the breathing cue

export function createDimming() {
  return { shown: DIM_START, level: DIM_START, volume: QUIET_START };
}

// Ease the shown dim level toward its target so the light never jumps.
export function updateDimming(dimming, progress, dt) {
  const target = DIM_START + (DIM_END - DIM_START) * progress;
  const rate = 1 - Math.pow(0.001, dt); // slow exponential approach
  dimming.shown += (target - dimming.shown) * rate;
  dimming.level = dimming.shown;
  dimming.volume = QUIET_START + (QUIET_END - QUIET_START) * progress;
  return dimming;
}

export function dimAlpha(dimming) {
  return dimming.level;
}

// The dim level a given progress calls for, before easing.
export function dimTargetFor(progress) {
  return DIM_START + (DIM_END - DIM_START) * progress;
}

export function volumeLevel(dimming) {
  return dimming.volume;
}
