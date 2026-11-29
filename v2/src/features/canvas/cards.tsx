import { Handle, Position, type NodeProps } from '@xyflow/react'
import { moodLabel } from '@/domain/chapterStatus'
import type { ChapterNode, CodexNode } from './buildGraph'

/**
 * Canvas cards are previews only. Writing always happens in the unscaled
 * WriteView, because typing inside a zoomed canvas breaks caret, selection
 * and IME behaviour.
 */
export function ChapterCard({ data, selected }: NodeProps<ChapterNode>) {
  const { chapter, index } = data
  return (
    <div className={`card card--chapter ${selected ? 'card--selected' : ''}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="card-kicker">
        <span className={`status-dot status-dot--${chapter.status}`} /> Chapter {index + 1}
        {chapter.mood && <span className="card-mood">{moodLabel(chapter.mood)}</span>}
      </div>
      <div className="card-title">{chapter.title}</div>
      {chapter.synopsis && <p className="card-body">{chapter.synopsis}</p>}
      <div className="card-foot">{chapter.wordCount.toLocaleString()} words · double-click to write</div>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  )
}

/**
 * Canvas card for a codex entry, color-striped by kind. Click to inspect.
 * Drag from either dot onto another entry to link them with a relationship.
 */
export function CodexCard({ data, selected }: NodeProps<CodexNode>) {
  const { entry } = data
  return (
    <div className={`card card--codex card--${entry.kind} ${selected ? 'card--selected' : ''}`}>
      <Handle type="target" position={Position.Top} className="card-link" data-tip="Drag to another card to relate them" />
      <div className="card-kicker">{entry.kind}</div>
      <div className="card-title">{entry.name}</div>
      {entry.summary && <p className="card-body">{entry.summary}</p>}
      <Handle type="source" position={Position.Bottom} className="card-link" data-tip="Drag to another card to relate them" />
    </div>
  )
}
