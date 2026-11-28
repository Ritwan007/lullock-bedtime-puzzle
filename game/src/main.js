// Lullock bootstrap: build the session state, run the frame loop, and wire
// the puzzle, dimming, sound, breathing and input together.

import { createPuzzle, progressOf, settledCount, updatePuzzle } from './puzzle.js';
import { createDimming, updateDimming, volumeLevel } from './dimming.js';
import { createSound, playBreathChime, playSettleChime, setQuiet, startSound, toggleMute } from './sound.js';
import { createBreathing, updateBreathing } from './breathing.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
const status = document.getElementById('status');
const soundButton = document.getElementById('sound-toggle');
const againButton = document.getElementById('again');

const puzzle = createPuzzle();
const dimming = createDimming();
const sound = createSound();
const breathing = createBreathing();

let time = 0;
let lastFrame = performance.now();
let breathChimePlayed = false;

function fitCanvas() {
  const rect = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * scale);
  canvas.height = Math.round(rect.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function hintFor() {
  if (puzzle.phase === 'breath') return 'All eight moons are home — breathe with the circle.';
  if (puzzle.phase === 'rest') return 'Sleep well.';
  const n = settledCount(puzzle);
  if (n === 0) return 'Drag the ring, or use ← → — slowly. Let each moon find its hollow.';
  if (n < 8) return 'Softly does it. The room dims a little with every moon that settles.';
  return '';
}

function restart() {
  const fresh = createPuzzle();
  puzzle.phase = fresh.phase;
  puzzle.angle = fresh.angle;
  puzzle.speed = 0;
  puzzle.dragging = false;
  puzzle.petals = fresh.petals;
  breathing.breath = 0;
  breathing.phase = 'in';
  breathing.phaseTime = 0;
  breathing.radius = 0.32;
  dimming.shown = 0.12;
  dimming.level = 0.12;
  breathChimePlayed = false;
  againButton.hidden = true;
}

attachInput(canvas, puzzle, {
  onFirstInteraction: () => startSound(sound),
  onToggleMute: () => {
    const muted = toggleMute(sound);
    soundButton.textContent = muted ? 'sound off' : 'sound on';
  },
  onRestart: restart,
});

soundButton.addEventListener('click', () => {
  startSound(sound);
  const muted = toggleMute(sound);
  soundButton.textContent = muted ? 'sound off' : 'sound on';
});

againButton.addEventListener('click', restart);

window.addEventListener('resize', fitCanvas);
document.addEventListener('visibilitychange', () => {
  // A hidden tab must not jump the clock when it returns.
  lastFrame = performance.now();
});
fitCanvas();
applyShotPreset(puzzle, breathing);
if (puzzle.phase === 'breath') {
  // A preset breathing shot starts with the dimming already deep.
  dimming.shown = 0.6;
  dimming.level = 0.6;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  time += dt;

  const settled = updatePuzzle(puzzle, dt);
  for (const symbol of settled) playSettleChime(sound, symbol);

  if (puzzle.phase === 'breath' || puzzle.phase === 'rest') {
    if (!breathChimePlayed) {
      playBreathChime(sound);
      breathChimePlayed = true;
    }
    updateBreathing(breathing, dt);
    if (breathing.phase === 'done' && puzzle.phase !== 'rest') {
      puzzle.phase = 'rest';
      againButton.hidden = false;
    }
  }

  updateDimming(dimming, progressOf(puzzle), dt);
  setQuiet(sound, volumeLevel(dimming));

  const rect = canvas.getBoundingClientRect();
  drawGame(ctx, rect.width, rect.height, { puzzle, dimming, breathing, time });

  const line = hintFor();
  if (hint.textContent !== line) hint.textContent = line;
  const spoken = puzzle.phase === 'puzzle'
    ? `${settledCount(puzzle)} of 8 moons home.`
    : 'Breathing cue. Breathe in, breathe out.';
  if (status.textContent !== spoken) status.textContent = spoken;

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
