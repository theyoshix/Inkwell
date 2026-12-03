import { create } from 'zustand'
import { saveFile } from '@/lib/platform/saveFile'
import {
  askConfirm,
  browseForFile,
  findSkin,
  newSkinId,
  resolveSkin,
  safeTokenValue,
  skinFromFile,
  skinToFile,
  THEMES,
  usePrefsStore,
  useThemeStore,
  type CustomSkin,
  type FontRole,
  type TokenName,
} from '@/ui'

interface SkinEditorState {
  /** The skin being edited, shown live across the app; null when the editor is closed. */
  draft: CustomSkin | null
  /** True when the draft is a new skin, not yet saved. */
  isNew: boolean
  /** Changed since it was opened or saved. */
  dirty: boolean
}

/** The skin editor: the draft it edits. Shown by SkinEditor.tsx. */
export const useSkinEditorStore = create<SkinEditorState>()(() => ({ draft: null, isNew: false, dirty: false }))

const prefs = () => usePrefsStore.getState()

/** Show the draft across the app. */
function show(draft: CustomSkin, dirty: boolean) {
  useSkinEditorStore.setState({ draft, dirty })
  useThemeStore.getState().preview(resolveSkin(draft))
}

/**
 * Open the editor on a skin: the writer's own is edited in place; a built-in
 * one starts a new skin made from it. Defaults to the skin in use. Does
 * nothing while the editor is open.
 */
export function openSkinEditor(skinId = prefs().skin): void {
  // Already open: keep the draft (and its unsaved changes).
  if (useSkinEditorStore.getState().draft) return
  const mine = prefs().customSkins.find((s) => s.id === skinId)
  if (mine) {
    useSkinEditorStore.setState({ isNew: false })
    show(structuredClone(mine), false)
    return
  }
  const base = findSkin(skinId, [])
  useSkinEditorStore.setState({ isNew: true })
  show({ id: newSkinId(), name: `My ${base.name}`, base: base.id, tokens: {}, fonts: {} }, false)
}

/** Change the draft. */
export function editDraft(change: (draft: CustomSkin) => CustomSkin): void {
  const { draft } = useSkinEditorStore.getState()
  if (draft) show(change(draft), true)
}

/** Set a token (null puts back the base skin's value). Unsafe values are ignored. */
export function setDraftToken(token: TokenName, value: string | null): void {
  if (value !== null && !safeTokenValue(value)) return
  editDraft((d) => {
    const tokens = { ...d.tokens }
    const base = findSkin(d.base, []).tokens[token]
    if (value === null || value.trim() === base) delete tokens[token]
    else tokens[token] = value.trim()
    return { ...d, tokens }
  })
}

/** Set a font role (null follows the base skin). */
export function setDraftFont(role: FontRole, id: string | null): void {
  editDraft((d) => {
    const fonts = { ...d.fonts }
    if (id === null || id === findSkin(d.base, []).fonts[role]) delete fonts[role]
    else fonts[role] = id
    return { ...d, fonts }
  })
}

/** Save the draft (and choose it), keeping the editor open. */
export function saveDraft(): void {
  const { draft, isNew } = useSkinEditorStore.getState()
  if (!draft) return
  const saved = { ...draft, name: draft.name.trim() || 'My skin' }
  const list = prefs().customSkins
  prefs().set({ customSkins: isNew ? [...list, saved] : list.map((s) => (s.id === saved.id ? saved : s)) })
  useThemeStore.getState().setTheme(saved.id)
  useSkinEditorStore.setState({ draft: saved, isNew: false, dirty: false })
  useThemeStore.getState().preview(resolveSkin(saved))
}

/**
 * Close the editor and show the chosen skin again, dropping unsaved changes
 * (asks first when there are some).
 * @returns false if the writer chose to keep editing.
 */
export async function closeSkinEditor(): Promise<boolean> {
  const { dirty } = useSkinEditorStore.getState()
  if (dirty && !(await askConfirm({ title: 'Discard changes?', message: 'The changes to this skin haven’t been saved.', confirmLabel: 'Discard', danger: true }))) return false
  useSkinEditorStore.setState({ draft: null, isNew: false, dirty: false })
  useThemeStore.getState().preview(null)
  return true
}

/** Close the editor before choosing another skin (asks about unsaved changes). @returns false if the writer kept editing. */
const leaveEditor = () => (useSkinEditorStore.getState().draft ? closeSkinEditor() : Promise.resolve(true))

/** Choose a skin, closing the editor first if it's open. */
export async function chooseSkin(id: string): Promise<void> {
  if (await leaveEditor()) useThemeStore.getState().setTheme(id)
}

/** Copy one of the writer's skins (or a built-in one) as a new skin of theirs, and choose it. */
export async function duplicateSkin(id: string): Promise<void> {
  if (!(await leaveEditor())) return
  const source = prefs().customSkins.find((s) => s.id === id)
  const copy: CustomSkin = source
    ? { ...structuredClone(source), id: newSkinId(), name: `${source.name} copy` }
    : { id: newSkinId(), name: `My ${findSkin(id, []).name}`, base: findSkin(id, []).id, tokens: {}, fonts: {} }
  prefs().set({ customSkins: [...prefs().customSkins, copy] })
  useThemeStore.getState().setTheme(copy.id)
}

/** Delete one of the writer's skins, after asking; the skin it was made from is chosen if it was in use. */
export async function deleteSkin(id: string): Promise<void> {
  const skin = prefs().customSkins.find((s) => s.id === id)
  if (!skin) return
  if (!(await leaveEditor())) return
  const ok = await askConfirm({ title: `Delete “${skin.name}”?`, message: 'The skin is deleted from this computer. This can’t be undone; export it first to keep a copy.', confirmLabel: 'Delete', danger: true })
  if (!ok) return
  if (prefs().skin === id) useThemeStore.getState().setTheme(skin.base)
  prefs().set({ customSkins: prefs().customSkins.filter((s) => s.id !== id) })
}

/** Save one of the writer's skins as a `.inkwell-skin.json` file to share. */
export async function exportSkin(id: string): Promise<string | null> {
  const skin = prefs().customSkins.find((s) => s.id === id)
  if (!skin) return null
  return saveFile({ fileName: `${skin.name}.inkwell-skin.json`, data: skinToFile(skin), mime: 'application/json', filterName: 'Inkwell skin', extension: 'json' })
}

/**
 * Add a skin from a `.inkwell-skin.json` file and choose it.
 * @returns its name, or null if cancelled.
 */
export async function importSkin(): Promise<string | null> {
  if (!(await leaveEditor())) return null
  const file = await browseForFile({
    title: 'Import a skin',
    extensions: ['json'],
    filterName: 'Inkwell skin',
    confirmLabel: 'Import',
    describe: (f) => {
      const skin = skinFromFile(new TextDecoder().decode(f.bytes))
      return `${skin.name} · made from ${findSkin(skin.base, []).name}`
    },
  })
  if (!file) return null
  const skin = skinFromFile(new TextDecoder().decode(file.bytes))
  prefs().set({ customSkins: [...prefs().customSkins, skin] })
  useThemeStore.getState().setTheme(skin.id)
  return skin.name
}

/** Whether a skin id is one of the built-in skins (they can't be edited or deleted). */
export const isBuiltInSkin = (id: string) => THEMES.some((t) => t.id === id)
