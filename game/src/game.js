// game.js — Vela Drift's game state and update loop: mission clock, fuel and
// time pressure, collisions, autopilot navigation, and the scripted demo
// scenes the screenshots are taken from (the demo drives the real game).
import { buildWorld, allBodies, planetPosition } from './world.js';
import { createShip, steerShip, distanceTo, shipSpeed } from './ship.js';
import { createDiscoveryLog, addLogEntry } from './log.js';
import { tryScan, harvestNearby, refuelAtStation } from './scan.js';
import { createAudio, unlockAudio, playScanSound, playDiscoverySound, playThudSound } from './audio.js';
import { renderGame } from './render.js';

export const MISSION_LENGTH_MINUTES = 720;
export const WIN_DATA = 60;

export function createGameState() {
  const world = buildWorld();
  return {
    world,
    ship: createShip(world.station.x + 90, world.station.y + 40),
    log: createDiscoveryLog(),
    resources: { iron: 0, water: 0, crystal: 0, helium: 0, data: 0 },
    discoveries: 0,
    score: 0,
    missionMinutes: 0,
    missionTime: 0,
    scanCooldown: 0,
    fuelLogCooldown: 0,
    scanPulse: null,
    banner: null,
    particles: [],
    navTarget: null,
    camera: { x: 0, y: 0 },
    phase: 'title',
    anomalySolved: false,
    harvestAccumulator: 0,
    audio: createAudio(),
    visibleBodies: [],
    demo: null,
    demoTicks: 0,
    objective: 'Scan worlds, harvest resources, bring 60 DATA home before 18:00.',
  };
}

function updateScore(state) {
  const r = state.resources;
  state.score = r.data * 2 + r.iron * 3 + r.water * 2 + r.crystal * 5 + r.helium * 4 + state.discoveries * 20;
}

function spawnThrustParticles(state) {
  const ship = state.ship;
  if (!ship.thrusting) return;
  const back = ship.angle + Math.PI;
  state.particles.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 40 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 40 + (Math.random() - 0.5) * 30,
    life: 0.5, maxLife: 0.5, color: '#ff9d45',
  });
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.particles.length > 120) state.particles.length = 120;
}

function checkCollisions(state) {
  const ship = state.ship;
  const bodies = state.visibleBodies;
  for (const body of bodies) {
    const d = distanceTo(ship, body);
    const min = body.radius + 14;
    if (d < min && body.kind !== 'station') {
      const nx = (ship.x - body.x) / (d || 1);
      const ny = (ship.y - body.y) / (d || 1);
      ship.x = body.x + nx * min;
      ship.y = body.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        const impact = Math.abs(into);
        if (impact > 60) {
          ship.hull = Math.max(0, ship.hull - Math.round((impact - 60) / 12));
          playThudSound(state.audio);
          addLogEntry(state.log, state.missionMinutes, `Hull scrape at ${body.name} — hull ${Math.round(ship.hull)}%.`);
        }
      }
    }
  }
  for (const rock of state.world.asteroids) {
    if (rock.ore <= 0) continue;
    const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
    if (d < rock.radius + 14) {
      if (shipSpeed(ship) > 120) {
        ship.hull = Math.max(0, ship.hull - 4);
        playThudSound(state.audio);
        addLogEntry(state.log, state.missionMinutes, 'Asteroid strike — hull down.');
      }
      rock.ore = 0;
      state.resources.iron += 1;
      addLogEntry(state.log, state.missionMinutes, 'Scooped asteroid iron (+1 ORE).');
    }
  }
}

function updateCamera(state) {
  const targetX = state.ship.x - 640;
  const targetY = state.ship.y - 400;
  state.camera.x += (targetX - state.camera.x) * 0.08;
  state.camera.y += (targetY - state.camera.y) * 0.08;
}

function autopilotSteer(state, input) {
  if (!state.navTarget) return;
  const dx = state.navTarget.x - state.ship.x;
  const dy = state.navTarget.y - state.ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 40) {
    state.navTarget = null;
    return;
  }
  const speed = shipSpeed(state.ship);
  const stopDistance = (speed * speed) / 300;
  input.up = false;
  input.down = false;
  input.left = false;
  input.right = false;
  if (dist > stopDistance + 60) {
    if (dx > 25) input.right = true;
    if (dx < -25) input.left = true;
    if (dy > 25) input.down = true;
    if (dy < -25) input.up = true;
  } else {
    input.brake = true;
  }
}

// Demo scenes: scripted runs of the real game, used for screenshots.
// Each scene sets the ship, resources and log to a mid-mission state, then
// lets the autopilot fly the ship for a fixed number of ticks.
export function setupDemoScene(state, scene) {
  state.phase = 'playing';
  state.demo = scene;
  state.demoTicks = 0;
  const world = state.world;
  const thalassa = world.planets[1];
  const ghal = world.planets[3];
  const wreck = world.sites[0];
  const anomaly = world.sites[1];
  const seedLog = (entries) => {
    for (const text of entries) addLogEntry(state.log, state.missionMinutes, text);
  };
  if (scene === 'cover') {
    state.missionMinutes = 214;
    state.missionTime = 214;
    const pos = planetPosition(thalassa, state.missionTime);
    state.ship = createShip(pos.x - 260, pos.y + 180);
    state.ship.vx = 190;
    state.ship.vy = -70;
    state.ship.fuel = 68;
    state.resources = { iron: 6, water: 4, crystal: 2, helium: 0, data: 34 };
    state.discoveries = 3;
    thalassa.scanned = true;
    world.planets[0].scanned = true;
    wreck.scanned = true;
    seedLog([
      'Scanned Kestrel — Iron Ore.',
      'Scanned Wreck of the SS Meridian — Black Box Data.',
      'Scanned Thalassa — Ice Water.',
      'Harvesting Ice Water at Thalassa…',
    ]);
    state.navTarget = { x: pos.x - 700, y: pos.y - 350 };
    state.banner = { text: 'DISCOVERED: THALASSA', timer: 6 };
  } else if (scene === 'orbit') {
    state.missionMinutes = 402;
    state.missionTime = 402;
    const pos = planetPosition(ghal, state.missionTime);
    state.ship = createShip(pos.x - 170, pos.y + 120);
    state.ship.vx = 60;
    state.ship.vy = -25;
    state.ship.fuel = 44;
    state.resources = { iron: 11, water: 9, crystal: 6, helium: 3, data: 48 };
    state.discoveries = 5;
    for (const planet of world.planets) planet.scanned = planet.name !== 'Vesper';
    wreck.scanned = true;
    seedLog([
      'Scanned Emberfall — Ember Crystal.',
      'Scanned Ghal — Helium-3.',
      'Harvesting Helium-3 at Ghal…',
      'Fuel low — Waystation is 2 jumps back.',
    ]);
    state.navTarget = { x: pos.x, y: pos.y };
    state.scanPulse = { x: pos.x, y: pos.y, radius: 60, max: 430 };
  } else if (scene === 'scan') {
    state.missionMinutes = 96;
    state.missionTime = 96;
    state.ship = createShip(wreck.x - 150, wreck.y + 90);
    state.ship.vx = 40;
    state.ship.vy = -15;
    state.ship.fuel = 82;
    state.resources = { iron: 2, water: 0, crystal: 0, helium: 0, data: 10 };
    state.discoveries = 1;
    world.planets[0].scanned = true;
    wreck.scanned = true;
    seedLog([
      'Scanned Kestrel — Iron Ore.',
      'Scanned Wreck of the SS Meridian — Black Box Data.',
      'A colony ship, dead 40 years. Its black box still blinks.',
    ]);
    state.navTarget = { x: wreck.x, y: wreck.y };
    state.scanPulse = { x: wreck.x, y: wreck.y, radius: 90, max: 430 };
    state.banner = { text: 'DISCOVERED: WRECK OF THE SS MERIDIAN', timer: 6 };
  } else {
    // 'discovery' — the Whisper anomaly answers.
    state.missionMinutes = 556;
    state.missionTime = 556;
    state.ship = createShip(anomaly.x - 200, anomaly.y + 140);
    state.ship.vx = 90;
    state.ship.vy = -40;
    state.ship.fuel = 31;
    state.resources = { iron: 14, water: 12, crystal: 9, helium: 5, data: 71 };
    state.discoveries = 9;
    for (const planet of world.planets) planet.scanned = true;
    for (const site of world.sites) site.scanned = true;
    state.anomalySolved = true;
    seedLog([
      'Scanned Vesper — Vesper Shard.',
      'Scanned The Whisper Signal — Signal Data.',
      'WHISPER ANSWERED: full chart revealed!',
      'Chart complete. Bring 60 DATA home to finish.',
    ]);
    state.navTarget = { x: anomaly.x, y: anomaly.y };
    state.scanPulse = { x: anomaly.x, y: anomaly.y, radius: 120, max: 430 };
    state.banner = { text: 'THE WHISPER ANSWERED — CHART REVEALED', timer: 7 };
  }
  state.visibleBodies = allBodies(world, state.missionTime);
  state.camera.x = state.ship.x - 640;
  state.camera.y = state.ship.y - 400;
  updateScore(state);
}

export function updateGame(state, input, dt) {
  if (state.phase === 'frozen') return;
  if (state.phase === 'title') {
    state.missionTime += dt;
    state.visibleBodies = allBodies(state.world, state.missionTime);
    state.camera.x = -640 + Math.sin(state.missionTime * 0.05) * 120;
    state.camera.y = -400 + Math.cos(state.missionTime * 0.04) * 80;
    if (input.start || input.clicked) {
      state.phase = 'playing';
      unlockAudio(state.audio);
      addLogEntry(state.log, 0, 'Launch from Waystation Kestrel-1. Survey begins.');
      input.start = false;
      input.clicked = false;
    }
    return;
  }
  if (state.phase === 'paused') {
    if (input.pause) state.phase = 'playing';
    input.pause = false;
    return;
  }
  if (state.phase === 'complete' || state.phase === 'stranded') {
    if (input.restart) restartGame(state);
    input.restart = false;
    return;
  }
  // playing
  state.missionTime += dt;
  state.missionMinutes += dt;
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.fuelLogCooldown > 0) state.fuelLogCooldown -= dt;
  if (state.banner && state.banner.timer > 0) state.banner.timer -= dt;
  if (state.scanPulse) {
    state.scanPulse.radius += 260 * dt;
    if (state.scanPulse.radius >= state.scanPulse.max) state.scanPulse = null;
  }
  if (input.pause) {
    state.phase = 'paused';
    input.pause = false;
    return;
  }
  if (input.scan) {
    const before = state.discoveries;
    if (tryScan(state)) {
      if (state.anomalySolved) playDiscoverySound(state.audio);
      else playScanSound(state.audio);
    }
    if (state.discoveries > before) updateScore(state);
    input.scan = false;
  }
  if (input.clicked) {
    const worldX = input.clickX + state.camera.x;
    const worldY = input.clickY + state.camera.y;
    if (input.clickY > 76 && input.clickX > 1280 - 222) {
      // Click on the minimap: jump the nav target to that chart point.
      const scale = 210 / 5200;
      state.navTarget = {
        x: (input.clickX - (1280 - 222 + 105)) / scale,
        y: (input.clickY - (76 + 75)) / scale,
      };
    } else {
      state.navTarget = { x: worldX, y: worldY };
    }
    input.clicked = false;
  }
  autopilotSteer(state, input);
  steerShip(state.ship, input, dt);
  input.brake = false;
  spawnThrustParticles(state);
  updateParticles(state, dt);
  state.visibleBodies = allBodies(state.world, state.missionTime);
  checkCollisions(state);
  harvestNearby(state, dt);
  refuelAtStation(state, dt);
  updateScore(state);
  updateCamera(state);
  if (state.missionMinutes >= MISSION_LENGTH_MINUTES) {
    state.phase = 'stranded';
    addLogEntry(state.log, state.missionMinutes, 'Mission window closed at 18:00.');
  } else if (state.ship.hull <= 0 || (state.ship.fuel <= 0 && shipSpeed(state.ship) < 5 && distanceTo(state.ship, state.world.station) > 400)) {
    state.phase = 'stranded';
    addLogEntry(state.log, state.missionMinutes, 'The Mothwing went dark.');
  } else if (state.resources.data >= WIN_DATA && distanceTo(state.ship, state.world.station) < 120 && shipSpeed(state.ship) < 60) {
    state.phase = 'complete';
    addLogEntry(state.log, state.missionMinutes, 'Survey data delivered. Mission complete.');
    playDiscoverySound(state.audio);
  }
  if (state.demo) {
    state.demoTicks += 1;
    if (state.demoTicks >= 150) {
      state.demo = null;
      state.phase = 'frozen';
    }
  }
}

export function restartGame(state) {
  const fresh = createGameState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function runFrame(state, input, ctx, dt) {
  updateGame(state, input, dt);
  renderGame(ctx, state);
}
