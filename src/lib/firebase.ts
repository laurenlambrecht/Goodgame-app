import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Functions, getFunctions } from 'firebase/functions';
import { firebaseConfig } from './firebaseConfig';

export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let cached: { auth: Auth; db: Firestore; functions: Functions } | null = null;

// Lazily creates the Firebase app. Only call when firebaseReady is true.
export function fb() {
  if (cached) return cached;
  const fresh = getApps().length === 0;
  const app = fresh ? initializeApp(firebaseConfig) : getApp();
  // Keep the user signed in between launches.
  const auth = fresh ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }) : getAuth(app);
  cached = { auth, db: getFirestore(app), functions: getFunctions(app, 'us-central1') };
  return cached;
}
