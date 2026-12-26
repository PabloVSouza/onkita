// The body of a book: known sizes and weight, and estimates for the rest. The only place that
// estimates (the back end stores what is known). Paper figures were fitted to about 360 Open
// Library editions with a known size, page count and weight (December 2026).
import type { Format, Furniture, Item, Paper, Physical, Shelf } from "@/lib/types";

interface FormatSpec {
  heightMm: number;
  widthMm: number;
  pages: number;
  paper: Paper;
  cover: "self" | "soft" | "hard";
}

export const FORMATS: Record<Format, FormatSpec> = {
  issue: { heightMm: 260, widthMm: 168, pages: 32, paper: "coated", cover: "self" },
  manga: { heightMm: 190, widthMm: 127, pages: 192, paper: "pulp", cover: "soft" },
  trade: { heightMm: 257, widthMm: 168, pages: 160, paper: "coated", cover: "soft" },
  comicHardcover: { heightMm: 267, widthMm: 178, pages: 220, paper: "coated", cover: "hard" },
  paperback: { heightMm: 205, widthMm: 135, pages: 320, paper: "uncoated", cover: "soft" },
  hardcover: { heightMm: 230, widthMm: 155, pages: 380, paper: "uncoated", cover: "hard" },
};

/** Weight of a square metre of a sheet, in grams, and a sheet's thickness, in mm. */
export const PAPERS: Record<Paper, { gsm: number; mm: number }> = {
  pulp: { gsm: 85, mm: 0.18 },
  uncoated: { gsm: 62, mm: 0.125 },
  coated: { gsm: 90, mm: 0.113 },
};

/** Both covers together: weight of a square metre of each, their thickness, how far they stick
 *  out past the pages (hard covers). */
const COVERS = {
  self: { gsm: 0, mm: 0.2, extraH: 0, extraW: 0 },
  soft: { gsm: 260, mm: 0.6, extraH: 0, extraW: 0 },
  hard: { gsm: 1700, mm: 6, extraH: 6, extraW: 4 },
};

export interface Body {
  heightMm: number;
  widthMm: number;
  thicknessMm: number;
  weightG: number;
  /** whether the weight comes from a scale or a database, not from the estimate */
  weightKnown: boolean;
}

export function bodyOf(b: Physical): Body {
  const format = FORMATS[b.format] ?? FORMATS.paperback;
  const paper = PAPERS[b.paper || format.paper];
  const cover = COVERS[format.cover];
  const heightMm = b.heightMm || format.heightMm;
  const widthMm = b.widthMm || format.widthMm;
  // a measured thickness tells more about the pages than the format's usual count
  const sheets = b.pages ? b.pages / 2 : b.thicknessMm ? Math.max(1, (b.thicknessMm - cover.mm) / paper.mm) : format.pages / 2;
  const pageArea = ((heightMm - cover.extraH) * (widthMm - cover.extraW)) / 1e6;
  const coverArea = (heightMm * widthMm) / 1e6;
  return {
    heightMm,
    widthMm,
    thicknessMm: b.thicknessMm || sheets * paper.mm + cover.mm,
    weightG: b.weightG || sheets * pageArea * paper.gsm + 2 * coverArea * cover.gsm,
    weightKnown: !!b.weightG,
  };
}

export interface Load {
  count: number;
  weightG: number;
  /** width the books take, side by side */
  usedMm: number;
  /** books taller than the shelf's opening or deeper than the furniture */
  tooBig: Item[];
}

export function loadOf(items: Item[], shelf?: Shelf, furniture?: Furniture): Load {
  const load: Load = { count: items.length, weightG: 0, usedMm: 0, tooBig: [] };
  for (const item of items) {
    const body = bodyOf(item);
    load.weightG += body.weightG;
    load.usedMm += body.thicknessMm;
    if ((shelf && body.heightMm > shelf.heightMm) || (furniture && body.widthMm > furniture.depthMm)) load.tooBig.push(item);
  }
  return load;
}
