import { useCallback, useState } from "react";

/** An element's size, followed as it changes: give it `ref`. */
export function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, size] as const;
}
