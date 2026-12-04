import type { KeyboardEvent } from 'react'
import { openMenuBelow } from '../menu/menuStore'
import './select.css'

/** One choice in a Select. */
export interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectProps<T extends string> {
  value: T | ''
  options: SelectOption<T>[]
  onChange: (value: T) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
  disabled?: boolean
}

/** Themed replacement for <select>; its popup is a MenuLayer menu. */
export function Select<T extends string>({
  value, options, onChange, placeholder = 'Choose…', ariaLabel, className, disabled,
}: SelectProps<T>) {
  const current = options.find((o) => o.value === value)

  const open = (el: HTMLElement) =>
    openMenuBelow(
      el,
      options.map((o) => ({ label: o.label, checked: o.value === value, onSelect: () => onChange(o.value) })),
      true,
    )

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      open(e.currentTarget)
    }
  }

  return (
    <button
      type="button"
      className={`select ${className ?? ''}`}
      aria-haspopup="menu"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => open(e.currentTarget)}
      onKeyDown={onKeyDown}
    >
      <span className={current ? '' : 'muted'}>{current?.label ?? placeholder}</span>
      <span className="select-caret" aria-hidden>▾</span>
    </button>
  )
}
