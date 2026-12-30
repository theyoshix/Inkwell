/**
 * The gate every request to a model passes through (`createProvider` wraps
 * each provider in it). Requests to a model on this computer or the writer's
 * own network always go. For anything else (a cloud service), the app can
 * install a check (`setSendCheck`) that blocks it ("local models only") or
 * shows the writer exactly what would be sent first.
 */
import { RanOut } from './thinking'
import type { ChatProvider, ChatRequest, ProviderConfig } from './types'

/** The host part of a server address, lowercased, or '' if it isn't a URL. */
export function hostOf(baseUrl: string): string {
  try {
    return new URL(baseUrl.trim()).hostname.toLowerCase().replace(/^\[|\]$/g, '')
  } catch {
    return ''
  }
}

/**
 * Whether a server is on this computer or the writer's own network:
 * localhost, loopback and private addresses (10.x, 172.16–31.x, 192.168.x,
 * link-local, IPv6 unique-local), and `.local` / `.localhost` / `.lan` /
 * `.home.arpa` names. Anything else counts as a cloud service, including an
 * address that can't be read.
 */
export function isLocalServer(baseUrl: string): boolean {
  const host = hostOf(baseUrl)
  if (!host) return false
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0') return true
  if (/\.(localhost|local|lan|home\.arpa)$/.test(host)) return true
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])]
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)
  }
  // IPv6 unique-local (fc00::/7) and link-local (fe80::/10).
  return /^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host)
}

/**
 * A request that wasn't sent on purpose: blocked by "local models only", or
 * the writer chose not to send it. Its message is meant to be shown as is.
 */
export class SendHeld extends Error {
  /** Why: blocked by the switch, or turned down in the review. */
  readonly reason: 'local-only' | 'declined'
  constructor(reason: 'local-only' | 'declined', message: string) {
    super(message)
    this.name = 'SendHeld'
    this.reason = reason
  }
}

/** What a cloud request is about to send, for the check to look at. */
export interface PendingSend {
  host: string
  model: string
  request: ChatRequest
}

/** Decides whether a cloud request may go: resolves to send it, throws `SendHeld` (or aborts) not to. */
export type SendCheck = (pending: PendingSend) => Promise<void>

let check: SendCheck | null = null

/** Install the app's check for cloud requests (or `null` to let everything through, as in tests). */
export function setSendCheck(fn: SendCheck | null): void {
  check = fn
}

/** Wrap a provider so each request to a cloud server passes the installed check first. */
export function gated(provider: ChatProvider, config: ProviderConfig): ChatProvider {
  return {
    async *streamChat(req) {
      if (check && !isLocalServer(config.baseUrl)) await check({ host: hostOf(config.baseUrl) || config.baseUrl, model: config.model, request: req })
      yield* provider.streamChat(req)
    },
  }
}

/**
 * The words for a failed model request outside the chat: the message of a
 * held request, or of a model that ran out of room, as it is; else "Couldn't reach the model: …".
 */
export function modelErrorText(err: unknown): string {
  if (err instanceof SendHeld || err instanceof RanOut) return err.message
  return `Couldn't reach the model: ${err instanceof Error ? err.message : String(err)}`
}
