# NEON VOID — a neon space shooter

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hadiba924-prog/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hadiba924-prog/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**NEON VOID** is a vertical neon space shooter, built for the
[make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).
Fly the interceptor through a parallax starfield, blast five kinds of enemy
ships, chain kills into a x5 combo, grab power-ups — spread shot, rapid fire,
shield, extra life — and survive the capital ship that arrives every fifth wave.

## How to play

- **Move** — WASD, arrow keys, or the mouse (the ship follows your pointer).
- **Fire** — hold Space or the mouse button.
- **Pause** — P or Esc.
- **Start / restart** — Space, Enter, or click.

Enemies: **drifters** (slow darts), **weavers** (fast sine flyers), **divers**
(they lock on and dive at you), **gunners** (they shoot back), **asteroids**
(tanky tumbling rocks), and every 5th wave a **capital ship boss** with a health
bar and radial bullet bursts. Kills within 2.5 seconds of each other raise your
combo multiplier up to x5; clearing a wave pays a bonus of 250 × wave number.

## Tech

- Pure canvas 2D, no libraries, no build step, no network requests.
- Sound is synthesised live with WebAudio — no audio files.
- Fixed 1280×720 logical playfield, scaled to the window; deterministic seeded
  runs (`?seed=N`) and staged screenshot scenes (`?shot=start|play|wave|end`).
- `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.

## Play it

Serve `game/` with any static server and open `index.html`, for example:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## License

MIT — see [LICENSE](LICENSE).
