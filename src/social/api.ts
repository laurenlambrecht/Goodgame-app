import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { fb } from '../lib/firebase';
import { Sport } from '../data';
import { assertClean } from './filter';
import { Friendship, Group, Message, Person, Profile, toPerson } from './types';

const ms = (t: unknown) => (t instanceof Timestamp ? t.toMillis() : 0);

// ---------- Auth ----------

export const signUp = (email: string, password: string) => createUserWithEmailAndPassword(fb().auth, email.trim(), password);
// Signs in with an email, or with an @username (looked up privately by the usernameLogin function).
export async function signIn(emailOrUsername: string, password: string) {
  const id = emailOrUsername.trim();
  if (id.includes('@') && !id.startsWith('@')) return signInWithEmailAndPassword(fb().auth, id, password);
  let email: string;
  try {
    const res = await httpsCallable<{ username: string; password: string }, { email: string }>(fb().functions, 'usernameLogin')({ username: id, password });
    email = res.data.email;
  } catch (e) {
    const code = (e as { code?: string })?.code ?? '';
    if (code === 'functions/not-found' || code === 'functions/internal' || code === 'functions/unavailable') {
      throw new Error('Signing in with a username isn’t available right now. Use your email instead.');
    }
    throw new Error((e as Error)?.message || 'Wrong username or password.');
  }
  return signInWithEmailAndPassword(fb().auth, email, password);
}
export const resetPassword = (email: string) => sendPasswordResetEmail(fb().auth, email.trim());
export const signOut = () => fbSignOut(fb().auth);

// Turns Firebase error codes into something a player can act on.
export function friendlyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email doesn’t look right.',
    'auth/email-already-in-use': 'There’s already an account with that email. Try signing in.',
    'auth/weak-password': 'Use at least 6 characters for your password.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/user-not-found': 'No account with that email.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/requires-recent-login': 'For safety, sign out and back in, then try again.',
    'permission-denied': 'You don’t have access to that.',
  };
  return map[code] ?? (e instanceof Error ? e.message : 'Something went wrong.');
}

// ---------- Profiles ----------

export function watchProfile(uid: string, cb: (p: Profile | null) => void) {
  return onSnapshot(
    doc(fb().db, 'users', uid),
    (s) => cb(s.exists() ? ({ ...(s.data() as Omit<Profile, 'uid'>), uid } as Profile) : null),
    () => cb(null),
  );
}

// Saves the profile and claims the username (usernames/{name} keeps them unique).
export async function saveProfile(p: Profile, prevUsername?: string) {
  const { db } = fb();
  const name = p.username.toLowerCase();
  assertClean(p.displayName, name, p.bio);
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'usernames', name);
    const taken = await tx.get(ref);
    if (taken.exists() && taken.data().uid !== p.uid) throw new Error('That username is taken. Try another.');
    if (!taken.exists()) tx.set(ref, { uid: p.uid });
    if (prevUsername && prevUsername !== name) tx.delete(doc(db, 'usernames', prevUsername));
    tx.set(doc(db, 'users', p.uid), {
      displayName: p.displayName.trim(),
      username: name,
      usernameLower: name,
      metro: p.metro,
      sports: p.sports,
      color: p.color,
      bio: p.bio.trim(),
      updatedAt: serverTimestamp(),
    });
  });
}

// Keeps the name and color shown on friend lists and chats in step with the profile.
export async function refreshPerson(p: Profile, friendships: Friendship[], groups: Group[]) {
  const { db } = fb();
  const me = toPerson(p);
  const jobs = [
    ...friendships.map((f) => updateDoc(doc(db, 'friendships', f.id), { [`people.${p.uid}`]: me })),
    ...groups.map((g) => updateDoc(doc(db, 'groups', g.id), { [`people.${p.uid}`]: me })),
  ];
  await Promise.allSettled(jobs);
}

export async function searchUsers(text: string, myUid: string): Promise<Profile[]> {
  const q = text.trim().replace(/^@/, '').toLowerCase();
  if (q.length < 2) return [];
  const snap = await getDocs(
    query(collection(fb().db, 'users'), where('usernameLower', '>=', q), where('usernameLower', '<=', q + ''), limit(12)),
  );
  return snap.docs.filter((d) => d.id !== myUid).map((d) => ({ ...(d.data() as Omit<Profile, 'uid'>), uid: d.id }));
}

// Removes everything tied to the account, then the account itself (App Store requires in-app deletion).
export async function deleteAccount(p: Profile, friendships: Friendship[], groups: Group[]) {
  const { db, auth } = fb();
  await Promise.allSettled([
    ...friendships.map((f) => deleteDoc(doc(db, 'friendships', f.id))),
    ...groups.map((g) => leaveGroup(g.id, p.uid)),
  ]);
  const b = writeBatch(db);
  b.delete(doc(db, 'users', p.uid));
  b.delete(doc(db, 'usernames', p.username));
  b.delete(doc(db, 'avatars', p.uid));
  b.delete(doc(db, 'blocks', p.uid));
  await b.commit();
  if (auth.currentUser) await deleteUser(auth.currentUser);
}

// ---------- Friends ----------

const pairId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export function watchFriendships(uid: string, cb: (f: Friendship[]) => void) {
  return onSnapshot(query(collection(fb().db, 'friendships'), where('members', 'array-contains', uid)), (s) =>
    cb(s.docs.map((d) => ({ ...(d.data() as Omit<Friendship, 'id'>), id: d.id }))),
  );
}

// Sends a request, or accepts theirs if they already asked.
export async function addFriend(me: Profile, them: Profile): Promise<'sent' | 'accepted' | 'already'> {
  const { db } = fb();
  const id = pairId(me.uid, them.uid);
  const ref = doc(db, 'friendships', id);
  const cur = await getDoc(ref);
  if (cur.exists()) {
    const f = cur.data() as Friendship;
    if (f.status === 'pending' && f.requester === them.uid) {
      await updateDoc(ref, { status: 'accepted' });
      return 'accepted';
    }
    return 'already';
  }
  const members = [me.uid, them.uid].sort();
  await setDoc(ref, {
    members,
    requester: me.uid,
    status: 'pending',
    people: { [me.uid]: toPerson(me), [them.uid]: toPerson(them) },
    createdAt: serverTimestamp(),
  });
  return 'sent';
}

export const acceptFriend = (id: string) => updateDoc(doc(fb().db, 'friendships', id), { status: 'accepted' });
export const removeFriendship = (id: string) => deleteDoc(doc(fb().db, 'friendships', id));

// ---------- Game chats ----------

export function watchGroups(uid: string, cb: (g: Group[]) => void) {
  return onSnapshot(query(collection(fb().db, 'groups'), where('members', 'array-contains', uid)), (s) => {
    const gs = s.docs.map((d) => {
      const x = d.data();
      return { ...(x as Omit<Group, 'id' | 'lastAt'>), id: d.id, lastAt: ms(x.lastAt) || ms(x.createdAt) };
    });
    cb(gs.sort((a, b) => b.lastAt - a.lastAt));
  });
}

export async function createGroup(
  me: Profile,
  g: { title: string; sport: Sport; place: string; schedule: string },
  friends: Person[],
): Promise<string> {
  assertClean(g.title, g.place, g.schedule);
  const people: Record<string, Person> = { [me.uid]: toPerson(me) };
  friends.forEach((f) => (people[f.uid] = f));
  const ref = await addDoc(collection(fb().db, 'groups'), {
    title: g.title.trim(),
    sport: g.sport,
    place: g.place.trim(),
    schedule: g.schedule.trim(),
    createdBy: me.uid,
    members: Object.keys(people),
    people,
    lastMessage: '',
    createdAt: serverTimestamp(),
    lastAt: serverTimestamp(),
  });
  return ref.id;
}

export async function addToGroup(groupId: string, people: Person[]) {
  if (!people.length) return;
  const patch: Record<string, unknown> = { members: arrayUnion(...people.map((p) => p.uid)) };
  people.forEach((p) => (patch[`people.${p.uid}`] = p));
  await updateDoc(doc(fb().db, 'groups', groupId), patch);
}

export const leaveGroup = (groupId: string, uid: string) =>
  updateDoc(doc(fb().db, 'groups', groupId), { members: arrayRemove(uid), [`people.${uid}`]: deleteField() });

export function watchMessages(groupId: string, cb: (m: Message[]) => void) {
  return onSnapshot(
    query(collection(fb().db, 'groups', groupId, 'messages'), orderBy('createdAt'), limitToLast(200)),
    { includeMetadataChanges: false },
    (s) =>
      cb(
        s.docs.map((d) => {
          const x = d.data();
          // A message we just sent has no server time yet; show it as "now".
          return { id: d.id, uid: x.uid, name: x.name, text: x.text, at: ms(x.createdAt) || Date.now() };
        }),
      ),
  );
}

export async function sendMessage(groupId: string, me: Profile, text: string) {
  const body = text.trim().slice(0, 2000);
  if (!body) return;
  assertClean(body);
  const { db } = fb();
  await addDoc(collection(db, 'groups', groupId, 'messages'), { uid: me.uid, name: me.displayName, text: body, createdAt: serverTimestamp() });
  await updateDoc(doc(db, 'groups', groupId), { lastMessage: `${me.displayName}: ${body}`.slice(0, 120), lastAt: serverTimestamp() });
}
