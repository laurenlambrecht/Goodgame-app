import { ReactNode, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Chunky } from '../components/Chunky';
import { ChevronIcon } from '../components/Icons';
import { Field } from '../components/Field';
import { Eyebrow, Light, Txt } from '../components/Txt';
import { SPORT } from '../data';
import { acceptFriend, addFriend, friendlyError, removeFriendship, searchUsers } from '../social/api';
import { useFriends } from '../social/hooks';
import { personActions } from '../social/safetyUi';
import { useSocial } from '../social/SocialProvider';
import { Person, Profile } from '../social/types';
import { useApp } from '../store';
import { C } from '../theme';
import { ChatScreen } from './ChatScreen';
import { NewChatScreen } from './NewChatScreen';

function SmallBtn({ label, onPress, bg = C.card }: { label: string; onPress?: () => void; bg?: string }) {
  return (
    <Chunky depth={3} radius={10} height={34} bg={bg} onPress={onPress} locked={!onPress} faceStyle={{ paddingHorizontal: 12 }}>
      <Txt w={800} size={13}>{label}</Txt>
    </Chunky>
  );
}

function SecHd({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={{ paddingTop: 26, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Txt w={900} size={24} style={{ textTransform: 'uppercase' }}>{title}</Txt>
      {right}
    </View>
  );
}

function PersonRow({ uid, name, sub, color, right, onLongPress }: { uid: string; name: string; sub: string; color: string; right?: ReactNode; onLongPress?: () => void }) {
  return (
    <Pressable onLongPress={onLongPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 16, padding: 12 }}>
      <Avatar name={name} color={color} size={38} uid={uid} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt w={700} numberOfLines={1}>{name}</Txt>
        <Txt size={13} color={C.mute} numberOfLines={1}>{sub}</Txt>
      </View>
      {right}
    </Pressable>
  );
}

function NotConnected() {
  return (
    <View style={{ marginHorizontal: 22, marginTop: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderStyle: 'dashed', borderRadius: 18, padding: 18, gap: 4 }}>
      <Txt w={700} size={16}>Friends and game chats are almost here</Txt>
      <Txt size={14} color={C.mute}>This build isn’t connected to the GoodGame server yet, so profiles, friends and chats are switched off.</Txt>
    </View>
  );
}

export function CrewScreen() {
  const insets = useSafeAreaInsets();
  const { act } = useApp();
  const { ready, profile, groups, blockedIds } = useSocial();
  const { me, friends, incoming, outgoing } = useFriends();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [chat, setChat] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!ready || !me) return;
    if (q.trim().replace(/^@/, '').length < 2) return setResults([]);
    setSearching(true);
    let live = true;
    const t = setTimeout(() => {
      searchUsers(q, me)
        .then((r) => live && setResults(r.filter((p) => !blockedIds.has(p.uid))))
        .catch(() => live && setResults([]))
        .finally(() => live && setSearching(false));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, ready, me, blockedIds]);

  if (!ready || !profile) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 140 }}>
        <View style={{ paddingTop: 8, paddingHorizontal: 22 }}>
          <Txt w={900} size={44} style={{ textTransform: 'uppercase', lineHeight: 46 }}>Your crew<Txt w={900} size={44} color={C.g}>.</Txt></Txt>
        </View>
        <NotConnected />
      </ScrollView>
    );
  }

  const statusWith = (uid: string) => {
    if (friends.some((x) => x.p.uid === uid)) return 'friends';
    if (outgoing.some((x) => x.p.uid === uid)) return 'sent';
    if (incoming.some((x) => x.p.uid === uid)) return 'theyAsked';
    return 'none';
  };

  const add = async (p: Profile) => {
    try {
      const r = await addFriend(profile, p);
      act.toast(r === 'accepted' ? `You and ${p.displayName} are friends` : r === 'sent' ? `Friend request sent to ${p.displayName}` : 'Already connected');
    } catch (e) {
      act.toast(friendlyError(e));
    }
  };

  // Press and hold a player: remove them, or report or block them.
  const friendActions = (id: string, p: Person) =>
    personActions(profile.uid, p, act.toast, [{ text: 'Remove friend', onPress: () => confirmRemove(id, p.name, false) }]);

  const confirmRemove = (id: string, name: string, pending: boolean) =>
    Alert.alert(pending ? `Cancel request to ${name}?` : `Remove ${name}?`, undefined, [
      { text: 'Keep', style: 'cancel' },
      { text: pending ? 'Cancel request' : 'Remove friend', style: 'destructive', onPress: () => removeFriendship(id).catch((e) => act.toast(friendlyError(e))) },
    ]);

  return (
    <>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 140 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: 8, paddingHorizontal: 22, gap: 2 }}>
          <Txt size={14} color={C.mute}>@{profile.username}</Txt>
          <Txt w={900} size={44} style={{ textTransform: 'uppercase', lineHeight: 46 }}>Your crew<Txt w={900} size={44} color={C.g}>.</Txt></Txt>
        </View>

        <View style={{ paddingHorizontal: 22, paddingTop: 18, gap: 10 }}>
          <Field value={q} onChangeText={setQ} placeholder="Find friends by @username" autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
          {q.trim().length >= 2 ? (
            results.length ? (
              results.map((p) => {
                const st = statusWith(p.uid);
                return (
                  <PersonRow
                    key={p.uid}
                    uid={p.uid}
                    onLongPress={() => personActions(profile.uid, { uid: p.uid, name: p.displayName, username: p.username, color: p.color }, act.toast)}
                    name={p.displayName}
                    color={p.color}
                    sub={`@${p.username}${p.sports?.length ? ' · ' + p.sports.join(', ') : ''}`}
                    right={
                      st === 'friends' ? <SmallBtn label="Friends" /> : st === 'sent' ? <SmallBtn label="Requested" /> : <SmallBtn label={st === 'theyAsked' ? 'Accept' : 'Add'} bg={C.g} onPress={() => add(p)} />
                    }
                  />
                );
              })
            ) : (
              <Txt size={14} color={C.mute}>{searching ? 'Searching…' : 'No players with that username.'}</Txt>
            )
          ) : null}
        </View>

        {incoming.length ? (
          <>
            <SecHd title="Friend requests" right={<Txt mono size={12} color={C.mute}>{incoming.length} NEW</Txt>} />
            <View style={{ gap: 10, paddingHorizontal: 22 }}>
              {incoming.map(({ f, p }) => (
                <PersonRow
                  key={f.id}
                  uid={p.uid}
                  name={p.name}
                  color={p.color}
                  sub={`@${p.username} wants to be friends`}
                  onLongPress={() => personActions(profile.uid, p, act.toast)}
                  right={
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <SmallBtn label="Accept" bg={C.g} onPress={() => acceptFriend(f.id).catch((e) => act.toast(friendlyError(e)))} />
                      <SmallBtn label="Remove" onPress={() => removeFriendship(f.id).catch((e) => act.toast(friendlyError(e)))} />
                    </View>
                  }
                />
              ))}
            </View>
          </>
        ) : null}

        <SecHd title="Game chats" right={<SmallBtn label="+ New" bg={C.g} onPress={() => setCreating(true)} />} />
        <View style={{ gap: 10, paddingHorizontal: 22 }}>
          {groups.length ? (
            groups.map((g) => (
              <Pressable key={g.id} onPress={() => setChat(g.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 16, padding: 12 }}>
                <View style={{ width: 42, height: 42, borderRadius: 12, borderWidth: 2, borderColor: C.edge, backgroundColor: SPORT[g.sport]?.[0] ?? C.g, alignItems: 'center', justifyContent: 'center' }}><Light>
                  <Txt w={900} size={16}>{g.members.length}</Txt>
                </Light></View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Txt w={700} numberOfLines={1}>{g.title}</Txt>
                  <Txt size={13} color={C.mute} numberOfLines={1}>{g.lastMessage || [g.schedule, g.place].filter(Boolean).join(' · ') || g.sport}</Txt>
                </View>
                <ChevronIcon color={C.muteD} />
              </Pressable>
            ))
          ) : (
            <Txt size={14} color={C.mute}>Got a game that happens every week? Start a chat for it and invite your friends.</Txt>
          )}
        </View>

        <SecHd title="Friends" right={<Txt mono size={12} color={C.mute}>{friends.length}</Txt>} />
        <View style={{ gap: 10, paddingHorizontal: 22 }}>
          {friends.length ? (
            friends.map(({ f, p }) => (
              <PersonRow key={f.id} uid={p.uid} name={p.name} color={p.color} sub={`@${p.username}`} onLongPress={() => friendActions(f.id, p)} />
            ))
          ) : (
            <Txt size={14} color={C.mute}>No friends yet. Search for a username above to add someone.</Txt>
          )}
          {outgoing.map(({ f, p }) => (
            <PersonRow key={f.id} uid={p.uid} name={p.name} color={p.color} sub={`@${p.username} · request sent`} right={<SmallBtn label="Cancel" onPress={() => confirmRemove(f.id, p.name, true)} />} />
          ))}
          {friends.length ? <Eyebrow color={C.tabMute}>Press and hold a friend to remove, report or block them</Eyebrow> : null}
        </View>
      </ScrollView>

      <Modal visible={chat != null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setChat(null)}>
        {chat ? <ChatScreen groupId={chat} onClose={() => setChat(null)} /> : null}
      </Modal>
      <Modal visible={creating} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCreating(false)}>
        <NewChatScreen
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            setTimeout(() => setChat(id), 400);
          }}
        />
      </Modal>
    </>
  );
}
