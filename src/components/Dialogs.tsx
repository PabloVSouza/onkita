import { AddDialog, BookDialog } from "@/components/books";
import { FurnitureDialog, RoomDialog } from "@/components/furniture";
import { Dialog } from "@/components/ui";
import { useCollection } from "@/hooks";
import { useUi } from "@/stores";

/** The dialog that is open, if any (stores/ui.ts). */
export function Dialogs() {
  const { dialog, close } = useUi();
  const { items, furniture, rooms } = useCollection();
  const book = dialog?.kind === "book" ? items.find((i) => i.id === dialog.id) : undefined;
  const shown = !!dialog && (dialog.kind !== "book" || !!book);
  return (
    <Dialog open={shown} onOpenChange={(open) => !open && close()}>
      {book && <BookDialog key={book.id} item={book} />}
      {dialog?.kind === "add" && <AddDialog shelfId={dialog.shelfId} />}
      {dialog?.kind === "furniture" && <FurnitureDialog furniture={furniture.find((f) => f.id === dialog.id) ?? null} roomId={dialog.roomId} />}
      {dialog?.kind === "room" && <RoomDialog room={rooms.find((r) => r.id === dialog.id) ?? null} />}
    </Dialog>
  );
}
