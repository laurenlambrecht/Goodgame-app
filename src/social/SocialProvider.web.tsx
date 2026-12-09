// Online demo: the same context as SocialProvider.tsx, filled from the in-memory demo store,
// so the browser demo opens signed in as the sample player (no sign-up wall).
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { watchFriendships, watchGroups, watchProfile } from './api';
import { db, ME, watch } from './demoStore';
import { Friendship, Group, Profile } from './types';

type DemoUser = { uid: string };
type Social = {
  ready: boolean;
  loading: boolean;
  user: DemoUser | null;
  profile: Profile | null;
  friendships: Friendship[];
  groups: Group[];
};

const SocialCtx = createContext<Social>({ ready: true, loading: true, user: null, profile: null, friendships: [], groups: [] });

export const useSocial = () => useContext(SocialCtx);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(db.signedIn);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  useEffect(() => watch(() => setSignedIn(db.signedIn)), []);
  useEffect(() => {
    if (!signedIn) return;
    const offs = [watchProfile(ME, setProfile), watchFriendships(ME, setFriendships), watchGroups(ME, setGroups)];
    return () => offs.forEach((off) => off());
  }, [signedIn]);
  const value: Social = {
    ready: true,
    loading: signedIn && !profile,
    user: signedIn ? { uid: ME } : null,
    profile: signedIn ? profile : null,
    friendships: signedIn ? friendships : [],
    groups: signedIn ? groups : [],
  };
  return <SocialCtx.Provider value={value}>{children}</SocialCtx.Provider>;
}
