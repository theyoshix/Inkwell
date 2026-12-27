import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { formatColor, hsvToRgb, parseColor, rgbToHsv, type Hsva } from '@/lib/color/color'
import './color.css'

interface ColorFieldProps {
  label: string
  /** A CSS color; anything else (a gradient, say) shows as is until a color is picked. */
  value: string
  onChange: (value: string) => void
  /** Offer alpha (most skin colors may be see-through). Default true. */
  alpha?: boolean
  /** Show the picker straight away, where picking is all there is to do. */
  startOpen?: boolean
}

// The picker's own paint is the color being picked, not the skin's, so it's set here.
const HUES = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((h) => formatColor(hsvToRgb({ h, s: 1, v: 1, a: 1 }))).join(', ')})`
const SV_OVERLAY = 'linear-gradient(0deg, #000, transparent), linear-gradient(90deg, #fff, transparent)'

const START: Hsva = { h: 0, s: 0, v: 1, a: 1 }

/**
 * A color: a swatch and its value as text, and under them, when open, a
 * themed picker (saturation and brightness square, hue, transparency).
 * Replaces the native color input, which opens an unthemed system window.
 */
export function ColorField({ label, value, onChange, alpha = true, startOpen = false }: ColorFieldProps) {
  const [open, setOpen] = useState(startOpen)
  const [text, setText] = useState(value)
  // The picker keeps its own hue, so it doesn't jump when a color turns grey or black.
  const [picked, setPicked] = useState<{ from: string; hsv: Hsva }>(() => ({ from: value, hsv: fromValue(value) }))
  let hsv = picked.hsv
  if (picked.from !== value) {
    hsv = fromValue(value, picked.hsv.h)
    setPicked({ from: value, hsv })
    setText(value)
  }
  const readable = parseColor(text) !== null

  const pick = (next: Hsva) => {
    const out = formatColor(hsvToRgb(alpha ? next : { ...next, a: 1 }))
    setPicked({ from: out, hsv: next })
    setText(out)
    onChange(out)
  }
  const commitText = () => {
    const c = parseColor(text)
    if (c && text.trim() !== value) onChange(text.trim())
    else if (!c) setText(value)
  }

  return (
    <div className={open ? 'color-field color-field--open' : 'color-field'}>
      <div className="color-field-row">
        <button type="button" className="color-swatch" aria-expanded={open} aria-label={`${label}: ${value}. ${open ? 'Close' : 'Open'} the color picker`} onClick={() => setOpen(!open)}>
          <span style={{ background: value }} />
        </button>
        <span className="color-field-label">{label}</span>
        <input
          className={readable ? 'color-field-text' : 'color-field-text color-field-text--bad'}
          value={text}
          spellCheck={false}
          aria-label={`${label} value`}
          aria-invalid={!readable}
          onChange={(e) => setText(e.target.value)}
          onBlur={commitText}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commitText())}
        />
      </div>
      {open && (
        <div className="color-picker">
          <Area2D hsv={hsv} onPick={pick} />
          <Bar label="Hue" value={hsv.h / 360} text={`${Math.round(hsv.h)}°`} background={HUES} onPick={(f) => pick({ ...hsv, h: f * 360 })} />
          {alpha && (
            <Bar
              label="Opacity"
              value={hsv.a}
              text={`${Math.round(hsv.a * 100)}%`}
              background={`linear-gradient(90deg, transparent, ${formatColor(hsvToRgb({ ...hsv, a: 1 }))})`}
              checkered
              onPick={(f) => pick({ ...hsv, a: Math.round(f * 100) / 100 })}
            />
          )}
        </div>
      )}
    </div>
  )
}

function fromValue(value: string, keepHue?: number): Hsva {
  const c = parseColor(value)
  if (!c) return keepHue === undefined ? START : { ...START, h: keepHue }
  const hsv = rgbToHsv(c)
  return hsv.s === 0 && keepHue !== undefined ? { ...hsv, h: keepHue } : hsv
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** Follow a drag over an element, reporting where it is as fractions (0..1) of its size. */
function useDrag(onMove: (fx: number, fy: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const at = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    onMove(clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height))
  }
  return {
    ref,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.focus()
      at(e)
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e)
    },
  }
}

/** Saturation (across) and brightness (up). Arrow keys move by 1%, with Shift by 10%. */
function Area2D({ hsv, onPick }: { hsv: Hsva; onPick: (hsv: Hsva) => void }) {
  const drag = useDrag((fx, fy) => onPick({ ...hsv, s: fx, v: 1 - fy }))
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    onPick({ ...hsv, s: clamp01(hsv.s + m[0]), v: clamp01(hsv.v + m[1]) })
  }
  const style: CSSProperties = { background: `${SV_OVERLAY}, ${formatColor(hsvToRgb({ h: hsv.h, s: 1, v: 1, a: 1 }))}` }
  return (
    <div
      {...drag}
      className="color-area"
      style={style}
      role="slider"
      tabIndex={0}
      aria-label="Saturation and brightness"
      aria-valuenow={Math.round(hsv.s * 100)}
      aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
      onKeyDown={onKeyDown}
    >
      <span className="color-thumb" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
    </div>
  )
}

/** A one-way slider over a painted track. */
function Bar({ label, value, text, background, checkered, onPick }: { label: string; value: number; text: string; background: string; checkered?: boolean; onPick: (f: number) => void }) {
  const drag = useDrag((fx) => onPick(fx))
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'Home' ? -1 : e.key === 'End' ? 1 : 0
    if (!d) return
    e.preventDefault()
    onPick(clamp01(value + d))
  }
  return (
    <div
      {...drag}
      className={checkered ? 'color-bar color-checkered' : 'color-bar'}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={text}
      onKeyDown={onKeyDown}
    >
      <span className="color-bar-paint" style={{ background }} />
      <span className="color-thumb color-thumb--bar" style={{ left: `${value * 100}%` }} />
    </div>
  )
}
