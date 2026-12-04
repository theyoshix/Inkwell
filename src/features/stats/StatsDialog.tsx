import { useState } from 'react'
import type { WritingGoals } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { parseWordTarget } from '@/domain/chapterStatus'
import { DatePicker, Dialog, EmptyState } from '@/ui'
import { byStatus, goalProgress, localDay, manuscriptWords, parseDay, recentDays, streak } from './stats'
import { PacingSection } from './PacingSection'
import { useStatsStore } from './statsStore'
import './stats.css'

/** Days shown in the history chart. */
const HISTORY_DAYS = 30

const fmt = (n: number) => n.toLocaleString()
const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
  parseDay(day)!.toLocaleDateString(undefined, opts)

/** Writing stats and goals for the open project. */
export function StatsDialog() {
  const open = useStatsStore((s) => s.dialogOpen)
  const setOpen = useStatsStore((s) => s.setDialogOpen)
  if (!open) return null
  return <StatsBody onClose={() => setOpen(false)} />
}

function StatsBody({ onClose }: { onClose: () => void }) {
  const project = useProjectStore((s) => s.project)
  const sessionWords = useStatsStore((s) => s.sessionWords)
  const today = localDay()
  const goals = project.goals ?? {}
  const total = manuscriptWords(project)
  const todayWords = project.writingLog?.[today] ?? 0
  const progress = goalProgress(goals, total, today)
  const days = recentDays(project.writingLog, today, HISTORY_DAYS)
  const run = streak(project.writingLog, today, goals.dailyWords)

  return (
    <Dialog title="Writing stats" onClose={onClose} width={620} initialFocus="action" actions={<button className="primary" onClick={onClose}>Done</button>}>
      <div className="stats-tiles">
        <Tile label="Manuscript" value={fmt(total)} unit="words" />
        <Tile
          label="Today"
          value={fmt(todayWords)}
          unit={goals.dailyWords ? `of ${fmt(goals.dailyWords)}` : 'words'}
          fraction={goals.dailyWords ? Math.max(0, todayWords) / goals.dailyWords : undefined}
        />
        <Tile label="This session" value={fmt(sessionWords)} unit="words" />
        <Tile label="Streak" value={fmt(run)} unit={run === 1 ? 'day' : 'days'} />
      </div>

      {progress && (
        <section className="stats-section">
          <h3>Manuscript goal</h3>
          <Meter fraction={progress.fraction} label="Manuscript goal progress" />
          <p className="stats-line">
            {fmt(total)} of {fmt(goals.projectWords!)} words ({Math.floor(progress.fraction * 100)}%)
            {progress.remaining > 0 ? ` · ${fmt(progress.remaining)} to go` : ' · reached!'}
          </p>
          {progress.pace !== undefined && progress.remaining > 0 && (
            <p className="stats-line muted">
              {fmt(progress.pace)} words a day to finish by {dayLabel(goals.deadline!, { dateStyle: 'medium' })} ({progress.daysLeft} {progress.daysLeft === 1 ? 'day' : 'days'} left, including today).
            </p>
          )}
          {progress.overdue && <p className="stats-line stats-warn">The finish date has passed. Pick a new one below.</p>}
        </section>
      )}

      <section className="stats-section">
        <h3>Last {HISTORY_DAYS} days</h3>
        <History days={days} goal={goals.dailyWords} today={today} />
      </section>

      <PacingSection
        project={project}
        onOpen={(id) => {
          onClose()
          useWorkspaceStore.getState().openChapter(id)
        }}
      />

      <section className="stats-section">
        <h3>By status</h3>
        <table className="stats-table">
          <tbody>
            {byStatus(project).map((s) => (
              <tr key={s.status}>
                <td><span className={`status-dot status-dot--${s.status}`} /> {s.status[0].toUpperCase() + s.status.slice(1)}</td>
                <td>{s.chapters} {s.chapters === 1 ? 'chapter' : 'chapters'}</td>
                <td>{fmt(s.words)} words</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <GoalsForm key={project.id} goals={goals} />
    </Dialog>
  )
}

function Tile({ label, value, unit, fraction }: { label: string; value: string; unit: string; fraction?: number }) {
  return (
    <div className="stats-tile">
      <span className="stats-tile-label">{label}</span>
      <span className="stats-tile-value">{value}</span>
      <span className="stats-tile-unit">{unit}</span>
      {fraction !== undefined && <Meter fraction={fraction} label={`${label} goal progress`} small />}
    </div>
  )
}

/** A horizontal progress bar. `fraction` is clamped to 0..1. */
function Meter({ fraction, label, small }: { fraction: number; label: string; small?: boolean }) {
  const f = Math.max(0, Math.min(1, fraction))
  return (
    <div className={`stats-meter ${small ? 'stats-meter--small' : ''}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f * 100)}>
      <div className={`stats-meter-fill ${f >= 1 ? 'stats-meter-fill--done' : ''}`} style={{ width: `${f * 100}%` }} />
    </div>
  )
}

/** Bar per day; a dashed line marks the daily goal. Hover a bar for its numbers. */
function History({ days, goal, today }: { days: { day: string; words: number }[]; goal?: number; today: string }) {
  const max = Math.max(goal ?? 0, ...days.map((d) => d.words), 1)
  const written = days.filter((d) => d.words > 0)
  return (
    <div className="stats-history">
      <div className="stats-chart" role="img" aria-label={`Words per day. ${written.length} of the last ${days.length} days had writing.`}>
        {goal ? <div className="stats-goal-line" style={{ bottom: `${(goal / max) * 100}%` }} data-tip={`Daily goal: ${fmt(goal)}`} /> : null}
        {written.length === 0 && (
          <div className="stats-chart-empty">
            <EmptyState title={`No writing in the last ${days.length} days`} compact>
              Each day's words rise here as you write.
            </EmptyState>
          </div>
        )}
        {days.map((d) => (
          <div
            key={d.day}
            className="stats-bar-slot"
            data-tip={`${dayLabel(d.day, { weekday: 'short', month: 'short', day: 'numeric' })}: ${fmt(d.words)} words`}
          >
            <div
              className={`stats-bar ${d.day === today ? 'stats-bar--today' : ''} ${goal && d.words >= goal ? 'stats-bar--met' : ''}`}
              style={{ height: `${(Math.max(0, d.words) / max) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="stats-axis">
        <span>{dayLabel(days[0].day)}</span>
        <span>Today</span>
      </div>
    </div>
  )
}

/** Editable goals. Word goals save on Enter or when leaving the field; the date saves when picked. */
function GoalsForm({ goals }: { goals: WritingGoals }) {
  const setGoals = useProjectStore((s) => s.setGoals)
  const [projectWords, setProjectWords] = useState(goals.projectWords ? String(goals.projectWords) : '')
  const [dailyWords, setDailyWords] = useState(goals.dailyWords ? String(goals.dailyWords) : '')

  // The deadline is always passed explicitly: undefined means "no deadline", never "keep it".
  const commit = (deadline: string | undefined) =>
    setGoals({ projectWords: parseWordTarget(projectWords), dailyWords: parseWordTarget(dailyWords), deadline })
  const keepDeadline = () => commit(goals.deadline)
  const field = { onBlur: keepDeadline, onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && keepDeadline(), inputMode: 'numeric' as const }

  return (
    <section className="stats-section">
      <h3>Goals</h3>
      <div className="stats-goals">
        <label>
          Manuscript length
          <input value={projectWords} placeholder="e.g. 90,000" onChange={(e) => setProjectWords(e.target.value)} {...field} />
        </label>
        <label>
          Words per day
          <input value={dailyWords} placeholder="e.g. 1,000" onChange={(e) => setDailyWords(e.target.value)} {...field} />
        </label>
        <label>
          Finish by
          <DatePicker
            value={goals.deadline ?? ''}
            onChange={(day) => commit(day || undefined)}
            placeholder="No date"
            ariaLabel="Finish by"
            min={localDay()}
          />
        </label>
      </div>
      <p className="stats-line muted">Leave a field empty for no goal. Words written are net: cutting text counts against the day.</p>
    </section>
  )
}
