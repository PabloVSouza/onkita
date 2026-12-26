import { useTranslation } from "react-i18next";
import { LoadNote } from "@/components/books/LoadNote";
import { PlacePicker } from "@/components/books/PlacePicker";
import { Choice, Field, NumberInput } from "@/components/common";
import { Input } from "@/components/ui";
import { bodyOf, cmText, FORMATS, PAPERS, plainNumber, spineLook, volumeRange, weightText } from "@/lib";
import type { Format, Item, Paper } from "@/lib";

interface Props {
  item: Item;
  onChange: (item: Item) => void;
}

/** Everything about a book. Empty sizes show their estimate in the field. */
export function BookFields({ item, onChange }: Props) {
  const { t } = useTranslation();
  const set = (part: Partial<Item>) => onChange({ ...item, ...part });
  const body = bodyOf(item);
  const about = (mm: number) => `≈ ${plainNumber(mm / 10, 1)}`;
  const volumes = item.id ? null : volumeRange(item.number);
  const formats = (Object.keys(FORMATS) as Format[]).map((value) => ({ value, label: t(`format.${value}`) }));
  const usual = t(`paper.${FORMATS[item.format]?.paper ?? "uncoated"}`);
  const papers = [{ value: "" as const, label: t("paper.usual", { paper: usual }) }, ...(Object.keys(PAPERS) as Paper[]).map((value) => ({ value, label: t(`paper.${value}`) }))];
  return (
    <div className="grid grid-cols-6 gap-3">
      <Field label={t("book.title")} className="col-span-6">
        <Input value={item.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label={t("book.series")} className="col-span-4">
        <Input value={item.series} onChange={(e) => set({ series: e.target.value })} />
      </Field>
      <Field label={t("book.number")} className="col-span-2">
        <Input value={item.number} placeholder={item.id ? "" : "1-12"} onChange={(e) => set({ number: e.target.value })} />
      </Field>
      {volumes && <p className="col-span-6 -mt-1 text-xs text-brass">{t("book.range", { count: volumes.length })}</p>}
      <Field label={t("book.place")} className="col-span-6">
        <PlacePicker value={item.shelfId} onChange={(shelfId) => set({ shelfId })} />
      </Field>
      <LoadNote item={item} copies={volumes?.length ?? 1} />
      <Field label={t("book.format")} className="col-span-3">
        <Choice value={item.format} options={formats} onChange={(format) => set({ format })} />
      </Field>
      <Field label={t("book.paper")} className="col-span-3">
        <Choice value={item.paper} options={papers} onChange={(paper) => set({ paper })} />
      </Field>
      <Field label={t("book.pages")} className="col-span-2">
        <NumberInput value={item.pages} placeholder={item.thicknessMm ? "" : `≈ ${FORMATS[item.format]?.pages}`} onChange={(n) => set({ pages: n && Math.max(1, Math.round(n)) })} />
      </Field>
      <Field label={t("book.height")} className="col-span-2">
        <NumberInput per={10} value={item.heightMm} placeholder={about(body.heightMm)} onChange={(heightMm) => set({ heightMm })} />
      </Field>
      <Field label={t("book.width")} className="col-span-2">
        <NumberInput per={10} value={item.widthMm} placeholder={about(body.widthMm)} onChange={(widthMm) => set({ widthMm })} />
      </Field>
      <Field label={t("book.thickness")} className="col-span-2">
        <NumberInput per={10} value={item.thicknessMm} placeholder={about(body.thicknessMm)} onChange={(thicknessMm) => set({ thicknessMm })} />
      </Field>
      <Field label={t("book.weight")} className="col-span-2">
        <NumberInput value={item.weightG} placeholder={`≈ ${Math.round(body.weightG)}`} onChange={(weightG) => set({ weightG })} />
      </Field>
      <Field label={t("book.spine")} className="col-span-2">
        <input type="color" value={spineLook(item).color} onChange={(e) => set({ spineColor: e.target.value })} className="h-8 w-full cursor-pointer rounded-lg bg-white/[0.06] p-1 pointer-coarse:h-10" />
      </Field>
      <p className="col-span-6 rounded-lg bg-black/20 px-3 py-2 text-xs text-muted-foreground">
        {t(body.weightKnown ? "book.known" : "book.estimated", { weight: weightText(body.weightG, body.weightKnown), thickness: cmText(body.thicknessMm) })}
      </p>
      <Field label={t("book.authors")} className="col-span-6">
        <Input value={item.authors} onChange={(e) => set({ authors: e.target.value })} />
      </Field>
      <Field label={t("book.publisher")} className="col-span-4">
        <Input value={item.publisher} onChange={(e) => set({ publisher: e.target.value })} />
      </Field>
      <Field label={t("book.year")} className="col-span-2">
        <NumberInput value={item.year} onChange={(n) => set({ year: n && Math.round(n) })} />
      </Field>
      <Field label="ISBN" className="col-span-6">
        <Input inputMode="numeric" value={item.isbn} onChange={(e) => set({ isbn: e.target.value })} />
      </Field>
      <Field label={t("book.notes")} className="col-span-6">
        <Input value={item.notes} onChange={(e) => set({ notes: e.target.value })} />
      </Field>
    </div>
  );
}
