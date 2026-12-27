import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** The panels that take turns on the left. A skin dresses all of them the same. */
const PANELS = ['.binder', '.search-panel', '.research-panel', '.cuttings-panel', '.codex-panel']

const SKINS = 'src/ui/theme/skins/'
const files = [...readdirSync(SKINS).filter((f) => f.endsWith('.css')).map((f) => SKINS + f), 'src/app/app.css', 'src/ui/background/fieldInputs.ts', 'src/ui/sky/moonlight.ts']

describe('the left panels', () => {
  it.each(files)('are listed together in %s', (file) => {
    // Rules that name two or more of them are about the panels as a set.
    const lists = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split(/[{};]|\n(?=const|export)/)
    const names = lists.map((l) => PANELS.filter((p) => new RegExp(`\\${p}(?![\\w-])`).test(l))).filter((n) => n.length > 1)
    for (const n of names) expect(n).toEqual(PANELS)
  })
})
