import { describe, expect, it } from 'vitest'
import { imagesInUse, usedImagesOnly } from './images'
import type { Project } from './types'

const project = {
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: ['c'], relationships: [], canvas: { positions: {} },
  codex: { a: { id: 'a', kind: 'character', name: 'a', aliases: [], summary: '', fields: {}, image: 'img_face' } },
  chapters: { c: { id: 'c', title: 'c', synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc' }, image: 'img_strip' } },
  regions: { r: { id: 'r', label: '', color: 'plain', size: { w: 1, h: 1 }, map: 'img_map' }, plain: { id: 'plain', label: '', color: 'plain', size: { w: 1, h: 1 } } },
  research: [{ id: 'rs', kind: 'image', text: '', image: 'img_research', attachedTo: [], added: '' }],
  bookDetails: { cover: 'img_cover' },
  images: { img_cover: 'c', img_face: 'f', img_strip: 's', img_map: 'm', img_research: 'r', img_old: 'o' },
} satisfies Project

describe('images in use', () => {
  it('counts faces, chapter strips, region maps, research pictures and the cover', () => {
    expect([...imagesInUse(project)].sort()).toEqual(['img_cover', 'img_face', 'img_map', 'img_research', 'img_strip'])
  })
  it('drops the images nothing shows', () => {
    expect(usedImagesOnly(project)).toEqual({ img_cover: 'c', img_face: 'f', img_strip: 's', img_map: 'm', img_research: 'r' })
  })
})
