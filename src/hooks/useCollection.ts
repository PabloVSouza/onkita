import { useMemo } from "react";
import { useAppState } from "@/hooks/useAppState";
import { shelfItems } from "@/lib";
import type { AppState, Furniture, Item, Room, Shelf } from "@/lib";

export interface Place {
  room: Room;
  furniture: Furniture;
  shelf: Shelf;
}

const NONE: AppState = { version: "", rooms: [], furniture: [], items: [] };

/** The collection, with the books by shelf and where each shelf is. */
export function useCollection() {
  const { data = NONE } = useAppState();
  return useMemo(() => {
    const places = new Map<string, Place>();
    for (const furniture of data.furniture) {
      const room = data.rooms.find((r) => r.id === furniture.roomId);
      if (room) for (const shelf of furniture.shelves) places.set(shelf.id, { room, furniture, shelf });
    }
    const byShelf = shelfItems(data.items);
    const itemsOf = (furniture: Furniture): Item[] => furniture.shelves.flatMap((s) => byShelf.get(s.id) ?? []);
    return { ...data, places, byShelf, itemsOf, loose: byShelf.get(null) ?? [] };
  }, [data]);
}
