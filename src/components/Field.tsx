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
            borderWidth: 1,
            borderColor: C.edge,
            borderRadius: 14,
            backgroundColor: C.card,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontFamily: font(500),
            fontSize: 16,
            color: C.paper,
          },
          style,
        ]}
      />
    </View>
  );
}
