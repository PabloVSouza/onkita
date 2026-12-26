import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib";

/** The whole collection: rooms, furniture and books. */
export function useAppState() {
  return useQuery({ queryKey: ["state"], queryFn: api.loadState });
}
