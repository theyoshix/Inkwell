import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import facesSheet from '@/assets/brand/lunaris-faces.webp'
import pajamasSheet from '@/assets/brand/lunaris-pajamas.webp'
import { useAiStore } from '@/features/ai/aiStore'
import { onTyping } from '@/features/editor/typing'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { localDay } from '@/features/stats/stats'
import { openContextMenu, systemReducesMotion, usePrefsStore, type SmallLunarisFeet } from '@/ui'
import { asleep, live, look, newLife, POKE_GAP, rest, see, type Life, type Look } from './look'
import partsList from './pajamas.json'
import { byHerFeet, dotOf, feetOn, homeSpot, inWindow, liesAt, onStrip, PICTURE, placed, spotOf, type Strip } from './place'
import './smallLunaris.css'

/** Where a face from lunaris-faces.webp goes, and its size. */
const FACE = { x: 52, y: 24, wide: 92, high: 62 }
/** The canvas is wider than her usual picture, for her socks and for lying down (smallLunaris.css has it start 24 dots farther left). */
const WIDE = 184
/** Where each part is in the picture, its size, and where it goes: see scripts/lunaris/pajamas.py. */
const PARTS = partsList as unknown as Record<string, [number, number, number, number, number, number]>
const HEADS = ['head awake', 'head asleep', 'head happy', 'head flick']

const sheets = new Map<string, HTMLImageElement>()
/** A picture, loaded once. */
function sheet(src: string, ready: () => void): HTMLImageElement {
  let img = sheets.get(src)
  if (!img) {
    img = new Image()
    img.src = src
    sheets.set(src, img)
  }
  if (!img.complete) img.addEventListener('load', ready, { once: true })
  return img
}

/** Put her together, from the back to the front. */
function draw(canvas: HTMLCanvasElement, pajamas: HTMLImageElement, faces: HTMLImageElement, l: Look) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  pen.clearRect(0, 0, WIDE, PICTURE.high)
  const part = (name: string, down: number) => {
    const p = PARTS[name]
    if (p) pen.drawImage(pajamas, p[0], p[1], p[2], p[3], p[4], p[5] + down, p[2], p[3])
  }
  for (const name of l.parts) {
    const [n, lower] = name.replace('=', '').split('@')
    part(n, Number(lower ?? 0) - (name.startsWith('=') ? 0 : l.up))
  }
  if (l.head === null) return
  if (l.head < 4) part(HEADS[l.head], l.nod - l.up)
  else pen.drawImage(faces, 0, (l.head - 4) * FACE.high, FACE.wide, FACE.high, FACE.x, FACE.y + l.nod - l.up, FACE.wide, FACE.high)
}

const windowSize = () => ({ width: window.innerWidth, height: window.innerHeight, ratio: window.devicePixelRatio || 1 })

/** The word count's strip, if it's showing. */
function wordStrip(): Strip | null {
  const box = document.querySelector('.binder-foot')?.getBoundingClientRect()
  return box?.height ? { left: box.left, right: box.right, top: box.top } : null
}
/** Set on the page's root while she's on that strip, which makes room for her feet (smallLunaris.css). */
const ON_STRIP = 'data-small-lunaris-sits'

const FEET: { value: SmallLunarisFeet; label: string }[] = [
  { value: 'socks', label: 'Paw socks' },
  { value: 'bare', label: 'Bare feet' },
  { value: 'either', label: 'Up to her, day by day' },
]

/**
 * Small Lunaris in her pajamas, sitting on a little shelf with her feet
 * dangling (opt-in). She watches while you type, lies down to sleep when
 * nothing happens, and is delighted at the day's word goal. Click her and she
 * hugs her knees, carry her somewhere else, or right-click for her socks. She
 * gets her feet out of the way when the mouse comes near them. Only for companions who look like her.
 * @param props.chapters whether the chapters are showing: her usual place is on their word count.
 */
export function SmallLunaris({ chapters }: { chapters: boolean }) {
  const shown = usePrefsStore((s) => s.smallLunaris)
  const companion = useActiveCompanion()
  return shown && companion.look === 'lunaris' ? <Sitting name={companion.name} chapters={chapters} /> : null
}

function Sitting({ name, chapters }: { name: string; chapters: boolean }) {
  const { smallLunarisFeet: feet, smallLunarisSpot: spot, animateAnyway, railLabels } = usePrefsStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const life = useRef<Life>(newLife(0))
  const wake = useRef<() => void>(() => {})
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)
  const [dot, setDot] = useState(1)
  const [carried, setCarried] = useState(false)
  /** Where the picture's left is while she lies down, or null. */
  const [lies, setLies] = useState<number | null>(null)
  const atNow = useRef<{ left: number; top: number } | null>(null)
  const drag = useRef<{ x: number; y: number; from: { left: number; top: number }; now: { left: number; top: number }; moved: boolean } | null>(null)

  // Where she sits, again whenever the window or the rail changes.
  useLayoutEffect(() => {
    const place = () => {
      if (drag.current?.moved) return
      const win = windowSize()
      setDot(dotOf(win))
      const root = document.documentElement
      root.style.setProperty('--small-lunaris-dot', `${dotOf(win)}px`)
      root.toggleAttribute(ON_STRIP, !spot && !!wordStrip())
      const rail = document.querySelector('.rail')?.getBoundingClientRect().right ?? 0
      atNow.current = spot ? placed(spot, win) : homeSpot(wordStrip(), rail, win)
      setAt(atNow.current)
    }
    place()
    window.addEventListener('resize', place)
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    const rail = document.querySelector('.rail')
    if (rail) watch?.observe(rail)
    const strip = document.querySelector('.binder-foot')
    if (strip) watch?.observe(strip)
    return () => {
      window.removeEventListener('resize', place)
      watch?.disconnect()
      document.documentElement.removeAttribute(ON_STRIP)
    }
  }, [spot, railLabels, chapters, carried])

  // What happens around her, and drawing: a few times a second while something moves, not at all while she's asleep or out of sight.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let last = ''
    // A picture can finish loading after this has been replaced: without this the old one goes on drawing, in the old socks.
    let over = false
    const l0 = life.current
    const start = performance.now()
    // The first time she's just there, in what she should be wearing.
    if (!l0.seen) life.current = newLife(start, feetOn(feet, new Date()))
    else l0.seen = start
    const tick = () => {
      clearTimeout(timer)
      const el = canvas.current
      if (over || !el || document.hidden) return
      const now = performance.now()
      const pajamas = sheet(pajamasSheet, tick)
      const faces = sheet(facesSheet, tick)
      const still = systemReducesMotion() && !animateAnyway
      const a = life.current
      const left = atNow.current && liesAt(atNow.current.left, spot ? null : wordStrip(), windowSize())
      a.wants = feetOn(feet, new Date())
      a.room = left !== null
      live(a, now, still)
      const l = look(a, now, still)
      const key = `${l.parts.join()} ${l.head} ${l.nod} ${l.up}`
      if (key !== last && pajamas.complete && faces.complete && pajamas.naturalWidth && faces.naturalWidth) {
        draw(el, pajamas, faces, l)
        setLies(l.lying ? left : null)
        last = key
      }
      const wait = rest(a, now, still)
      if (wait) timer = setTimeout(tick, wait)
    }
    /** The writer's here: she wakes up if she'd dozed off. */
    const seen = () => {
      if (see(life.current, performance.now())) tick()
    }
    // What's under her feet comes first: she kneels while the mouse is there or the keyboard's in it, and a moment longer.
    let away: ReturnType<typeof setTimeout> | undefined
    let pointed = false
    let spotted = { x: -99, y: -99 }
    let focused = false
    const near = () => {
      clearTimeout(away)
      if (pointed || focused) life.current.near = true
      else if (life.current.near) away = setTimeout(() => (life.current.near = false), 500)
    }
    const mouse = (e: PointerEvent) => {
      // A mouse that trembles on the desk isn't somebody being there.
      if (e.type === 'pointerdown' || Math.hypot(e.clientX - spotted.x, e.clientY - spotted.y) > 4) {
        spotted = { x: e.clientX, y: e.clientY }
        seen()
      }
      const hers = e.target instanceof Element && e.target.closest('.small-lunaris')
      pointed = !hers && !!atNow.current && byHerFeet({ left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY }, atNow.current, windowSize())
      near()
    }
    const focus = () => {
      const el = document.activeElement
      focused = !!el && !!atNow.current && el.matches(':is(button, a, input, textarea, select, [role="button"]):focus-visible') && !el.closest('.small-lunaris') && byHerFeet(el.getBoundingClientRect(), atNow.current, windowSize())
      near()
    }
    // Nothing's focused yet while the last one loses it.
    const blur = () => setTimeout(focus)
    focus()
    wake.current = seen
    const stopTyping = onTyping((key) => {
      seen()
      life.current.typed = performance.now()
      if (key === 'Enter') life.current.paragraph = performance.now()
    })
    const stopAi = useAiStore.subscribe((s) => {
      if (s.busy === life.current.thinking) return
      seen()
      life.current.thinking = s.busy
    })
    life.current.thinking = useAiStore.getState().busy
    // The day's goal, when writing passes it (not when a book that's already there opens).
    const stopGoal = useProjectStore.subscribe(({ project: p }, { project: was }) => {
      const goal = p.goals?.dailyWords
      if (!goal || p.id !== was.id || p.goals !== was.goals || p.writingLog === was.writingLog) return
      const day = localDay()
      if ((was.writingLog?.[day] ?? 0) < goal && (p.writingLog?.[day] ?? 0) >= goal) life.current.goal = performance.now()
    })
    document.addEventListener('pointermove', mouse)
    document.addEventListener('pointerdown', mouse)
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', blur)
    document.addEventListener('keydown', seen)
    document.addEventListener('visibilitychange', tick)
    tick()
    return () => {
      over = true
      clearTimeout(timer)
      stopTyping()
      stopAi()
      stopGoal()
      clearTimeout(away)
      document.removeEventListener('pointermove', mouse)
      document.removeEventListener('pointerdown', mouse)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', blur)
      document.removeEventListener('keydown', seen)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [feet, spot, animateAnyway])

  const prefs = usePrefsStore.getState()

  const poke = () => {
    const l = life.current
    const now = performance.now()
    // The first one only wakes her up.
    const slept = asleep(l, now)
    wake.current()
    if (slept) return
    l.hugs = !l.hugs
    l.pokes = now - l.poked < POKE_GAP ? l.pokes + 1 : 1
    l.poked = now
  }
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !at) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, from: at, now: at, moved: false }
  }
  const move = (e: ReactPointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    if (!d.moved) {
      d.moved = true
      life.current.carried = performance.now()
      setCarried(true)
    }
    d.now = inWindow({ left: d.from.left + dx, top: d.from.top + dy }, windowSize())
    atNow.current = d.now
    setAt(d.now)
  }
  const up = () => {
    const d = drag.current
    if (!d?.moved) return
    life.current.carried = null
    life.current.putDown = performance.now()
    setCarried(false)
    const win = windowSize()
    const strip = wordStrip()
    prefs.set({ smallLunarisSpot: strip && onStrip(d.now, strip, win) ? null : spotOf(d.now, win) })
  }

  return (
    <div className={['small-lunaris', carried && 'small-lunaris--carried', lies !== null && 'small-lunaris--lying'].filter(Boolean).join(' ')} style={at ? { translate: `${lies ?? at.left}px ${at.top}px`, '--dot': `${dot}px` } as CSSProperties : { visibility: 'hidden' }}>
      <span className="small-lunaris-shelf" />
      <canvas ref={canvas} width={WIDE} height={PICTURE.high} aria-hidden="true" />
      <button
        aria-label={`Small ${name}`}
        // The cursor stays in the chapter when she's petted.
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          // Carrying her ends in a click too.
          if (!drag.current?.moved) poke()
          drag.current = null
        }}
        onContextMenu={(e) =>
          openContextMenu(e, [
            { kind: 'heading', label: `Small ${name}` },
            ...FEET.map((f) => ({ label: f.label, checked: feet === f.value, onSelect: () => prefs.set({ smallLunarisFeet: f.value }) })),
            { kind: 'separator' },
            { label: 'Back to her usual place', disabled: !spot, onSelect: () => prefs.set({ smallLunarisSpot: null }) },
            { label: 'Send her off (Settings → Companion brings her back)', onSelect: () => prefs.set({ smallLunaris: false }) },
          ])
        }
      />
    </div>
  )
}
