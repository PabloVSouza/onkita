import { useTranslation } from "react-i18next";
import { BookRow } from "@/components/shelf/BookRow";
import { ShelfLabel } from "@/components/shelf/ShelfLabel";
import { usePlaceText } from "@/hooks";
import { bodyOf, cn, levelOf, loadOf } from "@/lib";
import type { Furniture, Item, Shelf } from "@/lib";
import { useDrag, useUi } from "@/stores";

interface Props {
  furniture: Furniture;
  shelf: Shelf;
  items: Item[];
  scale: number;
  /** close up: with its label, and a click on the empty part adds a book there */
  detail: boolean;
}

const LEAN = 6;

/** One compartment and the books in it. */
export function ShelfCell({ furniture, shelf, items, scale, detail }: Props) {
  const { t } = useTranslation();
  const { shelfText } = usePlaceText();
  const open = useUi((s) => s.open);
  const over = useDrag((s) => !!s.target && s.target.shelfId === shelf.id);
  const load = loadOf(items, shelf, furniture);
  const free = furniture.columnWidthMm - load.usedMm;
  const last = items.length > 1 ? bodyOf(items[items.length - 1]) : null;
  const leans = !!last && last.thicknessMm > 6 && last.heightMm < shelf.heightMm * 0.95 && free > last.heightMm * 0.35;
  const heavy = levelOf(shelf.maxLoadG ? load.weightG / shelf.maxLoadG : null) === "over";
  const name = shelfText({ furniture, shelf });
  return (
    <div className="relative" style={{ width: furniture.columnWidthMm * scale, height: shelf.heightMm * scale }}>
      <div data-shelf={shelf.id} className={cn("recess absolute inset-0 flex items-end transition-colors", over && "bg-brass/30", !leans && "overflow-hidden")}>
        <BookRow shelfId={shelf.id} items={items} scale={scale} maxMm={shelf.heightMm} lean={leans ? LEAN : 0} />
        {detail && free > 40 && (
          <button
            type="button"
            aria-label={t("shelf.addHere", { shelf: name })}
            onClick={() => open({ kind: "add", shelfId: shelf.id })}
            className="group/add min-w-0 flex-1 self-stretch outline-none"
          >
            <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-black/40 text-xl text-foreground opacity-0 transition-opacity group-hover/add:opacity-100 group-focus-visible/add:opacity-100">+</span>
          </button>
        )}
      </div>
      {heavy && <span aria-hidden className="absolute inset-x-0 top-full z-10 h-[3px] bg-destructive shadow-[0_0_8px_var(--color-destructive)]" />}
      {detail && <ShelfLabel shelf={shelf} name={name} load={load} widthMm={furniture.columnWidthMm} />}
    </div>
  );
}
