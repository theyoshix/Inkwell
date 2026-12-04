/**
 * Moving around the canvas from the keyboard, the way games do: hold W A S D
 * (or the arrow keys) to glide, Q and E to zoom out and in, Shift to do
 * either faster. Keys are read by position (`KeyboardEvent.code`), so they sit in the
 * same place on any layout (Z Q S D on AZERTY). Pure: the canvas feeds it what
 * is held and how much time passed, and moves the view by what comes back.
 */

/** Which way each movement key moves the view's content (the camera goes the other way). */
const MOVE: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1],
  KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [1, 0], ArrowLeft: [1, 0],
  KeyD: [-1, 0], ArrowRight: [-1, 0],
}
/** Zoom keys: out and in. */
const ZOOM: Record<string, number> = { KeyQ: -1, KeyE: 1 }

/** Screen pixels a second at full speed. */
export const PAN_SPEED = 900
/** Shift multiplies the speed by this. */
export const FAST = 2.5
/** Zoom changes by this factor each second a zoom key is held. */
export const ZOOM_RATE = 1.8
/** Seconds to reach full speed after a key goes down, so a tap nudges and a hold glides. */
export const RAMP = 0.18

/** Whether a key (by `code`) moves or zooms the camera. */
export function isCameraKey(code: string): boolean {
  return code in MOVE || code in ZOOM
}

/** Arrow keys (they also move focus and selections elsewhere, so they're held back in more places than WASD). */
export function isArrowKey(code: string): boolean {
  return code.startsWith('Arrow')
}

/**
 * How far to move and zoom for one frame.
 * @param held - Camera keys held down, by `code`.
 * @param seconds - Time since the last frame.
 * @param fast - Shift is down: moving and zooming go faster.
 * @param heldFor - Seconds since the first of these keys went down (for the ramp).
 * @returns The content's shift in screen pixels, and a factor to zoom by (1 = no zoom).
 */
export function cameraStep(held: ReadonlySet<string>, seconds: number, fast: boolean, heldFor: number): { dx: number; dy: number; zoomBy: number } {
  let x = 0
  let y = 0
  let z = 0
  for (const code of held) {
    const m = MOVE[code]
    if (m) {
      x += m[0]
      y += m[1]
    }
    z += ZOOM[code] ?? 0
  }
  x = Math.sign(x)
  y = Math.sign(y)
  // Diagonals go no faster than straight lines.
  const length = Math.hypot(x, y) || 1
  const ramp = 0.35 + 0.65 * Math.min(1, heldFor / RAMP)
  const speed = PAN_SPEED * (fast ? FAST : 1) * ramp * seconds
  // Shift speeds zooming up too.
  return { dx: (x / length) * speed, dy: (y / length) * speed, zoomBy: ZOOM_RATE ** (Math.sign(z) * seconds * (fast ? FAST : 1)) }
}
