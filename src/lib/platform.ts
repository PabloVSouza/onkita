/** In the app; false in a plain browser (npm run dev). */
export const inTauri = "__TAURI_INTERNALS__" in window;
export const isAndroid = /android/i.test(navigator.userAgent);
/** Reading the text in a photo has no Windows or Linux part yet (src-tauri/src/ocr.rs). */
export const canReadPhotos = !inTauri || isAndroid || /mac/i.test(navigator.userAgent);
/** The title bar is drawn over the page there, so the page leaves room for its buttons. */
export const isMacApp = inTauri && /mac/i.test(navigator.userAgent) && !isAndroid;
