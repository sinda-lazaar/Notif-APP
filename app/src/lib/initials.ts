/** "Rania Ben Ali" gives "RA": first letters of the first and the last word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = [...words[0]][0];
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toUpperCase();
}

/** A stable number for a name, to give each person always the same colour. */
export function nameIndex(name: string, count: number): number {
  let sum = 0;
  for (const c of name.trim()) sum = (sum * 31 + c.codePointAt(0)!) % 9973;
  return sum % count;
}
