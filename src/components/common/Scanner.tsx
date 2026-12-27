import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { api } from "@/lib";

/** What is drawn over the camera while it looks for a barcode: where to aim, and a way out.
 *  Touching the picture focuses there. */
export function Scanner({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const [touch, setTouch] = useState<{ x: number; y: number; n: number } | null>(null);
  const close = () => history.back(); // scanBarcode closes the camera
  const focus = (x: number, y: number) => {
    setTouch((last) => ({ x, y, n: (last?.n ?? 0) + 1 }));
    // a camera that can't focus, or isn't ready yet, is no reason to interrupt
    api.focusCamera(x / innerWidth, y / innerHeight).catch(() => {});
  };
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && close()} onOpenChangeComplete={() => setTouch(null)}>
      <Dialog.Portal>
        <Dialog.Popup
          data-scanner
          onClick={(e) => focus(e.clientX, e.clientY)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-between p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] outline-none"
        >
          <Dialog.Title className="relative z-10 rounded-xl bg-background/85 px-4 py-2.5 text-center font-medium">{t("scan.aim")}</Dialog.Title>
          <div className="aspect-[5/3] w-full max-w-md rounded-2xl border-4 border-brass shadow-[0_0_0_100vmax_rgb(0_0_0/0.35)]" />
          <Button
            size="lg"
            className="relative z-10 h-12 px-6"
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
          >
            <X /> {t("scan.close")}
          </Button>
          {touch && <span key={touch.n} className="focus-ring pointer-events-none fixed size-20 rounded-full border-2 border-white" style={{ left: touch.x - 40, top: touch.y - 40 }} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
