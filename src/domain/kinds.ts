/**
 * Kinds of codex entry, in one place: the five every book has and the ones
 * the writer adds (`Project.kinds`). Everything that names, tints, shapes or
 * lists kinds reads from here, so a new kind shows up in every menu, filter
 * and face at once.
 */
import { newId, type BuiltinKind, type CodexKind, type CustomKind, type CustomKindId, type FaceShape, type Project, type RegionColor } from './types'

/** What the app knows about a kind. */
export interface KindInfo {
  id: CodexKind
  /** Its name, singular, capitalized ("Character", "Spell"). */
  label: string
  /** Its tint (a region color: each borrows a token). */
  color: RegionColor
  shape: FaceShape
  /** Details worth suggesting for its entries. */
  fields: readonly string[]
  builtin: boolean
}

/** The built-in kinds, in menu order. */
export const BUILTIN_KINDS: readonly (KindInfo & { id: BuiltinKind })[] = [
  { id: 'character', label: 'Character', color: 'rose', shape: 'circle', fields: ['Role', 'Goal', 'Fear', 'Voice', 'Appearance', 'Secret'], builtin: true },
  { id: 'location', label: 'Location', color: 'green', shape: 'rounded', fields: ['Climate', 'Who rules it', 'Mood', 'Landmarks', 'Dangers'], builtin: true },
  { id: 'item', label: 'Item', color: 'amber', shape: 'diamond', fields: ['Owner', 'Power', 'Origin', 'Cost'], builtin: true },
  { id: 'faction', label: 'Faction', color: 'violet', shape: 'hexagon', fields: ['Leader', 'Goal', 'Members', 'Allies', 'Enemies'], builtin: true },
  { id: 'lore', label: 'Lore', color: 'blue', shape: 'octagon', fields: ['Truth', 'What people believe', 'Origin'], builtin: true },
]

/** The face shapes a kind can take, in menu order, with their names. */
export const FACE_SHAPES: readonly { id: FaceShape; label: string }[] = [
  { id: 'circle', label: 'Circle' },
  { id: 'rounded', label: 'Rounded square' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'octagon', label: 'Octagon' },
]

/** Whether a kind is one of the five every book has. */
export function isBuiltinKind(kind: string): kind is BuiltinKind {
  return BUILTIN_KINDS.some((k) => k.id === kind)
}

/** Whether a string has a custom kind's form (`kind_` and an id safe in CSS class names). */
export function isCustomKindId(kind: string): kind is CustomKindId {
  return /^kind_[A-Za-z0-9_-]+$/.test(kind)
}

const fromCustom = (k: CustomKind): KindInfo => ({ ...k, label: k.label.trim() || 'Unnamed kind', builtin: false })

/** Every kind in the book: the built-in ones, then its own (well-formed ones only). */
export function kindsOf(project: Pick<Project, 'kinds'>): KindInfo[] {
  return [...BUILTIN_KINDS, ...(project.kinds ?? []).filter((k) => isCustomKindId(k.id)).map(fromCustom)]
}

/**
 * What's known about a kind. A kind the book no longer has (removed, or from
 * a newer file) reads as a plain, unnamed one rather than breaking anything.
 */
export function kindInfo(project: Pick<Project, 'kinds'>, kind: CodexKind): KindInfo {
  const builtin = BUILTIN_KINDS.find((k) => k.id === kind)
  if (builtin) return builtin
  const own = project.kinds?.find((k) => k.id === kind)
  return own ? fromCustom(own) : { id: kind, label: 'Other', color: 'plain', shape: 'octagon', fields: [], builtin: false }
}

/** A kind's name in a sentence ("Name this spell", "Delete character…"). */
export function kindNoun(info: Pick<KindInfo, 'label'>): string {
  return info.label.toLowerCase()
}

/** What to call an entry in lists and messages: its name, or "Unnamed character" until it has one. */
export function entryLabel(project: Pick<Project, 'kinds'>, entry: { name: string; kind: CodexKind }): string {
  return entry.name.trim() || `Unnamed ${kindNoun(kindInfo(project, entry.kind))}`
}

/** A kind's name after "as" or "add" ("a character", "an item", "lore"). */
export function kindWithArticle(info: Pick<KindInfo, 'id' | 'label'>): string {
  const noun = kindNoun(info)
  if (info.id === 'lore') return noun
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`
}

/** A kind's name for many ("Characters", "Lore", "Ships", "Sorceries"). */
export function kindPlural(info: Pick<KindInfo, 'id' | 'label'>): string {
  const label = info.label
  if (info.id === 'lore' || /s$/i.test(label)) return label
  if (/[^aeiou]y$/i.test(label)) return `${label.slice(0, -1)}ies`
  if (/(x|ch|sh)$/i.test(label)) return `${label}es`
  return `${label}s`
}

/**
 * Why a kind's name can't be used, or null. Names must be new among the
 * book's kinds (ignoring case), so menus never show two the same.
 */
export function kindLabelProblem(project: Pick<Project, 'kinds'>, label: string, own?: CodexKind): string | null {
  const name = label.trim()
  if (!name) return 'Give the kind a name.'
  const twin = kindsOf(project).find((k) => k.id !== own && k.label.toLowerCase() === name.toLowerCase())
  return twin ? `There’s already a kind called “${twin.label}”.` : null
}

/** A new kind with the given name: plain, a rounded face, no suggested details yet. */
export function newKind(label: string): CustomKind {
  return { id: newId('kind') as CustomKindId, label: label.trim(), color: 'plain', shape: 'rounded', fields: [] }
}

/** The project with a kind added at the end. */
export function addKind(project: Project, kind: CustomKind): Project {
  return { ...project, kinds: [...(project.kinds ?? []), kind] }
}

/** The project with a kind changed. */
export function updateKind(project: Project, id: CustomKindId, patch: Partial<Omit<CustomKind, 'id'>>): Project {
  return { ...project, kinds: (project.kinds ?? []).map((k) => (k.id === id ? { ...k, ...patch } : k)) }
}

/** How many entries are of a kind. */
export function entriesOfKind(project: Project, kind: CodexKind): number {
  return Object.values(project.codex).filter((e) => e.kind === kind).length
}

/** The project without a kind; its entries become `into` (lore, unless said otherwise). */
export function removeKind(project: Project, id: CustomKindId, into: CodexKind = 'lore'): Project {
  const codex = Object.fromEntries(Object.entries(project.codex).map(([key, e]) => [key, e.kind === id ? { ...e, kind: into } : e]))
  return { ...project, codex, kinds: (project.kinds ?? []).filter((k) => k.id !== id) }
}

/** Suggested details typed as a list ("Cost, Range; School") into names, without repeats. */
export function parseFields(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(/[,;\n]/)
    .map((f) => f.trim())
    .filter((f) => f && !seen.has(f.toLowerCase()) && seen.add(f.toLowerCase()))
}
