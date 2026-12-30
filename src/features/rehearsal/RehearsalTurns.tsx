import type { CSSProperties } from 'react'
import { kindInfo } from '@/domain/kinds'
import { useAiStore, type ConversationTurn } from '@/features/ai/aiStore'
import { CardFace } from '@/features/canvas/cards'
import { REGION_COLORS } from '@/features/canvas/regions'
import { editorBridge } from '@/features/editor/editorBridge'
import { useProjectStore } from '@/features/project/projectStore'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { openContextMenu } from '@/ui'
import { castNames, endRehearsal, sayInRehearsal, useRehearsal } from './rehearse'
import './rehearsal.css'

/** While a rehearsal is on, in place of what the companion sees: who's in it, where in the story, and the way out. */
export function RehearsalBar() {
  const rehearsal = useRehearsal()
  const project = useProjectStore((s) => s.project)
  if (!rehearsal) return null
  const chapter = rehearsal.chapterId ? project.chapters[rehearsal.chapterId] : undefined
  return (
    <div className="rehearsal-bar" role="status">
      <span className="rehearsal-bar-text">
        <span className="rehearsal-bar-label">Rehearsal</span> {castNames(project, rehearsal.cast)}
        {rehearsal.as && <span className="muted"> with you as {castNames(project, [rehearsal.as])}</span>}
        {chapter && <span className="muted">, as of “{chapter.title || 'Untitled'}”</span>}
      </span>
      <button onClick={endRehearsal} data-tip="Or say “End the rehearsal”. Nothing said here changes your book">
        End
      </button>
    </div>
  )
}

/** What a character said: their own face and color, never the companion's. */
export function CharacterTurn({ turn, speaker, firstOfRun, streaming, latest, canInsert }: { turn: ConversationTurn; speaker: NonNullable<ConversationTurn['speaker']>; firstOfRun: boolean; streaming: boolean; latest: boolean; canInsert: boolean }) {
  const project = useProjectStore((s) => s.project)
  const rehearsal = useRehearsal()
  const entry = project.codex[speaker.id]
  const kind = entry?.kind ?? 'character'
  const { color } = kindInfo(project, kind)
  const menu = (e: React.MouseEvent) =>
    openContextMenu(e, [
      { label: 'Copy', onSelect: () => void writeClipboardText(turn.content) },
      { label: 'Add at the cursor', disabled: !canInsert, onSelect: () => editorBridge.insertProse(turn.content) },
    ])
  return (
    <div className={`ai-row rehearsal-row ${streaming ? 'ai-row--streaming' : ''}`} style={{ '--companion': `var(${REGION_COLORS.find((c) => c.id === color)?.token ?? '--kind-character'})` } as CSSProperties}>
      {firstOfRun ? <CardFace kind={kind} name={speaker.name} image={entry?.image ? project.images?.[entry.image] : undefined} size={28} /> : <span className="ai-face-gap" />}
      <div className="ai-turn-body">
        {firstOfRun && <span className="ai-sender">{speaker.name}</span>}
        <div className="ai-bubble ai-bubble--them" onContextMenu={turn.content ? menu : undefined}>
          {turn.content ? turn.content.split(/(\*[^*\n]{2,}\*)/g).map((p, i) => (i % 2 ? <em key={i} className="ai-mannerism">{p.slice(1, -1)}</em> : p)) : '…'}
        </div>
        {latest && rehearsal && rehearsal.cast.length > 1 && <GoOn />}
      </div>
    </div>
  )
}

/** Let two in a scene go on without a direction. */
export function GoOn({ begin }: { begin?: boolean }) {
  const busy = useAiStore((s) => s.busy)
  return (
    <div className="ai-starters ai-suggestions">
      <button className="ai-chip" disabled={busy} onClick={() => sayInRehearsal()}>
        {begin ? 'Begin' : 'Go on'}
      </button>
    </div>
  )
}
