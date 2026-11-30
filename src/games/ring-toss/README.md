# Ring Toss

Land rings on the necks of the bottles at the back of the booth.

## How to play

- Move the mouse to aim, and click to throw a ring. The circle shows where the
  ring will land.
- Your hand sways from side to side, up to 24 px either way, so time your throw.
- You throw one ring at a time, and have 8 rings a round. The round ends when the
  last ring has landed.
- Click again on the game over screen to play another round.

## Scoring

A ring scores when it lands close enough to a bottle's neck. Bottles further
back score more, and have a smaller neck to land on:

| Row    | Points | Neck  |
| ------ | ------ | ----- |
| Back   | 30     | 9 px  |
| Middle | 20     | 11 px |
| Front  | 10     | 13 px |

A ring that lands anywhere else scores nothing. Your final score is saved to the
carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `throwRing`, `step`, `bottleAt`,
  `swayAt`) and the `ringToss` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
