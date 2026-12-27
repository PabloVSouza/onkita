import { useState } from "react";
import { toast } from "sonner";
import { errorText, scanBarcode } from "@/lib";

/** Scans a barcode with the camera; `open` while it is on screen (components/common/Scanner). */
export function useScanner(onCode: (code: string) => void) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const scan = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const code = await scanBarcode(() => setOpen(true));
      if (code) onCode(code);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setOpen(false);
      setBusy(false);
    }
  };
  return { open, scan };
}
