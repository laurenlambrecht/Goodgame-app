import { ReactNode, useContext } from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { C, font, OnDark, Weight } from '../theme';

type Props = TextProps & { w?: Weight; mono?: boolean; size?: number; color?: string };

// On dark surfaces, the default and muted text colors switch to their light versions.
const ON_DARK: Record<string, string> = { [C.mute]: C.muteD, [C.body]: C.bodyD, [C.gd]: C.g };

export function Txt({ w = 400, mono = false, size = 15, color, style, ...rest }: Props) {
  const dark = useContext(OnDark);
  const c = color === undefined ? (dark ? C.paper : C.ink) : dark ? ON_DARK[color] ?? color : color;
  const base: TextStyle = { fontFamily: font(w, mono), fontSize: size, color: c };
  return <Text {...rest} style={[base, style]} />;
}

// Small uppercase letter-spaced label used across the design ("eyebrow").
export function Eyebrow({ color, style, ...rest }: Omit<Props, 'w' | 'mono' | 'size'>) {
  return (
    <Txt w={600} mono size={12} color={color} style={[{ letterSpacing: 1.6, textTransform: 'uppercase' }, style]} {...rest} />
  );
}

/** Marks its contents as sitting on a light surface (cards, sheets). */
export function Light({ children }: { children: ReactNode }) {
  return <OnDark.Provider value={false}>{children}</OnDark.Provider>;
}

/** Marks its contents as sitting on a dark surface. */
export function Dark({ children }: { children: ReactNode }) {
  return <OnDark.Provider value={true}>{children}</OnDark.Provider>;
}
