import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const LANES = 3;
export const LANE_WIDTH = 120;
/** The left edge of the road; the beach and the ocean are either side of it. */
export const ROAD_LEFT = (WIDTH - LANES * LANE_WIDTH) / 2;
/** Where the front of the player's car sits; the car never moves up or down. */
export const CAR_Y = HEIGHT - 100;
export const CAR_LENGTH = 70;
/** Road speed, in pixels per second, when a round starts. */
export const START_SPEED = 240;
/** How much the road speeds up each second, in pixels per second. */
export const ACCELERATION = 10;
export const MAX_SPEED = 720;
/** How far the road scrolls, in pixels, between one row of traffic and the next. */
export const SPAWN_GAP = 260;
/** Pixels of road per metre of distance on the score. */
export const PIXELS_PER_METRE = 10;
export const COIN_POINTS = 25;

export type ItemKind = 'traffic' | 'cone' | 'coin';

export interface Item {
  kind: ItemKind;
  lane: number;
  /** The centre of the item, in canvas pixels. Items move down the canvas. */
  y: number;
}

/** How long each kind of item is, top to bottom. */
export const ITEM_LENGTH: Record<ItemKind, number> = {
  traffic: 70,
  cone: 24,
  coin: 24,
};

export interface OceanDriveState {
  lane: number;
  items: Item[];
  speed: number;
  /** Pixels of road driven this round. */
  distance: number;
  /** Pixels of road left before the next row of traffic appears. */
  untilSpawn: number;
  coins: number;
  score: number;
  /** Seconds since the round started, which drives the speed-up. */
  time: number;
  phase: 'playing' | 'over';
}

export function createState(): OceanDriveState {
  return {
    lane: 1,
    items: [],
    speed: START_SPEED,
    distance: 0,
    untilSpawn: SPAWN_GAP,
    coins: 0,
    score: 0,
    time: 0,
    phase: 'playing',
  };
}

/** The road speed `time` seconds into a round. */
export function speedAt(time: number): number {
  return Math.min(START_SPEED + ACCELERATION * time, MAX_SPEED);
}

/** Distance in metres, plus every coin picked up. */
export function scoreFor(distance: number, coins: number): number {
  return Math.floor(distance / PIXELS_PER_METRE) + coins * COIN_POINTS;
}

/** The x of a lane's centre. */
export function laneX(lane: number): number {
  return ROAD_LEFT + LANE_WIDTH * (lane + 0.5);
}

/** Moves one lane left (-1) or right (1), staying on the road. Returns false if the car didn't move. */
export function changeLane(state: OceanDriveState, direction: -1 | 1): boolean {
  if (state.phase !== 'playing') return false;
  const lane = Math.max(0, Math.min(LANES - 1, state.lane + direction));
  if (lane === state.lane) return false;
  state.lane = lane;
  return true;
}

/** Whether an item touches the player's car in `lane`. */
export function touchesCar(item: Item, lane: number): boolean {
  const carCentre = CAR_Y + CAR_LENGTH / 2;
  return (
    item.lane === lane && Math.abs(item.y - carCentre) < (CAR_LENGTH + ITEM_LENGTH[item.kind]) / 2
  );
}

/**
 * One row of road: a car or a cone in one lane, and sometimes a coin in another,
 * so there is always a free lane. `random` returns numbers in [0, 1).
 */
export function spawnRow(random: () => number): Item[] {
  const lane = Math.floor(random() * LANES);
  const y = -ITEM_LENGTH.traffic;
  const row: Item[] = [{ kind: random() < 0.7 ? 'traffic' : 'cone', lane, y }];
  if (random() < 0.6) {
    const coinLane = (lane + 1 + Math.floor(random() * (LANES - 1))) % LANES;
    row.push({ kind: 'coin', lane: coinLane, y });
  }
  return row;
}

/** Advances the game by `dt` seconds. `random` picks where new traffic and coins go. */
export function step(state: OceanDriveState, dt: number, random: () => number = Math.random): void {
  if (state.phase !== 'playing') return;

  state.time += dt;
  state.speed = speedAt(state.time);
  const moved = state.speed * dt;
  state.distance += moved;

  for (const item of state.items) item.y += moved;

  state.untilSpawn -= moved;
  while (state.untilSpawn <= 0) {
    state.items.push(...spawnRow(random));
    state.untilSpawn += SPAWN_GAP;
  }

  const kept: Item[] = [];
  for (const item of state.items) {
    if (touchesCar(item, state.lane)) {
      if (item.kind === 'coin') {
        state.coins += 1;
        continue;
      }
      state.phase = 'over';
    }
    if (item.y - ITEM_LENGTH[item.kind] / 2 < HEIGHT) kept.push(item);
  }
  state.items = kept;

  state.score = scoreFor(state.distance, state.coins);
}

function drawCar(ctx: CanvasRenderingContext2D, x: number, top: number, body: string) {
  const { colors } = theme;
  ctx.fillStyle = body;
  ctx.fillRect(x - 24, top, 48, CAR_LENGTH);
  ctx.fillStyle = colors.background;
  ctx.fillRect(x - 18, top + 14, 36, 12);
  ctx.fillStyle = colors.text;
  ctx.fillRect(x - 20, top + 2, 10, 4);
  ctx.fillRect(x + 10, top + 2, 10, 4);
}

function draw(ctx: CanvasRenderingContext2D, state: OceanDriveState) {
  const { colors } = theme;
  const roadWidth = LANES * LANE_WIDTH;

  // The ocean on the left, the beach either side of the road.
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = colors.water;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 0, ROAD_LEFT - 60, HEIGHT);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.stripeB;
  ctx.fillRect(ROAD_LEFT - 60, 0, 60, HEIGHT);
  ctx.fillRect(ROAD_LEFT + roadWidth, 0, 40, HEIGHT);

  ctx.fillStyle = colors.surface;
  ctx.fillRect(ROAD_LEFT, 0, roadWidth, HEIGHT);

  // Dashed lane lines that scroll with the distance driven.
  ctx.fillStyle = colors.muted;
  const dash = 40;
  const offset = state.distance % (dash * 2);
  for (let lane = 1; lane < LANES; lane++) {
    const x = ROAD_LEFT + lane * LANE_WIDTH - 2;
    for (let y = -dash * 2 + offset; y < HEIGHT; y += dash * 2) {
      ctx.fillRect(x, y, 4, dash);
    }
  }

  for (const item of state.items) {
    const x = laneX(item.lane);
    if (item.kind === 'traffic') {
      drawCar(ctx, x, item.y - ITEM_LENGTH.traffic / 2, colors.danger);
    } else if (item.kind === 'cone') {
      ctx.fillStyle = colors.stripeA;
      ctx.beginPath();
      ctx.moveTo(x, item.y - 12);
      ctx.lineTo(x + 12, item.y + 12);
      ctx.lineTo(x - 12, item.y + 12);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = colors.water;
      ctx.beginPath();
      ctx.arc(x, item.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCar(ctx, laneX(state.lane), CAR_Y, colors.accent);

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, 32);
  ctx.textAlign = 'right';
  ctx.fillText(`Coins ${state.coins}`, WIDTH - 16, 32);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Crash! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Press Space or click to drive again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const oceanDriveDash: CarnivalGame = {
  id: 'ocean-drive-dash',
  name: 'Ocean Drive Dash',
  description: 'Weave a neon convertible through beachfront traffic and grab the coins.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const restart = () => {
      state = createState();
      scoreRecorded = false;
    };
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') {
        event.preventDefault();
        changeLane(state, -1);
      } else if (key === 'arrowright' || key === 'd') {
        event.preventDefault();
        changeLane(state, 1);
      } else if ((key === ' ' || key === 'enter') && state.phase === 'over') {
        event.preventDefault();
        restart();
      }
    };
    const onDown = () => {
      if (state.phase === 'over') restart();
    };
    window.addEventListener('keydown', onKey);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(oceanDriveDash.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default oceanDriveDash;
