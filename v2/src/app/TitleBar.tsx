import { useEffect, useRef, useState } from 'react'
import { appWindow } from '@/lib/platform/window'
import { comboFromEvent, MoonPhase, useMenuStore, useSkyStore } from '@/ui'
import { BAR_MENUS, type BarMenu } from './menuBar'

/**
 * Frameless window title bar: the menus on the left, Inkwell's emblem (the
 * live moon at tonight's real phase) centered, and our own window buttons.
 * Everything that isn't a button drags the window (double-click maximizes).
 */
export function TitleBar() {
  const caption = useSkyStore((s) => s.caption)
  return (
    <header className="titlebar" data-tauri-drag-region data-area="menus">
      <MenuBar />
      <div className="titlebar-fill" data-tauri-drag-region />
      <div className="titlebar-brand" data-tauri-drag-region data-tip={caption || undefined}>
        <span className="titlebar-sigil" data-tauri-drag-region>
          <MoonPhase size={15} />
        </span>
        <span data-tauri-drag-region>Inkwell</span>
      </div>
      <WindowControls />
    </header>
  )
}

/**
 * File, Edit, View, Story and Help. Opening one keeps focus where it was, so
 * Edit acts on the text being edited. While one is open, pointing at another
 * switches to it; Alt+letter opens one from the keyboard (the letter is
 * underlined while Alt is held).
 */
function MenuBar() {
  const open = useMenuStore((s) => s.open)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [altHeld, setAltHeld] = useState(false)

  const show = (index: number) => {
    const el = refs.current[index]
    if (!el) return
    const focusBefore = document.activeElement
    useMenuStore.getState().show({ type: 'rect', rect: el.getBoundingClientRect() }, BAR_MENUS[index].entries(), el, focusBefore === document.body ? null : focusBefore)
  }
  // Which of our menus is open (its button carries its index).
  const owner = open?.owner
  const openIndex = owner instanceof HTMLElement && owner.classList.contains('menubar-item') ? Number(owner.dataset.menuIndex) : -1

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true)
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      const combo = comboFromEvent(e)
      const index = BAR_MENUS.findIndex((m: BarMenu) => combo === `Alt+${m.mnemonic}`)
      if (index >= 0) {
        e.preventDefault()
        show(index)
      }
    }
    const onUp = (e?: KeyboardEvent) => {
      if (!e || e.key === 'Alt') setAltHeld(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onUp)
    const onBlur = () => onUp()
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return (
    <div className="menubar" role="menubar" aria-label="Menus">
      {BAR_MENUS.map((menu, i) => (
        <button
          key={menu.label}
          ref={(el) => {
            refs.current[i] = el
          }}
          data-menu-index={i}
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={openIndex === i}
          className={openIndex === i ? 'menubar-item menubar-item--open' : 'menubar-item'}
          // Keep focus in the editor or field, so Edit works on it.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => show(i)}
          onPointerEnter={() => openIndex >= 0 && openIndex !== i && show(i)}
        >
          {altHeld ? (
            <>
              <u>{menu.label[0]}</u>
              {menu.label.slice(1)}
            </>
          ) : (
            menu.label
          )}
        </button>
      ))}
    </div>
  )
}

function WindowControls() {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!appWindow.available) return
    let unlisten: (() => void) | undefined
    const sync = () => void appWindow.isMaximized().then(setMaximized)
    sync()
    void appWindow.onResized(sync).then((u) => (unlisten = u))
    return () => unlisten?.()
  }, [])

  if (!appWindow.available) return null
  return (
    <div className="window-controls">
      <button aria-label="Minimize" onClick={() => void appWindow.minimize()}>
        <svg viewBox="0 0 10 10" aria-hidden><path d="M1 5h8" /></svg>
      </button>
      <button aria-label={maximized ? 'Restore' : 'Maximize'} onClick={() => void appWindow.toggleMaximize()}>
        {maximized
          ? <svg viewBox="0 0 10 10" aria-hidden><path d="M2.5 3.5h4v4h-4zM3.5 3.5v-1h4v4h-1" /></svg>
          : <svg viewBox="0 0 10 10" aria-hidden><path d="M1.5 1.5h7v7h-7z" /></svg>}
      </button>
      <button className="window-close" aria-label="Close" onClick={() => void appWindow.close()}>
        <svg viewBox="0 0 10 10" aria-hidden><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
      </button>
    </div>
  )
}
