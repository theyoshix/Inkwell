import { pairNote, setPairNote } from '@/domain/links'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import './links.css'

/** The writer's note on two linked cards: what's between them, beyond a link's few words. Edited in place, kept for the pair whichever way it's looked at. */
export function PairNote({ from, to, names }: { from: Id; to: Id; names: string }) {
  // Straight from the store: a field being typed in can't wait for the panel around it.
  const text = useProjectStore((s) => pairNote(s.project, from, to))
  return (
    <textarea
      className="field-bare dossier-bare pair-note"
      rows={1}
      value={text}
      placeholder="What's between them? A secret, a debt, a night nobody mentions…"
      aria-label={`Note on ${names}`}
      onChange={(e) => {
        const note = e.target.value
        useProjectStore.getState().change((p) => setPairNote(p, from, to, note), { label: 'edit note', key: `pair:${[from, to].sort().join(':')}` })
      }}
    />
  )
}
