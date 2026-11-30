import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

/** Seconds in a round. */
export const ROUND_TIME = 60;
/** How fast, in pixels per second, the bay scrolls toward the jet ski. */
export const SCROLL_SPEED = 220;
/** How fast, in pixels per second, the jet ski can steer sideways. */
export const STEER_SPEED = 420;
/** Pixels of water between one gate and the next. */
export const GATE_SPACING = 280;
/** Distance between the centres of a gate's two buoys. */
export const GATE_WIDTH = 150;
export const BUOY_RADIUS = 10;
export const SKI_RADIUS = 14;
/** The jet ski stays at this height; the water moves, not the ski. */
export const SKI_Y = HEIGHT - 90;
/** The combo multiplier stops growing here. */
export const MAX_MULTIPLIER = 5;
/** Steering keeps the jet ski this far from the shore on either side. */
const SHORE = 30;
/** How far a new gate's centre can move from the last one's, so every gate is reachable. */
const GATE_DRIFT = 260;
/** The chance that a rock sits in the water between two gates. */
const ROCK_CHANCE = 0.6;

export interface Gate {
  /** The centre of the gate, halfway between its buoys. */
  x: number;
  y: number;
  /** Whether the jet ski has reached the gate's line yet, through it or not. */
  resolved: boolean;
}

export interface Rock {
  x: number;
  y: number;
  radius: number;
}

export interface JetSkiState {
  /** The jet ski's position across the bay. */
  x: number;
  gates: Gate[];
  rocks: Rock[];
  score: number;
  /** Gates passed in a row. */
  combo: number;
  timeLeft: number;
  /** Pixels still to scroll before the next gate comes into view. */
  untilNextGate: number;
  /** How far the water has scrolled, for drawing the ripples. */
  distance: number;
  phase: 'playing' | 'over';
  /** Why the round ended. */
  ending: 'time' | 'crash' | null;
}

export function createState(): JetSkiState {
  return {
    x: WIDTH / 2,
    gates: [],
    rocks: [],
    score: 0,
    combo: 0,
    timeLeft: ROUND_TIME,
    untilNextGate: 0,
    distance: 0,
    phase: 'playing',
    ending: null,
  };
}

/** Moves the jet ski toward `targetX`, no faster than the steering allows, and never onto the shore. */
export function steer(state: JetSkiState, targetX: number, dt: number): void {
  if (state.phase !== 'playing') return;
  const reach = STEER_SPEED * dt;
  const move = Math.max(-reach, Math.min(reach, targetX - state.x));
  state.x = Math.max(SHORE, Math.min(WIDTH - SHORE, state.x + move));
}

/** The combo multiplier for a combo of `combo` gates in a row. */
export function multiplierFor(combo: number): number {
  return Math.max(1, Math.min(combo, MAX_MULTIPLIER));
}

/** Whether a jet ski at `x` goes between the gate's buoys. */
export function isThroughGate(gate: Gate, x: number): boolean {
  return Math.abs(x - gate.x) < GATE_WIDTH / 2;
}

/** The two buoys of a gate. */
export function buoysOf(gate: Gate): { x: number; y: number }[] {
  return [
    { x: gate.x - GATE_WIDTH / 2, y: gate.y },
    { x: gate.x + GATE_WIDTH / 2, y: gate.y },
  ];
}

/** The closest a point comes to the origin while it moves in a straight line from (ax, ay) to (bx, by). */
function closestToOrigin(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/**
 * Whether the jet ski touches a buoy or a rock. With no `fromX` or `scroll` it checks the jet ski
 * at (x, SKI_Y) as things stand. Otherwise it checks the whole frame that just happened: the jet
 * ski steering from `fromX` to `x` while the water scrolled `scroll` pixels, so nothing slips past
 * between one frame and the next.
 */
export function hasCrashed(state: JetSkiState, x = state.x, fromX = x, scroll = 0): boolean {
  const touches = (cx: number, cy: number, radius: number) =>
    closestToOrigin(cx - fromX, cy - scroll - SKI_Y, cx - x, cy - SKI_Y) < SKI_RADIUS + radius;
  return (
    state.gates.some((gate) => buoysOf(gate).some((b) => touches(b.x, b.y, BUOY_RADIUS))) ||
    state.rocks.some((rock) => touches(rock.x, rock.y, rock.radius))
  );
}

/** Scores the gate the jet ski has just reached: a pass builds the combo, a miss breaks it. */
export function resolveGate(state: JetSkiState, gate: Gate): void {
  if (gate.resolved) return;
  gate.resolved = true;
  if (isThroughGate(gate, state.x)) {
    state.combo += 1;
    state.score += multiplierFor(state.combo);
  } else {
    state.combo = 0;
  }
}

/**
 * Puts a new gate at the top of the bay, or `ahead` pixels further down when it should have come
 * into view earlier in a long step, and sometimes a rock in the water above it.
 */
export function spawnGate(state: JetSkiState, random: () => number = Math.random, ahead = 0): void {
  const min = SHORE + GATE_WIDTH / 2;
  const max = WIDTH - SHORE - GATE_WIDTH / 2;
  const last = state.gates.at(-1)?.x ?? WIDTH / 2;
  const low = Math.max(min, last - GATE_DRIFT);
  const high = Math.min(max, last + GATE_DRIFT);
  const gate: Gate = { x: low + random() * (high - low), y: ahead - BUOY_RADIUS, resolved: false };
  state.gates.push(gate);

  if (random() < ROCK_CHANCE) {
    // Halfway to the next gate, and well clear of this gate's line.
    const radius = 14 + random() * 10;
    const side = gate.x < WIDTH / 2 ? 1 : -1;
    const offset = GATE_WIDTH / 2 + radius + 40 + random() * 120;
    const x = Math.max(SHORE, Math.min(WIDTH - SHORE, gate.x + side * offset));
    state.rocks.push({ x, y: gate.y - GATE_SPACING / 2, radius });
  }
}

/**
 * Advances the game by `dt` seconds: scrolls the bay, scores gates and checks for a crash. `fromX`
 * is where the jet ski was before it steered this frame, so a crash during the frame counts too.
 */
export function step(
  state: JetSkiState,
  dt: number,
  random: () => number = Math.random,
  fromX = state.x,
): void {
  if (state.phase !== 'playing') return;

  const scroll = SCROLL_SPEED * dt;
  state.distance += scroll;
  for (const gate of state.gates) gate.y += scroll;
  for (const rock of state.rocks) rock.y += scroll;

  state.untilNextGate -= scroll;
  while (state.untilNextGate <= 0) {
    spawnGate(state, random, -state.untilNextGate);
    state.untilNextGate += GATE_SPACING;
  }

  if (hasCrashed(state, state.x, fromX, scroll)) {
    state.phase = 'over';
    state.ending = 'crash';
    return;
  }

  for (const gate of state.gates) {
    if (gate.y >= SKI_Y) resolveGate(state, gate);
  }

  const offscreen = HEIGHT + 60;
  state.gates = state.gates.filter((g) => g.y < offscreen);
  state.rocks = state.rocks.filter((r) => r.y < offscreen);

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft === 0) {
    state.phase = 'over';
    state.ending = 'time';
  }
}

function draw(ctx: CanvasRenderingContext2D, state: JetSkiState) {
  const { colors } = theme;

  // The bay, with the sunset glowing on the water up ahead.
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  glow.addColorStop(0, colors.stripeA);
  glow.addColorStop(0.35, colors.accent);
  glow.addColorStop(1, colors.surface);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.globalAlpha = 1;

  // Ripples that scroll with the water.
  ctx.strokeStyle = colors.water;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  const rippleGap = 60;
  for (let y = (state.distance % rippleGap) - rippleGap; y < HEIGHT; y += rippleGap) {
    for (let x = ((y / rippleGap) % 2) * 50; x < WIDTH; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 30, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Shores on either side.
  ctx.fillStyle = colors.stripeB;
  ctx.fillRect(0, 0, SHORE - SKI_RADIUS, HEIGHT);
  ctx.fillRect(WIDTH - SHORE + SKI_RADIUS, 0, SHORE - SKI_RADIUS, HEIGHT);

  for (const rock of state.rocks) {
    ctx.fillStyle = colors.wood;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.muted;
    ctx.beginPath();
    ctx.arc(
      rock.x - rock.radius * 0.3,
      rock.y - rock.radius * 0.3,
      rock.radius * 0.35,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  for (const gate of state.gates) {
    const [left, right] = buoysOf(gate);
    if (!gate.resolved) {
      ctx.strokeStyle = colors.text;
      ctx.globalAlpha = 0.35;
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    for (const buoy of [left, right]) {
      ctx.fillStyle = colors.danger;
      ctx.beginPath();
      ctx.arc(buoy.x, buoy.y, BUOY_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors.stripeB;
      ctx.beginPath();
      ctx.arc(buoy.x, buoy.y, BUOY_RADIUS * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wake behind the jet ski.
  ctx.strokeStyle = colors.water;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(state.x - 8, SKI_Y + 18);
  ctx.lineTo(state.x - 26, HEIGHT);
  ctx.moveTo(state.x + 8, SKI_Y + 18);
  ctx.lineTo(state.x + 26, HEIGHT);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // The jet ski: a pointed hull with the rider on top.
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.moveTo(state.x, SKI_Y - SKI_RADIUS - 8);
  ctx.lineTo(state.x + SKI_RADIUS - 2, SKI_Y + 4);
  ctx.lineTo(state.x + SKI_RADIUS - 4, SKI_Y + SKI_RADIUS + 4);
  ctx.lineTo(state.x - SKI_RADIUS + 4, SKI_Y + SKI_RADIUS + 4);
  ctx.lineTo(state.x - SKI_RADIUS + 2, SKI_Y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.text;
  ctx.beginPath();
  ctx.arc(state.x, SKI_Y + 4, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'center';
  ctx.fillText(`Combo x${multiplierFor(state.combo)}`, WIDTH / 2, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(state.timeLeft)}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    const headline = state.ending === 'crash' ? 'Wipeout!' : "Time's up!";
    ctx.fillText(`${headline} You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click or press Space to ride again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const jetSkiSlalom: CarnivalGame = {
  id: 'jet-ski-slalom',
  name: 'Jet Ski Slalom',
  description:
    'Weave a jet ski through the buoy gates across the bay. Gates in a row build a combo.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    // The mouse sets where to steer; holding an arrow key takes over until it's let go.
    let targetX = state.x;
    const keys = { left: false, right: false };

    const restart = () => {
      state = createState();
      targetX = state.x;
      keys.left = false;
      keys.right = false;
      scoreRecorded = false;
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    };
    const onDown = () => {
      if (state.phase === 'over') restart();
    };
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === 'keydown';
      if (event.key === 'ArrowLeft') keys.left = down;
      else if (event.key === 'ArrowRight') keys.right = down;
      else if (down && event.key === ' ' && state.phase === 'over') restart();
      else return;
      event.preventDefault();
    };
    // A key let go while the window is in the background never sends keyup, so forget held keys.
    const onBlur = () => {
      keys.left = false;
      keys.right = false;
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', onBlur);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      if (keys.left !== keys.right) {
        targetX = keys.left ? -WIDTH : WIDTH * 2;
      } else if (Math.abs(targetX - WIDTH / 2) > WIDTH) {
        // An arrow key was just let go: hold course.
        targetX = state.x;
      }
      const fromX = state.x;
      steer(state, targetX, dt);
      step(state, dt, Math.random, fromX);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(jetSkiSlalom.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
    };
  },
};

export default jetSkiSlalom;
