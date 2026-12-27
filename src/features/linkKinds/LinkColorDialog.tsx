import { BUILTIN_LINK_KINDS, isPickedColor, linkInfo, linkKindInfo, pickedLinkColors, PLAIN_LINK, PLAIN_LINK_INFO, setLinkKindColor, type LinkKindInfo } from '@/domain/linkKinds'
import type { LinkColor } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { linkColorCss } from '@/features/canvas/linkStyle'
import { REGION_COLORS } from '@/features/canvas/regions'
import { useProjectStore } from '@/features/project/projectStore'
import { formatColor, parseColor } from '@/lib/color/color'
import { ColorField, Dialog } from '@/ui'
import { useLinkKindsStore, type ColorTarget } from './linkKindsStore'
import './linkColor.css'

/** Pick a color for one link, or for every link of a kind: the skin's tints, colors used in this book before, or any other. */
export function LinkColorDialog() {
  const target = useLinkKindsStore((s) => s.coloring)
  return target ? <LinkColorPick key={JSON.stringify(target)} target={target} /> : null
}

/** What a color reads as now, for the picker to start from. */
function resolved(color: LinkColor | null): string {
  if (color && isPickedColor(color)) return color
  const token = linkColorCss(color).slice(4, -1)
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim()
}

/** Any color the field accepts, as `#rrggbb` (links aren't see-through). */
function toHex(value: string): `#${string}` | null {
  const c = parseColor(value)
  return c ? (formatColor({ ...c, a: 1 }) as `#${string}`) : null
}

function LinkColorPick({ target }: { target: ColorTarget }) {
  const close = useLinkKindsStore((s) => s.closeColor)
  const project = useProjectStore((s) => s.project)
  const link = 'link' in target ? project.relationships.find((r) => r.id === target.link) : undefined
  // Undone from under the dialog: nothing to color.
  if ('link' in target && !link) return null

  const info: LinkKindInfo = link ? linkInfo(project, link) : linkKindInfo(project, 'link' in target || target.kind === PLAIN_LINK ? undefined : target.kind)
  const usual = link ? linkKindInfo(project, link.kind) : [PLAIN_LINK_INFO, ...BUILTIN_LINK_KINDS].find((k) => k.id === info.id)
  const isUsual = link ? !link.color : usual?.color === info.color
  const key = `link-color:${JSON.stringify(target)}`
  const pick = (color: LinkColor | null) =>
    useProjectStore.getState().change(
      (p) =>
        'link' in target
          ? {
              ...p,
              relationships: p.relationships.map((r) => {
                if (r.id !== target.link) return r
                const { color: _was, ...rest } = r
                return color ? { ...rest, color } : rest
              }),
            }
          : setLinkKindColor(p, target.kind, color),
      { label: 'color a link', key },
    )

  const swatch = (color: LinkColor, label: string, on: boolean) => (
    <button key={label} type="button" className="link-color" aria-pressed={on} aria-label={label} data-tip={label} onClick={() => pick(color)}>
      <span style={{ background: linkColorCss(color) }} />
    </button>
  )
  const used = pickedLinkColors(project)
  const name = link ? link.label.trim() || 'This link' : info.id === PLAIN_LINK ? 'Plain links' : info.label

  return (
    <Dialog title={link ? 'Link color' : `Color for ${info.id === PLAIN_LINK ? 'plain links' : info.label}`} onClose={close} width={420} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="link-color-pick">
        <div className="link-color-now">
          <LineSwatch info={info} />
          <span>{name}</span>
        </div>
        {usual && (
          <button type="button" className="link-color-usual" aria-pressed={isUsual} onClick={() => pick(null)}>
            <span className="link-color-dot" style={{ background: linkColorCss(usual.color) }} />
            {link ? `Its kind’s color (${usual.id === PLAIN_LINK ? 'plain' : usual.label})` : 'Its usual color'}
          </button>
        )}
        <section aria-label="Tints">
          <h3>Tints, which follow the skin</h3>
          <div className="link-colors">{REGION_COLORS.map((c) => swatch(c.id, c.label, !(link && isUsual) && info.color === c.id))}</div>
        </section>
        {used.length > 0 && (
          <section aria-label="Used in this book">
            <h3>Used in this book</h3>
            <div className="link-colors">{used.map((c) => swatch(c, c, !(link && isUsual) && info.color?.toLowerCase() === c))}</div>
          </section>
        )}
        <section aria-label="Your own color">
          <h3>Your own, the same on every skin</h3>
          <ColorField
            label="Color"
            value={resolved(info.color)}
            alpha={false}
            startOpen
            onChange={(v) => {
              const hex = toHex(v)
              if (hex) pick(hex)
            }}
          />
        </section>
      </div>
    </Dialog>
  )
}
