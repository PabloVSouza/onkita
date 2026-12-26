import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Button,
} from "@/components/ui";
import { useAction, useCollection } from "@/hooks";
import { api, inTauri } from "@/lib";
import { useUi } from "@/stores";

/** The collection as one file: a backup, and the way to take it to another device. */
export function BackupSection() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const go = useUi((s) => s.go);
  const { items } = useCollection();
  const [json, setJson] = useState<string | null>(null);
  const save = useAction(async () => {
    const [{ save: ask }, { writeTextFile }] = await Promise.all([import("@tauri-apps/plugin-dialog"), import("@tauri-apps/plugin-fs")]);
    const path = await ask({ defaultPath: `onkita-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: "JSON", extensions: ["json"] }] });
    if (path) await writeTextFile(path, await api.exportBackup());
  });
  const choose = useAction(async () => {
    const [{ open: ask }, { readTextFile }] = await Promise.all([import("@tauri-apps/plugin-dialog"), import("@tauri-apps/plugin-fs")]);
    const path = await ask({ multiple: false, filters: [{ name: "JSON", extensions: ["json"] }] });
    if (path) setJson(await readTextFile(path));
  });
  const restore = useAction(api.importBackup, t("backup.restored"));
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">{t("backup.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("backup.text")}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!inTauri || save.isPending} onClick={() => save.mutate(undefined)}>
          <Download /> {t("backup.save")}
        </Button>
        <Button variant="secondary" disabled={!inTauri || choose.isPending} onClick={() => choose.mutate(undefined)}>
          <Upload /> {t("backup.restore")}
        </Button>
      </div>
      <AlertDialog open={json !== null} onOpenChange={(open) => !open && setJson(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("backup.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("backup.confirmText", { count: items.length })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (json) {
                  restore.mutate(json, {
                    onSuccess: () => {
                      qc.removeQueries({ queryKey: ["cover"] });
                      go({ page: "room", roomId: null, furnitureId: null });
                    },
                  });
                }
                setJson(null);
              }}
            >
              {t("backup.replace")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
