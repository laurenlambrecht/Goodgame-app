import { onAuthStateChanged, User } from 'firebase/auth';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { fb, firebaseReady } from '../lib/firebase';
import { watchFriendships, watchGroups, watchProfile } from './api';
import { Friendship, Group, Profile } from './types';

type Social = {
  ready: boolean; // Firebase is configured
  loading: boolean; // still finding out who is signed in
  user: User | null;
  profile: Profile | null; // null until set up
  friendships: Friendship[];
  groups: Group[];
};

const empty: Social = { ready: firebaseReady, loading: firebaseReady, user: null, profile: null, friendships: [], groups: [] };
const SocialCtx = createContext<Social>(empty);

export const useSocial = () => useContext(SocialCtx);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authKnown, setAuthKnown] = useState(!firebaseReady);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileKnown, setProfileKnown] = useState(false);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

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
    if (!uid) return;
    const offs = [
      watchProfile(uid, (p) => {
        setProfile(p);
        setProfileKnown(true);
      }),
      watchFriendships(uid, setFriendships),
      watchGroups(uid, setGroups),
    ];
    return () => offs.forEach((off) => off());
  }, [uid]);

  const value: Social = {
    ready: firebaseReady,
    loading: !authKnown || (!!uid && !profileKnown),
    user,
    profile,
    friendships,
    groups,
  };
  return <SocialCtx.Provider value={value}>{children}</SocialCtx.Provider>;
}
