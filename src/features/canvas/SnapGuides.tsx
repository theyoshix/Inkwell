import { ViewportPortal } from '@xyflow/react'
import type { SnapGuide } from './snapping'

/** The lines a dragged card has caught on, a hairline at any zoom. */
export function SnapGuides({ guides, zoom }: { guides: SnapGuide[]; zoom: number }) {
  if (!guides.length) return null
  /** A little past the cards at each end, so the line shows beyond them. */
  const past = 12 / zoom
  return (
    <ViewportPortal>
      {guides.map((g) => {
        const length = g.to - g.from + past * 2
        const thick = 1 / zoom
        const place = g.axis === 'x' ? { left: g.at - thick / 2, top: g.from - past, width: thick, height: length } : { left: g.from - past, top: g.at - thick / 2, width: length, height: thick }
        return <div key={g.axis} className="snap-guide" style={place} aria-hidden />
      })}
    </ViewportPortal>
  )
}
