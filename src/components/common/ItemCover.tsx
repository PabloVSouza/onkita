import { useEffect, useRef, useState } from "react";
import { Cover } from "@/components/common/Cover";
import { useCover } from "@/hooks";
import type { Item } from "@/lib";

/** A book's cover, read only once it comes near the screen (lists can be long). */
export function ItemCover({ item, className }: { item: Item; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={className}>
      <Cover item={item} src={useCover(item, near)} className="w-full" />
    </div>
  );
}
