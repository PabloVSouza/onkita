import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Meter } from "@/components/common";
import { ShelfRow } from "@/components/furniture/ShelfRow";
import { Button } from "@/components/ui";
import { useCollection } from "@/hooks";
import { bodyOf, loadOf, percentText, strainOf, weightText } from "@/lib";
import type { Furniture } from "@/lib";
import { useUi } from "@/stores";

/** The piece of furniture looked at: its weight, and each shelf's. */
export function FurniturePanel({ furniture }: { furniture: Furniture }) {
  const { t } = useTranslation();
  const open = useUi((s) => s.open);
  const { byShelf, itemsOf } = useCollection();
  const items = itemsOf(furniture);
  const load = loadOf(items);
  const { whole } = strainOf(furniture, byShelf);
  const limited = furniture.maxLoadG !== null || furniture.shelves.some((s) => s.maxLoadG !== null);
  const known = items.filter((i) => bodyOf(i).weightKnown).length;
  return (
    <aside className="flex w-72 shrink-0 flex-col overflow-y-auto border-l border-white/10 bg-card p-4 max-lg:w-full max-lg:border-t max-lg:border-l-0">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-xl leading-tight font-semibold">{furniture.name}</h2>
        <Button variant="ghost" size="icon" aria-label={t("common.edit")} onClick={() => open({ kind: "furniture", id: furniture.id, roomId: furniture.roomId })}>
          <Pencil />
        </Button>
      </div>
      <p className="mt-2 font-display text-4xl font-semibold text-brass tabular-nums">{weightText(load.weightG)}</p>
      <p className="text-xs text-muted-foreground">
        {t("panel.books", { count: load.count })} · {t("panel.known", { count: known })}
      </p>
      {whole !== null && furniture.maxLoadG !== null && (
        <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <Meter share={whole} />
          <p className={whole > 1 ? "text-destructive" : undefined}>{t("panel.wholeLimit", { share: percentText(whole), limit: weightText(furniture.maxLoadG, true) })}</p>
        </div>
      )}
      {!limited && <p className="mt-3 rounded-lg bg-black/20 px-3 py-2 text-xs text-muted-foreground">{t("panel.noLimits")}</p>}
      <ul className="mt-3 divide-y divide-white/10">
        {furniture.shelves.map((shelf) => (
          <ShelfRow key={shelf.id} furniture={furniture} shelf={shelf} items={byShelf.get(shelf.id) ?? []} />
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground/80">{t("panel.rough")}</p>
    </aside>
  );
}
