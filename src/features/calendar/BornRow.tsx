import { useState } from 'react'
import type { CodexEntry, Id } from '@/domain/types'
import { patchEntry } from '@/features/codex/entryActions'
import { useProjectStore } from '@/features/project/projectStore'
import { ageAt, calendarOf, chapterDay, dateText, parseBorn } from './calendar'

/**
 * When a character was born, first among their details once the book has a
 * calendar, with their age at the chapter the card looks at.
 */
export function BornRow({ entry, asOf }: { entry: CodexEntry; asOf: Id | null }) {
  const project = useProjectStore((s) => s.project)
  const [typed, setTyped] = useState<string | null>(null)
  const calendar = calendarOf(project)
  if (!calendar || (entry.kind !== 'character' && !entry.born)) return null

  const now = chapterDay(project, asOf)!
  const wrong = !!typed?.trim() && !parseBorn(calendar, typed, now)
  const keep = () => {
    if (typed === null) return
    const born = typed.trim() ? parseBorn(calendar, typed, now) : undefined
    // Can't be read: left as typed, marked, to be put right.
    if (born === null) return
    setTyped(null)
    if (JSON.stringify(born) !== JSON.stringify(entry.born)) patchEntry(entry.id, { born })
  }
  const age = ageAt(project, entry, asOf)
  const example = `12 ${calendar.months[0].name} ${now.year - 24}`
  return (
    <div className="detail">
      <dt className="detail-name detail-born">Born</dt>
      <dd>
        <input
          className="field-bare dossier-bare"
          value={typed ?? (entry.born ? dateText(calendar, entry.born) : '')}
          placeholder="—"
          aria-label="Born"
          aria-invalid={wrong}
          data-tip={wrong ? `Can’t read that. Try “${example}”, a year alone, or “aged 24”` : `A date (${example}), a year alone, or “aged 24”`}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={keep}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter') keep()
            if (e.key === 'Escape' && typed !== null) {
              e.stopPropagation()
              setTyped(null)
            }
          }}
        />
        {age && <span className="detail-since">{/\d$/.test(age) ? `${age} years old here` : age}</span>}
      </dd>
    </div>
  )
}
