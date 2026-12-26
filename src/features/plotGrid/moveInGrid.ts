/** Which way an arrow key leaves a note's field, given the caret; null while there's text left to move through. */
export function leaveBy(key: string, start: number, end: number, length: number): { row: number; column: number } | null {
  if (start !== end) return null
  if (key === 'ArrowUp' && start === 0) return { row: -1, column: 0 }
  if (key === 'ArrowDown' && start === length) return { row: 1, column: 0 }
  if (key === 'ArrowLeft' && start === 0) return { row: 0, column: -1 }
  if (key === 'ArrowRight' && start === length) return { row: 0, column: 1 }
  return null
}

/** The place `by` steps away in a grid of `rows` by `columns`, or null past its edge. */
export function stepTo(at: { row: number; column: number }, by: { row: number; column: number }, rows: number, columns: number): { row: number; column: number } | null {
  const row = at.row + by.row
  const column = at.column + by.column
  return row >= 0 && row < rows && column >= 0 && column < columns ? { row, column } : null
}
