import { describe, expect, it } from 'vitest'
import type { Project, StoryBeat } from '@/domain/types'
import { createProjectFromTemplate } from '@/features/project/templates'
import { STRUCTURES } from './builtins'
import { addBeat, addStructure, copyStructure, editBeat, newStructure, nextBeatAt, parseShare, readStructures, removeBeat, removeStructure, renameStructure, sameStructure } from './ownStructures'
import { activeStructure, beatPlacements, beatsOn, placeBeat, setStructure, structuresOf } from './structures'

const book = () => createProjectFromTemplate('sample', 'Test', '')
const beat = (at: number): StoryBeat => ({ id: `b${at}`, name: `Beat ${at}`, about: '', at })
const own = (p: Project) => p.structure!.own![0]

describe('your own structures', () => {
  it('are offered first, and shown once made', () => {
    const made = newStructure(' My heist ')
    const p = addStructure(book(), made)
    expect(activeStructure(p)?.name).toBe('My heist')
    expect(structuresOf(p).map((s) => s.id).slice(0, 2)).toEqual([made.id, 'threeAct'])
    expect(activeStructure(setStructure(p, 'mystery'))?.name).toBe('Mystery')
  })

  it('keep beats in the order they fall, and a chapter on its beat when it moves', () => {
    let p = addStructure(book(), { ...newStructure('X'), beats: [beat(0.1), beat(0.5)] })
    const id = own(p).id
    p = placeBeat(p, 'b0.1', p.chapterOrder[0])
    p = editBeat(p, id, 'b0.1', { at: 0.9, name: 'Late' })
    expect(own(p).beats.map((b) => b.id)).toEqual(['b0.5', 'b0.1'])
    expect(beatsOn(p, p.chapterOrder[0]).map((b) => b.name)).toEqual(['Late'])
    p = removeBeat(p, id, 'b0.1')
    expect(own(p).beats).toHaveLength(1)
    expect(p.structure?.beats).toEqual({})
  })

  it('copied from another take the placements along and leave the original alone', () => {
    const start = placeBeat(setStructure(book(), 'threeAct'), 'ta-midpoint', book().chapterOrder[0])
    const ch = start.chapterOrder[0]
    const placed = placeBeat(start, 'ta-midpoint', ch)
    const { project, id } = copyStructure(placed, STRUCTURES[0])
    expect(project.structure?.template).toBe(id)
    expect(beatPlacements(project).find((x) => x.chapterId)?.beat.name).toBe('Midpoint')
    const changed = renameStructure(project, id, 'Mine')
    expect(activeStructure(setStructure(changed, 'threeAct'))?.name).toBe('Three acts')
    expect(beatsOn(setStructure(changed, 'threeAct'), ch)).toHaveLength(1)
  })

  it('go with what was placed on them, leaving everything else', () => {
    const placed = placeBeat(setStructure(book(), 'threeAct'), 'ta-midpoint', book().chapterOrder[0])
    const copied = copyStructure(placed, STRUCTURES[0])
    const gone = removeStructure(copied.project, copied.id)
    expect(gone.structure?.own).toBeUndefined()
    expect(activeStructure(gone)).toBeUndefined()
    expect(Object.keys(gone.structure?.beats ?? {})).toEqual(['ta-midpoint'])
    expect(removeStructure(gone, copied.id)).toBe(gone)
  })

  it('put a new beat after the last, or in the widest gap at the end', () => {
    expect(nextBeatAt([])).toBe(0)
    expect(nextBeatAt([beat(0), beat(0.25)])).toBe(0.35)
    expect(nextBeatAt([beat(0), beat(0.2), beat(0.8), beat(0.95)])).toBe(0.5)
    const p = addStructure(book(), newStructure('X'))
    expect(own(addBeat(addBeat(p, own(p).id), own(p).id)).beats.map((b) => b.at)).toEqual([0, 0.1])
  })

  it('read a typed percentage', () => {
    expect(['25', ' 25% ', '12,5', '140', '-3'].map(parseShare)).toEqual([0.25, 0.25, 0.125, 1, 0])
    expect(['', '%', 'half'].map(parseShare)).toEqual([null, null, null])
  })

  it('read back from the computer, leaving out what is broken', () => {
    const good = { ...newStructure('Good'), beats: [beat(0.5), beat(0.1)] }
    const [read, ...more] = readStructures([good, good, null, { id: 'threeAct', name: 'No', beats: [] }, { id: 'own:x', name: 'No beats' }])
    expect(more).toEqual([])
    expect(read.beats.map((b) => b.at)).toEqual([0.1, 0.5])
    expect(readStructures({})).toEqual([])
    expect(sameStructure(read, { ...read })).toBe(true)
    expect(sameStructure(read, { ...read, name: 'Other' })).toBe(false)
  })
})
