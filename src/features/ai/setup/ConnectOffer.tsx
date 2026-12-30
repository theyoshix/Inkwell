import { answerPlainly } from '@/features/ai/askRequest'
import { useAiStore } from '@/features/ai/aiStore'
import { useSettingsStore } from '@/ui'
import type { ModelState } from './modelReady'

/** What the companion says while there's no model, for each way that can be. */
function sayNoModel(state: ModelState, model: string): string {
  if (state.is === 'keyless') return 'Your cloud service needs its key before I can talk with you.'
  if (state.is === 'empty') return `${state.server?.label ?? 'Your model server'} is running, but it has no models yet. Get one there and I’ll notice.`
  if (state.is === 'off' && state.chosen) return `I can’t reach your model${model ? ` (${model})` : ''}. ${state.server?.start ?? 'Start its server.'} I’ll notice when it’s there.`
  return 'To answer you I need a model: the AI I think with. It can run on this computer, for free, or be a cloud service.'
}

/**
 * In place of an empty chat's questions while there's no model to answer
 * them: what's missing, and one step to fix it. A single model found running
 * on this computer is one click away. Help works without a model, so it's
 * offered too.
 */
export function ConnectOffer({ state }: { state: ModelState }) {
  const model = useAiStore((s) => s.provider.model)
  const found = state.is === 'off' || state.is === 'empty' ? state.found : undefined
  const only = found?.models.length === 1 ? found.models[0] : undefined
  return (
    <div className="ai-connect" role="status">
      <p>
        {sayNoModel(state, model)}
        {found && ` ${found.server.label} is running here with ${only ?? `${found.models.length} models`}.`}
      </p>
      <div className="ai-connect-do">
        {found && only ? (
          <button className="primary" onClick={() => useAiStore.getState().setProvider({ kind: 'openai-compatible', baseUrl: found.server.baseUrl, model: only })}>
            Use it
          </button>
        ) : (
          <button className="primary" onClick={() => useSettingsStore.getState().open('model')}>
            {found ? 'Choose a model…' : state.is === 'off' && !state.chosen ? 'Connect a model…' : 'Model settings…'}
          </button>
        )}
        <button className="ai-chip" onClick={() => answerPlainly('What can you do?')}>
          What can you do?
        </button>
      </div>
    </div>
  )
}
