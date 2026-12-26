import { useTranslation } from "react-i18next";
import { Bookcase } from "@/components/shelf";
import { gridShelves, outerHeight, outerWidth, PRESETS, type PresetId } from "@/lib";
import type { Furniture } from "@/lib";

const EMPTY = new Map();
const SIZE = 56;

/** A common piece of furniture to start from, drawn small. */
export function PresetButton({ id, onClick }: { id: PresetId; onClick: () => void }) {
  const { t } = useTranslation();
  const { rows, columns, ...rest } = PRESETS[id];
  const shelves = gridShelves(rows.map((heightMm) => ({ heightMm, maxLoadG: null })), columns).map((s) => ({ ...s, id: `${s.row}-${s.col}` }));
  const f: Furniture = { id, roomId: "", name: "", ...rest, maxLoadG: null, shelves };
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center justify-end gap-2 rounded-lg bg-white/[0.04] p-2.5 text-xs outline-none hover:bg-white/[0.09] focus-visible:ring-2 focus-visible:ring-ring">
      <span className="pointer-events-none">
        <Bookcase furniture={f} byShelf={EMPTY} scale={SIZE / Math.max(outerHeight(f), outerWidth(f))} />
      </span>
      {t(`preset.${id}`)}
    </button>
  );
}
