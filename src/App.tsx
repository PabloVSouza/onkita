import { useTranslation } from "react-i18next";
import { Dialogs } from "@/components/Dialogs";
import { Nav, UpdateNotice } from "@/components/nav";
import { DragGhost } from "@/components/shelf";
import { useAppState, useLanguageSync } from "@/hooks";
import { errorText } from "@/lib";
import { CollectionPage, RoomPage, SettingsPage } from "@/pages";
import { useUi } from "@/stores";

const PAGES = { room: RoomPage, collection: CollectionPage, settings: SettingsPage };

export function App() {
  const { t } = useTranslation();
  useLanguageSync();
  const { data, error } = useAppState();
  const Page = PAGES[useUi((s) => s.page)];
  return (
    <div className="flex h-full pt-[env(safe-area-inset-top)] max-md:flex-col">
      <Nav />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1">
          {error && <p className="p-8 text-destructive">{t("errors.open", { error: errorText(error) })}</p>}
          {data && <Page />}
        </div>
        <UpdateNotice />
      </main>
      <Dialogs />
      <DragGhost />
    </div>
  );
}
