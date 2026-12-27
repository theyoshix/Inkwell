import { chapterName } from '@/domain/chapterStatus'
import { kindInfo } from '@/domain/kinds'
import type { Project } from '@/domain/types'
import type { CanvasNode } from './buildGraph'

/** How a note's text is cut for its name: enough to know it by. */
const NOTE_PREVIEW = 60

/**
 * The name a screen reader gives a canvas card, in place of its run-together
 * text: "Chapter 1: The Lantern Road, draft, 1,240 words, 3 from the codex
 * appear", "Character: Mira, in 2 chapters", "Note: Check the bridge
 * scene…", "Region: Act one".
 */
export function cardLabel(node: CanvasNode, project: Pick<Project, 'kinds'> = {}): string {
  switch (node.type) {
    case 'chapter': {
      const { chapter, index, cast, povs } = node.data
      const appear = cast.length === 0 ? '' : `, ${cast.length} from the codex appear${cast.length === 1 ? 's' : ''}`
      return chapterName(chapter, index) + (povs?.length ? `, seen through ${povs.join(' and ')}` : '') + appear
    }
    case 'codex': {
      const { entry, chapters } = node.data
      const kind = kindInfo(project, entry.kind).label
      const where = chapters === 0 ? 'not in a chapter yet' : `in ${chapters} chapter${chapters === 1 ? '' : 's'}`
      return `${kind}: ${entry.name.trim() || 'Unnamed'}, ${where}`
    }
    case 'note': {
      const text = node.data.note.text.replace(/\s+/g, ' ').trim()
      if (!text) return 'Note: empty'
      return `Note: ${text.length > NOTE_PREVIEW ? `${text.slice(0, NOTE_PREVIEW).trimEnd()}…` : text}`
    }
    case 'region':
      return `Region: ${node.data.region.label.trim() || 'unnamed'}${node.data.region.map ? ', with a map' : ''}`
  }
}

/**
 * What a focused card says it can do (read after its name). Cards aren't
 * deleted by key here, so this replaces React Flow's own "press delete to
 * remove it". `renameKeys` is the rename shortcut as the writer has it bound.
 */
export function cardKeysHint(renameKeys: string | undefined): string {
  const rename = renameKeys ? ` ${renameKeys} renames it.` : ''
  return `Enter opens it. Space selects it, then the arrow keys move it (Shift for bigger steps).${rename} The context menu key shows everything else.`
}

/** What a focused link between cards says it can do. */
export const LINK_KEYS_HINT = 'Enter shows every link between the two cards. Space selects the link, then Delete removes it. The context menu key shows everything else.'
