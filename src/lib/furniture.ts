import type { Furniture, Item, Shelf } from "@/lib/types";

/** Thickness of the boards drawn around the compartments, in mm. */
export const BOARD = 18;

export const columnsOf = (f: Pick<Furniture, "shelves">) => Math.max(...f.shelves.map((s) => s.col)) + 1;

/** The rows from the top; the compartments of a row share their height. */
export function rowsOf(f: Pick<Furniture, "shelves">): Shelf[][] {
  const rows: Shelf[][] = [];
  for (const s of f.shelves) (rows[s.row] ??= []).push(s);
  return rows.map((row) => row.sort((a, b) => a.col - b.col));
}

export const outerWidth = (f: Furniture) => columnsOf(f) * (f.columnWidthMm + BOARD) + BOARD;
export const outerHeight = (f: Furniture) => rowsOf(f).reduce((sum, row) => sum + row[0].heightMm + BOARD, BOARD);

export interface RowSpec {
  heightMm: number;
  maxLoadG: number | null;
}

/** The shelves of a grid, keeping the ids of those that were there. */
export function gridShelves(rows: RowSpec[], columns: number, old: Shelf[] = []): Shelf[] {
  return rows.flatMap((spec, row) =>
    Array.from({ length: columns }, (_, col) => ({ id: old.find((s) => s.row === row && s.col === col)?.id ?? "", row, col, ...spec })),
  );
}

export type PresetId = "bookcase" | "wide" | "cube" | "low" | "cabinet" | "closet" | "wall";
type Preset = Pick<Furniture, "kind" | "finish" | "columnWidthMm" | "depthMm"> & { columns: number; rows: number[] };

/** Common sizes to start from. */
export const PRESETS: Record<PresetId, Preset> = {
  bookcase: { kind: "shelf", finish: "oak", columnWidthMm: 760, depthMm: 260, columns: 1, rows: [280, 280, 300, 330, 350] },
  wide: { kind: "shelf", finish: "walnut", columnWidthMm: 760, depthMm: 280, columns: 2, rows: [260, 280, 300, 330, 350] },
  cube: { kind: "shelf", finish: "white", columnWidthMm: 330, depthMm: 380, columns: 4, rows: [330, 330, 330, 330] },
  low: { kind: "shelf", finish: "birch", columnWidthMm: 760, depthMm: 280, columns: 1, rows: [300, 330] },
  cabinet: { kind: "cabinet", finish: "walnut", columnWidthMm: 400, depthMm: 340, columns: 2, rows: [300, 300, 320, 340] },
  closet: { kind: "closet", finish: "white", columnWidthMm: 900, depthMm: 500, columns: 1, rows: [320, 320, 340, 360, 400] },
  wall: { kind: "shelf", finish: "black", columnWidthMm: 1000, depthMm: 220, columns: 1, rows: [280] },
};

export function shelfItems(items: Item[]): Map<string | null, Item[]> {
  const map = new Map<string | null, Item[]>();
  for (const item of items) map.set(item.shelfId, [...(map.get(item.shelfId) ?? []), item]);
  for (const list of map.values()) list.sort((a, b) => a.position - b.position);
  return map;
}
