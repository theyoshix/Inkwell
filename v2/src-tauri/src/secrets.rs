//! Secrets (API keys) in the operating system's credential store:
//! Windows Credential Manager, macOS Keychain, or the Secret Service on Linux.
//!
//! The frontend calls these as Tauri commands (see `src/lib/platform/secrets.ts`).
//! Secrets are never written to Inkwell's own files or to localStorage.

use keyring::{Entry, Error};

/// Every Inkwell secret is stored under this service name; `name` is the account.
const SERVICE: &str = "app.inkwell.desktop";

fn entry(name: &str) -> Result<Entry, String> {
    Entry::new(SERVICE, name).map_err(|e| e.to_string())
}

/// Read a secret. Returns `None` if it was never set.
#[tauri::command]
pub fn secret_get(name: String) -> Result<Option<String>, String> {
    match entry(&name)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

/// Create or replace a secret.
#[tauri::command]
pub fn secret_set(name: String, value: String) -> Result<(), String> {
    entry(&name)?.set_password(&value).map_err(|e| e.to_string())
}

/// Remove a secret. Removing one that doesn't exist is not an error.
#[tauri::command]
pub fn secret_delete(name: String) -> Result<(), String> {
    match entry(&name)?.delete_credential() {
        Ok(()) | Err(Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}
