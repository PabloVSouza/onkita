import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Choice, Field } from "@/components/common";
import { useCollection } from "@/hooks";
import { authorsOf, colorOf, countValues, FORMATS, type Format } from "@/lib";
import { ColorPicker } from "@/pages/collection/ColorPicker";
import { setFilters, useFilters } from "@/stores";

/** Every filter; each list offers only what the collection has. */
export function FilterPanel() {
  const { t } = useTranslation();
  const filters = useFilters((s) => s.filters);
  const { items, rooms } = useCollection();
  const have = useMemo(
    () => ({
      author: countValues(items, authorsOf),
      series: countValues(items, (i) => [i.series]),
      publisher: countValues(items, (i) => [i.publisher]),
      formats: new Set(items.map((i) => i.format)),
      colors: new Map(countValues(items, (i) => [colorOf(i)]).map((c) => [c.value, c.count])),
    }),
    [items],
  );
  const any = { value: "", label: t("filter.any") };
  return (
    <div className="grid w-full grid-cols-2 gap-3 pt-1 pb-1 sm:grid-cols-3 lg:grid-cols-5">
      <div className="col-span-full flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("filter.color")}</span>
        <ColorPicker value={filters.color} counts={have.colors} onChange={(color) => setFilters({ color })} />
      </div>
      {(["author", "series", "publisher"] as const).map((key) => (
        <Field key={key} label={t(`filter.${key}`)}>
          <Choice value={filters[key]} onChange={(value) => setFilters({ [key]: value })} options={[any, ...have[key].map(({ value, count }) => ({ value, label: `${value} (${count})` }))]} />
        </Field>
      ))}
      <Field label={t("book.format")}>
        <Choice<Format | "">
          value={filters.format}
          onChange={(format) => setFilters({ format })}
          options={[{ value: "", label: t("filter.any") }, ...(Object.keys(FORMATS) as Format[]).filter((f) => have.formats.has(f)).map((value) => ({ value, label: t(`format.${value}`) }))]}
        />
      </Field>
      <Field label={t("book.place")}>
        <Choice value={filters.where} onChange={(where) => setFilters({ where })} options={[any, ...rooms.map((r) => ({ value: r.id, label: r.name })), { value: "none", label: t("place.none") }]} />
      </Field>
    </div>
  );
}
