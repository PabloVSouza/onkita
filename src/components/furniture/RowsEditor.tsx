import { Copy, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NumberInput } from "@/components/common";
import { Button } from "@/components/ui";
import type { RowSpec } from "@/lib";

export interface EditedRow extends RowSpec {
  key: number;
}

interface Props {
  rows: EditedRow[];
  onChange: (rows: EditedRow[]) => void;
}

/** The shelves from top to bottom: the free height of each and the weight it takes. */
export function RowsEditor({ rows, onChange }: Props) {
  const { t } = useTranslation();
  const set = (i: number, part: Partial<RowSpec>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...part } : r)));
  const copy = (i: number) => onChange([...rows.slice(0, i + 1), { ...rows[i], key: Math.max(...rows.map((r) => r.key)) + 1 }, ...rows.slice(i + 1)]);
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-[1.5rem_1fr_1fr_4.5rem] gap-2 text-xs font-medium text-muted-foreground">
        <span />
        <span>{t("furniture.rowHeight")}</span>
        <span>{t("furniture.rowLoad")}</span>
      </div>
      {rows.map((row, i) => (
        <div key={row.key} className="grid grid-cols-[1.5rem_1fr_1fr_auto] items-center gap-2">
          <span className="text-center text-sm text-muted-foreground tabular-nums">{i + 1}</span>
          <NumberInput aria-label={t("furniture.rowHeight")} per={10} value={row.heightMm} onChange={(n) => set(i, { heightMm: n ?? 0 })} />
          <NumberInput aria-label={t("furniture.rowLoad")} per={1000} value={row.maxLoadG} placeholder={t("furniture.unknown")} onChange={(maxLoadG) => set(i, { maxLoadG })} />
          <div className="flex">
            <Button variant="ghost" size="icon" aria-label={t("furniture.copyRow")} disabled={rows.length >= 20} onClick={() => copy(i)}>
              <Copy />
            </Button>
            <Button variant="ghost" size="icon" aria-label={t("furniture.removeRow")} disabled={rows.length === 1} onClick={() => onChange(rows.filter((_, n) => n !== i))}>
              <Trash2 />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
