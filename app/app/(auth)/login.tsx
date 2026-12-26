import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { AuthScreen } from '@/components/auth-screen';
import { Button, ErrorText, Field, colors, type } from '@/components/ui';
import { isValidEmail, loginErrorMessage } from '@/features/auth/auth-errors';
import { useSession } from '@/features/auth/session';

export default function LoginScreen() {
  const { signIn, signedIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Logged in but not a member yet: the join screen asks for the code.
  if (signedIn) return <Redirect href="/join" />;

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
    <AuthScreen title="Alert App">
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
      <Link href="/join" style={[type.strong, { color: colors.primary, textAlign: 'center', paddingVertical: 12 }]}>
        <Text>I have an invitation code</Text>
      </Link>
    </AuthScreen>
  );
}
