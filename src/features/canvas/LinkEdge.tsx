import { BaseEdge, EdgeText, getBezierPath, useInternalNode, useNodesStore, type EdgeProps, type InternalNode } from '@xyflow/react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useThemeStore } from '@/ui'
import { arch, fanLayout, fanStep, pathOf, type Curve, type FanData, type Size } from './linkFan'
import { routeAround, STRAY } from './linkRoute'
import { useLinkFanStore } from './linkFanStore'
import { curveOf, labelSpot } from './linkLabel'
import type { Box } from './regions'

/**
 * A link between two cards: React Flow's curve, with its label beside the
 * line instead of across it (see linkLabel.ts). One of several between the
 * same two cards is a `FanEdge`.
 */
export function LinkEdge(props: EdgeProps) {
  const fan = (props.data as { fan?: FanData } | undefined)?.fan
  return fan ? <FanEdge {...props} fan={fan} /> : <OneLink {...props} later={(props.data as { later?: string } | undefined)?.later} />
}

const boxOf = (node: InternalNode | undefined): Box[] =>
  node?.measured.width && node.measured.height ? [{ ...node.internals.positionAbsolute, w: node.measured.width, h: node.measured.height }] : []

/**
 * A link's course between its two cards, around any others in its way. A
 * card being dragged isn't in the way until it's put down, so lines don't
 * jump about as it passes.
 */
function useCourse({ source, target, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps, label: Size): string {
  const [straight] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })
  // As text, so a line is only worked out again when something near it really moves.
  const others = useNodesStore((s) => {
    const [left, right] = [Math.min(sourceX, targetX) - STRAY, Math.max(sourceX, targetX) + STRAY]
    const [top, bottom] = [Math.min(sourceY, targetY) - STRAY, Math.max(sourceY, targetY) + STRAY]
    const near: Box[] = []
    for (const node of s.nodeLookup.values()) {
      if (node.id === source || node.id === target || node.type === 'region' || node.dragging) continue
      const [box] = boxOf(node)
      if (box && box.x < right && box.x + box.w > left && box.y < bottom && box.y + box.h > top) near.push(box)
    }
    return JSON.stringify(near)
  })
  const free = !!(data as { free?: boolean } | undefined)?.free
  const own = [...boxOf(useInternalNode(source)), ...boxOf(useInternalNode(target))]
  const ends = JSON.stringify(free ? own : [])
  const { w, h } = label
  return useMemo(() => {
    const curve = curveOf(straight)
    if (!curve) return straight
    const both = JSON.parse(ends) as Box[]
    const course = routeAround(curve, JSON.parse(others) as Box[], both.length === 2 ? [both[0], both[1]] : undefined, { w, h })
    return course === curve ? straight : pathOf(course)
  }, [straight, others, ends, w, h])
}

function OneLink(props: EdgeProps & { later?: string }) {
  const { sourceX, sourceY, targetX, targetY, label, later, style, interactionWidth } = props
  const wrap = useRef<SVGGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0, below: 0 })
  // Measured again when the words change, or the skin (its label face changes the size too).
  const skin = useThemeStore((s) => s.theme.id)
  useLayoutEffect(() => {
    // Its words, and under them what it turns into later in the story.
    const boxes = [...(wrap.current?.querySelectorAll('text') ?? [])].map((t) => t.getBBox())
    if (boxes.length) setSize({ w: Math.max(...boxes.map((b) => b.width)), h: boxes.reduce((h, b) => h + b.height, 0), below: later ? boxes.at(-1)!.height : 0 })
  }, [label, later, skin])
  const path = useCourse(props, size)
  const curve = label || later ? curveOf(path) : null
  const spot = curve ? labelSpot(curve, size) : { x: (sourceX + targetX) / 2, y: (sourceY + targetY) / 2 }
  return (
    <>
      <BaseEdge path={path} style={style} interactionWidth={interactionWidth} />
      {(label || later) && (
        <g ref={wrap}>
          {/* No backing: nothing runs behind it. A new skin draws it afresh, since React Flow only measures it once. */}
          {label && <EdgeText key={skin} x={spot.x} y={spot.y - size.below / 2} label={label} labelShowBg={false} />}
          {later && (
            <text className="react-flow__edge-text link-later" textAnchor="middle" dy="0.32em" x={spot.x} y={spot.y + (size.h - size.below) / 2}>
              {later}
            </text>
          )}
        </g>
      )}
    </>
  )
}

/** Before a label has been measured. */
const guess = (label: string): Size => (label ? { w: label.length * 6, h: 12 } : { w: 0, h: 0 })
/** Room between a closed top link's label and its "+2". */
const COUNT_GAP = 6

/**
 * One of several links between two cards. Closed, only the top one is drawn,
 * with how many more there are ("sisters +2"). As the fans open the others
 * swing out from its line and every label moves to its place in the fan.
 */
function FanEdge(props: EdgeProps & { fan: FanData }) {
  const { id, source, target, style, interactionWidth, fan } = props
  const { links, index } = fan
  const label = links[index].label
  const more = links.length - 1
  const open = useLinkFanStore((s) => s.open)
  const skin = useThemeStore((s) => s.theme.id)

  const words = useRef<SVGTextElement>(null)
  const count = useRef<SVGTextElement>(null)
  const [countSize, setCountSize] = useState<Size>({ w: 14, h: 12 })
  const setSize = useLinkFanStore((s) => s.setSize)
  useLayoutEffect(() => {
    const box = words.current?.getBBox()
    setSize(id, box ? { w: box.width, h: box.height } : { w: 0, h: 0 })
    const plus = count.current?.getBBox()
    if (plus) setCountSize((was) => (Math.abs(was.w - plus.width) < 0.5 ? was : { w: plus.width, h: plus.height }))
  }, [id, label, more, skin, setSize])

  const firstLabel = useLinkFanStore((s) => (links[0].label ? s.sizes[links[0].id] : undefined)) ?? guess(links[0].label)
  const path = useCourse(props, firstLabel)
  const cards = [...boxOf(useInternalNode(source)), ...boxOf(useInternalNode(target))]
  // As text: every line in the fan works out the same layout, and only when one of these really changes.
  const labels = useLinkFanStore((s) => JSON.stringify(links.map((l) => (l.label ? (s.sizes[l.id]?.w ? s.sizes[l.id] : guess(l.label)) : guess('')))))
  const cardKey = JSON.stringify(cards)
  const { top, layout, closed } = useMemo(() => {
    const top = curveOf(path) as Curve
    const sizes = JSON.parse(labels) as Size[]
    return { top, layout: fanLayout(top, sizes, JSON.parse(cardKey) as Box[]), closed: { size: sizes[0] } }
  }, [path, labels, cardKey])

  // Closed, the top label and its count sit together beside the line.
  const own = closed.size
  const both = { w: own.w + (own.w ? COUNT_GAP : 0) + countSize.w, h: Math.max(own.h, countSize.h) }
  const rest = labelSpot([...top] as Parameters<typeof labelSpot>[0], both)
  const start = { x: rest.x - both.w / 2 + own.w / 2, y: rest.y }
  const end = layout.spots[index]
  const at = { x: start.x + (end.x - start.x) * open, y: start.y + (end.y - start.y) * open }
  const step = fanStep(index)
  const line = open >= 1 ? layout.curves[index] : arch(top, step * open * stepOf(layout.curves, top))
  // The others fade in as they leave the top link's line; their words a little later.
  const shown = index === 0 ? 1 : Math.min(1, open * 1.6)
  const said = index === 0 ? 1 : Math.max(0, open * 1.6 - 0.6)

  return (
    <g className="link-fan" style={style}>
      <g style={{ opacity: shown }}>
        <BaseEdge path={pathOf(line)} interactionWidth={interactionWidth} />
      </g>
      {label && (
        <g className="react-flow__edge-textwrapper" transform={`translate(${at.x} ${at.y})`} style={{ opacity: said }}>
          <text ref={words} className="react-flow__edge-text link-fan-label" textAnchor="middle" dy="0.32em">
            {label}
          </text>
        </g>
      )}
      {index === 0 && open < 1 && (
        <g className="react-flow__edge-textwrapper" transform={`translate(${at.x + own.w / 2 + (own.w ? COUNT_GAP : -countSize.w / 2)} ${at.y})`} style={{ opacity: 1 - open }}>
          <text ref={count} className="react-flow__edge-text link-fan-count" dy="0.32em">
            +{more}
          </text>
        </g>
      )}
    </g>
  )
}

/** How far apart a laid-out fan's lines are at their middles: from the second link, one step below the top one. */
function stepOf(curves: Curve[], top: Curve): number {
  return (Math.hypot(curves[1][1].x - top[1].x, curves[1][1].y - top[1].y) * 3) / 4
}
