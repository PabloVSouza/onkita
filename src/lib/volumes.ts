/** "3-7" as 3, 4, 5, 6, 7: several volumes added at once. Null for anything else. */
export function volumeRange(text: string): string[] | null {
  const m = /^\s*(\d{1,4})\s*[-–]\s*(\d{1,4})\s*$/.exec(text);
  if (!m) return null;
  const [from, to] = [Number(m[1]), Number(m[2])];
  if (to <= from || to - from >= 300) return null;
  return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
}
