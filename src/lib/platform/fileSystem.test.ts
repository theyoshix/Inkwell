import { describe, expect, it } from 'vitest'
import { crumbsOf, hasExtension, joinPath, parentOf, sortEntries } from './fileSystem'

describe('paths', () => {
  it('joins and climbs Windows paths', () => {
    expect(joinPath('C:\\Users\\Cecil', 'Documents')).toBe('C:\\Users\\Cecil\\Documents')
    expect(joinPath('C:\\', 'Users')).toBe('C:\\Users')
    expect(parentOf('C:\\Users\\Cecil')).toBe('C:\\Users')
    expect(parentOf('C:\\Users')).toBe('C:\\')
    expect(parentOf('C:\\')).toBeNull()
  })

  it('joins and climbs POSIX paths', () => {
    expect(joinPath('/home/cecil', 'Books')).toBe('/home/cecil/Books')
    expect(parentOf('/home/cecil')).toBe('/home')
    expect(parentOf('/home')).toBe('/')
    expect(parentOf('/')).toBeNull()
  })

  it('breaks a path into crumbs, top first', () => {
    expect(crumbsOf('C:\\Users\\Cecil').map((c) => c.label)).toEqual(['C:', 'Users', 'Cecil'])
    expect(crumbsOf('/home/cecil').map((c) => [c.label, c.path])).toEqual([
      ['/', '/'],
      ['home', '/home'],
      ['cecil', '/home/cecil'],
    ])
  })
})

describe('entries', () => {
  it('puts folders first, sorts naturally, and hides hidden files', () => {
    const sorted = sortEntries([
      { name: 'chapter 10.txt', path: '', isFolder: false },
      { name: '.git', path: '', isFolder: true },
      { name: 'chapter 2.txt', path: '', isFolder: false },
      { name: 'Drafts', path: '', isFolder: true },
      { name: 'desktop.ini', path: '', isFolder: false },
    ])
    expect(sorted.map((e) => e.name)).toEqual(['Drafts', 'chapter 2.txt', 'chapter 10.txt'])
  })

  it('matches extensions in any case', () => {
    expect(hasExtension('Novel.DOCX', ['docx', 'md'])).toBe(true)
    expect(hasExtension('notes', ['txt'])).toBe(false)
  })
})

describe('names in the browser', () => {
  it('adds the extension only when it is missing', async () => {
    const { withExtension } = await import('./fileSystem')
    expect(withExtension('Lantern', 'docx')).toBe('Lantern.docx')
    expect(withExtension('Lantern.DOCX', 'docx')).toBe('Lantern.DOCX')
    expect(withExtension('v1.2 draft ', 'docx')).toBe('v1.2 draft.docx')
  })

  it('says why a name won’t do', async () => {
    const { nameProblem } = await import('./fileSystem')
    expect(nameProblem('  ')).toBe('Give it a name.')
    expect(nameProblem('a/b')).toContain('can’t have')
    expect(nameProblem('CON')).toContain('Windows')
    expect(nameProblem('Book Two')).toBeNull()
  })
})
