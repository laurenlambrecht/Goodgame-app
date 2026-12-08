import { MetroKey, Sport } from '../data';

// users/{uid}
export type Profile = {
  uid: string;
  displayName: string;
  username: string; // shown as @username; lowercase letters, numbers, _ and .
  metro: MetroKey;
  sports: Sport[];
  color: string;
  bio: string;
};

// The bits of a profile copied onto friendships and chats so lists render without extra reads.
export type Person = { uid: string; name: string; username: string; color: string };

// friendships/{uidA_uidB}, ids sorted so each pair has one doc.
export type Friendship = {
  id: string;
  members: [string, string];
  requester: string;
  status: 'pending' | 'accepted';
  people: Record<string, Person>;
};

// groups/{id}: a chat for a game that repeats, like "Thursday night hoops".
export type Group = {
  id: string;
  title: string;
  sport: Sport;
  place: string;
  schedule: string; // free text, e.g. "Thursdays · 7PM"
  createdBy: string;
  members: string[];
  people: Record<string, Person>;
  lastMessage: string;
  lastAt: number; // ms since epoch, 0 if no messages yet
};

// groups/{id}/messages/{id}
export type Message = { id: string; uid: string; name: string; text: string; at: number };

export const toPerson = (p: Profile): Person => ({ uid: p.uid, name: p.displayName, username: p.username, color: p.color });

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
