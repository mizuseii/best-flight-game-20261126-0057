// SKYFERRY world: flight model, terrain, fuel, damage, rings, deliveries,
// landings, storms and the six contracts. One job: the rules of the game.

import {
  WORLD_W, SEA_Y, FLIGHT, ISLANDS, RINGS, STORMS, CONTRACTS, SCORES, PLANE,
} from './config.js';
import { makeNoise1D, clamp, lerp } from './random.js';

const terrainNoise = makeNoise1D(20261126, 260);

// Terrain height (ground y) at world x: island bumps plus small noise.
// Between islands the ground is the sea floor, well below SEA_Y.
export function terrainHeight(x) {
  let h = 0;
  for (const isl of ISLANDS) {
    const mid = (isl.x0 + isl.x1) / 2;
    const half = (isl.x1 - isl.x0) / 2;
    const d = (x - mid) / half;
    if (Math.abs(d) < 1) {
      const bump = Math.cos(d * Math.PI * 0.5);
      h = Math.max(h, isl.peak * bump * bump);
    }
  }
  if (h <= 0) return SEA_Y + 40;
  return SEA_Y - h + terrainNoise(x) * 10;
}

export function islandAt(x) {
  for (const isl of ISLANDS) {
    if (x >= isl.x0 && x <= isl.x1) return isl;
  }
  return null;
}

function onRunway(x) {
  const isl = islandAt(x);
  return isl && isl.runway && x > 350 && x < 1250;
}

function onStrip(x) {
  const isl = islandAt(x);
  return isl && !isl.runway && x > isl.x0 + 60 && x < isl.x1 - 60;
}

export function createWorld() {
  const state = {
    screen: 'title', // title | play | pause | over | win
    time: 0,
    score: 0,
    best: 0,
    plane: {
      x: PLANE.startX, y: PLANE.startY,
      vx: 0, vy: 0,
      angle: 0, // nose direction, radians, 0 = east, negative = climbing
      throttle: 0.35,
      fuel: PLANE.fuel,
      hull: PLANE.hull,
      gear: false,
      speedKts: 0,
      altFt: 0,
      hdg: 90,
      vsFps: 0,
    },
    rings: RINGS.map((r) => ({ ...r, taken: false })),
    deliveries: 0,
    deliveredIslands: new Set(),
    visitedIslands: new Set(['HOME']),
    stormCrossed: new Set(),
    softLandings: 0,
    landings: 0,
    speedTime: 0,
    contractsDone: new Set(),
    wind: 8,
    windDir: 1,
    shake: 0,
    flash: 0,
    particles: [],
    floaters: [],
    messages: [],
    stormTimer: 0,
    warnTimer: 0,
    selectedContract: 0,
    gameOverReason: '',
    cameraX: 0,
    cameraY: 0,
    thunderAt: 0,
  };

  function reset() {
    state.screen = 'title';
    state.time = 0;
    state.score = 0;
    state.plane.x = PLANE.startX;
    state.plane.y = PLANE.startY;
    state.plane.vx = 0;
    state.plane.vy = 0;
    state.plane.angle = 0;
    state.plane.throttle = 0.35;
    state.plane.fuel = PLANE.fuel;
    state.plane.hull = PLANE.hull;
    state.plane.gear = false;
    state.rings = RINGS.map((r) => ({ ...r, taken: false }));
    state.deliveries = 0;
    state.deliveredIslands = new Set();
    state.visitedIslands = new Set(['HOME']);
    state.stormCrossed = new Set();
    state.softLandings = 0;
    state.landings = 0;
    state.speedTime = 0;
    state.contractsDone = new Set();
    state.particles = [];
    state.floaters = [];
    state.messages = [];
    state.shake = 0;
    state.flash = 0;
    state.gameOverReason = '';
    state.cameraX = 0;
    state.cameraY = 0;
  }

  function addScore(n, x, y, label) {
    state.score += n;
    state.floaters.push({ x, y, text: `+${n} ${label}`, life: 1.4, maxLife: 1.4 });
  }

  function announce(text) {
    state.messages.push({ text, life: 3.2 });
    if (state.messages.length > 3) state.messages.shift();
  }

  function burst(x, y, n, color, spread) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * spread;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        life: 0.7 + Math.random() * 0.6, maxLife: 1.3, size: 2 + Math.random() * 4, color,
      });
    }
  }

  function contractProgress(id) {
    switch (id) {
      case 'mail': return state.deliveries;
      case 'rings': return state.rings.filter((r) => r.taken).length;
      case 'islands': return state.visitedIslands.size;
      case 'storm': return state.stormCrossed.size;
      case 'landing': return state.softLandings;
      case 'speed': return Math.floor(state.speedTime);
      default: return 0;
    }
  }

  function checkContracts(events) {
    for (const c of CONTRACTS) {
      if (state.contractsDone.has(c.id)) continue;
      if (contractProgress(c.id) >= c.goal) {
        state.contractsDone.add(c.id);
        state.score += c.reward;
        announce(`CONTRACT COMPLETE: ${c.name} +$${c.reward}`);
        events.push({ type: 'contract' });
        burst(state.plane.x, state.plane.y, 26, '#ffd166', 160);
      }
    }
    if (state.contractsDone.size === CONTRACTS.length && state.screen === 'play') {
      state.screen = 'win';
      events.push({ type: 'win' });
    }
  }

  function update(dt, input, events) {
    state.time += dt;
    const p = state.plane;

    // Slowly varying wind, gusts that push the plane sideways.
    state.wind = 8 + Math.sin(state.time * 0.11) * 7 + Math.sin(state.time * 0.031) * 5;
    if (Math.sin(state.time * 0.05) > 0.96) state.windDir *= -1;

    // Throttle and pitch from the keys.
    if (input.is('throttleUp')) p.throttle = clamp(p.throttle + dt * 0.7, 0, 1);
    if (input.is('throttleDown')) p.throttle = clamp(p.throttle - dt * 0.7, 0, 1);
    if (input.is('pitchUp')) p.angle -= FLIGHT.pitchRate * dt * (0.55 + 0.45 * clamp(Math.hypot(p.vx, p.vy) / 260, 0, 1));
    if (input.is('pitchDown')) p.angle += FLIGHT.pitchRate * dt * (0.55 + 0.45 * clamp(Math.hypot(p.vx, p.vy) / 260, 0, 1));
    p.angle = clamp(p.angle, -1.15, 1.15);

    // Flight physics: thrust along the nose, lift, drag, gravity, stall.
    const speed = Math.hypot(p.vx, p.vy);
    const thrust = FLIGHT.thrust * p.throttle;
    p.vx += Math.cos(p.angle) * thrust * dt;
    p.vy += Math.sin(p.angle) * thrust * dt;
    p.vy -= Math.cos(p.angle) * speed * FLIGHT.lift * dt * 0.55;
    p.vy += FLIGHT.gravity * dt * (speed < FLIGHT.stallSpeed ? 1.6 : 0.85);
    const dragK = FLIGHT.drag * (input.is('brake') ? FLIGHT.brake + 1 : 1);
    p.vx -= p.vx * dragK * dt * (speed / 200 + 0.25);
    p.vy -= p.vy * dragK * dt * (speed / 200 + 0.25);
    p.vx += state.wind * state.windDir * dt * 0.35;
    // Stall: too slow and the nose drops no matter what the pilot wants.
    if (speed < FLIGHT.stallSpeed && p.fuel > 0) {
      p.angle += dt * 0.9;
      p.vy += 60 * dt;
    }
    const spd2 = Math.hypot(p.vx, p.vy);
    if (spd2 > FLIGHT.maxSpeed) {
      p.vx *= FLIGHT.maxSpeed / spd2;
      p.vy *= FLIGHT.maxSpeed / spd2;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = clamp(p.x, 60, WORLD_W - 60);
    if (p.x <= 60 || p.x >= WORLD_W - 60) p.vx *= -0.3;
    if (p.y < 40) { p.y = 40; p.vy = Math.abs(p.vy) * 0.4; }

    // HUD numbers.
    const spd = Math.hypot(p.vx, p.vy);
    p.speedKts = Math.round(spd * 0.42);
    p.altFt = Math.max(0, Math.round((SEA_Y - p.y) * 2.2));
    p.hdg = Math.round(((Math.atan2(-p.vy, p.vx) * 180) / Math.PI + 360) % 360);
    p.vsFps = Math.round(-p.vy * 2.2);

    // Fuel burns with throttle; empty tank means gliding only.
    const burn = FLIGHT.fuelBurnIdle + (FLIGHT.fuelBurn - FLIGHT.fuelBurnIdle) * p.throttle;
    p.fuel = Math.max(0, p.fuel - burn * dt);
    if (p.fuel <= 0) p.throttle = 0;
    if (p.fuel < 20 && state.warnTimer <= 0) {
      events.push({ type: 'warn' });
      state.warnTimer = 1.2;
    }
    state.warnTimer -= dt;

    // Speed trial: hold over 180 kt.
    if (p.speedKts > 180) state.speedTime += dt;

    // Rings: fly through the glowing circle.
    for (const r of state.rings) {
      if (r.taken) continue;
      const d = Math.hypot(p.x - r.x, p.y - r.y);
      if (d < r.r) {
        r.taken = true;
        addScore(SCORES.ring, r.x, r.y, 'RING');
        burst(r.x, r.y, 18, '#ffd166', 120);
        events.push({ type: 'ring' });
        announce(`Ring ${state.rings.filter((x) => x.taken).length}/14`);
      }
    }

    // Mail beacons: deliver by flying low (under 90 ft) and slow (under 90 kt)
    // over an island beacon that still needs its parcel.
    for (const isl of ISLANDS) {
      if (!isl.beacon || state.deliveredIslands.has(isl.name)) continue;
      if (Math.abs(p.x - isl.beacon) < 90 && p.altFt < 95 && p.speedKts < 95) {
        state.deliveredIslands.add(isl.name);
        state.deliveries += 1;
        addScore(SCORES.delivery, isl.beacon, p.y, 'DELIVERED');
        burst(isl.beacon, p.y, 20, '#7ddc8a', 130);
        events.push({ type: 'deliver' });
        announce(`Parcel delivered to ${isl.name} +$${SCORES.delivery}`);
      }
    }

    // Storms: drift, shake the plane, chip the hull, count crossings.
    let inStorm = false;
    for (const s of STORMS) {
      s.x += s.drift * dt;
      if (s.x < 300) { s.x = 300; s.drift = Math.abs(s.drift); }
      if (s.x > WORLD_W - 300) { s.x = WORLD_W - 300; s.drift = -Math.abs(s.drift); }
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < s.r) {
        inStorm = true;
        p.vx += (Math.random() - 0.5) * 260 * dt;
        p.vy += (Math.random() - 0.5) * 260 * dt;
        p.hull = Math.max(0, p.hull - 1.6 * dt);
        state.shake = Math.max(state.shake, 5);
        state.stormTimer += dt;
        if (state.stormTimer > 2.5 && !state.stormCrossed.has(s.x)) {
          state.stormCrossed.add(s.x);
          addScore(SCORES.stormCross, p.x, p.y, 'STORM');
          events.push({ type: 'storm' });
          announce('Storm crossed! +200');
        }
        if (Math.random() < dt * 0.5) {
          state.flash = 0.25;
          events.push({ type: 'thunder' });
        }
      }
    }
    if (!inStorm) state.stormTimer = 0;

    // Terrain: landing or crashing.
    const ground = terrainHeight(p.x);
    const isl = islandAt(p.x);
    const landingZone = onRunway(p.x) || onStrip(p.x);
    if (p.y + PLANE.radius >= ground) {
      const vertical = Math.abs(p.vy);
      const horizontal = Math.abs(p.vx);
      if (landingZone && vertical < 150 && horizontal < 260 && p.altFt < 60) {
        // A landing: settle on the ground, refuel, repair, count it.
        p.y = ground - PLANE.radius;
        p.vy = 0;
        p.vx *= (1 - 2.2 * dt);
        p.angle = lerp(p.angle, 0, dt * 4);
        const wasFlying = state.landings === 0 || state.plane.fuel < 99;
        if (wasFlying && horizontal > 30) {
          state.landings += 1;
          const soft = p.gear && vertical < 70;
          if (soft) {
            state.softLandings += 1;
            addScore(SCORES.softLanding, p.x, p.y - 40, 'SOFT LANDING');
            announce('Soft landing! Fuel + hull restored');
          } else {
            addScore(SCORES.hardLanding, p.x, p.y - 40, 'LANDED');
            p.hull = Math.max(0, p.hull - 6);
            announce('Hard landing — hull -6%');
          }
          if (isl && !state.visitedIslands.has(isl.name)) {
            state.visitedIslands.add(isl.name);
            addScore(SCORES.islandFirst, p.x, p.y - 70, isl.name);
            announce(`First landing on ${isl.name} +50`);
          }
          events.push({ type: 'land' });
        }
        p.fuel = Math.min(100, p.fuel + 45 * dt);
        p.hull = Math.min(100, p.hull + 12 * dt);
      } else {
        // A crash: hull damage, bounce back into the air, shake.
        const impact = Math.hypot(p.vx, p.vy);
        const dmg = clamp(impact * 0.09, 8, 45);
        p.hull = Math.max(0, p.hull - dmg);
        p.y = ground - PLANE.radius;
        p.vy = -Math.abs(p.vy) * 0.35 - 40;
        p.vx *= 0.4;
        state.shake = 10;
        burst(p.x, p.y + 10, 22, '#ff6b4a', 180);
        events.push({ type: 'crash' });
        announce(`Terrain strike! Hull -${Math.round(dmg)}%`);
      }
    }

    // Sea ditching is a crash too.
    if (p.y > SEA_Y + 20 && !landingZone) {
      p.hull = Math.max(0, p.hull - 30);
      p.y = SEA_Y - 10;
      p.vy = -120;
      state.shake = 10;
      events.push({ type: 'crash' });
      announce('Ditched in the sea! Hull -30%');
    }

    // Hull zero: the flight is over.
    if (p.hull <= 0 && state.screen === 'play') {
      state.screen = 'over';
      state.gameOverReason = 'Airframe lost — the ferry went down over the chain.';
      events.push({ type: 'over' });
    }

    checkContracts(events);

    // Particles and floaters age.
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const m of state.messages) m.life -= dt;
    state.messages = state.messages.filter((m) => m.life > 0);
    state.shake = Math.max(0, state.shake - dt * 22);
    state.flash = Math.max(0, state.flash - dt);

    // Camera follows with look-ahead, clamped to the world.
    const targetX = clamp(p.x + p.vx * 0.35 - 640, 0, WORLD_W - 1280);
    const targetY = clamp(p.y - 400, -40, 120);
    state.cameraX = lerp(state.cameraX, targetX, 1 - Math.pow(0.001, dt));
    state.cameraY = lerp(state.cameraY, targetY, 1 - Math.pow(0.001, dt));

    return inStorm;
  }

  return { state, reset, update, contractProgress, terrainHeight, islandAt };
}
