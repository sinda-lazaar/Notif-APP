// T50: what to change on each brand so alerts are not blocked by the battery saver.
// Generic for now. Complete each brand with what T17 found on the test phones
// (docs/TEST_PHONES.md, "Setting the user must change").

export const GENERIC_TIP =
  'Open the battery settings of Alert App and allow it to run in the background without restrictions.';

const TIPS: Record<string, string> = {
  // brand (lower case, as Android reports it): tip from T17
};

export function batteryTip(manufacturer: string | undefined | null): string {
  const key = (manufacturer ?? '').trim().toLowerCase();
  return TIPS[key] ?? GENERIC_TIP;
}
