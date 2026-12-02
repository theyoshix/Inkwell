/**
 * "Test connection" in Settings → Model: checks the model settings step by
 * step and says plainly what's wrong and what to do. The steps:
 *
 *   1. the address reads as one (and isn't blocked by "local models only");
 *   2. the server answers, and which models it has (OpenAI-compatible servers);
 *   3. the model named in settings is one of them;
 *   4. a tiny request ("reply with OK") gets an answer.
 *
 * The last step is a real request, so it goes through the send gate like any other.
 */
import { createProvider, hostOf, isLocalServer, type ProviderConfig } from '@/features/ai/providers'
import { appFetch } from '@/lib/platform/http'
import { LOCAL_SERVERS, probeServer } from './localServers'

/** One step's outcome: passed, failed, or a warning (`ok: null`) that didn't stop the test. */
export interface TestStep {
  label: string
  ok: boolean | null
  detail?: string
}

/** The whole test: whether the model answered, each step, and the server's models if it listed them. */
export interface TestResult {
  ok: boolean
  steps: TestStep[]
  models: string[]
}

/** What the test needs from outside, so it can be tried without a server. */
export interface TestDeps {
  fetchFn?: typeof appFetch
  provider?: typeof createProvider
  /** Whether "local models only" is on. */
  localOnly?: boolean
  /** Plain words for a failed request (`reachError` in the app). */
  explain?: (err: unknown) => string
}

/** How long the tiny request may take (a local model may be loading). */
const REPLY_TIMEOUT_MS = 60_000

/** Run the test for a model configuration. Never throws. */
export async function testConnection(config: ProviderConfig, deps: TestDeps = {}): Promise<TestResult> {
  const steps: TestStep[] = []
  const done = (ok: boolean, models: string[] = []): TestResult => ({ ok, steps, models })
  const explain = deps.explain ?? ((err: unknown) => (err instanceof Error ? err.message : String(err)))

  const host = hostOf(config.baseUrl)
  if (!host) {
    steps.push({ label: 'The address', ok: false, detail: `“${config.baseUrl || '(empty)'}” isn't a web address. It should look like http://localhost:1234/v1.` })
    return done(false)
  }
  const local = isLocalServer(config.baseUrl)
  if (deps.localOnly && !local) {
    steps.push({ label: 'The address', ok: false, detail: `${host} is a cloud service, and "Local models only" is on, so it wasn't contacted.` })
    return done(false)
  }
  steps.push({ label: 'The address', ok: true, detail: local ? `${host}, on this computer or your network` : `${host}, a cloud service` })

  let models: string[] = []
  if (config.kind === 'openai-compatible') {
    const known = LOCAL_SERVERS.find((s) => hostOf(s.baseUrl) === host && new URL(s.baseUrl).port === new URL(config.baseUrl).port)
    const probe = await probeServer(config.baseUrl, { fetchFn: deps.fetchFn, timeoutMs: 4000, headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : undefined })
    if (!probe.reachable) {
      steps.push({
        label: 'The server',
        ok: false,
        detail: local
          ? `Nothing answered at ${new URL(config.baseUrl).host}. Is the server running? ${known ? known.start : 'Start your model server, then test again.'}`
          : `Couldn't reach ${host}. Check the address and your internet connection.`,
      })
      return done(false)
    }
    if (probe.status === 401 || probe.status === 403) {
      steps.push({ label: 'The server', ok: false, detail: config.apiKey ? `${host} turned the API key down. Check it's the right key for this service.` : `${host} needs an API key. Paste yours into the API key field.` })
      return done(false)
    }
    models = probe.models
    if (probe.status >= 200 && probe.status < 300) {
      if (!models.length) {
        steps.push({ label: 'The server', ok: false, detail: local ? 'The server is running, but has no models. Download one (or load it, in LM Studio), then test again.' : 'The server answered, but listed no models.' })
        return done(false)
      }
      steps.push({ label: 'The server', ok: true, detail: `It answered, with ${models.length} ${models.length === 1 ? 'model' : 'models'}.` })
      const named = config.model.trim()
      if (!named) {
        steps.push({ label: 'The model', ok: false, detail: `No model is named in settings. Pick one: ${models.slice(0, 5).join(', ')}${models.length > 5 ? '…' : ''}` })
        return done(false, models)
      }
      if (!models.includes(named)) {
        steps.push({ label: 'The model', ok: null, detail: `“${named}” isn't in the server's list (${models.slice(0, 5).join(', ')}${models.length > 5 ? '…' : ''}). Some servers use whatever is loaded anyway; if the next step fails, pick one of these.` })
      } else steps.push({ label: 'The model', ok: true, detail: named })
    } else {
      // Some servers don't list models; the request below is what counts.
      steps.push({ label: 'The server', ok: null, detail: `It answered (status ${probe.status}) but didn't list its models.` })
    }
  }

  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), REPLY_TIMEOUT_MS)
  try {
    let reply = ''
    const stream = (deps.provider ?? createProvider)(config).streamChat({
      messages: [{ role: 'user', content: 'Reply with the single word OK.' }],
      maxTokens: 16,
      temperature: 0,
      signal: abort.signal,
    })
    for await (const chunk of stream) reply += chunk
    steps.push({ label: 'A reply', ok: true, detail: reply.trim() ? `The model answered: “${reply.trim().slice(0, 40)}”` : 'The model answered.' })
    return done(true, models)
  } catch (err) {
    steps.push({ label: 'A reply', ok: false, detail: abort.signal.aborted ? `No answer within ${REPLY_TIMEOUT_MS / 1000} seconds. A large model may still be loading; try again in a moment.` : explain(err) })
    return done(false, models)
  } finally {
    clearTimeout(timer)
  }
}
