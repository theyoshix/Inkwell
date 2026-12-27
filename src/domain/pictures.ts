/**
 * Pictures and new pages in a chapter's text. Both are blocks of their own
 * among the paragraphs, so they move with the writing round them rather than
 * belonging to a page number.
 *
 * A picture's data is with the project's other images, under an id of its own
 * sort (`pic_…`). Snapshots, versions and the page's undo can all bring a
 * picture back into the text, so these are kept once they've been added.
 */
import type { Id } from './types'

/** The picture block's name in a chapter's content. */
export const PICTURE = 'picture'
/** The new-page block's name: what follows it starts at the top of a page. */
export const PAGE_BREAK = 'pageBreak'

/** Where a picture stands: among the words, or on a page to itself out to the edges. */
export type PictureSize = 'text' | 'page'

/** The narrowest a picture among the words can be, in percent of the text's width. */
export const LEAST_SHARE = 10
/** What the "Small" button makes a picture. */
export const SMALL_SHARE = 50

/** A picture's width in percent, whole and within bounds. */
export const clampShare = (share: number) => Math.round(Math.min(100, Math.max(LEAST_SHARE, share)))

/** What a picture block says. */
export interface PictureInfo {
  /** Its data's id in `Project.images`. */
  image: Id
  /** The file it came from. */
  name: string
  size: PictureSize
  /** How wide it is among the words, in percent of the text's width. Kept, but not used, while it fills a page. */
  share: number
  /** Set under it. A full page has no room for one. */
  caption: string
  /** What it shows, for people who can't see it. */
  alt: string
  /** Its own size, in pixels. */
  w: number
  h: number
}

/** A picture block's attributes, whatever state they're in. */
export function readPicture(attrs: Record<string, unknown> | undefined): PictureInfo {
  const text = (v: unknown) => (typeof v === 'string' ? v : '')
  const side = (v: unknown) => (Number(v) > 0 ? Number(v) : 1)
  const { size, share } = attrs ?? {}
  return {
    image: text(attrs?.image), name: text(attrs?.name), size: size === 'page' ? size : 'text',
    // "small" is how the first ones were saved.
    share: size === 'small' ? SMALL_SHARE : Number(share) > 0 ? clampShare(Number(share)) : 100,
    caption: text(attrs?.caption), alt: text(attrs?.alt), w: side(attrs?.w), h: side(attrs?.h),
  }
}

/** Whether an image is one from the text (see the file comment). */
export const isPictureId = (id: Id) => id.startsWith('pic_')

/** The images that came from the text. */
export const picturesOf = (images: Record<Id, string> | undefined): Record<Id, string> =>
  Object.fromEntries(Object.entries(images ?? {}).filter(([id]) => isPictureId(id)))
