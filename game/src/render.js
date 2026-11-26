// SKYFERRY render: golden-hour sky, the Merpati chain, the ferry plane,
// glowing rings, storms, and a lit glass-cockpit instrument panel.
// One job: everything the player sees, drawn on one canvas.

import { WORLD_W, SEA_Y, ISLANDS, STORMS, CONTRACTS, PLANE } from './config.js';
import { terrainHeight, islandAt } from './world.js';
import { clamp, lerp } from './random.js';

const SKY_TOP = '#2b4a7a';
const SKY_MID = '#e8865a';
const SKY_LOW = '#f7c873';
const SEA_DEEP = '#14486b';
const SEA_LITE = '#2f7ea8';

function skyGradient(ctx, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.45, SKY_MID);
  g.addColorStop(0.75, SKY_LOW);
  g.addColorStop(1, '#f9d98c');
  return g;
}

function drawSun(ctx, cx, cy) {
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
  g.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  g.addColorStop(0.25, 'rgba(255, 196, 110, 0.55)');
  g.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - 140, cy - 140, 280, 280);
  ctx.fillStyle = '#ffedbe';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, s, alpha) {
  ctx.fillStyle = `rgba(255, 244, 224, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, 70 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * s, y + 6 * s, 44 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 44 * s, y + 6 * s, 48 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTerrain(ctx, camX, camY, time) {
  const x0 = Math.max(0, Math.floor(camX) - 40);
  const x1 = Math.min(WORLD_W, camX + 1320);
  // Sea.
  const seaTop = SEA_Y - camY;
  const sg = ctx.createLinearGradient(0, seaTop, 0, 720);
  sg.addColorStop(0, SEA_LITE);
  sg.addColorStop(1, SEA_DEEP);
  ctx.fillStyle = sg;
  ctx.fillRect(0, seaTop, 1280, 720 - seaTop);
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255, 220, 140, 0.28)';
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 173 + time * 12) % 1400) - 60;
    const gy = seaTop + 12 + ((i * 47) % 130);
    ctx.fillRect(gx, gy, 26 + (i % 3) * 12, 2);
  }
  // Islands, west to east, as smooth filled silhouettes.
  for (const isl of ISLANDS) {
    const ix0 = Math.max(isl.x0 - 40, x0);
    const ix1 = Math.min(isl.x1 + 40, x1);
    if (ix1 < camX || ix0 > camX + 1280) continue;
    ctx.fillStyle = isl.color;
    ctx.beginPath();
    ctx.moveTo(ix0 - camX, SEA_Y - camY + 4);
    for (let x = ix0; x <= ix1; x += 6) ctx.lineTo(x - camX, terrainHeight(x) - camY);
    ctx.lineTo(ix1 - camX, SEA_Y - camY + 4);
    ctx.closePath();
    ctx.fill();
    // Rocky band on the high ground, following the surface, one per segment.
    let segStart = null;
    const cap = (a, b) => {
      ctx.fillStyle = '#4c5a43';
      ctx.beginPath();
      ctx.moveTo(a - camX, terrainHeight(a) - camY);
      for (let x = a; x <= b; x += 6) ctx.lineTo(x - camX, terrainHeight(x) - camY);
      for (let x = b; x >= a; x -= 6) ctx.lineTo(x - camX, terrainHeight(x) + 64 - camY);
      ctx.closePath();
      ctx.fill();
    };
    for (let x = ix0; x <= ix1; x += 6) {
      const high = terrainHeight(x) < SEA_Y - 170;
      if (high && segStart === null) segStart = x;
      if (!high && segStart !== null) { cap(segStart, x); segStart = null; }
    }
    if (segStart !== null) cap(segStart, ix1);
  }
  // Sand rim.
  ctx.fillStyle = '#e8cf96';
  for (let x = x0; x <= x1; x += 8) {
    const gy = terrainHeight(x) - camY;
    const sea = SEA_Y - camY;
    if (gy < sea - 2 && gy > sea - 26) ctx.fillRect(x - camX, sea - 4, 9, 4);
  }
  // Palms and houses on the low ground.
  for (const isl of ISLANDS) {
    for (let k = 0; k < 5; k++) {
      const px = isl.x0 + 120 + k * ((isl.x1 - isl.x0 - 240) / 4);
      const py = terrainHeight(px) - camY;
      if (py > SEA_Y - camY - 8) continue;
      drawPalm(ctx, px - camX, py);
      if (k % 2 === 0) drawHouse(ctx, px - camX + 34, py);
    }
  }
  drawLighthouse(ctx, 1180 - camX, terrainHeight(1180) - camY, time);
}

function drawPalm(ctx, x, y) {
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 4, y - 16, x + 9, y - 26);
  ctx.stroke();
  ctx.strokeStyle = '#2f7a3d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.15 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 26);
    ctx.quadraticCurveTo(x + 9 + Math.cos(a) * 16, y - 26 + Math.sin(a) * 10, x + 9 + Math.cos(a) * 24, y - 26 + Math.sin(a) * 18);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.arc(x + 7, y - 24, 3, 0, Math.PI * 2);
  ctx.arc(x + 12, y - 22, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, x, y) {
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(x - 10, y - 14, 20, 14);
  ctx.fillStyle = '#c65a3c';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 14);
  ctx.lineTo(x, y - 24);
  ctx.lineTo(x + 12, y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b3a55';
  ctx.fillRect(x - 3, y - 9, 6, 9);
}

function drawLighthouse(ctx, x, y, time) {
  ctx.fillStyle = '#f3ede0';
  ctx.fillRect(x - 7, y - 52, 14, 52);
  ctx.fillStyle = '#d64545';
  ctx.fillRect(x - 7, y - 40, 14, 8);
  ctx.fillRect(x - 7, y - 20, 14, 8);
  ctx.fillStyle = '#2b3a55';
  ctx.fillRect(x - 6, y - 62, 12, 10);
  const beam = 0.6 + 0.4 * Math.sin(time * 1.4);
  ctx.fillStyle = `rgba(255, 240, 170, ${0.16 * beam})`;
  ctx.beginPath();
  ctx.moveTo(x, y - 56);
  ctx.lineTo(x + 170, y - 96);
  ctx.lineTo(x + 170, y - 34);
  ctx.closePath();
  ctx.fill();
}

function drawRunway(ctx, camX, camY) {
  const x0 = 350 - camX;
  const x1 = 1250 - camX;
  const y = terrainHeight(800) - camY + 2;
  ctx.fillStyle = '#3a3f47';
  ctx.fillRect(x0, y - 6, x1 - x0, 10);
  ctx.fillStyle = '#f3ede0';
  for (let x = x0 + 20; x < x1 - 20; x += 70) ctx.fillRect(x, y - 2, 34, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x0 - 4, y - 8, 6, 14);
  ctx.fillRect(x1 - 2, y - 8, 6, 14);
  ctx.fillStyle = '#f3ede0';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText('HOME 09', x0 + 14, y - 16);
}

function drawRings(ctx, state) {
  for (const r of state.rings) {
    const x = r.x - state.cameraX;
    const y = r.y - state.cameraY;
    if (x < -80 || x > 1360) continue;
    if (r.taken) {
      ctx.strokeStyle = 'rgba(125, 220, 138, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    const pulse = 1 + 0.08 * Math.sin(state.time * 3 + r.x);
    const g = ctx.createRadialGradient(x, y, r.r * 0.4, x, y, r.r * 1.5);
    g.addColorStop(0, 'rgba(255, 209, 102, 0)');
    g.addColorStop(0.8, 'rgba(255, 209, 102, 0.35)');
    g.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r.r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, r.r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, (r.r - 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStorms(ctx, state) {
  for (const s of STORMS) {
    const x = s.x - state.cameraX;
    const y = s.y - state.cameraY;
    if (x < -s.r - 100 || x > 1280 + s.r + 100) continue;
    ctx.fillStyle = 'rgba(30, 34, 54, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, s.r, s.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(52, 58, 86, 0.8)';
    ctx.beginPath();
    ctx.ellipse(x - s.r * 0.4, y - 18, s.r * 0.5, s.r * 0.3, 0, 0, Math.PI * 2);
    ctx.ellipse(x + s.r * 0.35, y - 24, s.r * 0.55, s.r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rain streaks under the cell.
    ctx.strokeStyle = 'rgba(180, 210, 240, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const rx = x - s.r + ((i * 53 + state.time * 260) % (s.r * 2));
      const ry = y + 20 + ((i * 97) % (s.r * 0.9));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb3c1';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText('STORM', x - 24, y - s.r * 0.55 - 8);
  }
}

function drawBeacons(ctx, state) {
  for (const isl of ISLANDS) {
    if (!isl.beacon) continue;
    const x = isl.beacon - state.cameraX;
    const y = terrainHeight(isl.beacon) - state.cameraY;
    if (x < -40 || x > 1320) continue;
    const done = state.deliveredIslands.has(isl.name);
    const bob = Math.sin(state.time * 2.4) * 4;
    ctx.fillStyle = done ? '#7ddc8a' : '#ff8fa3';
    ctx.beginPath();
    ctx.arc(x, y - 34 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = done ? 'rgba(125, 220, 138, 0.5)' : 'rgba(255, 143, 163, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 34 + bob, 13 + bob, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2b3a55';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillText(done ? `✓ ${isl.name}` : `MAIL ${isl.name}`, x - 30, y - 52 + bob);
  }
}

function drawPlane(ctx, state) {
  const p = state.plane;
  const x = p.x - state.cameraX;
  const y = p.y - state.cameraY;
  const blink = Math.sin(state.time * 6) > 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle);
  ctx.scale(1.35, 1.35);
  // Tail.
  ctx.fillStyle = '#c65a3c';
  ctx.beginPath();
  ctx.moveTo(-26, -4);
  ctx.lineTo(-38, -20);
  ctx.lineTo(-30, -20);
  ctx.lineTo(-20, -6);
  ctx.closePath();
  ctx.fill();
  // Fuselage.
  const fg = ctx.createLinearGradient(0, -12, 0, 12);
  fg.addColorStop(0, '#fff6e0');
  fg.addColorStop(0.55, '#f7c873');
  fg.addColorStop(1, '#d98a3c');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly stripe and registration.
  ctx.fillStyle = '#2b6cb0';
  ctx.fillRect(-30, 4, 58, 4);
  ctx.fillStyle = '#2b3a55';
  ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
  ctx.fillText('PK-SKY', -14, 2);
  // Cockpit canopy.
  ctx.fillStyle = '#bfe3f2';
  ctx.beginPath();
  ctx.ellipse(12, -8, 12, 7, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b3a55';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Wing.
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(10, 26);
  ctx.lineTo(18, 24);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();
  // Landing gear.
  if (p.gear) {
    ctx.strokeStyle = '#2b3a55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-12, 18);
    ctx.moveTo(16, 8);
    ctx.lineTo(16, 18);
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-12, 20, 4, 0, Math.PI * 2);
    ctx.arc(16, 20, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Propeller disc and blades.
  const propA = state.time * 22;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.ellipse(38, 0, 4, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a3f47';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38, -20 * Math.abs(Math.sin(propA)));
  ctx.lineTo(38, 20 * Math.abs(Math.sin(propA)));
  ctx.stroke();
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath();
  ctx.arc(36, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  // Nav lights.
  if (blink) {
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(-34, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4dff88';
    ctx.beginPath();
    ctx.arc(30, 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Engine exhaust puffs.
  if (p.throttle > 0.5 && Math.random() < 0.4) {
    state.particles.push({
      x: p.x - Math.cos(p.angle) * 36, y: p.y - Math.sin(p.angle) * 36 + 4,
      vx: -p.vx * 0.1, vy: 12, life: 0.5, maxLife: 0.5, size: 3, color: 'rgba(220, 220, 220, 0.7)',
    });
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - state.cameraX, pt.y - state.cameraY, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(f.text, f.x - state.cameraX, f.y - state.cameraY);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD and instruments ----

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(10, 18, 32, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + 6, y + h - 6);
}

function drawHud(ctx, state) {
  const p = state.plane;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(10, 18, 32, 0.66)';
  ctx.fillRect(0, 0, 1280, 44);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('SKYFERRY', 16, 29);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Island Air Mail', 128, 28);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  const hud = `ALT ${p.altFt} ft   SPD ${p.speedKts} kt   HDG ${String(p.hdg).padStart(3, '0')}°   VS ${p.vsFps >= 0 ? '+' : ''}${p.vsFps} ft/s`;
  ctx.fillText(hud, 330, 29);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`SCORE ${state.score}`, 1010, 29);
  ctx.fillStyle = '#9fb4d0';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText(`BEST ${state.best}`, 1140, 28);
  // Wind + gear + throttle under the top bar.
  ctx.fillStyle = 'rgba(10, 18, 32, 0.55)';
  ctx.fillRect(16, 52, 300, 26);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText(`WIND ${Math.round(state.wind)} kt ${state.windDir > 0 ? '→' : '←'}`, 26, 70);
  ctx.fillText(`GEAR ${p.gear ? 'DOWN ✓' : 'UP'}`, 150, 70);
  ctx.fillText(`THR ${Math.round(p.throttle * 100)}%`, 262, 70);
  // Fuel and hull bars, right side.
  bar(ctx, 1000, 52, 130, 20, p.fuel / 100, p.fuel < 20 ? '#ff5a4d' : '#ffb020', `FUEL ${Math.round(p.fuel)}%`);
  bar(ctx, 1140, 52, 124, 20, p.hull / 100, p.hull < 30 ? '#ff5a4d' : '#7ddc8a', `HULL ${Math.round(p.hull)}%`);
  // Contract strip, left side.
  ctx.fillStyle = 'rgba(10, 18, 32, 0.55)';
  ctx.fillRect(16, 86, 240, 24 + CONTRACTS.length * 18);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('CONTRACTS  (1–6 to track)', 26, 103);
  ctx.font = '12px "Trebuchet MS", sans-serif';
  CONTRACTS.forEach((c, i) => {
    const done = state.contractsDone.has(c.id);
    const prog = worldProgress(state, c.id);
    ctx.fillStyle = done ? '#7ddc8a' : i === state.selectedContract ? '#ffe9a8' : '#cfe0f2';
    ctx.fillText(`${done ? '✓' : '·'} ${c.name}  ${prog}/${c.goal}  $${c.reward}`, 26, 121 + i * 18);
  });
  // Messages centre.
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    ctx.globalAlpha = clamp(m.life, 0, 1);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText(m.text, 640, 110 + i * 26);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // Low fuel warning.
  if (p.fuel < 20 && state.screen === 'play') {
    ctx.fillStyle = Math.sin(state.time * 8) > 0 ? '#ff5a4d' : '#ffd166';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LOW FUEL — land on a strip to refuel', 640, 160);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function worldProgress(state, id) {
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

function drawInstruments(ctx, state) {
  const p = state.plane;
  const y0 = 596;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 14, 26, 0.82)';
  ctx.fillRect(0, y0, 1280, 124);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.strokeRect(0.5, y0 + 0.5, 1280, 124);
  // Attitude indicator (artificial horizon).
  const ax = 90, ay = y0 + 62, ar = 48;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#3f7ec2';
  ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-p.angle * 0.9);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-ar, 0, ar * 2, ar);
  ctx.fillStyle = '#f3ede0';
  ctx.fillRect(-ar, -1, ar * 2, 2);
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#eaf2fb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(ax - 14, ay);
  ctx.lineTo(ax + 14, ay);
  ctx.lineTo(ax, ay + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb4d0';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('ATTITUDE', ax - 28, y0 + 118);
  // Airspeed + altitude tapes.
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`AIRSPEED ${p.speedKts} kt`, 170, y0 + 34);
  ctx.fillText(`ALTITUDE ${p.altFt} ft`, 170, y0 + 62);
  ctx.fillText(`VERT SPEED ${p.vsFps >= 0 ? '+' : ''}${p.vsFps} ft/s`, 170, y0 + 90);
  ctx.fillStyle = p.speedKts > 180 ? '#7ddc8a' : '#9fb4d0';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText(p.speedKts > 180 ? '● SPEED TRIAL RUNNING' : '○ speed trial needs 180 kt', 170, y0 + 112);
  // Compass tape.
  const cx = 640, cy = y0 + 62;
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(cx - 220, cy - 26, 440, 52);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.strokeRect(cx - 220.5, cy - 26.5, 440, 52);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  for (let d = -90; d <= 90; d += 15) {
    const hdg = ((p.hdg + d) % 360 + 360) % 360;
    const x = cx + d * 2.1;
    ctx.fillRect(x, cy - 10, 1, d % 45 === 0 ? 16 : 9);
    if (d % 45 === 0) ctx.fillText(String(hdg).padStart(3, '0'), x - 12, cy - 16);
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx - 6, cy - 36);
  ctx.lineTo(cx + 6, cy - 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb4d0';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('HEADING', cx - 26, y0 + 118);
  // Throttle lever.
  const tx = 940;
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(tx, y0 + 16, 26, 88);
  ctx.fillStyle = '#2f7ea8';
  ctx.fillRect(tx + 2, y0 + 102 - p.throttle * 84, 22, p.throttle * 84);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('THR', tx - 2, y0 + 118);
  // Fuel + hull repeat in the panel, with lamps.
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`FUEL ${Math.round(p.fuel)}%`, 1000, y0 + 34);
  ctx.fillText(`HULL ${Math.round(p.hull)}%`, 1000, y0 + 62);
  ctx.fillText(`RINGS ${state.rings.filter((r) => r.taken).length}/14`, 1000, y0 + 90);
  const lamp = (x, on, color) => {
    ctx.fillStyle = on ? color : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(x, y0 + 110, 6, 0, Math.PI * 2);
    ctx.fill();
  };
  lamp(1010, p.gear, '#7ddc8a');
  lamp(1030, p.fuel < 20, '#ff5a4d');
  lamp(1050, p.hull < 30, '#ff5a4d');
  ctx.fillStyle = '#9fb4d0';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('GEAR  FUEL  HULL', 1064, y0 + 114);
  ctx.restore();
}

// ---- Screens ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawTitle(ctx, state) {
  panel(ctx, 240, 90, 800, 480);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKYFERRY', 640, 168);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Island Air Mail — 7 islands, 14 rings, 6 contracts, 3 storms, 1 runway', 640, 204);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfe0f2';
  ctx.fillText('Fly the old mail ferry across the Merpati chain at golden hour.', 640, 236);
  ctx.fillText('Deliver parcels, thread the rings, land soft — and mind the storms.', 640, 260);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CONTRACTS — finish all six to win the day:', 290, 300);
  ctx.font = '14px "Trebuchet MS", sans-serif';
  CONTRACTS.forEach((c, i) => {
    ctx.fillStyle = '#eaf2fb';
    ctx.fillText(`${i + 1}. ${c.name} — ${c.desc}  ($${c.reward})`, 290, 324 + i * 22);
  });
  ctx.fillStyle = '#9fb4d0';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText('W/S throttle · ←/→ pitch · G gear · Space brake · P pause · M mute', 290, 470);
  ctx.fillText('Land on the HOME runway or a grass strip to refuel and repair.', 290, 492);
  ctx.fillText('Fly low and slow over a pink MAIL beacon to deliver. Rings pay 100.', 290, 514);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.best > 0 ? `Press ENTER or click to fly — best score ${state.best}` : 'Press ENTER or click to fly', 640, 552);
  ctx.textAlign = 'left';
}

function drawPause(ctx, state) {
  panel(ctx, 440, 250, 400, 150);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 310);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText('P or click to resume · M mute', 640, 350);
  ctx.textAlign = 'left';
}

function drawOver(ctx, state) {
  panel(ctx, 340, 180, 600, 300);
  ctx.fillStyle = '#ff8fa3';
  ctx.font = 'bold 36px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLIGHT OVER', 640, 250);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText(state.gameOverReason, 640, 292);
  ctx.fillText(`Score ${state.score} · Rings ${state.rings.filter((r) => r.taken).length}/14 · Deliveries ${state.deliveries}`, 640, 322);
  ctx.fillText(`Contracts ${state.contractsDone.size}/6 · Best ${state.best}`, 640, 352);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('Press ENTER or click to fly again', 640, 410);
  ctx.textAlign = 'left';
}

function drawWin(ctx, state) {
  panel(ctx, 340, 160, 600, 340);
  ctx.fillStyle = '#7ddc8a';
  ctx.font = 'bold 36px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MASTER PILOT!', 640, 230);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('All six contracts complete — every island served, every ring flown.', 640, 272);
  ctx.fillText(`Final score ${state.score} · Best ${state.best}`, 640, 302);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('Press ENTER or click to fly another day', 640, 420);
  ctx.textAlign = 'left';
}

export function render(ctx, state) {
  const camX = state.cameraX + (state.shake ? (Math.random() - 0.5) * state.shake : 0);
  const camY = state.cameraY + (state.shake ? (Math.random() - 0.5) * state.shake : 0);
  ctx.fillStyle = skyGradient(ctx, 720);
  ctx.fillRect(0, 0, 1280, 720);
  drawSun(ctx, 1100 - camX * 0.08, 130 - camY * 0.05);
  // Far clouds, parallax.
  drawCloud(ctx, 300 - camX * 0.2, 90, 1.2, 0.8);
  drawCloud(ctx, 800 - camX * 0.2, 150, 1.0, 0.7);
  drawCloud(ctx, 1200 - camX * 0.2, 70, 1.4, 0.8);
  drawCloud(ctx, 200 - camX * 0.35, 210, 0.8, 0.6);
  drawCloud(ctx, 950 - camX * 0.35, 240, 0.9, 0.6);
  drawTerrain(ctx, camX, camY, state.time);
  drawRunway(ctx, camX, camY);
  drawBeacons(ctx, state);
  drawRings(ctx, state);
  drawStorms(ctx, state);
  drawPlane(ctx, state);
  drawParticles(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 240, ${state.flash * 1.6})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (state.screen === 'play' || state.screen === 'pause') {
    drawHud(ctx, state);
    drawInstruments(ctx, state);
  }
  if (state.screen === 'title') {
    drawHud(ctx, state);
    drawInstruments(ctx, state);
    drawTitle(ctx, state);
  }
  if (state.screen === 'pause') drawPause(ctx, state);
  if (state.screen === 'over') {
    drawHud(ctx, state);
    drawInstruments(ctx, state);
    drawOver(ctx, state);
  }
  if (state.screen === 'win') {
    drawHud(ctx, state);
    drawInstruments(ctx, state);
    drawWin(ctx, state);
  }
}
