// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'

type Listener = (e: unknown) => void
const sent: Record<string, unknown>[] = []
vi.mock('./env', () => ({ isTauri: true }))
vi.mock('@tauri-apps/api/core', () => ({
  Channel: class {
    onmessage: Listener = () => {}
  },
  invoke: async (cmd: string, args: Record<string, unknown>) => {
    sent.push({ cmd, ...args })
    if (cmd !== 'keyed_fetch') return
    const events = args.events as { onmessage: Listener }
    const bytes = (s: string) => [...new TextEncoder().encode(s)]
    events.onmessage({ kind: 'head', status: 200, statusText: 'OK', headers: [['content-type', 'text/event-stream']] })
    events.onmessage({ kind: 'chunk', bytes: bytes('data: he') })
    events.onmessage({ kind: 'chunk', bytes: bytes('llo\n\n') })
    events.onmessage({ kind: 'end' })
  },
}))
vi.mock('@tauri-apps/plugin-http', () => ({ fetch: async () => new Response('plain') }))

const { API_KEY_SLOT, appFetch } = await import('./http')

describe('requests that carry an API key', () => {
  it('go to the native side with the slot, not a key, and stream back as a Response', async () => {
    const res = await appFetch('https://api.example.com/v1/chat', { method: 'POST', headers: { Authorization: `Bearer ${API_KEY_SLOT}` }, body: '{}' })
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('data: hello\n\n')
    expect(sent[0]).toMatchObject({ cmd: 'keyed_fetch', url: 'https://api.example.com/v1/chat', method: 'POST', body: '{}' })
    expect((sent[0].headers as [string, string][]).map(([k, v]) => [k.toLowerCase(), v])).toEqual([['authorization', `Bearer ${API_KEY_SLOT}`]])
  })

  it('others use the http plugin as before', async () => {
    sent.length = 0
    expect(await (await appFetch('http://localhost:1234/v1/models')).text()).toBe('plain')
    expect(sent).toEqual([])
  })
})
