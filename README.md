# turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Notodirdjo/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Notodirdjo/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Tom's Great Escape — a complete turkey escape game that runs offline in a desktop browser from its own static files. Tom the turkey has to outrun Farmer Silas through a farmyard at dusk: jump the hay bales, fences and pumpkins, leap the hot oven, slide under the swinging carving knife, grab corn to score — and to slow Silas down — and reach the farm gate 1,000 metres away to be pardoned. Three stumbles and Silas catches him. Dinner is served.

## Run it

```sh
node main.ts
```

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open http://localhost:8080). No network, no build step, no install.

| Input | Action |
| --- | --- |
| Space / ↑ / W / click / tap | Jump — press again mid-air for a double jump |
| ↓ / S | Slide under the swinging carving knife |
| P / Esc | Pause |
| M | Mute |
| R | Restart from an end screen |

## What is in the game

- `game/index.html` + `game/style.css` — the page and its canvas.
- `game/src/main.js` — state machine (title → playing → caught / escaped), loop, collisions, scoring, and a scripted `?selftest=1` flow.
- `game/src/config.js` — every tuning number in one place.
- `game/src/world.js` — the dusk farmyard (parallax sky, sun, barn, fence, cornfield), obstacles (hay bale, fence, oven, ground knife, swinging knife, pumpkin), corn pickups, falling leaves, seeded spawning.
- `game/src/turkey.js` — Tom, drawn in canvas paths, with run / jump / double jump / slide.
- `game/src/farmer.js` — Farmer Silas, chasing with a carving knife; how close he is shows the lives left.
- `game/src/hud.js` — HUD (score, corn, distance to the farm gate, hearts, speed), title, pause and end screens.
- `game/src/audio.js` — all sound synthesized live with WebAudio: gobbles, jumps, corn chimes, stumbles, the caught sting, the escape fanfare and a quiet dusk pluck loop. No audio files.
- `game/src/shots.js` — deterministic staged scenes for the screenshots (`?shot=title|run|danger|escaped&seed=7`), real renders of the game's own code.
- `game/src/input.js` — keyboard, mouse and touch.

## Screenshots

1. `1-title.jpg` — title screen with how to play.
2. `2-run.jpg` — mid-run with the HUD: score, corn, distance bar, hearts, speed.
3. `3-danger.jpg` — one heart left, sliding under the swinging knife with Silas right behind and the oven ahead.
4. `4-escaped.jpg` — the escaped end screen with the official turkey pardon.

All four are real renders of this code, taken in headless Chrome at 1280×800 from the staged scenes above.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, the kit's copy, unchanged). Outside the grader:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. All art and sound are original, drawn and synthesized in code.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bqq5g77j&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
