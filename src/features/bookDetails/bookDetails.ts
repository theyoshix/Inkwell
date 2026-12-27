/**
 * What a finished book says about itself beyond its chapters (kept in
 * `Project.bookDetails`): subtitle, publisher, ISBNs, cover, and the pages
 * before and after the story. A page exists when it has text. Pure
 * functions; the window is BookDetailsDialog.tsx.
 */
import { usedImagesOnly } from '@/domain/images'
import type { BookDetails, Project } from '@/domain/types'
import { imageMime, type CoverImage } from '@/features/export/options'
import { dataUrlToBytes } from '@/lib/images/images'

/** One of the book's own pages. */
export type BookPageId = 'copyright' | 'dedication' | 'epigraph' | 'acknowledgements' | 'aboutAuthor' | 'alsoBy'

/** A page the window offers. */
export interface BookPage {
  id: BookPageId
  label: string
  /** Before the story, or after it (where pages have their label as a title). */
  place: 'front' | 'back'
  placeholder: string
}

/** The pages, in the order a book has them. */
export const BOOK_PAGES: readonly BookPage[] = [
  { id: 'copyright', label: 'Copyright', place: 'front', placeholder: 'Copyright © …' },
  { id: 'dedication', label: 'Dedication', place: 'front', placeholder: 'For …' },
  { id: 'epigraph', label: 'Epigraph', place: 'front', placeholder: 'A line from someone else, and who said it' },
  { id: 'acknowledgements', label: 'Acknowledgements', place: 'back', placeholder: 'Who helped' },
  { id: 'aboutAuthor', label: 'About the author', place: 'back', placeholder: 'A few sentences on who you are' },
  { id: 'alsoBy', label: 'Also by', place: 'back', placeholder: 'One title to a line' },
]

/** What an export needs of the details: everything but the cover. */
export type Matter = Omit<BookDetails, 'cover'> & {
  /** What the book is about, for stores: its blurb. */
  description?: string
}

/** A page's title in the book ("Also by A. Writer"). */
export const pageTitle = (page: BookPage, author: string) => (page.id === 'alsoBy' && author.trim() ? `Also by ${author.trim()}` : page.label)

/** The pages with something on them, in one place. */
export const pagesWith = (matter: Matter | undefined, place: BookPage['place']): { page: BookPage; text: string }[] =>
  BOOK_PAGES.flatMap((page) => {
    const text = matter?.[page.id]?.trim()
    return page.place === place && text ? [{ page, text }] : []
  })

/** The book's details for an export, or undefined when it has none. */
export function matterOf(project: Project): Matter | undefined {
  const { cover: _cover, ...rest } = project.bookDetails ?? {}
  const description = project.synopses?.blurb?.trim()
  const matter: Matter = { ...rest, ...(description && { description }) }
  return Object.keys(matter).length ? matter : undefined
}

/** Change some details. What's left empty is dropped, as is a cover nothing shows any more. */
export function setDetails(project: Project, patch: Partial<BookDetails>): Project {
  const details = Object.fromEntries(Object.entries({ ...project.bookDetails, ...patch }).filter(([, value]) => value)) as BookDetails
  const { bookDetails: _old, ...rest } = project
  const next: Project = { ...rest, ...(Object.keys(details).length && { bookDetails: details }) }
  return 'cover' in patch ? { ...next, images: usedImagesOnly(next) } : next
}

/** Give the book a cover (its image is added to the project), or take it off (null). */
export function setCover(project: Project, cover: { id: string; data: string } | null): Project {
  return setDetails(cover ? { ...project, images: { ...project.images, [cover.id]: cover.data } } : project, { cover: cover?.id })
}

/** The cover's file, or null without one. Its type is told from its bytes. */
export function coverOf(project: Project): CoverImage | null {
  const data = project.bookDetails?.cover && project.images?.[project.bookDetails.cover]
  if (!data) return null
  const { bytes } = dataUrlToBytes(data)
  const mime = imageMime(bytes)
  return mime && { mime, bytes }
}

/** The usual wording of a copyright page for a novel. */
export function usualCopyright(author: string, year: number): string {
  return [
    `Copyright © ${year} ${author.trim() || '[your name]'}`,
    'All rights reserved. No part of this book may be reproduced or used in any manner without the written permission of the copyright owner, except for brief quotations in a review.',
    'This is a work of fiction. Names, characters, places and events are the product of the author’s imagination or are used fictitiously. Any resemblance to actual persons, living or dead, or actual events is coincidental.',
  ].join('\n\n')
}

/** An ISBN's digits, if it's a valid one (10 or 13 digits, whose last checks the others). */
export function isbnDigits(isbn: string): string | null {
  const digits = isbn.replace(/^\s*isbn(-1[03])?:?/i, '').replace(/[\s-]/g, '').toUpperCase()
  const sum = (weight: (i: number) => number) => [...digits].reduce((n, d, i) => n + (d === 'X' ? 10 : Number(d)) * weight(i), 0)
  if (/^97[89]\d{10}$/.test(digits)) return sum((i) => (i % 2 ? 3 : 1)) % 10 === 0 ? digits : null
  if (/^\d{9}[\dX]$/.test(digits)) return sum((i) => 10 - i) % 11 === 0 ? digits : null
  return null
}

/** The copyright page's text with the format's own ISBN under it, or '' for no page. */
export function copyrightText(matter: Matter | undefined, format: 'print' | 'ebook'): string {
  const text = matter?.copyright?.trim()
  if (!text) return ''
  const isbn = (format === 'print' ? matter?.isbn : matter?.isbnEbook)?.trim().replace(/^isbn(-1[03])?:?\s*/i, '')
  return isbn ? `${text}\n\nISBN ${isbn}` : text
}
