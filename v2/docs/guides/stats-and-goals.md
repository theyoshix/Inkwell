# Writing stats and goals

Code: [`src/features/stats/`](../../src/features/stats/).

Click the word total at the bottom of the binder, or App menu → **Writing
stats & goals…**, to open the [StatsDialog](../../src/features/stats/StatsDialog.tsx):
manuscript words, today, this session, streak, progress toward the manuscript
goal, the last 30 days as a bar chart, words by chapter status, and the goals form.

## What's stored

Both live in the project (`project.json`), so they travel with it:

- `goals: WritingGoals`: `projectWords`, `dailyWords`, `deadline` (`YYYY-MM-DD`).
  Every goal is optional. `projectStore.setGoals` drops empty or invalid ones.
- `writingLog: Record<'YYYY-MM-DD', number>`: net words written per **local** day.

Session words are not saved (`useStatsStore.sessionWords`, reset when another project opens).

## How words are counted

[statsStore.ts](../../src/features/stats/statsStore.ts) subscribes to the
project store. On every change it calls `wordsWritten(prev, next)`, which sums
the change in `wordCount` of chapters present in **both** versions, and adds
that to today's entry with `projectStore.logWords`.

- Net, not gross: deleting text counts against the day (a day can be negative).
- Deleting or adding a whole chapter is not counted, so removing a 3,000-word
  chapter doesn't look like a terrible day.
- Anything that changes a chapter's text counts: typing, paste, Lunaris
  inserts, project Replace all, restoring a snapshot.
- `logWords` changes only the log, not chapters, so the subscription doesn't
  trigger itself.

## Calculations

All pure, in [stats.ts](../../src/features/stats/stats.ts), tested in `stats.test.ts`:

| Function | Meaning |
|---|---|
| `streak(log, today, dailyGoal?)` | Consecutive days ending today (or yesterday, if today is still empty) that reached the daily goal, or had any words without one. |
| `goalProgress(goals, total, today)` | Fraction done, words remaining, days left including today, and the words per day needed to finish by the deadline. |
| `recentDays(log, today, n)` | The last `n` days, oldest first, zero-filled, for the chart. |
| `byStatus(project)` | Chapters and words per status. |

Days are handled as local `YYYY-MM-DD` strings (`localDay`, `parseDay`,
`addDays`, `daysBetween`), so "today" is the writer's today and daylight-saving
changes don't shift dates.

## Pacing

The dialog's **Pacing** section ([PacingSection](../../src/features/stats/PacingSection.tsx),
pure parts in [pacing.ts](../../src/features/stats/pacing.ts), tested in
`pacing.test.ts`) shows the shape of the book:

- **Chapter lengths**: one bar per chapter in manuscript order, split into
  its scenes (scene words scaled to the chapter's count, `chapterLengths`),
  with a dashed line at the average. Hover for the numbers; click a bar to
  close the dialog and open the chapter.
- **Who appears where**: the eight characters in the most chapters, one row
  each, a cell per chapter shaded by mentions in steps (1, 2–3, 4–6, 7+;
  `presenceStep`) so one chatty chapter doesn't wash out the rest. It uses
  `findAppearances`, the same data as the canvas and timeline. A name's
  tooltip says how many chapters they're in and their longest absence.
- Both are one hue (the accent) on the theme's surfaces, so every skin and
  dark mode read the same; every bar and cell has a text label for screen
  readers.

## UI notes

- The chart is one series, so it has no legend; the heading names it. Bars
  that reach the daily goal are drawn at full strength, today's bar is outlined,
  and a dashed line marks the goal. Hover a bar for its date and count (themed tooltip).
- The binder footer shows today's words and, with a daily goal, a thin progress bar.
- The dialog opens with focus on **Done** (`Dialog initialFocus="action"`) so
  it doesn't scroll down to the goals form.
- The finish date uses the themed `DatePicker` from `@/ui` (no past dates).
  Word goals accept "90,000" or "90k" (`parseWordTarget`).
