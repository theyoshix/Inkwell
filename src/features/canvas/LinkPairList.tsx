import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { linkInfo } from '@/domain/linkKinds'
import { linksBetween, moveLink } from '@/domain/links'
import { linkAt, stagesAround } from '@/domain/linkSteps'
import type { Id } from '@/domain/types'
import { LinkAdd } from '@/features/codex/LinkAdd'
import { LinkChange } from '@/features/codex/LinkChange'
import { sinceWords, stageWords } from '@/features/codex/linkTime'
import { PairNote } from '@/features/codex/PairNote'
import { cardName, relationshipMenu } from '@/features/codex/relationshipActions'
import { useStoryTime } from '@/features/codex/storyTimeStore'
import { linkWords } from '@/features/codex/ties'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon, openContextMenu, openMenuBelow } from '@/ui'
import { LineSwatch } from './LineSwatch'
import { useLinkPairStore, type OpenPair, type PairLine } from './linkPairStore'
import './linkPair.css'

/** The links between two cards, in a small list beside their line (see linkPairStore). Mounted by the canvas. */
export function LinkPairList() {
  const pair = useLinkPairStore((s) => s.pair)
  // Leaving the canvas closes it.
  useEffect(() => () => useLinkPairStore.getState().close(), [])
  return pair ? createPortal(<PairList key={`${pair.from} ${pair.to} ${pair.x} ${pair.y}`} pair={pair} />, document.body) : null
}

/**
 * Every link between two cards, the top one first: click one for its label,
 * kind, color and the rest, drag it by its handle (or use the arrow keys on
 * it) to change the order, add another, or write a note on the two of them.
 * Where other lines run through the same spot, it offers theirs too. Clicking
 * anywhere else closes it.
 */
function PairList({ pair }: { pair: OpenPair }) {
  const project = useProjectStore((s) => s.project)
  const close = useLinkPairStore((s) => s.close)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const asOf = useStoryTime()
  const [adding, setAdding] = useState(!!pair.adding)
  // The link whose change is being written.
  const [changing, setChanging] = useState<Id | null>(pair.changing ?? null)
  const [spot, setSpot] = useState({ left: pair.x + 10, top: pair.y + 12 })
  // The order shown while a row is dragged.
  const [dragged, setDragged] = useState<{ id: Id; to: number } | null>(null)

  const links = linksBetween(project, pair.from, pair.to)
  const shown = dragged ? linksBetween(moveLink(project, dragged.id, dragged.to), pair.from, pair.to) : links
  const gone = links.length === 0 && !adding

  // The keyboard goes into it, and back to the line on Escape.
  const before = useRef<Element | null>(null)
  useEffect(() => {
    if (box.current?.contains(document.activeElement)) return
    before.current = document.activeElement
    box.current?.focus({ preventScroll: true })
  }, [])

  // Kept on the screen, whatever its height.
  useLayoutEffect(() => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    const left = Math.max(8, Math.min(pair.x + 10, window.innerWidth - r.width - 8))
    const top = Math.max(8, pair.y + 12 + r.height > window.innerHeight - 8 ? Math.min(pair.y - r.height - 12, window.innerHeight - r.height - 8) : pair.y + 12)
    setSpot((was) => (was.left === left && was.top === top ? was : { left, top }))
  }, [pair, links.length, adding, changing])

  useEffect(() => {
    if (gone) close()
  }, [gone, close])
  useEffect(() => {
    // Its own menus and dialogs are part of it.
    const own = (t: EventTarget | null) => t instanceof Element && !!t.closest('.link-pair, .menu, .menu-backdrop, .dialog, .dialog-backdrop')
    const onDown = (e: globalThis.PointerEvent) => !own(e.target) && close()
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.menu, .dialog')) return
      const back = before.current
      close()
      if (back instanceof SVGElement && back.isConnected) back.focus({ preventScroll: true })
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [close])

  const place = (id: Id, to: number) => useProjectStore.getState().change((p) => moveLink(p, id, to), { label: 'reorder links' })
  const grab = (e: PointerEvent<HTMLButtonElement>, id: Id, at: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.focus()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Not a live pointer (some pens, tests): moves still arrive while it's over the handle.
    }
    setDragged({ id, to: at })
  }
  const move = (e: PointerEvent) => {
    const rows = list.current?.getBoundingClientRect()
    if (!dragged || !rows) return
    const to = Math.min(links.length - 1, Math.max(0, Math.floor((e.clientY - rows.top) / (rows.height / links.length))))
    if (to !== dragged.to) setDragged({ ...dragged, to })
  }
  const drop = () => {
    if (dragged) place(dragged.id, dragged.to)
    setDragged(null)
  }
  const nudge = (e: KeyboardEvent, id: Id, at: number) => {
    const to = e.key === 'ArrowUp' ? at - 1 : e.key === 'ArrowDown' ? at + 1 : null
    if (to === null) return
    e.preventDefault()
    if (to >= 0 && to < links.length) place(id, to)
  }

  /** Another line at the same spot: its list instead, in the same place, with this one offered. */
  const switchTo = (other: PairLine) => {
    const here = links[0] && { from: pair.from, to: pair.to, line: pair.line ?? links[0].id }
    useLinkPairStore.getState().show({ ...other, x: pair.x, y: pair.y, also: [...(here ? [here] : []), ...pair.also!.filter((o) => o !== other)] })
  }

  if (gone) return null
  const names = `${cardName(pair.from)} and ${cardName(pair.to)}`
  return (
    <div ref={box} className="link-pair" role="dialog" tabIndex={-1} aria-label={`Links between ${names}`} style={spot}>
      <p className="link-pair-who">{names}</p>
      <ul ref={list}>
        {shown.map((link, i) => {
          const rel = linkAt(link, project, asOf)
          const next = stagesAround(link, project, asOf).next
          const menu = () => relationshipMenu(rel, { another: () => setAdding(true), change: () => setChanging(rel.id), asOf })
          const words = linkWords(project, rel)
          return (
            <li key={rel.id} className={dragged?.id === rel.id ? 'link-pair-row link-pair-row--dragged' : 'link-pair-row'}>
              {links.length > 1 && (
                <button
                  className="link-pair-grip"
                  aria-label={`Move ${words || 'this link'}: up and down arrows`}
                  data-tip={dragged ? undefined : 'Drag to change the order: the first one shows when links are folded'}
                  onPointerDown={(e) => grab(e, rel.id, i)}
                  onPointerMove={move}
                  onPointerUp={drop}
                  onPointerCancel={() => setDragged(null)}
                  onKeyDown={(e) => nudge(e, rel.id, i)}
                >
                  <Icon name="grip" size={14} />
                </button>
              )}
              <button
                className={words ? 'link-pair-words' : 'link-pair-words link-pair-words--none'}
                aria-haspopup="menu"
                data-tip="Its label, kind and color, or remove it"
                onClick={(e) => openMenuBelow(e.currentTarget, menu())}
                onContextMenu={(e) => openContextMenu(e, menu())}
              >
                <LineSwatch info={linkInfo(project, rel)} />
                <span>{words || 'No words yet'}</span>
                {i === 0 && links.length > 1 && <span className="link-pair-top">top</span>}
                {next && (
                  <span className="link-pair-next">
                    {stageWords(project, next)} {sinceWords(project, next)}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {links.length > 0 && <PairNote from={pair.from} to={pair.to} names={names} />}
      {changing ? (
        <LinkChange key={changing} link={changing} onClose={() => (pair.changing ? close() : setChanging(null))} />
      ) : adding ? (
        <LinkAdd from={pair.from} to={pair.to} sides={pair.sides} onClose={() => (pair.adding ? close() : setAdding(false))} />
      ) : (
        <button className="link-pair-add" onClick={() => setAdding(true)}>
          + Another link
        </button>
      )}
      {!!pair.also?.length && (
        <div className="link-pair-also" role="group" aria-label="Other lines here">
          <p className="link-pair-who">Also here</p>
          {pair.also.map((other) => {
            const rel = project.relationships.find((r) => r.id === other.line)
            if (!rel) return null
            const now = linkAt(rel, project, asOf)
            const words = linkWords(project, now)
            return (
              <button key={other.line} className="link-pair-words" onClick={() => switchTo(other)}>
                <LineSwatch info={linkInfo(project, now)} />
                <span>
                  {cardName(other.from)} and {cardName(other.to)}
                </span>
                {words && <span className="link-pair-top">{words}</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
