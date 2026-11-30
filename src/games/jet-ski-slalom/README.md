# Jet Ski Slalom

Ride a jet ski up the bay at sunset and weave through the buoy gates.

## How to play

- The bay scrolls toward you, seen from above. Steer left and right with the
  mouse, or hold the left and right arrow keys.
- Pairs of orange buoys make gates. Ride between a gate's two buoys to pass it.
- Hitting a buoy or a rock wipes you out and ends the round.
- Otherwise the round ends after 60 seconds.
- Click, or press Space, on the game over screen to ride again.

## Scoring

Each gate you pass scores one point times your combo multiplier. The multiplier
is the number of gates you have passed in a row, from x1 up to x5:

| Gate in a row | Points |
| ------------- | ------ |
| 1st           | 1      |
| 2nd           | 2      |
| 3rd           | 3      |
| 4th           | 4      |
| 5th and after | 5      |

Riding past a gate without going between its buoys scores nothing and breaks
the combo, so the next gate you pass starts again at x1. Your final score is
saved to the carnival's score board when the round ends, whether time ran out
or you crashed.

## Files

- `game.ts`: the game logic (`createState`, `steer`, `step`, `resolveGate`,
  `multiplierFor`, `hasCrashed`, `spawnGate`) and the `jetSkiSlalom` entry, the
  default export the midway finds.
- `game.test.ts`: tests for the game logic.
