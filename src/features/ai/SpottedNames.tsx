import { useDeferredValue, useMemo, useState } from 'react'
import { kindsOf, type KindInfo } from '@/domain/kinds'
import { newId, type Chapter, type CodexKind } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { findNewNames, type SpottedName } from '@/lib/text/names'
import { docToText } from '@/lib/text/words'
import { Icon, openMenuBelow, type MenuEntry } from '@/ui'

/** Names shown before "+n more". */
const SHOWN = 3

/** The book's kinds in menu order (its own ones too): the guess first. */
function kindsFor(guess: SpottedName['guess']): KindInfo[] {
  const all = kindsOf(useProjectStore.getState().project)
  return guess === 'location' ? [...all.filter((k) => k.id === 'location'), ...all.filter((k) => k.id !== 'location')] : all
}

/** Add a spotted name to the codex as `kind`. */
function addToCodex(name: string, kind: CodexKind): void {
  useProjectStore.getState().upsertCodexEntry({ id: newId('cx'), kind, name, aliases: [], summary: '', fields: {} })
}

/** What clicking a spotted name offers: add it as a kind (the likely one first), or say it isn't a name. */
function nameMenu(spotted: SpottedName): MenuEntry[] {
  return [
    { kind: 'heading', label: `Add “${spotted.name}” as` },
    ...kindsFor(spotted.guess).map((k): MenuEntry => ({
      label: k.label,
      icon: <span className={`kind-swatch kind-swatch--${k.id}`} />,
      onSelect: () => addToCodex(spotted.name, k.id),
    })),
    { kind: 'separator' },
    { label: 'Not a name', onSelect: () => useProjectStore.getState().markNotAName(spotted.name) },
  ]
}

/**
 * Names in the open chapter that aren't in the codex yet (`findNewNames`),
 * under the companion's "Seeing" line. Click one to add it as a character,
 * place, and so on; "Not a name" keeps it from coming up again. Shows nothing
 * when every name is accounted for.
 */
export function SpottedNames({ chapter }: { chapter: Chapter }) {
  const codex = useProjectStore((s) => s.project.codex)
  const notNames = useProjectStore((s) => s.project.notNames)
  // The chapter changes on every keystroke: look again once typing settles.
  const content = useDeferredValue(chapter.content)
  const [expanded, setExpanded] = useState(false)

  const spotted = useMemo(() => {
    const known = Object.values(codex).flatMap((e) => [e.name, ...e.aliases])
    const dismissed = new Set((notNames ?? []).map((n) => n.toLowerCase()))
    return findNewNames(docToText(content), known).filter((n) => !dismissed.has(n.name.toLowerCase()))
  }, [codex, notNames, content])

  if (spotted.length === 0) return null
  const shown = expanded ? spotted : spotted.slice(0, SHOWN)
  const more = spotted.length - shown.length
  return (
    <div className="ai-spotted" aria-label="Names not in your codex yet">
      <span className="ai-spotted-label">New names</span>
      {shown.map((n) => (
        <button
          key={n.name}
          className="ai-chip ai-chip--name"
          aria-haspopup="menu"
          data-tip={`In this chapter ${n.count === 1 ? 'once' : `${n.count} times`}. Add to your codex?`}
          onClick={(e) => openMenuBelow(e.currentTarget, nameMenu(n))}
        >
          {n.name}
          <Icon name="plus" size={11} />
        </button>
      ))}
      {more > 0 && (
        <button className="ai-chip" onClick={() => setExpanded(true)}>
          +{more} more
        </button>
      )}
    </div>
  )
}
