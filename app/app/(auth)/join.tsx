import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';

import { Button, ErrorText, Field, Screen, Title, colors } from '@/components/ui';
import { isValidEmail } from '@/features/auth/auth-errors';
import { useSession } from '@/features/auth/session';

// T37: a new member creates their account with an invitation code.
// If the account exists but has not joined yet, only the code and name are asked.
export default function JoinScreen() {
  const { signedIn, joinWithCode, signOut } = useSession();
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (code.trim().length < 6) return setError('Enter the invitation code you received.');
    if (fullName.trim().length === 0) return setError('Enter your full name.');
    if (!signedIn) {
      if (!isValidEmail(email)) return setError('Enter a valid email.');
      if (password.length < 8) return setError('Choose a password of at least 8 characters.');
    }
    setBusy(true);
    const message = await joinWithCode({ code, fullName, email, password });
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <Screen>
          <Title>Join Alert App</Title>
          <Field
            label="Invitation code"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Field label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" />
          {!signedIn && (
            <>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
              />
              <Field
                label="Password (8 characters or more)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="new-password"
              />
            </>
          )}
          <ErrorText>{error}</ErrorText>
          <Button title="Join" onPress={submit} busy={busy} />
          {signedIn ? (
            <Button title="Use another account" kind="secondary" onPress={signOut} />
          ) : (
            <Link href="/login" style={{ color: colors.primary, fontSize: 16, textAlign: 'center' }}>
              <Text>I already have an account</Text>
            </Link>
          )}
        </Screen>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
