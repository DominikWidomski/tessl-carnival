import { describe, expect, it } from 'vitest';
import {
  FLIGHT_TIME,
  RINGS_PER_ROUND,
  SWAY,
  THROWER,
  bottleAt,
  createState,
  step,
  swayAt,
  throwRing,
} from './game';

/** Throws at the given bottle with the hand dead centre, and lets the ring land. */
function throwAt(state: ReturnType<typeof createState>, x: number, y: number) {
  state.time = 0;
  throwRing(state, x, y);
  step(state, FLIGHT_TIME);
}

describe('ring toss', () => {
  it('starts with a full set of rings, no score and a grid of bottles', () => {
    const state = createState();
    expect(state.rings).toBe(RINGS_PER_ROUND);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.bottles).toHaveLength(15);
  });

  it('uses one ring per throw', () => {
    const state = createState();
    expect(throwRing(state, 400, 200)).toBe(true);
    expect(state.rings).toBe(RINGS_PER_ROUND - 1);
    expect(state.ring).not.toBeNull();
  });

  it('throws one ring at a time', () => {
    const state = createState();
    throwRing(state, 400, 200);
    expect(throwRing(state, 400, 200)).toBe(false);
    expect(state.rings).toBe(RINGS_PER_ROUND - 1);
  });

  it('cannot throw once the rings run out', () => {
    const state = createState();
    state.rings = 0;
    expect(throwRing(state, 400, 200)).toBe(false);
    expect(state.ring).toBeNull();
  });

  it('never throws behind the thrower', () => {
    const state = createState();
    throwRing(state, 400, THROWER.y + 100);
    expect(state.ring!.toY).toBeLessThan(THROWER.y);
  });

  it('scores a ring that lands on a bottle neck', () => {
    const state = createState();
    const bottle = state.bottles[0];
    throwAt(state, bottle.x, bottle.y);
    expect(state.score).toBe(bottle.points);
    expect(bottle.ringed).toBe(1);
    expect(state.ring).toBeNull();
  });

  it('scores nothing for a ring that misses every bottle', () => {
    const state = createState();
    throwAt(state, 5, 5);
    expect(state.score).toBe(0);
    expect(state.misses).toHaveLength(1);
  });

  it('keeps the ring in the air until it lands', () => {
    const state = createState();
    const bottle = state.bottles[0];
    state.time = 0;
    throwRing(state, bottle.x, bottle.y);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(0);
    expect(state.ring).not.toBeNull();
  });

  it('scores bottles further back higher', () => {
    const state = createState();
    const [back, middle, front] = [state.bottles[0], state.bottles[5], state.bottles[10]];
    expect(back.y).toBeLessThan(middle.y);
    expect(middle.y).toBeLessThan(front.y);
    expect(back.points).toBe(30);
    expect(middle.points).toBe(20);
    expect(front.points).toBe(10);
  });

  it('lets the sway push a ring off a bottle', () => {
    const state = createState();
    const bottle = state.bottles[10];
    // A quarter of the way through the sway, the hand is at its furthest right.
    state.time = Math.PI / 2 / 2.4;
    expect(swayAt(state.time)).toBeCloseTo(SWAY);
    throwRing(state, bottle.x, bottle.y);
    step(state, FLIGHT_TIME);
    expect(state.score).toBe(0);
  });

  it('finds the bottle under a landing point, and none between bottles', () => {
    const { bottles } = createState();
    expect(bottleAt(bottles, bottles[3].x + 2, bottles[3].y - 2)).toBe(bottles[3]);
    expect(bottleAt(bottles, (bottles[3].x + bottles[4].x) / 2, bottles[3].y)).toBeUndefined();
  });

  it('ends the round when the last ring has landed', () => {
    const state = createState();
    state.rings = 1;
    throwAt(state, 5, 5);
    expect(state.phase).toBe('over');
  });

  it('keeps playing while the last ring is in the air', () => {
    const state = createState();
    state.rings = 1;
    throwRing(state, 5, 5);
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('playing');
  });
});
