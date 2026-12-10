# Sunpatch Farm

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/ilhamnurkarim7676-debug/sunpatch-farm/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/ilhamnurkarim7676-debug/sunpatch-farm/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

Built for the [make.fun bounty: Make the best farming game](https://make.fun/bounty/best-farming-game-20261210-0800).

A small, finished farming game that runs offline in a desktop browser.
Hoe the soil, sow seeds, water them, sleep so they grow, harvest the
ripe crops, and sell the basket to buy more seeds, more field, and
better tools. Chickens wander the yard and lay eggs. Earn 500 🪙 and
the Golden Barn rises.

## Playing

- **Mouse:** click a field plot to use the selected tool. Click an egg to pick it up.
- **Keys:** `1` Hoe · `2` Water · `3–6` Seeds · `7` Sickle · `WASD` / arrows to walk ·
  `Space` to use the tool · `E` to sleep · `B` for shop · `M` to mute.
- Crops only grow overnight, and only when watered. Rain waters everything for free.
- Crops: Turnip (2 days, 5 🪙 seed → 12 🪙), Carrot (3 days, 10 → 26),
  Sweet Corn (4 days, 18 → 48), Pumpkin (5 days, 30 → 85). Eggs sell for 8 🪙.
- The shop sells seeds, two extra field rows, a Brass Can (waters 3×3),
  a Golden Hoe (tills 3 at once), and Swift Boots (walk 40% faster).
- Four seasons of 10 days each; the palette shifts with the season.

## Running it

Serve `game/` from any static server and open `index.html`. There is no
build step, no network request, and no library:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Screenshots

`?shot=cover&seed=1`, `?shot=planting&seed=1`, `?shot=harvest&seed=1` and
`?shot=market&seed=1` stage real gameplay moments — the game plays its own
rules forward from a fresh farm — for the screenshots in `screenshots/`.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html`, `game/styles.css` — the page and its look.
- `game/src/config.js` — crops, seasons, prices, upgrades, tuning.
- `game/src/random.js` — seeded random numbers.
- `game/src/world.js` — the farm: plots, crops, days, weather, chickens, money.
- `game/src/player.js` — the farmer: walking and swinging tools.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — sound effects, synthesised with WebAudio.
- `game/src/render.js` — everything the player sees, drawn on canvas.
- `game/src/shots.js` — staged screenshot scenes.
- `game/src/main.js` — bootstrap, HUD, shop, and the game loop.

## License

MIT. See [LICENSE](LICENSE).
