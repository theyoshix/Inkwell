import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { CodexEntry } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { artAt, useArtStore } from './artActions'
import { patchEntry } from './entryActions'
import './entryArt.css'

/** The CSS place of a slice. Only the way the picture has to spare moves it, so one number does for tall and wide art. */
const placeOf = (at: number) => ({ objectPosition: `${at}% ${at}%` })

/** An entry's art, cut to whatever box it's in. Just the picture: say who it is beside it. */
export function ArtSlice({ entry, className = '' }: { entry: CodexEntry; className?: string }) {
  const src = useProjectStore((s) => (entry.art ? s.project.images?.[entry.art] : undefined))
  return src ? <img className={`art-slice ${className}`} src={src} alt="" draggable={false} style={placeOf(artAt(entry))} /> : null
}

/**
 * The art across the top of an entry's panel. While it's being moved (from
 * its menu, or just after it's added), drag it or use the arrow keys to
 * choose the slice that shows; Enter, Escape or Done keeps it.
 */
export function EntryArt({ entry }: { entry: CodexEntry }) {
  const src = useProjectStore((s) => (entry.art ? s.project.images?.[entry.art] : undefined))
  const moving = useArtStore((s) => s.moving === entry.id)
  const picture = useRef<HTMLImageElement>(null)
  // Where it is while it's dragged; the entry hears when it's let go.
  const [live, setLive] = useState<number | null>(null)
  const drag = useRef<{ x: number; y: number; at: number; now: number } | null>(null)
  if (!src) return null

  const at = live ?? artAt(entry)
  const keep = (to: number) => patchEntry(entry.id, { artAt: Math.round(Math.min(100, Math.max(0, to))) })
  const done = () => useArtStore.getState().move(null)

  const begin = (e: PointerEvent<HTMLDivElement>) => {
    if (!moving || e.button !== 0 || (e.target as Element).closest('button')) return
    e.preventDefault()
    // A floating card is dragged by its header: not while its art is.
    e.stopPropagation()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the art.
    }
    drag.current = { x: e.clientX, y: e.clientY, at, now: at }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const img = picture.current
    if (!d || !img) return
    const box = img.getBoundingClientRect()
    const scale = Math.max(box.width / (img.naturalWidth || 1), box.height / (img.naturalHeight || 1))
    const down = img.naturalHeight * scale - box.height
    const across = img.naturalWidth * scale - box.width
    // It follows the pointer, whichever way it has room to go.
    const by = down >= across ? (e.clientY - d.y) / Math.max(1, down) : (e.clientX - d.x) / Math.max(1, across)
    d.now = Math.min(100, Math.max(0, d.at - by * 100))
    setLive(d.now)
  }
  const end = () => {
    if (drag.current) keep(drag.current.now)
    drag.current = null
    setLive(null)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('button')) return
    const by = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -5 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 5 : 0
    if (by) keep(at + by)
    else if (e.key === 'Enter' || e.key === 'Escape') done()
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const handle = moving
    ? { role: 'slider', tabIndex: 0, 'aria-label': 'Which slice of the art shows', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(at), ref: (el: HTMLDivElement | null) => el?.focus({ preventScroll: true }) }
    : {}
  return (
    <div className={moving ? 'entry-art entry-art--moving' : 'entry-art'}>
      <div className="entry-art-frame" {...handle} onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={onKeyDown}>
        <img ref={picture} src={src} alt="" draggable={false} style={placeOf(at)} />
      </div>
      {moving && (
        <div className="entry-art-hint">
          <span>Drag to choose the slice</span>
          <button className="primary" onClick={done}>
            Done
          </button>
        </div>
      )}
    </div>
  )
}
