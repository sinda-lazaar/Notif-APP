import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Tap, colors, type } from '@/components/ui';

/** A row of options, one of which can be chosen. */
export function Choice<T extends string>(props: {
  label: string;
  options: { value: T; label: string; icon: IconName; color?: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={type.heading}>{props.label}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {props.options.map((o) => {
          const on = o.value === props.value;
          const c = o.color ?? colors.primary;
          return (
            <Tap
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => props.onChange(o.value)}
              style={[styles.option, on && { backgroundColor: c, borderColor: c }]}
            >
              <Icon name={o.icon} color={on ? '#fff' : c} />
              <Text style={[type.label, { color: on ? '#fff' : colors.text }]}>{o.label}</Text>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  option: {
    flexGrow: 1,
    flexBasis: 88,
    minHeight: 80,
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 8,
    backgroundColor: colors.card,
  },
});
