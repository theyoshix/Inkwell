import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { effectiveEffects, usePrefsStore, type EffectsLevel } from '../prefs/prefsStore'
import { useThemeStore } from '../theme/themeStore'
import { caretPoint, isTypingKey, LUNARIS_PANEL, panelIndexOf, readPanels } from './fieldInputs'
import { onFieldEvent, type FieldOrigin } from './fieldEvents'
import { useCanvasViewStore } from '../sky/canvasView'
import { useSkyStore } from '../sky/sky'
import type { SkinBackground } from '../theme/themes'
import type { FieldRenderer } from './field'
import { createHexfield } from './hexfield/renderer'
import { readFieldColors } from './hexfield/params'
import { createMoonfield } from './moonfield/renderer'
import { createInkfield, createOrrery, createRainfield, createStreetrain, createSunfield, createTracefield, createWindowrain } from './fields/fields'
import './background.css'

/** The renderer for each kind of skin background. */
const RENDERERS: Record<SkinBackground['kind'], (canvas: HTMLCanvasElement) => FieldRenderer | null> = {
  hexfield: createHexfield,
  moonfield: createMoonfield,
  tracefield: createTracefield,
  inkfield: createInkfield,
  orrery: createOrrery,
  sunfield: createSunfield,
  rainfield: createRainfield,
  windowrain: createWindowrain,
  streetrain: createStreetrain,
}

const reducedMotionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
const subscribeReducedMotion = (fn: () => void) => {
  reducedMotionQuery?.addEventListener('change', fn)
  return () => reducedMotionQuery?.removeEventListener('change', fn)
}

/**
 * The skin's animated background, behind everything. Mounted once by the app
 * shell. Also marks <html data-effects="…"> so CSS (scanlines, the rail's
 * breathing) follows the same level.
 */
export function BackgroundLayer() {
  const theme = useThemeStore((s) => s.theme)
  const chosen = usePrefsStore((s) => s.effects)
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => reducedMotionQuery?.matches ?? false)
  const animateAnyway = usePrefsStore((s) => s.animateAnyway)
  const level = effectiveEffects(chosen, reducedMotion, animateAnyway)
  // Which skin's renderer failed (no WebGL2, shader error): that skin falls back to CSS.
  const [failedSkin, setFailedSkin] = useState<string | null>(null)
  const failed = failedSkin === theme.id
  const fail = useCallback(() => setFailedSkin(useThemeStore.getState().theme.id), [])

  useEffect(() => {
    document.documentElement.dataset.effects = failed ? 'off' : level
  }, [level, failed])

  const kind = theme.background?.kind
  if (!kind || level === 'off' || failed) return null
  // Keyed by skin: a canvas keeps the first context type it was given.
  return <FieldCanvas key={theme.id} kind={kind} level={level} onFail={fail} />
}

function FieldCanvas({ kind, level, onFail }: { kind: SkinBackground['kind']; level: Exclude<EffectsLevel, 'off'>; onFail: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fieldRef = useRef<FieldRenderer | null>(null)
  const theme = useThemeStore((s) => s.theme)
  const reactions = usePrefsStore((s) => s.lunarisReactions)

  // Create once; dispose on unmount.
  useEffect(() => {
    const field = canvasRef.current && RENDERERS[kind](canvasRef.current)
    if (!field) {
      onFail()
      return
    }
    fieldRef.current = field
    field.resize()
    return () => {
      field.dispose()
      fieldRef.current = null
    }
  }, [kind, onFail])

  // The sky (moon phase, today's stars) for renderers that show it.
  useEffect(() => {
    const apply = () => {
      const { phase, fill, arc, sun, light, limb, north } = useSkyStore.getState()
      fieldRef.current?.setSky?.({ phase, fill, arc, sun, light, limb, north })
    }
    apply()
    return useSkyStore.subscribe(apply)
  }, [])

  // Where the canvas is looking, for renderers with depth (parallax).
  useEffect(() => {
    const apply = () => {
      const { x, y, zoom } = useCanvasViewStore.getState()
      fieldRef.current?.setView?.(x, y, zoom)
    }
    apply()
    return useCanvasViewStore.subscribe(apply)
  }, [])

  // Colors follow the skin's tokens.
  useEffect(() => {
    fieldRef.current?.setColors(readFieldColors(getComputedStyle(document.documentElement)))
  }, [theme])

  // Level: look, and running or still.
  useEffect(() => {
    const field = fieldRef.current
    if (!field) return
    field.setLevel(level)
    if (level !== 'static' && document.visibilityState === 'visible') field.start()
  }, [level])

  // Panels and focus (cheap to read; layout changes rarely), size, pointer, typing, visibility.
  useEffect(() => {
    const field = fieldRef.current
    if (!field) return
    let last = ''
    const sync = () => {
      const panels = readPanels()
      const focused = panelIndexOf(document.activeElement)
      field.setPanels(panels, focused)
      // A still frame must be redrawn when panels move or focus changes.
      const key = JSON.stringify([panels, focused])
      if (level === 'static' && key !== last) field.redraw()
      last = key
    }
    sync()
    const timer = setInterval(sync, 150)
    const onResize = () => {
      sync()
      field.resize()
    }
    const onPointer = (e: PointerEvent) => field.setPointer(e.clientX, e.clientY)
    const onLeave = () => field.setPointer(null, 0)
    let lastFlare = 0
    const onKey = (e: KeyboardEvent) => {
      if (!isTypingKey(e) || !(e.target instanceof Element) || !e.target.closest('.ProseMirror')) return
      const now = performance.now()
      if (now - lastFlare < 100) return
      lastFlare = now
      // After the keystroke lands, the caret has moved: flare where it is now.
      requestAnimationFrame(() => {
        const p = caretPoint()
        if (p) field.typingFlare(p.x, p.y)
      })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') field.stop()
      else if (level !== 'static') field.start()
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [level])

  // Events from features (Lunaris's moods). Off in Static, or when the writer turned them off.
  useEffect(() => {
    if (level === 'static' || !reactions) return
    const origin = (from: FieldOrigin) => {
      if (from !== 'lunaris') return from
      const el = document.querySelector('.lunaris-avatar') ?? document.querySelector('.ai-panel')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    return onFieldEvent((e) => {
      const field = fieldRef.current
      const at = origin(e.from)
      if (!field || !at) return
      if (e.kind === 'pulse') {
        // From Lunaris, sweep toward the page (leftwards); elsewhere, any direction.
        const lunarisPanel = readPanels()[LUNARIS_PANEL]
        const angle = e.from === 'lunaris' && lunarisPanel ? Math.PI : Math.random() * Math.PI * 2
        field.syncPulse(lunarisPanel && e.from === 'lunaris' ? lunarisPanel.x : at.x, at.y, angle)
      } else if (e.kind === 'ripple') field.impact(at.x, at.y, e.strength ?? 0.35)
      else field.impact(at.x, at.y, 0.9)
    })
  }, [level, reactions])

  return <canvas ref={canvasRef} className="hexfield" aria-hidden />
}
