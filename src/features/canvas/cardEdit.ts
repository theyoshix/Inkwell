import { createContext, useContext, useEffect, useRef, type RefObject } from 'react'
import type { Id } from '@/domain/types'

/** Which card's name is being typed on the card itself, and how to finish. */
export interface CardEditState {
  /** The card whose name is open for typing, if any. */
  editingId: Id | null
  /** End the edit: the typed name, or null to cancel (Escape). */
  finish: (id: Id, typed: string | null) => void
}

/** Provided by the canvas; cards read it to show their name as a field. */
export const CardEditContext = createContext<CardEditState>({ editingId: null, finish: () => {} })

/** Whether this card's name is open for typing, and how to finish. */
export function useCardEdit(id: Id): { editing: boolean; finish: (typed: string | null) => void } {
  const { editingId, finish } = useContext(CardEditContext)
  return { editing: editingId === id, finish: (typed) => finish(id, typed) }
}

let renameHandler: (() => boolean) | null = null

/** The canvas registers how to rename its selected card (null when it unmounts). */
export function setRenameHandler(fn: (() => boolean) | null): void {
  renameHandler = fn
}

/** Open the selected card's name for typing (F2). False when there's no single selected card. */
export function renameSelectedCard(): boolean {
  return renameHandler?.() ?? false
}

/**
 * The name to keep when a name edit ends, or null to leave the card as it is.
 * Nothing typed (or Escape) never removes a card, not even one made just now:
 * deleting is always done by hand.
 */
export function typedName(typed: string | null): string | null {
  return typed?.trim() || null
}

/**
 * Focus a card's field as soon as it can take it. A new card is hidden until
 * React Flow has measured it, and a hidden field can't take focus, so this
 * keeps trying briefly.
 */
export function useFocusSoon(field: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    let tries = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const focus = () => {
      field.current?.focus()
      if (document.activeElement !== field.current && tries++ < 30) timer = setTimeout(focus, 20)
    }
    focus()
    return () => clearTimeout(timer)
  }, [field])
}

/** Finish an edit once: Enter unmounts the field, and the blur that follows mustn't finish again. */
export function useFinishOnce(finish: (typed: string | null) => void): (typed: string | null) => void {
  const done = useRef(false)
  return (typed: string | null) => {
    if (done.current) return
    done.current = true
    finish(typed)
  }
}
