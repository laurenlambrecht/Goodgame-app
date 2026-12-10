import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chunky } from '../components/Chunky';
import { Field } from '../components/Field';
import { Eyebrow, Txt } from '../components/Txt';
import { LINKS, open } from '../legal';
import { friendlyError, resetPassword, signIn, signUp } from '../social/api';
import { C } from '../theme';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);

  const go = async () => {
    if (busy) return;
    setMsg(null);
    setBusy(true);
    try {
      await (mode === 'up' ? signUp(email, password) : signIn(email, password));
    } catch (e) {
      setMsg({ text: friendlyError(e), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email.trim()) return setMsg({ text: 'Type your email above first.', bad: true });
    if (!/^[^@\s]+@[^@\s]+$/.test(email.trim())) return setMsg({ text: 'To reset your password, type your email (not your username) above.', bad: true });
    try {
      await resetPassword(email);
      setMsg({ text: 'Check your email for a link to reset your password.', bad: false });
    } catch (e) {
      setMsg({ text: friendlyError(e), bad: true });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32, paddingHorizontal: 22, gap: 16 }}
      >
        <Eyebrow color={C.gd}>GoodGame</Eyebrow>
        <Txt w={900} size={38} style={{ letterSpacing: 0, lineHeight: 40 }}>
          {mode === 'up' ? 'Make your player profile.' : 'Welcome back.'}
        </Txt>
        <Txt size={15} color={C.body}>
          {mode === 'up'
            ? 'Your profile is how friends find you and how your crew knows who’s showing up.'
            : 'Sign in to see your friends and game chats.'}
        </Txt>

        <View style={{ gap: 12, marginTop: 8 }}>
          {mode === 'up' ? (
            <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="you@example.com" />
          ) : (
            <Field label="Email/Username" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="username" keyboardType="email-address" textContentType="username" placeholder="you@example.com or @username" />
          )}
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
            textContentType={mode === 'up' ? 'newPassword' : 'password'}
            placeholder={mode === 'up' ? 'At least 6 characters' : ''}
            onSubmitEditing={go}
            returnKeyType="go"
          />
        </View>

        {msg ? <Txt size={14} color={msg.bad ? C.miss : C.gd}>{msg.text}</Txt> : null}

        {mode === 'up' ? (
          <Txt size={13} color={C.mute}>
            {'By creating an account you agree to the '}
            <Txt size={13} w={700} color={C.paper} onPress={() => open(LINKS.terms)} accessibilityRole="link">Terms of Use</Txt>
            {' and '}
            <Txt size={13} w={700} color={C.paper} onPress={() => open(LINKS.privacy)} accessibilityRole="link">Privacy Policy</Txt>
            {'. GoodGame has no tolerance for harassment, hate or explicit content; you can report or block anyone.'}
          </Txt>
        ) : null}

        <Chunky height={54} depth={5} radius={14} bg={C.g} shadow={C.gd} border={false} onPress={go}>
          <Txt w={800} size={17}>{busy ? 'One sec…' : mode === 'up' ? 'Create account' : 'Sign in'}</Txt>
        </Chunky>

        <Pressable onPress={() => { setMode(mode === 'up' ? 'in' : 'up'); setMsg(null); }} style={{ alignSelf: 'center', padding: 8 }}>
          <Txt w={700} size={15}>{mode === 'up' ? 'Already have an account? Sign in' : 'New here? Create an account'}</Txt>
        </Pressable>
        {mode === 'in' ? (
          <Pressable onPress={forgot} style={{ alignSelf: 'center', padding: 4 }}>
            <Txt size={14} color={C.mute}>Forgot password?</Txt>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
