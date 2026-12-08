import Storage from 'expo-sqlite/kv-store';
import { DEMO_GAMES, Game, Hist } from './data';
import { realGames } from './listings';

// Demo mode fills the app with the sample games and a sample player so the flows can be tried out.
// Off by default; the choice is saved on the device.
const KEY = 'goodgame.demoMode';

export function loadDemo(): boolean {
  try {
    return Storage.getItemSync(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveDemo(on: boolean) {
  try {
    Storage.setItemSync(KEY, on ? '1' : '0');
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
        games: [...DEMO_GAMES, ...realGames()],
        joined: new Set(['venice']),
        nextId: 'venice',
        score: 92,
        hist: ['ok', 'ok', 'ok', 'late', 'ok', 'ok', 'ok', 'ok', 'ok', null],
        gamesPlayed: 38,
      }
    : {
        games: realGames(),
        joined: new Set(),
        nextId: null,
        score: 0,
        hist: Array(10).fill(null),
        gamesPlayed: 0,
      };
}
