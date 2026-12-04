import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { hostOf, isLocalServer } from '@/features/ai/providers'
import { ProviderSettings } from '@/features/ai/ProviderSettings'
import { SetupHelp } from '@/features/ai/setup/ModelSetup'
import { CompanionSettings } from '@/features/lunaris/CompanionSettings'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { ASIDE_KINDS } from '@/features/ai/asides'
import { DictionariesPanel } from '@/features/spellcheck/DictionariesPanel'
import { useSpellStore } from '@/features/spellcheck/spellStore'
import { useWordWatchStore } from '@/features/wordwatch/wordWatchStore'
import { chooseSkin, deleteSkin, duplicateSkin, exportSkin, importSkin, isBuiltInSkin, openSkinEditor, useSkinEditorStore } from '@/features/skinEditor/skinEditorStore'
import {
  Dialog,
  ComfortPanel,
  FontsPanel,
  SkyLocationPanel,
  Select,
  Switch,
  THEMES,
  findFont,
  resolveSkin,
  systemReducesMotion,
  usePrefsStore,
  useSettingsStore,
  useThemeStore,
  type EffectsLevel,
  type SettingsSection,
  type ThemeDefinition,
} from '@/ui'
import { loadFont } from '@/ui/fonts/fonts'
import { UpdateSettings } from '@/features/updates/UpdateSettings'
import { ShortcutsSection } from './ShortcutsSection'
import './settings.css'

const SECTIONS: { id: SettingsSection; label: string }[] = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'companion', label: 'Companion' },
  { id: 'model', label: 'Model' },
  { id: 'sky', label: 'Sky' },
  { id: 'writing', label: 'Writing' },
  { id: 'shortcuts', label: 'Shortcuts' },
  { id: 'updates', label: 'Updates' },
]

/**
 * Settings: appearance (skins with live previews, fonts, background effects),
 * the companion (pick or write one), the model they talk through, the sky's
 * location, writing options, keyboard shortcuts and updates. Everything
 * applies at once and is saved in preferences; Done just closes.
 */
export function SettingsDialog() {
  const section = useSettingsStore((s) => s.section)
  const { open, close } = useSettingsStore()
  if (!section) return null
  return (
    <Dialog title="Settings" onClose={close} width={860} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="settings">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map((s) => (
            <button key={s.id} className={section === s.id ? 'settings-nav-item settings-nav-item--on' : 'settings-nav-item'} aria-current={section === s.id ? 'page' : undefined} onClick={() => open(s.id)}>
              {s.label}
            </button>
          ))}
        </nav>
        <div className="settings-content">
          {section === 'appearance' && <AppearanceSection />}
          {section === 'companion' && (
            <Group title="Companion" note="Who sits in the companion window. Lunaris is the default; Assistant is plain, with no character; or write your own.">
              <CompanionSettings />
            </Group>
          )}
          {section === 'companion' && <AsidesGroup />}
          {section === 'companion' && <NotesGroup />}
          {section === 'companion' && <WrapUpGroup />}
          {section === 'model' && (
            <Group title="Model" note="The AI model your companion talks through: a local one (LM Studio, Ollama) or a cloud service. API keys are kept in your system keychain, never in your projects.">
              <ProviderSettings />
            </Group>
          )}
          {section === 'model' && (
            <Group title="Setup help" note="Model servers running on this computer, and models that should run well on it. Nothing here is sent anywhere.">
              <SetupHelp />
            </Group>
          )}
          {section === 'model' && <PrivacyGroup />}
          {section === 'sky' && <SkySection />}
          {section === 'writing' && <WritingSection />}
          {section === 'shortcuts' && <ShortcutsSection />}
          {section === 'updates' && (
            <Group title="Updates" note="Inkwell asks GitHub, where its releases are published, whether there's a newer version; nothing about you or your writing is sent. An update is only offered: it installs when you say so, after your work is saved.">
              <UpdateSettings />
            </Group>
          )}
        </div>
      </div>
    </Dialog>
  )
}

function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="settings-group">
      <h3>{title}</h3>
      {note && <p className="muted settings-note">{note}</p>}
      {children}
    </section>
  )
}

/** Settings → Companion → Asides: whether the companion speaks up while you write, and about what. */
function AsidesGroup() {
  const prefs = usePrefsStore()
  const name = useActiveCompanion().name
  return (
    <Group title="Asides" note={`Now and then, after a pause in your typing, ${name} may say one short thing about what you're writing. Never from past conversations, and at most a few times a session.`}>
      <Switch label={`Let ${name} speak up while you write`} checked={prefs.asides} onChange={(asides) => prefs.set({ asides })} />
      {ASIDE_KINDS.map((k) => (
        <Switch
          key={k.id}
          label={k.label}
          disabled={!prefs.asides}
          checked={prefs.asides && !prefs.asidesOff.includes(k.id)}
          onChange={(on) => prefs.set({ asidesOff: on ? prefs.asidesOff.filter((id) => id !== k.id) : [...prefs.asidesOff, k.id] })}
        />
      ))}
    </Group>
  )
}

/** Settings → Model → What's sent: where requests go, "local models only", and showing cloud requests first. */
function PrivacyGroup() {
  const prefs = usePrefsStore()
  const baseUrl = useAiStore((s) => s.provider.baseUrl)
  const name = useActiveCompanion().name
  const local = isLocalServer(baseUrl)
  const where = local
    ? `Your model is on this computer or your own network, so what you send ${name} stays here.`
    : `Your model is a cloud service (${hostOf(baseUrl) || baseUrl}): what you send ${name} leaves this computer.`
  return (
    <Group title="What's sent" note={where}>
      <Switch label="Local models only (block every cloud request)" checked={prefs.localOnly} onChange={(localOnly) => prefs.set({ localOnly })} />
      <Switch
        label="Show me each cloud request before it's sent"
        disabled={prefs.localOnly}
        checked={!prefs.localOnly && prefs.reviewCloudSends}
        onChange={(reviewCloudSends) => prefs.set({ reviewCloudSends })}
      />
    </Group>
  )
}

/** Settings → Companion → Your notes: whether the companion is given the canvas notes linked to the open chapter. */
function NotesGroup() {
  const on = usePrefsStore((s) => s.companionNotes)
  const name = useActiveCompanion().name
  return (
    <Group title="Your notes" note={`Notes on the story map that you've linked to a chapter can go to ${name} while that chapter is open, so they know your plans for it. Off, ${name} sees only the chapter and the codex entries it mentions.`}>
      <Switch label="Share notes linked to the open chapter" checked={on} onChange={(companionNotes) => usePrefsStore.getState().set({ companionNotes })} />
    </Group>
  )
}

/** Settings → Companion → Session wrap-up: a two-line summary when you leave a chapter you changed today. */
function WrapUpGroup() {
  const on = usePrefsStore((s) => s.sessionWrapUp)
  const name = useActiveCompanion().name
  return (
    <Group title="Session wrap-up" note={`When you leave a chapter you changed today, ${name} sums up the changes in two lines, which you can keep as a note. Only today's changes to that chapter are sent; never past conversations.`}>
      <Switch label="Sum up today's changes when I leave a chapter" checked={on} onChange={(sessionWrapUp) => usePrefsStore.getState().set({ sessionWrapUp })} />
    </Group>
  )
}

const LEVELS: { value: EffectsLevel; label: string; tip: string }[] = [
  { value: 'full', label: 'Full', tip: 'Everything moves, with rare events' },
  { value: 'calm', label: 'Calm', tip: 'Slower, no random events' },
  { value: 'static', label: 'Still', tip: 'One still frame' },
  { value: 'off', label: 'Off', tip: 'No animated background' },
]

function AppearanceSection() {
  const theme = useThemeStore((s) => s.theme)
  const prefs = usePrefsStore()
  const heldStill = systemReducesMotion() && !prefs.animateAnyway
  return (
    <>
      <Group title="Theme">
        <div className="skin-grid" role="radiogroup" aria-label="Theme">
          {[...THEMES, ...prefs.customSkins.map(resolveSkin)].map((t) => (
            <SkinCard key={t.id} theme={t} selected={t.id === theme.id} onSelect={() => void chooseSkin(t.id)} />
          ))}
        </div>
        <SkinActions />
      </Group>
      {theme.background && (
        <Group title="Background effects" note={heldStill && (prefs.effects === 'full' || prefs.effects === 'calm') ? 'Your system asks apps to reduce motion, so the background is shown still.' : undefined}>
          <div className="segmented" role="radiogroup" aria-label="Background effects">
            {LEVELS.map((l) => (
              <button key={l.value} role="radio" aria-checked={prefs.effects === l.value} className={prefs.effects === l.value ? 'segmented-on' : undefined} data-tip={l.tip} onClick={() => prefs.set({ effects: l.value })}>
                {l.label}
              </button>
            ))}
          </div>
          {systemReducesMotion() && <Switch label="Animate even when the system reduces motion" checked={prefs.animateAnyway} onChange={(v) => prefs.set({ animateAnyway: v })} />}
          <Switch
            label="Lunaris reacts in the background"
            checked={prefs.lunarisReactions}
            disabled={prefs.effects === 'off' || prefs.effects === 'static' || heldStill}
            onChange={(v) => prefs.set({ lunarisReactions: v })}
          />
        </Group>
      )}
      <Group title="Fonts" note="Atkinson Hyperlegible and OpenDyslexic are made to be easy to read; either can be the manuscript's font, the interface's, or both.">
        <FontsPanel />
      </Group>
      <Group title="Reading comfort" note="How big everything is, and how the page's text is set: in the writing view, reading mode and split view alike.">
        <ComfortPanel />
      </Group>
    </>
  )
}

/** Make your own skin from the chosen one, or edit, copy, share or delete one of yours. */
function SkinActions() {
  const theme = useThemeStore((s) => s.theme)
  const [note, setNote] = useState('')
  const editing = useSkinEditorStore((s) => s.draft !== null)
  const mine = !isBuiltInSkin(theme.id)
  const edit = () => {
    useSettingsStore.getState().close()
    openSkinEditor(theme.id)
  }
  const tell = async (work: () => Promise<string | null>, done: (result: string) => string) => {
    setNote('')
    try {
      const result = await work()
      if (result) setNote(done(result))
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err))
    }
  }
  if (editing) {
    return (
      <div className="skin-actions">
        <button onClick={() => useSettingsStore.getState().close()}>Back to the skin editor</button>
        <span className="muted skin-actions-note">The skin editor is open; choosing another skin closes it.</span>
      </div>
    )
  }
  return (
    <div className="skin-actions">
      <button onClick={edit}>{mine ? 'Edit this skin…' : `Make your own from ${theme.name}…`}</button>
      {mine && (
        <>
          <button onClick={() => void duplicateSkin(theme.id)}>Duplicate</button>
          <button onClick={() => void tell(() => exportSkin(theme.id), (where) => `Saved to ${where}.`)} data-tip="Save it as a file to share or keep">
            Export…
          </button>
          <button onClick={() => void deleteSkin(theme.id)}>Delete…</button>
        </>
      )}
      <button onClick={() => void tell(importSkin, (name) => `Added “${name}”.`)}>Import a skin…</button>
      {note && <span className="muted skin-actions-note">{note}</span>}
    </div>
  )
}

/** A skin as a small picture of the app, drawn with its own colors and fonts. */
function SkinCard({ theme, selected, onSelect }: { theme: ThemeDefinition; selected: boolean; onSelect: () => void }) {
  const ui = findFont(theme.fonts.ui)
  const display = findFont(theme.fonts.display)
  useEffect(() => {
    if (ui) void loadFont(ui)
    if (display) void loadFont(display)
  }, [ui, display])
  const vars = Object.fromEntries(Object.entries(theme.tokens).map(([k, v]) => [`--${k}`, v])) as CSSProperties
  const kind = theme.background?.kind
  return (
    <button role="radio" aria-checked={selected} className={selected ? 'skin-card skin-card--on' : 'skin-card'} onClick={onSelect}>
      <div className={`skin-preview skin-preview--${theme.extends ?? theme.id}`} style={{ ...vars, fontFamily: ui?.family }} aria-hidden>
        <div className="sp-titlebar">
          <span className="sp-sigil" />
          <span className="sp-brand" style={{ fontFamily: display?.family }}>Inkwell</span>
        </div>
        <div className="sp-body">
          <div className="sp-panel">
            <i />
            <i />
            <i />
          </div>
          <div className="sp-canvas">
            {kind === 'moonfield' && (
              <>
                <span className="sp-moon" />
                <span className="sp-star" style={{ left: '18%', top: '30%' }} />
                <span className="sp-star" style={{ left: '62%', top: '70%' }} />
                <span className="sp-star" style={{ left: '40%', top: '14%' }} />
              </>
            )}
            {kind === 'hexfield' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <pattern id={`hex-${theme.id}`} width="12" height="20.8" patternUnits="userSpaceOnUse">
                    <path d="M6 0 L12 3.46 L12 10.4 L6 13.86 L0 10.4 L0 3.46 Z M6 13.86 L6 20.8" fill="none" stroke="currentColor" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="60" height="52" fill={`url(#hex-${theme.id})`} />
              </svg>
            )}
            {kind === 'tracefield' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <path d="M2 10 H26 V22 H44 M8 34 H30 M36 4 V16 M40 40 H58 M18 46 V30" fill="none" stroke="currentColor" strokeWidth="0.6" />
                <circle cx="44" cy="22" r="1.2" fill="none" stroke="currentColor" strokeWidth="0.5" />
                <circle cx="30" cy="34" r="1.2" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </svg>
            )}
            {kind === 'inkfield' && <span className="sp-ink" />}
            {kind === 'sunfield' && <span className="sp-sun" />}
            {kind === 'rainfield' && (
              <svg className="sp-rain" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <circle cx="14" cy="38" r="5" fill="var(--field-bright)" opacity="0.4" />
                <circle cx="44" cy="34" r="3.5" fill="var(--field-heat)" opacity="0.35" />
                <circle cx="32" cy="44" r="2.5" fill="var(--field-twilight)" opacity="0.35" />
                <path d="M8 4 L5 14 M22 10 L19 20 M36 2 L33 12 M50 12 L47 22 M28 24 L25 34 M54 30 L51 40" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
              </svg>
            )}
            {kind === 'orrery' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                {[10, 18, 27, 37].map((r) => (
                  <circle key={r} cx="30" cy="28" r={r} fill="none" stroke="currentColor" strokeWidth="0.5" />
                ))}
                <circle cx="48" cy="18" r="1.4" fill="currentColor" />
              </svg>
            )}
            <div className="sp-card">
              <b style={{ fontFamily: display?.family }}>Mira</b>
              <i />
            </div>
            <div className="sp-card sp-card--2">
              <b style={{ fontFamily: display?.family }}>Ashfall</b>
              <i />
            </div>
          </div>
          <div className="sp-panel sp-panel--lunaris">
            <i />
            <i />
          </div>
        </div>
      </div>
      <span className="skin-name">{theme.name}</span>
      <span className="skin-tagline muted">{theme.tagline}</span>
    </button>
  )
}

function SkySection() {
  const theme = useThemeStore((s) => s.theme)
  return (
    <Group
      title="Sky location"
      note={
        theme.background?.kind === 'moonfield' || theme.background?.kind === 'sunfield'
          ? undefined
          : 'Only Selene (the moon) and Solaris (the sun) show the real sky; switch to one under Appearance to see this in action.'
      }
    >
      <SkyLocationPanel />
    </Group>
  )
}

function WritingSection() {
  const spell = useSpellStore()
  const prefs = usePrefsStore()
  return (
    <>
      <Group title="Spelling" note="Each book is checked in its own language (Story → House style). Dictionaries you add are kept on this computer for every book.">
        <Switch label="Check spelling as you type" checked={spell.enabled} onChange={(v) => spell.setEnabled(v)} />
        <DictionariesPanel />
      </Group>
      <Group title="Typing" note="Changed as you type. Backspace straight after a change puts back what you typed.">
        <Switch label="Smart quotes: “curly” instead of &quot;straight&quot;" checked={prefs.typography.quotes} onChange={(quotes) => prefs.set({ typography: { ...prefs.typography, quotes } })} />
        <Switch label="Two hyphens make an em dash (-- → —)" checked={prefs.typography.dashes} onChange={(dashes) => prefs.set({ typography: { ...prefs.typography, dashes } })} />
        <Switch label="Three dots make an ellipsis (... → …)" checked={prefs.typography.ellipses} onChange={(ellipses) => prefs.set({ typography: { ...prefs.typography, ellipses } })} />
        <Switch label="Other symbols: (c) → ©, -> → →, 1/2 → ½ and the like" checked={prefs.typography.symbols} onChange={(symbols) => prefs.set({ typography: { ...prefs.typography, symbols } })} />
      </Group>
      <Group title="Names in the prose" note="Names and aliases from your codex, in the chapter you're writing. Hover one for a quick look at its card; Ctrl+click to pin the card while you write.">
        <Select
          value={prefs.proseNames}
          ariaLabel="How names from your codex show in the prose"
          options={[
            { value: 'hover', label: 'Show when the pointer is on one' },
            { value: 'underline', label: 'Always underline them faintly' },
            { value: 'off', label: "Don't mark them" },
          ]}
          onChange={(proseNames) => prefs.set({ proseNames })}
        />
        <Switch label="Complete names as you type (Tab accepts)" checked={prefs.nameAutocomplete} onChange={(nameAutocomplete) => prefs.set({ nameAutocomplete })} />
      </Group>
      <Group title="Word watch" note="Faint marks on words you lean on: your own list, -ly adverbs, words a chapter uses a lot, and sentences in a row that start the same way.">
        <Switch label="Mark them in the chapter you're writing" checked={prefs.wordWatch} onChange={(wordWatch) => prefs.set({ wordWatch })} />
        <button
          onClick={() => {
            useSettingsStore.getState().close()
            useWordWatchStore.getState().show()
          }}
        >
          Choose what to watch…
        </button>
      </Group>
      <Group title="Chapter tabs" note="Tabs over the page for the chapters you've opened this session, once there are two. Ctrl+PageUp and Ctrl+PageDown move between them.">
        <Switch label="Show chapter tabs" checked={prefs.chapterTabs} onChange={(chapterTabs) => prefs.set({ chapterTabs })} />
      </Group>
      <Group title="Overview bar" note="A thin bar beside the page with the whole chapter on it: scene breaks, comments, proofreading issues and search hits, each where it is on the page. Click a mark to jump to it; right-click the bar to follow a character.">
        <Switch label="Show the overview bar" checked={prefs.overviewBar} onChange={(overviewBar) => prefs.set({ overviewBar })} />
      </Group>
      <Group title="Deleting" note="Deleted chapters, entries and notes can always be brought back with Ctrl+Z (Edit → Undo). Snapshots and companions still ask, because they can't.">
        <Switch label="Ask before deleting chapters, entries and notes" checked={prefs.confirmDeletes} onChange={(confirmDeletes) => prefs.set({ confirmDeletes })} />
      </Group>
    </>
  )
}
