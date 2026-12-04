import { useState, type KeyboardEvent } from 'react'
import { comboFromEvent, effectiveBindings, formatCombo, KEY_COMMANDS, Switch, usePrefsStore, type CommandId, type KeyCommand } from '@/ui'
import { CAMERA_KEYS, conflictsFor, FIXED_KEYS, keyCommand, needsModifier, takenBy, type KeyGroup } from '@/ui/keys/keymap'

const GROUPS: KeyGroup[] = ['Project', 'Views', 'Canvas', 'Writing', 'Search', 'Lunaris', 'App']

/** A combo waiting for the writer to confirm (it's taken by another command or by the editor). */
interface Pending {
  id: CommandId
  combo: string
  conflicts: CommandId[]
  taken?: string
}

/** Set (or with `combo` undefined, reset) one command's keys, keeping overrides minimal. */
function setBinding(id: CommandId, combo: string | null | undefined, unbind: CommandId[] = []) {
  const next = { ...usePrefsStore.getState().keybindings }
  if (combo === undefined || combo === keyCommand(id).defaultKeys) delete next[id]
  else next[id] = combo
  for (const other of unbind) next[other] = keyCommand(other).defaultKeys === null ? undefined : null
  for (const k of Object.keys(next) as CommandId[]) if (next[k] === undefined) delete next[k]
  usePrefsStore.getState().set({ keybindings: next })
}

/**
 * The shortcut guide: every command with its keys, grouped. Click a shortcut
 * and press the new keys to change it (Escape cancels); a combo another
 * command uses moves only after confirming. The editor's own keys are listed
 * at the end, fixed.
 */
export function ShortcutsSection() {
  const overrides = usePrefsStore((s) => s.keybindings)
  const canvasKeys = usePrefsStore((s) => s.canvasKeys)
  const setPrefs = usePrefsStore((s) => s.set)
  const bindings = effectiveBindings(overrides)
  const [recording, setRecording] = useState<CommandId | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  // A combo that can't be used, with why (shown under its row).
  const [refused, setRefused] = useState<{ id: CommandId; combo: string } | null>(null)

  const record = (cmd: KeyCommand, e: KeyboardEvent) => {
    // Keep every key here: not the dialog (Escape would close it), not the app's shortcuts.
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') {
      setRecording(null)
      return
    }
    const combo = comboFromEvent(e.nativeEvent)
    if (!combo) return // a modifier on its own: keep waiting
    setRecording(null)
    setRefused(null)
    if (needsModifier(combo)) return setRefused({ id: cmd.id, combo })
    if (combo === bindings[cmd.id]) return
    const conflicts = conflictsFor(cmd.id, combo, bindings)
    const taken = takenBy(combo)
    if (conflicts.length || taken) setPending({ id: cmd.id, combo, conflicts, taken })
    else setBinding(cmd.id, combo)
  }

  return (
    <div className="shortcuts">
      <div className="shortcuts-head">
        <p className="muted settings-note">Click a shortcut, then press the keys you want. Escape cancels.</p>
        <button disabled={Object.keys(overrides).length === 0} onClick={() => usePrefsStore.getState().set({ keybindings: {} })}>
          Reset all
        </button>
      </div>

      {GROUPS.map((group) => (
        <section key={group} className="settings-group">
          <h3>{group}</h3>
          <ul className="shortcut-list">
            {KEY_COMMANDS.filter((c) => c.group === group).map((cmd) => {
              const combo = bindings[cmd.id]
              const changed = cmd.id in overrides
              const isRecording = recording === cmd.id
              return (
                <li key={cmd.id} className="shortcut-row">
                  <span className="shortcut-label">
                    {cmd.label}
                    {cmd.when && <span className="muted"> · {cmd.when}</span>}
                  </span>
                  <button
                    className={isRecording ? 'shortcut-keys shortcut-keys--recording' : 'shortcut-keys'}
                    onClick={() => {
                      setPending(null)
                      setRefused(null)
                      setRecording(isRecording ? null : cmd.id)
                    }}
                    onKeyDown={isRecording ? (e) => record(cmd, e) : undefined}
                    onBlur={() => isRecording && setRecording(null)}
                    aria-label={`${cmd.label}: ${combo ? formatCombo(combo) : 'no shortcut'}. Change`}
                  >
                    {isRecording ? 'Press keys…' : combo ? <kbd>{formatCombo(combo)}</kbd> : <span className="muted">None</span>}
                  </button>
                  <span className="shortcut-actions">
                    {combo && (
                      <button className="icon-btn" data-tip="Remove this shortcut" aria-label={`Remove the shortcut for ${cmd.label}`} onClick={() => setBinding(cmd.id, null)}>
                        ×
                      </button>
                    )}
                    {changed && (
                      <button className="icon-btn" data-tip={cmd.defaultKeys ? `Back to ${formatCombo(cmd.defaultKeys)}` : 'Back to none'} aria-label={`Reset the shortcut for ${cmd.label}`} onClick={() => setBinding(cmd.id, undefined)}>
                        ↺
                      </button>
                    )}
                  </span>
                  {refused?.id === cmd.id && (
                    <div className="shortcut-confirm" role="alert">
                      <span>
                        <kbd>{formatCombo(refused.combo)}</kbd> on its own would fire while you type. Add Ctrl or Alt (or use F1 to F12).
                      </span>
                      <button onClick={() => setRefused(null)}>OK</button>
                    </div>
                  )}
                  {pending?.id === cmd.id && (
                    <div className="shortcut-confirm" role="alert">
                      <span>
                        <kbd>{formatCombo(pending.combo)}</kbd>{' '}
                        {pending.conflicts.length
                          ? `is the shortcut for ${pending.conflicts.map((c) => keyCommand(c).label).join(', ')}. Move it here?`
                          : `is the editor's ${pending.taken} shortcut; it will do both. Use it anyway?`}
                      </span>
                      <button
                        className="primary"
                        onClick={() => {
                          setBinding(pending.id, pending.combo, pending.conflicts)
                          setPending(null)
                        }}
                      >
                        {pending.conflicts.length ? 'Move' : 'Use anyway'}
                      </button>
                      <button onClick={() => setPending(null)}>Cancel</button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <section className="settings-group">
        <h3>Moving around the canvas</h3>
        <p className="muted settings-note">Like a game: hold to glide. Works whenever you're not typing.</p>
        <Switch label="Move around the canvas with the keyboard" checked={canvasKeys} onChange={(on) => setPrefs({ canvasKeys: on })} />
        <ul className="shortcut-list">
          {CAMERA_KEYS.map((c) => (
            <li key={c.label} className={canvasKeys ? 'shortcut-row shortcut-row--fixed' : 'shortcut-row shortcut-row--fixed shortcut-row--off'}>
              <span className="shortcut-label">{c.label}</span>
              <span className="shortcut-keys shortcut-keys--fixed">
                {c.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>

        <h3>Editor and system</h3>
        <p className="muted settings-note">These are built in and can't be changed.</p>
        <ul className="shortcut-list">
          {FIXED_KEYS.map((f) => (
            <li key={f.keys} className="shortcut-row shortcut-row--fixed">
              <span className="shortcut-label">{f.label}</span>
              <span className="shortcut-keys shortcut-keys--fixed">
                <kbd>{formatCombo(f.keys)}</kbd>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
