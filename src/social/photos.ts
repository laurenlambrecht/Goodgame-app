import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { fb, firebaseReady } from '../lib/firebase';

// Profile pictures are small square JPEGs saved as a data URI in avatars/{uid}.
// Firestore keeps this on the free Spark plan; Firebase Storage would need the paid Blaze plan.
const SIZE = 320;

export type PhotoSource = 'library' | 'camera';

// Lets the player pick or take a photo, cropped square and shrunk. Returns a data URI, or null if cancelled.
export async function pickPhoto(from: PhotoSource): Promise<string | null> {
  const perm = from === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(from === 'camera' ? 'Allow camera access in Settings to take a photo.' : 'Allow photo access in Settings to pick a photo.');
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };
  const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  const ctx = ImageManipulator.manipulate(a.uri);
  // allowsEditing crops to a square on iOS; crop here too in case it didn't.
  const side = Math.min(a.width, a.height);
  if (a.width !== a.height && side > 0) ctx.crop({ originX: (a.width - side) / 2, originY: (a.height - side) / 2, width: side, height: side });
  ctx.resize({ width: SIZE, height: SIZE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!out.base64) throw new Error('Couldn’t read that photo.');
  return `data:image/jpeg;base64,${out.base64}`;
}

// ---- cache, so each photo is fetched once per app launch ----

const cache = new Map<string, string | null>();
const waiting = new Map<string, Promise<string | null>>();
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

function load(uid: string): Promise<string | null> {
  if (!waiting.has(uid)) {
    waiting.set(
      uid,
      getDoc(doc(fb().db, 'avatars', uid))
        .then((s) => (s.exists() ? (s.data().data as string) : null))
        .catch(() => null)
        .then((v) => {
          cache.set(uid, v);
          notify();
          return v;
        }),
    );
  }
  return waiting.get(uid)!;
}

export async function savePhoto(uid: string, data: string | null) {
  const ref = doc(fb().db, 'avatars', uid);
  if (data) await setDoc(ref, { data, updatedAt: Date.now() });
  else await deleteDoc(ref);
  cache.set(uid, data);
  waiting.set(uid, Promise.resolve(data));
  notify();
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
  useEffect(() => {
    if (uid && firebaseReady && !cache.has(uid)) load(uid);
  }, [uid]);
  return uid ? cache.get(uid) ?? null : null;
}
