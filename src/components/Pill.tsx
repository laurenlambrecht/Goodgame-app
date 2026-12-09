import { Pressable } from 'react-native';
import { C } from '../theme';
import { Light, Txt } from './Txt';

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
        borderWidth: 2,
        borderColor: C.ink,
        backgroundColor: on ? bg ?? C.g : C.white,
        justifyContent: 'center',
      }}
    >
      <Light><Txt w={700} size={13} color={C.ink}>{label}</Txt></Light>
    </Pressable>
  );
}
