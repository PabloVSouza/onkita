import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib";
import type { Item } from "@/lib";

/** A book's cover as a data: address, once `wanted`; null when it has none. */
export function useCover(item: Pick<Item, "id" | "hasCover">, wanted = true) {
  const { data } = useQuery({ queryKey: ["cover", item.id], queryFn: () => api.cover(item.id), enabled: wanted && item.hasCover, gcTime: 60_000 });
  return item.hasCover ? (data ?? null) : null;
}
