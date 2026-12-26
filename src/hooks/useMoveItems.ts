import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/hooks/useAction";
import { useOverloadWarning } from "@/hooks/useOverloadWarning";
import { api, moveInState } from "@/lib";
import type { AppState } from "@/lib";
import type { DropTarget } from "@/stores";

/** Moves books, showing them in their new place at once. */
export function useMoveItems() {
  const qc = useQueryClient();
  const warn = useOverloadWarning();
  const { mutate } = useAction(({ ids, shelfId, index }: DropTarget & { ids: string[] }) => api.moveItems(ids, shelfId, index));
  return (ids: string[], { shelfId, index }: DropTarget) => {
    const before = qc.getQueryData<AppState>(["state"]);
    if (before) {
      const after = moveInState(before, ids, shelfId, index);
      qc.setQueryData(["state"], after);
      // reordering a shelf changes no weight
      if (before.items.some((i) => ids.includes(i.id) && i.shelfId !== shelfId)) warn(after, shelfId);
    }
    mutate({ ids, shelfId, index });
  };
}
