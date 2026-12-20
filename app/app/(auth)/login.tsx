import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { Button, ErrorText, Field, Screen, Title } from '@/components/ui';
import { isValidEmail, loginErrorMessage } from '@/features/auth/auth-errors';
import { useSession } from '@/features/auth/session';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (!isValidEmail(email) || password.length === 0) {
      setError('Enter your email and your password.');
      return;
    }
    setBusy(true);
    const { error: e } = await signIn(email, password);
    setBusy(false);
    if (e) setError(loginErrorMessage(e));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Title>Alert App</Title>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={submit}
        />
        <ErrorText>{error}</ErrorText>
        <Button title="Log in" onPress={submit} busy={busy} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
