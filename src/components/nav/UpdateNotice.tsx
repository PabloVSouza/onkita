import { Download, Sparkles, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { useAction, useUpdate } from "@/hooks";
import { api } from "@/lib";
import { usePrefs, useUi } from "@/stores";

/** A newer version is out: downloads it right away. Closed, it waits for the next version. */
export function UpdateNotice() {
  const { t } = useTranslation();
  const go = useUi((s) => s.go);
  const dismissed = usePrefs((s) => s.dismissedUpdate);
  const { data: update } = useUpdate();
  const download = useAction(({ tag, installer }: { tag: string; installer: boolean }) => api.openUpdate(tag, !installer));
  if (!update || update.tag === dismissed) return null;
  return (
    <div role="status" className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-card px-3 py-1.5 text-sm">
      <Sparkles className="size-4 shrink-0 text-brass" />
      <button type="button" onClick={() => go({ page: "settings" })} className="min-w-0 flex-1 py-1.5 text-left outline-none hover:underline focus-visible:underline">
        {t("updates.available", { version: update.version })}
      </button>
      <Button size="sm" className="pointer-coarse:h-10" disabled={download.isPending} onClick={() => download.mutate(update)}>
        <Download /> {t("updates.download")}
      </Button>
      <Button size="icon" variant="ghost" aria-label={t("updates.dismiss")} title={t("updates.dismiss")} onClick={() => usePrefs.setState({ dismissedUpdate: update.tag })}>
        <X />
      </Button>
    </div>
  );
}
