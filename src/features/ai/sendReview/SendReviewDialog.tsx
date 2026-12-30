import type { ChatMessage } from '@/features/ai/providers'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { estimateTokens } from '@/lib/text/words'
import { Dialog } from '@/ui'
import { useSendReviewStore } from './sendReviewStore'
import './sendReview.css'

const ROLE: Record<ChatMessage['role'], string> = { system: 'Instructions and context', user: 'You', assistant: 'Earlier reply', tool: 'What came of it' }

/**
 * "Show me what's sent": a request to a cloud model, shown before it goes,
 * exactly as it will be sent (every message, and the actions offered as
 * tools). Send, don't send, or send and stop asking.
 */
export function SendReviewDialog() {
  const pending = useSendReviewStore((s) => s.queue[0])
  const more = useSendReviewStore((s) => s.queue.length - 1)
  const answer = useSendReviewStore((s) => s.answer)
  const name = useActiveCompanion().name
  if (!pending) return null
  const { messages, tools } = pending.request
  const roleLabel = (role: ChatMessage['role']) => (role === 'assistant' ? `${name} (earlier)` : ROLE[role])
  const total = messages.reduce((n, m) => n + m.content.length, 0)

  return (
    <Dialog
      key={pending.id}
      title={`Send to ${pending.host}?`}
      onClose={() => answer(false)}
      width={620}
      initialFocus="action"
      actions={
        <>
          <button onClick={() => answer(true, { stopAsking: true })} data-tip="Send this, and stop showing requests first (Settings → Model turns it back on)">
            Send, and stop asking
          </button>
          <button onClick={() => answer(false)}>Don't send</button>
          <button className="primary" onClick={() => answer(true)}>
            Send
          </button>
        </>
      }
    >
      <p className="muted send-review-lede">
        {pending.model ? `${pending.model} at ` : ''}
        {pending.host} will receive exactly this: {messages.length} {messages.length === 1 ? 'message' : 'messages'}, {total.toLocaleString()} characters (about {estimateTokens(messages.map((m) => m.content).join('\n')).toLocaleString()} tokens).
        {more > 0 && ` ${more} more ${more === 1 ? 'request is' : 'requests are'} waiting after this one.`}
      </p>
      <div className="send-review-list">
        {messages.map((m, i) => (
          <details key={i} className="send-review-msg" open={i === messages.length - 1}>
            <summary>
              <strong>{roleLabel(m.role)}</strong>
              <span className="muted">{m.content.length.toLocaleString()} characters</span>
            </summary>
            <pre className="send-review-text">{[m.content, ...(m.calls ?? []).map((c) => `${c.name} ${JSON.stringify(c.args)}`)].filter(Boolean).join('\n')}</pre>
          </details>
        ))}
        {tools?.length ? (
          <details className="send-review-msg">
            <summary>
              <strong>Things {name} may ask to do</strong>
              <span className="muted">{tools.length} actions, offered as tools</span>
            </summary>
            <pre className="send-review-text">{tools.map((t) => `${t.name}: ${t.description}`).join('\n')}</pre>
          </details>
        ) : null}
      </div>
    </Dialog>
  )
}
