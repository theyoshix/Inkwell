/**
 * Moonlight on the panels: each main panel learns which way the moon is
 * (`--moon-angle`, a CSS gradient angle) and the root learns how bright it is
 * (`--moonlight`: tonight's real phase, dimmed while the moon is down), where
 * (`--moon-x`/`--moon-y`, on its daily arc; `--moon-r`, its radius) and how visible (`--moon-up`, 0..1),
 * plus the time of day's light (`--twilight`, `--daylight`, 0..1). The sun gets
 * the same (`--sun-x`, `--sun-y`, `--sun-r`, `--sun-up`, and `--sun-angle` per
 * panel) for Solaris.
 * Skins that want lit edges or a moonglow read those variables; others ignore
 * them. Runs whatever the background effects level, so it works with effects off.
 */
import { illumination, moonVisibility, startSkyClock, useSkyStore } from './sky'
import { moonPlacement, type Box } from './placement'

/** Panels that catch the light. */
const LIT_PANELS = '.binder, .search-panel, .research-panel, .cuttings-panel, .codex-panel, .workspace, .ai-panel, .inspector'

/**
 * The CSS `linear-gradient` angle that points from the middle of `panel`
 * toward `moon` (0deg = up, 90deg = right), so a gradient ending in a bright
 * color lights the panel's side that faces the moon.
 */
export function moonAngle(panel: Box, moon: { x: number; y: number }): number {
  const dx = moon.x - (panel.x + panel.w / 2)
  const dy = moon.y - (panel.y + panel.h / 2)
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI
  return Math.round((deg + 360) % 360)
}

/**
 * Edge light strength: a little even at new moon, most at full; while the
 * moon is below the horizon, a quarter of that (starlight), so the panels
 * never go flat.
 */
export function moonlightStrength(phase: number, visibility = 1): number {
  const v = Math.min(1, Math.max(0, visibility))
  return Math.round((0.35 + 0.65 * illumination(phase)) * (0.25 + 0.75 * v) * 100) / 100
}

function apply() {
  const root = document.documentElement
  const ws = document.querySelector('.workspace')?.getBoundingClientRect()
  const { phase, arc, sun: sunArc, light } = useSkyStore.getState()
  const box = ws && ws.width > 0 ? { x: ws.left, y: ws.top, w: ws.width, h: ws.height } : null
  const moon = moonPlacement(box, { w: innerWidth, h: innerHeight }, arc)
  const sun = moonPlacement(box, { w: innerWidth, h: innerHeight }, sunArc)
  const up = moonVisibility(arc.altitude)
  root.style.setProperty('--moon-x', `${Math.round(moon.x)}px`)
  root.style.setProperty('--moon-y', `${Math.round(moon.y)}px`)
  root.style.setProperty('--moon-r', `${Math.round(moon.r)}px`)
  root.style.setProperty('--moon-up', String(Math.round(up * 100) / 100))
  root.style.setProperty('--moonlight', String(moonlightStrength(phase, up)))
  root.style.setProperty('--twilight', String(light.twilight))
  root.style.setProperty('--daylight', String(light.day))
  root.style.setProperty('--sun-x', `${Math.round(sun.x)}px`)
  root.style.setProperty('--sun-y', `${Math.round(sun.y)}px`)
  root.style.setProperty('--sun-r', `${Math.round(sun.r)}px`)
  root.style.setProperty('--sun-up', String(Math.round(moonVisibility(sunArc.altitude) * 100) / 100))
  for (const el of document.querySelectorAll<HTMLElement>(LIT_PANELS)) {
    const r = el.getBoundingClientRect()
    if (r.width === 0) continue
    const panel = { x: r.left, y: r.top, w: r.width, h: r.height }
    const angle = `${moonAngle(panel, moon)}deg`
    if (el.style.getPropertyValue('--moon-angle') !== angle) el.style.setProperty('--moon-angle', angle)
    const sunAngle = `${moonAngle(panel, sun)}deg`
    if (el.style.getPropertyValue('--sun-angle') !== sunAngle) el.style.setProperty('--sun-angle', sunAngle)
  }
}

/**
 * Keep the sky's clock running and the moonlight variables current: now, on resize, when the sky changes,
 * and on a slow poll for panels that appear or move (cheap: a few rect reads).
 * @returns a function that stops it.
 */
export function startMoonlight(): () => void {
  const stopClock = startSkyClock()
  apply()
  const timer = setInterval(apply, 400)
  window.addEventListener('resize', apply)
  const unsubscribe = useSkyStore.subscribe(apply)
  return () => {
    clearInterval(timer)
    window.removeEventListener('resize', apply)
    unsubscribe()
    stopClock()
  }
}
