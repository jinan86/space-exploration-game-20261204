// ship.js — the survey ship "Mothwing": thrust, drift, braking and docking.
// Physics are simple Newtonian motion with light damping, so thrust and
// drift are visible: cut the engines and the ship keeps gliding.
export const SHIP_THRUST = 150;
export const SHIP_MAX_SPEED = 330;
export const SHIP_BRAKE = 220;

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100, thrusting: false, braking: false,
  };
}

export function steerShip(ship, keys, dt) {
  let ax = 0;
  let ay = 0;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;
  const len = Math.hypot(ax, ay);
  ship.thrusting = len > 0 && ship.fuel > 0;
  if (ship.thrusting) {
    ax /= len;
    ay /= len;
    ship.vx += ax * SHIP_THRUST * dt;
    ship.vy += ay * SHIP_THRUST * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - 5.5 * dt);
  }
  ship.braking = keys.brake && !ship.thrusting;
  if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const drop = Math.min(speed, SHIP_BRAKE * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
      ship.fuel = Math.max(0, ship.fuel - 1.5 * dt);
    }
  }
  const damp = Math.exp(-0.04 * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function distanceTo(ship, target) {
  return Math.hypot(target.x - ship.x, target.y - ship.y);
}
