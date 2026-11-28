// Sound: everything is generated in code with WebAudio — a soft low drone
// that hums under the puzzle, and a small bell each time a petal settles.
// No audio files, no network. Audio only starts after the player's first
// interaction, and its volume follows the dimming curve.

export function createSound() {
  return {
    context: null,
    master: null,
    droneGain: null,
    muted: false,
    started: false,
    chimeCount: 0,
  };
}

function buildDrone(sound) {
  const ctx = sound.context;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  sound.master = master;

  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.05;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  droneGain.connect(filter);
  filter.connect(master);
  sound.droneGain = droneGain;

  // Two detuned sines a fifth apart, breathing slowly against each other.
  for (const [freq, gain] of [[110, 0.5], [164.81, 0.3], [220, 0.18]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    osc.connect(g);
    g.connect(droneGain);
    osc.start();
  }
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(droneGain.gain);
  lfo.start();
}

// Call from the first pointer or key interaction.
export function startSound(sound) {
  if (sound.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    sound.context = new AudioContext();
    buildDrone(sound);
    sound.started = true;
    if (sound.context.state === 'suspended') void sound.context.resume();
    sound.master.gain.linearRampToValueAtTime(0.9, sound.context.currentTime + 2.5);
  } catch {
    // Sound is a kindness, not a requirement: silence is fine.
  }
}

// Follow the dimming curve: fade the master gain smoothly, never in a jump.
export function setQuiet(sound, volume) {
  if (!sound.started || !sound.master) return;
  const target = sound.muted ? 0 : 0.9 * volume;
  sound.master.gain.setTargetAtTime(target, sound.context.currentTime, 0.8);
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  if (sound.started && sound.master) {
    const target = sound.muted ? 0 : 0.9;
    sound.master.gain.setTargetAtTime(target, sound.context.currentTime, 0.4);
  }
  return sound.muted;
}

// One soft bell when a petal settles: a sine and its fifth, fading slowly.
export function playSettleChime(sound, symbol) {
  if (!sound.started) return;
  const ctx = sound.context;
  const now = ctx.currentTime;
  const base = 392 * Math.pow(2, symbol / 12);
  for (const [freq, peak] of [[base, 0.16], [base * 1.5, 0.08]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(g);
    g.connect(sound.master);
    osc.start(now);
    osc.stop(now + 2.5);
  }
  sound.chimeCount += 1;
}

// A low wooden-soft thock when the breathing cue begins.
export function playBreathChime(sound) {
  if (!sound.started) return;
  const ctx = sound.context;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(261.63, now);
  osc.frequency.exponentialRampToValueAtTime(196, now + 1.2);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
  osc.connect(g);
  g.connect(sound.master);
  osc.start(now);
  osc.stop(now + 2.1);
}
