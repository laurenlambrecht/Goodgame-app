import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { Chunky } from '../components/Chunky';
import { CheckIcon } from '../components/Icons';
import { Field } from '../components/Field';
import { Pill } from '../components/Pill';
import { Eyebrow, Txt } from '../components/Txt';
import { Sport, SPORT } from '../data';
import { createGroup, friendlyError } from '../social/api';
import { useFriends } from '../social/hooks';
import { useSocial } from '../social/SocialProvider';
import { C } from '../theme';

const SPORTS = Object.keys(SPORT) as Sport[];

// Start a group chat for a game that happens again and again.
export function NewChatScreen({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { profile } = useSocial();
  const { friends } = useFriends();
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState<Sport>(profile?.sports[0] ?? 'Basketball');
  const [place, setPlace] = useState('');
  const [schedule, setSchedule] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const create = async () => {
    if (!profile || busy) return;
    if (!title.trim()) return setErr('Give the game a name.');
    setBusy(true);
    setErr('');
    try {
      const id = await createGroup(profile, { title, sport, place, schedule }, friends.filter((x) => picked.has(x.p.uid)).map((x) => x.p));
      onCreated(id);
    } catch (e) {
      setErr(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingBottom: 48, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Eyebrow color={C.gd}>New game chat</Eyebrow>
          <Pressable onPress={onClose} hitSlop={10}>
            <Txt w={700}>Cancel</Txt>
          </Pressable>
        </View>
        <Txt size={15} color={C.body}>For a game your crew plays regularly. Everyone in the chat can plan, swap news and add friends.</Txt>

        <Field label="Game name" value={title} onChangeText={setTitle} placeholder="Thursday night hoops" maxLength={40} />
        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Sport</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SPORTS.map((sp) => (
              <Pill key={sp} label={sp} bg={SPORT[sp][0]} on={sport === sp} onPress={() => setSport(sp)} />
            ))}
          </View>
        </View>
        <Field label="Where" value={place} onChangeText={setPlace} placeholder="Venice Courts" maxLength={60} />
        <Field label="When it repeats" value={schedule} onChangeText={setSchedule} placeholder="Thursdays · 7PM" maxLength={40} />

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Invite friends</Eyebrow>
          {friends.length ? (
            friends.map(({ p }) => {
              const on = picked.has(p.uid);
              return (
                <Pressable
                  key={p.uid}
                  onPress={() => setPicked((s) => { const n = new Set(s); if (on) n.delete(p.uid); else n.add(p.uid); return n; })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 2, borderColor: C.edge, backgroundColor: on ? C.gt : C.card }}
                >
                  <Avatar name={p.name} color={p.color} size={34} uid={p.uid} />
                  <View style={{ flex: 1 }}>
                    <Txt w={700}>{p.name}</Txt>
                    <Txt size={13} color={C.mute}>@{p.username}</Txt>
                  </View>
                  {on ? <CheckIcon color={C.g} size={16} /> : <Txt w={900} size={18}>+</Txt>}
                </Pressable>
              );
            })
          ) : (
            <Txt size={14} color={C.mute}>No friends yet. You can still start the chat and add friends later.</Txt>
          )}
        </View>

        {err ? <Txt size={14} color={C.miss}>{err}</Txt> : null}
        <Chunky height={54} depth={5} radius={14} bg={C.g} shadow={C.gd} border={false} onPress={create}>
          <Txt w={800} size={17}>{busy ? 'Creating…' : 'Start chat'}</Txt>
        </Chunky>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
