import { Pressable } from 'react-native';
import { C } from '../theme';
import { Txt } from './Txt';

// Selectable chip, same look as the sport filters on Play.
export function Pill({ label, on, onPress, bg }: { label: string; on: boolean; onPress: () => void; bg?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{
        height: 36,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: on ? (bg ?? C.g) : C.edge,
        backgroundColor: on ? bg ?? C.g : C.card,
        justifyContent: 'center',
      }}
    >
      <Txt w={700} size={13} color={on ? C.ink : C.paper}>{label}</Txt>
    </Pressable>
  );
}
