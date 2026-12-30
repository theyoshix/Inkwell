/** Tells who's interested that the writer is typing in the manuscript. */

/** Whether a key press changes the text (letters, Enter, Backspace), rather than moving about or a shortcut. */
export const isTypingKey = (e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean =>
  !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete')

/**
 * Call `fn` for every key that changes the manuscript's text.
 * @returns a function that stops it.
 */
export function onTyping(fn: (key: string) => void): () => void {
  const key = (e: KeyboardEvent) => {
    if (isTypingKey(e) && e.target instanceof Element && e.target.closest('.manuscript')) fn(e.key)
  }
  document.addEventListener('keydown', key, true)
  return () => document.removeEventListener('keydown', key, true)
}
