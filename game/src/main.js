// SKYFERRY main loop: fixed-step update, input routing, screens, and the
// deterministic ?shot= scene mode used for the entry's screenshots.

import { createWorld } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld();
const input = createInput(canvas);
const audio = createAudio();

const BEST_KEY = 'skyferry-best-score';
try {
  world.state.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
} catch (e) {
  world.state.best = 0;
}

function saveBest() {
  if (world.state.score > world.state.best) {
    world.state.best = world.state.score;
    try {
      localStorage.setItem(BEST_KEY, String(world.state.best));
    } catch (e) {
      // Private mode: the score still shows, it just does not persist.
    }
  }
}

function startFlight() {
  world.reset();
  world.state.screen = 'play';
  world.state.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  audio.unlock();
}

function handleClicks() {
  for (const c of input.takeClicks()) {
    if (c.type === 'gear' && world.state.screen === 'play') {
      world.state.plane.gear = !world.state.plane.gear;
    }
    if (c.type === 'pause') {
      if (world.state.screen === 'play') world.state.screen = 'pause';
      else if (world.state.screen === 'pause') world.state.screen = 'play';
    }
    if (c.type === 'mute') audio.toggleMute();
    if (c.type === 'confirm' || c.type === 'click') {
      audio.unlock();
      if (world.state.screen === 'title' || world.state.screen === 'over' || world.state.screen === 'win') {
        startFlight();
      } else if (world.state.screen === 'pause') {
        world.state.screen = 'play';
      }
    }
    if (c.type === 'contract' && world.state.screen === 'title') {
      world.state.selectedContract = Math.max(0, Math.min(5, c.n - 1));
    }
  }
}

function routeSoundEvents(events) {
  for (const e of events) {
    if (e.type === 'ring') audio.ring();
    else if (e.type === 'deliver') audio.deliver();
    else if (e.type === 'land') audio.land();
    else if (e.type === 'crash') audio.crash();
    else if (e.type === 'warn') audio.warn();
    else if (e.type === 'thunder') audio.thunder();
    else if (e.type === 'win') audio.win();
  }
}

// Deterministic screenshot mode: ?shot=menu|action|landing|storm stages one
// frame and paints it once, so the shot is the same on every machine.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(shotName, world);
  render(ctx, world.state);
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    handleClicks();
    const s = world.state;
    if (s.screen === 'play') {
      while (acc >= STEP) {
        const events = [];
        const inStorm = world.update(STEP, input, events);
        routeSoundEvents(events);
        audio.setEngine(s.plane.throttle, Math.hypot(s.plane.vx, s.plane.vy) / 520, inStorm);
        acc -= STEP;
      }
      if (s.screen === 'over' || s.screen === 'win') saveBest();
    } else {
      acc = 0;
      // The title screen still drifts: clouds, sun and the parked plane.
      s.time += dt;
      if (s.screen === 'title') {
        s.cameraX = 60 + Math.sin(s.time * 0.05) * 20;
      }
    }
    render(ctx, s);
  }
  requestAnimationFrame(frame);
}
