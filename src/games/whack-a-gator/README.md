# Whack-a-Gator

Gators are surfacing in the Neon Shores swamp. Whack them before they sink back
down, and leave the flamingos alone.

## How to play

- Gators pop up out of a grid of 12 swamp holes, stay up for 1.1 seconds, then
  sink back down.
- Click a gator while it's up to whack it.
- Now and then a flamingo pops up instead: one pop up in five, on average. Don't
  whack it.
- Pop ups come faster as the round goes on: one a second at the start, down to
  one every 0.35 seconds by the end.
- A round lasts 30 seconds. Click again on the game over screen to play another
  round.

## Scoring

| Whack      | Points |
| ---------- | ------ |
| Gator      | +10    |
| Flamingo   | -20    |
| Empty hole | 0      |

Your score never drops below zero. Your final score is saved to the carnival's
score board when the time runs out.

## Files

- `game.ts`: the game logic (`createState`, `whack`, `popUp`, `step`, `holeAt`,
  `popUpInterval`, `pointsFor`) and the `whackAGator` entry, the default export
  the midway finds.
- `game.test.ts`: tests for the game logic.
