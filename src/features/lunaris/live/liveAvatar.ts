/**
 * Lunaris drawn live with her Vis Anima model (a test, off by default:
 * Settings → Companion). The stage in the companion window owns the one
 * `<vis-anima>` element; her portraits beside messages ask it for stills, so
 * they show the same face. Like every renderer, it only reads the mood from
 * avatarStore and never sets it.
 *
 * The model is `public/companion/lunaris.anima`, saved from Vis Anima Studio.
 */
import type { VisAnimaElement } from '@vis-anima/player'
import type { ViewOptions } from '@vis-anima/player/renderer'
import { create } from 'zustand'
import type { AvatarMood } from '../avatarStore'
import type { CompanionLook } from '../companion'

/** Where her model is served from (the app's `public/` folder). */
export const LIVE_MODEL_URL = `${import.meta.env.BASE_URL}companion/lunaris.anima`

/**
 * How the stage frames her: head to waist, ears in. Tuned for her current
 * model (pan is in its units, up being negative); retune if the model changes.
 */
export const STAGE_VIEW: ViewOptions = { zoom: 2.3, panX: 0, panY: -0.55 }

/** How the welcome screen frames her: the whole figure. */
export const WELCOME_VIEW: ViewOptions = { zoom: 1, panX: 0, panY: 0 }

/** Where the live model stands: loading, on screen, or failed (with why). */
export type LiveStatus = { kind: 'off' } | { kind: 'loading' } | { kind: 'ready' } | { kind: 'failed'; reason: string }

interface LiveState {
  /** The stage's element while it's on the page. */
  element: VisAnimaElement | null
  status: LiveStatus
}

/** The live model's element and status, for the stage and the portraits. */
export const useLiveAvatar = create<LiveState>()(() => ({ element: null, status: { kind: 'off' } }))

/** Whether to draw the companion live: the test is on and the companion wears Lunaris's look. */
export function liveWanted(enabled: boolean, look: CompanionLook): boolean {
  return enabled && look === 'lunaris'
}

let drawable: boolean | undefined

/**
 * Whether this webview can draw the model at all (it needs WebGL2). Asked once
 * per session, and the test context is released at once: a page gets only so
 * many live WebGL contexts, and past that the browser drops the oldest (which
 * was taking the player's portrait renderer with it, so her stills fell back
 * to the drawing).
 */
export function canDrawLive(): boolean {
  if (drawable === undefined) {
    try {
      const gl = typeof document !== 'undefined' ? document.createElement('canvas').getContext('webgl2') : null
      drawable = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      drawable = false
    }
  }
  return drawable
}

/**
 * The mood the live model shows. While the writer is typing to her and she
 * has nothing else going on, she listens: steadier, eyes on the writer, ears up.
 */
export function stageMood(mood: AvatarMood, writerTyping: boolean): AvatarMood {
  return mood === 'idle' && writerTyping ? 'listening' : mood
}

/** The error's message, for the stage's failure line. */
export function failureReason(e: unknown): string {
  const detail = e instanceof CustomEvent ? e.detail : e
  return detail instanceof Error ? detail.message : String(detail ?? 'unknown error')
}
