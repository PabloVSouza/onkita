import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmButton, Field } from "@/components/common";
import { Button, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input } from "@/components/ui";
import { useAction, useCollection } from "@/hooks";
import { api } from "@/lib";
import type { Room } from "@/lib";
import { useUi } from "@/stores";

/** A room's name; a new one opens once it is saved. */
export function RoomDialog({ room }: { room: Room | null }) {
  const { t } = useTranslation();
  const { close, go } = useUi();
  const { furniture } = useCollection();
  const [name, setName] = useState(room?.name ?? "");
  const save = useAction(api.saveRoom);
  const remove = useAction(() => api.deleteRoom(room!.id));
  return (
    <DialogContent>
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ id: room?.id ?? "", name: name.trim() }, { onSuccess: (roomId) => (room ? close() : go({ page: "room", roomId, furnitureId: null })) });
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">{t(room ? "room.edit" : "room.new")}</DialogTitle>
          <DialogDescription>{t("room.text")}</DialogDescription>
        </DialogHeader>
        <Field label={t("room.name")}>
          <Input autoFocus value={name} placeholder={t("room.example")} onChange={(e) => setName(e.target.value)} />
        </Field>
        <DialogFooter className="flex-row justify-end">
          {room && (
            <span className="mr-auto">
              <ConfirmButton
                title={t("room.deleteTitle", { name: room.name })}
                text={t("room.deleteText", { count: furniture.filter((f) => f.roomId === room.id).length })}
                action={t("common.delete")}
                onConfirm={() => remove.mutate(undefined, { onSuccess: () => go({ roomId: null, furnitureId: null }) })}
              >
                <Trash2 /> {t("common.delete")}
              </ConfirmButton>
            </span>
          )}
          <Button type="submit" disabled={!name.trim() || save.isPending}>
            {t("common.save")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
