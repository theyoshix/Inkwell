import { useReducer } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useAiStore, type ChatActionItem, type ConversationTurn } from './aiStore'
import { planActions } from './chatActions'
import { canUndoGroup, runActions, undoGroup } from './runActions'

const STATUS: Record<NonNullable<ChatActionItem['status']>, string> = {
  done: 'Done',
  skipped: 'Skipped',
  failed: "Couldn't",
  undone: 'Undone',
}

/**
 * What a reply asked to do in the project, each as a line saying exactly
 * what will happen (or why it can't), with Do it / Skip, and Do all for
 * several. Nothing happens until confirmed; what's done together is one
 * undo step, and the card can undo it while nothing has changed since.
 */
export function ActionsCard({ turn, name }: { turn: ConversationTurn & { actions: ChatActionItem[] }; name: string }) {
  const project = useProjectStore((s) => s.project)
  // Proofreading needs an open chapter; re-plan when the view changes.
  const canProofread = useWorkspaceStore((s) => s.view === 'write' && !!s.activeChapterId)
  const openChapter = useWorkspaceStore((s) => s.activeChapterId) ?? undefined
  // Re-check "can undo" whenever the latest step changes (a new one, or one that grew).
  useProjectStore((s) => s.history.past.at(-1))
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const setState = useAiStore((s) => s.setActionState)

  const plans = planActions(project, turn.actions.map((a) => a.action), canProofread, turn.actions.map((a) => !a.status), openChapter)
  const waiting = turn.actions.filter((a, i) => !a.status && plans[i].ok)

  const run = (items: ChatActionItem[]) => {
    const group = crypto.randomUUID()
    const results = runActions(group, items.map((i) => i.action))
    items.forEach((item, n) => {
      const problem = results[n]
      setState(turn.id, [item.id], problem ? { status: 'failed', note: problem } : { status: 'done', group })
    })
  }
  const undo = (group: string) => {
    if (!undoGroup(group)) return refresh()
    // A memory isn't part of the project's undo: it stays remembered (and its line stays Done); Settings forgets it.
    const ids = turn.actions.filter((a) => a.group === group && a.action.action !== 'remember').map((a) => a.id)
    setState(turn.id, ids, { status: 'undone' })
  }

  return (
    <section className="ai-actions" aria-label={`What ${name} offers to do`}>
      {waiting.length > 1 && (
        <header className="ai-actions-head">
          <span>{waiting.length} things to do</span>
          <button className="primary" onClick={() => run(waiting)} data-tip="Together, as one step: one Undo puts them all back">
            Do all
          </button>
        </header>
      )}
      <ul className="ai-actions-list">
        {turn.actions.map((item, i) => {
          const plan = plans[i]
          const blocked = !item.status && !plan.ok
          return (
            <li key={item.id} className={`ai-action ${item.status ? `ai-action--${item.status}` : blocked ? 'ai-action--blocked' : ''}`}>
              <span className="ai-action-title">{plan.title}</span>
              {/* These plans count what's in the scene or the book: once done, that's no longer what was asked. */}
              {plan.ok && plan.detail && !(item.status && (item.action.action === 'draft_scene' || item.action.action === 'read_book')) && <span className="ai-action-detail">{plan.detail}</span>}
              {blocked && <span className="ai-action-detail">{plan.problem}</span>}
              {item.status === 'failed' && item.note && <span className="ai-action-detail">{item.note}</span>}
              <span className="ai-action-foot">
                {!item.status && plan.ok && plan.waitsFor && <span className="muted">After “{plan.waitsFor}” is added</span>}
                {!item.status && plan.ok && !plan.waitsFor && (
                  <>
                    <button onClick={() => run([item])}>Do it</button>
                    <button onClick={() => setState(turn.id, [item.id], { status: 'skipped' })}>Skip</button>
                  </>
                )}
                {item.status && <span className="muted">{STATUS[item.status]}</span>}
                {/* One Undo per group (done together), on its last line. */}
                {item.status === 'done' && item.group && turn.actions.findLast((a) => a.group === item.group) === item && canUndoGroup(item.group) && (
                  <button onClick={() => item.group && undo(item.group)} data-tip={turn.actions.some((a) => a.group === item.group && a.action.action === 'remember') ? 'Put back what was done together (what was remembered stays: forget it in Settings → Companion)' : turn.actions.filter((a) => a.group === item.group).length > 1 ? 'Put back everything done together' : 'Put it back as it was'}>
                    Undo
                  </button>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
