import { useState } from 'react'
import type { HouseStyle, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Dialog, Select, Switch, usePrefsStore } from '@/ui'
import { addPreference, removePreference, setHouseStyle, splitSpellings } from './houseStyle'
import { useHouseStyleStore } from './houseStyleStore'
import './style.css'

/** The book's house style: spelling, the Oxford comma and preferred spellings. */
export function HouseStyleDialog() {
  const open = useHouseStyleStore((s) => s.open)
  return open ? <HouseStyleEditor /> : null
}

type Spelling = NonNullable<HouseStyle['spelling']>
type Oxford = 'none' | 'use' | 'omit'

const change = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().change(fn, { label })

function HouseStyleEditor() {
  const close = useHouseStyleStore((s) => s.close)
  const style = useProjectStore((s) => s.project.houseStyle)
  const watching = usePrefsStore((s) => s.wordWatch)
  const styleMarked = usePrefsStore((s) => !s.wordWatchOff.includes('style'))
  const [use, setUse] = useState('')
  const [not, setNot] = useState('')

  const oxford: Oxford = style?.oxfordComma === true ? 'use' : style?.oxfordComma === false ? 'omit' : 'none'
  const canAdd = use.trim() && splitSpellings(not).some((n) => n.toLowerCase() !== use.trim().toLowerCase())
  const add = () => {
    if (!canAdd) return
    change((p) => addPreference(p, use, splitSpellings(not)), 'add a preferred spelling')
    setUse('')
    setNot('')
  }

  return (
    <Dialog title="House style" onClose={close} width={560} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <p className="style-note">How this book spells and punctuates. The spellchecker, proofreading, the companion and word watch all follow it.</p>

      <div className="style-row">
        <span>Spelling</span>
        <Select<Spelling>
          value={style?.spelling ?? 'us'}
          ariaLabel="Spelling"
          options={[
            { value: 'us', label: 'American: color, realize, traveling' },
            { value: 'uk', label: 'British: colour, realise, travelling' },
          ]}
          onChange={(spelling) => change((p) => setHouseStyle(p, { spelling: spelling === 'us' ? undefined : spelling }), 'change the spelling')}
        />
      </div>
      <div className="style-row">
        <span>Oxford comma</span>
        <Select<Oxford>
          value={oxford}
          ariaLabel="Oxford comma"
          options={[
            { value: 'none', label: 'No rule' },
            { value: 'use', label: 'Use it: red, white, and blue' },
            { value: 'omit', label: 'Leave it out: red, white and blue' },
          ]}
          onChange={(v) => change((p) => setHouseStyle(p, { oxfordComma: v === 'none' ? undefined : v === 'use' }), 'change the Oxford comma rule')}
        />
      </div>

      <section className="style-section">
        <h3>Preferred spellings</h3>
        {style?.prefer?.length ? (
          <ul className="style-prefer">
            {style.prefer.map((p) => (
              <li key={p.use}>
                <strong>{p.use}</strong> <span className="muted">instead of</span> {p.not.join(', ')}
                <button className="icon-btn" onClick={() => change((q) => removePreference(q, p.use), 'remove a preferred spelling')} aria-label={`Remove ${p.use}`} data-tip="Remove">
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="style-note">Words with more than one accepted spelling, and the one this book uses: grey instead of gray, OK instead of okay.</p>
        )}
        <div className="style-add">
          <input value={use} onChange={(e) => setUse(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Use" aria-label="The spelling to use" />
          <span className="muted">instead of</span>
          <input value={not} onChange={(e) => setNot(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Others, with commas" aria-label="Spellings to avoid, separated by commas" />
          <button onClick={add} disabled={!canAdd}>
            Add
          </button>
        </div>
        {!!style?.prefer?.length && (
          <div className="style-watch">
            <Switch
              label="Mark the spellings to avoid in the chapter (word watch)"
              checked={watching && styleMarked}
              onChange={(on) => {
                const prefs = usePrefsStore.getState()
                prefs.set(on ? { wordWatch: true, wordWatchOff: prefs.wordWatchOff.filter((k) => k !== 'style') } : { wordWatchOff: [...new Set([...prefs.wordWatchOff, 'style'])] })
              }}
            />
          </div>
        )}
      </section>
    </Dialog>
  )
}
