//! The window comes back as it was left: its size, its place, and whether it
//! was maximized (`window.json` in the app config folder). It's fitted to the
//! screens there are now, and shown only once it's in place, so it doesn't
//! jump there from the default size.
//!
//! Tauri's window-state plugin isn't used: it forgets where a maximized window
//! goes back to once it has been minimized, and that one closed while minimized
//! was maximized.

use std::{fs, path::PathBuf, sync::Mutex};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, Runtime, WebviewWindow, WindowEvent};

/// How the window is when it's neither maximized nor minimized, and whether it's maximized.
#[derive(Clone, Copy, Debug, Deserialize, Serialize)]
struct Place {
  x: i32,
  y: i32,
  /// Its inner size: what `set_size` takes.
  w: u32,
  h: u32,
  maximized: bool,
}

/// The window's place as last seen; none until it has been anywhere.
struct Kept(Mutex<Option<Place>>);

/// How much of the title bar has to be on a screen to drag the window by, in pixels.
const GRIP: i64 = 160;
/// Windows counts an invisible border into the window; being this far off a screen's edge is still on it.
const SLACK: i64 = 16;

#[derive(Clone, Copy, Debug, PartialEq)]
struct Area {
  x: i64,
  y: i64,
  w: i64,
  h: i64,
}

impl Area {
  /// How much of another area is in this one: width and height.
  fn overlap(&self, o: &Area) -> (i64, i64) {
    let span = |a: i64, al: i64, b: i64, bl: i64| ((a + al).min(b + bl) - a.max(b)).max(0);
    (span(self.x, self.w, o.x, o.w), span(self.y, self.h, o.y, o.h))
  }
}

/// Where a window should go instead, if the screens there are now can't show it
/// properly: its title bar is out of reach, or it's too big for them (it was on
/// a bigger one). A window across two screens, or partly off one, was put there.
fn fit(window: Area, screens: &[Area]) -> Option<Area> {
  let covered = |s: &Area| {
    let (w, h) = s.overlap(&window);
    w * h
  };
  let screen = screens.iter().max_by_key(|s| covered(s))?;
  let title = Area { h: 2 * SLACK, ..window };
  let reachable = screens.iter().any(|s| {
    let (w, h) = s.overlap(&title);
    w >= GRIP && h >= SLACK
  });
  let too_big = window.w > screen.w + 2 * SLACK || window.h > screen.h + 2 * SLACK;
  let shown: i64 = screens.iter().map(covered).sum();
  if reachable && !(too_big && shown * 10 < window.w * window.h * 9) {
    return None;
  }
  let (w, h) = (window.w.min(screen.w), window.h.min(screen.h));
  Some(Area { x: window.x.clamp(screen.x, screen.x + screen.w - w), y: window.y.clamp(screen.y, screen.y + screen.h - h), w, h })
}

/// Whether the window is maximized. On Windows, asked of the system: Tauri only
/// hears of it after the window has moved, and would take the screen's corner
/// for the place it was put.
fn is_maximized<R: Runtime>(window: &WebviewWindow<R>) -> tauri::Result<bool> {
  #[cfg(windows)]
  {
    use windows::Win32::{Foundation::HWND, UI::WindowsAndMessaging::IsZoomed};
    let handle = window.hwnd()?.0;
    // Safe: only reads the state of our own window.
    Ok(unsafe { IsZoomed(HWND(handle)) }.as_bool())
  }
  #[cfg(not(windows))]
  window.is_maximized()
}

/// Take note of where the window is. Maximized, it keeps the place it goes back
/// to; minimized, everything stays as it was before.
fn note<R: Runtime>(window: &WebviewWindow<R>) -> tauri::Result<()> {
  if window.is_minimized()? {
    return Ok(());
  }
  let kept = window.state::<Kept>();
  if is_maximized(window)? {
    if let Some(place) = kept.0.lock().unwrap().as_mut() {
      place.maximized = true;
    }
    return Ok(());
  }
  let (at, size) = (window.outer_position()?, window.inner_size()?);
  if size.width > 0 && size.height > 0 {
    *kept.0.lock().unwrap() = Some(Place { x: at.x, y: at.y, w: size.width, h: size.height, maximized: false });
  }
  Ok(())
}

fn file<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
  Some(app.path().app_config_dir().ok()?.join("window.json"))
}

fn load<R: Runtime>(app: &AppHandle<R>) -> Option<Place> {
  serde_json::from_slice(&fs::read(file(app)?).ok()?).ok()
}

/// Save the window's place for next time.
pub fn save<R: Runtime>(app: &AppHandle<R>) {
  let Some(place) = app.try_state::<Kept>().and_then(|kept| *kept.0.lock().unwrap()) else { return };
  let Some(path) = file(app) else { return };
  let written = path.parent().map_or(Ok(()), fs::create_dir_all).and_then(|()| fs::write(&path, serde_json::to_vec(&place)?));
  if let Err(e) = written {
    log::warn!("couldn't save the window's place: {e}");
  }
}

/// Put the window where it was left, fitted to the screens there are now.
fn restore<R: Runtime>(window: &WebviewWindow<R>, left: Option<Place>) -> tauri::Result<()> {
  let area = match left {
    Some(p) => Area { x: p.x.into(), y: p.y.into(), w: p.w.into(), h: p.h.into() },
    // The first time: the default size may be too big. (Only Windows can measure a window it hasn't shown yet.)
    None if cfg!(windows) => {
      let (at, size) = (window.outer_position()?, window.outer_size()?);
      Area { x: at.x.into(), y: at.y.into(), w: size.width.into(), h: size.height.into() }
    }
    None => return Ok(()),
  };
  let screens: Vec<Area> = window
    .available_monitors()?
    .iter()
    .map(|m| m.work_area())
    .map(|a| Area { x: a.position.x.into(), y: a.position.y.into(), w: a.size.width.into(), h: a.size.height.into() })
    .collect();
  if let Some(to) = fit(area, &screens).or(left.map(|_| area)) {
    window.set_position(PhysicalPosition::new(to.x as i32, to.y as i32))?;
    window.set_size(PhysicalSize::new(to.w as u32, to.h as u32))?;
  }
  // Where it is before it's maximized, in case it isn't moved first. (Elsewhere that's heard once it shows.)
  if cfg!(windows) {
    note(window)?;
  }
  if left.is_some_and(|p| p.maximized) {
    window.maximize()?;
  }
  Ok(())
}

/// Show the main window where it was left, and keep track of it from then on.
/// Its place is saved when Inkwell closes, and whenever it's left for another
/// program: installing an update, or a crash, ends it without warning.
pub fn open<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
  let Some(window) = app.get_webview_window("main") else { return Ok(()) };
  let left = load(app);
  app.manage(Kept(Mutex::new(left)));
  let main = window.clone();
  window.on_window_event(move |event| match event {
    WindowEvent::Moved(_) | WindowEvent::Resized(_) => {
      let _ = note(&main);
    }
    WindowEvent::Focused(false) | WindowEvent::CloseRequested { .. } => save(main.app_handle()),
    _ => {}
  });
  if let Err(e) = restore(&window, left) {
    log::warn!("couldn't put the window where it was left: {e}");
  }
  window.show()?;
  window.set_focus()?;
  Ok(())
}

#[cfg(test)]
mod tests {
  use super::*;

  const LAPTOP: Area = Area { x: 0, y: 0, w: 1536, h: 824 };
  const BESIDE: Area = Area { x: 1536, y: 0, w: 2560, h: 1400 };
  const fn at(x: i64, y: i64, w: i64, h: i64) -> Area {
    Area { x, y, w, h }
  }

  #[test]
  fn leaves_a_window_where_it_was_put() {
    assert_eq!(fit(at(100, 50, 1200, 700), &[LAPTOP]), None);
    // Snapped to the edge, border and all; hanging off the side; across two screens.
    assert_eq!(fit(at(-8, 0, 1552, 832), &[LAPTOP]), None);
    assert_eq!(fit(at(900, 100, 1200, 700), &[LAPTOP]), None);
    assert_eq!(fit(at(400, 0, 3000, 820), &[LAPTOP, BESIDE]), None);
  }

  #[test]
  fn brings_back_a_window_left_on_a_screen_that_is_gone() {
    assert_eq!(fit(at(2000, 100, 1200, 700), &[LAPTOP]), Some(at(336, 100, 1200, 700)));
    // Its title bar above the top.
    assert_eq!(fit(at(100, -300, 1200, 700), &[LAPTOP]), Some(at(100, 0, 1200, 700)));
  }

  #[test]
  fn shrinks_a_window_from_a_bigger_screen() {
    assert_eq!(fit(at(0, 0, 2400, 1300), &[LAPTOP]), Some(LAPTOP));
  }
}
