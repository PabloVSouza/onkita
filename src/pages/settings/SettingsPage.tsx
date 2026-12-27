import { useTranslation } from "react-i18next";
import { Choice } from "@/components/common";
import { useAppState } from "@/hooks";
import { LANGUAGES } from "@/i18n";
import { cn, isMacApp } from "@/lib";
import { BackupSection } from "@/pages/settings/BackupSection";
import { SourcesSection } from "@/pages/settings/SourcesSection";
import { SupportSection } from "@/pages/settings/SupportSection";
import { UpdateSection } from "@/pages/settings/UpdateSection";
import { usePrefs } from "@/stores";

export function SettingsPage() {
  const { t } = useTranslation();
  const language = usePrefs((s) => s.language);
  const { data } = useAppState();
  return (
    <div className="h-full overflow-y-auto">
      <div className={cn("mx-auto max-w-xl space-y-10 px-6 py-8", isMacApp && "pt-12")}>
        <h1 className="font-display text-3xl font-semibold">{t("nav.settings")}</h1>
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold">{t("settings.language")}</h2>
          <Choice
            className="w-64"
            aria-label={t("settings.language")}
            value={language}
            onChange={(code) => usePrefs.setState({ language: code })}
            options={[{ value: "", label: t("settings.system") }, ...LANGUAGES.map((l) => ({ value: l.code as string, label: l.name }))]}
          />
        </section>
        <BackupSection />
        <SourcesSection />
        <UpdateSection version={data?.version ?? ""} />
        <SupportSection />
        <p className="text-xs text-muted-foreground">Onkita · GPL-3.0-or-later</p>
      </div>
    </div>
  );
}
