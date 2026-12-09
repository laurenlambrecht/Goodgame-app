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


/** Filter: three lines getting shorter, like a funnel. */
export function FilterIcon({ color, size = 14 }: { color: string; size?: number }) {
  const bar = { height: 2, borderRadius: 1, backgroundColor: color };
  return (
    <View style={{ width: size, height: size * 0.75, justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={[bar, { width: size }]} />
      <View style={[bar, { width: size * 0.62 }]} />
      <View style={[bar, { width: size * 0.25 }]} />
    </View>
  );
}
