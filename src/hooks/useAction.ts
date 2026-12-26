import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorText } from "@/lib";

/** Changes the collection, refreshes it afterwards, and shows an error as a toast. */
export function useAction<A, R = unknown>(fn: (a: A) => Promise<R>, success?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    onSuccess: () => success && toast.success(success),
    onError: (e) => toast.error(errorText(e)),
    onSettled: () => qc.invalidateQueries({ queryKey: ["state"] }),
  });
}
