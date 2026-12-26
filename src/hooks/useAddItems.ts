import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useAction } from "@/hooks/useAction";
import { useOverloadWarning } from "@/hooks/useOverloadWarning";
import { api, errorText, volumeRange } from "@/lib";
import type { AppState, Item } from "@/lib";
import { usePrefs } from "@/stores";

interface Added {
  item: Item;
  /** a database's cover, a photo as a data: address, or "" */
  coverUrl: string;
}

/** Adds a book, or one for each volume of a range ("1-12"), and fetches the cover afterwards. */
export function useAddItems() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const warn = useOverloadWarning();
  return useAction(async ({ item, coverUrl }: Added) => {
    const volumes = volumeRange(item.number);
    const books = volumes ? volumes.map((number) => ({ ...item, number, isbn: "" })) : [item];
    const ids = await api.saveItems(books);
    usePrefs.setState({ lastShelfId: item.shelfId });
    toast.success(t("add.added", { count: ids.length }));
    // after the message above, so the warning is the one on top
    const before = qc.getQueryData<AppState>(["state"]);
    if (before) warn({ ...before, items: [...before.items, ...books] }, item.shelfId);
    if (coverUrl && !volumes) {
      const photo = coverUrl.startsWith("data:") && coverUrl.split(",")[1];
      (photo ? api.setCover(ids[0], photo) : api.fetchCover(ids, coverUrl))
        .then(() => qc.invalidateQueries({ queryKey: ["state"] }))
        .catch((e) => toast.error(t("add.noCover", { error: errorText(e) })));
    }
    return ids;
  });
}
