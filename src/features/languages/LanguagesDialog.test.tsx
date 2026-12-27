// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { addLanguage, newLanguage, withWords } from './languages'
import { LanguagesDialog } from './LanguagesDialog'
import { useLanguagesStore } from './languagesStore'

it('opens on the word it was asked for, with no complaints from React', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  await useProjectStore.getState().createProject(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'), 'localStorage')
  const l = withWords(newLanguage('Marsh tongue', 'soft'), [{ word: 'velka', meaning: 'river' }, { word: 'oru', meaning: 'black' }])
  useProjectStore.getState().change((p) => addLanguage(p, l), { label: 'add a language' })
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<LanguagesDialog />))
  await act(async () => useLanguagesStore.getState().show(l.id, { word: 'velka' }))
  expect([...document.querySelectorAll<HTMLInputElement>('.langs-item .langs-word')].map((i) => i.value)).toEqual(['velka'])
  await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Sounds')!.click())
  expect(document.querySelectorAll('.langs-name')).toHaveLength(1)
  expect(errors).not.toHaveBeenCalled()
  await act(async () => root.unmount())
})
