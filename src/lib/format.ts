import { i18n } from "@/i18n";

const number = (n: number, digits: number) => new Intl.NumberFormat(i18n.language, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

/** A number as it is typed: in the language's decimals, without thousands separators. */
export const plainNumber = (n: number, digits: number) => new Intl.NumberFormat(i18n.language, { maximumFractionDigits: digits, useGrouping: false }).format(n);

/** "412 g", "12.4 kg"; "≈" in front of an estimate. */
export function weightText(grams: number, known = false): string {
  const text = grams < 1000 ? `${number(grams, 0)} g` : `${number(grams / 1000, 1)} kg`;
  return known || !grams ? text : `≈ ${text}`;
}

export const cmText = (mm: number) => `${number(mm / 10, 1)} cm`;
export const percentText = (share: number) => `${number(share * 100, 0)}%`;

const CODES = ["network", "busy", "unavailable", "notFound", "badIsbn", "badImage", "tooLarge", "badAddress", "notABackup", "noTitle", "badSize", "noCamera", "noText"] as const;

/** An error of the back end, in the user's language when it is one of its codes. */
export function errorText(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e);
  const code = CODES.find((c) => c === text);
  return code ? i18n.t(`errors.${code}`) : text;
}
