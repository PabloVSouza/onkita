import { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Choice, Empty } from "@/components/common";
import { Button, Input } from "@/components/ui";
import { useCollection } from "@/hooks";
import { bodyOf, cn, isMacApp, loadOf, spineText, weightText } from "@/lib";
import type { Item } from "@/lib";
import { BookLine } from "@/pages/collection/BookLine";
import { useUi } from "@/stores";

type Sort = "title" | "authors" | "heavy" | "tall";

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const SORTS: Record<Sort, (a: Item, b: Item) => number> = {
  title: (a, b) => byName.compare(spineText(a), spineText(b)),
  authors: (a, b) => byName.compare(a.authors, b.authors) || byName.compare(spineText(a), spineText(b)),
  heavy: (a, b) => bodyOf(b).weightG - bodyOf(a).weightG,
  tall: (a, b) => bodyOf(b).heightMm - bodyOf(a).heightMm,
};

/** Every book, to look one up and see where it is. */
export function CollectionPage() {
  const { t } = useTranslation();
  const open = useUi((s) => s.open);
  const { items, places, rooms } = useCollection();
  const [typed, setTyped] = useState("");
  const [sort, setSort] = useState<Sort>("title");
  const [where, setWhere] = useState("all");
  const query = useDeferredValue(typed);
  const shown = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return items
      .filter((i) => {
        const room = i.shelfId ? places.get(i.shelfId)?.room.id : "none";
        if (where !== "all" && room !== where) return false;
        const text = plain([i.title, i.series, i.number, i.authors, i.publisher, i.isbn, i.notes].join(" "));
        return words.every((w) => text.includes(w));
      })
      .sort(SORTS[sort]);
  }, [items, places, query, sort, where]);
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
          <Input type="search" className="pl-8" value={typed} placeholder={t("collection.search")} aria-label={t("collection.search")} onChange={(e) => setTyped(e.target.value)} />
        </div>
        <Choice
          className="w-auto"
          aria-label={t("collection.where")}
          value={where}
          onChange={setWhere}
          options={[{ value: "all", label: t("collection.everywhere") }, ...rooms.map((r) => ({ value: r.id, label: r.name })), { value: "none", label: t("place.none") }]}
        />
        <Choice
          className="w-auto"
          aria-label={t("collection.sort")}
          value={sort}
          onChange={setSort}
          options={(Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: t(`sort.${value}`) }))}
        />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        <p className="px-2 py-2 text-xs text-muted-foreground tabular-nums">
          {t("panel.books", { count: shown.length })} · {weightText(loadOf(shown).weightG)}
        </p>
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
