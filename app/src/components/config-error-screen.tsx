import { StyleSheet, Text, View } from 'react-native';

export function ConfigErrorScreen({ missing }: { missing: string[] }) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.title}>The app is not set up</Text>
      <Text style={styles.text}>These values are missing in app/.env:</Text>
      {missing.map((name) => (
        <Text key={name} style={styles.code}>
          {name}
        </Text>
      ))}
      <Text style={styles.text}>
        Copy .env.example (repository root) to app/.env, fill in the values of the Supabase development
        project, then restart with: npx expo start --clear
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#fff', gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#b00020' },
  text: { fontSize: 16, color: '#222' },
  code: { fontFamily: 'monospace', fontSize: 15, color: '#b00020' },
});
