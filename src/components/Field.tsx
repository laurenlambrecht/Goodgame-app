import { TextInput, TextInputProps, View } from 'react-native';
import { C, font } from '../theme';
import { Eyebrow } from './Txt';

// Labeled text input in the app's bordered style.
export function Field({ label, style, ...rest }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Eyebrow color={C.mute}>{label}</Eyebrow> : null}
      <TextInput
        placeholderTextColor={C.tabMute}
        {...rest}
        style={[
          {
            minHeight: 50,
            borderWidth: 2,
            borderColor: C.ink,
            borderRadius: 14,
            backgroundColor: C.white,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontFamily: font(500),
            fontSize: 16,
            color: C.ink,
          },
          style,
        ]}
      />
    </View>
  );
}
