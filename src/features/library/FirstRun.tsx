import { useEffect, useState } from 'react'
import { SetupHelp } from '@/features/ai/setup/ModelSetup'
import { startImport } from '@/features/import/importStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon, InterfaceSize, Switch, usePrefsStore, useSettingsStore, useThemeStore } from '@/ui'
import { FIRST_THEMES } from './firstThemes'
import { finishFirstRun, hideLibrary } from './libraryStore'
import { ThemePicker } from './ThemePicker'
import { WelcomeBubble } from './WelcomeBubble'

const STEPS = ['look', 'model', 'start'] as const

/**
 * The first run, on the welcome screen: three short steps with the companion
 * (a look, a model, a first project), each skippable, and Skip setup at any
 * point. Choices apply as they're made and are all in Settings afterwards.
 * Help → Welcome tour… walks through it again.
 * @param onWide - Told whether the page needs more of the window (every theme showing).
 */
export function FirstRun({ name, persona, onMood, onWide }: { name: string; persona: boolean; onMood: (mood: string) => void; onWide?: (wide: boolean) => void }) {
  const [step, setStep] = useState(0)
  // Coming back with a theme that isn't one of the four (the Welcome tour): show it.
  const [allThemes, setAllThemes] = useState(() => !FIRST_THEMES.includes(useThemeStore.getState().theme.id))
  const railLabels = usePrefsStore((s) => s.railLabels)
  const at = STEPS[step]

  useEffect(() => {
    onMood(at === 'look' ? 'welcoming' : at === 'model' ? 'curious' : 'happy')
  }, [at, onMood])
  // The page takes more of the window while every theme shows.
  const wide = at === 'look' && allThemes
  useEffect(() => onWide?.(wide), [wide, onWide])

  const start = (go: () => void) => {
    finishFirstRun()
    go()
  }
  // Each step: a short line in her voice, then the detail, smaller.
  const [says, detail] = {
    look: persona
      ? [`Hi! I'm ${name}. First, how should Inkwell look?`, "I'll keep you company while you write: I read along, help when you ask, and never change your words unless you say so."]
      : ['Welcome to Inkwell. First, how should it look?', 'Every look is in Settings → Appearance later, too.'],
    model: persona
      ? ['Want to give me a brain?', "I can think with a model running on this computer, or with a cloud service. Or skip this: everything else works without one, I just won't be able to chat."]
      : ['A model for the companion?', 'It can use a model on this computer or a cloud service. Everything else works without one.'],
    start: persona ? ["That's everything! What shall we write?", 'Or try me out first: the sample story has ten mistakes hidden in it.'] : ["That's everything. What would you like to start with?", 'The sample story has ten mistakes hidden in it, to try your model on.'],
  }[at]

  return (
    <div className="first-run">
      <WelcomeBubble
        name={name}
        persona={persona}
        detail={detail}
        actions={
          <>
            <span className="first-run-count muted">
              {step + 1} of {STEPS.length}
            </span>
            {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
            {at !== 'start' && (
              <button className="primary" onClick={() => setStep(step + 1)}>
                {at === 'model' ? 'Next (or set it up later)' : 'Next'}
              </button>
            )}
            {at !== 'start' && (
              <button className="first-run-skip" onClick={finishFirstRun}>
                Skip setup
              </button>
            )}
          </>
        }
      >
        {says}
      </WelcomeBubble>

      {at === 'look' && (
        <section className="first-run-panel" aria-label="Looks">
          <div className="first-run-size">
            <span>Interface size</span>
            <InterfaceSize />
          </div>
          <Switch label="Show names beside the icons on the left (off: only when you point at them)" checked={railLabels} onChange={(on) => usePrefsStore.getState().set({ railLabels: on })} />
          <ThemePicker open={allThemes} onOpen={setAllThemes} />
          <p className="muted first-run-note">Background effects, fonts and the page's text size are in Settings → Appearance.</p>
        </section>
      )}

      {at === 'model' && (
        <section className="first-run-panel" aria-label="Model">
          <SetupHelp />
          <button className="first-run-more" onClick={() => useSettingsStore.getState().open('model')}>
            More model settings (cloud services, keys)…
          </button>
        </section>
      )}

      {at === 'start' && (
        <nav className="first-run-panel first-run-start" aria-label="Start">
          <button className="primary" onClick={() => start(() => useWorkspaceStore.getState().setNewProjectOpen(true))}>
            <Icon name="plus" size={16} /> A new story…
          </button>
          <button onClick={() => start(() => void startImport())}>
            <Icon name="file" size={16} /> Bring in a manuscript…
          </button>
          <button onClick={() => start(hideLibrary)}>
            <Icon name="read" size={16} /> Explore the sample story
          </button>
        </nav>
      )}
    </div>
  )
}
