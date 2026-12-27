import { useProjectStore } from '@/features/project/projectStore'
import { useSavedPromptsStore } from '@/features/savedPrompts/savedPromptsStore'
import { usePrefsStore } from '@/ui'
import { useComposerStore } from './askRequest'
import { helpGroups } from './requests'

/**
 * Inkwell's answer to "help": what the companion can be asked, in groups,
 * with the writer's saved prompts. A click puts the words in the message box;
 * nothing is sent.
 */
export function HelpCard({ name }: { name: string }) {
  const project = useProjectStore((s) => s.project)
  const memory = usePrefsStore((s) => s.companionMemory)
  const prompts = useSavedPromptsStore((s) => s.prompts)
  const groups = [
    ...helpGroups({ project, memory }),
    ...(prompts.length ? [{ title: 'Your saved prompts', lines: prompts.map((p) => ({ say: p.name, does: p.text })) }] : []),
  ]
  return (
    <section className="ai-help" aria-label={`What ${name} can do`}>
      {groups.map((g) => (
        <div key={g.title} role="group" aria-label={g.title}>
          <h4>{g.title}</h4>
          {g.lines.map((l) => (
            <button key={l.say} className="ai-help-line" onClick={() => useComposerStore.setState({ fill: l.say })}>
              <span className="ai-help-say">{l.say}</span>
              <span className="ai-help-does">{l.does}</span>
            </button>
          ))}
        </div>
      ))}
      <p>
        To change a passage, select it and say how: “tighten this”. You get edits to accept one by one. Anything else you write is just a message to {name}.
        {!prompts.length && ' Story → Saved prompts keeps requests of your own.'}
      </p>
    </section>
  )
}
