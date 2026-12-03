/**
 * @module lib/crypto/sealing
 *
 * Project encryption's cryptography, on the platform's WebCrypto only.
 *
 * Every file of an encrypted project is sealed with one random data key
 * (AES-256-GCM). The data key itself is kept in the project's
 * `encryption.json`, wrapped twice: once with a key derived from the
 * password (PBKDF2-SHA-256, 600,000 rounds), once with a key derived from the
 * recovery key shown when encryption was turned on. Changing the password
 * rewraps the data key; no file has to be written again.
 *
 * A sealed file is the bytes `INKWELL` + 0x01, a 12-byte nonce, then the
 * ciphertext (with its tag). Anything else is read as a plain file, so a
 * folder half-way through being encrypted (or decrypted) still opens.
 */

/** The data key, wrapped with a key derived from a password or the recovery key. */
export interface WrappedKey {
  /** Base64 nonce. */
  iv: string
  /** Base64 ciphertext of the raw data key. */
  data: string
}

/** `encryption.json`: how to get from the password (or recovery key) to the data key. Holds no secret on its own. */
export interface EncryptionHeader {
  format: 'inkwell-encryption'
  version: 1
  /** Random; names the remembered key in the OS keychain. */
  id: string
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string }
  password: WrappedKey
  recovery: WrappedKey
  /** A known text sealed with the data key, to check a remembered key still fits. */
  check: string
}

/** An unlocked project's key, with the header it came from. */
export interface ProjectKey {
  key: CryptoKey
  header: EncryptionHeader
}

const ITERATIONS = 600_000
const MAGIC = new TextEncoder().encode('INKWELL\x01')
const CHECK = 'inkwell-encryption-check'
/** How a sealed text starts where only text can be kept (the browser preview's localStorage). */
export const SEALED_TEXT_PREFIX = 'inkwell-sealed:'

const subtle = () => globalThis.crypto.subtle

/** Base64 of bytes. */
export function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Bytes of base64. */
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
}

const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n))

async function deriveKey(secret: string, header: Pick<EncryptionHeader, 'kdf'>): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', new TextEncoder().encode(secret.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(header.kdf.salt), iterations: header.kdf.iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function wrap(dataKey: CryptoKey, secret: string, header: Pick<EncryptionHeader, 'kdf'>): Promise<WrappedKey> {
  const iv = random(12)
  const raw = new Uint8Array(await subtle().exportKey('raw', dataKey))
  const data = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, await deriveKey(secret, header), raw))
  return { iv: toBase64(iv), data: toBase64(data) }
}

/** The data key from a wrapped copy, or null when the secret doesn't fit. */
async function unwrap(wrapped: WrappedKey, secret: string, header: Pick<EncryptionHeader, 'kdf'>): Promise<CryptoKey | null> {
  try {
    const raw = await subtle().decrypt({ name: 'AES-GCM', iv: fromBase64(wrapped.iv) }, await deriveKey(secret, header), fromBase64(wrapped.data))
    return await importDataKey(new Uint8Array(raw))
  } catch {
    return null
  }
}

/** A data key from its raw bytes (extractable, so it can be rewrapped or remembered). */
const importDataKey = (raw: Uint8Array<ArrayBuffer>) => subtle().importKey('raw', raw, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])

// Crockford's base32: no I, L, O or U, so a written-down key can't be misread.
const RECOVERY_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** A new recovery key: 25 characters in five groups (125 random bits), e.g. `7K2QD-…`. */
export function newRecoveryKey(): string {
  const chars = [...random(25)].map((b) => RECOVERY_ALPHABET[b % 32])
  return Array.from({ length: 5 }, (_, i) => chars.slice(i * 5, i * 5 + 5).join('')).join('-')
}

/** A recovery key as typed, tidied: upper case, no spaces or dashes, O read as 0 and I or L as 1. */
export function tidyRecoveryKey(typed: string): string {
  return typed.toUpperCase().replace(/[\s-]+/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
}

/** Why a password can't be used, or null. */
export function passwordProblem(password: string): string | null {
  if ([...password].length < 8) return 'Use at least 8 characters.'
  return null
}

/**
 * Encryption for a project: a new data key, wrapped with the password and the recovery key.
 * @param recoveryKey - From `newRecoveryKey` (shown to the writer before this is called).
 */
export async function createEncryption(password: string, recoveryKey: string): Promise<ProjectKey> {
  const kdf = { name: 'PBKDF2' as const, hash: 'SHA-256' as const, iterations: ITERATIONS, salt: toBase64(random(16)) }
  const key = await subtle().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const header: EncryptionHeader = {
    format: 'inkwell-encryption',
    version: 1,
    id: crypto.randomUUID(),
    kdf,
    password: await wrap(key, password, { kdf }),
    recovery: await wrap(key, tidyRecoveryKey(recoveryKey), { kdf }),
    check: toBase64(await sealBytes(key, new TextEncoder().encode(CHECK))),
  }
  return { key, header }
}

/** The data key from the password, or null when it's the wrong one. */
export const unlockWithPassword = (header: EncryptionHeader, password: string) => unwrap(header.password, password, header)

/** The data key from the recovery key (typed any way), or null when it's the wrong one. */
export const unlockWithRecoveryKey = (header: EncryptionHeader, recoveryKey: string) => unwrap(header.recovery, tidyRecoveryKey(recoveryKey), header)

/** The header with the data key wrapped for a new password (the recovery key still works). */
export async function changePassword(project: ProjectKey, password: string): Promise<EncryptionHeader> {
  return { ...project.header, password: await wrap(project.key, password, project.header) }
}

/** Does this key open this header's project (a remembered key may belong to an older encryption)? */
export async function keyFits(header: EncryptionHeader, key: CryptoKey): Promise<boolean> {
  try {
    return new TextDecoder().decode(await openBytes(key, fromBase64(header.check))) === CHECK
  } catch {
    return false
  }
}

/** A data key as base64, to remember in the OS keychain. */
export async function exportDataKey(key: CryptoKey): Promise<string> {
  return toBase64(new Uint8Array(await subtle().exportKey('raw', key)))
}

/** A remembered data key back, or null if the text isn't one. */
export async function importRememberedKey(text: string): Promise<CryptoKey | null> {
  try {
    return await importDataKey(fromBase64(text))
  } catch {
    return null
  }
}

/** Whether `text` is a well-formed `encryption.json`. */
export function readHeader(text: string): EncryptionHeader | null {
  try {
    const h = JSON.parse(text) as Partial<EncryptionHeader> | null
    const wrapped = (w: Partial<WrappedKey> | undefined) => typeof w?.iv === 'string' && typeof w.data === 'string'
    if (h?.format !== 'inkwell-encryption' || h.version !== 1 || typeof h.id !== 'string' || typeof h.check !== 'string') return null
    if (h.kdf?.name !== 'PBKDF2' || h.kdf.hash !== 'SHA-256' || typeof h.kdf.salt !== 'string' || !(h.kdf.iterations >= 100_000)) return null
    return wrapped(h.password) && wrapped(h.recovery) ? (h as EncryptionHeader) : null
  } catch {
    return null
  }
}

/** Whether bytes are a sealed file. */
export function isSealed(bytes: Uint8Array): boolean {
  return bytes.length >= MAGIC.length + 12 && MAGIC.every((b, i) => bytes[i] === b)
}

/** Seal bytes with the data key. */
export async function sealBytes(key: CryptoKey, bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const iv = random(12)
  const sealed = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, bytes))
  const out = new Uint8Array(MAGIC.length + iv.length + sealed.length)
  out.set(MAGIC)
  out.set(iv, MAGIC.length)
  out.set(sealed, MAGIC.length + iv.length)
  return out
}

/**
 * Open sealed bytes.
 * @throws if they were changed or sealed with another key.
 */
export async function openBytes(key: CryptoKey, sealed: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const iv = sealed.slice(MAGIC.length, MAGIC.length + 12)
  try {
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv }, key, sealed.slice(MAGIC.length + 12)))
  } catch {
    throw new Error('A file of this project couldn’t be decrypted: it was changed, or belongs to another project.')
  }
}

/** Seal text into text (for localStorage). */
export async function sealText(key: CryptoKey, text: string): Promise<string> {
  return SEALED_TEXT_PREFIX + toBase64(await sealBytes(key, new TextEncoder().encode(text)))
}

/** Open text sealed by `sealText`. */
export async function openText(key: CryptoKey, sealed: string): Promise<string> {
  return new TextDecoder().decode(await openBytes(key, fromBase64(sealed.slice(SEALED_TEXT_PREFIX.length))))
}
