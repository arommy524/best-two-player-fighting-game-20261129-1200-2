// Ember Clash — bootstrap.
// Wires the canvas, the keyboard and the game loop together, runs the match
// at a fixed 60 steps a second, and honours `?shot=` for staged shots.
// Exposes the live game on `window.__game` for the playtest, and sets
// `window.__shotReady` once a staged scene has been drawn.

import { CONTROLS, META_KEYS, VIEW } from './config.js';
import { FighterInput, Keyboard } from './input.js';
import { SoundBank } from './audio.js';
import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const sounds = new SoundBank();
const keyboard = new Keyboard();
keyboard.attach(window);
const inputP1 = new FighterInput(keyboard, CONTROLS.p1);
const inputP2 = new FighterInput(keyboard, CONTROLS.p2);

const game = new Game(sounds);
window.__game = game;
window.__shotReady = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let shotApplied = false;
if (shotName) {
  shotApplied = applyShot(game, shotName);
}

window.addEventListener('keydown', () => sounds.unlock(), { once: true });
window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });

// Fixed-step loop: logic always runs at 60 Hz, rendering follows the display.
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(100, now - last);
  last = now;
  acc += elapsed;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    acc -= STEP;
    guard++;
    game.handleMeta(keyboard);
    game.update(inputP1, inputP2);
    keyboard.endFrame();
  }
  if (guard === 5) acc = 0;
  game.draw(ctx);
  if (shotApplied && !window.__shotReady) {
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);
