import { ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { errorText } from "@/lib";

/** Reads a book's barcode with the camera (Android). */
async function scan(): Promise<string> {
  const scanner = await import("@tauri-apps/plugin-barcode-scanner");
  let allowed = await scanner.checkPermissions();
  if (allowed !== "granted") allowed = await scanner.requestPermissions();
  if (allowed !== "granted") throw new Error("noCamera");
  return (await scanner.scan({ windowed: false, formats: [scanner.Format.EAN13] })).content;
}

export function ScanButton({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useTranslation();
  return (
    <Button size="lg" className="w-full" onClick={() => scan().then(onCode, (e) => toast.error(errorText(e)))}>
      <ScanBarcode /> {t("add.scan")}
    </Button>
  );
}
