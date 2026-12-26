// How a book's back looks when there is no photo of it: colors, bands and lettering picked from
// its series (or title), so the volumes of a series match.
import type { Format, Item } from "@/lib/types";

const COLORS = ["#b8402f", "#d98a2b", "#e4c25a", "#3f7d5a", "#2f6f86", "#34507f", "#6a4a86", "#a34a6b", "#7b2f36", "#4c5a52", "#d8ccb0", "#2a2d34"];

function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** Dark or light lettering, whichever reads better on a color. */
function inkOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#1c1713" : "#fbf4e4";
}

const FONTS: Record<Format, string> = {
  issue: "Bangers",
  trade: "Bangers",
  comicHardcover: "Bangers",
  manga: "Oswald",
  paperback: "Bitter",
  hardcover: "Bitter",
};

export interface SpineLook {
  color: string;
  ink: string;
  font: string;
  /** 0 plain, 1 bands at both ends, 2 a colored foot, 3 a label at the top */
  style: number;
}

export function spineLook(item: Pick<Item, "series" | "title" | "spineColor" | "format">): SpineLook {
  const h = hash((item.series || item.title).toLowerCase());
  const color = /^#[0-9a-f]{6}$/i.test(item.spineColor) ? item.spineColor : COLORS[h % COLORS.length];
  return { color, ink: inkOn(color), font: FONTS[item.format] ?? "Bitter", style: (h >>> 8) % 4 };
}

/** "Series 12", or the title of a book on its own. */
export function spineText(item: Pick<Item, "series" | "title" | "number">): string {
  return [item.series || item.title, item.number].filter(Boolean).join(" ");
}
