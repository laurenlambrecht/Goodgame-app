import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Game, MetroKey, Sport } from '../data';
import { fb } from '../lib/firebase';
import { dayLabel, parts } from '../when';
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

// Hosted games stay listed until two hours after they start.
const SHOW_AFTER_START = 2 * 3600000;

// Every open game from two hours ago on, soonest first.
export function watchHostedGames(cb: (g: HostedGame[]) => void) {
  const since = Timestamp.fromMillis(Date.now() - SHOW_AFTER_START);
  return onSnapshot(
    query(collection(fb().db, 'games'), where('start', '>=', since), orderBy('start')),
    (s) =>
      cb(
        s.docs
          .map((d) => {
            const x = d.data();
            return { ...(x as Omit<HostedGame, 'id' | 'start'>), id: d.id, start: (x.start as Timestamp).toMillis() };
          })
          .filter((g) => g.status === 'open'),
      ),
    () => cb([]),
  );
}

export async function hostGame(me: Profile, g: NewGame): Promise<string> {
  const ref = await addDoc(collection(fb().db, 'games'), {
    title: g.title.trim(),
    sport: g.sport,
    place: g.place.trim(),
    notes: g.notes.trim(),
    level: g.level.trim(),
    price: g.price.trim(),
    m: g.m,
    lat: g.lat,
    lng: g.lng,
    start: Timestamp.fromMillis(g.start),
    cap: g.cap,
    host: me.uid,
    hostName: me.displayName,
    players: [me.uid],
    people: { [me.uid]: toPerson(me) },
    status: 'open',
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export const joinHosted = (id: string, me: Profile) =>
  updateDoc(doc(fb().db, 'games', id), { players: arrayUnion(me.uid), [`people.${me.uid}`]: toPerson(me) });

export const leaveHosted = (id: string, uid: string) =>
  updateDoc(doc(fb().db, 'games', id), { players: arrayRemove(uid), [`people.${uid}`]: deleteField() });

// Cancelling keeps the doc so joined players' apps drop it cleanly.
export const cancelHosted = (id: string) => updateDoc(doc(fb().db, 'games', id), { status: 'cancelled' });

export const reportHosted = (gameId: string, uid: string, reason: string) =>
  addDoc(collection(fb().db, 'reports'), { gameId, by: uid, reason: reason.trim().slice(0, 300), createdAt: serverTimestamp() });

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
