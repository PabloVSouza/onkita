import { ClosetDoors } from "@/components/shelf/ClosetDoors";
import { ShelfCell } from "@/components/shelf/ShelfCell";
import { BOARD, outerHeight, outerWidth, rowsOf } from "@/lib";
import type { Furniture, Item } from "@/lib";

interface Props {
  furniture: Furniture;
  byShelf: Map<string | null, Item[]>;
  /** pixels per millimetre */
  scale: number;
  detail?: boolean;
}

const NOTHING: Item[] = [];

/** A piece of furniture seen from the front, to scale, with its books. */
export function Bookcase({ furniture, byShelf, scale, detail = false }: Props) {
  const board = BOARD * scale;
  return (
    <div
      data-finish={furniture.finish}
      className="wood relative shrink-0 rounded-[3px] shadow-[0_18px_30px_-8px_rgb(0_0_0/0.65),0_0_0_1px_rgb(0_0_0/0.25)]"
      style={{ width: outerWidth(furniture) * scale, height: outerHeight(furniture) * scale }}
    >
      <div className="absolute flex flex-col" style={{ inset: board, gap: board }}>
        {rowsOf(furniture).map((row) => (
          <div key={row[0].row} className="flex" style={{ gap: board }}>
            {row.map((shelf) => (
              <ShelfCell key={shelf.id} furniture={furniture} shelf={shelf} items={byShelf.get(shelf.id) ?? NOTHING} scale={scale} detail={detail} />
            ))}
          </div>
        ))}
      </div>
      {furniture.kind === "closet" && <ClosetDoors scale={scale} />}
      {furniture.kind === "cabinet" && (
        <div className="pointer-events-none absolute z-10 flex" style={{ inset: board / 2 }}>
          {[0, 1].map((door) => (
            <div key={door} className="glass relative flex-1">
              <span className="absolute top-[46%] h-[8%] w-[3px] rounded-full bg-brass/90 shadow" style={door ? { left: 5 } : { right: 5 }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
