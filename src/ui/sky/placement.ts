/**
 * Where the moon sits on screen. Shared by the Moonfield shader, the moonlit
 * panel edges and the still moonglow, so all three agree.
 */

/** A rectangle in CSS pixels. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where the moon is on its arc (see `MoonArc` in astronomy.ts). */
export interface ArcPoint {
  progress: number
  altitude: number
}

/**
 * Where the moon sits, 14% of the workspace in radius (48 to 140 CSS px), or
 * of the screen without a workspace. (The writer preferred this size over a
 * smaller, tucked-in moon.)
 *
 * Without `arc`: the top-right corner, where the canvas shows the sky. With
 * it: on its daily arc across the box, rising at the left, at that same
 * height when highest, and sinking toward the middle of the box as it sets on
 * the right. Below the horizon it keeps going down (and the caller fades it).
 */
export function moonPlacement(workspace: Box | null, screen: { w: number; h: number }, arc?: ArcPoint): { x: number; y: number; r: number } {
  const box = workspace ?? { x: 0, y: 0, w: screen.w, h: screen.h }
  const r = Math.max(48, Math.min(140, Math.min(box.w, box.h) * 0.14))
  const top = box.y + r * 1.25
  if (!arc) return { x: box.x + box.w - r * 1.35, y: top, r }
  const left = box.x + r * 1.35
  const right = box.x + box.w - r * 1.35
  return { x: left + (right - left) * arc.progress, y: top + (1 - arc.altitude) * box.h * 0.4, r }
}
