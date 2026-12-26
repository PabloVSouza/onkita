import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Empty } from "@/components/common";
import { HoverCard, Tray } from "@/components/shelf";
import { Button } from "@/components/ui";
import { useCollection } from "@/hooks";
import { CloseUp } from "@/pages/room/CloseUp";
import { MarkedBar } from "@/pages/room/MarkedBar";
import { RoomHeader } from "@/pages/room/RoomHeader";
import { RoomScene } from "@/pages/room/RoomScene";
import { useFilters, useUi } from "@/stores";

/** The rooms and their furniture, with the books that are on no shelf at the bottom. */
export function RoomPage() {
  const { t } = useTranslation();
  const { roomId, furnitureId, open } = useUi();
  const { rooms, furniture, loose } = useCollection();
  const marked = useFilters((s) => s.marked);
  const [zoom, setZoom] = useState(1);
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const near = furniture.find((f) => f.id === furnitureId) ?? null;
  if (!room) {
    return (
      <div className="wall flex h-full">
        <Empty title={t("welcome.title")} text={t("welcome.text")}>
          <Button size="lg" onClick={() => open({ kind: "room", id: null })}>
            {t("welcome.start")}
          </Button>
        </Empty>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <RoomHeader room={room} furniture={near} zoom={zoom} onZoom={setZoom} />
      {marked && <MarkedBar count={marked.size} />}
      {near ? <CloseUp key={near.id} furniture={near} zoom={zoom} /> : <RoomScene room={room} furniture={furniture.filter((f) => f.roomId === room.id)} zoom={zoom} />}
      <Tray items={loose} />
      <HoverCard />
    </div>
  );
}
