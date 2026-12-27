import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib";
import { usePrefs } from "@/stores";

const SIX_HOURS = 6 * 60 * 60 * 1000;

/** A newer version of the app, looked for at start and every six hours. */
export function useUpdate() {
  const betas = usePrefs((s) => s.betas);
  return useQuery({
    queryKey: ["update", betas],
    queryFn: () => api.checkUpdate(betas),
    staleTime: SIX_HOURS,
    refetchInterval: SIX_HOURS,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
