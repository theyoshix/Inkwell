import { createContext, useContext } from 'react'
import type { Id } from '@/domain/types'

/** How a card stands while another (or itself) is in focus; undefined when nothing is. */
export type FocusLevel = 'focus' | 'primary' | 'secondary' | 'dim'

/**
 * Each card's focus level, provided by the canvas. Focus lives here, not on
 * React Flow's nodes: changing nodes on every hover made React Flow measure
 * cards again (they flashed), and keeping old measurements instead left it
 * without handle positions (the lines vanished). Through context, hovering
 * only restyles the cards.
 */
export const CardFocusContext = createContext<(id: Id) => FocusLevel | undefined>(() => undefined)

/** This card's focus level, for its class (`is-focus`, `is-primary`, `is-secondary`, `is-dim`). */
export function useCardFocus(id: Id): FocusLevel | undefined {
  return useContext(CardFocusContext)(id)
}
