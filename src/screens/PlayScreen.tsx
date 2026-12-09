import { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Bar } from '../components/Bar';
import { Chunky } from '../components/Chunky';
import { GameRow } from '../components/GameRow';
import { gameSubtitle, JoinButton } from '../components/JoinButton';
import { Eyebrow, Txt } from '../components/Txt';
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
      <Pressable onPress={() => act.setTab('profile')} hitSlop={8} accessibilityLabel="Profile">
        <Avatar name={me.name} color={me.color} size={40} uid={me.uid} />
      </Pressable>
    </Animated.View>
  );
}

// A simple drawn basketball for the empty "next run" card.
function Ball() {
  const line = { position: 'absolute' as const, backgroundColor: C.ink };
  return (
    <View style={{ paddingBottom: 4 }}>
      <View style={{ position: 'absolute', top: 4, left: 0, right: 0, bottom: 0, borderRadius: 32, backgroundColor: C.gd }} />
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.g, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: C.ink, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <View style={[line, { width: 3, height: 34 }]} />
          <View style={[line, { height: 3, width: 34 }]} />
        </View>
      </View>
    </View>
  );
}

function EmptyNext() {
  return (
    <View style={{ marginTop: 22, marginHorizontal: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 26, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Ball />
      <View style={{ flex: 1, gap: 3 }}>
        <Eyebrow color={C.eyebrowG}>Your next run</Eyebrow>
        <Txt w={800} size={24}>Nothing booked — yet</Txt>
        <Txt size={14} color={C.mute}>{"Grab a spot below and we'll ping you before tip-off."}</Txt>
      </View>
    </View>
  );
}

function NextCard() {
  const { s, act } = useApp();
  const g = s.games.find((x) => x.id === s.nextId && s.joined.has(x.id));
  if (!g) return <EmptyNext />;
  return (
    <View style={{ marginTop: 20, marginHorizontal: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 26, padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Eyebrow color={C.eyebrowG}>Your next run · Tonight</Eyebrow>
        <Eyebrow color={C.mute}>{s.checked ? '$5 refunded' : '$5 held'}</Eyebrow>
      </View>
      <View style={{ gap: 4 }}>
        <Txt w={800} size={26} color={C.paper} style={{ letterSpacing: 0 }}>{g.title}</Txt>
        <Txt size={15} color={C.body}>{g.place} · 7:00 PM · {g.level}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Bar pct={(g.have / g.cap) * 100} />
        <Txt mono w={600} size={13} color={C.paper}>{g.have}/{g.cap}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {s.checked ? (
          <Chunky style={{ flex: 1 }} height={48} depth={5} radius={999} bg={C.dark} shadow={C.screen} border={false} locked>
            <Txt w={800} size={16} color={C.g}>Checked in ✓</Txt>
            <Txt mono w={600} size={13} color={C.g}>+2</Txt>
          </Chunky>
        ) : (
          <Chunky style={{ flex: 1 }} height={48} depth={5} radius={999} bg={C.g} shadow={C.gd} border={false} onPress={act.checkIn}>
            <Txt w={800} size={16}>Check in ✓</Txt>
          </Chunky>
        )}
        <Chunky height={48} depth={5} radius={999} bg={C.dark} shadow={C.screen} border={false} onPress={act.openDetails} faceStyle={{ paddingHorizontal: 18 }}>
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
  const tonight = inArea.filter((g) => /today|tonight/i.test(g.day)).length;
  const list = inArea.filter((g) => g.id !== s.nextId && (filter === 'All' || g.sport === filter));

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 1 }}>
            <Txt w={600} size={15}>Good {daypart()}{me.name !== 'You' ? `, ${me.name.split(' ')[0]}` : ''}</Txt>
            <Txt size={13} color={C.mute}>{METRO[s.metro][0]}</Txt>
          </View>
          <ScoreChip />
        </View>
        <Txt w={900} size={58} style={{ textTransform: 'uppercase', lineHeight: 56 }}>
          {'Go play\noutside'}
          <Txt w={900} size={58} color={C.g}>.</Txt>
        </Txt>
        {tonight ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.teal }} />
            <Txt size={14} color={C.mute}>{tonight} {tonight === 1 ? 'run' : 'runs'} starting near you today</Txt>
          </View>
        ) : null}
      </View>

      <NextCard />

      <View style={{ paddingTop: 26, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt w={900} size={26} style={{ textTransform: 'uppercase' }}>Runs near you</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={() => act.setTab('maps')} style={{ borderBottomWidth: 1.5, borderColor: C.g }}>
            <Txt w={700} size={14} color={C.g}>See map</Txt>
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
              style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: on ? C.g : C.edge, backgroundColor: on ? C.g : C.card, justifyContent: 'center' }}
            >
              <Txt w={700} size={13} color={on ? C.ink : C.paper}>{sp}</Txt>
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
          <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderStyle: 'dashed', borderRadius: 18, padding: 18, gap: 4 }}>
            <Txt w={700} size={16}>No runs near you yet</Txt>
            <Txt size={14} color={C.mute}>
              {"Games in your area will show up here. Tap ＋ Host to post your own game, or turn on Demo mode in Profile to see sample games."}
            </Txt>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function daypart() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
