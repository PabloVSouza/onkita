import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Bookcase } from "@/components/shelf";
import { useCollection } from "@/hooks";
import { cn, loadOf, strainOf, weightText } from "@/lib";
import type { Furniture } from "@/lib";
import { useFilters, useUi } from "@/stores";

/** A piece of furniture in the room, with its name plate; the plate opens it. */
export function Standing({ furniture, scale }: { furniture: Furniture; scale: number }) {
  const { t } = useTranslation();
  const go = useUi((s) => s.go);
  const { byShelf, itemsOf } = useCollection();
  const items = itemsOf(furniture);
  const load = loadOf(items);
  const marked = useFilters((s) => s.marked);
  const matches = marked ? items.filter((i) => marked.has(i.id)).length : 0;
  const { level } = strainOf(furniture, byShelf);
  return (
    <div className="relative flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        title={t("furniture.open")}
        onClick={() => go({ furnitureId: furniture.id })}
        className={cn(
          "rounded-md bg-black/35 px-3 py-1.5 text-center text-xs outline-none hover:bg-black/55 focus-visible:ring-2 focus-visible:ring-ring",
          level === "over" && "ring-1 ring-destructive",
        )}
      >
        <span className="block font-semibold">{furniture.name}</span>
        <span className="text-brass tabular-nums">{weightText(load.weightG)}</span>
        {matches > 0 && <span className="mt-0.5 block font-semibold text-foreground">{t("filter.here", { count: matches })}</span>}
        {level !== "ok" && (
          <span className={cn("mt-0.5 flex items-center justify-center gap-1 text-brass", level === "over" && "text-destructive")}>
            <TriangleAlert className="size-3" /> {t(level === "over" ? "load.over" : "load.near")}
          </span>
        )}
      </button>
      <Bookcase furniture={furniture} byShelf={byShelf} scale={scale} />
    </div>
  );
}
