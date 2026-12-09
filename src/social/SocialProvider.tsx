import { onAuthStateChanged, User } from 'firebase/auth';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { fb, firebaseReady } from '../lib/firebase';
import { watchFriendships, watchGroups, watchProfile } from './api';
import { watchBlocked } from './safety';
import { Friendship, Group, Person, Profile } from './types';

type Social = {
  ready: boolean; // Firebase is configured
  loading: boolean; // still finding out who is signed in
  user: User | null;
  profile: Profile | null; // null until set up
  friendships: Friendship[];
  groups: Group[];
  blocked: Person[]; // players you blocked
  blockedIds: Set<string>;
};

const empty: Social = { ready: firebaseReady, loading: firebaseReady, user: null, profile: null, friendships: [], groups: [], blocked: [], blockedIds: new Set() };
const SocialCtx = createContext<Social>(empty);

export const useSocial = () => useContext(SocialCtx);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authKnown, setAuthKnown] = useState(!firebaseReady);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileKnown, setProfileKnown] = useState(false);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [blocked, setBlocked] = useState<Person[]>([]);

  useEffect(() => {
    if (!firebaseReady) return;
    return onAuthStateChanged(fb().auth, (u) => {
      setUser(u);
      setAuthKnown(true);
    });
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    setProfile(null);
    setProfileKnown(false);
    setFriendships([]);
    setGroups([]);
    setBlocked([]);
    if (!uid) return;
    const offs = [
      watchProfile(uid, (p) => {
        setProfile(p);
        setProfileKnown(true);
      }),
      watchFriendships(uid, setFriendships),
      watchGroups(uid, setGroups),
      watchBlocked(uid, setBlocked),
    ];
    return () => offs.forEach((off) => off());
  }, [uid]);

  const blockedIds = useMemo(() => new Set(blocked.map((p) => p.uid)), [blocked]);

  const value: Social = {
    ready: firebaseReady,
    loading: !authKnown || (!!uid && !profileKnown),
    user,
    profile,
    friendships,
    groups,
    blocked,
    blockedIds,
  };
  return <SocialCtx.Provider value={value}>{children}</SocialCtx.Provider>;
}
