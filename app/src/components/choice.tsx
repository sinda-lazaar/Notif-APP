import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/components/ui';

/** A row of options, one of which can be chosen. */
export function Choice<T extends string>(props: {
  label: string;
  options: { value: T; label: string; color?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{props.label}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {props.options.map((o) => {
          const on = o.value === props.value;
          const c = o.color ?? colors.primary;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => props.onChange(o.value)}
              style={[styles.option, { borderColor: c }, on && { backgroundColor: c }]}
            >
              <Text style={[styles.optionText, { color: on ? '#fff' : c }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  option: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  optionText: { fontWeight: '600', fontSize: 15 },
});
