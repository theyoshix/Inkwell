/**
 * Kinds of link, in one place: a plain link, the four every book has (family,
 * romance, ally, rival) and the ones the writer adds (`Project.linkKinds`).
 * Each has a tint and a line style, so kinds differ by more than color.
 * Everything that names, draws, filters or lists link kinds reads from here.
 */
import { newId, type BuiltinLinkKind, type CustomLinkKind, type CustomLinkKindId, type LineStyle, type LinkColor, type LinkKind, type Project, type Relationship } from './types'

/** The id the plain link goes by in lists and the filter (a link with no kind). */
export const PLAIN_LINK = 'link'

/** What the app knows about a kind of link. */
export interface LinkKindInfo {
  /** The kind, or `PLAIN_LINK` for a link with none. */
  id: LinkKind | typeof PLAIN_LINK
  /** Its name, capitalized ("Family", "Debt"). */
  label: string
  /** Its color, or null for the accent a plain link is drawn in. */
  color: LinkColor | null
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

/** What names, colors and draws the kinds of link: the book's own kinds, and its colors for the built-in ones. */
export type LinkKindSource = Pick<Project, 'linkKinds' | 'linkKindColors'>

/** Whether a color is one the writer picked (`#rrggbb`), rather than a tint. */
export function isPickedColor(color: string): color is `#${string}` {
  return /^#[0-9a-f]{6}$/i.test(color)
}

/** Every kind of link in the book: the plain link, the built-in kinds (in the writer's colors, if they gave any), then its own (well-formed ones only). */
export function linkKindsOf(project: LinkKindSource): LinkKindInfo[] {
  const builtin = [PLAIN_LINK_INFO, ...BUILTIN_LINK_KINDS].map((k): LinkKindInfo => {
    const own = project.linkKindColors?.[k.id as BuiltinLinkKind | typeof PLAIN_LINK]
    return own ? { ...k, color: own } : k
  })
  return [...builtin, ...(project.linkKinds ?? []).filter((k) => isCustomLinkKindId(k.id)).map(fromCustom)]
}

/**
 * What's known about a link's kind. No kind, or one the book no longer has
 * (removed, or from a newer file), reads as a plain link.
 */
export function linkKindInfo(project: LinkKindSource, kind: LinkKind | undefined): LinkKindInfo {
  const kinds = linkKindsOf(project)
  return kinds.find((k) => k.id === (kind ?? PLAIN_LINK)) ?? kinds[0]
}

/** How one link is drawn: its kind, in its own color if it has one. */
export function linkInfo(project: LinkKindSource, rel: Pick<Relationship, 'kind' | 'color'>): LinkKindInfo {
  const kind = linkKindInfo(project, rel.kind)
  return rel.color ? { ...kind, color: rel.color } : kind
}

/** The filter's id for a link: its kind, or `PLAIN_LINK` (also for a kind the book no longer has). */
export function linkKindKey(project: LinkKindSource, rel: Pick<Relationship, 'kind'>): string {
  return linkKindInfo(project, rel.kind).id
}

/**
 * Why a link kind's name can't be used, or null. Names must be new among the
 * book's link kinds (ignoring case), the plain "Link" included.
 */
export function linkKindLabelProblem(project: LinkKindSource, label: string, own?: LinkKind): string | null {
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

/**
 * The project with a kind of link's color changed, built-in or its own.
 * `null` gives it back its usual one (plain, for the book's own kinds).
 */
export function setLinkKindColor(project: Project, id: LinkKindInfo['id'], color: LinkColor | null): Project {
  if (isCustomLinkKindId(id)) return updateLinkKind(project, id, { color: color ?? 'plain' })
  const { [id]: _was, ...others } = project.linkKindColors ?? {}
  const linkKindColors = color ? { ...others, [id]: color } : others
  if (Object.keys(linkKindColors).length) return { ...project, linkKindColors }
  const { linkKindColors: _none, ...rest } = project
  return rest
}

/** The colors the writer has picked for links and kinds of link in this book, each once, to offer again. */
export function pickedLinkColors(project: LinkKindSource & Pick<Project, 'relationships'>): `#${string}`[] {
  const all = [...linkKindsOf(project).map((k) => k.color), ...project.relationships.flatMap((r) => [r.color, ...(r.steps ?? []).map((s) => s.color)])]
  return [...new Set(all.flatMap((c) => (c && isPickedColor(c) ? [c.toLowerCase() as `#${string}`] : [])))]
}

/** How many links are of a kind, for any stretch of the story. */
export function linksOfKind(project: Pick<Project, 'relationships'>, kind: LinkKind): number {
  return project.relationships.filter((r) => r.kind === kind || r.steps?.some((s) => s.kind === kind)).length
}

/** The project without a kind of link; its links become plain. */
export function removeLinkKind(project: Project, id: CustomLinkKindId): Project {
  const plain = <T extends { kind?: LinkKind }>(o: T): T => {
    if (o.kind !== id) return o
    const { kind: _gone, ...rest } = o
    return rest as T
  }
  const relationships = project.relationships.map((r) => plain(r.steps ? { ...r, steps: r.steps.map(plain) } : r))
  return { ...project, relationships, linkKinds: (project.linkKinds ?? []).filter((k) => k.id !== id) }
}
