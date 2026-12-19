/**
 * @module lib/platform/systemInfo
 *
 * What this computer has for running a model locally: total memory and its
 * graphics cards. In the desktop app it comes from the Rust command in
 * `src-tauri/src/system.rs`; in the browser preview, from what the browser
 * will say (memory rounded and capped, a card's name but not its
 * memory). Used only for suggesting models; never sent anywhere.
 */
import { isTauri } from './env'

/** A graphics card. */
export interface GpuInfo {
  name: string
  /** Its own memory in bytes; 0 for integrated graphics or when unknown. */
  vram: number
}

/** Memory and graphics cards, as far as they could be read. */
export interface SystemInfo {
  /** Total memory in bytes, or null if unknown. */
  memory: number | null
  /** True when `memory` is only a lower bound (the browser's rounded, capped figure). */
  memoryAtLeast: boolean
  gpus: GpuInfo[]
  /** False when graphics cards' own memory couldn't be read (the browser preview), so `vram` 0 means unknown. */
  vramKnown: boolean
}

/**
 * A graphics card's name from WebGL's renderer string, without the wrapping:
 * "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)"
 * becomes "NVIDIA GeForce RTX 4070". Software renderers (no real card) give ''.
 */
export function gpuName(renderer: string): string {
  if (!renderer || /basic render driver|swiftshader|llvmpipe|software/i.test(renderer)) return ''
  const angle = /^ANGLE \([^,]*,\s*(.+?)(?:\s*\(0x[0-9a-f]+\))?(?:\s+Direct3D.*|\s+OpenGL.*|\s+Metal.*)?(?:,[^,]*)?\)$/i.exec(renderer)
  return (angle ? angle[1] : renderer).trim()
}

/** The browser's own idea: rounded memory, and the graphics card WebGL names. */
function fromBrowser(): SystemInfo {
  const gb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const gpus: GpuInfo[] = []
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = gpuName(ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '')
    if (name) gpus.push({ name, vram: 0 })
    // Let the test context go now: the page only gets so many.
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    // no WebGL: no card name
  }
  return { memory: gb ? gb * 1024 ** 3 : null, memoryAtLeast: !!gb && gb >= 8, gpus, vramKnown: false }
}

/** Read memory and graphics cards. Never throws: unknowns come back as null or empty. */
export async function readSystemInfo(): Promise<SystemInfo> {
  if (!isTauri) return fromBrowser()
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    const info = await invoke<{ memory: number | null; gpus: GpuInfo[] }>('system_info')
    return { memory: info.memory, memoryAtLeast: false, gpus: info.gpus, vramKnown: true }
  } catch {
    return fromBrowser()
  }
}
