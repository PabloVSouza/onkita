/** Reads a book's barcode with the camera (Android). */
export async function scanBarcode(): Promise<string> {
  const scanner = await import("@tauri-apps/plugin-barcode-scanner");
  let allowed = await scanner.checkPermissions();
  if (allowed !== "granted") allowed = await scanner.requestPermissions();
  if (allowed !== "granted") throw new Error("noCamera");
  return (await scanner.scan({ windowed: false, formats: [scanner.Format.EAN13] })).content;
}
