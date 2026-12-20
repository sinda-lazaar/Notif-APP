import { Redirect } from 'expo-router';

// Temporary: always open the login screen.
// Later, redirect by session and role (see src/features/auth).
export default function Index() {
  return <Redirect href="/login" />;
}
