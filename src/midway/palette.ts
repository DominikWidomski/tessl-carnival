import { theme } from '../carnival';

const { colors } = theme;

/**
 * The midway map's dusk palette, Neon Shores: a sunset sky over sand and
 * boardwalk, palm trees, pastel art deco booths and neon trim. Tent oranges,
 * peaches, hot pink and cyan come from the carnival theme; the sky, sand,
 * boardwalk and other scenery shades only the map uses live here.
 */
export const palette = {
  sky: '#ff8a5c',
  skyMid: '#c23b8a',
  skyHigh: '#1f0f4a',
  sun: '#ffd36e',
  sunLow: '#ff5fa2',
  cloud: '#ff9cc9',
  cloudShade: '#b8458f',
  haze: '#ffb38a',

  // The names say grass, path and hedge, after the ground tiles in world.ts;
  // here they are sand, boardwalk and a low pastel sea wall.
  grass: '#c99677',
  grassDark: '#c4906c',
  grassEdge: '#7a4c3a',
  grassLight: '#e2b48d',
  path: '#a8714f',
  pathShade: '#7f523b',
  hedge: '#8edcc0',
  hedgeDark: '#5fb39a',
  hedgeLight: '#b9f3dc',
  palm: '#2fae7d',
  palmDark: '#1d7a5c',
  trunk: '#a87a52',
  trunkDark: '#7c5638',
  shadow: 'rgba(30, 8, 50, 0.32)',

  red: colors.stripeA,
  redShade: '#d9562e',
  cream: colors.stripeB,
  creamShade: '#f0c3a6',
  gold: '#ffd36e',
  goldShade: '#e09a3a',
  blue: '#17b8c8',
  blueShade: '#0f8796',
  sky2: colors.water,
  pink: '#ff8fc8',
  pinkShade: '#e0609f',
  purple: '#9b5cff',
  mint: '#9ff0d0',
  mintShade: '#6fd1ad',
  neonPink: colors.accent,
  neonCyan: colors.water,
  wood: colors.wood,
  woodDark: '#6b4429',
  woodLight: '#c08a5e',
  board: '#c8955b',
  metal: '#e9e4f2',
  metalShade: '#b9b0cc',
  ink: colors.background,
  opening: '#2a1238',
  closed: '#8a7cae',
  closedShade: '#6a5d90',
  white: '#ffffff',

  skins: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'],
  hairs: ['#3b2219', '#1b1035', '#a55728', '#e6c35c', '#6b4429'],
  shirts: [colors.water, '#9ff0d0', '#b48ee0', colors.accent, '#17b8c8', colors.stripeB],
  pants: ['#2d3a6b', '#3b2a4f', '#5a4a3a'],
  bunting: [colors.accent, colors.water, '#ffd36e', colors.stripeA],
  balloons: [colors.accent, '#ffd36e', '#9b5cff', colors.water, '#ff8fc8'],
} as const;
