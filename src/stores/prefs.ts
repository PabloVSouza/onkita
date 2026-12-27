import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Prefs {
  /** "" = the system's */
  language: string;
  /** where the last book was added, offered for the next one */
  lastShelfId: string | null;
  /** offer beta versions too; null until chosen: only when one is installed */
  betas: boolean | null;
  /** the version whose notice was closed */
  dismissedUpdate: string;
}

/** Settings of this device. */
export const usePrefs = create<Prefs>()(persist((): Prefs => ({ language: "", lastShelfId: null, betas: null, dismissedUpdate: "" }), { name: "onkita.prefs" }));
