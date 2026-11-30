import { describe, expect, it } from 'vitest';
import {
  ACCELERATION,
  CAR_LENGTH,
  CAR_Y,
  COIN_POINTS,
  LANES,
  MAX_SPEED,
  PIXELS_PER_METRE,
  SPAWN_GAP,
  START_SPEED,
  changeLane,
  createState,
  scoreFor,
  spawnRow,
  speedAt,
  step,
  touchesCar,
  type Item,
} from './game';

/** A `random` that spawns a cone at the top of the right lane and never a coin. */
const quiet = () => 0.99;
const carCentre = CAR_Y + CAR_LENGTH / 2;

describe('ocean drive dash', () => {
  it('starts in the middle lane, at the starting speed, with no score', () => {
    const state = createState();
    expect(state.lane).toBe(1);
    expect(state.speed).toBe(START_SPEED);
    expect(state.score).toBe(0);
    expect(state.items).toEqual([]);
    expect(state.phase).toBe('playing');
  });

  describe('lane changes', () => {
    it('moves one lane left or right', () => {
      const state = createState();
      expect(changeLane(state, -1)).toBe(true);
      expect(state.lane).toBe(0);
      expect(changeLane(state, 1)).toBe(true);
      expect(state.lane).toBe(1);
    });

    it('stays on the road', () => {
      const state = createState();
      state.lane = 0;
      expect(changeLane(state, -1)).toBe(false);
      expect(state.lane).toBe(0);
      state.lane = LANES - 1;
      expect(changeLane(state, 1)).toBe(false);
      expect(state.lane).toBe(LANES - 1);
    });

    it('does nothing once the round is over', () => {
      const state = createState();
      state.phase = 'over';
      expect(changeLane(state, 1)).toBe(false);
      expect(state.lane).toBe(1);
    });
  });

  describe('collisions', () => {
    it('only touches items in the same lane', () => {
      const item: Item = { kind: 'traffic', lane: 1, y: carCentre };
      expect(touchesCar(item, 1)).toBe(true);
      expect(touchesCar(item, 0)).toBe(false);
    });

    it('does not touch items still far up the road', () => {
      expect(touchesCar({ kind: 'traffic', lane: 1, y: 100 }, 1)).toBe(false);
    });

    it('ends the round on hitting traffic', () => {
      const state = createState();
      state.items.push({ kind: 'traffic', lane: 1, y: carCentre });
      step(state, 0.01, quiet);
      expect(state.phase).toBe('over');
    });

    it('ends the round on hitting a cone', () => {
      const state = createState();
      state.items.push({ kind: 'cone', lane: 1, y: carCentre });
      step(state, 0.01, quiet);
      expect(state.phase).toBe('over');
    });

    it('keeps driving past traffic in another lane', () => {
      const state = createState();
      state.items.push({ kind: 'traffic', lane: 0, y: carCentre });
      step(state, 0.01, quiet);
      expect(state.phase).toBe('playing');
    });

    it('stops the road once the round is over', () => {
      const state = createState();
      state.phase = 'over';
      step(state, 1, quiet);
      expect(state.distance).toBe(0);
    });
  });

  describe('coins', () => {
    it('picks up a coin in the car lane and scores it', () => {
      const state = createState();
      state.items.push({ kind: 'coin', lane: 1, y: carCentre });
      step(state, 0.01, quiet);
      expect(state.coins).toBe(1);
      expect(state.items.some((i) => i.kind === 'coin')).toBe(false);
      expect(state.phase).toBe('playing');
      expect(state.score).toBe(scoreFor(state.distance, 1));
    });

    it('leaves a coin in another lane', () => {
      const state = createState();
      state.items.push({ kind: 'coin', lane: 2, y: carCentre });
      step(state, 0.01, quiet);
      expect(state.coins).toBe(0);
    });
  });

  describe('speed-up', () => {
    it('speeds up as the round goes on', () => {
      expect(speedAt(0)).toBe(START_SPEED);
      expect(speedAt(10)).toBe(START_SPEED + ACCELERATION * 10);
      expect(speedAt(10)).toBeGreaterThan(speedAt(5));
    });

    it('never goes past the top speed', () => {
      expect(speedAt(10_000)).toBe(MAX_SPEED);
    });

    it('drives faster after a while', () => {
      const state = createState();
      state.time = 20;
      step(state, 0.01, quiet);
      expect(state.speed).toBe(speedAt(20.01));
      expect(state.speed).toBeGreaterThan(START_SPEED);
    });
  });

  describe('scoring', () => {
    it('is distance in metres plus coins', () => {
      expect(scoreFor(0, 0)).toBe(0);
      expect(scoreFor(PIXELS_PER_METRE * 12.5, 2)).toBe(12 + 2 * COIN_POINTS);
    });

    it('counts the distance driven', () => {
      const state = createState();
      state.lane = 2;
      step(state, 0.05, quiet);
      expect(state.distance).toBeCloseTo(speedAt(0.05) * 0.05);
      expect(state.score).toBe(scoreFor(state.distance, 0));
    });
  });

  describe('traffic', () => {
    it('spawns a new row every SPAWN_GAP pixels of road', () => {
      const state = createState();
      state.untilSpawn = 1;
      step(state, 0.01, quiet);
      expect(state.items).toHaveLength(1);
      expect(state.untilSpawn).toBeGreaterThan(SPAWN_GAP - START_SPEED);
    });

    it('always leaves a lane free, and never puts a coin under traffic', () => {
      for (let seed = 0; seed < 50; seed++) {
        let n = seed;
        const random = () => (n = (n * 9301 + 49297) % 233280) / 233280;
        const row = spawnRow(random);
        const lanes = row.map((i) => i.lane);
        expect(new Set(lanes).size).toBe(lanes.length);
        expect(row.filter((i) => i.kind !== 'coin')).toHaveLength(1);
      }
    });

    it('drops items once they leave the bottom of the road', () => {
      const state = createState();
      state.lane = 2;
      state.items.push({ kind: 'traffic', lane: 0, y: 10_000 });
      step(state, 0.01, quiet);
      expect(state.items).toHaveLength(0);
    });
  });
});
