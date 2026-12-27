import { ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Scanner } from "@/components/common";
import { Button } from "@/components/ui";
import { useScanner } from "@/hooks";

export function ScanButton({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useTranslation();
  const { open, scan } = useScanner(onCode);
  return (
    <>
      <Button size="lg" className="w-full" onClick={() => void scan()}>
        <ScanBarcode /> {t("add.scan")}
      </Button>
      <Scanner open={open} />
    </>
  );
}
