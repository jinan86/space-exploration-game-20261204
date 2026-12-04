// main.js — boots Vela Drift: canvas setup, fixed-timestep loop, demo scenes.
// ?demo=cover|orbit|scan|discovery starts a scripted mid-mission scene for
// screenshots; without it the game opens on its title screen.
import { createGameState, setupDemoScene, runFrame } from './game.js';
import { createInput, bindInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
bindInput(input, canvas);

const state = createGameState();
const params = new URLSearchParams(window.location.search);
const demoScene = params.get('demo');
if (demoScene) {
  setupDemoScene(state, demoScene);
  // Drive the scripted scene to its frozen frame synchronously, so the
  // finished frame exists on the very first paint (headless screenshots
  // must never catch the game before its first frame).
  const STEP_NOW = 1 / 60;
  for (let i = 0; i < 160; i++) runFrame(state, input, ctx, STEP_NOW);
}

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    runFrame(state, input, ctx, STEP);
    accumulator -= STEP;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__velaDrift = { state, input };
