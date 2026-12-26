import { create } from "zustand";
import type { Item } from "@/lib/types";

export interface DropTarget {
  /** null: off the shelves */
  shelfId: string | null;
  /** counted among the books that stay on the shelf */
  index: number;
}

interface Drag {
  item: Item | null;
  x: number;
  y: number;
  target: DropTarget | null;
}

/** The book being dragged (useBookDrag). */
export const useDrag = create<Drag>(() => ({ item: null, x: 0, y: 0, target: null }));
