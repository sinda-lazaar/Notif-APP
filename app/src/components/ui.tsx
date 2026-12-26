import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';

// Indigo is for actions and answers. Red is only for urgent alerts and for problems.
export const colors = {
  text: '#10121c',
  secondary: '#474b5c',
  muted: '#62677a',
  border: '#e2e4ee',
  controlBorder: '#8a8fa3',
  primary: '#3a36d8',
  primarySoft: '#e9e8fc',
  danger: '#b3261e',
  dangerSoft: '#fbeae9',
  urgent: '#c4201c',
  important: '#974a00',
  importantSoft: '#fdf0df',
  normal: '#474b5c',
  ok: '#17683c',
  okSoft: '#e0f2e8',
  bg: '#f4f5fa',
  card: '#ffffff',
  soft: '#e7e9f3',
  alarm: '#8c1414',
};

// One font file per weight: use these instead of fontWeight, which Android would fake.
export const font = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
};

/** The text styles of the app. */
export const type = StyleSheet.create({
  display: { fontFamily: font.semibold, fontSize: 36, lineHeight: 44, letterSpacing: -0.8, color: colors.text },
  title: { fontFamily: font.semibold, fontSize: 24, lineHeight: 32, letterSpacing: -0.3, color: colors.text },
  heading: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24, color: colors.text },
  strong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: colors.secondary },
  label: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: colors.secondary },
  meta: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
});

export const shadow = { boxShadow: '0 1px 2px rgba(16,18,28,0.05), 0 8px 24px rgba(16,18,28,0.06)' } as const;

/** Same header on every screen, in the colour of the page. */
export const stackOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: font.semibold, fontSize: 20 },
  contentStyle: { backgroundColor: colors.bg },
} as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Anything that can be pressed: it gives way a little under the finger. */
export function Tap({ style, ...props }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const [down, setDown] = useState(false);
  return (
    <AnimatedPressable
      {...props}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      style={[
        style,
        { transitionProperty: 'transform', transitionDuration: 120, transform: [{ scale: down ? 0.97 : 1 }] },
      ]}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, ...input } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        cursorColor={colors.primary}
        {...input}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.inputFocused, input.multiline && styles.multiline, input.style]}
      />
    </View>
  );
}

// onAlarm and onAlarmQuiet: on the dark red alarm screen.
const KINDS = {
  primary: { fill: colors.primary, text: '#fff' },
  secondary: { fill: colors.soft, text: colors.text },
  danger: { fill: colors.dangerSoft, text: colors.danger },
  onAlarm: { fill: '#fff', text: colors.alarm },
  onAlarmQuiet: { fill: 'rgba(255,255,255,0.14)', text: '#fff' },
};

export function Button(props: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  kind?: keyof typeof KINDS;
  icon?: IconName;
  /** The answer already given: shown with a check. */
  selected?: boolean;
}) {
  const { title, onPress, busy, disabled, kind = 'primary', selected } = props;
  const icon = selected ? 'check' : props.icon;
  const off = disabled || busy;
  const look = KINDS[kind];
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!busy, selected }}
      onPress={onPress}
      disabled={off}
      style={[styles.button, { backgroundColor: look.fill }, off && { opacity: 0.5 }]}
    >
      {busy ? (
        <ActivityIndicator color={look.text} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={look.text} />}
          <Text style={[type.strong, styles.buttonText, { color: look.text }]}>{title}</Text>
        </>
      )}
    </Tap>
  );
}

export function ErrorText({ children, color = colors.danger }: { children: ReactNode; color?: string }) {
  if (!children) return null;
  return (
    <Text style={[type.label, { color }]} accessibilityRole="alert">
      {children}
    </Text>
  );
}

/** A round icon on a soft tint, in front of a row or a card. */
export function IconDisc({ name, color, fill, size = 44 }: { name: IconName; color: string; fill: string; size?: number }) {
  return (
    <View style={[styles.disc, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill }]}>
      <Icon name={name} size={Math.round(size / 2)} color={color} />
    </View>
  );
}

export function Empty({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.empty}>
      <IconDisc name={icon} size={72} color={colors.primary} fill={colors.primarySoft} />
      <Text style={[type.body, { textAlign: 'center' }]}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 20, gap: 12, ...shadow },
  field: { gap: 8 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.controlBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
  },
  inputFocused: { borderColor: colors.primary },
  multiline: { minHeight: 128, textAlignVertical: 'top' },
  button: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { flexShrink: 1, textAlign: 'center' },
  disc: { alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 16, paddingHorizontal: 32, paddingVertical: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
