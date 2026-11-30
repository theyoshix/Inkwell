import type { ChatMessage } from './providers'

/**
 * Ready the conversation for a model: many chat templates (local models
 * especially) need it to open with the writer and alternate turns. An aside
 * can open it, and can follow a reply, so turns in a row from the same side
 * are joined, and a conversation that opens with the companion gets a small
 * stage direction first.
 */
export function alternate(history: ChatMessage[]): ChatMessage[] {
  const out: ChatMessage[] = []
  for (const m of history) {
    const last = out[out.length - 1]
    if (last && last.role === m.role) out[out.length - 1] = { ...last, content: `${last.content}\n\n${m.content}` }
    else out.push({ ...m })
  }
  if (out[0]?.role === 'assistant') out.unshift({ role: 'user', content: '*keeps writing*' })
  return out
}
