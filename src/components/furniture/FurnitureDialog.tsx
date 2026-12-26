import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Choice, ConfirmButton, Field, NumberInput } from "@/components/common";
import { PresetButton } from "@/components/furniture/PresetButton";
import { RowsEditor, type EditedRow } from "@/components/furniture/RowsEditor";
import { Button, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input } from "@/components/ui";
import { useAction, useCollection } from "@/hooks";
import { api, cmText, columnsOf, gridShelves, outerHeight, outerWidth, PRESETS, rowsOf, type PresetId } from "@/lib";
import type { Finish, Furniture } from "@/lib";
import { useUi } from "@/stores";

const FINISHES: Finish[] = ["oak", "walnut", "birch", "white", "black"];
type Draft = Omit<Furniture, "shelves"> & { columns: number; rows: EditedRow[] };

function draftOf(f: Furniture): Draft {
  const { shelves: _, ...rest } = f;
  return { ...rest, columns: columnsOf(f), rows: rowsOf(f).map(([s], key) => ({ key, heightMm: s.heightMm, maxLoadG: s.maxLoadG })) };
}

/** A shelf or cabinet: new from a common size, or one of the room's to change or delete. */
export function FurnitureDialog({ furniture, roomId }: { furniture: Furniture | null; roomId: string }) {
  const { t } = useTranslation();
  const { close, go } = useUi();
  const { rooms, byShelf, itemsOf } = useCollection();
  const [draft, setDraft] = useState<Draft | null>(() => furniture && draftOf(furniture));
  const save = useAction(api.saveFurniture);
  const remove = useAction(() => api.deleteFurniture(furniture!.id));
  const set = (part: Partial<Draft>) => setDraft((d) => d && { ...d, ...part });
  const start = (id: PresetId) => {
    const { rows, ...preset } = PRESETS[id];
    setDraft({ id: "", roomId, name: t(`preset.${id}`), ...preset, maxLoadG: null, rows: rows.map((heightMm, key) => ({ key, heightMm, maxLoadG: null })) });
  };

  let result: Furniture | null = null;
  if (draft) {
    const { rows, columns, ...rest } = draft;
    result = { ...rest, shelves: gridShelves(rows.map(({ heightMm, maxLoadG }) => ({ heightMm, maxLoadG })), columns, furniture?.shelves) };
  }
  const valid = result && result.name.trim() && result.columnWidthMm > 0 && result.depthMm > 0 && result.shelves.every((s) => s.heightMm > 0);
  const kept = new Set(result?.shelves.map((s) => s.id));
  const displaced = furniture?.shelves.filter((s) => !kept.has(s.id)).reduce((n, s) => n + (byShelf.get(s.id)?.length ?? 0), 0) ?? 0;

  return (
    <DialogContent className="max-h-[92dvh] grid-rows-[auto_1fr_auto] overflow-hidden sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold">{furniture ? furniture.name : t("furniture.new")}</DialogTitle>
        <DialogDescription>{t(draft ? "furniture.text" : "furniture.start")}</DialogDescription>
      </DialogHeader>
      {!draft && (
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <PresetButton key={id} id={id} onClick={() => start(id)} />
          ))}
        </div>
      )}
      {draft && result && (
        <div className="-mx-4 grid min-h-0 grid-cols-6 content-start gap-3 overflow-y-auto px-4 pb-1">
          <Field label={t("furniture.name")} className="col-span-3">
            <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label={t("furniture.room")} className="col-span-3">
            <Choice value={draft.roomId} options={rooms.map((r) => ({ value: r.id, label: r.name }))} onChange={(id) => set({ roomId: id })} />
          </Field>
          <Field label={t("furniture.kind")} className="col-span-3">
            <Choice value={draft.kind} options={(["shelf", "cabinet", "closet"] as const).map((value) => ({ value, label: t(`kind.${value}`) }))} onChange={(kind) => set({ kind })} />
          </Field>
          <Field label={t("furniture.finish")} className="col-span-3">
            <Choice value={draft.finish} options={FINISHES.map((value) => ({ value, label: t(`finish.${value}`) }))} onChange={(finish) => set({ finish })} />
          </Field>
          <Field label={t("furniture.columns")} className="col-span-2">
            <NumberInput value={draft.columns} onChange={(n) => set({ columns: Math.min(12, Math.max(1, Math.round(n ?? 1))) })} />
          </Field>
          <Field label={t("furniture.width")} className="col-span-2">
            <NumberInput per={10} value={draft.columnWidthMm || null} onChange={(n) => set({ columnWidthMm: n ?? 0 })} />
          </Field>
          <Field label={t("furniture.depth")} className="col-span-2">
            <NumberInput per={10} value={draft.depthMm || null} onChange={(n) => set({ depthMm: n ?? 0 })} />
          </Field>
          <Field label={t("furniture.wholeLoad")} hint={t("furniture.wholeLoadHint")} className="col-span-6">
            <NumberInput per={1000} value={draft.maxLoadG} placeholder={t("furniture.unknown")} onChange={(maxLoadG) => set({ maxLoadG })} />
          </Field>
          <div className="col-span-6">
            <RowsEditor rows={draft.rows} onChange={(rows) => set({ rows })} />
          </div>
          <p className="col-span-6 rounded-lg bg-black/20 px-3 py-2 text-xs text-muted-foreground">
            {t("furniture.outside", { width: cmText(outerWidth(result)), height: cmText(outerHeight(result)) })} {t("furniture.loadHint")}
          </p>
          {displaced > 0 && <p className="col-span-6 text-xs text-brass">{t("furniture.displaced", { count: displaced })}</p>}
        </div>
      )}
      {draft && (
        <DialogFooter className="flex-row justify-between sm:justify-between">
          {furniture ? (
            <ConfirmButton
              title={t("furniture.deleteTitle", { name: furniture.name })}
              text={t("furniture.deleteText", { count: itemsOf(furniture).length })}
              action={t("common.delete")}
              onConfirm={() => remove.mutate(undefined, { onSuccess: () => go({ furnitureId: null }) })}
            >
              <Trash2 /> {t("common.delete")}
            </ConfirmButton>
          ) : (
            <Button variant="secondary" onClick={() => setDraft(null)}>
              {t("common.back")}
            </Button>
          )}
          <Button disabled={!valid || save.isPending} onClick={() => result && save.mutate(result, { onSuccess: close })}>
            {t("common.save")}
          </Button>
        </DialogFooter>
      )}
    </DialogContent>
  );
}
