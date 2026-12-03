/**
 * Saved canvas views: a named place to look (a point and a zoom) plus which
 * kinds of card and link are shown there, and whether it's the Storyline
 * layout. Kept in the project (`Project.views`), so they travel with the
 * book. Pure list editing here; the canvas applies them.
 */
import { newId, type Project, type SavedView } from '@/domain/types'

/** Why a view's name can't be used, or null: it needs one, new among the book's views (ignoring case). */
export function viewNameProblem(project: Pick<Project, 'views'>, name: string, own?: string): string | null {
  const clean = name.trim()
  if (!clean) return 'Give the view a name.'
  const twin = (project.views ?? []).find((v) => v.id !== own && v.name.trim().toLowerCase() === clean.toLowerCase())
  return twin ? `There’s already a view called “${twin.name}”.` : null
}

/** What a view holds, apart from its id and name. */
export type ViewState = Omit<SavedView, 'id' | 'name'>

/** A new view of what's showing now. */
export function newView(name: string, state: ViewState): SavedView {
  return { id: newId('view'), name: name.trim(), ...copyState(state) }
}

/** A view's state, copied (so later changes to the filter never reach a saved one). */
function copyState(state: ViewState): ViewState {
  return { center: { ...state.center }, hidden: [...state.hidden], hiddenLinks: [...state.hiddenLinks], storyline: state.storyline }
}

/** The project with a view added at the end. */
export function addView(project: Project, view: SavedView): Project {
  return { ...project, views: [...(project.views ?? []), view] }
}

/** The project with a view renamed. */
export function renameView(project: Project, id: string, name: string): Project {
  return { ...project, views: (project.views ?? []).map((v) => (v.id === id ? { ...v, name: name.trim() } : v)) }
}

/** The project with a view set to what's showing now (its name kept). */
export function updateView(project: Project, id: string, state: ViewState): Project {
  return { ...project, views: (project.views ?? []).map((v) => (v.id === id ? { ...v, ...copyState(state) } : v)) }
}

/** The project without a view. */
export function removeView(project: Project, id: string): Project {
  const views = (project.views ?? []).filter((v) => v.id !== id)
  return { ...project, views: views.length ? views : undefined }
}

/**
 * Whether what's showing now still matches a view's filter and layout (the
 * camera may have moved: a view is a place to start from, not a lock).
 */
export function showsAsView(view: SavedView, state: Omit<ViewState, 'center'>): boolean {
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
  return view.storyline === state.storyline && same(view.hidden, state.hidden) && same(view.hiddenLinks, state.hiddenLinks)
}
