import { describe, expect, it } from 'vitest'
import { addIdeas, editIdea, EMPTY_BOARD, freeSpots, linkIdeas, moveIdeas, nameFromIdea, removeIdeas, SLOT, unlinkIdeas } from './ideas'

describe('ideas board', () => {
  it('adds ideas in rows below what is there', () => {
    const { board, ids } = addIdeas(EMPTY_BOARD, ['a', 'b'], 'writer')
    expect(ids).toHaveLength(2)
    expect(board.positions[ids[1]]).toEqual({ x: SLOT.w, y: 0 })
    expect(freeSpots(board, 1)[0]).toEqual({ x: 0, y: SLOT.h })
    expect(freeSpots(board, 1, { x: 40, y: 50 })[0]).toEqual({ x: 40, y: 50 })
  })

  it('edits, tints (plain clears) and moves', () => {
    const { board, ids } = addIdeas(EMPTY_BOARD, ['a'], 'lunaris')
    const tinted = editIdea(board, ids[0], { color: 'rose', text: 'b' })
    expect(tinted.cards[ids[0]]).toEqual({ id: ids[0], text: 'b', author: 'lunaris', color: 'rose' })
    expect(editIdea(tinted, ids[0], { color: 'plain' }).cards[ids[0]].color).toBeUndefined()
    expect(moveIdeas(board, { [ids[0]]: { x: 9, y: 9 }, nope: { x: 1, y: 1 } }).positions).toEqual({ [ids[0]]: { x: 9, y: 9 } })
    expect(editIdea(board, 'nope', { text: 'x' })).toBe(board)
  })

  it('links once either way round, and bins ideas with their links', () => {
    const { board, ids } = addIdeas(EMPTY_BOARD, ['a', 'b', 'c'], 'writer')
    const linked = linkIdeas(linkIdeas(board, ids[0], ids[1]), ids[1], ids[0])
    expect(linked.links).toHaveLength(1)
    expect(linkIdeas(board, ids[0], ids[0])).toBe(board)
    const binned = removeIdeas(linked, [ids[0]])
    expect(Object.keys(binned.cards)).toEqual([ids[1], ids[2]])
    expect(binned.links).toEqual([])
    expect(unlinkIdeas(linked, [linked.links[0].id]).links).toEqual([])
  })

  it('names an entry from the first line', () => {
    expect(nameFromIdea('The Salt Choir.\nMonks who sing to the tide.')).toBe('The Salt Choir')
    expect(nameFromIdea('what if the lantern road was once a river bed after all')).toBe('what if the lantern road was…')
  })
})
