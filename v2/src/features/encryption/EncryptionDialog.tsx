import { useState, type ReactNode } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { newRecoveryKey, passwordProblem } from '@/lib/crypto/sealing'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { saveFile } from '@/lib/platform/saveFile'
import { Dialog, Switch } from '@/ui'
import { changeProjectPassword, decryptProject, encryptProject, setRemembered, tryUnlock, useEncryptionStore } from './encryptionStore'
import './encryption.css'

const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** A labelled password field. */
function PasswordField({ label, value, onChange, onEnter, first }: { label: string; value: string; onChange: (v: string) => void; onEnter?: () => void; first?: boolean }) {
  return (
    <label className="crypt-field">
      <span>{label}</span>
      <input type="password" value={value} autoComplete="off" autoFocus={first} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onEnter?.())} />
    </label>
  )
}

/** A new password typed twice, and why it won't do (or null). */
function newPasswordProblem(password: string, again: string): string | null {
  return passwordProblem(password) ?? (password !== again ? 'The two passwords aren’t the same.' : null)
}

/**
 * File → Encryption…: encrypt the open project with a password (and a
 * recovery key), or, once it is, change the password, remember it on this
 * computer, or make the project plain again.
 */
export function EncryptionDialog() {
  const open = useEncryptionStore((s) => s.open)
  return open ? <Encryption /> : null
}

function Encryption() {
  const close = useEncryptionStore((s) => s.close)
  const header = useEncryptionStore((s) => s.header)
  const hasFolder = useProjectStore((s) => s.location !== null)
  const series = useProjectStore((s) => !!s.project.series)
  const syncing = useProjectStore((s) => !!s.project.markdownSync)
  const what = series ? 'series' : 'project'

  let body: ReactNode
  if (!hasFolder) body = <p className="crypt-note">Save the {what} in a folder first (File → Save as…).</p>
  else if (header === undefined) body = <p className="muted">Looking…</p>
  else if (header === null) body = <TurnOn what={what} />
  else body = <Encrypted what={what} />

  return (
    <Dialog title="Encryption" onClose={close} width={520} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="crypt">
        {body}
        {hasFolder && header !== undefined && syncing && (
          <p className="crypt-problem" role="note">
            The Markdown folder is on: its copies of the chapters (markdown/ in the project’s folder) are plain text, encrypted or not. Turn it off under File →
            Markdown folder… and delete that folder to keep the chapters private.
          </p>
        )}
      </div>
    </Dialog>
  )
}

/** The project isn't encrypted: choose a password, keep the recovery key, encrypt. */
function TurnOn({ what }: { what: string }) {
  const [step, setStep] = useState<'intro' | 'password' | 'recovery'>('intro')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [recovery] = useState(newRecoveryKey)
  const [kept, setKept] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [failed, setFailed] = useState('')
  const title = useProjectStore((s) => s.project.series?.title ?? s.project.title)
  const problem = newPasswordProblem(password, again)

  if (step === 'intro') {
    return (
      <>
        <p className="crypt-note">
          Encrypting keeps this {what}’s files unreadable without its password: chapters, codex, notes, pictures, snapshots, backups and versions. Inkwell asks
          for the password each time it opens the {what}.
        </p>
        <p className="crypt-note muted">Exports are written as plain files, as they are now.</p>
        <div>
          <button className="primary" onClick={() => setStep('password')}>
            Encrypt this {what}…
          </button>
        </div>
      </>
    )
  }
  if (step === 'password') {
    return (
      <>
        <PasswordField label="Password" value={password} onChange={setPassword} first />
        <PasswordField label="Type it again" value={again} onChange={setAgain} onEnter={() => !problem && setStep('recovery')} />
        {password && again && problem && <p className="crypt-problem">{problem}</p>}
        <div className="crypt-actions">
          <button onClick={() => setStep('intro')}>Back</button>
          <button className="primary" disabled={!!problem} onClick={() => setStep('recovery')}>
            Next
          </button>
        </div>
      </>
    )
  }

  const copy = async () => setNote((await writeClipboardText(recovery)) ? 'Copied.' : 'Couldn’t copy it; write it down instead.')
  const keep = async () => {
    try {
      const where = await saveFile({
        fileName: `${title} recovery key.txt`,
        data: `Recovery key for “${title}” (Inkwell)\n\n${recovery}\n\nIt opens the ${what} if its password is forgotten. Keep it somewhere safe, away from the ${what}’s folder.\n`,
        mime: 'text/plain',
        filterName: 'Text file',
        extension: 'txt',
      })
      if (where) setNote(`Saved to ${where}.`)
    } catch (err) {
      setNote(reason(err))
    }
  }
  const encrypt = async () => {
    setBusy(true)
    setFailed('')
    try {
      await encryptProject(password, recovery)
    } catch (err) {
      setFailed(reason(err))
      setBusy(false)
    }
  }
  return (
    <>
      <p className="crypt-note">
        Your recovery key opens the {what} if you forget the password. Without one or the other, nobody can open it, Inkwell included. Keep it somewhere safe,
        away from the {what}’s folder.
      </p>
      <p className="crypt-recovery" aria-label="Recovery key">
        {recovery}
      </p>
      <div className="crypt-actions crypt-actions--start">
        <button onClick={() => void copy()}>Copy</button>
        <button onClick={() => void keep()}>Save as a file…</button>
        {note && <span className="muted crypt-small">{note}</span>}
      </div>
      <Switch label="I’ve kept the recovery key somewhere safe" checked={kept} onChange={setKept} />
      {failed && (
        <p className="new-project-error" role="alert">
          {failed}
        </p>
      )}
      <div className="crypt-actions">
        <button disabled={busy} onClick={() => setStep('password')}>
          Back
        </button>
        <button className="primary" disabled={!kept || busy} onClick={() => void encrypt()}>
          {busy ? 'Encrypting…' : `Encrypt the ${what}`}
        </button>
      </div>
    </>
  )
}

/** The project is encrypted: remember, change the password, or turn it off. */
function Encrypted({ what }: { what: string }) {
  const remembered = useEncryptionStore((s) => s.remembered)
  const [form, setForm] = useState<'none' | 'change' | 'remove'>('none')
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const [failed, setFailed] = useState('')

  const show = (next: typeof form) => {
    setForm(next)
    setCurrent('')
    setPassword('')
    setAgain('')
    setFailed('')
    setDone('')
  }
  const run = async (work: () => Promise<void>, message: string) => {
    setBusy(true)
    setFailed('')
    try {
      await work()
      show('none')
      setDone(message)
    } catch (err) {
      setFailed(reason(err))
    } finally {
      setBusy(false)
    }
  }
  const problem = newPasswordProblem(password, again)

  return (
    <>
      <p className="crypt-note">
        <strong>This {what} is encrypted.</strong> Its files can’t be read without the password or the recovery key.
      </p>
      <Switch label="Remember the password on this computer" checked={remembered} onChange={(on) => void run(() => setRemembered(on), on ? 'It opens without asking on this computer.' : 'It asks for the password again next time.')} />
      {done && <p className="crypt-note muted">{done}</p>}
      {form === 'none' && (
        <div className="crypt-actions crypt-actions--start">
          <button onClick={() => show('change')}>Change password…</button>
          <button onClick={() => show('remove')}>Remove encryption…</button>
        </div>
      )}
      {form === 'change' && (
        <section className="crypt-form" aria-label="Change password">
          <PasswordField label="Current password" value={current} onChange={setCurrent} first />
          <PasswordField label="New password" value={password} onChange={setPassword} />
          <PasswordField label="Type it again" value={again} onChange={setAgain} />
          {password && again && problem && <p className="crypt-problem">{problem}</p>}
          <p className="crypt-note muted">The recovery key stays the same.</p>
          <div className="crypt-actions">
            <button disabled={busy} onClick={() => show('none')}>
              Cancel
            </button>
            <button className="primary" disabled={!current || !!problem || busy} onClick={() => void run(() => changeProjectPassword(current, password), 'Password changed.')}>
              {busy ? 'Changing…' : 'Change password'}
            </button>
          </div>
        </section>
      )}
      {form === 'remove' && (
        <section className="crypt-form" aria-label="Remove encryption">
          <p className="crypt-note">Every file of the {what} is written again as a plain file, readable by anyone with the folder.</p>
          <PasswordField label="Password" value={current} onChange={setCurrent} first />
          <div className="crypt-actions">
            <button disabled={busy} onClick={() => show('none')}>
              Cancel
            </button>
            <button className="primary danger-fill" disabled={!current || busy} onClick={() => void run(() => decryptProject(current), `The ${what} is no longer encrypted.`)}>
              {busy ? 'Removing…' : 'Remove encryption'}
            </button>
          </div>
        </section>
      )}
      {failed && (
        <p className="new-project-error" role="alert">
          {failed}
        </p>
      )}
    </>
  )
}

/** Asks for the password (or the recovery key) of an encrypted project being opened. */
export function UnlockDialog() {
  const request = useEncryptionStore((s) => s.unlock)
  return request ? <Unlock key={request.header.id} /> : null
}

function Unlock() {
  const request = useEncryptionStore((s) => s.unlock)!
  const [secret, setSecret] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState(false)

  const finish = (key: Parameters<typeof request.resolve>[0]) => {
    useEncryptionStore.setState({ unlock: null })
    request.resolve(key)
  }
  const unlock = async () => {
    if (!secret || busy) return
    setBusy(true)
    setWrong(false)
    const key = await tryUnlock(request.header, secret, recovery, remember)
    setBusy(false)
    if (key) finish(key)
    else setWrong(true)
  }
  const switchTo = (useRecovery: boolean) => {
    setRecovery(useRecovery)
    setSecret('')
    setWrong(false)
  }

  return (
    <Dialog
      title={`Unlock “${request.name}”`}
      onClose={() => finish(null)}
      width={440}
      actions={
        <>
          <button onClick={() => finish(null)}>Cancel</button>
          <button className="primary" disabled={!secret || busy} onClick={() => void unlock()}>
            {busy ? 'Unlocking…' : 'Unlock'}
          </button>
        </>
      }
    >
      <div className="crypt">
        <p className="crypt-note">It’s encrypted. {recovery ? 'Type the recovery key you kept when it was encrypted.' : 'Type its password.'}</p>
        {recovery ? (
          <label className="crypt-field">
            <span>Recovery key</span>
            <input value={secret} autoComplete="off" spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" onChange={(e) => setSecret(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), void unlock())} />
          </label>
        ) : (
          <PasswordField label="Password" value={secret} onChange={setSecret} onEnter={() => void unlock()} />
        )}
        {wrong && (
          <p className="crypt-problem" role="alert">
            {recovery ? 'That recovery key doesn’t open it.' : 'That password doesn’t open it.'}
          </p>
        )}
        <Switch label="Remember on this computer" checked={remember} onChange={setRemember} />
        <div>
          <button className="crypt-link" onClick={() => switchTo(!recovery)}>
            {recovery ? 'Use the password instead' : 'Forgot the password? Use the recovery key'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
