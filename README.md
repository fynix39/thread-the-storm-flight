# Thread the Storm

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/fynix39/thread-the-storm-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/fynix39/thread-the-storm-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

**THREAD THE STORM — every gate you thread pushes the typhoon back; miss
one and it eats the runway (36 sorties, 8 islands, 5 aircraft).**

A chase-view bush-flying game over the Sable Reach. Typhoon Vesper creeps
toward the grass strips every second; the only thing that shoves her back
is threading the orange gates strung across the archipelago — each clean
gate buys +0.8 NM of sky, each miss lets her keep the ground. Deliver the
cargo (insulin, a wedding cake, evacuation radios, the last mail out) and
grease the wet grass strip under 96 kt before the deadline.

## Play

Open `game/index.html` in desktop Chrome (any static server works). No
network, no build step, no libraries — vanilla Canvas + WebAudio.

- **← → / A D** bank (banking is turning), **↑ ↓** pitch (trade speed for altitude)
- **W / S** throttle, **Space** chop throttle, **mouse / touch** steers too
- **Enter** fly, **H** hangar, **P** pause, **M** mute, **Esc** title

## What's inside

- 36 sorties (12 named chapters × 3 legs) across 8 named islands, rising
  crosswind and gusts, cargo weight, deadlines, score and combo.
- 5 unlockable aircraft (Wren-2 "Postcard" → Albatross "Long Prayer"),
  6 purchasable refits, localStorage career.
- Flight model with stall, throttle/fuel discipline and a 96 kt grass
  limit — the same pure `stepFlight` the autopilot flies: 36/36 autopilot
  landings, 306/306 gates threaded, touchdown 73–94 kt.
- Mara Voss on tower radio (Old Benn and Priya Nair regulars), procedural
  WebAudio engine/wind, HUD with altitude, airspeed, heading ribbon, gate
  pips and the Vesper storm-wall gauge.

## Layout

- `game/index.html` + `game/src/*.js` — the game (archipelago data,
  flight model, world renderer, plane/HUD renderer, hangar screens,
  engine audio, main loop)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real Chrome renders, autopilot-flown to the moment
  (`?shot=cover|storm|approach|hangar`)
