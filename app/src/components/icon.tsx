import { Text } from 'react-native';

// Codepoints in the Material Symbols font, loaded in app/_layout.tsx.
const GLYPHS = {
  alarm: 0xe7f7,
  battery: 0xefde,
  bell: 0xe7f4,
  bellOff: 0xe7f6,
  check: 0xe5ca,
  chevron: 0xe5cc,
  close: 0xe5cd,
  code: 0xe86f,
  error: 0xe000,
  important: 0xe645,
  inbox: 0xe156,
  lockScreen: 0xe1bf,
  logout: 0xe9ba,
  meeting: 0xe878,
  message: 0xe0ca,
  minus: 0xe15b,
  phone: 0xe32c,
  send: 0xe163,
  sent: 0xef5f,
  settings: 0xe8b8,
  task: 0xe2e6,
  waiting: 0xe8b5,
};

export type IconName = keyof typeof GLYPHS;

/** Decoration only: the text or the label next to it says the same. */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Text
      allowFontScaling={false}
      accessible={false}
      importantForAccessibility="no"
      style={{ fontFamily: 'MaterialSymbols_500Medium', fontSize: size, lineHeight: size, width: size, color }}
    >
      {String.fromCodePoint(GLYPHS[name])}
    </Text>
  );
}
