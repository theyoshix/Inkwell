import { useEffect, useState } from 'react'
import { reachError, useAiStore } from '@/features/ai/aiStore'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { readSystemInfo, type SystemInfo } from '@/lib/platform/systemInfo'
import { Select } from '@/ui'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { LOCAL_SERVERS, probeServer, type KnownServer, type ProbeResult } from './localServers'
import { describeSystem, formatGb, modelBudget, suggestModels } from './modelAdvice'
import { testConnection, type TestResult } from './testConnection'
import './setup.css'

const MARK = { true: '✓', false: '✗', null: '!' } as const

/**
 * "Test connection" under the model settings: runs `testConnection` and
 * lists each step plainly. If the server listed its models and the one in
 * settings isn't among them, offers them to pick from.
 */
export function ConnectionTest() {
  const provider = useAiStore((s) => s.provider)
  const setProvider = useAiStore((s) => s.setProvider)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<TestResult | null>(null)

  const run = async () => {
    setBusy(true)
    setResult(null)
    const r = await testConnection(useAiStore.getState().provider, { localOnly: usePrefsStore.getState().localOnly, explain: (err) => reachError(err).message })
    setResult(r)
    setBusy(false)
  }

  const others = result?.models.filter((m) => m !== provider.model) ?? []
  return (
    <div className="setup-test">
      <button onClick={() => void run()} disabled={busy}>
        {busy ? 'Testing…' : 'Test connection'}
      </button>
      {result && (
        <ul className="setup-steps" aria-label="Connection test">
          {result.steps.map((s) => (
            <li key={s.label} className={`setup-step setup-step--${String(s.ok)}`}>
              <span className="setup-mark" aria-hidden>{MARK[String(s.ok) as keyof typeof MARK]}</span>
              <span>
                <strong>{s.label}</strong>
                {s.detail && <span className="muted"> {s.detail}</span>}
              </span>
            </li>
          ))}
          {result.ok && <li className="setup-step setup-step--done">All set: your companion can talk through this model.</li>}
        </ul>
      )}
      {result && others.length > 0 && !result.models.includes(provider.model) && (
        <label className="setup-pick">
          Use one of the server's models
          <Select
            value=""
            placeholder="Choose a model…"
            options={others.map((m) => ({ value: m, label: m }))}
            onChange={(model) => {
              setProvider({ model })
              setResult(null)
            }}
          />
        </label>
      )}
    </div>
  )
}

/** Each known server's state: not looked at yet, or what it said. */
type Found = Record<KnownServer['id'], ProbeResult | 'looking'>
const LOOKING = Object.fromEntries(LOCAL_SERVERS.map((s) => [s.id, 'looking'])) as Found

/** One server found (or not) on this computer, with a way to use it. */
function ServerRow({ server, found }: { server: KnownServer; found: ProbeResult | 'looking' }) {
  const provider = useAiStore((s) => s.provider)
  const setProvider = useAiStore((s) => s.setProvider)
  const inUse = provider.kind === 'openai-compatible' && provider.baseUrl.trim().replace(/\/+$/, '') === server.baseUrl
  const models = found !== 'looking' && found.reachable ? found.models : []
  const [model, setModel] = useState('')
  const chosen = model || (inUse && models.includes(provider.model) ? provider.model : models[0]) || ''
  const connected = inUse && provider.model === chosen

  let status: string
  if (found === 'looking') status = 'Looking…'
  else if (!found.reachable) status = `Not running. ${server.start}`
  else if (!models.length) status = 'Running, but with no models yet.'
  else status = `Running, with ${models.length} ${models.length === 1 ? 'model' : 'models'}.`

  return (
    <li className="setup-server">
      <div className="setup-row-head">
        <strong>{server.label}</strong>
        {inUse && <span className="setup-badge">In use</span>}
      </div>
      <span className="muted">{status}</span>
      {models.length > 0 && (
        <div className="setup-server-use">
          <Select value={chosen} options={models.map((m) => ({ value: m, label: m }))} onChange={setModel} ariaLabel={`${server.label} model`} />
          <button className="primary" disabled={connected} onClick={() => setProvider({ kind: 'openai-compatible', baseUrl: server.baseUrl, model: chosen })}>
            {connected ? 'Connected' : 'Use this'}
          </button>
        </div>
      )}
    </li>
  )
}

/** Ask every known server for its models, reporting each as it answers. */
function lookForServers(onFound: (id: KnownServer['id'], r: ProbeResult) => void) {
  for (const s of LOCAL_SERVERS) void probeServer(s.baseUrl).then((r) => onFound(s.id, r))
}

/**
 * Settings → Model → Setup help: model servers running on this computer
 * (one click to use one), and models that should run well on it, from its
 * memory and graphics card. Nothing here is sent anywhere.
 */
export function SetupHelp() {
  const [info, setInfo] = useState<SystemInfo | null>(null)
  const [found, setFound] = useState<Found>(LOOKING)
  const [copied, setCopied] = useState('')
  const record = (id: KnownServer['id'], r: ProbeResult) => setFound((f) => ({ ...f, [id]: r }))

  useEffect(() => {
    void readSystemInfo().then(setInfo)
    lookForServers((id, r) => setFound((f) => ({ ...f, [id]: r })))
  }, [])

  const budget = info ? modelBudget(info) : null
  const picks = info ? suggestModels(budget) : []
  const copy = async (tag: string) => {
    await writeClipboardText(`ollama pull ${tag}`)
    setCopied(tag)
  }

  let fit = 'These are good places to start.'
  if (budget?.on === 'gpu') fit = `Models up to about ${formatGb(budget.gb)} run fast on the graphics card.`
  else if (budget && !info?.vramKnown) fit = `Here the graphics card's own memory can't be read, so these assume the processor: up to about ${formatGb(budget.gb)}. A good graphics card can run larger ones.`
  else if (budget) fit = `No graphics card with its own memory, so models run on the processor: slower, and best kept under ${formatGb(budget.gb)}.`

  return (
    <div className="setup-help">
      <div className="setup-section">
        <div className="setup-row-head">
          <strong>Model servers on this computer</strong>
          <button
            className="icon-btn"
            onClick={() => {
              setFound(LOOKING)
              lookForServers(record)
            }}
          >
            Look again
          </button>
        </div>
        <ul className="setup-list">
          {LOCAL_SERVERS.map((s) => (
            <ServerRow key={s.id} server={s} found={found[s.id]} />
          ))}
        </ul>
      </div>

      <div className="setup-section">
        <strong>Models that should run well here</strong>
        {!info ? (
          <span className="muted">Looking at this computer…</span>
        ) : (
          <>
            <span className="muted">
              {describeSystem(info)}. {fit}
            </span>
            <ul className="setup-list">
              {picks.map((m) => (
                <li key={m.ollama} className="setup-model">
                  <div className="setup-row-head">
                    <strong>{m.name}</strong>
                    <span className="muted">{formatGb(m.size)}</span>
                  </div>
                  <span className="muted">{m.note}</span>
                  <span className="setup-model-get">
                    <button className="icon-btn" onClick={() => void copy(m.ollama)} data-tip="Copy the command that downloads it in Ollama">
                      {copied === m.ollama ? 'Copied' : `Copy “ollama pull ${m.ollama}”`}
                    </button>
                    <span className="muted">or search “{m.lmStudio}” in LM Studio</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
