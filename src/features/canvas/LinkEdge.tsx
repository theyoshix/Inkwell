import { BaseEdge, EdgeText, getBezierPath, type EdgeProps } from '@xyflow/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useThemeStore } from '@/ui'
import { curveOf, labelSpot } from './linkLabel'

/**
 * A link between two cards: React Flow's curve, with its label beside the
 * line instead of across it (see linkLabel.ts).
 */
export function LinkEdge({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, label, style, interactionWidth }: EdgeProps) {
  const [path, middleX, middleY] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })
  const wrap = useRef<SVGGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  // Measured again when the words change, or the skin (its label face changes the size too).
  const skin = useThemeStore((s) => s.theme.id)
  useLayoutEffect(() => {
    const box = wrap.current?.querySelector('text')?.getBBox()
    if (box) setSize({ w: box.width, h: box.height })
  }, [label, skin])
  const curve = label ? curveOf(path) : null
  const spot = curve ? labelSpot(curve, size) : { x: middleX, y: middleY }
  return (
    <>
      <BaseEdge path={path} style={style} interactionWidth={interactionWidth} />
      {label && (
        <g ref={wrap}>
          {/* No backing: nothing runs behind it. A new skin draws it afresh, since React Flow only measures it once. */}
          <EdgeText key={skin} x={spot.x} y={spot.y} label={label} labelShowBg={false} />
        </g>
      )}
    </>
  )
}
