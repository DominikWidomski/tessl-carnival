/**
 * The carnival's colours, fonts and sizes. Games draw with these rather than
 * their own values, so every booth on the midway looks like it belongs.
 */
export const theme = {
  colors: {
    // Neon Shores: a night sky, hot pink and electric cyan neon, a sunset
    // orange, and pastel art deco peach for the surfaces neon sits on.
    background: '#170b33',
    surface: '#3b1d6e',
    text: '#fff4fa',
    muted: '#c7b5f2',
    accent: '#ff3fb4',
    danger: '#ff6a3d',
    stripeA: '#ff7a4d',
    stripeB: '#ffe3cf',
    water: '#2fe6e6',
    wood: '#9a6a4c',
  },
  font: {
    family: '"Futura", "Century Gothic", "Avenir Next", "Trebuchet MS", system-ui, sans-serif',
    small: 14,
    body: 18,
    title: 32,
  },
  radius: 12,
  canvas: {
    width: 800,
    height: 500,
  },
} as const;

/** Canvas font string, e.g. canvasFont('title') → 'bold 32px "Futura", …'. */
export function canvasFont(size: 'small' | 'body' | 'title', weight: 'normal' | 'bold' = 'normal') {
  return `${weight} ${theme.font[size]}px ${theme.font.family}`;
}

/** Exposes the theme to CSS as custom properties, e.g. --color-accent. */
export function applyTheme(root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--color-${name}`, value);
  }
  root.style.setProperty('--font-family', theme.font.family);
  root.style.setProperty('--radius', `${theme.radius}px`);
}
