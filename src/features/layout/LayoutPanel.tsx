import { useState } from 'react'
import { clampShare, PAGE_BREAK, PICTURE, readPicture, SMALL_SHARE, type PictureInfo } from '@/domain/pictures'
import type { Project } from '@/domain/types'
import { useBookDetailsStore } from '@/features/bookDetails/bookDetailsStore'
import type { BookDesign } from '@/features/export/design/bookDesign'
import { DesignOptions } from '@/features/export/design/DesignOptions'
import { PrintLayout } from '@/features/export/ExportOptions'
import { dotsPerInch, PRINT_DOTS, type PrintBook } from '@/features/export/print/printBook'
import type { PrintOptions } from '@/features/export/print/printOptions'
import { useProjectStore } from '@/features/project/projectStore'
import { choosePicture } from './addPicture'
import { changePicture, markAt, moveMark, removeMark, stepSpot, type LayoutEdit } from './layoutEdits'
import { useLayoutStore, type Spot } from './layoutStore'

const SIZES: { label: string; to: Partial<PictureInfo> }[] = [
  { label: 'Small', to: { size: 'text', share: SMALL_SHARE } },
  { label: 'Text width', to: { size: 'text', share: 100 } },
  { label: 'Full page', to: { size: 'page' } },
]

interface LayoutPanelProps {
  project: Project
  /** The printed pages, when they're what's shown. */
  book: PrintBook | null
  ebook: boolean
  warnings: string[]
  print: PrintOptions
  design: BookDesign
  onPrint: (options: PrintOptions) => void
  onDesign: (design: BookDesign) => void
}

/** Beside the pages: what's selected on them, or else how the whole book is set. */
export function LayoutPanel(props: LayoutPanelProps) {
  const { project, book, ebook, warnings } = props
  const selected = useLayoutStore((s) => s.selected)
  const mark = markAt(project, selected)
  return (
    // The dialogs' form styles suit a panel of settings as well.
    <aside className="layout-panel dialog-body" aria-label={mark ? 'What’s selected' : 'The book’s settings'}>
      {selected && mark ? (
        <>
          {mark.type === PAGE_BREAK ? <NewPageOptions /> : <PictureOptions key={`${selected.chapter}-${selected.block}`} picture={readPicture(mark.attrs)} spot={selected} project={project} book={book} />}
          <MoveButtons spot={selected} project={project} book={book} />
        </>
      ) : (
        <>
          <p className="layout-hint">
            {ebook
              ? 'Click a picture to change it. Switch to Print to add one, or to start a new page: it goes in both books.'
              : 'Point between two paragraphs and press the + to add a picture or start a new page. Click either to change it, and drag a picture’s corners to resize it.'}
          </p>
          {!ebook && <PrintLayout value={props.print} onChange={props.onPrint} />}
          <DesignOptions value={props.design} onChange={props.onDesign} font={ebook ? 'eb-garamond' : props.print.font} titles />
          <button onClick={useBookDetailsStore.getState().show}>Book details…</button>
          <div className="layout-notes muted">
            {book && <p>{book.summary}</p>}
            {warnings.map((w) => <p key={w} className="layout-warn">{w}</p>)}
            {ebook && <p>Every reader has its own screen, font and text size, so pages will break differently there.</p>}
          </div>
        </>
      )}
    </aside>
  )
}

const apply = (label: string, edit: LayoutEdit, key?: string) => useLayoutStore.getState().edit(label, edit.after, edit.selected, key)

function NewPageOptions() {
  return (
    <>
      <h3>New page</h3>
      <p>What follows always starts here, however the pages before it change.</p>
    </>
  )
}

function PictureOptions({ picture, spot, project, book }: { picture: PictureInfo; spot: Spot; project: Project; book: PrintBook | null }) {
  const set = (label: string, patch: Partial<PictureInfo>, key?: string) => apply(label, changePicture(project, spot, patch), key && `${key}:${spot.chapter}:${spot.block}`)
  const placed = book?.pictures.find((p) => p.source?.chapter === spot.chapter && p.source.block === spot.block)
  // Until the pages have caught up with a new size, there's nothing true to say.
  const dots = placed && placed.size === picture.size && placed.share === picture.share && placed.image === picture.image ? dotsPerInch(placed) : null
  const full = picture.size === 'page'
  const replace = async () => {
    const other = await choosePicture()
    if (!other) return
    // The text as it is now: choosing took a while.
    const now = useProjectStore.getState().project
    if (markAt(now, spot)?.type === PICTURE) apply('replace a picture', changePicture(now, spot, { image: other.image, name: other.name, w: other.w, h: other.h }))
  }
  return (
    <>
      <h3 className="layout-name">{picture.name || 'Picture'}</h3>
      <div className="layout-sizes" role="group" aria-label="Size">
        {SIZES.map(({ label, to }) => {
          const on = picture.size === to.size && (to.share === undefined || picture.share === to.share)
          return (
            <button key={label} className={on ? 'toggle--on' : ''} aria-pressed={on} onClick={() => !on && set('resize a picture', to)}>
              {label}
            </button>
          )
        })}
      </div>
      {!full && <Width share={picture.share} onChange={(share) => set('resize a picture', { size: 'text', share }, 'share')} />}
      {!project.images?.[picture.image] ? (
        <p className="layout-warn">Its file is missing from the project. Choose it again with Replace.</p>
      ) : (
        dots !== null && (
          <p className={dots < PRINT_DOTS ? 'layout-warn' : 'muted'}>
            In print: {dots < PRINT_DOTS ? 'may look soft' : 'sharp'}, {dots} dots per inch{dots < PRINT_DOTS ? ` (${PRINT_DOTS} is sharp)` : ''}
          </p>
        )
      )}
      {full ? (
        <p className="muted">
          It fills a page out to the edges{spot.block === 0 ? ', before the chapter’s title' : ''}. The edges are cropped to fit, and there’s no caption or page number.
        </p>
      ) : (
        <label>
          Caption
          <input value={picture.caption} placeholder="None" onChange={(e) => set('change a caption', { caption: e.target.value }, 'caption')} />
        </label>
      )}
      <label>
        Description
        <textarea rows={3} value={picture.alt} placeholder="What it shows" onChange={(e) => set('describe a picture', { alt: e.target.value }, 'alt')} />
        <span>Read aloud in e-books to people who can’t see it.</span>
      </label>
      <button onClick={() => void replace()}>Replace…</button>
    </>
  )
}

/** A picture's width, to the percent. */
function Width({ share, onChange }: { share: number; onChange: (share: number) => void }) {
  /** What's being typed, until it's done. */
  const [draft, setDraft] = useState<string | null>(null)
  const go = (to: number) => {
    setDraft(null)
    const next = clampShare(to)
    if (next !== share) onChange(next)
  }
  const typed = () => draft !== null && go(Number.parseFloat(draft) || share)
  return (
    <div className="layout-width" role="group" aria-label="Width">
      <span>Width</span>
      <button aria-label="Narrower" disabled={share <= clampShare(0)} onClick={() => go(share - 5)}>−</button>
      <input
        value={draft ?? share}
        inputMode="numeric"
        aria-label="Width, in percent of the text"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={typed}
        onKeyDown={(e) => {
          if (e.key === 'Enter') typed()
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          go(share + (e.key === 'ArrowUp' ? 1 : -1))
        }}
      />
      <span>%</span>
      <button aria-label="Wider" disabled={share >= 100} onClick={() => go(share + 5)}>+</button>
    </div>
  )
}

/** Earlier, Later and Remove, for a picture or a new page. */
function MoveButtons({ spot, project, book }: { spot: Spot; project: Project; book: PrintBook | null }) {
  const [earlier, later] = [stepSpot(project, spot, -1, book ?? undefined), stepSpot(project, spot, 1, book ?? undefined)]
  const go = (to: Spot | null) => {
    const edit = to && moveMark(project, spot, to)
    if (edit) apply('move', edit)
  }
  return (
    <div className="layout-moves">
      <button disabled={!earlier} onClick={() => go(earlier)}>Earlier</button>
      <button disabled={!later} onClick={() => go(later)}>Later</button>
      <button className="danger" onClick={() => apply('remove', removeMark(project, spot))}>Remove</button>
    </div>
  )
}
