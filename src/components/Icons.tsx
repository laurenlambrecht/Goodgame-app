import { View } from 'react-native';

// Small line icons drawn with views, used instead of emoji and symbol characters.

export function CheckIcon({ color, size = 14 }: { color: string; size?: number }) {
  const t = Math.max(2, Math.round(size / 6));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.45,
          height: size * 0.8,
          borderRightWidth: t,
          borderBottomWidth: t,
          borderColor: color,
          transform: [{ translateY: -size * 0.1 }, { rotate: '45deg' }],
        }}
      />
    </View>
  );
}

export function CloseIcon({ color, size = 12 }: { color: string; size?: number }) {
  const bar = { position: 'absolute' as const, width: size * 1.2, height: 2, borderRadius: 1, backgroundColor: color };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
}

/** A chevron pointing left or right. */
export function ChevronIcon({ color, size = 10, dir = 'right' }: { color: string; size?: number; dir?: 'left' | 'right' }) {
  return (
    <View style={{ width: size, height: size * 1.4, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size,
          height: size,
          borderTopWidth: 2,
          borderRightWidth: 2,
          borderColor: color,
          transform: [{ rotate: dir === 'right' ? '45deg' : '-135deg' }],
        }}
      />
    </View>
  );
}

export function ArrowUpIcon({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          position: 'absolute',
          top: 2,
          width: size * 0.55,
          height: size * 0.55,
          borderTopWidth: 2.5,
          borderLeftWidth: 2.5,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View style={{ position: 'absolute', top: 2, bottom: 0, width: 2.5, borderRadius: 1, backgroundColor: color }} />
    </View>
  );
}

/** Target ring: "show my location". */
export function LocateIcon({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.3, height: size * 0.3, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

export function PencilIcon({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.32, height: size * 1.1, borderRadius: 1, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
    </View>
  );
}

/** Pickup game with no spot count: a plain dot. */
export function PickupIcon({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** League: three stacked bars, like a standings table. */
export function LeagueIcon({ color, size = 14 }: { color: string; size?: number }) {
  const bar = { height: 2.5, borderRadius: 1, backgroundColor: color };
  return (
    <View style={{ width: size, height: size * 0.8, justifyContent: 'space-between' }}>
      <View style={[bar, { width: size }]} />
      <View style={[bar, { width: size * 0.75 }]} />
      <View style={[bar, { width: size * 0.5 }]} />
    </View>
  );
}

/** Tournament: a small trophy (cup, stem and base). */
export function TrophyIcon({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View style={{ width: size * 0.8, height: size * 0.5, borderBottomLeftRadius: size * 0.4, borderBottomRightRadius: size * 0.4, backgroundColor: color }} />
      <View style={{ width: 2.5, height: size * 0.25, backgroundColor: color }} />
      <View style={{ width: size * 0.6, height: 2.5, borderRadius: 1, backgroundColor: color }} />
    </View>
  );
}
