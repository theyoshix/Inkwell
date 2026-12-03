import { useDeferredValue, useMemo, type MouseEvent } from 'react'
import type { Id } from '@/domain/types'
import { openChapterAt } from '@/features/editor/openEditor'
import { useProjectStore } from '@/features/project/projectStore'
import { codexWords, wordCounts } from '@/features/wordwatch/wordWatch'
import { Dialog, EmptyState, openMenuAt } from '@/ui'
import { dialogueLines, linesBySpeaker, setSpeaker, voiceStats, type DialogueLine } from './dialogue'
import { useDialogueStore } from './dialogueStore'
import './dialogue.css'

/** Dialogue by character: every line one character speaks, to check their voice. */
export function DialogueDialog() {
  const open = useDialogueStore((s) => s.open)
  return open ? <Dialogue /> : null
}

const HOW_TIP: Partial<Record<DialogueLine['how'], string>> = {
  guess: 'A guess: nobody is named beside it, or several are. Click “Who says it” to put it right.',
  set: 'You said who says this',
}
const percent = (share: number) => `${Math.round(share * 100)}%`
/** Most of a character's own words shown. */
const THEIR_WORDS = 10

function Dialogue() {
  const close = useDialogueStore((s) => s.close)
  const picked = useDialogueStore((s) => s.speaker)
  // The prose changes as you type elsewhere: look again once it settles.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const lines = useMemo(() => dialogueLines(project), [project])
  const groups = useMemo(() => linesBySpeaker(lines), [lines])

  // Characters with lines, most first; lines nobody is known to say last.
  const speakers = [...groups.keys()].filter((k): k is Id => k !== null && !!project.codex[k]).sort((a, b) => groups.get(b)!.length - groups.get(a)!.length)
  const unknown = groups.get(null) ?? []
  const current = picked === undefined ? (speakers[0] ?? (unknown.length ? null : undefined)) : picked
  const shown = current === undefined ? [] : (groups.get(current) ?? [])
  const stats = voiceStats(shown)
  const theirWords = [...wordCounts(shown.map((l) => l.text), codexWords(project.codex)).counts]
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, THEIR_WORDS)

  const characters = Object.values(project.codex)
    .filter((e) => e.kind === 'character')
    .sort((a, b) => a.name.localeCompare(b.name))
  const reassign = (e: MouseEvent, line: DialogueLine) => {
    const r = e.currentTarget.getBoundingClientRect()
    const put = (speaker: Id | null | undefined, label: string) => useProjectStore.getState().change((p) => setSpeaker(p, line.key, speaker), { label })
    openMenuAt(r.left, r.bottom + 4, [
      ...characters.map((c) => ({ label: c.name || 'Unnamed', checked: line.speaker === c.id, onSelect: () => put(c.id, 'say who speaks') })),
      { kind: 'separator' as const },
      { label: 'Nobody I can name', checked: line.speaker === null && line.how === 'set', onSelect: () => put(null, 'say who speaks') },
      ...(line.how === 'set' ? [{ label: 'Let Inkwell work it out', onSelect: () => put(undefined, 'forget who speaks') }] : []),
    ])
  }
  const jump = (line: DialogueLine) => {
    close()
    void openChapterAt(line.chapterId, line.from, line.to)
  }

  // Lines grouped under their chapters, in book order.
  const byChapter: { id: Id; lines: DialogueLine[] }[] = []
  for (const l of shown) {
    const last = byChapter.at(-1)
    if (last?.id === l.chapterId) last.lines.push(l)
    else byChapter.push({ id: l.chapterId, lines: [l] })
  }
  const who = (id: Id | null) => (id === null ? 'Nobody known' : project.codex[id]?.name || 'Unnamed')

  return (
    <Dialog title="Dialogue by character" onClose={close} width={820} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      {lines.length === 0 ? (
        <EmptyState title="No dialogue yet" compact>
          Lines in quotation marks show here, under the character who says them: named beside a speech verb (“said Mira”), or the one character in the paragraph.
        </EmptyState>
      ) : (
        <div className="dialogue">
          <nav className="dialogue-speakers" aria-label="Characters">
            {speakers.map((id) => (
              <SpeakerButton key={id} label={who(id)} count={groups.get(id)!.length} on={current === id} onClick={() => useDialogueStore.getState().pick(id)} />
            ))}
            {unknown.length > 0 && <SpeakerButton label="Nobody known" count={unknown.length} on={current === null} muted onClick={() => useDialogueStore.getState().pick(null)} />}
          </nav>
          <section className="dialogue-lines" aria-label={current === undefined ? 'Lines' : `${who(current)}'s lines`}>
            {shown.length === 0 ? (
              <p className="muted">{current ? `${who(current)} has no lines yet.` : 'Pick a character.'}</p>
            ) : (
              <>
                <p className="dialogue-stats">
                  {stats.lines} {stats.lines === 1 ? 'line' : 'lines'} · {stats.words.toLocaleString()} words · {stats.perLine} words a line · {percent(stats.questions)} questions · {percent(stats.exclamations)} exclamations
                </p>
                {current !== null && theirWords.length > 0 && (
                  <p className="dialogue-words">
                    <span className="muted">Words they use most:</span>{' '}
                    {theirWords.map(([w, n]) => (
                      <span key={w} className="dialogue-word" data-tip={`${n} times`}>
                        {w}
                      </span>
                    ))}
                  </p>
                )}
                {byChapter.map((group) => {
                  const index = project.chapterOrder.indexOf(group.id)
                  return (
                    <div key={group.id} className="dialogue-chapter">
                      <h3>
                        {index + 1} · {project.chapters[group.id]?.title || 'Untitled'}
                      </h3>
                      <ol>
                        {group.lines.map((line) => (
                          <li key={`${line.key}:${line.from}`} className={`dialogue-line dialogue-line--${line.how}`}>
                            <q>{line.text}</q>
                            {HOW_TIP[line.how] && (
                              <span className="dialogue-how" data-tip={HOW_TIP[line.how]}>
                                {line.how === 'guess' ? 'a guess' : 'set by you'}
                              </span>
                            )}
                            <span className="dialogue-line-actions">
                              <button className="icon-btn" onClick={(e) => reassign(e, line)} data-tip="Who says it">
                                Who?
                              </button>
                              <button className="icon-btn" onClick={() => jump(line)} aria-label="Open the line in its chapter" data-tip="Open it in its chapter">
                                →
                              </button>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )
                })}
              </>
            )}
          </section>
        </div>
      )}
    </Dialog>
  )
}

function SpeakerButton({ label, count, on, muted, onClick }: { label: string; count: number; on: boolean; muted?: boolean; onClick: () => void }) {
  return (
    <button className={['dialogue-speaker', on && 'dialogue-speaker--on', muted && 'muted'].filter(Boolean).join(' ')} aria-pressed={on} onClick={onClick}>
      <span>{label}</span>
      <span className="dialogue-count">{count}</span>
    </button>
  )
}
