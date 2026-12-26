import type { AppState } from "@/lib/types";

/** The collection after moving books (as the back end's move_items does), to show it at once. */
export function moveInState(state: AppState, ids: string[], shelfId: string | null, index: number): AppState {
  const moving = ids.flatMap((id) => state.items.filter((i) => i.id === id));
  const rest = state.items.filter((i) => !ids.includes(i.id));
  const target = rest.filter((i) => i.shelfId === shelfId).sort((a, b) => a.position - b.position);
  target.splice(index, 0, ...moving);
  const next = new Map<string | null, number>();
  const others = rest.filter((i) => i.shelfId !== shelfId).sort((a, b) => a.position - b.position);
  const items = [...others, ...target.map((i) => ({ ...i, shelfId }))].map((item) => {
    const position = next.get(item.shelfId) ?? 0;
    next.set(item.shelfId, position + 1);
    return { ...item, position };
  });
  return { ...state, items };
}
