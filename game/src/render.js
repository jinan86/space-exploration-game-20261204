// render.js — draws every frame of Vela Drift on one canvas: the starfield,
// the star and its planets, the ship with its thrust flame, the HUD with
// resources and mission clock, the discovery log and the minimap.
import { planetPosition, SYSTEM_RADIUS } from './world.js';
import { formatMissionClock, recentLogEntries } from './log.js';
import { shipSpeed } from './ship.js';

const VIEW_W = 1280;
const VIEW_H = 800;

function drawBackground(ctx, camera, world, missionTime) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#050914');
  grad.addColorStop(0.55, '#0a1230');
  grad.addColorStop(1, '#120a24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const star of world.stars) {
    const sx = star.x - camera.x;
    const sy = star.y - camera.y;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const twinkle = 0.7 + 0.3 * Math.sin(missionTime * 2 + star.twinkle);
    ctx.globalAlpha = star.brightness * twinkle;
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawOrbitRings(ctx, camera, world) {
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.14)';
  ctx.lineWidth = 1;
  for (const planet of world.planets) {
    ctx.beginPath();
    ctx.arc(-camera.x, -camera.y, planet.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStar(ctx, camera, world, missionTime) {
  const sx = world.star.x - camera.x;
  const sy = world.star.y - camera.y;
  const pulse = 1 + 0.03 * Math.sin(missionTime * 1.5);
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, world.star.radius * 2.2 * pulse);
  glow.addColorStop(0, 'rgba(255, 210, 122, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 157, 69, 0.28)');
  glow.addColorStop(1, 'rgba(255, 157, 69, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, world.star.radius * 2.2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = world.star.color;
  ctx.beginPath();
  ctx.arc(sx, sy, world.star.radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(sx - 18, sy - 14, world.star.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  drawLabel(ctx, sx, sy - world.star.radius - 14, 'VELA PRIME', '#ffd27a');
}

function drawLabel(ctx, x, y, text, color) {
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = color || '#cfe0ff';
  ctx.fillText(text, x, y);
}

function drawPlanet(ctx, camera, planet, missionTime) {
  const pos = planetPosition(planet, missionTime);
  const x = pos.x - camera.x;
  const y = pos.y - camera.y;
  if (planet.rings) {
    ctx.strokeStyle = 'rgba(216, 176, 106, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, y, planet.radius * 1.7, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(216, 176, 106, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, planet.radius * 2.0, planet.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(x - planet.radius * 0.35, y - planet.radius * 0.35, planet.radius * 0.1, x, y, planet.radius);
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, planet.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = planet.scanned ? 'rgba(126, 240, 193, 0.9)' : 'rgba(207, 224, 255, 0.35)';
  ctx.lineWidth = planet.scanned ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius + 3, 0, Math.PI * 2);
  ctx.stroke();
  if (planet.name === 'Thalassa' || planet.name === 'Frostbite') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x - planet.radius * 0.3, y - planet.radius * 0.2, planet.radius * 0.5, planet.radius * 0.16, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (planet.name === 'Emberfall') {
    ctx.fillStyle = 'rgba(255, 220, 120, 0.8)';
    ctx.beginPath();
    ctx.arc(x + planet.radius * 0.3, y + planet.radius * 0.25, 6, 0, Math.PI * 2);
    ctx.arc(x - planet.radius * 0.4, y + planet.radius * 0.1, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLabel(ctx, x, y - planet.radius - 10, planet.name.toUpperCase(), planet.scanned ? '#7ef0c1' : '#cfe0ff');
  if (planet.scanned) {
    ctx.font = '11px "Courier New", monospace';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(planet.resourceName, x, y + planet.radius + 18);
  }
}

function drawSite(ctx, camera, site, missionTime) {
  const x = site.x - camera.x;
  const y = site.y - camera.y;
  if (site.kind === 'anomaly') {
    const pulse = 1 + 0.15 * Math.sin(missionTime * 3);
    const glow = ctx.createRadialGradient(x, y, 4, x, y, site.radius * 2.4 * pulse);
    glow.addColorStop(0, 'rgba(126, 240, 193, 0.7)');
    glow.addColorStop(1, 'rgba(126, 240, 193, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7ef0c1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7ef0c1';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'wreck') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#8fa3b0';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = '#5d707d';
    ctx.fillRect(8, -14, 18, 10);
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.arc(-30, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = site.scanned ? '#7ef0c1' : 'rgba(207, 224, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8c85a';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-11, -11, 22, 22);
    ctx.restore();
    ctx.strokeStyle = site.scanned ? '#7ef0c1' : 'rgba(232, 200, 90, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawLabel(ctx, x, y - site.radius - 12, site.name.toUpperCase(), site.scanned ? '#7ef0c1' : '#cfe0ff');
}

function drawStation(ctx, camera, station) {
  const x = station.x - camera.x;
  const y = station.y - camera.y;
  ctx.strokeStyle = '#e8eef4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2b3f5c';
  ctx.beginPath();
  ctx.arc(x, y, station.radius - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(x - 4, y - 4, 8, 8);
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('◈ FUEL', x, y + station.radius + 16);
  drawLabel(ctx, x, y - station.radius - 10, 'WAYSTATION KESTREL-1', '#e8eef4');
}

function drawAsteroids(ctx, camera, world) {
  ctx.fillStyle = '#8d97a8';
  for (const rock of world.asteroids) {
    const x = rock.x - camera.x;
    const y = rock.y - camera.y;
    if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.5);
    ctx.lineTo(0, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.4);
    ctx.lineTo(rock.radius * 0.8, rock.radius * 0.7);
    ctx.lineTo(-rock.radius * 0.6, rock.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, camera, ship, missionTime) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flicker = 14 + 6 * Math.sin(missionTime * 40);
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 14);
    flame.addColorStop(0, '#fff3a0');
    flame.addColorStop(0.5, '#ff9d45');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flicker + 14);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#38c8e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 7);
  ctx.lineTo(-6, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38c8e8';
  ctx.beginPath();
  ctx.arc(0, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(56, 200, 232, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, camera, particles) {
  for (const p of particles) {
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawScanPulse(ctx, camera, pulse) {
  if (!pulse) return;
  const x = pulse.x - camera.x;
  const y = pulse.y - camera.y;
  ctx.strokeStyle = `rgba(126, 240, 193, ${Math.max(0, 1 - pulse.radius / pulse.max)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, pulse.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNavTarget(ctx, camera, navTarget) {
  if (!navTarget) return;
  const x = navTarget.x - camera.x;
  const y = navTarget.y - camera.y;
  ctx.strokeStyle = 'rgba(232, 200, 90, 0.8)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2, VIEW_H / 2);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.lineTo(x + 18, y);
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y + 18);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, fill, label, valueText) {
  ctx.fillStyle = 'rgba(5, 12, 28, 0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#1a2b4a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f4ff';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 5);
}

function drawHud(ctx, state) {
  const ship = state.ship;
  const r = state.resources;
  ctx.fillStyle = 'rgba(4, 9, 22, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = 'rgba(120, 160, 220, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW_W, 64);
  ctx.stroke();
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('VELA DRIFT', 16, 26);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = '#9fb8dd';
  ctx.fillText('SURVEY SHIP MOTHWING  •  VELA REACH', 16, 46);
  bar(ctx, 330, 34, 150, 12, ship.fuel / 100, ship.fuel < 25 ? '#ff5a4e' : '#38c8e8', 'FUEL', `${Math.round(ship.fuel)}%`);
  bar(ctx, 510, 34, 150, 12, ship.hull / 100, ship.hull < 30 ? '#ff5a4e' : '#7ef0c1', 'HULL', `${Math.round(ship.hull)}%`);
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f4ff';
  const cargo = `ORE ${r.iron}  •  ICE ${r.water}  •  CRYSTAL ${r.crystal}  •  He-3 ${r.helium}  •  DATA ${r.data}`;
  ctx.fillText(cargo, 690, 30);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`SCORE ${state.score}   •   FOUND ${state.discoveries}/9`, 690, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText(formatMissionClock(state.missionMinutes), VIEW_W - 16, 28);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = '#9fb8dd';
  ctx.fillText(`SPEED ${Math.round(shipSpeed(ship))} m/s`, VIEW_W - 16, 48);
  ctx.textAlign = 'left';
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = '#9fb8dd';
  ctx.fillText(state.objective, 16, 84);
}

function drawLogPanel(ctx, state) {
  const entries = recentLogEntries(state.log, 6);
  const panelH = 24 + entries.length * 18;
  ctx.fillStyle = 'rgba(4, 9, 22, 0.78)';
  ctx.fillRect(12, VIEW_H - panelH - 12, 520, panelH);
  ctx.strokeStyle = 'rgba(120, 160, 220, 0.35)';
  ctx.strokeRect(12, VIEW_H - panelH - 12, 520, panelH);
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('— DISCOVERY LOG —', 24, VIEW_H - panelH + 8);
  ctx.font = '12px "Courier New", monospace';
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#e8f4ff' : '#9fb8dd';
    ctx.fillText(`${formatMissionClock(entry.time)}  ${entry.text}`, 24, VIEW_H - panelH + 28 + i * 18);
  });
}

function drawMinimap(ctx, state) {
  const w = 210;
  const h = 150;
  const x0 = VIEW_W - w - 12;
  const y0 = 76;
  const scale = w / (SYSTEM_RADIUS * 2);
  const toMap = (x, y) => [x0 + w / 2 + x * scale, y0 + h / 2 + y * scale];
  ctx.fillStyle = 'rgba(4, 9, 22, 0.78)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = 'rgba(120, 160, 220, 0.4)';
  ctx.strokeRect(x0, y0, w, h);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('STAR CHART', x0 + 8, y0 + 14);
  const [sx, sy] = toMap(0, 0);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const body of state.visibleBodies) {
    const [bx, by] = toMap(body.x, body.y);
    ctx.fillStyle = body.scanned ? '#7ef0c1' : '#8fa3b0';
    ctx.beginPath();
    ctx.arc(bx, by, body.kind === 'planet' ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const [px, py] = toMap(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = '#9fb8dd';
  ctx.fillText('CLICK: SET COURSE  •  E: SCAN', x0 + 8, y0 + h - 8);
}

function drawBanner(ctx, state) {
  if (!state.banner || state.banner.timer <= 0) return;
  ctx.globalAlpha = Math.min(1, state.banner.timer);
  ctx.fillStyle = 'rgba(4, 9, 22, 0.85)';
  const text = state.banner.text;
  ctx.font = 'bold 22px "Courier New", monospace';
  const tw = ctx.measureText(text).width;
  ctx.fillRect(VIEW_W / 2 - tw / 2 - 24, 96, tw + 48, 44);
  ctx.strokeStyle = '#7ef0c1';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_W / 2 - tw / 2 - 24, 96, tw + 48, 44);
  ctx.fillStyle = '#7ef0c1';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, 126);
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent || '#ffd27a';
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillText(title, VIEW_W / 2, 250);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = '17px "Courier New", monospace';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 310 + i * 30));
}

export function renderGame(ctx, state) {
  const camera = state.camera;
  drawBackground(ctx, camera, state.world, state.missionTime);
  drawOrbitRings(ctx, camera, state.world);
  drawAsteroids(ctx, camera, state.world);
  drawStar(ctx, camera, state.world, state.missionTime);
  for (const planet of state.world.planets) drawPlanet(ctx, camera, planet, state.missionTime);
  for (const site of state.world.sites) drawSite(ctx, camera, site, state.missionTime);
  drawStation(ctx, camera, state.world.station);
  drawScanPulse(ctx, camera, state.scanPulse);
  drawNavTarget(ctx, camera, state.navTarget);
  drawParticles(ctx, camera, state.particles);
  drawShip(ctx, camera, state.ship, state.missionTime);
  drawHud(ctx, state);
  drawMinimap(ctx, state);
  drawLogPanel(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'title') {
    drawOverlay(ctx, 'VELA DRIFT', [
      'A survey run through the Vela Reach star system.',
      'Thrust with WASD / arrows — drift is real, fuel is not free.',
      'Press E near a world to SCAN it. Fly slow and close to HARVEST.',
      'Dock at Waystation Kestrel-1 to refuel. Find all 9 discoveries.',
      'Bring 60 DATA home to finish the survey. Click the chart to set a course.',
      '',
      '— PRESS ENTER OR CLICK TO LAUNCH —',
    ], '#ffd27a');
  } else if (state.phase === 'complete') {
    drawOverlay(ctx, 'SURVEY COMPLETE', [
      `You brought the chart home. Score ${state.score}.`,
      `Discoveries ${state.discoveries}/9 — Data ${state.resources.data}.`,
      'Press R to fly again.',
    ], '#7ef0c1');
  } else if (state.phase === 'stranded') {
    drawOverlay(ctx, 'SHIP LOST', [
      'The Mothwing went dark out in the Reach.',
      `Score ${state.score} — Discoveries ${state.discoveries}/9.`,
      'Press R to try the run again.',
    ], '#ff5a4e');
  } else if (state.phase === 'paused') {
    drawOverlay(ctx, 'PAUSED', ['Press P to keep flying.'], '#cfe0ff');
  }
  if (state.phase === 'playing' && state.scanCooldown > 0) {
    ctx.font = '12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb8dd';
    ctx.fillText('SCANNER RECHARGING…', VIEW_W / 2, VIEW_H - 24);
  }
}
