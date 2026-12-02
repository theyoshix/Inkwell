//! What the computer has for running a model locally: total memory and the
//! graphics cards with their own memory. Used only to suggest models that will
//! run well (see `src/lib/platform/systemInfo.ts`); never sent anywhere.

use serde::Serialize;

/// A graphics card.
#[derive(Serialize)]
pub struct Gpu {
  pub name: String,
  /// Its own (dedicated) memory, in bytes. 0 for integrated graphics.
  pub vram: u64,
}

/// Memory and graphics cards. `memory` is `None` where it couldn't be read.
#[derive(Serialize)]
pub struct SystemInfo {
  pub memory: Option<u64>,
  pub gpus: Vec<Gpu>,
}

/// Read memory and graphics cards.
#[tauri::command]
pub fn system_info() -> SystemInfo {
  SystemInfo { memory: memory(), gpus: gpus() }
}

#[cfg(windows)]
fn memory() -> Option<u64> {
  use windows::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
  let mut status = MEMORYSTATUSEX { dwLength: std::mem::size_of::<MEMORYSTATUSEX>() as u32, ..Default::default() };
  unsafe { GlobalMemoryStatusEx(&mut status) }.ok()?;
  Some(status.ullTotalPhys)
}

#[cfg(windows)]
fn gpus() -> Vec<Gpu> {
  use windows::Win32::Graphics::Dxgi::{CreateDXGIFactory1, IDXGIFactory1, DXGI_ADAPTER_FLAG_SOFTWARE};
  let mut out = Vec::new();
  let Ok(factory) = (unsafe { CreateDXGIFactory1::<IDXGIFactory1>() }) else { return out };
  let mut i = 0;
  while let Ok(adapter) = unsafe { factory.EnumAdapters1(i) } {
    i += 1;
    let Ok(desc) = (unsafe { adapter.GetDesc1() }) else { continue };
    // Skip the software renderer (Microsoft Basic Render Driver).
    if desc.Flags & (DXGI_ADAPTER_FLAG_SOFTWARE.0 as u32) != 0 {
      continue;
    }
    let len = desc.Description.iter().position(|&c| c == 0).unwrap_or(desc.Description.len());
    out.push(Gpu { name: String::from_utf16_lossy(&desc.Description[..len]), vram: desc.DedicatedVideoMemory as u64 });
  }
  out
}

#[cfg(not(windows))]
fn memory() -> Option<u64> {
  None
}

#[cfg(not(windows))]
fn gpus() -> Vec<Gpu> {
  Vec::new()
}
