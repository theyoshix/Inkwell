//! Inkwell's own file browser (src/ui/files) in place of the OS dialogs.
//!
//! Browsing reaches every drive, but the web side never gets to read files
//! just by browsing. Listing a folder returns only names; marking project
//! folders reads only the three files that say what a project is. Files and
//! folders become readable and writable once the writer chooses them, as the
//! OS dialog does it: `allow_path` adds them to the fs scope (persisted-scope
//! keeps them across restarts). A grant can't take in a whole drive, the home
//! folder, the system's own folders, AppData (Inkwell's settings, and the
//! Startup folder, where a file would run at sign-in), or a program or script
//! file. These commands need no click to call, so they hold that line even if
//! something ever ran in the page that shouldn't (see docs/guides/security.md).

use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_fs::FsExt;

/// One thing in a folder.
#[derive(Serialize)]
pub struct Entry {
  pub name: String,
  pub is_folder: bool,
}

/// The files that say what a project folder is: all the browser's marks read.
const PROJECT_FILES: [&str; 3] = ["project.json", "series.json", "encryption.json"];
/// Files that run when opened: never granted, so nothing can be saved as one.
const RUNNABLE: [&str; 24] = [
  "exe", "com", "bat", "cmd", "ps1", "psm1", "psd1", "vbs", "vbe", "js", "jse", "wsf", "wsh", "hta", "msi", "msp", "scr", "lnk", "url",
  "reg", "dll", "cpl", "pif", "jar",
];
// (Linux and macOS: scripts there run from hidden files or by their mode, not
// by extension; hidden places are refused below, and `sh`/`desktop`/`command`
// are covered here too.)
const RUNNABLE_UNIX: [&str; 4] = ["sh", "desktop", "command", "appimage"];

/// More than any project.json has a reason to be.
const PEEK_LIMIT: u64 = 50 * 1024 * 1024;

fn canonical(path: &Path) -> Option<PathBuf> {
  path.canonicalize().ok()
}

/// `path` with `..` and links resolved. A path that doesn't exist yet (a file
/// about to be saved, a folder about to be made) is resolved by its parent.
fn resolve(path: &str) -> Result<PathBuf, String> {
  let path = Path::new(path);
  if !path.is_absolute() {
    return Err("Not a full path.".into());
  }
  match path.canonicalize() {
    Ok(p) => Ok(p),
    Err(_) => {
      let name = path.file_name().ok_or("Not a file or folder.")?;
      let parent = path.parent().ok_or("Not a file or folder.")?.canonicalize().map_err(|e| e.to_string())?;
      Ok(parent.join(name))
    }
  }
}

/// Folders no grant may reach into: the system's own, and AppData (Inkwell's
/// settings, other programs', and the Startup folder).
fn protected<R: Runtime>(app: &AppHandle<R>) -> Vec<PathBuf> {
  let mut out: Vec<PathBuf> = ["SystemRoot", "ProgramFiles", "ProgramFiles(x86)", "ProgramData"]
    .iter()
    .filter_map(|v| std::env::var_os(v))
    .filter_map(|p| canonical(Path::new(&p)))
    .collect();
  let paths = app.path();
  // Windows' AppData (the Startup folder is in it); macOS's Library (LaunchAgents).
  let app_data = paths.home_dir().map(|h| h.join("AppData"));
  let library = paths.home_dir().map(|h| h.join("Library"));
  for dir in [app_data, library, paths.data_dir(), paths.local_data_dir(), paths.config_dir(), paths.app_config_dir(), paths.app_data_dir(), paths.app_local_data_dir()]
    .into_iter()
    .flatten()
  {
    if let Some(dir) = canonical(&dir) {
      out.push(dir);
    }
  }
  out
}

/// Why `resolved` can't be granted (as a folder with everything in it, or as one file), or None.
fn refusal<R: Runtime>(app: &AppHandle<R>, resolved: &Path, folder: bool) -> Option<&'static str> {
  let guarded = protected(app);
  if guarded.iter().any(|p| resolved.starts_with(p)) {
    return Some("That's a system folder (or app settings). Choose somewhere else.");
  }
  // Forgotten in Settings this session (grants.rs): a grant now would be dropped at the next start.
  if app.fs_scope().is_forbidden(resolved) {
    return Some("Inkwell is forgetting that place (Settings → Writing). Restart Inkwell to choose it again.");
  }
  // Hidden files and folders: on Linux and macOS that's where shell startup
  // files and autostart entries live (~/.bashrc, ~/.config/autostart).
  let hidden = resolved.components().any(|c| matches!(c, std::path::Component::Normal(n) if n.to_string_lossy().starts_with('.')));
  if hidden {
    return Some("That's a hidden file or folder. Choose somewhere else.");
  }
  if !folder {
    let ext = resolved.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
    if RUNNABLE.contains(&ext.as_str()) || RUNNABLE_UNIX.contains(&ext.as_str()) {
      return Some("Inkwell doesn't open or save program and script files.");
    }
  }
  if folder {
    if resolved.parent().is_none() {
      return Some("That's a whole drive. Choose a folder on it.");
    }
    let home = app.path().home_dir().ok().and_then(|h| canonical(&h));
    if home.as_deref() == Some(resolved) || guarded.iter().any(|p| p.starts_with(resolved)) {
      return Some("That folder holds too much (your whole home folder, or system folders). Choose a folder inside it.");
    }
  }
  None
}

/// Let Inkwell read and write what the writer chose in the browser: a folder
/// and everything in it, or one file.
#[tauri::command]
pub fn allow_path<R: Runtime>(app: AppHandle<R>, path: String, folder: bool) -> Result<(), String> {
  let resolved = resolve(&path)?;
  if let Some(why) = refusal(&app, &resolved, folder) {
    return Err(why.into());
  }
  let scope = app.fs_scope();
  let done = if folder { scope.allow_directory(&path, true) } else { scope.allow_file(&path) };
  done.map_err(|e| e.to_string())
}

/// Make a new, empty folder (the browser's New folder).
#[tauri::command]
pub fn make_folder<R: Runtime>(app: AppHandle<R>, path: String) -> Result<(), String> {
  let resolved = resolve(&path)?;
  if let Some(why) = refusal(&app, &resolved, false) {
    return Err(why.into());
  }
  std::fs::create_dir(&resolved).map_err(|e| match e.kind() {
    std::io::ErrorKind::AlreadyExists => "There's already something with that name here.".to_string(),
    _ => e.to_string(),
  })
}

/// What's in a folder: names, and which are folders. Never what's in the files.
#[tauri::command]
pub fn list_folder(path: String) -> Result<Vec<Entry>, String> {
  let dir = resolve(&path)?;
  let mut out = Vec::new();
  for entry in std::fs::read_dir(&dir).map_err(|e| e.to_string())?.flatten() {
    let Some(name) = entry.file_name().to_str().map(str::to_owned) else { continue };
    // Follow links, so a linked folder lists as a folder.
    let is_folder = std::fs::metadata(entry.path()).map(|m| m.is_dir()).unwrap_or(false);
    out.push(Entry { name, is_folder });
  }
  Ok(out)
}

/// The drives there are (Windows: "C:\\", "D:\\" …; elsewhere "/").
#[tauri::command]
pub fn list_drives() -> Vec<String> {
  if cfg!(windows) {
    (b'A'..=b'Z').map(|c| format!("{}:\\", c as char)).filter(|d| Path::new(d).exists()).collect()
  } else {
    vec!["/".into()]
  }
}

/// The text of a project's own description file (project.json, series.json
/// or encryption.json; nothing else), for marking project folders. None when
/// it isn't there.
#[tauri::command]
pub fn peek_project_file(path: String) -> Result<Option<String>, String> {
  let resolved = resolve(&path)?;
  let name = resolved.file_name().and_then(|n| n.to_str()).unwrap_or("");
  if !PROJECT_FILES.contains(&name) {
    return Err("Only a project's own files can be read before choosing it.".into());
  }
  let Ok(meta) = std::fs::metadata(&resolved) else { return Ok(None) };
  if !meta.is_file() || meta.len() > PEEK_LIMIT {
    return Ok(None);
  }
  std::fs::read_to_string(&resolved).map(Some).map_err(|e| e.to_string())
}
