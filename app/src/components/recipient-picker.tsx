import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Member } from '@/types/contract';

import { colors } from '@/components/ui';

export function RecipientPicker(props: {
  members: Member[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const all = props.members.length > 0 && props.selected.length === props.members.length;
  const toggle = (id: string) =>
    props.onChange(
      props.selected.includes(id) ? props.selected.filter((x) => x !== id) : [...props.selected, id],
    );
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.label}>Recipients ({props.selected.length})</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => props.onChange(all ? [] : props.members.map((m) => m.id))}
        >
          <Text style={styles.link}>{all ? 'Clear' : 'Select all'}</Text>
        </Pressable>
      </View>
      {props.members.map((m) => {
        const on = props.selected.includes(m.id);
        return (
          <Pressable
            key={m.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            onPress={() => toggle(m.id)}
            style={styles.row}
          >
            <View style={[styles.box, on && styles.boxOn]}>{on && <Text style={styles.tick}>✓</Text>}</View>
            <Text style={styles.name}>{m.full_name}</Text>
            {m.role === 'responsible' && <Text style={styles.role}>responsible</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  link: { color: colors.primary, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tick: { color: '#fff', fontWeight: '900' },
  name: { fontSize: 16, color: colors.text },
  role: { marginLeft: 'auto', color: colors.muted, fontSize: 13 },
});
