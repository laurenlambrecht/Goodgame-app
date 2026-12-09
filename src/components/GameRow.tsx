import { ReactNode, useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Game, SPORT } from '../data';
import { C } from '../theme';
import { Light, Txt } from './Txt';

export function GameRow({ g, subtitle, right }: { g: Game; subtitle: string; right: ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [a]);
  return (
    <Animated.View
      style={{
        opacity: a,
        transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: C.edge,
        borderRadius: 22,
        paddingVertical: 16,
        paddingHorizontal: 16,
      }}
    >
      <View style={{ width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: SPORT[g.sport][0] }}>
        <Light>
          <Txt mono w={700} size={10} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>{g.day}</Txt>
          <Txt w={900} size={g.time.length > 4 ? 16 : 20} style={{ lineHeight: 22 }}>{g.time}</Txt>
        </Light>
      </View>
      <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
        <Txt w={700} size={16} numberOfLines={1}>{g.title}</Txt>
        <Txt size={13} color={C.mute} numberOfLines={1}>{subtitle}</Txt>
        <Who g={g} />
      </View>
      {right}
    </Animated.View>
  );
}

const friendly = (level: string) => /beginner|all levels/i.test(level);

// Who's going and how many spots are left, plus a "Beginner friendly" tag, when the game has that information.
function Who({ g }: { g: Game }) {
  const left = g.cap ? Math.max(0, g.cap - g.have) : null;
  const host = g.hosted?.hostName.split(' ')[0];
  const others = g.hosted ? g.hosted.players.length - 1 : 0;
  const going = host ? (others > 0 ? `${host} +${others}` : host) : g.cap && g.have > 0 ? `${g.have} going` : null;
  if (!going && left == null && !friendly(g.level)) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 5, rowGap: 4, marginTop: 2 }}>
      {going || left != null ? (
        <Txt size={12} color={C.mute}>
          {going}
          {going && left != null ? ' · ' : ''}
          {left != null ? <Txt size={12} w={700} color={left ? C.teal : C.miss}>{left ? `${left} left` : 'Full'}</Txt> : null}
        </Txt>
      ) : null}
      {friendly(g.level) ? <Txt size={12} color={C.mute}>{going || left != null ? '· ' : ''}Beginner friendly</Txt> : null}
    </View>
  );
}
