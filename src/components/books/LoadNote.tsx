import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCollection } from "@/hooks";
import { bodyOf, cn, levelOf, loadOf, weightText } from "@/lib";
import type { Item } from "@/lib";

/** What the chosen shelf would hold with this book (or these volumes) on it. */
export function LoadNote({ item, copies }: { item: Item; copies: number }) {
  const { t } = useTranslation();
  const { places, byShelf, itemsOf } = useCollection();
  const place = item.shelfId ? places.get(item.shelfId) : undefined;
  if (!place) return null;
  const { shelf, furniture } = place;
  const body = bodyOf(item);
  const others = (items: Item[]) => loadOf(items.filter((i) => i.id !== item.id));
  const load = others(byShelf.get(shelf.id) ?? []);
  const weight = load.weightG + body.weightG * copies;
  const whole = others(itemsOf(furniture)).weightG + body.weightG * copies;
  const level = levelOf(shelf.maxLoadG ? weight / shelf.maxLoadG : null);
  const wholeLevel = levelOf(furniture.maxLoadG ? whole / furniture.maxLoadG : null);
  const missing = load.usedMm + body.thicknessMm * copies - furniture.columnWidthMm;
  const lines = [
    { bad: level, text: shelf.maxLoadG ? t("load.with", { weight: weightText(weight), limit: weightText(shelf.maxLoadG, true) }) : t("load.noLimit", { weight: weightText(weight) }) },
    wholeLevel !== "ok" && { bad: wholeLevel, text: t("load.wholeWith", { name: furniture.name, weight: weightText(whole), limit: weightText(furniture.maxLoadG ?? 0, true) }) },
    missing > 0 && { bad: "over", text: t("panel.overfull", { cm: Math.ceil(missing / 10) }) },
    body.heightMm > shelf.heightMm && { bad: "over", text: t("load.tooTall") },
  ].filter((l) => !!l);
  return (
    <ul className="col-span-6 -mt-1 space-y-1 text-xs">
      {lines.map(({ bad, text }) => (
        <li key={text} className={cn("flex gap-1.5 text-muted-foreground", bad === "near" && "text-brass", bad === "over" && "text-destructive")}>
          {bad !== "ok" && <TriangleAlert className="mt-px size-3.5 shrink-0" />} {text}
        </li>
      ))}
    </ul>
  );
}
