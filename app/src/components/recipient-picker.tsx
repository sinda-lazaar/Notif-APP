import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Member } from '@/types/contract';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { Tap, colors, type } from '@/components/ui';

const COLUMNS = 3;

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
  const rows = Array.from({ length: Math.ceil(props.members.length / COLUMNS) }, (_, r) =>
    props.members.slice(r * COLUMNS, (r + 1) * COLUMNS),
  );
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={type.heading}>Recipients ({props.selected.length})</Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => props.onChange(all ? [] : props.members.map((m) => m.id))}
        >
          <Text style={[type.strong, { color: colors.primary }]}>{all ? 'Clear' : 'Select all'}</Text>
        </Pressable>
      </View>
      {rows.map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((m) => {
            const on = props.selected.includes(m.id);
            return (
              <Tap
                key={m.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(m.id)}
                style={[styles.person, on && styles.personOn]}
              >
                <Avatar name={m.full_name} size={52} />
                <Text style={[type.label, styles.name]} numberOfLines={2}>
                  {m.full_name}
                </Text>
                {m.role === 'responsible' && <Text style={[type.meta, styles.role]}>responsible</Text>}
                <View style={[styles.box, on && styles.boxOn]}>{on && <Icon name="check" size={16} color="#fff" />}</View>
              </Tap>
            );
          })}
          {Array.from({ length: COLUMNS - row.length }, (_, i) => (
            <View key={i} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', gap: 8 },
  person: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  personOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  name: { color: colors.text, textAlign: 'center', marginTop: 4 },
  role: { fontSize: 12, lineHeight: 16 },
  box: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.controlBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
