fn main() {
  // tauri_build doesn't watch the icons, so a changed one wouldn't reach the app.
  println!("cargo:rerun-if-changed=icons");
  tauri_build::build()
}
