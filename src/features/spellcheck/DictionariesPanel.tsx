import { useEffect, useState } from 'react'
import { askConfirm } from '@/ui'
import { chooseDictionary, loadOwnDictionaries, removeDictionary, useDictionariesStore } from './dictionariesStore'
import './dictionaries.css'

const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/**
 * Settings → Writing → Spelling: the dictionaries the writer added, with
 * Add a dictionary… and a way to remove each.
 */
export function DictionariesPanel() {
  const own = useDictionariesStore((s) => s.own)
  const error = useDictionariesStore((s) => s.error)
  const [failed, setFailed] = useState('')
  const [added, setAdded] = useState('')

  useEffect(() => {
    void loadOwnDictionaries()
  }, [])

  const add = async () => {
    setFailed('')
    setAdded('')
    try {
      const done = await chooseDictionary()
      if (done?.length) setAdded(`Added ${done.map((d) => d.name).join(', ')}. Choose it for a book under Story → Check → House style.`)
    } catch (err) {
      setFailed(reason(err))
    }
  }
  const remove = async (id: string, name: string) => {
    const ok = await askConfirm({
      title: `Remove ${name}?`,
      message: 'It’s removed from this computer. Books in this language aren’t spellchecked until it’s added again.',
      confirmLabel: 'Remove',
      danger: true,
    })
    if (!ok) return
    setFailed('')
    try {
      await removeDictionary(id)
    } catch (err) {
      setFailed(reason(err))
    }
  }

  return (
    <div className="dictionaries">
      {own && own.length > 0 && (
        <ul className="dictionaries-list" aria-label="Dictionaries you added">
          {own.map((d) => (
            <li key={d.id}>
              <span>{d.name}</span>
              <span className="muted">{d.id}</span>
              <button className="icon-btn" onClick={() => void remove(d.id, d.name)} aria-label={`Remove ${d.name}`} data-tip="Remove from this computer">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <button onClick={() => void add()}>Add a dictionary…</button>
      </div>
      {added && <p className="settings-note">{added}</p>}
      {(failed || error) && (
        <p className="new-project-error" role="alert">
          {failed || error}
        </p>
      )}
    </div>
  )
}
