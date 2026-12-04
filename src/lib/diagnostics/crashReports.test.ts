import { describe, expect, it } from 'vitest'
import { addReport, describeError, isNoise, makeReport, MAX_REPORTS, readCrashReports, redact, reportText, type CrashContext } from './crashReports'

const context: CrashContext = { version: '2.0.0-alpha.0', shell: 'desktop', system: 'Windows NT 10.0', skin: 'selene', view: 'canvas' }
const at = (iso: string) => new Date(iso)

function thrown(message: string, name = 'TypeError'): Error {
  const e = new Error(message)
  e.name = name
  e.stack = `${name}: ${message}\n    at drawCard (http://localhost:5173/src/features/canvas/Card.tsx:42:7)\n    at C:\\Users\\Cecil\\AppData\\Local\\Inkwell\\app.js:1:2`
  return e
}

describe('crash reports', () => {
  it('remove user names in paths, keys, tokens and email addresses', () => {
    expect(redact('C:\\Users\\Cecil\\Documents\\Novel\\project.json')).toBe('C:\\Users\\<user>\\Documents\\Novel\\project.json')
    expect(redact('/home/cecil/books and /Users/ana/x')).toBe('/home/<user>/books and /Users/<user>/x')
    expect(redact('key sk-ant-api03-abcdefghijklmnop rejected')).toBe('key <key removed> rejected')
    expect(redact('Authorization: Bearer abc.def.ghi123')).toBe('Authorization: Bearer <removed>')
    expect(redact('write to writer@example.com')).toBe('write to <email removed>')
  })

  it('keep an error’s name, a short message and the stack’s frames', () => {
    const d = describeError(thrown('Cannot read properties of undefined'))
    expect(d).toEqual({
      name: 'TypeError',
      message: 'Cannot read properties of undefined',
      stack: '    at drawCard (http://localhost:5173/src/features/canvas/Card.tsx:42:7)\n    at C:\\Users\\<user>\\AppData\\Local\\Inkwell\\app.js:1:2',
    })
    expect(describeError('x'.repeat(1000)).message).toHaveLength(401)
    expect(describeError({ code: 7 })).toMatchObject({ name: 'Error', message: '{"code":7}', stack: '' })
    expect(describeError(undefined).message).toBe('undefined')
  })

  it('count repeats instead of keeping them twice, and keep the newest few', () => {
    const one = makeReport({ kind: 'error', error: thrown('boom') }, context, at('2026-12-03T10:00:00Z'), 'a')
    const again = makeReport({ kind: 'error', error: thrown('boom') }, { ...context, view: 'write' }, at('2026-12-03T11:00:00Z'), 'b')
    const other = makeReport({ kind: 'promise', error: thrown('other') }, context, at('2026-12-03T10:30:00Z'), 'c')
    let list = addReport(addReport([], one), other)
    list = addReport(list, again)
    expect(list.map((r) => [r.id, r.count])).toEqual([['a', 2], ['c', 1]])
    expect(list[0]).toMatchObject({ firstSeen: '2026-12-03T10:00:00.000Z', lastSeen: '2026-12-03T11:00:00.000Z', context: { view: 'write' } })
    for (let i = 0; i < 20; i++) list = addReport(list, makeReport({ kind: 'error', error: thrown(`e${i}`) }, context, at('2026-12-03T12:00:00Z'), `n${i}`))
    expect(list).toHaveLength(MAX_REPORTS)
    expect(list[0].id).toBe('n19')
  })

  it('read as a plain text file, with the writer’s note', () => {
    const r = makeReport({ kind: 'render', error: thrown('boom'), area: 'the canvas', componentStack: '\n    at Card\n    at Canvas' }, context, at('2026-12-03T10:00:00Z'), 'a')
    const text = reportText({ ...r, count: 3, lastSeen: '2026-12-03T12:00:00.000Z' }, '  I dragged a card onto the timeline.  ')
    expect(text).toContain('What:      Drawing the screen failed (the canvas)')
    expect(text).toContain('Error:     TypeError: boom')
    expect(text).toContain('When:      2026-12-03T10:00:00.000Z (3 times, last 2026-12-03T12:00:00.000Z)')
    expect(text).toContain('Inkwell:   2.0.0-alpha.0 (desktop)')
    expect(text).toContain('What I was doing\n----------------\nI dragged a card onto the timeline.\n')
    expect(text).toContain('Components\n----------\nat Card\nat Canvas')
    expect(reportText(r)).not.toContain('What I was doing')
  })

  it('skip the browser’s harmless noise, and malformed saved reports', () => {
    expect(isNoise(new Error('ResizeObserver loop completed with undelivered notifications.'))).toBe(true)
    expect(isNoise('Script error.')).toBe(true)
    expect(isNoise(new DOMException('aborted', 'AbortError'))).toBe(true)
    expect(isNoise(thrown('boom'))).toBe(false)
    const good = makeReport({ kind: 'error', error: thrown('boom') }, context, at('2026-12-03T10:00:00Z'), 'a')
    expect(readCrashReports([good, { id: 'x' }, null, { ...good, kind: 'meltdown' }])).toEqual([good])
    expect(readCrashReports('nope')).toEqual([])
  })
})
