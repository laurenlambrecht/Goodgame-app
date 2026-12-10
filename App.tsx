import {
  Barlow_400Regular,
  Barlow_500Medium,
  Barlow_600SemiBold,
  Barlow_700Bold,
} from '@expo-google-fonts/barlow';
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Sheet } from './src/components/Sheet';
import { B, BigBtn, BtnRow, H3, Kv, P } from './src/components/SheetParts';
import { Tab, TabBar } from './src/components/TabBar';
import { Toast } from './src/components/Toast';
import { Dark, Eyebrow, Txt } from './src/components/Txt';
import { AREA, CITY_CENTER, Game, METRO, MetroKey, REGIONS } from './src/data';
import { loadDemo, saveDemo, seed } from './src/demo';
import { MapHandle, MapScreen } from './src/screens/MapScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { CrewScreen } from './src/screens/CrewScreen';
import { HostGameScreen } from './src/screens/HostGameScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { AuthGate } from './src/social/AuthGate';
import { friendlyError } from './src/social/api';
import { cancelHosted, HostedGame, hostedId, joinHosted, leaveHosted, toGame, watchHostedGames } from './src/social/games';
import { watchListings } from './src/social/listingsFeed';
import { SocialProvider, useSocial } from './src/social/SocialProvider';
import { askBlock, askReport } from './src/social/safetyUi';
import { Listing, realGames } from './src/listings';
import { Profile } from './src/social/types';
import { Actions, AppState, Ctx } from './src/store';
import { noEmoji } from './src/text';
import { C } from './src/theme';

// Keeps the app's hosted games, fresh real listings and the signed-in profile up to date.
function HostedFeed({
  onGames,
  onListings,
  onProfile,
}: {
  onGames: (g: HostedGame[]) => void;
  onListings: (l: Listing[]) => void;
  onProfile: (p: Profile | null) => void;
}) {
  const { user, profile, blockedIds } = useSocial();
  const uid = user?.uid;
  const [raw, setRaw] = useState<HostedGame[]>([]);
  useEffect(() => onProfile(profile), [profile, onProfile]);
  useEffect(() => {
    setRaw([]);
    if (!uid) return;
    return watchHostedGames(setRaw);
  }, [uid]);
  // Games hosted by players you blocked don't show up.
  useEffect(() => onGames(raw.filter((g) => !blockedIds.has(g.host))), [raw, blockedIds, onGames]);
  // Fresh real listings from the daily refresh; the bundled list covers the gap until they load.
  useEffect(() => {
    if (!uid) return;
    return watchListings(onListings);
  }, [uid, onListings]);
  return null;
}

function Screen({ on, children }: { on: boolean; children: ReactNode }) {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: on ? 1 : 0, duration: 220, useNativeDriver: true }).start();
  }, [on, a]);
  return (
    <Animated.View
      pointerEvents={on ? 'auto' : 'none'}
      style={[StyleSheet.absoluteFill, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

export default function App() {
  const [loaded] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  });

  const [tab, setTabState] = useState<Tab>('play');
  const [demo, setDemoState] = useState(loadDemo);
  const [init] = useState(() => seed(demo));
  const [localGames, setGames] = useState(init.games);
  const [hostedRaw, setHosted] = useState<HostedGame[]>([]);
  const [fresh, setFresh] = useState<Listing[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [hosting, setHosting] = useState(false);
  const [score, setScore] = useState(init.score);
  const [displayScore, setDisplayScore] = useState(init.score);
  const [checked, setChecked] = useState(false);
  const [localJoined, setJoined] = useState(init.joined);
  const [nextId, setNextId] = useState(init.nextId);
  const [metro, setMetro] = useState<MetroKey>('LA');
  const [filter, setFilter] = useState('All');
  const [hist, setHist] = useState(init.hist);
  const [gamesPlayed, setGamesPlayed] = useState(init.gamesPlayed);
  const [sheet, setSheet] = useState<ReactNode | null>(null);
  const [toastMsg, setToastMsg] = useState({ msg: '', nonce: 0 });
  const [bump, setBump] = useState(0);
  const mapRef = useRef<MapHandle>(null);

  // Hosted games sit alongside listings and demo games; the ones I'm playing in count as joined.
  const hostedGames = useMemo(() => hostedRaw.map((h) => toGame(h)), [hostedRaw]);
  const listingGames = useMemo(() => realGames(Date.now(), fresh), [fresh]);
  // No emoji anywhere in the interface, including titles that come from listings or other players.
  const games = useMemo(
    () => [...localGames, ...listingGames, ...hostedGames].map((g) => ({ ...g, title: noEmoji(g.title), place: noEmoji(g.place) })),
    [localGames, listingGames, hostedGames],
  );
  const joined = useMemo(() => {
    const j = new Set(localJoined);
    if (profile) hostedGames.forEach((g) => g.hosted?.players.includes(profile.uid) && j.add(g.id));
    return j;
  }, [localJoined, hostedGames, profile]);

  // Full games are hidden from the map and lists, unless you're already playing in them.
  const open = useMemo(() => games.filter((g) => !g.cap || g.have < g.cap || joined.has(g.id)), [games, joined]);
  const s: AppState = { tab, games: open, score, displayScore, checked, joined, metro, filter, hist, gamesPlayed, nextId, demo };
  const close = () => setSheet(null);
  const toast = (msg: string) => setToastMsg((t) => ({ msg, nonce: t.nonce + 1 }));
  const byId = (id: string) => games.find((g) => g.id === id)!;
  const bumpHave = (id: string, d: number) => setGames((gs) => gs.map((g) => (g.id === id ? { ...g, have: g.have + d } : g)));

  const countTo = (to: number) => {
    const from = score;
    const t0 = Date.now();
    setScore(to);
    setBump((b) => b + 1);
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / 700);
      setDisplayScore(Math.round(from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const hostedSheetTop = (g: Game) => (
    <>
      <Eyebrow color={C.gd}>{g.day} · {g.time} · {g.place}</Eyebrow>
      <H3>{g.title}</H3>
      <Kv
        rows={[
          ['Host', g.hosted?.hostName ?? ''],
          ['Spots left', String(g.cap - g.have)],
          ['Level', g.level],
          ...(g.price ? ([['Cost', g.price]] as [string, string][]) : []),
        ]}
      />
      {g.hosted?.notes ? <P>{g.hosted.notes}</P> : null}
    </>
  );

  const run = async (job: Promise<unknown>, done: string) => {
    try {
      await job;
      close();
      toast(done);
    } catch (e) {
      toast(friendlyError(e));
    }
  };

  const openHostedJoin = (g: Game) => {
    if (!profile) return toast('Sign in to join');
    const full = g.have >= g.cap;
    setSheet(
      <>
        {hostedSheetTop(g)}
        <BtnRow>
          <BigBtn
            label={full ? 'Game is full' : 'Join game'}
            bg={full ? C.card : C.g}
            onPress={() => (full ? close() : run(joinHosted(hostedId(g.id), profile), `You're in for ${g.title}`))}
          />
          <BigBtn label="Not now" grow={false} onPress={close} />
        </BtnRow>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
          <Pressable
            onPress={() => askReport(profile.uid, 'this game', { kind: 'game', gameId: hostedId(g.id), userId: g.hosted?.host }, toast)}
            hitSlop={8}
          >
            <Txt size={13} color={C.mute}>Report this game</Txt>
          </Pressable>
          {g.hosted && g.hosted.host !== profile.uid ? (
            <Pressable
              onPress={() => {
                const h = g.hosted!;
                const card = hostedRaw.find((x) => x.id === hostedId(g.id))?.people[h.host];
                askBlock(profile.uid, card ?? { uid: h.host, name: h.hostName, username: '', color: C.g }, toast, close);
              }}
              hitSlop={8}
            >
              <Txt size={13} color={C.mute}>Block host</Txt>
            </Pressable>
          ) : null}
        </View>
      </>,
    );
  };

  const openHostedLeave = (g: Game) => {
    if (!profile) return;
    const mine = g.hosted?.host === profile.uid;
    setSheet(
      <>
        {hostedSheetTop(g)}
        <P>{mine ? 'You’re hosting this game. Cancelling takes it off the map for everyone who joined.' : 'Leaving frees your spot for someone else.'}</P>
        <BtnRow>
          <BigBtn
            label={mine ? 'Cancel game' : 'Leave game'}
            bg={C.danger}
            onPress={() =>
              run(mine ? cancelHosted(hostedId(g.id)) : leaveHosted(hostedId(g.id), profile.uid), mine ? 'Game cancelled' : 'You left the game')
            }
          />
          <BigBtn label={mine ? 'Keep it' : 'Stay in'} grow={false} onPress={close} />
        </BtnRow>
      </>,
    );
  };

  const act: Actions = {
    setTab: setTabState,
    setFilter,
    toast,
    setDemo: (on) => {
      saveDemo(on);
      const d = seed(on);
      setDemoState(on);
      setGames(d.games);
      setJoined(d.joined);
      setNextId(d.nextId);
      setScore(d.score);
      setDisplayScore(d.score);
      setHist(d.hist);
      setGamesPlayed(d.gamesPlayed);
      setChecked(false);
      setFilter('All');
      setSheet(null);
      toast(on ? 'Demo mode on · sample games added' : 'Demo mode off');
    },
    checkIn: () => {
      setChecked(true);
      setHist((h) => ['ok', ...h.slice(0, 9)]);
      setGamesPlayed((n) => n + 1);
      countTo(score + 2);
      toast('Checked in · +2 pts');
    },
    showGame: (id) => {
      setTabState('maps');
      mapRef.current?.showGame(id);
    },
    openDetails: () => {
      if (!nextId) return;
      const g = byId(nextId);
      const ini = ['L', 'A', 'M', 'J', 'K', 'R', 'T', 'D'];
      const tints = [C.gt, C.ot, C.bt, C.yt];
      setSheet(
        <>
          <Eyebrow color={C.gd}>Tonight · 7:00 PM</Eyebrow>
          <H3>{g.title}</H3>
          <Kv rows={[['Where', `${g.place}, ${METRO[g.m][0]}`], ['Level', g.level], ['Status', checked ? 'Checked in' : 'You’re in'], ['Roster', `${g.have}/${g.cap}`]]} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ini.map((c, i) => (
              <View key={i} style={[styles.avatar, { backgroundColor: tints[i % 4] }]}>
                <Txt w={800} size={13} color={C.ink}>{c}</Txt>
              </View>
            ))}
            {[0, 1].map((i) => (
              <View key={'o' + i} style={[styles.avatar, { borderStyle: 'dashed' }]}>
                <Txt w={800} size={13} color={C.mute}>+</Txt>
              </View>
            ))}
          </View>
          <P>Show up on time for +2. A no-show drops your score by 3.</P>
          <BtnRow>
            <BigBtn label="Get directions" bg={C.g} onPress={() => { close(); act.showGame(g.id); }} />
            <BigBtn label="Close" grow={false} onPress={close} />
          </BtnRow>
        </>,
      );
    },
    openHost: () => {
      if (!profile) return toast('Sign in to host a game');
      setHosting(true);
    },
    openJoin: (id) => {
      const g = byId(id);
      if (g.hosted) return openHostedJoin(g);
      setSheet(
        <>
          <Eyebrow color={C.gd}>{g.day} · {g.time} · {g.place}</Eyebrow>
          <H3>Join {g.title}?</H3>
          <P>
            Saving a spot tells the crew you’re coming. Showing up earns <B>+2</B>, and flaking costs <B>−3</B>.
          </P>
          <Kv rows={[['Spots left', String(g.cap - g.have)], ['Level', g.level]]} />
          <BtnRow>
            <BigBtn
              label="Save my spot"
              bg={C.g}
              onPress={() => {
                setJoined((j) => new Set(j).add(id));
                bumpHave(id, 1);
                close();
                toast(`You're in for ${g.place}`);
              }}
            />
            <BigBtn label="Not now" grow={false} onPress={close} />
          </BtnRow>
        </>,
      );
    },
    openLeave: (id) => {
      const g = byId(id);
      if (g.hosted) return openHostedLeave(g);
      if (id === nextId && checked) return toast('Already checked in');
      const soon = id === nextId;
      setSheet(
        <>
          <H3>Leave {g.title}?</H3>
          {soon ? (
            <P>This game starts in under 24 hours, so leaving now <B>counts as a strike</B>.</P>
          ) : (
            <P>More than 24 hours out, so there’s no strike.</P>
          )}
          <BtnRow>
            <BigBtn
              label="Leave game"
              bg={C.danger}
              onPress={() => {
                setJoined((j) => {
                  const n = new Set(j);
                  n.delete(id);
                  return n;
                });
                bumpHave(id, -1);
                close();
                toast(soon ? 'Left game · strike added' : 'Left game');
              }}
            />
            <BigBtn label="Stay in" grow={false} onPress={close} />
          </BtnRow>
        </>,
      );
    },
    openRegion: () => {
      setSheet(
        <>
          <H3>Switch region</H3>
          <P>Same score, same reputation, new city. You're not starting over.</P>
          {REGIONS.map((ar) => (
            <View key={ar} style={{ gap: 8 }}>
              <Eyebrow color={C.mute}>{AREA[ar].full}</Eyebrow>
              {(Object.entries(METRO) as [MetroKey, [string, string]][])
                .filter(([, m]) => m[1] === ar)
                .map(([k, m]) => (
                  <Pressable
                    key={k}
                    onPress={() => {
                      setMetro(k);
                      setFilter('All');
                      close();
                      toast(`Moved to ${m[0]} · score ${score} kept`);
                    }}
                    style={[styles.mrow, metro === k && { backgroundColor: C.g }]}
                  >
                    <Txt w={700} color={metro === k ? C.ink : undefined}>{m[0]}</Txt>
                    <Txt mono size={12} color={metro === k ? C.ink : undefined}>{games.filter((g) => g.m === k).length} runs</Txt>
                  </Pressable>
                ))}
            </View>
          ))}
        </>,
      );
    },
  };

  const ctx = useMemo(() => ({ s, act, bump }), [tab, games, score, displayScore, checked, joined, metro, filter, hist, gamesPlayed, nextId, demo, bump, profile]);

  // Where the host form's map opens: the middle of the games in your city, else the city itself.
  const here = games.filter((g) => g.m === metro);
  const center = here.length
    ? { lat: here.reduce((a, g) => a + g.lat, 0) / here.length, lng: here.reduce((a, g) => a + g.lng, 0) / here.length }
    : CITY_CENTER[metro] ?? { lat: 34.03, lng: -118.45 };

  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.screen }} />;

  return (
    <SafeAreaProvider>
      <Dark>
      <SocialProvider>
      <Ctx.Provider value={ctx}>
        <StatusBar style="light" />
        <HostedFeed onGames={setHosted} onListings={setFresh} onProfile={setProfile} />
        <AuthGate onMetro={setMetro}>
        <View style={{ flex: 1, backgroundColor: C.screen }}>
          <Screen on={tab === 'maps'}>
            <MapScreen ref={mapRef} />
          </Screen>
          <Screen on={tab === 'play'}>
            <PlayScreen />
          </Screen>
          <Screen on={tab === 'crew'}>
            <CrewScreen />
          </Screen>
          <Screen on={tab === 'profile'}>
            <ProfileScreen />
          </Screen>
          <TabBar tab={tab} onTab={setTabState} />
          <Sheet content={sheet} onClose={close} />
          <Toast msg={toastMsg.msg} nonce={toastMsg.nonce} />
          <Modal visible={hosting} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setHosting(false)}>
            <HostGameScreen
              metro={metro}
              center={center}
              onClose={() => setHosting(false)}
              onHosted={(t) => {
                setHosting(false);
                toast(`${t} is live on the map`);
              }}
            />
          </Modal>
        </View>
        </AuthGate>
      </Ctx.Provider>
      </SocialProvider>
      </Dark>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: C.edge, alignItems: 'center', justifyContent: 'center' },
  mrow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.edge,
    borderRadius: 18,
    backgroundColor: C.dark,
  },
});
