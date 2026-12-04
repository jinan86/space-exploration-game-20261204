# Vela Drift — A Space Exploration Game

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jinan86/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jinan86/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Vela Drift** is an original 2D space exploration game: fly the survey ship
*Mothwing* through the Vela Reach star system, scan six planets and three
hidden sites, harvest ore, ice, crystals and helium, and bring 60 DATA home
to Waystation Kestrel-1 before the mission window closes at 18:00.

Fuel is the real decision: every burn costs fuel, drifting is free, and the
only refuel is a slow dock at the waystation — so every route is a gamble
between a rich far world and the fuel to get home. Scanning the Whisper
Signal answers back and reveals the whole star chart at once, changing what
you do next.

## How to play

Open `game/index.html` in a desktop browser (no network, no build step) or
serve `game/` with any static server. Keyboard + mouse:

| Input | Action |
| --- | --- |
| WASD / arrows | Thrust (drift is real — cut engines and glide) |
| Space | Brake |
| E | Scan the nearest unscanned world in range |
| Click | Set a nav target (autopilot) — click the star chart to jump the target |
| P | Pause |
| R | Restart |
| Enter / click | Launch from the title screen |

Fly slow and close to a scanned world to harvest it. Dock slow at the
waystation to refuel. Hull damage comes from hard impacts with planets and
asteroids. Collect 60 DATA and dock home to complete the survey.

## Structure

- `main.ts` — the entrypoint (Node 22, standard library only). Copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json` with
  `vendor/makefun-game.ts`. Deterministic: two runs write identical bytes.
- `game/index.html` + `game/css/style.css` — the page and its chrome.
- `game/src/rng.js` — seeded PRNG (one fixed seed builds the same system).
- `game/src/world.js` — the Vela Reach system: star, planets, station, sites.
- `game/src/ship.js` — thrust, drift, braking, docking physics.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/scan.js` — scanning, harvesting, refuelling.
- `game/src/log.js` — the discovery log and mission clock.
- `game/src/audio.js` — synthesized WebAudio bleeps (no audio files).
- `game/src/render.js` — every frame: starfield, planets, ship, HUD, minimap.
- `game/src/game.js` — game state, update loop, collisions, demo scenes.
- `game/src/main.js` — boot and fixed-timestep loop.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `screenshots/` — four real renders of the game's own code.

Run it locally:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Competition

- Competition: https://make.fun/bounty/best-space-exploration-game-20261204-1200
- Entry: "Make the best space exploration game"

Built by @jinan86 for the make.fun bounty.
