import type { CSSProperties } from 'react'
import type { LinkKindInfo } from '@/domain/linkKinds'
import { linkStyleVars } from './linkStyle'

/** A short sample of a kind of link's line, for menus, lists and the filter (a legend as it goes). */
export function LineSwatch({ info }: { info: Pick<LinkKindInfo, 'color' | 'line'> }) {
  return (
    <svg className="line-swatch" width="22" height="8" viewBox="0 0 22 8" aria-hidden style={linkStyleVars(info) as CSSProperties}>
      <line x1="2" y1="4" x2="20" y2="4" />
    </svg>
  )
}
