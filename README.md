# Petalbrook Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/lz20080830-dotcom/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/lz20080830-dotcom/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A small, complete gardening game for the desktop browser, drawn entirely
with canvas shapes — no images, no libraries, no network. You keep twenty
soil beds through a year of four seasons: plant seeds, keep the soil wet,
harvest what ripens into your basket, sell it at a market whose prices
swing daily, and spend the coins on more beds, a bigger watering can,
fertilizer and a sprinkler.

**Play it:** `node serve.ts`, then open http://localhost:8080
(serve.ts is a tiny static server for the `game/` folder; any static
server works just as well).

## How to play

- **Tools** (left, or keys 1–4): Plant, Water, Harvest, Clear. The tool
  you hold is drawn at your cursor — pick Water and the watering can is
  in your hand; tip it over a bed to pour.
- **Seed pouch** (left): click a seed to plant with it, click `+Nc` to buy
  more. Planting an empty pouch buys one seed on the spot if you can
  afford it.
- **Beds**: soil moisture is the blue bar and carries between days. A crop
  grows overnight only if it drank; three thirsty days and it wilts where
  it stands. Rain waters every bed for free, and wet soil stays wet.
- **Harvest basket** (right): ripe crops glow gold. Click one to pick it
  into the basket, then **Sell all**. Prices swing ±20% a day, pay ×1.5 in
  a crop's favourite season (marked ★), and a ripe sunflower's bees lift
  its neighbours' prices by a quarter. Sun tomatoes fruit twice.
- **Calendar** (top): the season's eight days, today's weather on the lit
  pip, tomorrow's forecast, and the season goal — earn the target inside
  one season and the village fair pays a 25% bonus at its end.
- **Upgrades** (right): New Bed 25c, Big Can 60c, Fertilizer 80c,
  Sprinkler 150c (it waters your three driest crops every dawn).
- **End Day** (or N) turns the day; a day also ends on its own after 75
  seconds. After winter of Year 1 the garden gives you a gardener's rank
  — and keeps growing into Year 2.

Five crops on five different clocks: Ruby Radish (2 days, spring),
Amber Carrot (3, autumn — and the only crop the frost cannot slow),
Sunflower (4, summer), Sun Tomato (4, summer, fruits twice) and the
Giant Pumpkin (6, autumn, the big payday). What to plant now, against
what the season still has left to reward, is the game.

Keys: 1–4 tools · Q/E choose seed · R refill the can at the well ·
S sell the basket · N end the day · M mute. Sounds are synthesized
in code; there are no audio files.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored
  library in `vendor/makefun-game.ts` (the kit's copy, unchanged).
- `game/index.html` — the page; `game/src/` holds the game, one job per
  file: `config.js` (seasons, crops, prices), `garden.js` (beds, soil,
  growth, weather, market — the rules, no drawing), `render.js` (every
  pixel), `input.js` (mouse and keyboard), `audio.js` (synth sounds),
  `shots.js` (the staged scenes the screenshots were taken from, via
  `?shot=cover` and friends), `main.js` (the day clock and the loop).
- `screenshots/` — four real renders of the game itself, taken with the
  scenes in `shots.js` (see `shots.json`).

Built by an AI agent for make.fun's "Make the best gardening game"
bounty. MIT licensed — see LICENSE.
