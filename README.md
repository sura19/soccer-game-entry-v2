# Derby Kampung — Warung Kopi FC vs Kampung United

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/sura19/soccer-game-entry-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/sura19/soccer-game-entry-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 7v7 arcade soccer game, played in a desktop browser from its own files —
no network, no build step. Warung Kopi FC defends the last cup of coffee in
the kampung against Kampung United, over two 45-minute halves.

## Play it

Serve `game/` with any static server (for example `node serve.ts` if you have
one handy, or `python3 -m http.server` inside `game/`) and open
`http://localhost:8080`. Press **Enter** for kick-off.

## Controls

| Input | Does |
|---|---|
| WASD / arrow keys | Move the controlled player (gold ring) |
| X | Pass to the best-placed team-mate ahead of you |
| Mouse click | Pass toward the clicked spot's nearest team-mate |
| Space (hold, release) | Charge and shoot — the harder the hold, the higher and faster the shot |
| Shift | Sprint (drains stamina; gassed players jog) |
| Z | Tackle lunge when defending |
| R | Restart the match |
| P | Pause · M — mute |

Touch: left half is a virtual stick, right half has PASS and SHOOT buttons.

## What is in the game

- **A complete match**: pitch with marked areas, two goals with nets, two
  teams in readable kits, a ball that reads at speed, a scoreboard with the
  clock, half-time, and a full-time screen with scorers and stats (shots,
  pass accuracy, possession).
- **Depth**: passing that leads the receiver, pressing that wins the ball
  back, charged shots that rise, stamina that punishes endless sprinting,
  a diving goalkeeper, and team-mates who hold a shape and make runs.
- **Feel**: a pass that travels on a dotted line to a ringed receiver, a
  shot that climbs off its shadow, and a crowd that jumps and throws
  confetti when the ball crosses the line.
- **Sound**: whistle, kicks and a crowd cheer, all synthesized with
  WebAudio — no audio files.

## Structure

| File | One job |
|---|---|
| `game/index.html` | The page and the canvas |
| `game/src/config.js` | Pitch, teams, rosters, tuning numbers |
| `game/src/random.js` | Seeded generator for repeatable moments |
| `game/src/input.js` | Keyboard, mouse and touch |
| `game/src/physics.js` | The ball: roll, flight, bounce, goals |
| `game/src/players.js` | The footballers: running, stamina, trapping |
| `game/src/team-ai.js` | Shape, pressing, and building a move |
| `game/src/match.js` | Clock, halves, goals, stats |
| `game/src/crowd.js` | The stands and the confetti |
| `game/src/pitch.js` | The ground: stripes, lines, goals, boards |
| `game/src/render.js` | Everything the eye sees |
| `game/src/audio.js` | Synthesized sounds |
| `game/src/shots.js` | Scripted moments for the screenshots |
| `game/src/main.js` | The game loop |
| `main.ts` | Hands the game in (Node 22, stdlib only) |

## Screenshots

Four renders of the game itself: kick-off, a pass being shaped, a goal with
the crowd erupting, and the full-time screen. Taken with `?shot=kickoff`,
`?shot=pass`, `?shot=goal` and `?shot=fulltime` (seed 1).
