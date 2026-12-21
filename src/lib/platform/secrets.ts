/**
 * @module lib/platform/secrets
 *
 * Secrets such as API keys, kept in the OS credential store (Windows
 * Credential Manager, macOS Keychain, Linux Secret Service) through the
 * Rust commands in `src-tauri/src/secrets.rs`.
 *
 * In the browser preview there's no safe place to put them, so they're
 * held in memory only and forgotten on reload.
 */
import { isTauri } from './env'

const memory = new Map<string, string>()

/** True if secrets survive restarts (desktop app), false in the browser preview. */
export const secretsArePersistent = isTauri

async function invoke<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<T>(cmd, args)
}

/** Whether a secret is set, without reading it (the only way to ask about an API key on the desktop). */
export async function hasSecret(name: string): Promise<boolean> {
  if (!isTauri) return memory.has(name)
  return invoke<boolean>('secret_exists', { name })
}

/** Read a secret; null if it was never set. On the desktop, API keys (`api-key:…`) can't be read back. */
export async function getSecret(name: string): Promise<string | null> {
  if (!isTauri) return memory.get(name) ?? null
  return invoke<string | null>('secret_get', { name })
}

/** Store a secret, or remove it when `value` is empty. */
export async function setSecret(name: string, value: string): Promise<void> {
  if (!isTauri) {
    if (value) memory.set(name, value)
    else memory.delete(name)
    return
  }
  await invoke<void>(value ? 'secret_set' : 'secret_delete', value ? { name, value } : { name })
}
