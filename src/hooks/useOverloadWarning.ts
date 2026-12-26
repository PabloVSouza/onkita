import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { loadOf, shelfItems, strainOf, weightText } from "@/lib";
import type { AppState } from "@/lib";

/** Warns when a shelf that just got books, or its furniture, holds more than it can. */
export function useOverloadWarning() {
  const { t } = useTranslation();
  return (after: AppState, shelfId: string | null) => {
    const furniture = after.furniture.find((f) => f.shelves.some((s) => s.id === shelfId));
    if (!furniture) return;
    const byShelf = shelfItems(after.items);
    const strain = strainOf(furniture, byShelf);
    const shelf = strain.over.find((s) => s.id === shelfId);
    if (shelf?.maxLoadG) {
      const weight = weightText(loadOf(byShelf.get(shelf.id) ?? []).weightG);
      toast.warning(t("load.shelfOver", { name: furniture.name, row: shelf.row + 1, weight, limit: weightText(shelf.maxLoadG, true) }), { duration: 10_000 });
    } else if (strain.whole !== null && strain.whole > 1 && furniture.maxLoadG) {
      const weight = weightText(loadOf(furniture.shelves.flatMap((s) => byShelf.get(s.id) ?? [])).weightG);
      toast.warning(t("load.wholeOver", { name: furniture.name, weight, limit: weightText(furniture.maxLoadG, true) }), { duration: 10_000 });
    }
  };
}
