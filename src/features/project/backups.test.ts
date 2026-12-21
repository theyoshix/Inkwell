import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { BACKUP_EVERY_MS, BACKUPS_KEPT, backupDue, backupName, backupsToRemove, fromBackup, parseBackupName, toBackup } from './backups'

describe('backup names', () => {
  it('round-trips a moment, in local time, sortable', () => {
    const at = new Date(2026, 11, 2, 14, 30, 5)
    expect(backupName(at)).toBe('2026-12-02_1430-05')
    expect(parseBackupName('2026-12-02_1430-05')?.getTime()).toBe(at.getTime())
    expect(parseBackupName('notes')).toBeNull()
  })
})

describe('when to back up', () => {
  it('backs up at the first save, then every interval', () => {
    expect(backupDue(null, 0)).toBe(true)
    expect(backupDue(0, BACKUP_EVERY_MS - 1)).toBe(false)
    expect(backupDue(0, BACKUP_EVERY_MS)).toBe(true)
  })

  it('keeps the newest, and never touches other files', () => {
    const names = Array.from({ length: BACKUPS_KEPT + 3 }, (_, i) => backupName(new Date(2026, 0, 1, 0, i, 0)))
    const gone = backupsToRemove([...names, 'readme'])
    expect(gone).toEqual(names.slice(0, 3))
  })
})

describe('what a backup holds', () => {
  const project = {
    formatVersion: 2, id: 'p', title: 'Then', author: '', chapterOrder: [], chapters: {}, codex: {}, relationships: [],
    canvas: { positions: {} }, images: { img_1: 'data:...' }, writingLog: { '2026-12-01': 10 }, dictionary: ['Wren'],
  } as Project

  it('leaves picture data and companion memories out', () => {
    expect(toBackup(project)).not.toHaveProperty('images')
    expect(toBackup({ ...project, memories: [{ id: 'm', text: 'secret', at: 0 }] })).not.toHaveProperty('memories')
  })

  it('never brings back a forgotten memory, or changes whether the chat is kept', () => {
    const old = { ...project, memories: [{ id: 'm', text: 'forgotten', at: 0 }], keepChat: true }
    const restored = fromBackup(old, { ...project, title: 'Now' })
    expect(restored.memories).toBeUndefined()
    expect(restored.keepChat).toBeUndefined()
  })

  it("restores the story but keeps today's pictures, word log and dictionary", () => {
    const now = { ...project, title: 'Now', images: { img_2: 'x' }, writingLog: { '2026-12-02': 99 }, dictionary: ['Voss'] }
    const restored = fromBackup(toBackup(project), now)
    expect(restored.title).toBe('Then')
    expect(restored.images).toEqual({ img_2: 'x' })
    expect(restored.writingLog).toEqual({ '2026-12-02': 99 })
    expect(restored.dictionary).toEqual(['Voss'])
  })
})
