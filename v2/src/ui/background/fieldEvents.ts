/**
 * A tiny event channel into the background field, so features can make it
 * react without importing it (or knowing whether it's even running).
 *
 * @example emitFieldEvent({ kind: 'pulse', from: 'lunaris' })
 */

/** Something for the field to show. `from` picks the origin: a panel, or a screen point. */
export type FieldEvent =
  /** A straight wave front sweeping out from the origin. */
  | { kind: 'pulse'; from: FieldOrigin }
  /** An expanding ring. `strength` 0..1 (default 0.35). */
  | { kind: 'ripple'; from: FieldOrigin; strength?: number }
  /** A hot flash (ember-colored ring). */
  | { kind: 'heat'; from: FieldOrigin }

/** Where an event starts: Lunaris's avatar, or a point in CSS px. */
export type FieldOrigin = 'lunaris' | { x: number; y: number }

type Listener = (e: FieldEvent) => void
const listeners = new Set<Listener>()

/** Send an event to the field. Does nothing if no field is running. */
export function emitFieldEvent(e: FieldEvent) {
  for (const fn of listeners) fn(e)
}

/**
 * Listen for field events (the background layer does).
 * @returns a function that stops listening.
 */
export function onFieldEvent(fn: Listener): () => void {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
