//! Requests that carry an API key, without the page ever holding the key.
//!
//! Keys live in the OS keychain under `api-key:<host>` (secrets.rs), and the
//! page can't read them back. A request whose headers carry the slot
//! `{{inkwell-api-key}}` comes here: the key saved for the request's own host
//! (and only that host) is put in its place, so even script that somehow ran
//! in the page couldn't send a key anywhere else. The response streams back
//! through a channel (src/lib/platform/http.ts turns it into a Response).

use futures_util::StreamExt;
use serde::Serialize;
use std::collections::HashSet;
use std::sync::Mutex;
use tauri::{ipc::Channel, State};

/// Where the key goes in a header value.
pub const KEY_SLOT: &str = "{{inkwell-api-key}}";

/// What the page hears about a keyed request, in order: its head, the body a piece at a time, then the end.
#[derive(Serialize, Clone)]
#[serde(tag = "kind", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum FetchEvent {
  Head { status: u16, status_text: String, headers: Vec<(String, String)> },
  Chunk { bytes: Vec<u8> },
  End,
  Error { message: String },
}

/// Requests the page has stopped (Stop in the chat), by id.
#[derive(Default)]
pub struct Stopped(Mutex<HashSet<u32>>);

/// The keychain name of the key for a URL's host: the same as the page's `apiKeySecretName`.
pub fn key_name_for(url: &str) -> Result<String, String> {
  let parsed = url::Url::parse(url).map_err(|e| e.to_string())?;
  if parsed.scheme() != "https" && !matches!(parsed.host_str(), Some("localhost") | Some("127.0.0.1")) {
    return Err("API keys are only sent over https (or to this computer).".into());
  }
  let host = parsed.host_str().ok_or("That address has no host.")?;
  let host = match parsed.port() {
    Some(port) => format!("{host}:{port}"),
    None => host.to_string(),
  };
  Ok(format!("api-key:{}", host.to_lowercase()))
}

/// Headers with the slot filled in by `key` (or the header left out when there's no key).
pub fn fill_headers(headers: Vec<(String, String)>, key: Option<&str>) -> Vec<(String, String)> {
  headers
    .into_iter()
    .filter_map(|(name, value)| {
      if !value.contains(KEY_SLOT) {
        return Some((name, value));
      }
      key.map(|k| (name, value.replace(KEY_SLOT, k)))
    })
    .collect()
}

/// Send a request with the key for its own host filled in, streaming the answer to `events`.
#[tauri::command]
pub async fn keyed_fetch(
  stopped: State<'_, Stopped>,
  id: u32,
  url: String,
  method: String,
  headers: Vec<(String, String)>,
  body: Option<String>,
  events: Channel<FetchEvent>,
) -> Result<(), String> {
  let key = crate::secrets::read(&key_name_for(&url)?)?;
  let headers = fill_headers(headers, key.as_deref());
  let client = reqwest::Client::new();
  let mut req = client.request(reqwest::Method::from_bytes(method.as_bytes()).map_err(|e| e.to_string())?, &url);
  for (name, value) in headers {
    req = req.header(name, value);
  }
  if let Some(body) = body {
    req = req.body(body);
  }
  let res = match req.send().await {
    Ok(res) => res,
    Err(e) => {
      let _ = events.send(FetchEvent::Error { message: e.to_string() });
      return Ok(());
    }
  };
  let head = FetchEvent::Head {
    status: res.status().as_u16(),
    status_text: res.status().canonical_reason().unwrap_or("").to_string(),
    headers: res.headers().iter().map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string())).collect(),
  };
  let _ = events.send(head);
  let mut stream = res.bytes_stream();
  while let Some(piece) = stream.next().await {
    if stopped.0.lock().unwrap().remove(&id) {
      return Ok(());
    }
    match piece {
      Ok(bytes) => {
        let _ = events.send(FetchEvent::Chunk { bytes: bytes.to_vec() });
      }
      Err(e) => {
        let _ = events.send(FetchEvent::Error { message: e.to_string() });
        return Ok(());
      }
    }
  }
  stopped.0.lock().unwrap().remove(&id);
  let _ = events.send(FetchEvent::End);
  Ok(())
}

/// Stop a keyed request (the page stopped reading).
#[tauri::command]
pub fn keyed_fetch_stop(stopped: State<'_, Stopped>, id: u32) {
  stopped.0.lock().unwrap().insert(id);
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn events_match_what_the_page_reads() {
    let head = FetchEvent::Head { status: 200, status_text: "OK".into(), headers: vec![] };
    assert_eq!(serde_json::to_string(&head).unwrap(), r#"{"kind":"head","status":200,"statusText":"OK","headers":[]}"#);
    assert_eq!(serde_json::to_string(&FetchEvent::End).unwrap(), r#"{"kind":"end"}"#);
  }

  #[test]
  fn names_the_key_after_the_request_host() {
    assert_eq!(key_name_for("https://API.Anthropic.com/v1/messages").unwrap(), "api-key:api.anthropic.com");
    assert_eq!(key_name_for("https://my.server:8443/v1").unwrap(), "api-key:my.server:8443");
    assert_eq!(key_name_for("http://localhost:1234/v1").unwrap(), "api-key:localhost:1234");
    assert!(key_name_for("http://example.com/v1").is_err());
  }

  #[test]
  fn fills_only_the_slot() {
    let h = vec![("Authorization".into(), format!("Bearer {KEY_SLOT}")), ("Content-Type".into(), "application/json".into())];
    assert_eq!(fill_headers(h.clone(), Some("sk-1"))[0].1, "Bearer sk-1");
    assert_eq!(fill_headers(h, None), vec![("Content-Type".to_string(), "application/json".to_string())]);
  }
}
