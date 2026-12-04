import { create } from 'zustand'
import { SendHeld, setSendCheck, type PendingSend } from '@/features/ai/providers'
import { usePrefsStore } from '@/ui/prefs/prefsStore'

/** A cloud request waiting for the writer's say. */
export interface HeldSend extends PendingSend {
  id: number
}

interface SendReviewState {
  /** Requests waiting, oldest first; the dialog shows the first. */
  queue: HeldSend[]
  /** Show a request and wait for the writer: resolves to send, throws `SendHeld` not to (or if the request is cancelled meanwhile). */
  ask: (pending: PendingSend) => Promise<void>
  /** Answer the first request in the queue. `stopAsking` also turns the review off (and sends everything waiting). */
  answer: (send: boolean, opts?: { stopAsking?: boolean }) => void
}

const waiting = new Map<number, { resolve: () => void; reject: (err: unknown) => void }>()
let nextId = 1

/** What the writer said no to, as the companion would put it. */
const declined = (host: string) => new SendHeld('declined', `Not sent: you chose not to send this to ${host}.`)

/** Cloud requests held for review (Settings → Model → "Show me what's sent"). */
export const useSendReviewStore = create<SendReviewState>((set, get) => ({
  queue: [],
  ask(pending) {
    const id = nextId++
    const signal = pending.request.signal
    if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'))
    return new Promise<void>((resolve, reject) => {
      const done = () => {
        waiting.delete(id)
        signal?.removeEventListener('abort', onAbort)
        set((s) => ({ queue: s.queue.filter((q) => q.id !== id) }))
      }
      const onAbort = () => {
        done()
        reject(new DOMException('Aborted', 'AbortError'))
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      waiting.set(id, {
        resolve: () => {
          done()
          resolve()
        },
        reject: (err) => {
          done()
          reject(err)
        },
      })
      set((s) => ({ queue: [...s.queue, { ...pending, id }] }))
    })
  },
  answer(send, opts) {
    const first = get().queue[0]
    if (!first) return
    if (opts?.stopAsking) {
      usePrefsStore.getState().set({ reviewCloudSends: false })
      // Everything waiting goes, as if each had been sent.
      for (const q of get().queue) waiting.get(q.id)?.resolve()
      return
    }
    const w = waiting.get(first.id)
    if (send) w?.resolve()
    else w?.reject(declined(first.host))
  },
}))

// The app's rule for cloud requests: blocked when "local models only" is on, shown first when review is on.
setSendCheck(async (pending) => {
  const prefs = usePrefsStore.getState()
  if (prefs.localOnly) {
    throw new SendHeld('local-only', `"Local models only" is on, so nothing was sent to ${pending.host}. Choose a local model in Settings → Model, or turn the switch off there.`)
  }
  if (prefs.reviewCloudSends) await useSendReviewStore.getState().ask(pending)
})
