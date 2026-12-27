import { Download, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { useAction, useUpdate } from "@/hooks";
import { api, cn } from "@/lib";
import { usePrefs } from "@/stores";

/** The installed version, a newer one with what changed, and whether betas count. */
export function UpdateSection({ version }: { version: string }) {
  const { t } = useTranslation();
  const betas = usePrefs((s) => s.betas) ?? version.includes("-beta");
  const { data: update, isFetching, isError, refetch } = useUpdate();
  const open = useAction(({ tag, page }: { tag: string; page: boolean }) => api.openUpdate(tag, page));
  const status = () => {
    if (isFetching) return t("updates.checking");
    if (isError) return t("updates.failed", { version });
    if (update) return t("updates.available", { version: update.version });
    return t("updates.current", { version });
  };
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">{t("updates.title")}</h2>
      <p role="status" className="text-sm text-muted-foreground">{status()}</p>
      {update?.notes && <p className="rounded-lg bg-card p-3 text-sm break-words whitespace-pre-wrap">{update.notes}</p>}
      <div className="flex flex-wrap gap-2">
        {update?.installer && (
          <Button onClick={() => open.mutate({ tag: update.tag, page: false })}>
            <Download /> {t("updates.download")}
          </Button>
        )}
        {update && (
          <Button variant="secondary" onClick={() => open.mutate({ tag: update.tag, page: true })}>
            {t("updates.page")}
          </Button>
        )}
        <Button variant="secondary" disabled={isFetching} onClick={() => void refetch()}>
          <RefreshCw className={cn(isFetching && "animate-spin")} /> {t("updates.check")}
        </Button>
      </div>
      <label className="flex w-fit items-center gap-2 py-1 text-sm pointer-coarse:min-h-10">
        <input type="checkbox" className="size-4 accent-brass" checked={betas} onChange={(e) => usePrefs.setState({ betas: e.target.checked })} />
        {t("updates.betas")}
      </label>
    </section>
  );
}
