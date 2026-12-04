#!/usr/bin/env node
/**
 * API reference generator and documentation check.
 *
 *   node scripts/docs.mjs          regenerate docs/api-reference.md from TSDoc comments
 *   node scripts/docs.mjs --check  fail if an export is undocumented or the reference is stale
 *
 * The doc comments in the source are the single source of truth; this script
 * only collects them into one browsable file so it can never drift. It parses
 * with oxc-parser (TypeDoc needs the TypeScript compiler API, which the
 * native TypeScript 7 compiler doesn't ship).
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { parseSync } from 'oxc-parser'

const ROOT = join(import.meta.dirname, '..')
const SRC = join(ROOT, 'src')
const OUT = join(ROOT, 'docs', 'api-reference.md')
const CHECK = process.argv.includes('--check')

/** All .ts/.tsx source files except tests and ambient declarations, sorted. */
function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const p = join(dir, e.name)
      if (e.isDirectory()) return sourceFiles(p)
      if (!/\.tsx?$/.test(e.name) || /\.test\.tsx?$/.test(e.name) || e.name.endsWith('.d.ts')) return []
      return [p]
    })
    .sort()
}

/** Turn a raw `/** … *\/` body into Markdown. */
function renderDoc(raw) {
  const lines = raw
    .replace(/^\*/, '')
    .split('\n')
    .map((l) => l.replace(/^\s*\* ?/, '').replace(/\s+$/, ''))
  const out = []
  for (const line of lines) {
    const param = line.match(/^@param\s+(\S+)\s*(?:-\s*)?(.*)$/)
    const ret = line.match(/^@returns?\s*(.*)$/)
    const mod = line.match(/^@module\b/)
    if (mod) continue
    if (param) out.push(`- \`${param[1]}\`: ${param[2]}`)
    else if (ret) out.push(`- **Returns:** ${ret[1]}`)
    else out.push(line)
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/** The comment ending right before `pos` (only whitespace between), if it's a doc comment. */
function docBefore(comments, code, pos) {
  for (let i = comments.length - 1; i >= 0; i--) {
    const c = comments[i]
    if (c.end > pos) continue
    if (code.slice(c.end, pos).trim() !== '') return null
    return c.type === 'Block' && c.value.startsWith('*') ? c : null
  }
  return null
}

/** Name(s), kind and a short signature for an exported declaration. */
function describe(decl, code) {
  const text = (n) => code.slice(n.start, n.end)
  switch (decl.type) {
    case 'FunctionDeclaration': {
      const sig = code.slice(decl.start, decl.body ? decl.body.start : decl.end).trim()
      return [{ name: decl.id.name, kind: /^[A-Z]/.test(decl.id.name) ? 'component' : 'function', sig }]
    }
    case 'ClassDeclaration':
      return [{ name: decl.id.name, kind: 'class', sig: `class ${decl.id.name}` }]
    case 'TSInterfaceDeclaration':
    case 'TSTypeAliasDeclaration':
    case 'TSEnumDeclaration': {
      const full = text(decl)
      const kind = decl.type === 'TSInterfaceDeclaration' ? 'interface' : decl.type === 'TSEnumDeclaration' ? 'enum' : 'type'
      return [{ name: decl.id.name, kind, sig: full.split('\n').length <= 30 ? full : full.split('\n')[0] + ' …' }]
    }
    case 'VariableDeclaration':
      return decl.declarations
        .filter((d) => d.id.type === 'Identifier')
        .map((d) => {
          const ann = d.id.typeAnnotation ? text(d.id.typeAnnotation) : ''
          const init = d.init ? text(d.init) : ''
          const arrow = d.init && d.init.type === 'ArrowFunctionExpression'
          const sig = arrow
            ? `const ${d.id.name} = ${code.slice(d.init.start, d.init.body.start).trim()} …`
            : `const ${d.id.name}${ann}${init && init.length <= 80 && !init.includes('\n') ? ` = ${init}` : ''}`
          return { name: d.id.name, kind: arrow ? 'function' : 'const', sig }
        })
    default:
      return []
  }
}

const modules = []
const missing = []

for (const file of sourceFiles(SRC)) {
  const code = readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
  const { program, comments, errors } = parseSync(file, code)
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`)
  const rel = relative(ROOT, file).split(sep).join('/')

  // Module doc: a leading block with @module, or a leading block followed by imports.
  const first = program.body[0]
  const lead = comments.find((c) => c.type === 'Block' && c.value.startsWith('*') && (!first || c.end <= first.start))
  const moduleDoc =
    lead && (lead.value.includes('@module') || first?.type === 'ImportDeclaration' || !docBefore(comments, code, first?.start ?? 0))
      ? renderDoc(lead.value)
      : ''

  const items = []
  for (const stmt of program.body) {
    const decl =
      stmt.type === 'ExportNamedDeclaration' ? stmt.declaration
      : stmt.type === 'ExportDefaultDeclaration' ? stmt.declaration
      : null
    if (!decl) continue
    const doc = docBefore(comments, code, stmt.start)
    const isModuleDoc = doc && doc === lead && moduleDoc && first?.type === 'ImportDeclaration'
    for (const d of describe(decl, code)) {
      const line = code.slice(0, stmt.start).split('\n').length
      if (!doc || isModuleDoc) missing.push(`${rel}:${line}  ${d.kind} ${d.name}`)
      items.push({ ...d, line, doc: doc && !isModuleDoc ? renderDoc(doc.value) : '' })
    }
  }
  if (items.length || moduleDoc) modules.push({ rel, moduleDoc, items })
}

// ---- render ---------------------------------------------------------------
const anchor = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
let md = `# API reference

Generated from the doc comments in \`src/\` by \`npm run docs\`. Don't edit by hand:
change the comment in the source and regenerate. For how the pieces fit
together, start with [architecture.md](architecture.md).

`
let group = ''
for (const m of modules) {
  const g = m.rel.split('/').slice(1, -1).slice(0, 2).join('/') || 'src'
  if (g !== group) {
    group = g
    md += `- **${g}**\n`
  }
  md += `  - [${m.rel.replace(/^src\//, '')}](#${anchor(m.rel)})\n`
}
for (const m of modules) {
  md += `\n---\n\n## ${m.rel}\n\n[Source](../${m.rel})\n\n`
  if (m.moduleDoc) md += `${m.moduleDoc}\n\n`
  for (const it of m.items) {
    md += `### \`${it.name}\` <sub>${it.kind}</sub>\n\n\`\`\`ts\n${it.sig}\n\`\`\`\n\n`
    md += it.doc ? `${it.doc}\n\n` : `_Undocumented._\n\n`
  }
}
md = md.replace(/\n{3,}/g, '\n\n')

if (CHECK) {
  let failed = false
  if (missing.length) {
    console.error(`Undocumented exports (${missing.length}). Add a /** … */ comment above each:\n  ${missing.join('\n  ')}`)
    failed = true
  }
  // Ignore line-ending differences (git may check the file out with CRLF on Windows).
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') !== md) {
    console.error('docs/api-reference.md is out of date. Run: npm run docs')
    failed = true
  }
  if (failed) process.exit(1)
  console.log(`docs ok: ${modules.length} modules, ${modules.reduce((n, m) => n + m.items.length, 0)} exports documented`)
} else {
  writeFileSync(OUT, md)
  console.log(`wrote ${relative(ROOT, OUT)} (${modules.length} modules)${missing.length ? `; ${missing.length} undocumented` : ''}`)
}
