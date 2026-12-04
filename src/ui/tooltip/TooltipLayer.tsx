import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './tooltip.css'

/**
 * Themed tooltips, app-wide, with no wrapper components:
 *
 *   <button data-tip="New chapter" data-tip-keys="Ctrl+N">+</button>
 *
 * One listener finds the nearest [data-tip] under the pointer or focus and
 * shows it after a short delay. Never use the native `title` attribute.
 */
const SHOW_DELAY_MS = 450
/** Moving between tipped elements quickly skips the delay. */
const WARM_MS = 300
const GAP = 8

interface Tip {
  text: string
  keys?: string
  anchor: DOMRect
}

function tipTarget(node: EventTarget | null): HTMLElement | null {
  return node instanceof Element ? node.closest<HTMLElement>('[data-tip]') : null
}

/** Renders the single active tooltip. Mounted once by UiLayers. */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let current: HTMLElement | null = null
    let lastHidden = 0

    const show = (el: HTMLElement) => {
      const text = el.dataset.tip
      if (!text) return
      setTip({ text, keys: el.dataset.tipKeys, anchor: el.getBoundingClientRect() })
    }
    const hide = () => {
      clearTimeout(timer)
      if (current) lastHidden = performance.now()
      current = null
      setTip(null)
    }
    const arm = (el: HTMLElement | null) => {
      if (el === current) return
      hide()
      if (!el) return
      current = el
      const warm = performance.now() - lastHidden < WARM_MS
      timer = setTimeout(() => current === el && show(el), warm ? 0 : SHOW_DELAY_MS)
    }

    const onOver = (e: PointerEvent) => arm(tipTarget(e.target))
    const onFocus = (e: FocusEvent) => {
      const el = e.target instanceof HTMLElement && e.target.matches(':focus-visible') ? tipTarget(e.target) : null
      arm(el)
    }
    document.addEventListener('pointerover', onOver)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('pointerdown', hide, true)
    document.addEventListener('keydown', hide, true)
    window.addEventListener('blur', hide)
    window.addEventListener('scroll', hide, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('pointerdown', hide, true)
      document.removeEventListener('keydown', hide, true)
      window.removeEventListener('blur', hide)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  // Prefer below the anchor, flip above if it would overflow; clamp to the viewport.
  useLayoutEffect(() => {
    if (!tip || !ref.current) return setPos(null)
    const { width, height } = ref.current.getBoundingClientRect()
    const a = tip.anchor
    const below = a.bottom + GAP + height <= window.innerHeight
    const top = below ? a.bottom + GAP : a.top - GAP - height
    const left = Math.min(Math.max(4, a.left + a.width / 2 - width / 2), window.innerWidth - width - 4)
    setPos({ left, top, below })
  }, [tip])

  if (!tip) return null
  return (
    <div
      ref={ref}
      role="tooltip"
      className={`tooltip ${pos ? 'tooltip--shown' : ''} ${pos?.below === false ? 'tooltip--above' : ''}`}
      style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}
    >
      <span>{tip.text}</span>
      {tip.keys && <kbd className="tooltip-keys">{tip.keys}</kbd>}
    </div>
  )
}
