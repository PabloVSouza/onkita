import { useTranslation } from "react-i18next";
import { Empty } from "@/components/common";
import { Button } from "@/components/ui";
import { useSize } from "@/hooks";
import { outerHeight } from "@/lib";
import type { Furniture, Room } from "@/lib";
import { Standing } from "@/pages/room/Standing";
import { useUi } from "@/stores";

const FLOOR = 64;
const PLATE = 100; // the name plates over the furniture

/** The room seen from the front: its furniture side by side, all at the same scale. */
export function RoomScene({ room, furniture, zoom }: { room: Room; furniture: Furniture[]; zoom: number }) {
  const { t } = useTranslation();
  const open = useUi((s) => s.open);
  const [box, size] = useSize();
  const tallest = Math.max(1500, ...furniture.map(outerHeight));
  const scale = (Math.max(120, size.height - FLOOR / 2 - PLATE) / tallest) * zoom;
  return (
    <div ref={box} data-scroller className="wall flex min-h-0 flex-1 flex-col overflow-auto">
      {!furniture.length && (
        <Empty title={t("room.emptyTitle", { room: room.name })} text={t("room.emptyText")}>
          <Button onClick={() => open({ kind: "furniture", id: null, roomId: room.id })}>{t("furniture.add")}</Button>
        </Empty>
      )}
      {furniture.length > 0 && size.height > 0 && (
        <div className="relative mt-auto flex w-max min-w-full shrink-0 items-end justify-center gap-14 px-12 pt-4 max-md:gap-9 max-md:px-5" style={{ paddingBottom: FLOOR / 2 }}>
          <div className="room-floor absolute inset-x-0 bottom-0" style={{ height: FLOOR }} />
          {furniture.map((f) => (
            <Standing key={f.id} furniture={f} scale={scale} />
          ))}
        </div>
      )}
    </div>
  );
}
