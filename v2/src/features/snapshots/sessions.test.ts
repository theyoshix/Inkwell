import { describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/react'
import type { Snapshot } from '@/domain/types'
import { keepRecentSessions, SESSIONS_KEPT, sittingChange } from './sessions'

const doc = (text: string): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
const snap = (id: string, text: string, session?: string): Snapshot => ({
  id, chapterId: 'c', takenAt: `2026-12-0${id.length}T10:00:00Z`, label: id, title: 'C', content: doc(text), wordCount: 1, ...(session ? { session } : {}),
})

describe('sittings', () => {
  const now = doc('now')
  // Newest first: this sitting's start, a hand-taken snapshot, the last sitting's start, an older one.
  const list = [snap('here', 'end of last', 'S3'), snap('mine', 'hand'), snap('last', 'start of last', 'S2'), snap('older', 'old', 'S1')]

  it('compare this sitting from where it began to now', () => {
    expect(sittingChange(list, now, 'this', 'S3')).toEqual({ before: doc('end of last'), after: now, since: list[0].takenAt })
    expect(sittingChange(list.slice(1), now, 'this', 'S3')).toBeUndefined()
  })

  it('compare the last sitting from its start to where this one began, or to now when untouched', () => {
    expect(sittingChange(list, now, 'last', 'S3')).toEqual({ before: doc('start of last'), after: doc('end of last'), since: list[2].takenAt })
    expect(sittingChange(list.slice(1), now, 'last', 'S3')).toMatchObject({ before: doc('start of last'), after: now })
    expect(sittingChange([snap('mine', 'hand')], now, 'last', 'S3')).toBeUndefined()
  })

  it('keep only the newest sitting snapshots, and every hand-taken one', () => {
    const many = Array.from({ length: SESSIONS_KEPT + 2 }, (_, i) => snap(`s${i}`, 't', `S${i}`))
    const kept = keepRecentSessions([snap('mine', 'hand'), ...many])
    expect(kept).toHaveLength(SESSIONS_KEPT + 1)
    expect(kept[0].label).toBe('mine')
    expect(kept.at(-1)?.label).toBe(`s${SESSIONS_KEPT - 1}`)
  })
})
