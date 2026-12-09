// Online demo: profile photos picked in the browser, kept in memory.
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { db } from './demoStore';

export type PhotoSource = 'library' | 'camera';

export async function pickPhoto(_from: PhotoSource): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  return a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri;
}

const subs = new Set<() => void>();

export async function savePhoto(uid: string, data: string | null) {
  db.avatars[uid] = data;
  subs.forEach((f) => f());
}

export function usePhoto(uid?: string | null): string | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return uid ? db.avatars[uid] ?? null : null;
}
