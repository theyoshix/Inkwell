import { createContext, useContext } from 'react'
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
 * What finishing a name edit does. A brand-new card left without a name was
 * never really made, so it goes away; an existing card keeps its old name
 * unless a new one was typed.
 */
export function editOutcome(isNew: boolean, typed: string | null): { action: 'rename'; name: string } | { action: 'remove' } | { action: 'keep' } {
  const name = typed?.trim() ?? ''
  if (name) return { action: 'rename', name }
  return isNew ? { action: 'remove' } : { action: 'keep' }
}
