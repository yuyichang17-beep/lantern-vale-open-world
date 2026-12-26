# Lantern Vale — Open World

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yuyichang17-beep/lantern-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yuyichang17-beep/lantern-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

![Lantern Vale village](screenshots/01-village.jpg)

A complete open-world browser game in plain canvas 2D. Five lights have gone
dark across a valley of villages, pine forest, a river with one lantern-lit
bridge, grey peaks, a harbor and a lighthouse. Walk or drive the little red
car, follow five story quests from Emberwick Village to the great lamp, then
keep roaming: coins, landmarks, weather and the turning day all stay alive.

## Play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser. No build step, no network, no external assets — every
script is a local ES module and every sound is synthesised.

```
npx serve game        # or: python3 -m http.server -d game
```

## The world

One connected map (3600 × 2600 paces) joined by roads and signposts:

- **Emberwick Village** — well, market stalls, inn, bakery, smithy, town hall
- **Hollow Windmill** and **Pinewhisper Forest** in the north
- **Lantern Bridge** over the River Lume, the only dry crossing
- **Stormwatch Keep** beneath the **Greyhorn Peaks**
- **Sunmeadow Shrine** among sheep and wildflowers in the south-west
- **Gullhaven Harbor** with dock and boats on the lake
- **Vale Lighthouse**, whose beam sweeps the water after dark

Day turns to night (lamps, windows and headlights answer), weather rolls
through clear, cloudy and rain, and eight named valley folk wander their
home ground with things to say.

## Quests

1. **The Darkening Vale** — speak with Elder Mara by the village well.
2. **Shards of Sunmeadow** — gather 5 glowshards around the shrine.
3. **The Harbor Parcel** — drive Mara's parcel to Gullhaven Harbor.
4. **The Warden's Word** — report to Captain Wren at Stormwatch Keep.
5. **Light the Vale** — climb to the lighthouse and light the great lamp.

Quests and coins pay experience; levels rise as you explore. A golden
beacon, tracker, minimap and edge arrow always point at the objective, and
the big map (M) shows every road and landmark with your route dashed in.

## Controls

| Input | Action |
|---|---|
| W A S D / arrows | walk; drive (W/S throttle, A/D steer) |
| Shift | sprint on foot |
| E | talk · enter/leave the car · continue dialogue |
| Mouse click | walk toward the point · advance dialogue |
| Mouse wheel | zoom the camera |
| M | big map |
| H / N / P | help / mute / pause |

The car runs fast on roads, labours on grass, and is stopped — like boots —
by buildings, trees, rocks, the river and the lake.

## Layout

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/world.js` — seeded terrain, landmarks, roads, water, collision.
- `game/src/render.js` — painting terrain, structures, people, car, weather.
- `game/src/player.js` — walking, sprinting, driving, entering the car.
- `game/src/quests.js` — valley folk, dialogue, the five quests, pickups.
- `game/src/hud.js` — quest tracker, minimap, big map, screens.
- `game/src/input.js` / `game/src/audio.js` — keyboard+mouse, synth sound.
- `game/src/main.js` — state, day/weather cycles, quest flow, frame loop.
- `screenshots/` — four real renders (`?shot=village|drive|night|map`
  presets put the game into each state for the camera).

MIT licensed; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rbnfmykw&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
