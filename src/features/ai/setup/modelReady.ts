/**
 * Whether there's a model for the companion to talk through, so an empty chat
 * can offer to connect one instead of suggesting questions it can't answer.
 * Only servers on this computer or network are asked; a cloud service is never
 * contacted for this, and counts as ready once it has a key.
 */
import { useEffect, useState } from 'react'
import { isLocalServer, PROVIDER_PRESETS, type ProviderConfig } from '@/features/ai/providers'
import { useAiStore, type KeyStatus } from '@/features/ai/aiStore'
import { LOCAL_SERVERS, probeServer, type KnownServer } from './localServers'

/** What's known about the model in settings. */
export type ModelState =
  /** Still looking (a second or two at most). */
  | { is: 'looking' }
  | { is: 'ready' }
  /** Nothing answers at the address in settings. `chosen`: the writer picked this model, so its server is probably just off. */
  | { is: 'off'; chosen: boolean; server?: KnownServer; found?: FoundModels }
  /** The server answers but has no models. */
  | { is: 'empty'; server?: KnownServer; found?: FoundModels }
  /** A cloud service without its key. */
  | { is: 'keyless' }

/** Another server on this computer that has models. */
export interface FoundModels {
  server: KnownServer
  models: string[]
}

const sameAddress = (a: string, b: string) => a.trim().replace(/\/+$/, '').toLowerCase() === b.trim().replace(/\/+$/, '').toLowerCase()

/** Models that can chat: servers list the ones that only index text too. */
export const chatModels = (models: string[]) => models.filter((m) => !/embed|rerank/i.test(m))

/**
 * Look for the model in settings.
 * @param probe - How to ask a server for its models (tests pass their own).
 */
export async function findModel(provider: ProviderConfig, keyStatus: KeyStatus, probe: typeof probeServer = probeServer): Promise<ModelState> {
  if (!isLocalServer(provider.baseUrl)) return keyStatus === 'none' && !provider.apiKey ? { is: 'keyless' } : keyStatus === 'loading' ? { is: 'looking' } : { is: 'ready' }
  const at = await probe(provider.baseUrl)
  // An answer that isn't a list (a key wanted, a server with no such page) is still a server: let the chat say what's wrong, if anything is.
  if (at.reachable && (at.status !== 200 || at.models.length)) return { is: 'ready' }
  const server = LOCAL_SERVERS.find((s) => sameAddress(s.baseUrl, provider.baseUrl))
  const others = await Promise.all(LOCAL_SERVERS.filter((s) => s !== server).map(async (s) => ({ server: s, answer: await probe(s.baseUrl) })))
  const found = others.map(({ server: s, answer }) => ({ server: s, models: answer.reachable ? chatModels(answer.models) : [] })).find((f) => f.models.length)
  if (at.reachable) return { is: 'empty', server, found }
  const start = PROVIDER_PRESETS[0].config
  return { is: 'off', chosen: !sameAddress(provider.baseUrl, start.baseUrl) || provider.model !== start.model, server, found }
}

/** How often to look again while there's no model, so starting one is noticed. */
const LOOK_AGAIN_MS = 8000

/** The state of the model in settings, looked up again until there is one (and when you come back to the window). */
export function useModelState(): ModelState {
  const provider = useAiStore((s) => s.provider)
  const keyStatus = useAiStore((s) => s.keyStatus)
  const [state, setState] = useState<ModelState>({ is: 'looking' })
  useEffect(() => {
    let over = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let turn = 0
    const look = async () => {
      const mine = ++turn
      clearTimeout(timer)
      const next = await findModel(provider, keyStatus)
      if (over || mine !== turn) return
      setState((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next))
      if (next.is === 'off' || next.is === 'empty') timer = setTimeout(() => (document.hidden ? undefined : void look()), LOOK_AGAIN_MS)
    }
    const back = () => void look()
    void look()
    window.addEventListener('focus', back)
    return () => {
      over = true
      clearTimeout(timer)
      window.removeEventListener('focus', back)
    }
  }, [provider, keyStatus])
  return state
}
