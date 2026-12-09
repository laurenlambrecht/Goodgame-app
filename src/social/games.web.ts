// Online demo: hosted games kept in the in-memory demo store instead of Firestore.
import { Game, MetroKey, Sport } from '../data';
import { dayLabel, parts } from '../when';
import { changed, db, later, watch } from './demoStore';
import { Person, Profile, toPerson } from './types';

// games/{id}: a game a player hosts on GoodGame.
export type HostedGame = {
  id: string;
  title: string;
  sport: Sport;
  place: string;
  notes: string;
  level: string;
  price: string; // free text, '' when free
  m: MetroKey;
  lat: number;
  lng: number;
  start: number; // ms since epoch
  cap: number;
  host: string;
  hostName: string;
  players: string[];
  people: Record<string, Person>;
  status: 'open' | 'cancelled';
};

export type NewGame = Pick<HostedGame, 'title' | 'sport' | 'place' | 'notes' | 'level' | 'price' | 'm' | 'lat' | 'lng' | 'start' | 'cap'>;

const SHOW_AFTER_START = 2 * 3600000;

export function watchHostedGames(cb: (g: HostedGame[]) => void) {
  return watch(() => cb(db.games.filter((g) => g.status === 'open' && g.start >= Date.now() - SHOW_AFTER_START).sort((a, b) => a.start - b.start)));
}

let n = 0;
export async function hostGame(me: Profile, g: NewGame): Promise<string> {
  const id = `mine${++n}`;
  const game: HostedGame = {
    ...g,
    title: g.title.trim(),
    place: g.place.trim(),
    notes: g.notes.trim(),
    level: g.level.trim(),
    price: g.price.trim(),
    id,
    host: me.uid,
    hostName: me.displayName,
    players: [me.uid],
    people: { [me.uid]: toPerson(me) },
    status: 'open',
  };
  db.games = [...db.games, game];
  changed();
  // A friend jumps in shortly after you post, like it would on the real app.
  const friend = db.profiles.find((p) => p.uid === 'u2');
  if (friend) later(4000, () => {
    db.games = db.games.map((x) => (x.id === id && x.players.length < x.cap ? { ...x, players: [...x.players, friend.uid], people: { ...x.people, [friend.uid]: toPerson(friend) } } : x));
  });
  return id;
}

const update = (id: string, f: (g: HostedGame) => HostedGame) => {
  db.games = db.games.map((g) => (g.id === id ? f(g) : g));
  changed();
};

export const joinHosted = async (id: string, me: Profile) =>
  update(id, (g) => ({ ...g, players: [...new Set([...g.players, me.uid])], people: { ...g.people, [me.uid]: toPerson(me) } }));

export const leaveHosted = async (id: string, uid: string) =>
  update(id, (g) => {
    const people = { ...g.people };
    delete people[uid];
    return { ...g, players: g.players.filter((p) => p !== uid), people };
  });

export const cancelHosted = async (id: string) => update(id, (g) => ({ ...g, status: 'cancelled' }));

export const reportHosted = async (_gameId: string, _uid: string, _reason: string) => {};

// Hosted game ids are prefixed so they can't clash with listing or demo ids.
export const HOSTED = 'host_';
export const hostedId = (gameId: string) => gameId.slice(HOSTED.length);

// Shapes a hosted game like the rest of the app's games. Times show in the phone's own zone.
export function toGame(h: HostedGame, now = Date.now()): Game {
  return {
    id: HOSTED + h.id,
    sport: h.sport,
    title: h.title,
    place: h.place,
    m: h.m,
    lat: h.lat,
    lng: h.lng,
    day: dayLabel(h.start, now),
    time: parts(h.start).time,
    level: h.level || 'All levels',
    have: h.players.length,
    cap: h.cap,
    price: h.price || undefined,
    hosted: { host: h.host, hostName: h.hostName, players: h.players, notes: h.notes, start: h.start },
  };
}
