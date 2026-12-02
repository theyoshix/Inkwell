import { secretsArePersistent } from '@/lib/platform/secrets'
import { Select } from '@/ui'
import { PROVIDER_PRESETS, usesNativeTools, type ActionsMode, type ProviderKind } from './providers'
import { useAiStore, type KeyStatus } from './aiStore'
import { ConnectionTest } from './setup/ModelSetup'

const KEY_STATUS: Record<KeyStatus, string> = {
  none: "no key saved; local models don't need one",
  loading: 'loading…',
  saving: 'saving…',
  saved: secretsArePersistent ? 'saved in your system keychain' : 'kept until reload in the browser preview',
  error: "couldn't reach the system keychain",
}

/** Model settings form (preset, API style, URL, model, key, how actions are asked for), in Settings → Model. */
export function ProviderSettings() {
  const provider = useAiStore((s) => s.provider)
  const setProvider = useAiStore((s) => s.setProvider)
  const keyStatus = useAiStore((s) => s.keyStatus)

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
        <input type="password" value={provider.apiKey ?? ''} onChange={(e) => setProvider({ apiKey: e.target.value })} />
      </label>
      <label>
        Doing things for you{' '}
        <span className="muted">
          ({usesNativeTools(provider) ? 'using the model’s tool calling' : 'written as a short block in the reply'})
        </span>
        <Select<ActionsMode>
          value={provider.actions ?? 'auto'}
          options={[
            { value: 'auto', label: 'Automatic: tool calling for cloud services' },
            { value: 'tools', label: 'Tool calling' },
            { value: 'text', label: 'Text in the reply (works with any model)' },
          ]}
          onChange={(actions) => setProvider({ actions })}
        />
      </label>
      <ConnectionTest />
    </div>
  )
}
