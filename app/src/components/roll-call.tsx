import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecipientStatus } from '@/types/contract';

import { colors, type } from '@/components/ui';

const LOOKS = [
  { label: 'Confirmed', color: colors.primary },
  { label: 'No', color: colors.secondary },
  { label: 'Refused', color: '#e0564f' },
  { label: 'Not confirmed', color: '#c3c7d6' },
  { label: 'Never answered', color: colors.important },
];

function look(r: RecipientStatus): number {
  if (r.status === 'no') return 1;
  if (r.status === 'refused') return 2;
  if (r.status !== 'not_confirmed') return 0;
  return r.limit_reached_at ? 4 : 3;
}

const looksOf = (recipients: RecipientStatus[]) => recipients.map(look).sort();

const NOTCHES = 60;

/** The mark of the app: notches in a circle. null leaves a gap. */
export function Notches(props: { size: number; notch: (i: number) => string | null; count?: number; children?: ReactNode }) {
  const { size, notch, count = NOTCHES, children } = props;
  const length = Math.round(size * 0.085);
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      {Array.from({ length: count }, (_, i) => {
        const color = notch(i);
        return (
          color && (
            <View
              key={i}
              style={{
                position: 'absolute',
                width: Math.max(3, size * 0.019),
                height: length,
                borderRadius: 2,
                backgroundColor: color,
                transform: [{ rotate: `${(i * 360) / count}deg` }, { translateY: -(size - length) / 2 }],
              }}
            />
          )
        );
      })}
      {children}
    </View>
  );
}

/** The circle shared between the recipients. The text next to it says the same, so screen readers skip the notches. */
export function RollRing({ recipients, size, children }: { recipients: RecipientStatus[]; size: number; children: ReactNode }) {
  const looks = looksOf(recipients);
  const count = Math.max(NOTCHES, looks.length);
  const person = (i: number) => Math.floor((i * looks.length) / count);
  // A gap between two people, when each has enough notches to give one away.
  const gaps = looks.length > 1 && looks.length <= NOTCHES / 3;
  return (
    <Notches
      size={size}
      count={count}
      notch={(i) => {
        if (looks.length === 0) return LOOKS[3].color;
        if (gaps && person(i + 1) !== person(i)) return null;
        return LOOKS[looks[person(i)]].color;
      }}
    >
      {children}
    </Notches>
  );
}

/** What the colours of the circle mean, with how many people. */
export function RollLegend({ recipients }: { recipients: RecipientStatus[] }) {
  const looks = looksOf(recipients);
  return (
    <View style={styles.legend}>
      {LOOKS.map(({ label, color }, l) => {
        const n = looks.filter((x) => x === l).length;
        return (
          n > 0 && (
            <View key={label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={type.label}>
                {label} {n}
              </Text>
            </View>
          )
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
