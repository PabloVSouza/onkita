import { FurniturePanel } from "@/components/furniture";
import { Bookcase } from "@/components/shelf";
import { useCollection, useSize } from "@/hooks";
import { outerWidth } from "@/lib";
import type { Furniture } from "@/lib";

/** One piece of furniture close up, wide enough to read the spines, and its numbers beside it. */
export function CloseUp({ furniture, zoom }: { furniture: Furniture; zoom: number }) {
  const [box, size] = useSize();
  const { byShelf } = useCollection();
  const scale = Math.min(1.15, Math.max(0.3, (size.width - 48) / outerWidth(furniture))) * zoom;
  return (
    <div className="flex min-h-0 flex-1 max-lg:flex-col">
      <div ref={box} data-scroller className="wall min-h-0 min-w-0 flex-1 overflow-auto max-lg:flex-[3]">
        {size.width > 0 && (
          <div className="flex min-h-full w-max min-w-full items-center justify-center p-6 pb-12">
            <Bookcase furniture={furniture} byShelf={byShelf} scale={scale} detail />
          </div>
        )}
      </div>
      <div className="flex min-h-0 max-lg:flex-[2]">
        <FurniturePanel furniture={furniture} />
      </div>
    </div>
  );
}
