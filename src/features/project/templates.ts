import type { Project } from '@/domain/types'
import { newId } from '@/domain/types'
import { createSampleProject } from './sampleProject'

/** Starting points offered by the New project dialog. */
export type TemplateId = 'blank' | 'sample'

/** Template choices with labels for the New project dialog. */
export const TEMPLATES: { id: TemplateId; label: string; description: string }[] = [
  { id: 'blank', label: 'Blank novel', description: 'One empty chapter and an empty codex.' },
  { id: 'sample', label: 'Sample story', description: 'The Ember Lantern: a short book in progress, with a codex, plot threads and a timeline to explore. Ten mistakes are hidden in it, to try your model on.' },
]

/**
 * Build a new in-memory project. Always gets a fresh id, so the workspace resets.
 *
 * @param template - `blank` (one empty chapter) or `sample` (The Ember Lantern).
 * @param title - Project title; also used for the folder name.
 * @param author - May be empty.
 */
export function createProjectFromTemplate(template: TemplateId, title: string, author: string): Project {
  if (template === 'sample') {
    return { ...createSampleProject(), id: newId('prj'), title, author }
  }
  const chapterId = newId('ch')
  return {
    formatVersion: 2,
    id: newId('prj'),
    title,
    author,
    chapterOrder: [chapterId],
    chapters: {
      [chapterId]: {
        id: chapterId,
        title: 'Chapter 1',
        synopsis: '',
        status: 'draft',
        content: { type: 'doc', content: [{ type: 'paragraph' }] },
        wordCount: 0,
      },
    },
    codex: {},
    relationships: [],
    canvas: { positions: {} },
  }
}
