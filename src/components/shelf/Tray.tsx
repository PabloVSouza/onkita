import { useTranslation } from "react-i18next";
import { BookRow } from "@/components/shelf/BookRow";
import { cn } from "@/lib";
import type { Item } from "@/lib";
import { useDrag } from "@/stores";

const SCALE = 0.36;

/** The box of books that are on no shelf yet: drag them up to one, or drop one here. */
export function Tray({ items }: { items: Item[] }) {
  const { t } = useTranslation();
  const over = useDrag((s) => !!s.target && s.target.shelfId === null);
  const dragging = useDrag((s) => !!s.item);
  if (!items.length && !dragging) return null;
  return (
    <section
      data-shelf=""
      data-scroller
      className={cn("relative z-20 shrink-0 overflow-x-auto border-t border-white/10 bg-[#0c1412] px-4 pt-2 pb-3 transition-colors", over && "bg-accent")}
    >
      <h2 className="sticky left-0 w-fit text-xs text-muted-foreground">{t("tray.title", { count: items.length })}</h2>
      <div className="flex h-28 w-max min-w-full items-end [&_[data-item]]:min-w-2 [&_[data-item]]:shrink-0">
        <BookRow shelfId={null} items={items} scale={SCALE} maxMm={280} />
      </div>
    </section>
  );
}
