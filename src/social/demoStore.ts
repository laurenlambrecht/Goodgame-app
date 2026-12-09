// Online demo only: an in-memory stand-in for Firebase, so the browser demo opens straight into a
// signed-in sample player with friends, game chats and a hosted game. Nothing is saved; a reload starts fresh.
import { MetroKey, Sport } from '../data';
import type { HostedGame } from './games';
import { Friendship, Group, Message, Person, Profile, toPerson } from './types';

const MIN = 60000;
const now = Date.now();

export const ME = 'me';

const profiles: Profile[] = [
  { uid: ME, displayName: 'Asher Cole', username: 'asher', color: '#56d57b', metro: 'LA', sports: ['Basketball', 'Volleyball', 'Tennis'], bio: 'Weeknight hoops, weekend sand volleyball. Always down for a run.' },
  { uid: 'u1', displayName: 'Maya Chen', username: 'mayac', color: '#f09065', metro: 'LA', sports: ['Volleyball', 'Soccer'], bio: '' },
  { uid: 'u2', displayName: 'Andre Brooks', username: 'dre.b', color: '#8cc8f5', metro: 'LA', sports: ['Basketball'], bio: '' },
  { uid: 'u3', displayName: 'Sofia Alvarez', username: 'sofi_a', color: '#f1d35d', metro: 'LA', sports: ['Soccer', 'Pickleball'], bio: '' },
  { uid: 'u4', displayName: 'Kai Thompson', username: 'kai.t', color: '#c3a7ff', metro: 'LA', sports: ['Basketball', 'Tennis'], bio: '' },
  // Players you can find with search and add.
  { uid: 'u5', displayName: 'Jordan Reyes', username: 'jordanhoops', color: '#6fd3b5', metro: 'LA', sports: ['Basketball'], bio: '' },
  { uid: 'u6', displayName: 'Priya Patel', username: 'priya.p', color: '#f09065', metro: 'CLA', sports: ['Tennis', 'Pickleball'], bio: '' },
  { uid: 'u7', displayName: 'Marcus Lee', username: 'marcus_l', color: '#8cc8f5', metro: 'LA', sports: ['Soccer'], bio: '' },
  { uid: 'u8', displayName: 'Emma Garcia', username: 'emmag', color: '#c3e25a', metro: 'SF', sports: ['Volleyball'], bio: '' },
  { uid: 'u9', displayName: 'Tyler Kim', username: 'tkim', color: '#f1d35d', metro: 'CLA', sports: ['Basketball', 'Soccer'], bio: '' },
];
const P = (uid: string): Person => toPerson(profiles.find((p) => p.uid === uid)!);

const fr = (a: string, b: string, status: Friendship['status'], requester: string): Friendship => {
  const members = [a, b].sort() as [string, string];
  return { id: members.join('_'), members, requester, status, people: { [a]: P(a), [b]: P(b) } };
};

type Db = {
  signedIn: boolean;
  profiles: Profile[];
  friendships: Friendship[];
  groups: Group[];
  messages: Record<string, Message[]>;
  games: HostedGame[];
  avatars: Record<string, string | null>;
};

const msgs = (gid: string, rows: [string, string, number][]): Message[] =>
  rows.map(([uid, text, ago], i) => ({ id: `${gid}-m${i}`, uid, name: P(uid).name, text, at: now - ago * MIN }));

const g1 = msgs('g1', [
  ['u2', 'Running it back Thursday? Courts were packed last week', 95],
  [ME, 'I’m in. Bringing a ball', 90],
  ['u4', 'Same, might be 10 min late', 70],
  ['u2', 'Let’s get there by 6:45 to grab the full court', 12],
]);
const g2 = msgs('g2', [
  ['u1', 'Net is up by tower 26', 300],
  ['u3', 'On my way!', 280],
  [ME, 'Save me a spot, 10 min out', 275],
]);
const g3 = msgs('g3', [
  ['u4', 'Anyone want to hit Saturday morning?', 1500],
  [ME, 'Yes! 9AM at the Claremont courts?', 1490],
  ['u4', 'Perfect, I’ll book court 3', 1480],
]);

const group = (id: string, title: string, sport: Sport, place: string, schedule: string, members: string[], m: Message[]): Group => {
  const last = m[m.length - 1];
  return {
    id,
    title,
    sport,
    place,
    schedule,
    createdBy: ME,
    members,
    people: Object.fromEntries(members.map((u) => [u, P(u)])),
    lastMessage: `${last.name}: ${last.text}`,
    lastAt: last.at,
  };
};

const at = (days: number, h: number, min = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, min, 0, 0);
  return d.getTime();
};

const hosted = (
  id: string,
  host: string,
  players: string[],
  g: { title: string; sport: Sport; place: string; notes: string; level: string; price: string; m: MetroKey; lat: number; lng: number; start: number; cap: number },
): HostedGame => ({
  ...g,
  id,
  host,
  hostName: P(host).name,
  players,
  people: Object.fromEntries(players.map((u) => [u, P(u)])),
  status: 'open',
});

export const db: Db = {
  signedIn: true,
  profiles,
  friendships: [fr(ME, 'u1', 'accepted', ME), fr(ME, 'u2', 'accepted', 'u2'), fr(ME, 'u3', 'accepted', ME), fr(ME, 'u4', 'accepted', ME), fr(ME, 'u5', 'pending', 'u5')],
  groups: [
    group('g1', 'Thursday night hoops', 'Basketball', 'Pan Pacific Park', 'Thursdays · 7PM', [ME, 'u2', 'u4'], g1),
    group('g2', 'Sunday sand volleyball', 'Volleyball', 'Santa Monica Beach', 'Sundays · 10AM', [ME, 'u1', 'u3'], g2),
    group('g3', 'Saturday tennis', 'Tennis', 'Claremont Colleges courts', 'Saturdays · 9AM', [ME, 'u4'], g3),
  ],
  messages: { g1, g2, g3 },
  games: [
    hosted('h1', 'u2', ['u2', 'u4', 'u1'], { title: 'Saturday 5v5 run', sport: 'Basketball', place: 'Pan Pacific Park', notes: 'Full court, winners stay on.', level: 'Intermediate', price: '', m: 'LA', lat: 34.0763, lng: -118.3567, start: at(2, 18, 30), cap: 10 }),
    hosted('h2', 'u6', ['u6', 'u9'], { title: 'Doubles tennis', sport: 'Tennis', place: 'Pomona College courts', notes: 'Bring a can of balls if you have one.', level: 'All levels', price: '', m: 'CLA', lat: 34.0975, lng: -117.7108, start: at(1, 16), cap: 4 }),
    hosted('h3', 'u9', ['u9', 'u7', 'u3'], { title: '7v7 on the turf', sport: 'Soccer', place: 'Claremont McKenna field', notes: 'Pinnies provided.', level: 'All levels', price: '', m: 'CLA', lat: 34.1017, lng: -117.7067, start: at(3, 17), cap: 14 }),
  ],
  avatars: {},
};

// ---- tiny pub/sub so watchers update like Firestore snapshots ----
const subs = new Set<() => void>();
export const changed = () => setTimeout(() => subs.forEach((f) => f()), 0);
export function watch(f: () => void) {
  subs.add(f);
  setTimeout(f, 0);
  return () => {
    subs.delete(f);
  };
}

export const later = (ms: number, f: () => void) => setTimeout(() => {
  f();
  changed();
}, ms);
