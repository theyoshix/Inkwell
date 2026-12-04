import { isTauri } from './env'

/**
 * fetch() that works for local LLM servers. In Tauri the request goes through
 * the native HTTP plugin, so LM Studio / Ollama / Kobold don't need CORS enabled.
 */
export async function appFetch(input: string, init?: RequestInit): Promise<Response> {
  if (isTauri) {
    const { fetch: tauriFetch } = await import('@tauri-apps/plugin-http')
    return tauriFetch(input, init)
  }
  return fetch(input, init)
}
