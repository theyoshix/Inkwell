import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/** 11px at the interface's normal size (14px root). */
const SMALLEST_REM = 0.786
/** Drawn small on purpose: the little window in each theme's preview. */
const PICTURES = ['skinCard.css']

describe('interface text', () => {
  it('is never set smaller than 11px, and grows with Interface size', () => {
    const src = fileURLToPath(new URL('../../', import.meta.url))
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css') && !PICTURES.some((p) => f.endsWith(p)))
    const small: string[] = []
    for (const file of files) {
      const css = readFileSync(src + file, 'utf8')
      for (const [, n, unit] of css.matchAll(/font(?:-size)?:[^;}]*?(?<![\w.-])([\d.]+)(rem|px)\b/g)) {
        if (unit === 'rem' ? Number(n) < SMALLEST_REM : Number(n) < 11) small.push(`${file}: ${n}${unit}`)
      }
    }
    expect(small).toEqual([])
  })
})
