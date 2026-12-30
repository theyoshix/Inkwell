import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import bareSheet from '@/assets/brand/lunaris-bare.webp'
import facesSheet from '@/assets/brand/lunaris-faces.webp'
import socksSheet from '@/assets/brand/lunaris-socks.webp'
import { useAiStore } from '@/features/ai/aiStore'
import { onTyping } from '@/features/editor/typing'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { localDay } from '@/features/stats/stats'
import { openContextMenu, systemReducesMotion, usePrefsStore, type SmallLunarisFeet } from '@/ui'
import { asleep, look, newLife, POKE_GAP, type Life, type Look } from './look'
import { dotOf, feetOn, homeSpot, inWindow, onStrip, PICTURE, placed, spotOf, type Strip } from './place'
import './smallLunaris.css'

/** Where the parts are in an outfit's picture, each a picture's height below the last. */
const PART = { legs: 5, body: 9, head: 10 }
/** Where a face from lunaris-faces.webp goes, and its size. */
const FACE = { x: 28, y: 24, wide: 92, high: 62 }
/** Between looks. Only what's changed is drawn. */
const TICK = 100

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

/** Put her together: tail, legs, body, then the head, with every dot a whole number of screen pixels. */
function draw(canvas: HTMLCanvasElement, outfit: HTMLImageElement, faces: HTMLImageElement, l: Look) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  const { wide, high } = PICTURE
  const part = (n: number, down = 0) => pen.drawImage(outfit, 0, n * high, wide, high, 0, down, wide, high)
  pen.clearRect(0, 0, wide, high)
  part(l.tail)
  part(PART.legs + l.legs)
  part(PART.body)
  if (l.head < 4) part(PART.head + l.head, l.nod)
  else pen.drawImage(faces, 0, (l.head - 4) * FACE.high, FACE.wide, FACE.high, FACE.x, FACE.y + l.nod, FACE.wide, FACE.high)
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
 * dangling (opt-in). She watches while you type, dozes when nothing happens,
 * and is delighted at the day's word goal. Click her, carry her somewhere
 * else, or right-click for her socks. Only for companions who look like her.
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
      setAt(spot ? placed(spot, win) : homeSpot(wordStrip(), rail, win))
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
    life.current.seen = performance.now()
    const tick = () => {
      clearTimeout(timer)
      const el = canvas.current
      if (over || !el || document.hidden) return
      const now = performance.now()
      const src = feetOn(feet, new Date()) === 'socks' ? socksSheet : bareSheet
      const outfit = sheet(src, tick)
      const faces = sheet(facesSheet, tick)
      const l = look(life.current, now, systemReducesMotion() && !animateAnyway)
      const key = `${src} ${Object.values(l).join()}`
      if (key !== last && outfit.complete && faces.complete && outfit.naturalWidth && faces.naturalWidth) {
        draw(el, outfit, faces, l)
        last = key
      }
      if (!asleep(life.current, now)) timer = setTimeout(tick, TICK)
    }
    /** The writer's here: she wakes up if she'd dozed off. */
    const seen = () => {
      const now = performance.now()
      const slept = asleep(life.current, now)
      life.current.seen = now
      if (!slept) return
      life.current.woke = now
      tick()
    }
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
    document.addEventListener('pointermove', seen)
    document.addEventListener('keydown', seen)
    document.addEventListener('visibilitychange', tick)
    tick()
    return () => {
      over = true
      clearTimeout(timer)
      stopTyping()
      stopAi()
      stopGoal()
      document.removeEventListener('pointermove', seen)
      document.removeEventListener('keydown', seen)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [feet, animateAnyway])

  const prefs = usePrefsStore.getState()

  const poke = () => {
    wake.current()
    const l = life.current
    const now = performance.now()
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
    <div className={carried ? 'small-lunaris small-lunaris--carried' : 'small-lunaris'} style={at ? { translate: `${at.left}px ${at.top}px`, '--dot': `${dot}px` } as CSSProperties : { visibility: 'hidden' }}>
      <span className="small-lunaris-shelf" />
      <canvas ref={canvas} width={PICTURE.wide} height={PICTURE.high} aria-hidden="true" />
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
