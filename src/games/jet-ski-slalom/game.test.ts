import { describe, expect, it } from 'vitest';
import {
  BUOY_RADIUS,
  GATE_SPACING,
  GATE_WIDTH,
  MAX_MULTIPLIER,
  ROUND_TIME,
  SCROLL_SPEED,
  SKI_RADIUS,
  SKI_Y,
  STEER_SPEED,
  buoysOf,
  createState,
  hasCrashed,
  multiplierFor,
  resolveGate,
  spawnGate,
  step,
  steer,
  type Gate,
} from './game';

/** A state with no gates coming, so a test only sees what it places. */
function quietState() {
  const state = createState();
  state.untilNextGate = Infinity;
  return state;
}

function gateAt(x: number, y: number, resolved = false): Gate {
  return { x, y, resolved };
}

describe('jet ski slalom', () => {
  it('starts in the middle of the bay with a full clock and no score', () => {
    const state = createState();
    expect(state.x).toBe(400);
    expect(state.score).toBe(0);
    expect(state.combo).toBe(0);
    expect(state.timeLeft).toBe(ROUND_TIME);
    expect(state.phase).toBe('playing');
  });

  describe('steering', () => {
    it('moves toward the target no faster than the steering speed', () => {
      const state = createState();
      steer(state, 0, 0.1);
      expect(state.x).toBeCloseTo(400 - STEER_SPEED * 0.1);
    });

    it('stops at the target rather than overshooting', () => {
      const state = createState();
      steer(state, 410, 1);
      expect(state.x).toBe(410);
    });

    it('keeps the jet ski off the shore', () => {
      const state = createState();
      steer(state, -1000, 10);
      expect(state.x).toBeGreaterThan(0);
      steer(state, 5000, 10);
      expect(state.x).toBeLessThan(800);
    });

    it('does not steer once the round is over', () => {
      const state = createState();
      state.phase = 'over';
      steer(state, 0, 1);
      expect(state.x).toBe(400);
    });
  });

  describe('gates and the combo', () => {
    it('scores a point for passing between the buoys', () => {
      const state = createState();
      resolveGate(state, gateAt(state.x + 20, SKI_Y));
      expect(state.score).toBe(1);
      expect(state.combo).toBe(1);
    });

    it('builds the multiplier with gates in a row', () => {
      const state = createState();
      for (let i = 0; i < 3; i++) resolveGate(state, gateAt(state.x, SKI_Y));
      // 1 + 2 + 3
      expect(state.score).toBe(6);
      expect(state.combo).toBe(3);
    });

    it('caps the multiplier', () => {
      expect(multiplierFor(0)).toBe(1);
      expect(multiplierFor(3)).toBe(3);
      expect(multiplierFor(MAX_MULTIPLIER + 4)).toBe(MAX_MULTIPLIER);
    });

    it('breaks the combo and scores nothing for a missed gate', () => {
      const state = createState();
      resolveGate(state, gateAt(state.x, SKI_Y));
      resolveGate(state, gateAt(state.x, SKI_Y));
      resolveGate(state, gateAt(state.x + GATE_WIDTH, SKI_Y));
      expect(state.score).toBe(3);
      expect(state.combo).toBe(0);
      resolveGate(state, gateAt(state.x, SKI_Y));
      expect(state.score).toBe(4);
    });

    it('scores each gate only once', () => {
      const state = createState();
      const gate = gateAt(state.x, SKI_Y);
      resolveGate(state, gate);
      resolveGate(state, gate);
      expect(state.score).toBe(1);
    });

    it('scores a gate when the water carries it past the jet ski', () => {
      const state = quietState();
      state.gates.push(gateAt(state.x, SKI_Y - 10));
      step(state, 0.01);
      expect(state.score).toBe(0);
      step(state, 0.1);
      expect(state.score).toBe(1);
      expect(state.phase).toBe('playing');
    });
  });

  describe('collisions', () => {
    it('crashes into a buoy', () => {
      const state = createState();
      const gate = gateAt(state.x + GATE_WIDTH / 2 + SKI_RADIUS, SKI_Y);
      state.gates.push(gate);
      expect(buoysOf(gate)[0].x).toBe(state.x + SKI_RADIUS);
      expect(hasCrashed(state)).toBe(true);
    });

    it('slips between the buoys without touching them', () => {
      const state = createState();
      state.gates.push(gateAt(state.x + GATE_WIDTH / 2 - SKI_RADIUS - BUOY_RADIUS - 1, SKI_Y));
      expect(hasCrashed(state)).toBe(false);
    });

    it('crashes into a rock', () => {
      const state = createState();
      state.rocks.push({ x: state.x + 20, y: SKI_Y, radius: 10 });
      expect(hasCrashed(state)).toBe(true);
    });

    it('crashes into a buoy it touches partway through a frame', () => {
      const state = quietState();
      // The jet ski steers 21px right while the buoy drifts 11px down. It is clear of the buoy
      // where the frame starts and where it ends, but not halfway through.
      const dt = 0.05;
      const buoyX = 400;
      state.gates.push(gateAt(buoyX + GATE_WIDTH / 2, SKI_Y + 16, true));
      const fromX = buoyX - 20;
      state.x = buoyX + 1;
      expect(STEER_SPEED * dt).toBeCloseTo(21);
      expect(SCROLL_SPEED * dt).toBeCloseTo(11);
      expect(hasCrashed(state, fromX)).toBe(false);
      step(state, dt, Math.random, fromX);
      expect(hasCrashed(state)).toBe(false);
      expect(state.phase).toBe('over');
      expect(state.ending).toBe('crash');
    });

    it('ends the round on a crash, and scores nothing more', () => {
      const state = quietState();
      state.rocks.push({ x: state.x, y: SKI_Y - 5, radius: 10 });
      state.gates.push(gateAt(state.x, SKI_Y - 1));
      step(state, 0.05);
      expect(state.phase).toBe('over');
      expect(state.ending).toBe('crash');
      expect(state.score).toBe(0);
      const timeLeft = state.timeLeft;
      step(state, 1);
      expect(state.timeLeft).toBe(timeLeft);
    });
  });

  describe('the round', () => {
    it('ends when the time runs out', () => {
      const state = quietState();
      step(state, ROUND_TIME - 1);
      expect(state.phase).toBe('playing');
      step(state, 1);
      expect(state.phase).toBe('over');
      expect(state.ending).toBe('time');
      expect(state.timeLeft).toBe(0);
    });

    it('scrolls the water toward the jet ski', () => {
      const state = quietState();
      state.rocks.push({ x: 100, y: 0, radius: 10 });
      step(state, 0.5);
      expect(state.rocks[0].y).toBe(SCROLL_SPEED * 0.5);
    });

    it('sends a new gate every gate spacing', () => {
      const state = createState();
      const random = () => 0.9;
      step(state, 0.01, random);
      expect(state.gates).toHaveLength(1);
      step(state, (GATE_SPACING / SCROLL_SPEED) * 0.9, random);
      expect(state.gates).toHaveLength(1);
      step(state, (GATE_SPACING / SCROLL_SPEED) * 0.1, random);
      expect(state.gates).toHaveLength(2);
    });

    it('sends the same gates in one long step as in many short ones', () => {
      const random = () => 0.9;
      const long = createState();
      step(long, 3, random);
      const short = createState();
      for (let i = 0; i < 300; i++) step(short, 0.01, random);
      expect(long.gates).toHaveLength(short.gates.length);
      expect(long.gates.map((g) => g.y)).toEqual(
        short.gates.map((g) => g.y).map((y) => expect.closeTo(y, 6)),
      );
      expect(long.untilNextGate).toBeCloseTo(short.untilNextGate);
    });

    it('puts new gates and rocks inside the bay, with the rock clear of its gate', () => {
      for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
        const state = createState();
        spawnGate(state, () => r);
        const [gate] = state.gates;
        expect(gate.x - GATE_WIDTH / 2).toBeGreaterThan(0);
        expect(gate.x + GATE_WIDTH / 2).toBeLessThan(800);
        for (const rock of state.rocks) {
          expect(rock.y).toBeLessThan(gate.y);
          expect(Math.abs(rock.x - gate.x)).toBeGreaterThan(GATE_WIDTH / 2 + rock.radius);
        }
      }
    });
  });
});
