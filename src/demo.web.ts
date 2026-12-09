import { DEMO_GAMES, Game, Hist } from './data';

// Demo mode adds the sample games (on top of the real listings) and a sample player so the flows can be tried out.
// Online demo: on by default; the choice is kept in the browser.
const KEY = 'goodgame.demoMode';

export function loadDemo(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

export function saveDemo(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // Not saved: the toggle still works until the app is closed.
  }
}

export type Seed = {
  games: Game[];
  joined: Set<string>;
  nextId: string | null;
  score: number;
  hist: Hist[];
  gamesPlayed: number;
};

export function seed(demo: boolean): Seed {
  return demo
    ? {
        games: DEMO_GAMES,
        joined: new Set(['venice']),
        nextId: 'venice',
        score: 92,
        hist: ['ok', 'ok', 'ok', 'late', 'ok', 'ok', 'ok', 'ok', 'ok', null],
        gamesPlayed: 38,
      }
    : {
        games: [],
        joined: new Set(),
        nextId: null,
        score: 0,
        hist: Array(10).fill(null),
        gamesPlayed: 0,
      };
}
