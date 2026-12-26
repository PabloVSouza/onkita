import { useTranslation } from "react-i18next";
import { Meter } from "@/components/common";
import { cn, levelOf, weightText } from "@/lib";
import type { Load, Shelf } from "@/lib";

interface Props {
  shelf: Shelf;
  name: string;
  load: Load;
  widthMm: number;
}

/** The card on a shelf's edge, as in a library: its number, weight and how full it is. */
export function ShelfLabel({ shelf, name, load, widthMm }: Props) {
  const { t } = useTranslation();
  const strain = levelOf(shelf.maxLoadG ? load.weightG / shelf.maxLoadG : null);
  const full = load.usedMm / widthMm;
  return (
    <div
      title={t("shelf.label", { shelf: name, count: load.count })}
      className={cn(
        "pointer-events-none absolute top-full left-2 z-20 flex -translate-y-0.5 items-center gap-1.5 rounded-[3px] bg-[#f3e9d2] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[#2b231a] shadow-md",
        strain === "near" && "bg-brass",
        (strain === "over" || full > 1) && "bg-destructive text-[#2a0710]",
      )}
    >
      <span>{shelf.row + 1}{shelf.col > 0 || name.includes(",") ? `·${shelf.col + 1}` : ""}</span>
      <span className="tabular-nums">{weightText(load.weightG)}{shelf.maxLoadG ? ` / ${weightText(shelf.maxLoadG, true)}` : ""}</span>
      <Meter share={full} className="h-1 w-8 bg-black/25" />
    </div>
  );
}
