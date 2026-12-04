// scan.js — scanning and harvesting: the heart of exploration.
// A scan reveals a body (name, resource, blurb) and banks data; flying slow
// and close harvests its resource. Scanning the Whisper anomaly reveals
// every unscanned body on the chart — one discovery changing the next move.
import { distanceTo, shipSpeed } from './ship.js';
import { addLogEntry } from './log.js';

export const SCAN_RANGE = 430;
export const SCAN_COST = 2;
export const HARVEST_RANGE = 70;

export function nearestUnscannedBody(ship, bodies) {
  let best = null;
  let bestDistance = Infinity;
  for (const body of bodies) {
    if (body.scanned || body.kind === 'star') continue;
    const d = distanceTo(ship, body);
    if (d < bestDistance) {
      bestDistance = d;
      best = body;
    }
  }
  return best === null ? null : { body: best, distance: bestDistance };
}

export function tryScan(state) {
  if (state.scanCooldown > 0) return false;
  const bodies = state.visibleBodies;
  const found = nearestUnscannedBody(state.ship, bodies);
  if (found === null || found.distance > SCAN_RANGE) {
    addLogEntry(state.log, state.missionMinutes, 'Scan: nothing new in range.');
    state.scanCooldown = 1.0;
    state.scanPulse = { x: state.ship.x, y: state.ship.y, radius: 0, max: SCAN_RANGE };
    return false;
  }
  const body = found.body;
  body.scanned = true;
  state.scanCooldown = 1.5;
  state.scanPulse = { x: body.x, y: body.y, radius: 0, max: SCAN_RANGE };
  state.resources.data += 10;
  state.discoveries += 1;
  addLogEntry(state.log, state.missionMinutes, `Scanned ${body.name} — ${body.resourceName}.`);
  addLogEntry(state.log, state.missionMinutes, body.blurb);
  if (body.kind === 'anomaly') {
    state.anomalySolved = true;
    for (const other of bodies) {
      if (!other.scanned && other.kind !== 'star') {
        other.scanned = true;
        state.discoveries += 1;
      }
    }
    addLogEntry(state.log, state.missionMinutes, 'WHISPER ANSWERED: full chart revealed!');
    state.banner = { text: 'THE WHISPER ANSWERED — CHART REVEALED', timer: 4 };
    state.resources.data += 40;
  } else {
    state.banner = { text: `DISCOVERED: ${body.name.toUpperCase()}`, timer: 2.5 };
  }
  return true;
}

export function harvestNearby(state, dt) {
  const ship = state.ship;
  for (const body of state.visibleBodies) {
    if (!body.scanned || body.kind === 'station') continue;
    const edge = distanceTo(ship, body) - body.radius;
    if (edge < HARVEST_RANGE && shipSpeed(ship) < 70) {
      if (body.harvested === 0) {
        addLogEntry(state.log, state.missionMinutes, `Harvesting ${body.resourceName} at ${body.name}…`);
      }
      const rate = body.kind === 'planet' ? 1.6 : 2.4;
      const gained = rate * dt;
      state.harvestAccumulator += gained;
      body.harvested += gained;
      while (state.harvestAccumulator >= 1) {
        state.harvestAccumulator -= 1;
        state.resources[body.resource] = (state.resources[body.resource] ?? 0) + 1;
      }
      if (body.kind === 'wreck' && body.harvested >= 12 && !body.cleared) {
        body.cleared = true;
        addLogEntry(state.log, state.missionMinutes, 'Black box recovered. The Meridian crew made it home.');
        state.resources.data += 15;
      }
      return;
    }
  }
}

export function refuelAtStation(state, dt) {
  const ship = state.ship;
  const station = state.world.station;
  const edge = distanceTo(ship, station) - station.radius;
  if (edge < 60 && shipSpeed(ship) < 45) {
    if (ship.fuel < 100) {
      ship.fuel = Math.min(100, ship.fuel + 28 * dt);
      if (state.fuelLogCooldown <= 0) {
        addLogEntry(state.log, state.missionMinutes, 'Docked at Waystation Kestrel-1 — refuelling.');
        state.fuelLogCooldown = 8;
      }
      return true;
    }
  }
  return false;
}
