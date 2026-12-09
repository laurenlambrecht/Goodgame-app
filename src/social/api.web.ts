// Online demo: the same functions as api.ts, backed by the in-memory demo store (no Firebase).
import { Sport } from '../data';
import { changed, db, later, ME, watch } from './demoStore';
import { Friendship, Group, Message, Person, Profile, toPerson } from './types';

const me = () => db.profiles.find((p) => p.uid === ME)!;

// ---------- Auth ----------
// Any sign-in or sign-up puts you back in as the sample player.
const enter = async () => {
  db.signedIn = true;
  changed();
};
export const signUp = (_email: string, _password: string) => enter();
export const signIn = (_id: string, _password: string) => enter();
export const resetPassword = async (_email: string) => {};
export const signOut = async () => {
  db.signedIn = false;
  changed();
};

export function friendlyError(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.';
}

// ---------- Profiles ----------
export function watchProfile(uid: string, cb: (p: Profile | null) => void) {
  return watch(() => cb(db.profiles.find((p) => p.uid === uid) ?? null));
}

export async function saveProfile(p: Profile, _prevUsername?: string) {
  const name = p.username.toLowerCase();
  if (db.profiles.some((x) => x.username === name && x.uid !== p.uid)) throw new Error('That username is taken. Try another.');
  db.profiles = db.profiles.map((x) => (x.uid === p.uid ? { ...p, username: name, displayName: p.displayName.trim(), bio: p.bio.trim() } : x));
  changed();
}

export async function refreshPerson(p: Profile, _f: Friendship[], _g: Group[]) {
  const person = toPerson(p);
  db.friendships = db.friendships.map((f) => (f.people[p.uid] ? { ...f, people: { ...f.people, [p.uid]: person } } : f));
  db.groups = db.groups.map((g) => (g.people[p.uid] ? { ...g, people: { ...g.people, [p.uid]: person } } : g));
  changed();
}

export async function searchUsers(text: string, myUid: string): Promise<Profile[]> {
  const q = text.trim().replace(/^@/, '').toLowerCase();
  if (q.length < 2) return [];
  return db.profiles.filter((p) => p.uid !== myUid && (p.username.startsWith(q) || p.displayName.toLowerCase().includes(q))).slice(0, 12);
}

export async function deleteAccount(_p: Profile, _f: Friendship[], _g: Group[]) {
  await signOut();
}

// ---------- Friends ----------
const pairId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export function watchFriendships(uid: string, cb: (f: Friendship[]) => void) {
  return watch(() => cb(db.friendships.filter((f) => f.members.includes(uid))));
}

export async function addFriend(meP: Profile, them: Profile): Promise<'sent' | 'accepted' | 'already'> {
  const id = pairId(meP.uid, them.uid);
  const cur = db.friendships.find((f) => f.id === id);
  if (cur) {
    if (cur.status === 'pending' && cur.requester === them.uid) {
      await acceptFriend(id);
      return 'accepted';
    }
    return 'already';
  }
  const members = [meP.uid, them.uid].sort() as [string, string];
  db.friendships = [...db.friendships, { id, members, requester: meP.uid, status: 'pending', people: { [meP.uid]: toPerson(meP), [them.uid]: toPerson(them) } }];
  changed();
  // In the demo, new friends say yes after a moment.
  later(2500, () => {
    db.friendships = db.friendships.map((f) => (f.id === id ? { ...f, status: 'accepted' } : f));
  });
  return 'sent';
}

export const acceptFriend = async (id: string) => {
  db.friendships = db.friendships.map((f) => (f.id === id ? { ...f, status: 'accepted' } : f));
  changed();
};
export const removeFriendship = async (id: string) => {
  db.friendships = db.friendships.filter((f) => f.id !== id);
  changed();
};

// ---------- Game chats ----------
export function watchGroups(uid: string, cb: (g: Group[]) => void) {
  return watch(() => cb(db.groups.filter((g) => g.members.includes(uid)).sort((a, b) => b.lastAt - a.lastAt)));
}

let n = 0;
export async function createGroup(meP: Profile, g: { title: string; sport: Sport; place: string; schedule: string }, friends: Person[]): Promise<string> {
  const people: Record<string, Person> = { [meP.uid]: toPerson(meP) };
  friends.forEach((f) => (people[f.uid] = f));
  const id = `new${++n}`;
  db.groups = [
    { id, title: g.title.trim(), sport: g.sport, place: g.place.trim(), schedule: g.schedule.trim(), createdBy: meP.uid, members: Object.keys(people), people, lastMessage: '', lastAt: Date.now() },
    ...db.groups,
  ];
  db.messages[id] = [];
  changed();
  return id;
}

export async function addToGroup(groupId: string, people: Person[]) {
  db.groups = db.groups.map((g) =>
    g.id === groupId
      ? { ...g, members: [...new Set([...g.members, ...people.map((p) => p.uid)])], people: { ...g.people, ...Object.fromEntries(people.map((p) => [p.uid, p])) } }
      : g,
  );
  changed();
}

export const leaveGroup = async (groupId: string, uid: string) => {
  db.groups = db.groups.map((g) => (g.id === groupId ? { ...g, members: g.members.filter((m) => m !== uid) } : g));
  changed();
};

export function watchMessages(groupId: string, cb: (m: Message[]) => void) {
  return watch(() => cb(db.messages[groupId] ?? []));
}

const REPLIES = ['Let’s go!', 'Count me in', 'See you there', 'Bet. I’ll bring a ball', 'On my way after class', 'Perfect'];

function post(groupId: string, uid: string, name: string, text: string) {
  const m: Message = { id: `${groupId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, uid, name, text, at: Date.now() };
  db.messages[groupId] = [...(db.messages[groupId] ?? []), m];
  db.groups = db.groups.map((g) => (g.id === groupId ? { ...g, lastMessage: `${name}: ${text}`.slice(0, 120), lastAt: m.at } : g));
}

export async function sendMessage(groupId: string, meP: Profile, text: string) {
  const body = text.trim().slice(0, 2000);
  if (!body) return;
  post(groupId, meP.uid, meP.displayName, body);
  changed();
  // Someone in the chat answers, so the demo feels alive.
  const g = db.groups.find((x) => x.id === groupId);
  const other = g?.members.find((u) => u !== meP.uid);
  if (other) {
    const p = g!.people[other] ?? toPerson(db.profiles.find((x) => x.uid === other) ?? me());
    later(1800, () => post(groupId, other, p.name, REPLIES[Math.floor(Math.random() * REPLIES.length)]));
  }
}
