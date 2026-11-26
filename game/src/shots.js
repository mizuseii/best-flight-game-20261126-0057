// Deterministic screenshot scenes: each one stages a real game state (the
// same state the loop would reach) and returns it ready to paint.
// ?shot=menu|action|landing|storm with &seed=N replays the same frame.

import { ISLANDS, RINGS } from './config.js';

function setPlane(state, x, y, angle, vx, vy, throttle, fuel, hull, gear) {
  const p = state.plane;
  p.x = x; p.y = y; p.angle = angle; p.vx = vx; p.vy = vy;
  p.throttle = throttle; p.fuel = fuel; p.hull = hull; p.gear = gear;
  p.speedKts = Math.round(Math.hypot(vx, vy) * 0.42);
  p.altFt = Math.max(0, Math.round((560 - y) * 2.2));
  p.hdg = Math.round(((Math.atan2(-vy, vx) * 180) / Math.PI + 360) % 360);
  p.vsFps = Math.round(-vy * 2.2);
}

function frameCamera(state) {
  const p = state.plane;
  state.cameraX = Math.max(0, Math.min(12000 - 1280, p.x + p.vx * 0.35 - 640));
  state.cameraY = Math.max(-40, Math.min(120, p.y - 400));
}

export function stageShot(name, world) {
  const s = world.state;
  s.messages = [];
  s.particles = [];
  s.floaters = [];
  s.shake = 0;
  s.flash = 0;
  s.rings = RINGS.map((r) => ({ ...r, taken: false }));

  if (name === 'menu') {
    s.screen = 'title';
    s.time = 12;
    s.score = 0;
    s.best = 2480;
    setPlane(s, 700, 430, 0, 0, 0, 0.35, 100, 100, false);
    s.cameraX = 60;
    s.cameraY = 30;
    s.rings[0].taken = false;
    return;
  }

  if (name === 'action') {
    s.screen = 'play';
    s.time = 47;
    s.score = 1250;
    s.best = 2480;
    s.deliveries = 1;
    s.deliveredIslands = new Set(['KELAPA']);
    s.visitedIslands = new Set(['HOME', 'KELAPA']);
    s.rings[0].taken = true;
    s.rings[1].taken = true;
    s.rings[2].taken = false;
    setPlane(s, 2050, 210, -0.18, 320, -55, 0.82, 62, 88, false);
    frameCamera(s);
    s.particles = [
      { x: 2280, y: 150, vx: 10, vy: -20, life: 0.9, maxLife: 1.3, size: 4, color: '#ffd166' },
      { x: 2310, y: 170, vx: -8, vy: -26, life: 0.7, maxLife: 1.3, size: 3, color: '#ffe9a8' },
      { x: 2260, y: 130, vx: 14, vy: -14, life: 1.0, maxLife: 1.3, size: 5, color: '#ffd166' },
    ];
    s.floaters = [{ x: 1700, y: 190, text: '+100 RING', life: 1.1, maxLife: 1.4 }];
    s.messages = [{ text: 'Ring 2/14 — next ring ahead', life: 3.0 }];
    return;
  }

  if (name === 'landing') {
    s.screen = 'play';
    s.time = 132;
    s.score = 2140;
    s.best = 2480;
    s.deliveries = 2;
    s.deliveredIslands = new Set(['KELAPA', 'BATU']);
    s.visitedIslands = new Set(['HOME', 'KELAPA', 'BATU', 'SEROJA']);
    s.softLandings = 1;
    s.landings = 3;
    s.rings.forEach((r, i) => { r.taken = i < 7; });
    setPlane(s, 320, 470, -0.05, 150, 10, 0.28, 34, 94, true);
    frameCamera(s);
    s.messages = [{ text: 'Final approach — HOME 09, gear down', life: 3.0 }];
    return;
  }

  if (name === 'storm') {
    s.screen = 'play';
    s.time = 96;
    s.score = 1890;
    s.best = 2480;
    s.deliveries = 1;
    s.deliveredIslands = new Set(['KELAPA']);
    s.visitedIslands = new Set(['HOME', 'KELAPA', 'BATU']);
    s.stormCrossed = new Set([4200]);
    s.rings.forEach((r, i) => { r.taken = i < 4; });
    setPlane(s, 4150, 190, -0.1, 300, -30, 0.9, 48, 71, false);
    frameCamera(s);
    s.flash = 0.18;
    s.shake = 3;
    s.particles = [
      { x: 4100, y: 170, vx: 20, vy: 30, life: 0.8, maxLife: 1.2, size: 4, color: '#b4d2f0' },
      { x: 4200, y: 200, vx: -14, vy: 40, life: 0.9, maxLife: 1.2, size: 3, color: '#b4d2f0' },
      { x: 4300, y: 160, vx: 10, vy: 26, life: 0.7, maxLife: 1.2, size: 5, color: '#ffd166' },
    ];
    s.messages = [{ text: 'Storm Rescue — hold her steady through the cell', life: 3.0 }];
    return;
  }

  // Unknown shot name: fall back to the action scene.
  stageShot('action', world);
}
