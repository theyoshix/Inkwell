//! The folders and files Inkwell may reach outside its own (Settings →
//! Writing → Folders Inkwell can open), and forgetting them.
//!
//! Every folder chosen in the file browser or a system dialog is added to the
//! fs scope, and the persisted-scope plugin keeps the scope across restarts,
//! so the list only grows. Tauri's scope can't take a grant back, so
//! forgetting works in two steps: the folder is forbidden at once (nothing can
//! reach it this session), and listed in `forget-folders.json`; at the next
//! start, before persisted-scope restores the scope, `apply_forgets` takes
//! both the grant and the forbid out of its saved file. Choosing that folder
//! again works from then on.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf, MAIN_SEPARATOR};
use tauri::{plugin::TauriPlugin, AppHandle, Manager, Runtime};
use tauri_plugin_fs::FsExt;

/// Paths to forget at the next start (one JSON array of strings).
const FORGET_FILE: &str = "forget-folders.json";
/// The persisted-scope plugin's saved scope (bincode, see its source).
const SCOPE_FILE: &str = ".persisted-scope";

/// One folder or file the scope allows.
#[derive(Serialize, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct Grant {
  pub path: String,
  pub folder: bool,
}

/// The persisted-scope plugin's file, field for field (bincode keeps the order).
#[derive(Serialize, Deserialize, Default)]
struct SavedScope {
  allowed_paths: Vec<String>,
  forbidden_patterns: Vec<String>,
}

/// A scope pattern as the path it was made from: glob escapes (`[*]`, `[?]`,
/// `[[]`, `[]]`) undone, Windows' `\\?\` prefix dropped, and whether it covers
/// a folder's contents (a trailing `*` or `**`).
fn pattern_path(pattern: &str) -> (String, bool) {
  let sep = MAIN_SEPARATOR;
  let (base, folder) = if let Some(b) = pattern.strip_suffix(&format!("{sep}**")) {
    (b, true)
  } else if let Some(b) = pattern.strip_suffix(&format!("{sep}*")) {
    (b, true)
  } else {
    (pattern, false)
  };
  let mut out = String::new();
  let chars: Vec<char> = base.chars().collect();
  let mut i = 0;
  while i < chars.len() {
    if chars[i] == '[' && i + 2 < chars.len() && chars[i + 2] == ']' && matches!(chars[i + 1], '[' | ']' | '*' | '?') {
      out.push(chars[i + 1]);
      i += 3;
    } else {
      out.push(chars[i]);
      i += 1;
    }
  }
  let out = out.strip_prefix(r"\\?\").map(str::to_string).unwrap_or(out);
  (out, folder)
}

/// Grants as the writer sees them: folders, and files not inside a listed folder.
fn grants_from(allowed: &[String], forbidden: &[String]) -> Vec<Grant> {
  let gone: Vec<String> = forbidden.iter().map(|p| pattern_path(p).0).collect();
  let mut folders: Vec<String> = Vec::new();
  let mut files: Vec<String> = Vec::new();
  for p in allowed {
    let (path, folder) = pattern_path(p);
    if gone.contains(&path) {
      continue;
    }
    if folder {
      if !folders.contains(&path) {
        folders.push(path);
      }
    } else if !files.contains(&path) {
      files.push(path);
    }
  }
  let inside = |f: &str| folders.iter().any(|d| Path::new(f).starts_with(d));
  let mut out: Vec<Grant> = folders.iter().map(|p| Grant { path: p.clone(), folder: true }).collect();
  out.extend(files.iter().filter(|f| !inside(f)).map(|p| Grant { path: p.clone(), folder: false }));
  out.sort();
  out
}

/// Whether a saved pattern belongs to one of the forgotten paths.
fn forgotten(pattern: &str, paths: &[String]) -> bool {
  let (path, _) = pattern_path(pattern);
  paths.iter().any(|p| &path == p)
}

/// Take the forgotten paths out of persisted-scope's file. Runs before that
/// plugin restores it (see `init`); does nothing when there's nothing to forget.
fn apply_forgets(data_dir: &Path) {
  let list = data_dir.join(FORGET_FILE);
  let Ok(text) = std::fs::read_to_string(&list) else { return };
  let paths: Vec<String> = serde_json::from_str(&text).unwrap_or_default();
  let scope_file = data_dir.join(SCOPE_FILE);
  if let Ok(bytes) = std::fs::read(&scope_file) {
    if let Ok(mut saved) = bincode::deserialize::<SavedScope>(&bytes) {
      saved.allowed_paths.retain(|p| !forgotten(p, &paths));
      saved.forbidden_patterns.retain(|p| !forgotten(p, &paths));
      if let Ok(bytes) = bincode::serialize(&saved) {
        if std::fs::write(&scope_file, bytes).is_err() {
          return; // try again next start
        }
      }
    }
  }
  let _ = std::fs::remove_file(list);
}

/// Registered before persisted-scope, so forgotten folders are gone before it restores the scope.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  tauri::plugin::Builder::new("forget-folders")
    .setup(|app, _| {
      if let Ok(dir) = app.path().app_data_dir() {
        apply_forgets(&dir);
      }
      Ok(())
    })
    .build()
}

/// The folders and files Inkwell may reach outside its own, for Settings.
#[tauri::command]
pub fn list_grants<R: Runtime>(app: AppHandle<R>) -> Vec<Grant> {
  let scope = app.fs_scope();
  let allowed: Vec<String> = scope.allowed_patterns().iter().map(|p| p.to_string()).collect();
  let forbidden: Vec<String> = scope.forbidden_patterns().iter().map(|p| p.to_string()).collect();
  grants_from(&allowed, &forbidden)
}

/// Forget folders or files: unreachable at once, and off the saved list at the next start.
#[tauri::command]
pub fn forget_grants<R: Runtime>(app: AppHandle<R>, grants: Vec<(String, bool)>) -> Result<(), String> {
  let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
  let list = dir.join(FORGET_FILE);
  let mut pending: Vec<String> = std::fs::read_to_string(&list).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or_default();
  let scope = app.fs_scope();
  for (path, folder) in &grants {
    let p = PathBuf::from(path);
    if *folder {
      scope.forbid_directory(&p, true).map_err(|e| e.to_string())?;
    } else {
      scope.forbid_file(&p).map_err(|e| e.to_string())?;
    }
    if !pending.contains(path) {
      pending.push(path.clone());
    }
  }
  std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  std::fs::write(&list, serde_json::to_string(&pending).map_err(|e| e.to_string())?).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn reads_patterns_back_as_paths() {
    let s = MAIN_SEPARATOR;
    assert_eq!(pattern_path(&format!("{s}books{s}My [[]draft[]]{s}**")), (format!("{s}books{s}My [draft]"), true));
    assert_eq!(pattern_path(&format!("{s}books{s}note[?].txt")), (format!("{s}books{s}note?.txt"), false));
  }

  #[test]
  fn lists_folders_and_loose_files_without_the_forgotten() {
    let s = MAIN_SEPARATOR;
    let a = format!("{s}books{s}A");
    let allowed = vec![a.clone(), format!("{a}{s}**"), format!("{a}{s}x.json"), format!("{s}tmp{s}y.dic"), format!("{s}old"), format!("{s}old{s}**")];
    let forbidden = vec![format!("{s}old"), format!("{s}old{s}**")];
    assert_eq!(
      grants_from(&allowed, &forbidden),
      vec![Grant { path: a, folder: true }, Grant { path: format!("{s}tmp{s}y.dic"), folder: false }]
    );
  }
}
