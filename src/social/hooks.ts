import { useSocial } from './SocialProvider';
import { Friendship, Person } from './types';

export const other = (f: Friendship, me: string): Person => {
  const id = f.members[0] === me ? f.members[1] : f.members[0];
  return f.people[id] ?? { uid: id, name: 'Player', username: '', color: '#cccccc' };
};

// Splits friendships into friends, requests to me, and requests I sent.
export function useFriends() {
  const { user, friendships, blockedIds } = useSocial();
  const me = user?.uid ?? '';
  const friends: { f: Friendship; p: Person }[] = [];
  const incoming: { f: Friendship; p: Person }[] = [];
  const outgoing: { f: Friendship; p: Person }[] = [];
  for (const f of friendships) {
    const row = { f, p: other(f, me) };
    if (blockedIds.has(row.p.uid)) continue;
    if (f.status === 'accepted') friends.push(row);
    else if (f.requester === me) outgoing.push(row);
    else incoming.push(row);
  }
  friends.sort((a, b) => a.p.name.localeCompare(b.p.name));
  return { me, friends, incoming, outgoing };
}

// Who to show as "you": the sample player in demo mode, else the signed-in profile.
export function useMe(demo: boolean) {
  const { profile } = useSocial();
  if (demo) return { uid: null, name: 'Asher', initial: 'A', handle: '@asher', color: '#56d57b' };
  if (profile) return { uid: profile.uid, name: profile.displayName, initial: profile.displayName[0]?.toUpperCase() ?? '?', handle: `@${profile.username}`, color: profile.color };
  return { uid: null, name: 'You', initial: '?', handle: 'New player', color: '#56d57b' };
}
