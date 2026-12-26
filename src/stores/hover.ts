import { create } from "zustand";
import type { Item } from "@/lib/types";

/** The book under the mouse, and where its spine is (HoverCard). */
export const useHover = create<{ item: Item | null; rect: DOMRect | null }>(() => ({ item: null, rect: null }));
