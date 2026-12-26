import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Notches } from '@/components/roll-call';
import { colors, type } from '@/components/ui';

/** Login and join: the mark of the app on indigo, the form on a sheet. */
export function AuthScreen({ title, children }: { title: string; children: ReactNode }) {
  const focused = useIsFocused();
  return (
    <KeyboardAvoidingView style={styles.page} behavior="padding">
      {focused && <StatusBar style="light" />}
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Notches size={112} notch={(i) => (i % 10 === 9 ? null : i < 40 ? '#fff' : 'rgba(255,255,255,0.35)')}>
            <Icon name="bell" size={44} color="#fff" />
          </Notches>
          <Text style={[type.display, { color: '#fff' }]} accessibilityRole="header">
            {title}
          </Text>
        </View>
        <View style={styles.sheet}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.primary },
  top: { paddingTop: 88, paddingBottom: 32, paddingHorizontal: 24, gap: 24 },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 32,
    paddingBottom: 48,
    gap: 16,
  },
});
