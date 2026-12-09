import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar } from '../components/Bar';
import { Chunky } from '../components/Chunky';
import { GameRow } from '../components/GameRow';
import { gameSubtitle, JoinButton } from '../components/JoinButton';
import { Eyebrow, Light, Txt } from '../components/Txt';
import { METRO } from '../data';
import { useMe } from '../social/hooks';
import { useApp } from '../store';
import { C } from '../theme';

function ScoreChip() {
  const { s, act, bump } = useApp();
  const me = useMe(s.demo);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!bump) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.25, duration: 200, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [bump, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Chunky depth={3} radius={999} onPress={() => act.setTab('profile')} faceStyle={{ gap: 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 12 }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: me.color, alignItems: 'center', justifyContent: 'center' }}>
          <Txt w={800} size={12}>{me.initial}</Txt>
        </View>
        <Txt mono w={700} size={14}>{s.gamesPlayed ? s.displayScore : '—'}</Txt>
      </Chunky>
    </Animated.View>
  );
}

function EmptyNext() {
  return (
    <View style={{ marginTop: 20, marginHorizontal: 22, backgroundColor: C.hero, borderWidth: 1, borderColor: C.edge, borderRadius: 24, padding: 20, gap: 8 }}>
      <Eyebrow color={C.eyebrowG}>Your next run</Eyebrow>
      <Txt w={800} size={24} color={C.paper} style={{ letterSpacing: 0 }}>Nothing on the calendar</Txt>
      <Txt size={15} color="#c9c8c2">Join a pickup game and it'll show up here, with check-in when it's time to play.</Txt>
    </View>
  );
}

function NextCard() {
  const { s, act } = useApp();
  const g = s.games.find((x) => x.id === s.nextId && s.joined.has(x.id));
  if (!g) return <EmptyNext />;
  return (
    <View style={{ marginTop: 20, marginHorizontal: 22, backgroundColor: C.hero, borderWidth: 1, borderColor: C.edge, borderRadius: 24, padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Eyebrow color={C.eyebrowG}>Your next run · Tonight</Eyebrow>
        <Eyebrow color="#a9a8a2">{s.checked ? '$5 refunded' : '$5 held'}</Eyebrow>
      </View>
      <View style={{ gap: 4 }}>
        <Txt w={800} size={26} color={C.paper} style={{ letterSpacing: 0 }}>{g.title}</Txt>
        <Txt size={15} color="#c9c8c2">{g.place} · 7:00 PM · {g.level}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Bar pct={(g.have / g.cap) * 100} />
        <Txt mono w={600} size={13} color={C.paper}>{g.have}/{g.cap}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {s.checked ? (
          <Chunky style={{ flex: 1 }} height={48} depth={5} radius={12} bg={C.dark} shadow="#000" border={false} locked>
            <Txt w={800} size={16} color={C.g}>Checked in ✓</Txt>
            <Txt mono w={600} size={13} color={C.g}>+2</Txt>
          </Chunky>
        ) : (
          <Chunky style={{ flex: 1 }} height={48} depth={5} radius={12} bg={C.g} shadow={C.gd} border={false} onPress={act.checkIn}>
            <Txt w={800} size={16}>Check in ✓</Txt>
          </Chunky>
        )}
        <Chunky height={48} depth={5} radius={12} bg={C.dark} shadow="#000" border={false} onPress={act.openDetails} faceStyle={{ paddingHorizontal: 18 }}>
          <Txt w={800} size={15} color={C.paper}>Details</Txt>
        </Chunky>
      </View>
    </View>
  );
}

export function PlayScreen() {
  const { s, act } = useApp();
  const me = useMe(s.demo);
  const insets = useSafeAreaInsets();
  const area = METRO[s.metro][1];
  const inArea = s.games.filter((g) => METRO[g.m][1] === area);
  const sports = ['All', ...new Set(inArea.map((g) => g.sport))];
  const filter = sports.includes(s.filter) ? s.filter : 'All';
  const list = inArea.filter((g) => g.id !== s.nextId && (filter === 'All' || g.sport === filter));

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: 8, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ gap: 2 }}>
          <Txt size={14} color={C.mute}>Good evening{me.name !== 'You' ? `, ${me.name.split(' ')[0]}` : ''} · {s.metro}</Txt>
          <Txt w={900} size={40} style={{ textTransform: 'uppercase', lineHeight: 42 }}>Go play outside.</Txt>
        </View>
        <ScoreChip />
      </View>

      <NextCard />

      <View style={{ paddingTop: 26, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt w={800} size={19}>Runs near you</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={() => act.setTab('maps')} style={{ borderBottomWidth: 2, borderColor: C.g }}>
            <Txt w={700} size={14}>See map</Txt>
          </Pressable>
          <Chunky depth={3} radius={999} height={34} bg={C.g} onPress={act.openHost} faceStyle={{ paddingHorizontal: 12 }}>
            <Txt w={800} size={14}>＋ Host</Txt>
          </Chunky>
        </View>
      </View>

      {inArea.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 22, paddingBottom: 14 }}>
        {sports.map((sp) => {
          const on = filter === sp;
          return (
            <Pressable
              key={sp}
              onPress={() => act.setFilter(sp)}
              style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.g : C.white, justifyContent: 'center' }}
            >
              <Txt w={700} size={13} color={C.ink}>{sp}</Txt>
            </Pressable>
          );
        })}
      </ScrollView> : null}

      <View style={{ gap: 12, paddingHorizontal: 22 }}>
        {list.length ? (
          list.map((g) => (
            <GameRow
              key={g.id + filter + s.metro}
              g={g}
              subtitle={gameSubtitle(g)}
              right={<JoinButton g={g} joined={s.joined.has(g.id)} onJoin={act.openJoin} onLeave={act.openLeave} />}
            />
          ))
        ) : inArea.length ? (
          <Txt color={C.mute}>No runs for that filter yet.</Txt>
        ) : (
          <View style={{ backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, borderStyle: 'dashed', borderRadius: 18, padding: 18, gap: 4 }}><Light>
            <Txt w={700} size={16}>No runs near you yet</Txt>
            <Txt size={14} color={C.mute}>
              {"Games in your area will show up here. Tap ＋ Host to post your own game, or turn on Demo mode in Profile to see sample games."}
            </Txt>
          </Light></View>
        )}
      </View>
    </ScrollView>
  );
}
