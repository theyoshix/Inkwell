/**
 * Kinds of link, in one place: a plain link, the four every book has (family,
 * romance, ally, rival) and the ones the writer adds (`Project.linkKinds`).
 * Each has a tint and a line style, so kinds differ by more than color.
 * Everything that names, draws, filters or lists link kinds reads from here.
 */
import { newId, type BuiltinLinkKind, type CustomLinkKind, type CustomLinkKindId, type LineStyle, type LinkKind, type Project, type Relationship, type RegionColor } from './types'

/** The id the plain link goes by in lists and the filter (a link with no kind). */
export const PLAIN_LINK = 'link'

/** What the app knows about a kind of link. */
export interface LinkKindInfo {
  /** The kind, or `PLAIN_LINK` for a link with none. */
  id: LinkKind | typeof PLAIN_LINK
  /** Its name, capitalized ("Family", "Debt"). */
  label: string
  /** Its tint (a region color), or null for the accent a plain link is drawn in. */
  color: RegionColor | null
  line: LineStyle
  builtin: boolean
}

/** The plain link: no kind, drawn as links always were. */
export const PLAIN_LINK_INFO: LinkKindInfo = { id: PLAIN_LINK, label: 'Link', color: null, line: 'solid', builtin: true }

/** The built-in kinds, in menu order. */
export const BUILTIN_LINK_KINDS: readonly (LinkKindInfo & { id: BuiltinLinkKind })[] = [
  { id: 'family', label: 'Family', color: 'amber', line: 'bold', builtin: true },
  { id: 'romance', label: 'Romance', color: 'rose', line: 'dotted', builtin: true },
  { id: 'ally', label: 'Ally', color: 'green', line: 'dashed', builtin: true },
  { id: 'rival', label: 'Rival', color: 'violet', line: 'dash-dot', builtin: true },
]

/** The line styles, in menu order, with their names. */
export const LINE_STYLES: readonly { id: LineStyle; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'dash-dot', label: 'Dash and dot' },
  { id: 'bold', label: 'Bold' },
]

/** Whether a string has a custom link kind's form (`link_` and an id safe in CSS class names). */
export function isCustomLinkKindId(kind: string): kind is CustomLinkKindId {
  return /^link_[A-Za-z0-9_-]+$/.test(kind)
}

const fromCustom = (k: CustomLinkKind): LinkKindInfo => ({ ...k, label: k.label.trim() || 'Unnamed kind', builtin: false })

/** Every kind of link in the book: the plain link, the built-in kinds, then its own (well-formed ones only). */
export function linkKindsOf(project: Pick<Project, 'linkKinds'>): LinkKindInfo[] {
  return [PLAIN_LINK_INFO, ...BUILTIN_LINK_KINDS, ...(project.linkKinds ?? []).filter((k) => isCustomLinkKindId(k.id)).map(fromCustom)]
}

/**
 * What's known about a link's kind. No kind, or one the book no longer has
 * (removed, or from a newer file), reads as a plain link.
 */
export function linkKindInfo(project: Pick<Project, 'linkKinds'>, kind: LinkKind | undefined): LinkKindInfo {
  if (!kind) return PLAIN_LINK_INFO
  return linkKindsOf(project).find((k) => k.id === kind) ?? PLAIN_LINK_INFO
}

/** The filter's id for a link: its kind, or `PLAIN_LINK` (also for a kind the book no longer has). */
export function linkKindKey(project: Pick<Project, 'linkKinds'>, rel: Pick<Relationship, 'kind'>): string {
  return linkKindInfo(project, rel.kind).id
}

/**
 * Why a link kind's name can't be used, or null. Names must be new among the
 * book's link kinds (ignoring case), the plain "Link" included.
 */
export function linkKindLabelProblem(project: Pick<Project, 'linkKinds'>, label: string, own?: LinkKind): string | null {
  const name = label.trim()
  if (!name) return 'Give the kind a name.'
  const twin = linkKindsOf(project).find((k) => k.id !== own && k.label.toLowerCase() === name.toLowerCase())
  return twin ? `There’s already a kind of link called “${twin.label}”.` : null
}

/** A new kind of link with the given name: plain tint, dashed. */
export function newLinkKind(label: string): CustomLinkKind {
  return { id: newId('link') as CustomLinkKindId, label: label.trim(), color: 'plain', line: 'dashed' }
}

/** The project with a kind of link added at the end. */
export function addLinkKind(project: Project, kind: CustomLinkKind): Project {
  return { ...project, linkKinds: [...(project.linkKinds ?? []), kind] }
}

/** The project with a kind of link changed. */
export function updateLinkKind(project: Project, id: CustomLinkKindId, patch: Partial<Omit<CustomLinkKind, 'id'>>): Project {
  return { ...project, linkKinds: (project.linkKinds ?? []).map((k) => (k.id === id ? { ...k, ...patch } : k)) }
}

/** How many links are of a kind. */
export function linksOfKind(project: Pick<Project, 'relationships'>, kind: LinkKind): number {
  return project.relationships.filter((r) => r.kind === kind).length
}

/** The project without a kind of link; its links become plain. */
export function removeLinkKind(project: Project, id: CustomLinkKindId): Project {
  const relationships = project.relationships.map((r) => {
    if (r.kind !== id) return r
    const { kind: _gone, ...plain } = r
    return plain
  })
  return { ...project, relationships, linkKinds: (project.linkKinds ?? []).filter((k) => k.id !== id) }
}
