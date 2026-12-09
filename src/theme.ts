import { createContext } from 'react';

// "Night Court" palette: warm charcoal, cream text, yellow only where it matters.
export const C = {
  ink: '#1b1915', // text on yellow and other bright fills
  paper: '#f6efe3', // cream: main text on dark
  screen: '#1b1915', // app background
  card: '#26231f', // cards, sheets, tab bar
  mute: '#6e6658', // muted text on light fills
  muteD: '#a9a196', // muted text on dark
  line: '#38342d', // dividers and tracks
  edge: '#38342d', // card borders
  bg: '#1b1915',
  g: '#f6c945', // brand yellow: main buttons, selected tab, your chat bubbles
  gd: '#b58a12', // darker yellow: button shadows
  gt: '#3b3322', // yellow-tinted card
  o: '#f09065', // basketball
  ot: '#ffe0c9',
  b: '#8cc8f5', // volleyball
  bt: '#d1ecff',
  teal: '#6fd3b5', // pickleball
  tealT: '#d3f4ea',
  y: '#f1d35d',
  yt: '#f9efc9',
  green: '#56d57b', // soccer
  greenT: '#d1f2d7',
  t: '#c3e25a', // tennis ball
  tt: '#eef6cc',
  danger: '#ffcfca',
  miss: '#e85854',
  eyebrowG: '#f6c945',
  score: '#f6c945',
  hero: '#26231f',
  dark: '#322e28', // buttons on cards
  barTrack: '#38342d',
  tabMute: '#a9a196',
  body: '#55504a', // body text on light fills
  bodyD: '#d9d0c2', // body text on dark
  white: '#fffaf2', // text on dark fills
};

// True when text sits on a dark surface. The app is dark; bright fills (yellow buttons, sport tiles) reset it.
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
