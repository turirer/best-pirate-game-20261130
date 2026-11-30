# Gale & Gunpowder

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/turirer/best-pirate-game-20261130/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/turirer/best-pirate-game-20261130/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

A top-down pirate sailing game for desktop Chrome, built for the make.fun bounty
[best-pirate-game-20261130-1000](https://make.fun/bounty/best-pirate-game-20261130-1000).

Sail a charted sea where the wind decides your speed: run before it or beat against
it. Trade rum, timber, coffee, silk and spice between four ports whose prices differ,
spend gold on crew, cannons, canvas and hull, dig up buried treasure, dodge storms
and reefs, and fight navy cutters and rival pirates with port and starboard
broadsides whose reach is drawn on the water.

Everything is original and hand-rolled: canvas-drawn art, WebAudio-synthesized
sound, no libraries, no network requests. The game runs fully offline from
`game/index.html`.

## Controls

- **A / D** — steer (rudder)
- **W / S** — raise / lower sail
- **Q / E** — fire port / starboard broadside
- **F** — dock at a port, dig at a treasure X, or set sail from port
- **P** — pause · **R** — restart · **Enter** — start / sail again
- **Mouse** — click to start; in port, click Buy / Sell / refit buttons
- In port, **1–5** buys a good and **Shift+1–5** sells it

## Run it

```
node serve.ts
```

then open the local page it prints. Add `?seed=N` for a fixed sea, or
`?shot=battle|port|storm|title&seed=7` for the staged screenshot scenes.
