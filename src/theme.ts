import { createContext } from 'react';

// Colors from the GoodGame landing page: black, yellow and cream.
export const C = {
  ink: '#0a0908', // text and borders on light surfaces
  paper: '#f1d7bb', // cream: text on dark, sheet background
  screen: '#0a0908', // app background
  mute: '#6e6658',
  muteD: '#a39a8a', // muted text on dark
  line: '#e3d2ba',
  edge: '#3a3320', // borders on dark
  bg: '#0a0908',
  g: '#f7ca3c', // brand yellow (accent)
  gd: '#9c7a10', // darker yellow: pressed shadows, accent text on light
  gt: '#fbe9a6',
  o: '#ff9b50',
  ot: '#ffe0c9',
  b: '#78c7fd',
  bt: '#d1ecff',
  y: '#f1d35d',
  yt: '#f9efc9',
  green: '#56d57b',
  greenT: '#d1f2d7',
  t: '#c3e25a', // tennis ball
  tt: '#eef6cc',
  danger: '#ffcfca',
  miss: '#e85854',
  eyebrowG: '#f7ca3c',
  score: '#f7ca3c',
  hero: '#17150f', // dark cards on the black background
  dark: '#2a261d',
  barTrack: '#34302a',
  tabMute: '#8f877a',
  body: '#55504a',
  bodyD: '#c9c0b2',
  white: '#fbf1e4', // light cards
};

// True when text sits on a dark surface. The app background is dark; light cards and sheets reset it.
export const OnDark = createContext(false);

/** Rough check for whether a background color is dark, so text on it can switch to cream. */
export function isDark(hex: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const l = 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return l < 110;
}

export type Weight = 400 | 500 | 600 | 700 | 800 | 900;

// Body text in Barlow; bold headings in Barlow Condensed, like the landing page.
const SANS: Record<Weight, string> = {
  400: 'Barlow_400Regular',
  500: 'Barlow_500Medium',
  600: 'Barlow_600SemiBold',
  700: 'Barlow_700Bold',
  800: 'BarlowCondensed_800ExtraBold',
  900: 'BarlowCondensed_800ExtraBold',
};
// Labels and numbers: letter-spaced condensed caps.
const MONO: Record<Weight, string> = {
  400: 'BarlowCondensed_600SemiBold',
  500: 'BarlowCondensed_600SemiBold',
  600: 'BarlowCondensed_600SemiBold',
  700: 'BarlowCondensed_700Bold',
  800: 'BarlowCondensed_700Bold',
  900: 'BarlowCondensed_700Bold',
};

export const font = (w: Weight = 400, mono = false) => (mono ? MONO[w] : SANS[w]);
