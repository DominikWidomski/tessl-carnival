import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

/** Seconds in a round. */
export const ROUND_TIME = 30;
/** Seconds a critter stays up before it sinks back down. */
export const UP_TIME = 1.1;
/** Seconds between pop ups at the start of the round, and at the very end. */
export const START_INTERVAL = 1;
export const END_INTERVAL = 0.35;
/** The chance that a pop up is a flamingo instead of a gator. */
export const FLAMINGO_CHANCE = 0.2;
export const GATOR_POINTS = 10;
export const FLAMINGO_PENALTY = 20;
/** How close, in pixels, a click must be to a critter to whack it. */
export const HIT_RADIUS = 48;
/** How far, in pixels, a critter that is up stands above its hole's centre. */
export const CRITTER_RISE = 20;
const HOLE_COLUMNS = [160, 320, 480, 640];
const HOLE_ROWS = [170, 280, 390];
/** Seconds a critter takes to rise out of, or sink into, its hole. */
const RISE_TIME = 0.15;

export type CritterKind = 'gator' | 'flamingo';

export interface Critter {
  kind: CritterKind;
  /** Seconds since it popped up. */
  age: number;
}

export interface Hole {
  x: number;
  y: number;
  critter: Critter | null;
}

export interface Bonk {
  x: number;
  y: number;
  kind: CritterKind;
  age: number;
}

export interface WhackAGatorState {
  holes: Hole[];
  bonks: Bonk[];
  score: number;
  /** Seconds since the round started. */
  time: number;
  /** Seconds until the next pop up. */
  nextPopUp: number;
  phase: 'playing' | 'over';
}

export function createState(): WhackAGatorState {
  const holes = HOLE_ROWS.flatMap((y) => HOLE_COLUMNS.map((x) => ({ x, y, critter: null })));
  return { holes, bonks: [], score: 0, time: 0, nextPopUp: 0.5, phase: 'playing' };
}

/** Seconds between pop ups at `time` seconds into the round: they come faster as it goes on. */
export function popUpInterval(time: number): number {
  const t = Math.min(Math.max(time / ROUND_TIME, 0), 1);
  return START_INTERVAL + (END_INTERVAL - START_INTERVAL) * t;
}

/** Points a whack is worth: gators score, flamingos cost. */
export function pointsFor(kind: CritterKind): number {
  return kind === 'gator' ? GATOR_POINTS : -FLAMINGO_PENALTY;
}

/** The hole whose critter a click at (x, y) would hit, if any. */
export function holeAt(holes: readonly Hole[], x: number, y: number): Hole | undefined {
  return holes.find((h) => Math.hypot(x - h.x, y - (h.y - CRITTER_RISE)) <= HIT_RADIUS);
}

/**
 * Pops a critter up in a random empty hole. `random` returns numbers in [0, 1),
 * like Math.random. Returns false if every hole is taken.
 */
export function popUp(state: WhackAGatorState, random: () => number = Math.random): boolean {
  const empty = state.holes.filter((h) => !h.critter);
  if (empty.length === 0) return false;
  const hole = empty[Math.floor(random() * empty.length)];
  hole.critter = { kind: random() < FLAMINGO_CHANCE ? 'flamingo' : 'gator', age: 0 };
  return true;
}

/**
 * Whacks whatever is up at (x, y). A gator scores, a flamingo costs points, and
 * the score never drops below zero. Returns what was whacked, or null for a miss.
 */
export function whack(state: WhackAGatorState, x: number, y: number): CritterKind | null {
  if (state.phase !== 'playing') return null;
  const hole = holeAt(state.holes, x, y);
  if (!hole?.critter) return null;
  const { kind } = hole.critter;
  state.score = Math.max(0, state.score + pointsFor(kind));
  state.bonks.push({ x: hole.x, y: hole.y, kind, age: 0 });
  hole.critter = null;
  return kind;
}

/** Advances the game by `dt` seconds. */
export function step(
  state: WhackAGatorState,
  dt: number,
  random: () => number = Math.random,
): void {
  for (const bonk of state.bonks) bonk.age += dt;
  state.bonks = state.bonks.filter((b) => b.age < 0.4);

  if (state.phase !== 'playing') return;
  state.time += dt;

  for (const hole of state.holes) {
    if (!hole.critter) continue;
    hole.critter.age += dt;
    if (hole.critter.age >= UP_TIME) hole.critter = null;
  }

  if (state.time >= ROUND_TIME) {
    state.time = ROUND_TIME;
    for (const hole of state.holes) hole.critter = null;
    state.phase = 'over';
    return;
  }

  state.nextPopUp -= dt;
  if (state.nextPopUp <= 0) {
    popUp(state, random);
    state.nextPopUp += popUpInterval(state.time);
  }
}

/** How far out of its hole a critter is, from 0 (hidden) to 1 (all the way up). */
function riseOf(critter: Critter): number {
  return Math.min(critter.age / RISE_TIME, (UP_TIME - critter.age) / RISE_TIME, 1);
}

function drawGator(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  // The theme has no green, so the gator is drawn in its closest earthy colour.
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(x, y, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Snout.
  ctx.fillRect(x - 14, y - 4, 28, 30);
  // Teeth.
  ctx.fillStyle = colors.stripeB;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 12 + i * 7, y + 18);
    ctx.lineTo(x - 9 + i * 7, y + 24);
    ctx.lineTo(x - 6 + i * 7, y + 18);
    ctx.fill();
  }
  // Eyes on top of the head.
  for (const side of [-1, 1]) {
    ctx.fillStyle = colors.stripeB;
    ctx.beginPath();
    ctx.arc(x + side * 13, y - 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.background;
    ctx.beginPath();
    ctx.arc(x + side * 13, y - 16, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlamingo(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.accent;
  // Body, a long neck, and a head.
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 4);
  ctx.quadraticCurveTo(x + 22, y - 20, x + 8, y - 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 6, y - 32, 9, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 34);
  ctx.lineTo(x - 14, y - 26);
  ctx.lineTo(x - 2, y - 28);
  ctx.fill();
  ctx.fillStyle = colors.text;
  ctx.beginPath();
  ctx.arc(x + 8, y - 34, 2, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: WhackAGatorState) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  for (const hole of state.holes) {
    // The swamp hole, with a neon water rim.
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.water;
    ctx.lineWidth = 3;
    ctx.stroke();

    if (hole.critter) {
      // Clip to above the hole's front edge so the critter rises out of the water.
      const top = hole.y - 80;
      ctx.save();
      ctx.beginPath();
      ctx.rect(hole.x - 60, top, 120, hole.y - top);
      ctx.ellipse(hole.x, hole.y, 52, 20, 0, 0, Math.PI);
      ctx.clip();
      const y = hole.y + 30 - riseOf(hole.critter) * (30 + CRITTER_RISE);
      if (hole.critter.kind === 'gator') drawGator(ctx, hole.x, y);
      else drawFlamingo(ctx, hole.x, y);
      ctx.restore();
    }
  }

  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'center';
  for (const bonk of state.bonks) {
    ctx.globalAlpha = 1 - bonk.age / 0.4;
    ctx.fillStyle = bonk.kind === 'gator' ? colors.water : colors.danger;
    const points = pointsFor(bonk.kind);
    ctx.fillText(points > 0 ? `+${points}` : `${points}`, bonk.x, bonk.y - 60 - bonk.age * 60);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(ROUND_TIME - state.time)}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Time's up! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const whackAGator: CarnivalGame = {
  id: 'whack-a-gator',
  name: 'Whack-a-Gator',
  description: 'Whack the gators as they pop out of the swamp. Leave the flamingos alone.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const onDown = (event: PointerEvent) => {
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      whack(
        state,
        ((event.clientX - rect.left) / rect.width) * WIDTH,
        ((event.clientY - rect.top) / rect.height) * HEIGHT,
      );
    };
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(whackAGator.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default whackAGator;
