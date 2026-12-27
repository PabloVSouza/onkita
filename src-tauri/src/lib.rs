//! Onkita's back end: the collection (`store`), book data from public databases (`metadata`)
//! and covers (`covers`). Weights and thicknesses are estimated by the interface
//! (`src/lib/estimate.ts`): only what is known about a book is stored here.
mod commands;
mod covers;
mod http;
mod metadata;
mod model;
mod ocr;
mod store;
mod updates;

use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init());
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_barcode_scanner::init()).plugin(ocr::plugin());
    builder
        .setup(|app| {
            let folder = match std::env::var_os("ONKITA_DATA") {
                Some(folder) => folder.into(),
                None => app.path().app_data_dir()?,
            };
            std::fs::create_dir_all(&folder)?;
            app.manage(commands::Db(Mutex::new(store::Store::open(&folder.join("onkita.db"))?)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::load_state,
            commands::save_room,
            commands::delete_room,
            commands::save_furniture,
            commands::delete_furniture,
            commands::save_items,
            commands::delete_items,
            commands::move_items,
            commands::cover,
            commands::set_cover,
            commands::fetch_cover,
            commands::lookup_code,
            commands::search_books,
            commands::search_issues,
            commands::book_details,
            commands::read_text,
            commands::focus_camera,
            commands::export_backup,
            commands::import_backup,
            updates::check_update,
            updates::open_update,
        ])
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
