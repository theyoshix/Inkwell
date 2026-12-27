import { useMemo, useState } from 'react'
import type { Project, SynopsisKind } from '@/domain/types'
import { loadDocxOptions } from '@/features/export/options'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { countWords } from '@/lib/text/words'
import { Dialog, saveFile, Switch } from '@/ui'
import { chapterGaps, chapterMaterial, sceneGaps, setSynopsis, SYNOPSIS_FORMS, synopsisForm, type Gap, type SynopsisForm } from './synopsis'
import { useSynopsisStore, type Proposal } from './synopsisStore'
import './synopsis.css'

/** Story → Revise → Synopsis…: the book on one page, at length, and as a blurb, gathered from its chapters and then the writer's to edit. */
export function SynopsisDialog() {
  const open = useSynopsisStore((s) => s.open)
  return open ? <SynopsisWindow /> : null
}

/** "1 chapter", "3 chapters". */
const plural = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)

function SynopsisWindow() {
  const project = useProjectStore((s) => s.project)
  const companion = useCompanionStore((s) => s.active())
  const { kind, proposals, busy, error, setKind, close, gather, tighten, stop } = useSynopsisStore()
  const [note, setNote] = useState('')

  const form = synopsisForm(kind)
  const text = project.synopses?.[kind] ?? ''
  const proposal = proposals[kind]
  const hasMaterial = useMemo(() => project.chapterOrder.some((id) => project.chapters[id] && chapterMaterial(project.chapters[id])), [project])

  const edit = (value: string) => {
    setNote('')
    useProjectStore.getState().change((p: Project) => setSynopsis(p, kind, value), { label: 'edit a synopsis', key: `synopsis:${kind}` })
  }
  const copy = async () => setNote((await writeClipboardText(text)) ? 'Copied' : "Couldn't copy it")
  const save = async () => {
    setNote('')
    try {
      const { synopsisDocx } = await import('./synopsisDocx')
      const name = kind === 'blurb' ? 'Blurb' : 'Synopsis'
      const data = await synopsisDocx(project, name, text, loadDocxOptions())
      const where = await saveFile({ fileName: `${project.title.trim() || 'Untitled'} - ${name}.docx`, data, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filterName: 'Word document (.docx)', extension: 'docx' })
      if (where) setNote(`Saved ${where}`)
    } catch (err) {
      setNote(`Couldn't save it: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  const pick = (id: SynopsisKind) => {
    setNote('')
    setKind(id)
  }

  return (
    <Dialog
      title="Synopsis"
      onClose={close}
      width={720}
      initialFocus="action"
      actions={
        <button className="primary" onClick={close}>
          Done
        </button>
      }
    >
      <div className="synopsis-forms" role="group" aria-label="Length">
        {SYNOPSIS_FORMS.map((f) => (
          <button key={f.id} aria-pressed={f.id === kind} className={f.id === kind ? 'synopsis-form synopsis-form--on' : 'synopsis-form'} onClick={() => pick(f.id)}>
            {f.name}
          </button>
        ))}
      </div>
      <p className="synopsis-hint">{form.about}</p>

      <textarea
        className="synopsis-text"
        value={text}
        rows={proposal ? 6 : kind === 'blurb' ? 7 : 13}
        spellCheck
        aria-label={`${form.name} text`}
        placeholder={hasMaterial ? 'Gather it from your chapters, or start writing.' : 'Your chapters have no synopses or scene summaries to gather yet. Add some below, or start writing.'}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="synopsis-bar">
        <Count text={text} form={form} />
        <span className="synopsis-note" role="status">
          {note}
        </span>
        <button disabled={!hasMaterial} onClick={() => gather(kind)} data-tip={kind === 'blurb' ? 'From the first quarter of the book' : 'From chapter synopses and scene summaries'}>
          {text.trim() ? 'Gather again' : 'Gather from chapters'}
        </button>
        {text.trim() && (
          <>
            <button disabled={busy !== null} onClick={() => void tighten(kind)}>
              Ask {companion.name} to tighten it
            </button>
            <button onClick={() => void copy()}>Copy</button>
            <button onClick={() => void save()}>Save for Word…</button>
          </>
        )}
      </div>

      {busy !== null && (
        <div className="synopsis-busy" role="status">
          <span>{busy || 'Starting…'}</span>
          <button onClick={stop}>Stop</button>
        </div>
      )}
      {error && (
        <p className="synopsis-error" role="alert">
          {error}
        </p>
      )}
      {proposal && <Offer key={kind} kind={kind} proposal={proposal} form={form} from={companion.name} />}
      <Gaps project={project} companion={companion.name} />
    </Dialog>
  )
}

/** "612 of about 500 words", marked when it's well over. */
function Count({ text, form }: { text: string; form: SynopsisForm }) {
  const words = countWords(text)
  const over = words > form.words * 1.1
  return (
    <span className={over ? 'synopsis-count synopsis-count--over' : 'synopsis-count'}>
      {words.toLocaleString()} of about {form.words.toLocaleString()} words
    </span>
  )
}

/** A new version, to read (and change) before it takes the text's place. */
function Offer({ kind, proposal, form, from }: { kind: SynopsisKind; proposal: Proposal; form: SynopsisForm; from: string }) {
  const { setProposal, keepProposal } = useSynopsisStore.getState()
  const title = proposal.from === 'gathered' ? 'Gathered again' : `${from}’s version`
  return (
    <section className="synopsis-offer" aria-label={title}>
      <h3>{title}</h3>
      <textarea className="synopsis-text" rows={7} value={proposal.text} aria-label={title} onChange={(e) => setProposal(kind, { ...proposal, text: e.target.value })} />
      <div className="synopsis-bar">
        <Count text={proposal.text} form={form} />
        <span className="synopsis-note" />
        <button onClick={() => setProposal(kind, null)}>Keep mine</button>
        <button className="primary" disabled={!proposal.text.trim()} onClick={() => keepProposal(kind)}>
          Use this instead
        </button>
      </div>
    </section>
  )
}

/** What the chapters are missing, each to be written here or drafted by the companion, and kept one by one. */
function Gaps({ project, companion }: { project: Project; companion: string }) {
  const drafts = useSynopsisStore((s) => s.drafts)
  const busy = useSynopsisStore((s) => s.busy)
  const { setDraft, keepDrafts, draftGaps } = useSynopsisStore.getState()
  const [withScenes, setWithScenes] = useState(false)
  const chapters = useMemo(() => chapterGaps(project), [project])
  const scenes = useMemo(() => sceneGaps(project), [project])
  const gaps = withScenes ? [...chapters, ...scenes].sort((a, b) => project.chapterOrder.indexOf(a.chapterId) - project.chapterOrder.indexOf(b.chapterId)) : chapters
  if (!chapters.length && !scenes.length) return null
  const drafted = gaps.filter((g) => drafts[g.key]?.trim())
  const askable = gaps.filter((g) => g.text && !drafts[g.key]?.trim())

  return (
    <section className="synopsis-gaps" aria-label="Missing summaries">
      <h3>Missing from your chapters</h3>
      <p className="synopsis-hint">
        {chapters.length ? `${plural(chapters.length, 'chapter')} ${chapters.length === 1 ? 'has' : 'have'} nothing to gather.` : 'Every chapter has something to gather.'} What you keep here goes into the outline too.
      </p>
      {scenes.length > 0 && <Switch label={`Scene summaries too (${scenes.length} missing)`} checked={withScenes} onChange={setWithScenes} />}
      {gaps.length > 0 && (
        <>
          <ul>
            {gaps.map((g) => (
              <GapRow key={g.key} gap={g} draft={drafts[g.key] ?? ''} onDraft={(t) => setDraft(g.key, t)} onKeep={() => keepDrafts([g])} />
            ))}
          </ul>
          <div className="synopsis-bar">
            <span className="synopsis-note" />
            {askable.length > 0 && (
              <button disabled={busy !== null} onClick={() => void draftGaps(gaps)}>
                Ask {companion} to draft {askable.length === 1 ? 'it' : `these ${askable.length}`}
              </button>
            )}
            {drafted.length > 1 && <button onClick={() => keepDrafts(drafted)}>Keep all {drafted.length}</button>}
          </div>
        </>
      )}
    </section>
  )
}

function GapRow({ gap, draft, onDraft, onKeep }: { gap: Gap; draft: string; onDraft: (text: string) => void; onKeep: () => void }) {
  return (
    <li>
      <span className="synopsis-gap-name">
        {gap.label}
        {!gap.text && <span className="synopsis-hint"> (nothing written yet)</span>}
      </span>
      <div className="synopsis-gap-line">
        <textarea rows={draft.length > 90 ? 3 : 1} value={draft} placeholder={gap.sceneKey === undefined ? 'What happens in it' : 'The scene in a line'} aria-label={`${gap.sceneKey === undefined ? 'Synopsis' : 'Summary'} of ${gap.label}`} onChange={(e) => onDraft(e.target.value)} />
        {draft.trim() && (
          <>
            <button onClick={onKeep}>Keep</button>
            <button onClick={() => onDraft('')}>Clear</button>
          </>
        )}
      </div>
    </li>
  )
}
