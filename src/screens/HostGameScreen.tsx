import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Chunky } from '../components/Chunky';
import { Field } from '../components/Field';
import { Pill } from '../components/Pill';
import { Eyebrow, Txt } from '../components/Txt';
import { MetroKey, Sport, SPORT } from '../data';
import { friendlyError } from '../social/api';
import { hostGame } from '../social/games';
import { useSocial } from '../social/SocialProvider';
import { C } from '../theme';
import { DAY, dayLabel, parts } from '../when';

const SPORTS = Object.keys(SPORT) as Sport[];
const LEVELS = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];
// Start times from 6 AM to 10:30 PM, every half hour, as minutes after midnight.
const TIMES = Array.from({ length: 34 }, (_, i) => 360 + i * 30);

const midnight = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// Post a one-off game anyone nearby can find and join.
export function HostGameScreen({
  metro,
  center,
  onClose,
  onHosted,
}: {
  metro: MetroKey;
  center: { lat: number; lng: number };
  onClose: () => void;
  onHosted: (title: string) => void;
}) {
  const { profile } = useSocial();
  const [now] = useState(Date.now);
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => midnight(now) + i * DAY + 3600000 * 12), [now]);
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState<Sport>(profile?.sports[0] ?? 'Basketball');
  const [place, setPlace] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState<number | null>(null);
  const [level, setLevel] = useState(LEVELS[0]);
  const [cap, setCap] = useState(10);
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const start = time == null ? null : midnight(days[day]) + time * 60000;

  const post = async () => {
    if (!profile || busy) return;
    if (!title.trim()) return setErr('Give the game a name.');
    if (!place.trim()) return setErr('Say where you’re playing.');
    if (!pin) return setErr('Tap the map to drop a pin on the court or field.');
    if (start == null) return setErr('Pick a start time.');
    if (start < Date.now() + 15 * 60000) return setErr('Pick a time at least 15 minutes from now.');
    setBusy(true);
    setErr('');
    try {
      await hostGame(profile, { title, sport, place, notes, level, price, m: metro, lat: pin.lat, lng: pin.lng, start, cap });
      onHosted(title.trim());
    } catch (e) {
      setErr(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingBottom: 48, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Eyebrow color={C.gd}>Host a game</Eyebrow>
          <Pressable onPress={onClose} hitSlop={10}>
            <Txt w={700}>Cancel</Txt>
          </Pressable>
        </View>
        <Txt size={15} color={C.body}>Post a game and players nearby can find it on the map and join. You can cancel it any time.</Txt>

        <Field label="Game name" value={title} onChangeText={setTitle} placeholder="Friday night 5v5" maxLength={40} />
        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Sport</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SPORTS.map((sp) => (
              <Pill key={sp} label={sp} bg={SPORT[sp][0]} on={sport === sp} onPress={() => setSport(sp)} />
            ))}
          </View>
        </View>

        <Field label="Where" value={place} onChangeText={setPlace} placeholder="Rec center, court 2" maxLength={60} />
        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>{pin ? 'Pin dropped · tap to move it' : 'Tap the map where you’ll play'}</Eyebrow>
          <View style={{ height: 200, borderRadius: 16, borderWidth: 2, borderColor: C.edge, overflow: 'hidden' }}>
            <MapView
              style={{ flex: 1 }}
              initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.12, longitudeDelta: 0.12 }}
              onPress={(e) => setPin({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}
              showsUserLocation={false}
            >
              {pin ? <Marker coordinate={{ latitude: pin.lat, longitude: pin.lng }} pinColor={SPORT[sport][0]} /> : null}
            </MapView>
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Day</Eyebrow>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d, i) => (
              <Pill key={d} label={i < 2 ? dayLabel(d, now) : `${parts(d).weekday} ${new Date(d).getDate()}`} on={day === i} onPress={() => setDay(i)} />
            ))}
          </ScrollView>
        </View>
        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Start time</Eyebrow>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {TIMES.map((m) => (
              <Pill key={m} label={parts(midnight(now) + m * 60000).time} on={time === m} onPress={() => setTime(m)} />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Level</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {LEVELS.map((l) => (
              <Pill key={l} label={l} on={level === l} onPress={() => setLevel(l)} />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Eyebrow color={C.mute}>Players, you included</Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Chunky depth={3} radius={12} height={40} onPress={() => setCap((c) => Math.max(2, c - 1))} faceStyle={{ width: 44 }}>
              <Txt w={900} size={20}>−</Txt>
            </Chunky>
            <Txt mono w={700} size={22}>{cap}</Txt>
            <Chunky depth={3} radius={12} height={40} onPress={() => setCap((c) => Math.min(40, c + 1))} faceStyle={{ width: 44 }}>
              <Txt w={900} size={20}>+</Txt>
            </Chunky>
          </View>
        </View>

        <Field label="Cost (optional)" value={price} onChangeText={setPrice} placeholder="Free, or $5 for the court" maxLength={20} />
        <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Bring a light and a dark shirt" maxLength={300} multiline style={{ minHeight: 80 }} />

        {err ? <Txt size={14} color={C.miss}>{err}</Txt> : null}
        <Chunky height={54} depth={5} radius={14} bg={C.g} shadow={C.gd} border={false} onPress={post}>
          <Txt w={800} size={17}>{busy ? 'Posting…' : 'Post game'}</Txt>
        </Chunky>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
