import { useState, type CSSProperties } from 'react'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { ColorField, FONT_ROLE_LABEL, FONTS, findFont, findSkin, Icon, readability, Select, THEMES, usePrefsStore, type CustomSkin, type FontRole } from '@/ui'
import { loadFont } from '@/ui/fonts/fonts'
import { COLOR_GROUPS, COMPANION_GROUP, SHAPE_GROUP, type FieldDef, type FieldGroup } from './fields'
import { closeSkinEditor, editDraft, saveDraft, setDraftFont, setDraftToken, useSkinEditorStore } from './skinEditorStore'
import './skinEditor.css'

type Tab = 'colors' | 'fonts' | 'companion' | 'shape'
const TABS: { id: Tab; label: string }[] = [
  { id: 'colors', label: 'Colors' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'companion', label: 'Companion' },
  { id: 'shape', label: 'Shape' },
]
const ROLES: FontRole[] = ['ui', 'display', 'manuscript']

/**
 * The skin editor: a panel beside the work (not a modal, so the whole app
 * shows the changes as they're made). Change a skin's colors, fonts,
 * companion bubbles and shapes, check that its text stays readable, and save
 * it as your own. Opened from Settings → Appearance.
 */
export function SkinEditor() {
  const draft = useSkinEditorStore((s) => s.draft)
  return draft ? <Editor draft={draft} /> : null
}

function Editor({ draft }: { draft: CustomSkin }) {
  const dirty = useSkinEditorStore((s) => s.dirty)
  const isNew = useSkinEditorStore((s) => s.isNew)
  const [tab, setTab] = useState<Tab>('colors')
  const base = findSkin(draft.base, [])
  const tokens = { ...base.tokens, ...draft.tokens }
  const checks = readability(tokens)
  const hard = checks.filter((c) => !c.ok)

  return (
    <aside className="skin-editor" role="dialog" aria-label="Skin editor" onKeyDown={(e) => e.key === 'Escape' && !e.defaultPrevented && (e.preventDefault(), void closeSkinEditor())}>
      <header className="skin-editor-head">
        <h2>Skin editor</h2>
        <button className="icon-btn" aria-label="Close the skin editor" data-tip="Close" onClick={() => void closeSkinEditor()}>
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="skin-editor-meta">
        <label className="skin-editor-field">
          <span>Name</span>
          <input value={draft.name} maxLength={60} onChange={(e) => editDraft((d) => ({ ...d, name: e.target.value }))} />
        </label>
        <label className="skin-editor-field">
          <span>Made from</span>
          <Select value={draft.base} options={THEMES.map((t) => ({ value: t.id, label: t.name }))} onChange={(id) => editDraft((d) => ({ ...d, base: id }))} ariaLabel="Made from" />
        </label>
        <p className="muted skin-editor-small">Your changes sit on top of {base.name}: its shapes, background and canvas come along.</p>
      </div>
      <nav className="segmented skin-editor-tabs" role="tablist" aria-label="What to change">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'segmented-on' : undefined} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <div className="skin-editor-body" role="tabpanel">
        {tab === 'colors' && COLOR_GROUPS.map((g) => <Group key={g.id} group={g} draft={draft} />)}
        {tab === 'fonts' && <Fonts draft={draft} />}
        {tab === 'companion' && (
          <>
            <BubbleSample />
            <Group group={COMPANION_GROUP} draft={draft} />
          </>
        )}
        {tab === 'shape' && <Group group={SHAPE_GROUP} draft={draft} />}
      </div>
      <section className="skin-editor-checks" aria-label="Readability">
        {hard.length === 0 ? (
          <p className="skin-editor-small">
            <span className="skin-check skin-check--ok" aria-hidden>●</span> Text reads well on panels and the page.
          </p>
        ) : (
          hard.map((c) => (
            <p key={c.id} className="skin-editor-small" role="status">
              <span className="skin-check skin-check--bad" aria-hidden>●</span> {c.label} is hard to read: {c.ratio!.toFixed(1)}:1, aim for {c.min}:1.
            </p>
          ))
        )}
      </section>
      <footer className="skin-editor-foot">
        <button onClick={() => void closeSkinEditor()}>{dirty ? 'Cancel' : 'Close'}</button>
        <button className="primary" disabled={!dirty && !isNew} onClick={saveDraft}>
          {isNew ? 'Save as my skin' : 'Save'}
        </button>
      </footer>
    </aside>
  )
}

/** A group of fields, each with a way back to the base skin's value. */
function Group({ group, draft }: { group: FieldGroup; draft: CustomSkin }) {
  return (
    <section className="skin-editor-group">
      <h3>{group.title}</h3>
      {group.note && <p className="muted skin-editor-small">{group.note}</p>}
      {group.fields.map((f) => (
        <Field key={f.token} field={f} draft={draft} />
      ))}
    </section>
  )
}

function Field({ field, draft }: { field: FieldDef; draft: CustomSkin }) {
  const base = findSkin(draft.base, [])
  const baseValue = base.tokens[field.token]
  const value = draft.tokens[field.token] ?? baseValue
  const changed = draft.tokens[field.token] !== undefined
  const reset = (
    <button className="skin-reset" disabled={!changed} data-tip={changed ? `Back to ${base.name}’s (${baseValue})` : `As in ${base.name}`} aria-label={`Put ${field.label} back to ${base.name}’s`} onClick={() => setDraftToken(field.token, null)}>
      <Icon name="refresh" size={14} />
    </button>
  )
  if (field.kind === 'color') {
    return (
      <div className={changed ? 'skin-row skin-row--changed' : 'skin-row'}>
        <ColorField label={field.label} value={value} onChange={(v) => setDraftToken(field.token, v)} />
        {reset}
      </div>
    )
  }
  const show = field.show ?? ((v: string) => v)
  const values = [...new Set([...field.steps, baseValue, value])]
  return (
    <div className={changed ? 'skin-row skin-row--changed' : 'skin-row'}>
      <label className="skin-step">
        <span>{field.label}</span>
        <Select value={value} options={values.map((v) => ({ value: v, label: v === baseValue ? `${show(v)} (${base.name})` : show(v) }))} onChange={(v) => setDraftToken(field.token, v)} ariaLabel={field.label} />
      </label>
      {reset}
    </div>
  )
}

const DEFAULT = 'base-default'

function Fonts({ draft }: { draft: CustomSkin }) {
  const base = findSkin(draft.base, [])
  const own = usePrefsStore((s) => s.fonts)
  const overridden = ROLES.filter((r) => own[r])
  const choose = (role: FontRole, id: string) => {
    if (id === DEFAULT) return setDraftFont(role, null)
    const font = findFont(id)
    if (font) void loadFont(font)
    setDraftFont(role, id)
  }
  return (
    <section className="skin-editor-group">
      <h3>Fonts</h3>
      <p className="muted skin-editor-small">The skin’s fonts for each role.</p>
      {ROLES.map((role) => {
        const baseFont = findFont(base.fonts[role])
        const chosen = draft.fonts[role]
        const shown = findFont(chosen ?? base.fonts[role])
        return (
          <div key={role} className="skin-row">
            <label className="skin-step">
              <span>{FONT_ROLE_LABEL[role]}</span>
              <Select
                value={chosen ?? DEFAULT}
                options={[{ value: DEFAULT, label: `${base.name}’s (${baseFont?.label ?? 'system'})` }, ...FONTS.map((f) => ({ value: f.id, label: `${f.label} · ${f.style}` }))]}
                onChange={(id) => choose(role, id)}
                ariaLabel={`${FONT_ROLE_LABEL[role]} font`}
              />
            </label>
            <span className="skin-font-sample" style={{ fontFamily: shown?.family }} aria-hidden>
              Aa
            </span>
          </div>
        )
      })}
      {overridden.length > 0 && (
        <p className="skin-editor-small skin-editor-warn" role="note">
          You chose your own {overridden.map((r) => FONT_ROLE_LABEL[r].toLowerCase()).join(' and ')} font in Settings → Appearance; it’s used over any skin’s.
        </p>
      )}
    </section>
  )
}

/** Two bubbles drawn as the companion window draws them, in the companion's own color. */
function BubbleSample() {
  const companion = useActiveCompanion()
  return (
    <div className="skin-bubbles" aria-hidden>
      <div className="ai-row">
        <div className="ai-bubble ai-bubble--them" style={{ '--companion': companion.color } as CSSProperties}>
          The lantern’s light is warmer in this one.
        </div>
      </div>
      <div className="ai-row ai-row--you">
        <div className="ai-bubble ai-bubble--you">Better than the last?</div>
      </div>
    </div>
  )
}
