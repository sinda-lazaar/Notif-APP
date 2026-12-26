import { StyleSheet, Text, View } from 'react-native';

import { statusLook } from '@/components/alert-badges';
import { Icon } from '@/components/icon';
import { colors, font } from '@/components/ui';
import { initials, nameIndex } from '@/lib/initials';
import type { ConfirmationStatus } from '@/types/contract';

const TONES = [
  { fill: '#dfddfa', text: '#322eb8' },
  { fill: '#d6eee0', text: '#17603a' },
  { fill: '#fbe4cd', text: '#844000' },
  { fill: '#f9dce7', text: '#93194b' },
  { fill: '#d5e8f6', text: '#125276' },
  { fill: '#eadff5', text: '#642a8a' },
];

/** The initials of a person. A ring means their alert waits for an answer; the mark in the corner is the answer. */
export function Avatar(props: { name: string; size?: number; ring?: string; status?: ConfirmationStatus }) {
  const { name, size = 48, ring, status } = props;
  const tone = TONES[nameIndex(name, TONES.length)];
  const look = status && statusLook(status);
  const inner = ring ? size - 10 : size;
  const mark = Math.round(size * 0.42);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2 },
        ring ? { borderWidth: 2.5, borderColor: ring } : null,
      ]}
    >
      <View style={[styles.center, { width: inner, height: inner, borderRadius: inner / 2, backgroundColor: tone.fill }]}>
        <Text allowFontScaling={false} style={{ fontFamily: font.semibold, fontSize: Math.round(inner * 0.36), color: tone.text }}>
          {initials(name)}
        </Text>
      </View>
      {look && (
        <View style={[styles.mark, { width: mark, height: mark, borderRadius: mark / 2, backgroundColor: look.color }]}>
          <Icon name={look.icon} size={mark - 6} color="#fff" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  mark: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
});
