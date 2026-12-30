/**
 * Sending a request to a server that may not know every setting in it.
 * Servers and models differ in what they accept (some turn down a
 * temperature, some a way to switch thinking off); a setting that's turned
 * down is left out, now and from then on.
 */
import { appFetch } from '@/lib/platform/http'

/** What was turned down before, by server and model. */
const turnedDown = new Map<string, Set<string>>()

/**
 * Post `body` as JSON, leaving out an `optional` setting the server refuses.
 * @param optional - Settings that can go, each with how a refusal names it.
 * @returns the answer.
 * @throws with the status and the server's words when it fails for another reason.
 */
export async function postJson(url: string, init: { headers: Record<string, string>; signal?: AbortSignal }, body: Record<string, unknown>, optional: Record<string, RegExp>): Promise<Response & { body: ReadableStream<Uint8Array> }> {
  const key = `${url} ${String(body.model)}`
  for (;;) {
    const without = turnedDown.get(key)
    const sent = Object.fromEntries(Object.entries(body).filter(([k, v]) => v !== undefined && !without?.has(k)))
    const res = await appFetch(url, { method: 'POST', signal: init.signal, headers: { 'Content-Type': 'application/json', ...init.headers }, body: JSON.stringify(sent) })
    if (res.ok && res.body) return res as Response & { body: ReadableStream<Uint8Array> }
    const said = await res.text().catch(() => '')
    const refused = res.status === 400 || res.status === 422 ? Object.keys(optional).find((k) => k in sent && optional[k].test(said)) : undefined
    if (!refused) throw new Error(`${res.status} ${res.statusText}: ${said}`)
    turnedDown.set(key, new Set([...(without ?? []), refused]))
  }
}
