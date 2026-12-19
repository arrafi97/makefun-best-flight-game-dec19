# Sayap Senja — Dusk Wing Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/arrafi97/makefun-best-flight-game-dec19/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/arrafi97/makefun-best-flight-game-dec19/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

An original flight game for the make.fun "Make the best flight game" bounty.
You are the archipelago mail courier at golden hour: take off from runway 36,
thread golden rings over the bay, drop mail crates onto lit island pads, or
dash through a squall line — then bring the little red Senja home and land
her gently as the strip lamps come on.

## The three sorties

1. **Ring Run at Dusk** — 8 golden rings over islands, volcano and harbour;
   centre hits pay triple.
2. **Island Mail Drop** — 5 crates onto lit pads; lead the target, crates
   drift and parachute.
3. **Storm Dash** — 6 rings inside a squall line, gusts shoving you around,
   fuel burning fast.

Every sortie ends the same way: a graded landing on runway 36. Fuel, damage,
stalls and the clock turn each flight into decisions, not just steering.

## Flying her

- **W / S** throttle lever · **SHIFT** full power · **CTRL** cut power
- **↑ / ↓** pitch · **← / →** or **A / D** bank · **mouse** is a yoke
- **SPACE** drop a mail crate · **G** gear · **B** brake
- **P** pause · **M** mute · **R** restart · **1–3** choose sortie

Speed is energy: climb and you bleed it, dive and you gain it, bank and the
nose drops unless you pull. Below stall speed the wing lets go. The lit
panel shows airspeed, attitude, altimeter, compass and vertical speed; the
HUD repeats altitude, airspeed and heading big, with a radar for the next
objective.

## Run it

Static files, no network, no library. Serve `game/` with any static server,
or from this repo:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in program (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to the output and writes `dossier.json`
with the vendored make.fun library in `vendor/makefun-game.ts`.

## Source layout

- `game/src/config.js` — tuning, missions, grades
- `game/src/world.js` — archipelago, terrain height, courses, pads, squalls
- `game/src/physics.js` — throttle/pitch/roll flight model, stall, gusts,
  fuel, landing and crash judgement
- `game/src/terrain.js` — pseudo-3D dusk renderer: sky, sea, islands,
  volcano, town, lit runway, rings, pads, clouds
- `game/src/aircraft.js` — the Senja in chase view, nav lights, prop disc
- `game/src/instruments.js` — lit gauge panel, HUD, radar
- `game/src/screens.js` — title, mission cards, debrief
- `game/src/audio.js` — procedural engine, wind and chimes (WebAudio)
- `game/src/main.js` — game state, missions, input, frame loop

MIT licensed; see `LICENSE`.
