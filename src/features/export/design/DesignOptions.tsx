import { useEffect, type CSSProperties } from 'react'
import { findFont, loadFont, Select } from '@/ui'
import type { BookFontId } from '../print/printOptions'
import { CHAPTER_STYLES, chapterStyle, designOf, numberOver, type BookDesign, type HeadingType } from './bookDesign'
import { drawnOrnament, ornamentBox, ORNAMENTS, type OrnamentId } from './ornaments'

/** How chapters look, in the Export dialog: a style, what it's made of, and a sample. */
export function DesignOptions({ value, onChange, font, titles }: { value: BookDesign; onChange: (v: BookDesign) => void; font: BookFontId; titles: boolean }) {
  const set = (patch: Partial<BookDesign>) => onChange({ ...value, ...patch })
  return (
    <fieldset className="export-options">
      <legend>Chapters</legend>
      <div className="design-columns">
        <div className="design-choices">
          <label>
            Style
            <Select value={value.style} options={CHAPTER_STYLES.map((s) => ({ value: s.id, label: s.label }))} onChange={(id) => onChange(designOf(id))} ariaLabel="Chapter style" />
          </label>
          <span className="muted export-note">{chapterStyle(value.style).about}</span>
          <label>
            Between scenes
            <Select value={value.ornament} options={ORNAMENTS.map((o) => ({ value: o.id, label: o.label }))} onChange={(ornament) => set({ ornament })} ariaLabel="Between scenes" />
          </label>
          <label className="export-check">
            <input type="checkbox" checked={value.numbers} disabled={!titles} onChange={(e) => set({ numbers: e.target.checked })} />
            Number the chapters
          </label>
          <label className="export-check">
            <input type="checkbox" checked={value.dropCaps} onChange={(e) => set({ dropCaps: e.target.checked })} />
            Drop caps
          </label>
        </div>
        <DesignSample design={value} font={font} titles={titles} />
      </div>
    </fieldset>
  )
}

const typeStyle = (t: HeadingType): CSSProperties => ({
  // Titles are toned down a little, so the sample stays small.
  fontSize: `${(t.size * 0.9) / 11.5}em`, fontWeight: t.bold ? 700 : 400, fontStyle: t.italic ? 'italic' : undefined,
  ...(t.caps && { textTransform: 'uppercase', letterSpacing: '0.1em' }), ...(t.display && { fontFamily: findFont('marcellus')?.family }),
})

/** The start of a chapter and a scene break, roughly as the design has them. */
function DesignSample({ design, font, titles }: { design: BookDesign; font: BookFontId; titles: boolean }) {
  const style = chapterStyle(design.style)
  const number = titles ? numberOver({ title: 'Ashfall', number: 4 }, design) : null
  useEffect(() => {
    for (const f of [findFont(font), findFont('marcellus')]) if (f) void loadFont(f)
  }, [font])
  return (
    <div className="design-sample" style={{ fontFamily: findFont(font)?.family }} role="img" aria-label={`A sample of the ${style.label} style`}>
      <div style={{ textAlign: style.align }}>
        {number && <div className="design-sample-number" style={typeStyle(style.number)}>{number}</div>}
        {titles && <div style={typeStyle(style.title)}>Ashfall</div>}
        {titles && style.under && <SampleOrnament id={style.under} />}
      </div>
      <p>
        {design.dropCaps ? <span className="design-sample-cap" style={style.title.display ? { fontFamily: findFont('marcellus')?.family } : undefined}>T</span> : 'T'}
        <span style={style.leadIn ? { fontVariant: 'small-caps' } : undefined}>he ash began</span> before dawn, soft as flour, and by the time the bell rang it had covered the road.
      </p>
      <div className="design-sample-break"><SampleOrnament id={design.ornament} /></div>
      <p>Nobody spoke of it.</p>
    </div>
  )
}

function SampleOrnament({ id }: { id: OrnamentId }) {
  const drawn = drawnOrnament(id)
  if (!drawn) return <>* * *</>
  const { viewBox, width, height } = ornamentBox(drawn)
  return (
    <svg viewBox={viewBox} style={{ width: `${width}em`, height: `${height}em` }} aria-hidden="true">
      <path d={drawn.path} fill="currentColor" />
    </svg>
  )
}
