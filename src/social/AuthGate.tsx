import { ReactNode, useEffect } from 'react';
import { View } from 'react-native';
import { MetroKey } from '../data';
import { AuthScreen } from '../screens/AuthScreen';
import { ProfileSetupScreen } from '../screens/ProfileSetupScreen';
import { C } from '../theme';
import { useSocial } from './SocialProvider';

// Shows sign-up, then profile setup, before the app. When Firebase isn't configured, the app opens as before.
export function AuthGate({ children, onMetro }: { children: ReactNode; onMetro: (m: MetroKey) => void }) {
  const { ready, loading, user, profile } = useSocial();
  const metro = profile?.metro;
  useEffect(() => {
    if (metro) onMetro(metro);
    // Only when the saved home city changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metro]);

  if (!ready) return <>{children}</>;
  if (loading) return <View style={{ flex: 1, backgroundColor: C.screen }} />;
  if (!user) return <AuthScreen />;
  if (!profile) return <ProfileSetupScreen />;
  return <>{children}</>;
}
