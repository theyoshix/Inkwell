import type { Id } from '@/domain/types'

/** What a click on a card does to the canvas. */
export interface CardClick {
  /** The card whose links light up from now on (null: none). */
  focus: Id | null
  /** The entry the open details panel turns to; absent when the panel is left alone. */
  inspect?: Id
}

/**
 * A click on a card: it lights up what the card is linked to, or puts the
 * light out again. It never opens the details panel (a double-click, Enter or
 * the codex does), but one that's already open follows to the entry clicked,
 * so the panel and the light agree.
 *
 * `clicks` is the event's `detail`: the second click of a double-click
 * changes nothing, as the double-click itself comes next. `adding` is Ctrl,
 * Cmd or Shift, held to select several.
 */
export function cardClick(
  card: { id: Id; isEntry: boolean },
  now: { focus: Id | null; inspected: Id | null },
  { clicks = 1, adding = false } = {},
): CardClick {
  if (clicks > 1) return { focus: now.focus }
  if (card.isEntry && now.inspected && now.inspected !== card.id && !adding) return { focus: card.id, inspect: card.id }
  return { focus: now.focus === card.id ? null : card.id }
}
