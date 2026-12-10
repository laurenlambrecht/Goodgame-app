import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { fb } from '../lib/firebase';
import { Person } from './types';

// Blocking and reporting (App Store guideline 1.2: apps with user content need both).

// blocks/{uid}: the players you blocked. Only you can read or change it.
export function watchBlocked(uid: string, cb: (people: Person[]) => void) {
  return onSnapshot(
    doc(fb().db, 'blocks', uid),
    (s) => cb(s.exists() ? ((s.data().people as Person[] | undefined) ?? []) : []),
    () => cb([]),
  );
}

const pairId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

// Blocks a player: hides their messages, games and profile from you, and ends any friendship or request.
export async function blockUser(myUid: string, them: Person) {
  const { db } = fb();
  const card: Person = { uid: them.uid, name: them.name, username: them.username, color: them.color };
  await setDoc(doc(db, 'blocks', myUid), { uids: arrayUnion(them.uid), people: arrayUnion(card), updatedAt: serverTimestamp() }, { merge: true });
  await deleteDoc(doc(db, 'friendships', pairId(myUid, them.uid))).catch(() => {});
}

export async function unblockUser(myUid: string, them: Person) {
  await setDoc(doc(fb().db, 'blocks', myUid), { uids: arrayRemove(them.uid), people: arrayRemove(them), updatedAt: serverTimestamp() }, { merge: true });
}

export type ReportKind = 'game' | 'message' | 'user';

// Files a report for GoodGame to review (Firebase console > Firestore > reports). Only the console can read them.
export function report(by: string, r: { kind: ReportKind; reason: string; gameId?: string; groupId?: string; messageId?: string; userId?: string; text?: string }) {
  const data: Record<string, unknown> = { by, kind: r.kind, reason: r.reason.trim().slice(0, 300), createdAt: serverTimestamp() };
  if (r.gameId) data.gameId = r.gameId;
  if (r.groupId) data.groupId = r.groupId;
  if (r.messageId) data.messageId = r.messageId;
  if (r.userId) data.userId = r.userId;
  if (r.text) data.text = r.text.slice(0, 2000);
  return addDoc(collection(fb().db, 'reports'), data);
}

export const REPORT_REASONS = ['Harassment or hate', 'Sexual or violent content', 'Spam or scam', 'Fake or unsafe game', 'Something else'];
