import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Meter } from "@/components/common";
import { usePlaceText } from "@/hooks";
import { cn, levelOf, loadOf, percentText, spineText, weightText } from "@/lib";
import type { Furniture, Item, Shelf } from "@/lib";

/** One shelf in the panel: books, weight, how full, and what is wrong with it. */
export function ShelfRow({ furniture, shelf, items }: { furniture: Furniture; shelf: Shelf; items: Item[] }) {
  const { t } = useTranslation();
  const { shelfText } = usePlaceText();
  const load = loadOf(items, shelf, furniture);
  const full = load.usedMm / furniture.columnWidthMm;
  const strain = shelf.maxLoadG ? load.weightG / shelf.maxLoadG : null;
  const problems = [
    full > 1 && t("panel.overfull", { cm: Math.ceil((load.usedMm - furniture.columnWidthMm) / 10) }),
    strain !== null && strain > 1 && t("panel.overweight"),
    levelOf(strain) === "near" && t("panel.near"),
    load.tooBig.length > 0 && t("panel.tooBig", { count: load.tooBig.length, title: spineText(load.tooBig[0]) }),
  ].filter(Boolean);
  const onlyNear = levelOf(strain) === "near" && problems.length === 1;
  return (
    <li className="space-y-1.5 py-2.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span>{shelfText({ furniture, shelf })}</span>
        <span className="tabular-nums">{weightText(load.weightG)}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <Meter share={full} />
        <span>{t("panel.full", { share: percentText(full) })}</span>
        {strain !== null && (
          <>
            <Meter share={strain} />
            <span>{t("panel.ofLimit", { share: percentText(strain) })}</span>
          </>
        )}
      </div>
      {problems.map((text) => (
        <p key={String(text)} className={cn("flex gap-1.5 text-xs text-destructive", onlyNear && "text-brass")}>
          <TriangleAlert className="mt-px size-3.5 shrink-0" /> {text}
        </p>
      ))}
    </li>
  );
}
