import { useEffect, useState } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { onTyping } from '@/features/editor/typing'
import { usePrefsStore } from '@/ui'
import { HUSH_ENDS, mouseMoved, NOT_HUSHED, typed } from './hush'
import './hush.css'

/**
 * The app shell's classes for "Dim while typing"
 * (opt-in): the panels, the rail and the bars step back while the writer
 * types. The companion comes forward again when they have something to say.
 * @param writing whether the page is what's open; elsewhere nothing fades.
 */
export function useHush(writing: boolean): string {
  const enabled = usePrefsStore((s) => s.hushWhileTyping) && writing
  const [on, setOn] = useState(false)
  // How much had been said when it began: more means the companion spoke since.
  const [heard, setHeard] = useState(0)
  const said = useAiStore((s) => s.turns.length)
  const busy = useAiStore((s) => s.busy)

  useEffect(() => {
    if (!enabled) return
    let hush = NOT_HUSHED
    let timer: ReturnType<typeof setTimeout> | undefined
    const to = (next: typeof hush) => {
      if (next.on !== hush.on) {
        setOn(next.on)
        if (next.on) setHeard(useAiStore.getState().turns.length)
      }
      hush = next
    }
    const end = () => {
      clearTimeout(timer)
      to(NOT_HUSHED)
    }
    const stopTyping = onTyping(() => {
      to(typed(hush, performance.now()))
      clearTimeout(timer)
      timer = setTimeout(end, HUSH_ENDS)
    })
    const mouse = (e: PointerEvent) => to(mouseMoved(hush, Math.hypot(e.movementX, e.movementY)))
    // Going somewhere with the keyboard counts as wanting to see it.
    const focus = (e: FocusEvent) => {
      if (e.target instanceof Element && !e.target.closest('.manuscript')) end()
    }
    document.addEventListener('pointermove', mouse)
    document.addEventListener('pointerdown', end)
    document.addEventListener('focusin', focus)
    window.addEventListener('blur', end)
    return () => {
      stopTyping()
      end()
      document.removeEventListener('pointermove', mouse)
      document.removeEventListener('pointerdown', end)
      document.removeEventListener('focusin', focus)
      window.removeEventListener('blur', end)
    }
  }, [enabled])

  if (!enabled) return ''
  return ['shell--can-hush', on && 'shell--hushed', on && (busy || said > heard) && 'shell--spoken-to'].filter(Boolean).join(' ')
}
