// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import { useAiStore } from '@/features/ai/aiStore'
import { PROVIDER_PRESETS } from '@/features/ai/providers'
import { useSettingsStore } from '@/ui'
import { ConnectOffer } from './ConnectOffer'
import type { ProbeResult } from './localServers'
import { chatModels, findModel, type ModelState } from './modelReady'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const fresh = PROVIDER_PRESETS[0].config
/** Servers by port: the models each lists; any other port is off. */
const running = (byPort: Record<string, string[]>) => vi.fn(async (url: string): Promise<ProbeResult> => {
  const models = byPort[new URL(url).port]
  return models ? { reachable: true, status: 200, models } : { reachable: false }
})

describe('finding the model', () => {
  it('is ready when the server in settings lists models', async () => {
    expect(await findModel(fresh, 'none', running({ 1234: ['gemma'] }))).toEqual({ is: 'ready' })
  })

  it('tells a model never connected from one whose server is off', async () => {
    expect(await findModel(fresh, 'none', running({}))).toMatchObject({ is: 'off', chosen: false })
    expect(await findModel({ ...fresh, model: 'gemma-4-12b' }, 'none', running({}))).toMatchObject({ is: 'off', chosen: true, server: { id: 'lmstudio' } })
  })

  it('finds another server on this computer, leaving out models that cannot chat', async () => {
    const state = await findModel(fresh, 'none', running({ 1234: [], 11434: ['nomic-embed-text', 'gemma3:12b'] }))
    expect(state).toMatchObject({ is: 'empty', found: { server: { id: 'ollama' }, models: ['gemma3:12b'] } })
    expect(chatModels(['bge-reranker', 'qwen3'])).toEqual(['qwen3'])
  })

  it('never contacts a cloud service: it needs only its key', async () => {
    const probe = running({})
    const cloud = { ...fresh, baseUrl: 'https://openrouter.ai/api/v1' }
    expect(await findModel(cloud, 'none', probe)).toEqual({ is: 'keyless' })
    expect(await findModel(cloud, 'loading', probe)).toEqual({ is: 'looking' })
    expect(await findModel({ ...cloud, apiKey: 'k' }, 'saved', probe)).toEqual({ is: 'ready' })
    expect(probe).not.toHaveBeenCalled()
  })
})

describe('the offer to connect one', () => {
  const show = async (state: ModelState) => {
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () => root.render(<ConnectOffer state={state} />))
    return { host, button: (label: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === label), end: () => act(async () => root.unmount()) }
  }

  it('opens the model settings, and offers Help, which needs no model', async () => {
    const { button, end } = await show({ is: 'off', chosen: false })
    await act(async () => button('Connect a model…')!.click())
    expect(useSettingsStore.getState().section).toBe('model')
    await act(async () => button('What can you do?')!.click())
    expect(useAiStore.getState().turns.at(-1)?.help).toBeTruthy()
    await end()
  })

  it('connects the one model it found in a click', async () => {
    const server = { id: 'ollama' as const, label: 'Ollama', baseUrl: 'http://localhost:11434/v1', start: '' }
    const { button, end } = await show({ is: 'off', chosen: false, found: { server, models: ['gemma3:12b'] } })
    await act(async () => button('Use it')!.click())
    expect(useAiStore.getState().provider).toMatchObject({ baseUrl: server.baseUrl, model: 'gemma3:12b' })
    await end()
  })
})
