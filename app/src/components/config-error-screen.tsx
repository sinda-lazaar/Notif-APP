import { StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/components/ui';

export function ConfigErrorScreen({ missing }: { missing: string[] }) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={type.title}>The app is not set up</Text>
      <Text style={type.body}>These values are missing in app/.env:</Text>
      {missing.map((name) => (
        <Text key={name} style={styles.code}>
          {name}
        </Text>
      ))}
      <Text style={type.body}>
        Copy .env.example (repository root) to app/.env, fill in the values of the Supabase development
        project, then restart with: npx expo start --clear
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: colors.bg, gap: 12 },
  code: { fontFamily: 'monospace', fontSize: 14, color: colors.danger },
});
