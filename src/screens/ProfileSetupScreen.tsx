import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Chunky } from '../components/Chunky';
import { PencilIcon } from '../components/Icons';
import { Field } from '../components/Field';
import { Pill } from '../components/Pill';
import { Eyebrow, Txt } from '../components/Txt';
import { METRO, MetroKey, Sport, SPORT } from '../data';
import { deleteAccount, friendlyError, refreshPerson, saveProfile, signOut } from '../social/api';
import { pickPhoto, PhotoSource, savePhoto, usePhoto } from '../social/photos';
import { useSocial } from '../social/SocialProvider';
import { Profile, USERNAME_RE } from '../social/types';
import { C } from '../theme';

const COLORS = [C.g, C.o, C.b, C.y, '#c9a7ff', '#ff9ec4'];
const SPORTS = Object.keys(SPORT) as Sport[];

// First-run profile setup, and the "Edit profile" screen (mode="edit").
export function ProfileSetupScreen({ mode = 'setup', onDone }: { mode?: 'setup' | 'edit'; onDone?: () => void }) {
  const insets = useSafeAreaInsets();
  const { user, profile, friendships, groups } = useSocial();
  const [name, setName] = useState(profile?.displayName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [metro, setMetro] = useState<MetroKey>(profile?.metro ?? 'LA');
  const [sports, setSports] = useState<Sport[]>(profile?.sports ?? []);
  const [color, setColor] = useState(profile?.color ?? C.g);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const savedPhoto = usePhoto(user?.uid);
  // undefined = unchanged, null = removed, string = new photo
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const shownPhoto = photo === undefined ? savedPhoto : photo;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const uname = username.trim().replace(/^@/, '').toLowerCase();

  const save = async () => {
    if (!user || busy) return;
    if (!name.trim()) return setErr('Add your name.');
    if (!USERNAME_RE.test(uname)) return setErr('Usernames are 3 to 20 letters, numbers, _ or .');
    setErr('');
    setBusy(true);
    const p: Profile = { uid: user.uid, displayName: name.trim(), username: uname, metro, sports, color, bio };
    try {
      await saveProfile(p, profile?.username);
      if (photo !== undefined) await savePhoto(user.uid, photo);
      if (profile) refreshPerson(p, friendships, groups);
      onDone?.();
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const choose = async (from: PhotoSource) => {
    try {
      const d = await pickPhoto(from);
      if (d) setPhoto(d);
    } catch (e) {
      Alert.alert('Couldn’t add photo', friendlyError(e));
    }
  };

  const changePhoto = () =>
    Alert.alert('Profile picture', undefined, [
      { text: 'Choose from library', onPress: () => choose('library') },
      { text: 'Take a photo', onPress: () => choose('camera') },
      ...(shownPhoto ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: () => setPhoto(null) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  const confirmDelete = () => {
    if (!profile) return;
    Alert.alert('Delete your account?', 'This removes your profile, friends and chat memberships. It can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount(profile, friendships, groups);
          } catch (e) {
            Alert.alert('Couldn’t delete', friendlyError(e));
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: mode === 'setup' ? insets.top + 28 : 24, paddingBottom: insets.bottom + 40, paddingHorizontal: 22, gap: 18 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Eyebrow color={C.gd}>{mode === 'setup' ? 'Step 2 of 2' : 'Edit profile'}</Eyebrow>
          {mode === 'edit' ? (
            <Pressable onPress={onDone} hitSlop={10}>
              <Txt w={700}>Cancel</Txt>
            </Pressable>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Change profile picture">
            <Avatar name={name || '?'} color={color} size={72} photo={shownPhoto} />
            <View style={{ position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, alignItems: 'center', justifyContent: 'center' }}>
              {shownPhoto ? <PencilIcon color={C.ink} /> : <Txt w={900} size={14} color={C.ink}>+</Txt>}
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Txt w={900} size={26} style={{ letterSpacing: 0 }} numberOfLines={1}>{name.trim() || 'Your name'}</Txt>
            <Txt size={14} color={C.mute}>@{uname || 'username'} · {METRO[metro][0]}</Txt>
            <Pressable onPress={changePhoto} hitSlop={6}>
              <Txt w={700} size={14} color={C.gd}>{shownPhoto ? 'Change photo' : 'Add a profile picture'}</Txt>
            </Pressable>
          </View>
        </View>

        <Field label="Name" value={name} onChangeText={setName} placeholder="What should players call you?" maxLength={40} textContentType="name" />
        <Field label="Username" value={username} onChangeText={setUsername} placeholder="for friends to find you" autoCapitalize="none" autoCorrect={false} maxLength={21} />

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Color</Eyebrow>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                accessibilityLabel={`Color ${c}`}
                style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, borderWidth: color === c ? 4 : 2, borderColor: C.edge }}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Home city</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(METRO) as MetroKey[]).map((k) => (
              <Pill key={k} label={METRO[k][0]} on={metro === k} onPress={() => setMetro(k)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Sports you play</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SPORTS.map((sp) => (
              <Pill
                key={sp}
                label={sp}
                bg={SPORT[sp][0]}
                on={sports.includes(sp)}
                onPress={() => setSports((xs) => (xs.includes(sp) ? xs.filter((x) => x !== sp) : [...xs, sp]))}
              />
            ))}
          </View>
        </View>

        <Field label="About you (optional)" value={bio} onChangeText={setBio} placeholder="Point guard, plays Thursdays, always brings a ball" multiline maxLength={160} style={{ minHeight: 80, textAlignVertical: 'top' }} />

        {err ? <Txt size={14} color={C.miss}>{err}</Txt> : null}

        <Chunky height={54} depth={5} radius={14} bg={C.g} shadow={C.gd} border={false} onPress={save}>
          <Txt w={800} size={17}>{busy ? 'Saving…' : mode === 'setup' ? 'Let’s play' : 'Save'}</Txt>
        </Chunky>

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, paddingTop: 4 }}>
          <Pressable onPress={() => signOut()} hitSlop={8}>
            <Txt w={700} size={14} color={C.mute}>Sign out</Txt>
          </Pressable>
          {mode === 'edit' ? (
            <Pressable onPress={confirmDelete} hitSlop={8}>
              <Txt w={700} size={14} color={C.miss}>Delete account</Txt>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
