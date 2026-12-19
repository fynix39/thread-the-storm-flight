# Thread the Storm

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/fynix39/thread-the-storm-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/fynix39/thread-the-storm-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

**Every gate you thread pushes the typhoon back; miss one and it eats the runway.**

A chase-view bush-flying game over the Sable Reach: 12 named sorties, 6 islands,
4 aircraft, and one storm wall named Vesper that creeps closer every second.
The only thing that shoves it back is threading the orange gates strung across
the archipelago — each clean gate buys +0.55 NM of sky, each miss lets Vesper
keep the ground. Deliver the cargo (insulin, a wedding cake, evacuation radios)
and grease the grass strip under 96 kt before the light goes.

## Play

Open `game/index.html` in desktop Chrome (any static server works, e.g.
`npx serve game`). No network, no build step, no libraries — vanilla Canvas.

- **← → / A D** bank (banking is turning), **↑ ↓** pitch (trade speed for altitude)
- **W / S** throttle, **Space** chop throttle, **mouse** steers too
- **P** pause, **M** mute, **Esc** title

## What's inside

- Flight model with stall, crosswind + gusts, cargo weight, fuel burn and
  throttle discipline — the same pure `stepFlight` the autopilot test flies
  (120/120 autopilot landings across seeds 1–10 × 12 sorties).
- 12 sorties with deadlines, named cargo and rising wind; 4 unlockable aircraft
  (Wren-2 “Postcard” → Albatross “Long Prayer”); 4 purchasable refits.
- Mara Voss on the tower radio, procedural WebAudio engine/wind/storm,
  localStorage career, hangar / briefing / debrief screens.
- HUD with altitude, airspeed, heading ribbon, gate pips and the Vesper gauge.

## Layout

- `game/index.html` + `game/src/*.js` — the game (data, flight model, world
  renderer, plane/HUD renderer, screens, audio, main loop)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders flown by the game's own autopilot

MIT licensed. Original art, names and sounds.
