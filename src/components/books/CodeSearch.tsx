import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ScanButton } from "@/components/books/ScanButton";
import { Field } from "@/components/common";
import { Button, Input } from "@/components/ui";
import { api, errorText, isAndroid } from "@/lib";
import type { BookInfo } from "@/lib";

/** A book by its ISBN: typed, read by a USB scanner (which types it and presses Enter), or by
 *  the camera on Android. */
export function CodeSearch({ onFound }: { onFound: (book: BookInfo) => void }) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const lookup = useMutation({ mutationFn: api.lookupCode, networkMode: "always", onSuccess: onFound });
  const look = (text: string) => {
    setCode(text);
    lookup.mutate(text);
  };
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        look(code);
      }}
    >
      {isAndroid && <ScanButton onCode={look} />}
      <Field label={t("add.isbn")} hint={t("add.isbnHint")}>
        <div className="flex gap-2">
          <Input autoFocus={!isAndroid} inputMode="numeric" value={code} placeholder="978…" onChange={(e) => setCode(e.target.value)} />
          <Button type="submit" disabled={!code.trim() || lookup.isPending}>
            {t(lookup.isPending ? "add.looking" : "add.look")}
          </Button>
        </div>
      </Field>
      {lookup.error && <p className="text-destructive">{errorText(lookup.error)}</p>}
    </form>
  );
}
