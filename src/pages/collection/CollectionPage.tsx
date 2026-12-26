import { useDeferredValue, useMemo, useState } from "react";
import { LibraryBig, Search, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Choice, Empty } from "@/components/common";
import { Button, Input } from "@/components/ui";
import { useCollection } from "@/hooks";
import { bodyOf, cn, filterItems, isAndroid, isMacApp, loadOf, NO_FILTERS, spineText, weightText } from "@/lib";
import type { Item } from "@/lib";
import { BookLine } from "@/pages/collection/BookLine";
import { FilterPanel } from "@/pages/collection/FilterPanel";
import { ScanSearch } from "@/pages/collection/ScanSearch";
import { setFilters, useFilters, useUi } from "@/stores";

type Sort = "title" | "authors" | "heavy" | "tall";

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const SORTS: Record<Sort, (a: Item, b: Item) => number> = {
  title: (a, b) => byName.compare(spineText(a), spineText(b)),
  authors: (a, b) => byName.compare(a.authors, b.authors) || byName.compare(spineText(a), spineText(b)),
  heavy: (a, b) => bodyOf(b).weightG - bodyOf(a).weightG,
  tall: (a, b) => bodyOf(b).heightMm - bodyOf(a).heightMm,
};

/** Every book, to look some up and see where they are. */
export function CollectionPage() {
  const { t } = useTranslation();
  const { open, go } = useUi();
  const { items, places } = useCollection();
  const { filters, open: panel } = useFilters();
  const [sort, setSort] = useState<Sort>("title");
  const wanted = useDeferredValue(filters);
  const shown = useMemo(
    () => filterItems(items, wanted, (i) => (i.shelfId ? places.get(i.shelfId)?.room.id : undefined)).sort(SORTS[sort]),
    [items, places, wanted, sort],
  );
  const { text, ...others } = filters;
  const active = Object.values(others).filter(Boolean).length;
  const filtered = active > 0 || !!text.trim();
  /** Lights these books on the shelves, in the room that has most of them. */
  const showOnShelves = () => {
    const rooms = new Map<string, number>();
    for (const item of shown) {
      const room = item.shelfId && places.get(item.shelfId)?.room.id;
      if (room) rooms.set(room, (rooms.get(room) ?? 0) + 1);
    }
    const [roomId = null] = [...rooms].sort((a, b) => b[1] - a[1])[0] ?? [];
    useFilters.setState({ marked: new Set(shown.map((i) => i.id)) });
    go({ page: "room", roomId, furnitureId: null });
  };
  if (!items.length) {
    return (
      <div className="flex h-full">
        <Empty title={t("collection.emptyTitle")} text={t("collection.emptyText")}>
          <Button onClick={() => open({ kind: "add", shelfId: null })}>{t("add.title")}</Button>
        </Empty>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <header data-tauri-drag-region className={cn("flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-card px-4 py-2.5", isMacApp && "max-md:pt-9")}>
        <div className="relative min-w-48 flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" className="pl-8" value={text} placeholder={t("collection.search")} aria-label={t("collection.search")} onChange={(e) => setFilters({ text: e.target.value })} />
        </div>
        {isAndroid && <ScanSearch />}
        <Button variant="secondary" aria-expanded={panel} onClick={() => useFilters.setState({ open: !panel })}>
          <SlidersHorizontal /> {t("filter.title")}
          {active > 0 && <span className="rounded-full bg-brass px-1.5 text-xs font-semibold text-[#2b231a] tabular-nums">{active}</span>}
        </Button>
        <Choice
          className="w-auto"
          aria-label={t("collection.sort")}
          value={sort}
          onChange={setSort}
          options={(Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: t(`sort.${value}`) }))}
        />
        {panel && <FilterPanel />}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        <div className="flex min-h-11 flex-wrap items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground tabular-nums">
          <span className="mr-auto">
            {t("panel.books", { count: shown.length })} · {weightText(loadOf(shown).weightG)}
          </span>
          {filtered && (
            <>
              <Button size="sm" variant="ghost" onClick={() => setFilters(NO_FILTERS)}>
                <X /> {t("filter.clear")}
              </Button>
              <Button size="sm" variant="secondary" disabled={!shown.length} onClick={showOnShelves}>
                <LibraryBig /> {t("filter.onShelves")}
              </Button>
            </>
          )}
        </div>
        <ul>
          {shown.map((item) => (
            <BookLine key={item.id} item={item} place={item.shelfId ? places.get(item.shelfId) : undefined} />
          ))}
        </ul>
        {!shown.length && <p className="py-10 text-center text-sm text-muted-foreground">{t("collection.nothing")}</p>}
      </div>
    </div>
  );
}
