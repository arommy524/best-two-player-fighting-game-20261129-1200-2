# Ember Clash — Two-Player Fighting Game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arommy524/best-two-player-fighting-game-20261129-1200-2/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arommy524/best-two-player-fighting-game-20261129-1200-2/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game that runs offline in a
desktop browser from static files. Two fighters share one keyboard on one
screen: **Kestrel**, the fast crimson ember-bird, against **Bramble**, the
slow teal thorn-golem with the longer, heavier kick. Best of three rounds,
60 seconds on the clock, 100 health each.

## How to play

Serve the game locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

|  | P1 — Kestrel | P2 — Bramble |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch | F | , |
| Kick | G | . |
| Special | H — ember bolt | / — thorn shot |

**Enter** starts the match, **R** runs it back.

## The fight

- **Frame data with a real difference:** punch is fast (4 startup / 3 active /
  9 recovery, range 52, 6 damage); kick is slower and longer (8 / 4 / 15,
  range 68, 9 damage). Kestrel's punch starts up in 3 frames; Bramble's kick
  hits for 11 at range 76.
- **Projectiles:** ember bolts and thorn shots travel at 7.5 px/frame for 8
  damage, with an 80-frame cooldown — and two enemy projectiles **clash** and
  cancel each other in a burst of light.
- **Feel:** hitstop freezes the action 3–5 frames on a clean hit, the screen
  shakes, hit sparks fly, a block reads as a blue guard shimmer and takes
  only 1 chip damage, and a KO plays out in slow motion.
- **Sound:** every effect is synthesized live with WebAudio — no audio files.

## Layout

- `game/index.html` — the page; `game/src/` holds one job per file:
  `config` (tuning), `fighter` (state machine + frame data), `projectile`,
  `particles`, `stage`, `render`, `game` (the match), `input`, `audio`,
  `shots` (staged screenshots), `main` (bootstrap).
- `screenshots/` — four real renders of the game's own code: title, a
  mid-fight exchange, a projectile clash, and the victory screen.
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` is the kit's
  dossier library, unchanged.

An original game: its own characters, art, sounds and names.
