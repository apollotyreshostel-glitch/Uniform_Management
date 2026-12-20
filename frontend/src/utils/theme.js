// Converts hex color to RGB triplet and builds a full Tailwind shade palette

function hexToRgb(hex) {
  const clean = (hex || '#6d28d9').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function mixRgb(c1, c2, weight) {
  return {
    r: Math.round(c1.r * (1 - weight) + c2.r * weight),
    g: Math.round(c1.g * (1 - weight) + c2.g * weight),
    b: Math.round(c1.b * (1 - weight) + c2.b * weight),
  };
}

function toTriplet({ r, g, b }) {
  return `${r} ${g} ${b}`;
}

const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 12, g: 10, b: 24 };

export function applyThemeColors(primaryHex, secondaryHex) {
  const root = document.documentElement;
  const base = hexToRgb(primaryHex || '#6d28d9');
  const sec = hexToRgb(secondaryHex || '#8b5cf6');

  root.style.setProperty('--brand-50', toTriplet(mixRgb(base, WHITE, 0.94)));
  root.style.setProperty('--brand-100', toTriplet(mixRgb(base, WHITE, 0.86)));
  root.style.setProperty('--brand-200', toTriplet(mixRgb(base, WHITE, 0.72)));
  root.style.setProperty('--brand-300', toTriplet(mixRgb(base, WHITE, 0.52)));
  root.style.setProperty('--brand-400', toTriplet(mixRgb(base, WHITE, 0.28)));
  root.style.setProperty('--brand-500', toTriplet(mixRgb(base, WHITE, 0.12)));
  root.style.setProperty('--brand-600', toTriplet(base));
  root.style.setProperty('--brand-700', toTriplet(mixRgb(base, BLACK, 0.12)));
  root.style.setProperty('--brand-800', toTriplet(mixRgb(base, BLACK, 0.26)));
  root.style.setProperty('--brand-900', toTriplet(mixRgb(base, BLACK, 0.42)));

  root.style.setProperty('--accent-500', toTriplet(sec));
  root.style.setProperty('--accent-600', toTriplet(mixRgb(sec, BLACK, 0.14)));
}

export const THEME_PRESETS = [
  {
    id: 'violet',
    name: 'Royal Violet',
    primary: '#7c3aed',
    secondary: '#a78bfa',
    description: 'Signature white & violet enterprise theme',
  },
  {
    id: 'indigo',
    name: 'Midnight Indigo',
    primary: '#4f46e5',
    secondary: '#818cf8',
    description: 'Crisp SaaS indigo palette',
  },
  {
    id: 'plum',
    name: 'Orchid Plum',
    primary: '#9333ea',
    secondary: '#c084fc',
    description: 'Vibrant modern purple accent',
  },
  {
    id: 'teal',
    name: 'Nordic Teal',
    primary: '#0d9488',
    secondary: '#2dd4bf',
    description: 'Clean operational teal contrast',
  },
  {
    id: 'slate',
    name: 'Executive Slate',
    primary: '#334155',
    secondary: '#64748b',
    description: 'Minimal monochrome executive feel',
  },
];
