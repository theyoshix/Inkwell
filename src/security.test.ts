/**
 * Guards for docs/guides/security.md: nothing an AI reply or an opened file
 * says can run as code in Inkwell. Text never becomes HTML, the shipped page
 * refuses scripts that aren't Inkwell's own, and the native side offers no
 * way to run programs.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

function sources(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`
    if (e.isDirectory()) return sources(path)
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [path] : []
  })
}

describe('security', () => {
  it('turns no text into HTML or code', () => {
    const sinks = /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write|srcdoc|new Function\(|\beval\(/
    const found = sources('src').filter((f) => sinks.test(read(f)))
    expect(found).toEqual([])
  })

  it('ships a page that runs only its own scripts', () => {
    const csp: string = JSON.parse(read('src-tauri/tauri.conf.json')).app.security.csp
    const directive = (name: string) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `)) ?? ''
    expect(directive('script-src')).toMatch(/^script-src 'self'/)
    expect(directive('script-src')).not.toMatch(/'unsafe-inline'|'unsafe-eval'|https?:|\*/)
    expect(directive('default-src')).toBe("default-src 'self'")
    // Pictures only from Inkwell itself: a reply can't make the page fetch from a stranger's server.
    expect(directive('img-src')).not.toMatch(/https?:/)
    // The page fetches nothing from the internet itself: requests go through the native side (keys filled in there).
    expect(directive('connect-src')).not.toMatch(/https:/)
  })

  it('gives the page no way to run programs', () => {
    const cargo = read('src-tauri/Cargo.toml')
    expect(cargo).not.toMatch(/tauri-plugin-shell/)
    const caps = read('src-tauri/capabilities/default.json')
    expect(caps).not.toMatch(/shell:|opener:allow-open-path|opener:default/)
    // Links open in the browser, and only web addresses.
    const opener = JSON.parse(caps).permissions.find((p: { identifier?: string }) => p.identifier === 'opener:allow-open-url')
    expect(opener.allow.map((a: { url: string }) => a.url).sort()).toEqual(['http://*', 'https://*'])
  })

  it('never grants program files, the Startup folder or app settings', () => {
    const folders = read('src-tauri/src/folders.rs')
    for (const ext of ['exe', 'bat', 'cmd', 'ps1', 'vbs', 'lnk', 'msi', 'scr']) expect(folders).toContain(`"${ext}"`)
    expect(folders).toContain('join("AppData")')
    expect(folders).toContain('join("Library")')
    for (const ext of ['sh', 'desktop']) expect(folders).toContain(`"${ext}"`)
    expect(folders).toContain("starts_with('.')")
  })

  it('never hands an API key to the page, and sends one only to its own host', () => {
    const secrets = read('src-tauri/src/secrets.rs')
    expect(secrets).toMatch(/if is_api_key\(&name\) \{\s*return Err/)
    const keyed = read('src-tauri/src/keyed.rs')
    // The key's name comes from the request's own address, never from the page.
    expect(keyed).toMatch(/read\(&key_name_for\(&url\)\?\)/)
    expect(keyed).not.toMatch(/key_name: String/)
  })
})
