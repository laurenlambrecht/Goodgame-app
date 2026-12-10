import { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Chunky } from '../components/Chunky';
import { CheckIcon, ChevronIcon, LocateIcon } from '../components/Icons';
import { GameRow } from '../components/GameRow';
import { Eyebrow, Txt } from '../components/Txt';
import { AREA, Hist, METRO } from '../data';
import { LINKS, open } from '../legal';
import { friendlyError } from '../social/api';
import { useMe } from '../social/hooks';
import { unblockUser } from '../social/safety';
import { useSocial } from '../social/SocialProvider';
import { useApp } from '../store';
import { ProfileSetupScreen } from './ProfileSetupScreen';
import { C } from '../theme';

const dot = (h: Exclude<Hist, null>) => (h === 'ok' ? C.g : h === 'late' ? C.o : C.miss);

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Chunky depth={0} radius={999} height={38} bg={C.card} onPress={onPress} faceStyle={{ paddingHorizontal: 16 }}>
      <Txt w={800} size={14}>{label}</Txt>
    </Chunky>
  );
}

function SecHd({ title, right }: { title: string; right?: string }) {
  return (
    <View style={{ paddingTop: 26, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Txt w={900} size={24} style={{ textTransform: 'uppercase' }}>{title}</Txt>
      {right ? <Txt mono size={12} color={C.mute}>{right}</Txt> : null}
    </View>
  );
}

export function ProfileScreen() {
  const { s, act } = useApp();
  const insets = useSafeAreaInsets();
  const ok = s.hist.filter((h) => h === 'ok').length;
  const late = s.hist.filter((h) => h === 'late').length;
  const mine = s.games.filter((g) => s.joined.has(g.id));
  const misses = s.hist.filter((h) => h === 'miss').length;
  const shown = s.hist.filter((h): h is Exclude<Hist, null> => h != null);
  const shows = ok + late;
  const unlocked = shows >= 3;
  // Runs shown up for in a row, counting back from the latest.
  let streak = 0;
  for (let i = shown.length - 1; i >= 0 && shown[i] !== 'miss'; i--) streak++;
  const me = useMe(s.demo);
  const { profile, blocked } = useSocial();
  const [editing, setEditing] = useState(false);
  const card = { marginHorizontal: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 22, padding: 16 } as const;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: 12, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 }}>
          <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: C.g }}>
            <Avatar name={me.name} color={me.color} size={58} uid={me.uid} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Txt w={900} size={28} numberOfLines={1} style={{ textTransform: 'uppercase', lineHeight: 30 }}>{me.name}</Txt>
            <Txt size={14} color={C.mute} numberOfLines={1}>{me.handle} · {METRO[s.metro][0]}</Txt>
          </View>
        </View>
        <SmallBtn label="Edit" onPress={() => (profile ? setEditing(true) : act.toast('Settings coming soon'))} />
      </View>

      {!s.demo && profile?.bio ? (
        <Txt size={15} color={C.body} style={{ paddingHorizontal: 22, paddingTop: 14 }}>{profile.bio}</Txt>
      ) : null}

      <View style={{ marginTop: 18, marginHorizontal: 22, backgroundColor: C.card, borderWidth: 1, borderColor: unlocked ? C.g : C.gd, borderRadius: 26, padding: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ paddingBottom: 4 }}>
            <View style={{ position: 'absolute', top: 4, left: 0, right: 0, bottom: 0, borderRadius: 14, backgroundColor: C.gd }} />
            <View style={{ width: 50, height: 50, borderRadius: 14, backgroundColor: C.g, alignItems: 'center', justifyContent: 'center' }}>
              {unlocked ? <CheckIcon color={C.ink} size={22} /> : <LocateIcon color={C.ink} size={22} />}
            </View>
          </View>
          <View>
            <Eyebrow color={C.g}>Status</Eyebrow>
            <Txt w={900} size={30} style={{ textTransform: 'uppercase', lineHeight: 32 }}>{unlocked ? 'Regular' : 'Rookie'}</Txt>
          </View>
        </View>
        <Txt size={14} color={C.body}>
          {unlocked
            ? 'Competitive runs unlocked. Keep showing up to stay in priority access.'
            : `Show up to ${3 - shows} more ${3 - shows === 1 ? 'run' : 'runs'} to unlock competitive games.`}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < Math.min(shows, 3) ? C.g : C.line }} />
          ))}
          <Txt size={13} color={C.mute} style={{ marginLeft: 6 }}>{Math.min(shows, 3)} of 3</Txt>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, paddingTop: 12, paddingHorizontal: 22 }}>
        {[
          [String(s.gamesPlayed), 'Games', C.paper],
          [ok + late ? `${Math.round((ok / (ok + late)) * 100)}%` : '–', 'On time', C.paper],
          [String(misses), 'Strikes', misses ? C.miss : C.teal],
        ].map(([v, l, c]) => (
          <View key={l} style={{ flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 20, padding: 14, gap: 2 }}>
            <Txt w={900} size={28} color={c}>{v}</Txt>
            <Txt size={13} color={C.mute}>{l}</Txt>
          </View>
        ))}
      </View>

      <View style={[card, { marginTop: 12, gap: 12 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Eyebrow color={C.g}>Show-up streak</Eyebrow>
          <Txt size={13} color={C.mute}>{streak} {streak === 1 ? 'run' : 'runs'}</Txt>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 10 }, (_, i) => {
            const h = shown[i];
            const next = i === shown.length;
            return (
              <View
                key={i}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: h ? dot(h) : C.line,
                  borderWidth: next ? 2 : 0,
                  borderColor: C.g,
                }}
              />
            );
          })}
        </View>
        <Txt size={14} color={C.body}>
          {streak ? 'Every run you show up for adds a light. Keep it going to earn your crew’s trust.' : 'Your first run lights this up. Keep it going to earn your crew’s trust.'}
        </Txt>
      </View>

      <SecHd title="Home region" />
      <View style={[card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={700}>{AREA[METRO[s.metro][1]].full}</Txt>
          <Txt size={13} color={C.mute}>Your record travels with you</Txt>
        </View>
        <SmallBtn label="Switch" onPress={act.openRegion} />
      </View>

      <SecHd title="Upcoming" right={`${mine.length} GAMES`} />
      <View style={{ gap: 12, paddingHorizontal: 22 }}>
        {mine.length ? (
          mine.map((g) => (
            <GameRow key={g.id} g={g} subtitle={g.place} right={<SmallBtn label="Map" onPress={() => act.showGame(g.id)} />} />
          ))
        ) : (
          <Txt color={C.mute}>No upcoming games. Games you join show up here.</Txt>
        )}
      </View>

      <SecHd title="Settings" />
      <View style={[card, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={700}>Demo mode</Txt>
          <Txt size={13} color={C.mute}>Fill the app with sample games and a sample player to try things out.</Txt>
        </View>
        <Switch value={s.demo} onValueChange={act.setDemo} trackColor={{ true: C.g, false: C.line }} accessibilityLabel="Demo mode" />
      </View>

      {profile && blocked.length ? (
        <View style={[card, { marginTop: 12, gap: 10 }]}>
          <Txt w={700}>Blocked players</Txt>
          {blocked.map((p) => (
            <View key={p.uid} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={p.name} color={p.color} size={30} uid={p.uid} />
              <Txt style={{ flex: 1 }} numberOfLines={1}>{p.name}{p.username ? ` · @${p.username}` : ''}</Txt>
              <SmallBtn label="Unblock" onPress={() => unblockUser(profile.uid, p).then(() => act.toast(`${p.name} is unblocked`), (e) => act.toast(friendlyError(e)))} />
            </View>
          ))}
        </View>
      ) : null}

      <View style={[card, { marginTop: 12, paddingVertical: 4 }]}>
        {([
          ['Help & contact', LINKS.support],
          ['Terms of Use', LINKS.terms],
          ['Privacy Policy', LINKS.privacy],
        ] as const).map(([label, url], i) => (
          <Pressable key={label} onPress={() => open(url)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: C.edge }}>
            <Txt w={700} style={{ flex: 1 }}>{label}</Txt>
            <ChevronIcon color={C.muteD} />
          </Pressable>
        ))}
      </View>

      <Modal visible={editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(false)}>
        <ProfileSetupScreen mode="edit" onDone={() => setEditing(false)} />
      </Modal>
    </ScrollView>
  );
}
