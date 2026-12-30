import { API_KEY_SLOT } from '@/lib/platform/http'
import { secretsArePersistent } from '@/lib/platform/secrets'
import { Select } from '@/ui'
import { PROVIDER_PRESETS, usesNativeTools, type ActionsMode, type ProviderKind } from './providers'
import { useAiStore, type KeyStatus } from './aiStore'
import { formatTokens, WINDOW_SIZES, type ContextWindow } from './context/window'
import { ConnectionTest } from './setup/ModelSetup'

const KEY_STATUS: Record<KeyStatus, string> = {
  none: "no key saved; local models don't need one",
  loading: 'loading…',
  saving: 'saving…',
  saved: secretsArePersistent ? 'saved in your system keychain' : 'kept until reload in the browser preview',
  error: "couldn't reach the system keychain",
}

/** What the context window setting says about the size in use: "4k, from LM Studio, as loaded". */
function windowNote(w: ContextWindow): string {
  if (w.source === 'set') return `${formatTokens(w.tokens)}, as set; match it to the model's setting`
  return `${formatTokens(w.tokens)}, ${w.note ?? (w.source === 'detected' ? 'detected' : 'a guess')}`
}

/** Model settings form (preset, API style, URL, model, key, how actions are asked for), in Settings → Model. */
export function ProviderSettings() {
  const provider = useAiStore((s) => s.provider)
  const setProvider = useAiStore((s) => s.setProvider)
  const keyStatus = useAiStore((s) => s.keyStatus)
  const contextWindow = useAiStore((s) => s.contextWindow)

  return (
    <div className="model-settings">
      <label>
        Preset
        <Select
          value=""
          placeholder="Choose a preset…"
          options={PROVIDER_PRESETS.map((p, i) => ({ value: String(i), label: p.label }))}
          onChange={(i) => {
            const preset = PROVIDER_PRESETS[Number(i)]
            // No apiKey here: each server's key is loaded from the keychain.
            if (preset) setProvider({ ...preset.config })
          }}
        />
      </label>
      <label>
        API style
        <Select<ProviderKind>
          value={provider.kind}
          options={[
            { value: 'openai-compatible', label: 'OpenAI-compatible' },
            { value: 'anthropic', label: 'Anthropic' },
          ]}
          onChange={(kind) => setProvider({ kind })}
        />
      </label>
      <label>Base URL<input value={provider.baseUrl} onChange={(e) => setProvider({ baseUrl: e.target.value })} /></label>
      <label>Model<input value={provider.model} onChange={(e) => setProvider({ model: e.target.value })} /></label>
      <label>
        API key <span className={keyStatus === 'error' ? 'ai-key-error' : 'muted'}>({KEY_STATUS[keyStatus]})</span>
        {/* A saved key never comes back to the page: the field shows only that one is saved; typing replaces it. */}
        <span className="model-key-row">
          <input
            type="password"
            value={provider.apiKey === API_KEY_SLOT ? '' : (provider.apiKey ?? '')}
            placeholder={provider.apiKey === API_KEY_SLOT ? 'Saved (type to replace it)' : undefined}
            onChange={(e) => setProvider({ apiKey: e.target.value })}
          />
          {provider.apiKey === API_KEY_SLOT && (
            <button type="button" onClick={() => setProvider({ apiKey: '' })} data-tip="Delete this server's key from the keychain">
              Remove
            </button>
          )}
        </span>
      </label>
      <label>
        Doing things for you{' '}
        <span className="muted">
          ({usesNativeTools(provider) ? 'using the model’s tool calling' : 'written as a short block in the reply'})
        </span>
        <Select<ActionsMode>
          value={provider.actions ?? 'auto'}
          options={[
            { value: 'auto', label: 'Automatic: tool calling if the model can' },
            { value: 'tools', label: 'Tool calling' },
            { value: 'text', label: 'Text in the reply (works with any model)' },
          ]}
          onChange={(actions) => setProvider({ actions })}
        />
      </label>
      <label>
        Thinking before it answers{' '}
        <span className="muted">(for models that do)</span>
        <Select<'auto' | 'off'>
          value={provider.thinking ?? 'auto'}
          options={[
            { value: 'auto', label: 'In conversation only: better answers, slower' },
            { value: 'off', label: 'Never: quicker (local models)' },
          ]}
          onChange={(thinking) => setProvider({ thinking: thinking === 'off' ? 'off' : undefined })}
        />
      </label>
      <label>
        Context window{' '}
        <span className="muted">({windowNote(contextWindow)})</span>
        <Select<string>
          value={provider.contextWindow ? String(provider.contextWindow) : 'auto'}
          options={[
            { value: 'auto', label: 'Automatic' },
            ...WINDOW_SIZES.map((n) => ({ value: String(n), label: `${formatTokens(n)} tokens` })),
          ]}
          onChange={(v) => setProvider({ contextWindow: v === 'auto' ? undefined : Number(v) })}
        />
      </label>
      <ConnectionTest />
    </div>
  )
}
