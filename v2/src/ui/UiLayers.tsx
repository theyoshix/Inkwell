import { useEffect } from 'react'
import { AskLayer } from './dialog/AskLayer'
import { FontsDialog } from './fonts/FontsDialog'
import { MenuLayer } from './menu/MenuLayer'
import { openContextMenu } from './menu/menuStore'
import { isEditable, hasTextSelection, textEditEntries } from './textEditMenu'
import { startMoonlight } from './sky/moonlight'
import { SkyLocationDialog } from './sky/SkyLocationDialog'
import { TooltipLayer } from './tooltip/TooltipLayer'

/**
 * Mounts the themed overlay layers once, and enforces the "no native chrome"
 * rule for right-clicks: components that want a menu call openContextMenu
 * (which marks the event handled); anything left over gets the themed text
 * menu if it's editable or has selected text, and nothing otherwise.
 *
 * Dev builds: Shift+right-click still opens the native menu (Inspect).
 */
export function UiLayers() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (e.defaultPrevented) return
      if (import.meta.env.DEV && e.shiftKey) return
      const target = e.target instanceof Element ? e.target : null
      const field = target?.closest('input, textarea, [contenteditable="true"]') ?? null
      if (isEditable(field) || hasTextSelection(field)) openContextMenu(e, textEditEntries(field))
      else e.preventDefault()
    }
    document.addEventListener('contextmenu', onContextMenu)
    return () => document.removeEventListener('contextmenu', onContextMenu)
  }, [])

  // Moonlight on the panels (skins that use it read the CSS variables).
  useEffect(() => startMoonlight(), [])

  return (
    <>
      <FontsDialog />
      <SkyLocationDialog />
      <MenuLayer />
      <AskLayer />
      <TooltipLayer />
    </>
  )
}
