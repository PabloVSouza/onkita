import { inTauri } from "@/lib/platform";

/** The camera, seen through the page: nothing else is drawn over it (index.css, `data-scanning`). */
async function camera(): Promise<{ read: () => Promise<string>; stop: () => Promise<void> }> {
  if (!inTauri) {
    // the browser preview "reads" a book after a while
    let stop = () => {};
    const read = () =>
      new Promise<string>((done, fail) => {
        const timer = setTimeout(() => done("9780930289232"), 3000);
        stop = () => {
          clearTimeout(timer);
          fail(new Error("cancelled"));
        };
      });
    return { read, stop: async () => stop() };
  }
  const scanner = await import("@tauri-apps/plugin-barcode-scanner");
  let allowed = await scanner.checkPermissions();
  if (allowed !== "granted") allowed = await scanner.requestPermissions();
  if (allowed !== "granted") throw new Error("noCamera");
  return {
    // windowed: the camera goes under the page. Over it, the plugin has no way to close it.
    read: async () => (await scanner.scan({ windowed: true, formats: [scanner.Format.EAN13] })).content,
    stop: scanner.cancel,
  };
}

/** Reads a book's barcode with the camera (Android); null when it is closed first. The camera is
 *  an entry of the browser's history, so going back (the button on screen too) closes it. */
export async function scanBarcode(onOpen: () => void): Promise<string | null> {
  const { read, stop } = await camera();
  let closed = false;
  const close = () => {
    closed = true;
    void stop();
  };
  history.pushState(history.state, "");
  addEventListener("popstate", close, { once: true });
  document.documentElement.dataset.scanning = "";
  onOpen();
  try {
    const code = await read();
    return closed ? null : code;
  } catch (e) {
    if (closed) return null;
    throw e;
  } finally {
    delete document.documentElement.dataset.scanning;
    if (!closed) {
      removeEventListener("popstate", close);
      await new Promise((back) => {
        addEventListener("popstate", back, { once: true });
        history.back();
      });
    }
  }
}
