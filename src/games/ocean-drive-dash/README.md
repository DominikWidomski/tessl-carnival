# Ocean Drive Dash

Drive a neon convertible up a three-lane beachfront road at night, dodging the
traffic and cones and picking up neon coins.

## How to play

- Press the left and right arrow keys, or A and D, to change lane. You move one
  lane at a time and can't leave the road.
- Oncoming traffic and cones come down the road, one per row, so there is always
  a free lane. Hitting traffic or a cone ends the round.
- Neon coins appear in the lanes. Drive over one to pick it up.
- The road starts at 240 px a second and speeds up by 10 px a second every
  second, up to 720 px a second.
- On the game over screen, press Space or Enter, or click, to drive again.

## Scoring

Your score is the distance you drove plus your coins:

- 1 point for every metre of road (10 px), rounded down.
- 25 points for every coin.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `changeLane`, `step`, `speedAt`,
  `scoreFor`, `touchesCar`, `spawnRow`) and the `oceanDriveDash` entry, the
  default export the midway finds.
- `game.test.ts`: tests for the game logic.
