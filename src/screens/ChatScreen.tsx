import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Chunky } from '../components/Chunky';
import { ArrowUpIcon, ChevronIcon } from '../components/Icons';
import { Eyebrow, Light, Txt } from '../components/Txt';
import { addToGroup, friendlyError, leaveGroup, sendMessage, watchMessages } from '../social/api';
import { useFriends } from '../social/hooks';
import { askBlock, askReport, personActions } from '../social/safetyUi';
import { useSocial } from '../social/SocialProvider';
import { Message } from '../social/types';
import { C, font } from '../theme';

const clock = (ms: number) => {
  const d = new Date(ms);
  const today = new Date().toDateString() === d.toDateString();
  const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return today ? t : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${t}`;
};

export function ChatScreen({ groupId, onClose }: { groupId: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { profile, groups, blockedIds } = useSocial();
  const { friends } = useFriends();
  const g = groups.find((x) => x.id === groupId);
  const [allMsgs, setMsgs] = useState<Message[]>([]);
  // Messages from players you blocked are hidden.
  const msgs = allMsgs.filter((m) => !blockedIds.has(m.uid));
  const [text, setText] = useState('');
  const [panel, setPanel] = useState(false);
  const list = useRef<FlatList<Message>>(null);

  useEffect(() => watchMessages(groupId, setMsgs), [groupId]);

  // Close if the chat drops out of our list (we left, or someone removed us).
  const seen = useRef(false);
  useEffect(() => {
    if (g) seen.current = true;
    else if (seen.current) onClose();
  }, [g, onClose]);

  if (!profile) return null;
  if (!g) {
    return (
      <View style={{ flex: 1, backgroundColor: C.screen, alignItems: 'center', justifyContent: 'center' }}>
        <Txt color={C.mute}>Loading chat…</Txt>
      </View>
    );
  }

  const send = async () => {
    const body = text;
    if (!body.trim()) return;
    setText('');
    try {
      await sendMessage(groupId, profile, body);
    } catch (e) {
      setText(body);
      Alert.alert('Not sent', friendlyError(e));
    }
  };

  const notIn = friends.filter((x) => !g.members.includes(x.p.uid));
  const members = g.members.map((id) => g.people[id]).filter(Boolean);

  const leave = () =>
    Alert.alert(`Leave ${g.title}?`, 'You’ll stop getting messages from this chat. A friend in it can add you back.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => leaveGroup(groupId, profile.uid).then(onClose, (e) => Alert.alert('Couldn’t leave', friendlyError(e))) },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: 16, paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.edge, backgroundColor: C.screen, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={onClose} hitSlop={10}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ChevronIcon color={C.paper} dir="left" size={9} />
              <Txt w={700}>Back</Txt>
            </View>
          </Pressable>
          <Pressable onPress={() => setPanel((p) => !p)} hitSlop={10}>
            <Txt w={700}>{panel ? 'Done' : `${g.members.length} players`}</Txt>
          </Pressable>
        </View>
        <Txt w={900} size={26} style={{ textTransform: 'uppercase' }} numberOfLines={1}>{g.title}</Txt>
        <Eyebrow color={C.mute}>{[g.sport, g.schedule, g.place].filter(Boolean).join(' · ')}</Eyebrow>
      </View>

      {panel ? (
        <FlatList
          contentContainerStyle={{ padding: 18, gap: 10 }}
          data={members}
          keyExtractor={(p) => p.uid}
          ListHeaderComponent={<Eyebrow color={C.mute}>In this chat</Eyebrow>}
          renderItem={({ item: p }) => (
            <Pressable
              disabled={p.uid === profile.uid}
              onPress={() => personActions(profile.uid, p)}
              accessibilityHint="Report or block this player"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <Avatar name={p.name} color={p.color} size={34} uid={p.uid} />
              <Txt w={700} style={{ flex: 1 }}>{p.name}{p.uid === profile.uid ? ' (you)' : blockedIds.has(p.uid) ? ' (blocked)' : ''}</Txt>
              <Txt size={13} color={C.mute}>@{p.username}</Txt>
            </Pressable>
          )}
          ListFooterComponent={
            <View style={{ gap: 10, paddingTop: 16 }}>
              <Eyebrow color={C.mute}>Add friends</Eyebrow>
              {notIn.length ? (
                notIn.map(({ p }) => (
                  <View key={p.uid} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar name={p.name} color={p.color} size={34} uid={p.uid} />
                    <Txt w={700} style={{ flex: 1 }}>{p.name}</Txt>
                    <Chunky depth={3} radius={10} height={34} onPress={() => addToGroup(groupId, [p]).catch((e) => Alert.alert('Couldn’t add', friendlyError(e)))} faceStyle={{ paddingHorizontal: 14 }}>
                      <Txt w={800} size={14}>Add</Txt>
                    </Chunky>
                  </View>
                ))
              ) : (
                <Txt size={14} color={C.mute}>All your friends are already here. Add more friends from the Crew tab.</Txt>
              )}
              <Txt size={13} color={C.tabMute} style={{ paddingTop: 8 }}>Tap a player to report or block them. Press and hold a message to report it.</Txt>
              <Pressable onPress={leave} style={{ paddingTop: 18 }}>
                <Txt w={700} color={C.miss}>Leave chat</Txt>
              </Pressable>
            </View>
          }
        />
      ) : (
        <FlatList
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1, justifyContent: msgs.length ? 'flex-end' : 'center' }}
          data={msgs}
          keyExtractor={(m) => m.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <Txt color={C.mute} style={{ textAlign: 'center' }}>
              {'No messages yet. Say who’s in for next game.'}
            </Txt>
          }
          renderItem={({ item: m, index }) => {
            const mine = m.uid === profile.uid;
            const firstOfRun = index === 0 || msgs[index - 1].uid !== m.uid;
            return (
              <Pressable
                disabled={mine}
                onLongPress={() => {
                  const who = g.people[m.uid] ?? { uid: m.uid, name: m.name, username: '', color: C.g };
                  Alert.alert(m.name, undefined, [
                    { text: 'Report message', onPress: () => askReport(profile.uid, 'message', { kind: 'message', groupId, messageId: m.id, userId: m.uid, text: m.text }) },
                    { text: `Block ${m.name}`, style: 'destructive', onPress: () => askBlock(profile.uid, who) },
                    { text: 'Cancel', style: 'cancel' },
                  ]);
                }}
                style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginTop: firstOfRun ? 6 : 0 }}
              >
                {!mine && firstOfRun ? <Txt w={700} size={12} color={C.mute} style={{ marginBottom: 2, marginLeft: 4 }}>{m.name}</Txt> : null}
                <View style={{ maxWidth: '80%', paddingVertical: 9, paddingHorizontal: 13, borderRadius: 20, borderBottomRightRadius: mine ? 6 : 20, borderBottomLeftRadius: mine ? 20 : 6, backgroundColor: mine ? C.g : C.card }}>
                  <Txt size={15} color={mine ? C.ink : C.paper} w={mine ? 600 : 400}>{m.text}</Txt>
                </View>
                <Txt mono size={10} color={C.tabMute} style={{ marginTop: 2, marginHorizontal: 4 }}>{clock(m.at)}</Txt>
              </Pressable>
            );
          }}
        />
      )}

      {panel ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, paddingBottom: Math.max(12, insets.bottom), borderTopWidth: 1, borderColor: C.edge, backgroundColor: C.screen }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message the crew"
            placeholderTextColor={C.tabMute}
            multiline
            maxLength={2000}
            style={{ flex: 1, maxHeight: 120, minHeight: 42, borderWidth: 1, borderColor: C.edge, borderRadius: 21, backgroundColor: C.card, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: font(500), fontSize: 16, color: C.paper }}
          />
          <Chunky depth={3} radius={21} height={42} bg={C.g} shadow={C.gd} border={false} onPress={send} faceStyle={{ width: 42 }}>
            <ArrowUpIcon color={C.ink} />
          </Chunky>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
