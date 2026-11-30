import { describe, expect, it } from 'vitest';
import {
  CRITTER_RISE,
  END_INTERVAL,
  FLAMINGO_PENALTY,
  GATOR_POINTS,
  ROUND_TIME,
  START_INTERVAL,
  UP_TIME,
  createState,
  holeAt,
  popUp,
  popUpInterval,
  step,
  whack,
  type CritterKind,
} from './game';

/** Puts a critter up in the first hole and returns where to click on it. */
function putUp(state: ReturnType<typeof createState>, kind: CritterKind) {
  const hole = state.holes[0];
  hole.critter = { kind, age: 0 };
  return { x: hole.x, y: hole.y - CRITTER_RISE };
}

describe('whack-a-gator', () => {
  it('starts with a grid of empty holes, no score and a full clock', () => {
    const state = createState();
    expect(state.holes).toHaveLength(12);
    expect(state.holes.every((h) => h.critter === null)).toBe(true);
    expect(state.score).toBe(0);
    expect(state.time).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('scores for whacking a gator, and sends it back down', () => {
    const state = createState();
    const { x, y } = putUp(state, 'gator');
    expect(whack(state, x, y)).toBe('gator');
    expect(state.score).toBe(GATOR_POINTS);
    expect(state.holes[0].critter).toBeNull();
  });

  it('costs points for whacking a flamingo', () => {
    const state = createState();
    state.score = 50;
    const { x, y } = putUp(state, 'flamingo');
    expect(whack(state, x, y)).toBe('flamingo');
    expect(state.score).toBe(50 - FLAMINGO_PENALTY);
  });

  it('never takes the score below zero', () => {
    const state = createState();
    state.score = 5;
    const { x, y } = putUp(state, 'flamingo');
    whack(state, x, y);
    expect(state.score).toBe(0);
  });

  it('scores nothing for whacking an empty hole or the space between holes', () => {
    const state = createState();
    const [a, b] = state.holes;
    expect(whack(state, a.x, a.y)).toBeNull();
    a.critter = { kind: 'gator', age: 0 };
    expect(whack(state, (a.x + b.x) / 2, a.y)).toBeNull();
    expect(state.score).toBe(0);
    expect(a.critter).not.toBeNull();
  });

  it('only lets a gator be whacked once', () => {
    const state = createState();
    const { x, y } = putUp(state, 'gator');
    whack(state, x, y);
    expect(whack(state, x, y)).toBeNull();
    expect(state.score).toBe(GATOR_POINTS);
  });

  it('finds the hole under a click on its critter', () => {
    const { holes } = createState();
    expect(holeAt(holes, holes[5].x + 10, holes[5].y - CRITTER_RISE - 10)).toBe(holes[5]);
  });

  it('sinks a critter back down after its time is up', () => {
    const state = createState();
    state.nextPopUp = 100;
    putUp(state, 'gator');
    step(state, UP_TIME / 2);
    expect(state.holes[0].critter).not.toBeNull();
    step(state, UP_TIME / 2);
    expect(state.holes[0].critter).toBeNull();
  });

  it('pops a gator or a flamingo up in an empty hole', () => {
    const state = createState();
    expect(popUp(state, () => 0)).toBe(true);
    expect(state.holes[0].critter?.kind).toBe('flamingo');
    expect(popUp(state, () => 0.99)).toBe(true);
    expect(state.holes[11].critter?.kind).toBe('gator');
  });

  it('pops nothing up when every hole is taken', () => {
    const state = createState();
    for (const hole of state.holes) hole.critter = { kind: 'gator', age: 0 };
    expect(popUp(state, () => 0.5)).toBe(false);
  });

  it('pops critters up as time passes', () => {
    const state = createState();
    step(state, START_INTERVAL, () => 0.5);
    expect(state.holes.some((h) => h.critter)).toBe(true);
  });

  it('pops critters up faster as the round goes on', () => {
    expect(popUpInterval(0)).toBe(START_INTERVAL);
    expect(popUpInterval(ROUND_TIME / 2)).toBeLessThan(START_INTERVAL);
    expect(popUpInterval(ROUND_TIME / 2)).toBeGreaterThan(END_INTERVAL);
    expect(popUpInterval(ROUND_TIME)).toBe(END_INTERVAL);
  });

  it('ends the round when the time runs out, and clears the swamp', () => {
    const state = createState();
    state.time = ROUND_TIME - 0.01;
    putUp(state, 'gator');
    step(state, 0.05);
    expect(state.phase).toBe('over');
    expect(state.time).toBe(ROUND_TIME);
    expect(state.holes.every((h) => h.critter === null)).toBe(true);
  });

  it('ignores whacks once the round is over', () => {
    const state = createState();
    const { x, y } = putUp(state, 'gator');
    state.phase = 'over';
    expect(whack(state, x, y)).toBeNull();
    expect(state.score).toBe(0);
  });
});
