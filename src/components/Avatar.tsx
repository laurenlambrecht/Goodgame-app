import { Image, View } from 'react-native';
import { usePhoto } from '../social/photos';
import { C } from '../theme';
import { Txt } from './Txt';

// Round player avatar: their profile picture if they have one, else their initial on their color.
// Pass `photo` to show a specific image (e.g. one being edited), or `uid` to look theirs up.
export function Avatar({ name, color = C.g, size = 40, uid, photo }: { name: string; color?: string; size?: number; uid?: string | null; photo?: string | null }) {
  const saved = usePhoto(photo === undefined ? uid : null);
  const src = photo === undefined ? saved : photo;
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: C.edge,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {src ? (
        <Image source={{ uri: src }} style={{ width: size - 4, height: size - 4 }} accessibilityLabel={`${name}'s profile picture`} />
      ) : (
        <Txt w={800} size={Math.round(size * 0.42)} color={C.ink}>{initial}</Txt>
      )}
    </View>
  );
}
