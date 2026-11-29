/**
 * Lunaris's moods, shown in the background field (when the skin has one and
 * the writer hasn't turned reactions off). Imported once by the app shell.
 *
 * - thinking: slow wave fronts sweep out from her panel toward the page
 * - talking: gentle ripples from her avatar while the reply streams
 * - happy: one brighter ripple when she's done
 * - concerned: a hot flash when something went wrong
 */
import { emitFieldEvent } from '@/ui'
import { useAvatarStore, type AvatarMood } from './avatarStore'

let timer: ReturnType<typeof setInterval> | undefined

function react(mood: AvatarMood) {
  clearInterval(timer)
  timer = undefined
  if (mood === 'thinking') {
    emitFieldEvent({ kind: 'pulse', from: 'lunaris' })
    timer = setInterval(() => emitFieldEvent({ kind: 'pulse', from: 'lunaris' }), 1800)
  } else if (mood === 'talking') {
    emitFieldEvent({ kind: 'ripple', from: 'lunaris', strength: 0.25 })
    timer = setInterval(() => emitFieldEvent({ kind: 'ripple', from: 'lunaris', strength: 0.22 }), 1400)
  } else if (mood === 'happy') {
    emitFieldEvent({ kind: 'ripple', from: 'lunaris', strength: 0.45 })
  } else if (mood === 'concerned') {
    emitFieldEvent({ kind: 'heat', from: 'lunaris' })
  }
}

const unsubscribe = useAvatarStore.subscribe((state, prev) => {
  if (state.mood !== prev.mood) react(state.mood)
})

// Hot reload in development: drop this copy's subscription before the next one starts.
import.meta.hot?.dispose(() => {
  unsubscribe()
  clearInterval(timer)
})
