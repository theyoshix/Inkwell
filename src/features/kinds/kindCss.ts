/**
 * The book's own kinds get their tint the way the built-in ones do: through
 * the same classes (`card-face--<kind>`, `kind-swatch--<kind>` and the rest),
 * whose rules are written here from each kind's color and mounted once
 * (`KindStyles`). Every rule borrows an existing token, so a kind follows the
 * skin like everything else.
 */
import { isCustomKindId } from '@/domain/kinds'
import type { CustomKind } from '@/domain/types'
import { REGION_COLORS } from '@/features/canvas/regions'

/** Each class family keyed to a kind, and the property its color goes in (see the built-in kinds' rules in each feature's CSS). */
const FAMILIES: readonly { selector: (cls: string) => string; property: string }[] = [
  { selector: (k) => `.card-face--${k}`, property: '--face-color' },
  { selector: (k) => `.kind-swatch--${k}`, property: 'background' },
  { selector: (k) => `.dossier-kind--${k}`, property: '--kind-color' },
  { selector: (k) => `.ai-ref--${k}`, property: '--ref-color' },
  { selector: (k) => `.codex-name--${k}`, property: '--name-color' },
  { selector: (k) => `.search-kind--${k}`, property: 'background' },
  { selector: (k) => `.timeline .timeline-kind--${k}`, property: 'background' },
]

/** The CSS for the book's own kinds (empty when it has none). Ids that aren't safe in a class name are skipped. */
export function kindStyles(kinds: readonly CustomKind[] | undefined): string {
  return (kinds ?? [])
    .filter((k) => isCustomKindId(k.id))
    .map((k) => {
      const token = (REGION_COLORS.find((c) => c.id === k.color) ?? REGION_COLORS[0]).token
      return FAMILIES.map((f) => `${f.selector(k.id)} { ${f.property}: var(${token}); }`).join('\n')
    })
    .join('\n')
}
