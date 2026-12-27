// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { TimelineView } from '@/features/timeline/TimelineView'
import { BornRow } from './BornRow'
import { CalendarDialog } from './CalendarDialog'
import { useCalendarStore } from './calendarStore'

const project = () => useProjectStore.getState().project
const input = (label: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
/** Type into a field and leave it. */
async function type(el: HTMLInputElement, text: string) {
  await act(async () => {
    el.focus()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => el.blur())
}

let root: Root
let errors: ReturnType<typeof vi.spyOn>
beforeEach(async () => {
  localStorage.clear()
  errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  await useProjectStore.getState().createProject(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'), 'localStorage')
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<CalendarDialog />))
  await act(async () => useCalendarStore.getState().show())
  await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Start from this')!.click())
})
afterEach(async () => {
  await act(async () => root.unmount())
  expect(errors).not.toHaveBeenCalled()
  errors.mockRestore()
})

it('is made and changed in the window, a step at a time', async () => {
  await type(input('Name of month 1'), 'Frostfall')
  await type(input('Days in Frostfall'), '40')
  await type(input('Days in Frostfall'), 'lots')
  await type(input('Year of story day 1'), '412')
  await type(input('Weekdays'), 'Moonday, Ashday')
  expect(project().calendar!.months[0]).toMatchObject({ name: 'Frostfall', days: 40 })
  expect(document.querySelector('.cal-samples')!.textContent).toContain('Moonday 7 Second Month 412')
  act(() => void useProjectStore.getState().undo())
  expect(project().calendar!.weekdays).toHaveLength(7)
})

it('takes a date for a story day on the timeline, and shows it', async () => {
  await act(async () => root.render(<TimelineView />))
  await type(input('Story day of Ashfall'), '3 Second Month')
  expect(project().chapters[project().chapterOrder[1]].storyDay).toBe(33)
  expect(document.querySelector('.timeline-date')!.textContent).toContain('3 Second Month 1')
})

it('keeps a birth date it can read, and leaves one it can’t to be put right', async () => {
  const Row = () => <BornRow entry={useProjectStore((s) => s.project.codex.cx_mira)} asOf={null} />
  await act(async () => root.render(<Row />))
  await type(input('Born'), 'aged 24')
  expect(project().codex.cx_mira.born).toEqual({ year: -23 })
  expect(document.body.textContent).toContain('about 24 years old here')
  await type(input('Born'), 'the bad winter')
  expect(input('Born').value).toBe('the bad winter')
  expect(input('Born').getAttribute('aria-invalid')).toBe('true')
  await type(input('Born'), '')
  expect(project().codex.cx_mira.born).toBeUndefined()
})
