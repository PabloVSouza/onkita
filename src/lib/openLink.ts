import { inTauri } from "@/lib/platform";

/** Opens a website in the browser. */
export async function openLink(url: string) {
  if (inTauri) await (await import("@tauri-apps/plugin-opener")).openUrl(url);
  else window.open(url, "_blank", "noreferrer");
}
