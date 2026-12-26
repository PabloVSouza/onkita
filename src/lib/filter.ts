// Looking books up: by words, and by what they have in common.
import { spineLook } from "@/lib/spine";
import type { Format, Item } from "@/lib/types";

/** The colors people name, with the swatch that stands for each. */
export const COLOR_NAMES = {
  red: "#c8372d",
  orange: "#e2832b",
  yellow: "#e9c33f",
  green: "#3f8f5a",
  blue: "#33679f",
  purple: "#75509c",
  pink: "#dc7da3",
  brown: "#7a5233",
  white: "#f0ebe0",
  gray: "#8a8d8c",
  black: "#1f2124",
} as const;
export type ColorName = keyof typeof COLOR_NAMES;

/** What a person would call a color. */
export function colorName(hex: string): ColorName {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const chroma = high - low;
  const light = (high + low) / 2;
  if (high < 0.2) return "black";
  if (chroma < 0.1 || (light > 0.75 && chroma < 0.2)) return light > 0.75 ? "white" : light < 0.2 ? "black" : "gray";
  const sector = high === r ? ((g - b) / chroma + 6) % 6 : high === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  const hue = sector * 60;
  if (hue < 45 && hue >= 12 && light < 0.42) return "brown";
  if (hue < 12 || hue >= 345) return light > 0.7 ? "pink" : "red";
  if (hue < 42) return "orange";
  if (hue < 68) return "yellow";
  if (hue < 165) return "green";
  if (hue < 255) return "blue";
  if (hue < 300) return "purple";
  return "pink";
}

export const colorOf = (item: Item): ColorName => colorName(spineLook(item).color);

/** "A, B" as people: databases and forms write several authors with commas. */
export const authorsOf = (item: Pick<Item, "authors">) =>
  item.authors
    .split(/[,;]/)
    .map((name) => name.trim())
    .filter(Boolean);

/** Empty means any. */
export interface Filters {
  text: string;
  color: ColorName | "";
  author: string;
  series: string;
  publisher: string;
  format: Format | "";
  /** a room's id, or "none" for books on no shelf */
  where: string;
}

export const NO_FILTERS: Filters = { text: "", color: "", author: "", series: "", publisher: "", format: "", where: "" };

/** Without accents or capitals: "Persepolis" finds "Persépolis". */
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filterItems(items: Item[], f: Filters, roomOf: (item: Item) => string | undefined): Item[] {
  const words = plain(f.text).split(/\s+/).filter(Boolean);
  const [author, series, publisher] = [f.author, f.series, f.publisher].map(plain);
  return items.filter((i) => {
    if (f.format && i.format !== f.format) return false;
    if (series && plain(i.series) !== series) return false;
    if (publisher && plain(i.publisher) !== publisher) return false;
    if (author && !authorsOf(i).some((name) => plain(name) === author)) return false;
    if (f.where && (roomOf(i) ?? "none") !== f.where) return false;
    if (f.color && colorOf(i) !== f.color) return false;
    if (!words.length) return true;
    const text = plain([i.title, i.series, i.number, i.authors, i.publisher, i.isbn, i.isbn.replace(/[^\dXx]/g, ""), i.year, i.notes].join(" "));
    return words.every((w) => text.includes(w));
  });
}

/** The different values the books have, with how many have each, in alphabetical order. Values
 *  that differ only in accents or capitals are one. */
export function countValues(items: Item[], valuesOf: (item: Item) => string[]): { value: string; count: number }[] {
  const found = new Map<string, { value: string; count: number }>();
  for (const item of items) {
    for (const value of valuesOf(item)) {
      const key = plain(value);
      if (!key) continue;
      const known = found.get(key);
      if (known) known.count++;
      else found.set(key, { value, count: 1 });
    }
  }
  return [...found.values()].sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: "base" }));
}
