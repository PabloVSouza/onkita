import { Fragment } from "react";
import { DropMark } from "@/components/shelf/DropMark";
import { Spine } from "@/components/shelf/Spine";
import { useBookDrag } from "@/hooks";
import type { Item } from "@/lib";
import { useDrag } from "@/stores";

interface Props {
  shelfId: string | null;
  items: Item[];
  scale: number;
  maxMm?: number;
  /** degrees the last book leans, when there is room for it */
  lean?: number;
}

/** Books side by side, with the mark of where a dragged one would go. */
export function BookRow({ shelfId, items, scale, maxMm, lean = 0 }: Props) {
  const pick = useBookDrag();
  const mark = useDrag((s) => (s.item && s.target && s.target.shelfId === shelfId ? s.target.index : -1));
  const draggedId = useDrag((s) => (s.target?.shelfId === shelfId ? s.item?.id : undefined));
  // the target counts the books that stay, so the dragged one doesn't
  const dragged = items.findIndex((i) => i.id === draggedId);
  const at = dragged >= 0 && mark > dragged ? mark + 1 : mark;
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={item.id}>
          {at === i && <DropMark />}
          <Spine item={item} scale={scale} maxMm={maxMm} lean={i === items.length - 1 ? lean : 0} onPick={pick} />
        </Fragment>
      ))}
      {at >= items.length && <DropMark />}
    </>
  );
}
