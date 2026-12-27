/**
 * Which of a project's images are in use: entry faces and art, chapter strips, region
 * maps, research pictures and the book's cover. Images nothing uses are dropped when pictures
 * change, so the project (and its images/ folder) never keeps a picture
 * nobody sees. Pictures in the text are the exception: once added they stay
 * (see pictures.ts).
 */
import { isPictureId } from './pictures'
import type { Id, Project } from './types'

/** The ids of every image something in the project shows. */
export function imagesInUse(project: Pick<Project, 'codex' | 'chapters' | 'regions' | 'research' | 'bookDetails'>): Set<Id> {
  const ids = [
    ...Object.values(project.codex).flatMap((e) => [e.image, e.art]),
    ...Object.values(project.chapters).map((c) => c.image),
    ...Object.values(project.regions ?? {}).map((r) => r.map),
    ...(project.research ?? []).map((r) => r.image),
    project.bookDetails?.cover,
  ]
  return new Set(ids.filter((id): id is Id => !!id))
}

/** The project's images, without those nothing shows (pictures from the text stay). */
export function usedImagesOnly(project: Project): Project['images'] {
  const used = imagesInUse(project)
  return Object.fromEntries(Object.entries(project.images ?? {}).filter(([id]) => used.has(id) || isPictureId(id)))
}
