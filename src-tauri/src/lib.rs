// Inkwell's native shell. Keep this thin: project I/O, dialogs and HTTP go
// through official plugins so almost all app logic lives in TypeScript.
// Folders the writer opened stay allowed across restarts (persisted-scope).
// Updates come through the updater plugin, from GitHub Releases.
// The only custom commands are for secrets (OS keychain), in secrets.rs,
// reading memory and graphics cards for model suggestions, in system.rs, and
// Inkwell's own file browser (listing folders and drives, marking projects,
// granting what the writer chose), in folders.rs.
mod folders;
mod grants;
mod keyed;
mod secrets;
mod system;
mod window;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(keyed::Stopped::default())
    .plugin(tauri_plugin_fs::init())
    // Before persisted-scope: drops forgotten folders from its saved scope (grants.rs).
    .plugin(grants::init())
    // After fs: keeps the folders the writer chose (Open, New project) allowed
    // across restarts, so the welcome screen can reopen recent projects.
    .plugin(tauri_plugin_persisted_scope::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_http::init())
    // Clipboard read/write from Rust: avoids WebView2's clipboard permission prompt.
    .plugin(tauri_plugin_clipboard_manager::init())
    // Research links open in the system browser (http and https only, see capabilities).
    .plugin(tauri_plugin_opener::init())
    // Updates: the front end asks for a check, and installs only when the writer
    // says so (features/updates). Every update must carry the updater key's signature.
    .plugin(tauri_plugin_updater::Builder::new().build())
    // Restart after an update has installed.
    .plugin(tauri_plugin_process::init())
    .invoke_handler(tauri::generate_handler![
      secrets::secret_get,
      secrets::secret_exists,
      secrets::secret_set,
      secrets::secret_delete,
      system::system_info,
      folders::allow_path,
      folders::make_folder,
      folders::list_folder,
      folders::list_drives,
      folders::peek_project_file,
      grants::list_grants,
      grants::forget_grants,
      keyed::keyed_fetch,
      keyed::keyed_fetch_stop,
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      window::open(app.handle())?;
      Ok(())
    })
    .build(tauri::generate_context!())
    .expect("error while running Inkwell")
    .run(|app, event| {
      if let tauri::RunEvent::Exit = event {
        window::save(app);
      }
    });
}
