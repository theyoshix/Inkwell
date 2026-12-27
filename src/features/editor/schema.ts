import StarterKit from '@tiptap/starter-kit'
import type { Extensions } from '@tiptap/react'
import { CommentMark } from '@/features/comments/commentMark'
import { Note } from '@/features/notes/noteNode'
import { PageBreak, Picture } from './pictures'
import { SceneBreak } from './sceneBreak'

/**
 * The extensions that define the manuscript's document schema: which nodes
 * and marks a chapter can contain. Anything that parses or produces chapter
 * content (the editor, tests, future importers) must use this same list, or
 * content it doesn't know about is silently dropped.
 *
 * Comments are marks (see features/comments), so they belong here too, as do
 * notes (features/notes). Scene breaks replace StarterKit's horizontal rule
 * (same node name) to carry an id. Pictures and new pages are blocks too.
 *
 * Behaviour-only extensions (Typography, Spellcheck) are added by the editor
 * itself; they don't change the schema.
 */
export const manuscriptSchema: Extensions = [StarterKit.configure({ horizontalRule: false }), SceneBreak, CommentMark, Note, Picture, PageBreak]
