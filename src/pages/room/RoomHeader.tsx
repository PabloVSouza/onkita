import { ArrowLeft, Minus, Pencil, Plus, ZoomIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { useCollection } from "@/hooks";
import { cn, isMacApp, loadOf, strainOf, weightText } from "@/lib";
import type { Furniture, Room } from "@/lib";
import { useFilters, useUi } from "@/stores";

interface Props {
  room: Room;
  furniture: Furniture | null;
  zoom: number;
  onZoom: (zoom: number) => void;
}

const STEP = 1.3;

/** The rooms, what is in this one, and the zoom. */
export function RoomHeader({ room, furniture, zoom, onZoom }: Props) {
  const { t } = useTranslation();
  const { go, open } = useUi();
  const { rooms, furniture: all, byShelf, itemsOf } = useCollection();
  const load = loadOf(all.filter((f) => f.roomId === room.id).flatMap(itemsOf));
  const marked = useFilters((s) => s.marked);
  const matchesIn = (roomId: string) => (marked ? all.filter((f) => f.roomId === roomId).flatMap(itemsOf).filter((i) => marked.has(i.id)).length : 0);
  const overloaded = new Set(all.filter((f) => strainOf(f, byShelf).level === "over").map((f) => f.roomId));
  return (
    <header data-tauri-drag-region className={cn("z-20 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 bg-card px-4 py-2.5", isMacApp && "max-md:pt-9")}>
      {furniture ? (
        <Button variant="ghost" onClick={() => go({ furnitureId: null })}>
          <ArrowLeft /> {room.name}
        </Button>
      ) : (
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {rooms.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-current={r.id === room.id ? "true" : undefined}
              onClick={() => go({ roomId: r.id, furnitureId: null })}
              className={cn("shrink-0 rounded-md px-2.5 py-1 font-display text-lg font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", r.id === room.id && "text-foreground")}
            >
              {r.name}
              {matchesIn(r.id) > 0 && <span className="ml-1.5 rounded-full bg-brass px-1.5 align-middle font-sans text-xs text-[#2b231a] tabular-nums">{matchesIn(r.id)}</span>}
              {overloaded.has(r.id) && <span role="img" aria-label={t("load.over")} title={t("load.over")} className="ml-1.5 inline-block size-2 rounded-full bg-destructive align-middle" />}
            </button>
          ))}
          <Button variant="ghost" size="icon" aria-label={t("room.edit")} title={t("room.edit")} onClick={() => open({ kind: "room", id: room.id })}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" aria-label={t("room.new")} title={t("room.new")} onClick={() => open({ kind: "room", id: null })}>
            <Plus />
          </Button>
        </div>
      )}
      {!furniture && (
        <span className="text-sm text-muted-foreground tabular-nums">
          {t("panel.books", { count: load.count })} · <span className="text-brass">{weightText(load.weightG)}</span>
        </span>
      )}
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" aria-label={t("zoom.out")} disabled={zoom <= 0.5} onClick={() => onZoom(Math.max(0.5, zoom / STEP))}>
          <Minus />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("zoom.in")} disabled={zoom >= 5} onClick={() => onZoom(Math.min(5, zoom * STEP))}>
          <ZoomIn />
        </Button>
        {!furniture && (
          <Button variant="secondary" className="ml-1" onClick={() => open({ kind: "furniture", id: null, roomId: room.id })}>
            <Plus /> {t("furniture.add")}
          </Button>
        )}
      </div>
    </header>
  );
}
