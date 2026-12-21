import { isTauri } from './env'

/**
 * Where an API key goes in a request header ("Bearer {{inkwell-api-key}}").
 * On the desktop the page never holds a saved key: a request carrying this
 * slot is sent by the native side, which fills in the key saved for that
 * request's own host and no other (src-tauri/src/keyed.rs).
 */
export const API_KEY_SLOT = '{{inkwell-api-key}}'

/** What the native side reports about a keyed request (keyed.rs `FetchEvent`). */
type FetchEvent =
  | { kind: 'head'; status: number; statusText: string; headers: [string, string][] }
  | { kind: 'chunk'; bytes: number[] }
  | { kind: 'end' }
  | { kind: 'error'; message: string }

let nextId = 1
const NO_BODY = new Set([101, 204, 205, 304])

/** A request with the key slot, sent natively; its answer streams back as an ordinary Response. */
async function keyedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const { invoke, Channel } = await import('@tauri-apps/api/core')
  if (init.body != null && typeof init.body !== 'string') throw new TypeError('Keyed requests send text bodies only.')
  const id = nextId++
  const headers = [...new Headers(init.headers).entries()]
  const stop = () => void invoke('keyed_fetch_stop', { id }).catch(() => {})
  return new Promise<Response>((resolve, reject) => {
    let stream!: ReadableStreamDefaultController<Uint8Array>
    let started = false
    let done = false
    const body = new ReadableStream<Uint8Array>({
      start: (c) => void (stream = c),
      cancel: () => {
        done = true
        stop()
      },
    })
    const fail = (err: Error) => {
      if (done) return
      done = true
      if (started) stream.error(err)
      else reject(err)
    }
    init.signal?.addEventListener('abort', () => {
      stop()
      fail(new DOMException('The request was stopped.', 'AbortError'))
    })
    const events = new Channel<FetchEvent>()
    events.onmessage = (e) => {
      if (done) return
      if (e.kind === 'head') {
        started = true
        resolve(new Response(NO_BODY.has(e.status) ? null : body, { status: e.status, statusText: e.statusText, headers: e.headers }))
      } else if (e.kind === 'chunk') {
        stream.enqueue(new Uint8Array(e.bytes))
      } else if (e.kind === 'end') {
        done = true
        stream.close()
      } else {
        fail(new TypeError(e.message))
      }
    }
    invoke('keyed_fetch', { id, url, method: init.method ?? 'GET', headers, body: init.body ?? null, events }).catch((err: unknown) => fail(new TypeError(String(err))))
  })
}

/** Whether a request carries the key slot in a header. */
export function carriesKey(init?: RequestInit): boolean {
  return [...new Headers(init?.headers).values()].some((v) => v.includes(API_KEY_SLOT))
}

/**
 * fetch() that works for local LLM servers. In Tauri the request goes through
 * the native HTTP plugin, so LM Studio / Ollama / Kobold don't need CORS
 * enabled; one carrying the API key slot goes through `keyedFetch`.
 */
export async function appFetch(input: string, init?: RequestInit): Promise<Response> {
  if (isTauri) {
    if (carriesKey(init)) return keyedFetch(input, init)
    const { fetch: tauriFetch } = await import('@tauri-apps/plugin-http')
    return tauriFetch(input, init)
  }
  return fetch(input, init)
}
