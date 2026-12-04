// world.js — builds the Vela Reach star system: one star, six planets on
// fixed orbits, a home station, an asteroid belt, a derelict wreck and one
// strange anomaly. Planet positions are a pure function of mission time, so
// replays and screenshots are deterministic.
import { createSeededRandom, randomRange } from './rng.js';

export const WORLD_SEED = 20261204;
export const SYSTEM_RADIUS = 2600;

export function buildWorld() {
  const random = createSeededRandom(WORLD_SEED);
  const star = {
    kind: 'star',
    name: 'Vela Prime',
    x: 0,
    y: 0,
    radius: 150,
    color: '#ffd27a',
    glow: '#ff9d45',
  };
  const planets = [
    {
      kind: 'planet', name: 'Kestrel', orbitRadius: 420, orbitSpeed: 0.055, angle: 0.6,
      radius: 46, color: '#c98a4b', dark: '#7a4a22', resource: 'iron', resourceName: 'Iron Ore',
      blurb: 'Scorched foundry world. Iron veins crack its crust.',
    },
    {
      kind: 'planet', name: 'Thalassa', orbitRadius: 700, orbitSpeed: 0.038, angle: 2.4,
      radius: 62, color: '#3f8fd2', dark: '#1d4e7d', resource: 'water', resourceName: 'Ice Water',
      blurb: 'Ocean world under thin ice. Fuel precursor, drinkable.',
    },
    {
      kind: 'planet', name: 'Emberfall', orbitRadius: 980, orbitSpeed: 0.027, angle: 4.4,
      radius: 54, color: '#d2543a', dark: '#6e2413', resource: 'crystal', resourceName: 'Ember Crystal',
      blurb: 'Volcanic world. Crystals grow in its cooling lava tubes.',
    },
    {
      kind: 'planet', name: 'Ghal', orbitRadius: 1350, orbitSpeed: 0.018, angle: 1.2,
      radius: 110, color: '#d8b06a', dark: '#8a6a35', resource: 'helium', resourceName: 'Helium-3',
      blurb: 'Ringed gas giant. Skim helium from its upper clouds.',
      rings: true,
    },
    {
      kind: 'planet', name: 'Frostbite', orbitRadius: 1780, orbitSpeed: 0.013, angle: 3.5,
      radius: 58, color: '#bcd8e8', dark: '#5f8296', resource: 'water', resourceName: 'Ice Water',
      blurb: 'Frozen exile world. Quiet ice, old listening posts.',
    },
    {
      kind: 'planet', name: 'Vesper', orbitRadius: 2200, orbitSpeed: 0.009, angle: 5.6,
      radius: 40, color: '#9a7fd2', dark: '#4d3678', resource: 'crystal', resourceName: 'Vesper Shard',
      blurb: 'Far violet world. Shards here hum when scanned.',
    },
  ];
  for (const planet of planets) {
    planet.scanned = false;
    planet.harvested = 0;
  }
  const station = {
    kind: 'station', name: 'Waystation Kestrel-1', x: 300, y: -260, radius: 34,
    color: '#e8eef4', resource: 'fuel', resourceName: 'Fuel Depot',
    blurb: 'Home base. Dock slow and close to refuel.',
  };
  const sites = [
    {
      kind: 'wreck', name: 'Wreck of the SS Meridian', x: -1150, y: 620, radius: 30,
      color: '#8fa3b0', resource: 'data', resourceName: 'Black Box Data',
      blurb: 'A colony ship, dead 40 years. Its black box still blinks.',
      scanned: false, harvested: 0,
    },
    {
      kind: 'anomaly', name: 'The Whisper Signal', x: 1500, y: -1250, radius: 36,
      color: '#7ef0c1', resource: 'data', resourceName: 'Signal Data',
      blurb: 'A signal that answers back. Nobody knows who sends it.',
      scanned: false, harvested: 0,
    },
    {
      kind: 'cache', name: 'Smuggler Cache', x: -1900, y: -700, radius: 24,
      color: '#e8c85a', resource: 'crystal', resourceName: 'Stashed Crystals',
      blurb: 'Somebody hid crystals here and never came back.',
      scanned: false, harvested: 0,
    },
  ];
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const angle = random() * Math.PI * 2;
    const beltRadius = randomRange(random, 1050, 1250);
    asteroids.push({
      x: Math.cos(angle) * beltRadius,
      y: Math.sin(angle) * beltRadius,
      radius: randomRange(random, 6, 16),
      spin: randomRange(random, -0.4, 0.4),
      angle: random() * Math.PI * 2,
      vx: randomRange(random, -6, 6),
      vy: randomRange(random, -6, 6),
      ore: 1,
    });
  }
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: randomRange(random, -SYSTEM_RADIUS, SYSTEM_RADIUS),
      y: randomRange(random, -SYSTEM_RADIUS, SYSTEM_RADIUS),
      size: randomRange(random, 0.6, 2.2),
      twinkle: randomRange(random, 0, Math.PI * 2),
      brightness: randomRange(random, 0.35, 1),
    });
  }
  return { star, planets, station, sites, asteroids, stars };
}

export function planetPosition(planet, missionTime) {
  const angle = planet.angle + planet.orbitSpeed * missionTime;
  return { x: Math.cos(angle) * planet.orbitRadius, y: Math.sin(angle) * planet.orbitRadius };
}

export function allBodies(world, missionTime) {
  const bodies = [world.station, ...world.sites];
  for (const planet of world.planets) {
    const pos = planetPosition(planet, missionTime);
    planet.x = pos.x;
    planet.y = pos.y;
    bodies.push(planet);
  }
  return bodies;
}
