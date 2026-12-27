import type { HTMLAttributes, KeyboardEvent, MouseEvent } from 'react'

/** A button on the paper itself. Not a `button`: skins style those for their own surfaces, and this one is always white. */
export function PageButton({ onClick, onKeyDown, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> & { onClick: (e: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => void }) {
  return (
    <div
      {...rest}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onClick(e)
      }}
    />
  )
}
