# PULAU BARA — Ember Isle Survival

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Wanxt27/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Wanxt27/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete original survival game for the make.fun "Make the best survival game" bounty. A castaway survives 5 days and nights on a small ember-lit island.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and play in a desktop browser. No network requests, no build step.

- **WASD / arrows** — move (Space dodges)
- **Click** — chop a tree, mine a rock, pick berries/fiber, or attack a wolf
- **E** — eat the selected food
- **B** — build menu (campfire, wall, shelter, torch post), Enter to place
- **C** — craft a spear (3 wood + 2 stone)
- **R** — roast berries/meat at a campfire

## The loop

Gather wood, stone, fiber and berries by day. Build a campfire before dusk — shadow wolves spawn at dusk, hunt through the night, and will not enter firelight. Walls block them; a shelter slowly heals you; a spear fights them off. Defeated wolves drop meat you can roast. Hunger drains over time and drains health when empty; warmth drops at night away from fire. Survive until the dawn of day 6 to win.

## Files

- `game/index.html` + `game/src/*.js` — the game, plain ES modules, no libraries
  - `config.js` — tuning, items, building/crafting recipes
  - `random.js` — seeded RNG
  - `world.js` — procedural island generation
  - `input.js` — keyboard + mouse
  - `audio.js` — synthesized WebAudio sounds (no audio files)
  - `player.js` — movement, gathering, eating, crafting, building
  - `wolves.js` — shadow-wolf AI
  - `render.js` — canvas world, day/night light, HUD
  - `shots.js` — staged screenshot states + self-test
  - `main.js` — bootstrap and game loop
- `screenshots/` — 4 real renders of the game (day gathering, night wolves, built camp, dawn)
- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

Staged screenshots: `?shot=day`, `?shot=night`, `?shot=build`, `?shot=dawn`. Self-test: `?selftest=1` (8 checks, all pass in headless Chrome). Play-tested headlessly via CDP: move, chop, eat, build campfire, wolf spawn + bite, death, restart, and the day-5 win all pass.
