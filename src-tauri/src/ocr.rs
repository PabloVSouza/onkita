//! The text and book barcodes in a photo, read on the device: Vision on macOS, ML Kit on Android (`OcrPlugin.kt`).
//! The photo is sent nowhere. The interface makes it upright and smaller first
//! (`src/lib/photo.ts`) and decides what to search for (`src/lib/coverText.ts`).
use serde::{Deserialize, Serialize};
use tauri::AppHandle;

/// A line of text, or a barcode's digits (first, with no height). Its place and height are fractions of the photo's height.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Line {
    pub text: String,
    pub top: f64,
    pub height: f64,
}

#[cfg(target_os = "macos")]
pub async fn read(_app: &AppHandle, jpeg: Vec<u8>) -> Result<Vec<Line>, String> {
    tauri::async_runtime::spawn_blocking(move || vision(&jpeg)).await.map_err(|e| e.to_string())?
}

#[cfg(target_os = "macos")]
fn vision(jpeg: &[u8]) -> Result<Vec<Line>, String> {
    use objc2::{rc::autoreleasepool, AnyThread};
    use objc2_foundation::{ns_string, NSArray, NSData, NSDictionary};
    use objc2_vision::{VNBarcodeSymbologyEAN13, VNDetectBarcodesRequest, VNImageRequestHandler, VNRecognizeTextRequest, VNRequest, VNRequestTextRecognitionLevel};

    autoreleasepool(|_| {
        let request = VNRecognizeTextRequest::new();
        request.setRecognitionLevel(VNRequestTextRecognitionLevel::Accurate);
        request.setRecognitionLanguages(&NSArray::from_slice(&[ns_string!("pt-BR"), ns_string!("en-US"), ns_string!("es-ES")]));
        let barcodes = unsafe { VNDetectBarcodesRequest::new() };
        if let Some(ean13) = unsafe { VNBarcodeSymbologyEAN13 } {
            unsafe { barcodes.setSymbologies(&NSArray::from_slice(&[ean13])) };
        }
        let handler = VNImageRequestHandler::initWithData_options(VNImageRequestHandler::alloc(), &NSData::with_bytes(jpeg), &NSDictionary::new());
        let requests: &[&VNRequest] = &[&request, &barcodes];
        handler.performRequests_error(&NSArray::from_slice(requests)).map_err(|_| "badImage".to_string())?;
        let found = request.results().map(|r| r.to_vec()).unwrap_or_default();
        let codes = unsafe { barcodes.results() }.map(|r| r.to_vec()).unwrap_or_default();
        let codes = codes.iter().filter_map(|code| {
            let text = unsafe { code.payloadStringValue() }?.to_string();
            Some(Line { text, top: 0.0, height: 0.0 })
        });
        Ok(codes
            .chain(found.iter().filter_map(|line| {
                let text = line.topCandidates(1).firstObject()?.string().to_string();
                // Vision measures from the bottom
                let place = unsafe { line.boundingBox() };
                Some(Line { text, top: 1.0 - place.origin.y - place.size.height, height: place.size.height })
            }))
            .collect())
    })
}

#[cfg(target_os = "android")]
pub struct Reader(tauri::plugin::PluginHandle<tauri::Wry>);

#[cfg(target_os = "android")]
pub fn plugin() -> tauri::plugin::TauriPlugin<tauri::Wry> {
    use tauri::Manager;
    tauri::plugin::Builder::new("ocr")
        .setup(|app, api| {
            app.manage(Reader(api.register_android_plugin("dev.pablosouza.onkita", "OcrPlugin")?));
            Ok(())
        })
        .build()
}

#[cfg(target_os = "android")]
pub async fn read(app: &AppHandle, jpeg: Vec<u8>) -> Result<Vec<Line>, String> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    use tauri::Manager;
    #[derive(Deserialize)]
    struct Reply {
        lines: Vec<Line>,
    }
    let photo = serde_json::json!({ "data": STANDARD.encode(jpeg) });
    let reply: Reply = app.state::<Reader>().0.run_mobile_plugin_async("read", photo).await.map_err(|_| "badImage".to_string())?;
    Ok(reply.lines)
}

/// Focuses the barcode scanner's camera on a point of the page (0 to 1); whether it could.
#[cfg(target_os = "android")]
pub async fn focus(app: &AppHandle, x: f32, y: f32) -> Result<bool, String> {
    use tauri::Manager;
    #[derive(Deserialize)]
    struct Reply {
        focused: bool,
    }
    let point = serde_json::json!({ "x": x, "y": y });
    let reply: Reply = app.state::<Reader>().0.run_mobile_plugin_async("focus", point).await.map_err(|e| e.to_string())?;
    Ok(reply.focused)
}

#[cfg(not(target_os = "android"))]
pub async fn focus(_app: &AppHandle, _x: f32, _y: f32) -> Result<bool, String> {
    Ok(false)
}

/// Windows and Linux have no reader yet; the interface doesn't offer photos there.
#[cfg(not(any(target_os = "macos", target_os = "android")))]
pub async fn read(_app: &AppHandle, _jpeg: Vec<u8>) -> Result<Vec<Line>, String> {
    Err("noReader".into())
}

#[cfg(all(test, target_os = "macos"))]
mod tests {
    use super::*;

    #[test]
    fn reads_a_cover_from_top_to_bottom() {
        let lines = vision(include_bytes!("../tests/cover.jpg")).unwrap();
        let find = |text: &str| lines.iter().find(|l| l.text.contains(text)).unwrap_or_else(|| panic!("{text}: {lines:?}"));
        let (title, author) = (find("Coração"), find("Joana Prado"));
        assert!(title.height > author.height && title.top < author.top, "{lines:?}");
        assert!(find("978-85-457-0287-0").top > 0.5);
    }

    #[test]
    fn reads_a_barcode() {
        assert_eq!(vision(include_bytes!("../tests/barcode.jpg")).unwrap()[0].text, "9780930289232");
    }

    #[test]
    fn refuses_what_is_not_a_picture() {
        assert_eq!(vision(b"<html>").unwrap_err(), "badImage");
    }
}
