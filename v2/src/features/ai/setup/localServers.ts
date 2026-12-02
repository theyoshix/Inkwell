/**
 * Finding model servers on this computer (LM Studio, Ollama, KoboldCpp) and
 * the models they offer, for one-click setup.
 */
import { appFetch } from '@/lib/platform/http'

/** A local server Inkwell knows how to find. */
export interface KnownServer {
  id: 'lmstudio' | 'ollama' | 'kobold'
  label: string
  baseUrl: string
  /** How to start it, when it isn't answering. */
  start: string
}

/** Servers looked for, at their usual addresses. */
export const LOCAL_SERVERS: readonly KnownServer[] = [
  { id: 'lmstudio', label: 'LM Studio', baseUrl: 'http://localhost:1234/v1', start: 'In LM Studio, open the Developer tab and start the server.' },
  { id: 'ollama', label: 'Ollama', baseUrl: 'http://localhost:11434/v1', start: 'Start the Ollama app (it runs in the background).' },
  { id: 'kobold', label: 'KoboldCpp', baseUrl: 'http://localhost:5001/v1', start: 'Start KoboldCpp with a model loaded.' },
]

/** The model names in a `/models` reply: OpenAI's `{data: [{id}]}` or Ollama's `{models: [{name}]}`. */
export function parseModelList(json: unknown): string[] {
  const o = json as { data?: { id?: unknown }[]; models?: { name?: unknown; model?: unknown }[] } | null
  const raw = Array.isArray(o?.data) ? o.data.map((m) => m?.id) : Array.isArray(o?.models) ? o.models.map((m) => m?.name ?? m?.model) : []
  return [...new Set(raw.filter((n): n is string => typeof n === 'string' && !!n.trim()))]
}

/** What a server said when asked for its models. */
export type ProbeResult = { reachable: false } | { reachable: true; status: number; models: string[] }

/**
 * Ask a server for its models (`GET <baseUrl>/models`), giving up after `timeoutMs`.
 * @param headers - Extra headers, such as an API key.
 */
export async function probeServer(baseUrl: string, opts: { timeoutMs?: number; headers?: Record<string, string>; fetchFn?: typeof appFetch } = {}): Promise<ProbeResult> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), opts.timeoutMs ?? 2000)
  try {
    const res = await (opts.fetchFn ?? appFetch)(`${baseUrl.replace(/\/+$/, '')}/models`, { headers: opts.headers, signal: abort.signal })
    let models: string[] = []
    if (res.ok) {
      try {
        models = parseModelList(await res.json())
      } catch {
        // not JSON: the server answered, but not with a list
      }
    }
    return { reachable: true, status: res.status, models }
  } catch {
    return { reachable: false }
  } finally {
    clearTimeout(timer)
  }
}
