import { Select } from '@/ui'
import { PROVIDER_PRESETS, type ProviderKind } from './providers'
import { useAiStore } from './aiStore'

/** Model settings form (preset, API style, URL, model, key) shown from Lunaris's ⚙ button. */
export function ProviderSettings() {
  const provider = useAiStore((s) => s.provider)
  const setProvider = useAiStore((s) => s.setProvider)

  return (
    <div className="ai-settings">
      <label>
        Preset
        <Select
          value=""
          placeholder="Choose a preset…"
          options={PROVIDER_PRESETS.map((p, i) => ({ value: String(i), label: p.label }))}
          onChange={(i) => {
            const preset = PROVIDER_PRESETS[Number(i)]
            if (preset) setProvider({ ...preset.config, apiKey: provider.apiKey })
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
        API key <span className="muted">(not saved yet; local models don't need one)</span>
        <input type="password" value={provider.apiKey ?? ''} onChange={(e) => setProvider({ apiKey: e.target.value })} />
      </label>
    </div>
  )
}
