import { View } from 'react-native';
import { C } from '../theme';
import { Txt } from './Txt';

export function Avatar({ name, color = C.g, size = 40 }: { name: string; color?: string; size?: number }) {
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: C.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt w={800} size={Math.round(size * 0.42)} color={C.ink}>{initial}</Txt>
    </View>
  );
}
