# API reference

Generated from the doc comments in `src/` by `npm run docs`. Don't edit by hand:
change the comment in the source and regenerate. For how the pieces fit
together, start with [architecture.md](architecture.md).

- **app**
  - [app/App.tsx](#src-app-app-tsx)
  - [app/TitleBar.tsx](#src-app-titlebar-tsx)
  - [app/appCommands.ts](#src-app-appcommands-ts)
- **domain**
  - [domain/types.ts](#src-domain-types-ts)
- **features/ai**
  - [features/ai/AiPanel.tsx](#src-features-ai-aipanel-tsx)
  - [features/ai/ProviderSettings.tsx](#src-features-ai-providersettings-tsx)
  - [features/ai/actions.ts](#src-features-ai-actions-ts)
  - [features/ai/aiStore.ts](#src-features-ai-aistore-ts)
  - [features/ai/context/buildContext.ts](#src-features-ai-context-buildcontext-ts)
  - [features/ai/providers/anthropic.ts](#src-features-ai-providers-anthropic-ts)
  - [features/ai/providers/index.ts](#src-features-ai-providers-index-ts)
  - [features/ai/providers/openaiCompatible.ts](#src-features-ai-providers-openaicompatible-ts)
  - [features/ai/providers/sse.ts](#src-features-ai-providers-sse-ts)
  - [features/ai/providers/types.ts](#src-features-ai-providers-types-ts)
- **features/binder**
  - [features/binder/Binder.tsx](#src-features-binder-binder-tsx)
- **features/canvas**
  - [features/canvas/WorkspaceCanvas.tsx](#src-features-canvas-workspacecanvas-tsx)
  - [features/canvas/buildGraph.ts](#src-features-canvas-buildgraph-ts)
  - [features/canvas/cards.tsx](#src-features-canvas-cards-tsx)
- **features/codex**
  - [features/codex/CodexInspector.tsx](#src-features-codex-codexinspector-tsx)
- **features/editor**
  - [features/editor/ChapterEditor.tsx](#src-features-editor-chaptereditor-tsx)
  - [features/editor/WriteView.tsx](#src-features-editor-writeview-tsx)
  - [features/editor/editorBridge.ts](#src-features-editor-editorbridge-ts)
  - [features/editor/editorMenu.ts](#src-features-editor-editormenu-ts)
- **features/lunaris**
  - [features/lunaris/LunarisAvatar.tsx](#src-features-lunaris-lunarisavatar-tsx)
  - [features/lunaris/avatarStore.ts](#src-features-lunaris-avatarstore-ts)
  - [features/lunaris/persona.ts](#src-features-lunaris-persona-ts)
- **features/navigation**
  - [features/navigation/QuickJump.tsx](#src-features-navigation-quickjump-tsx)
  - [features/navigation/useAdjacentChapters.ts](#src-features-navigation-useadjacentchapters-ts)
  - [features/navigation/useGlobalHotkeys.ts](#src-features-navigation-useglobalhotkeys-ts)
- **features/project**
  - [features/project/NewProjectDialog.tsx](#src-features-project-newprojectdialog-tsx)
  - [features/project/projectStore.ts](#src-features-project-projectstore-ts)
  - [features/project/repository.ts](#src-features-project-repository-ts)
  - [features/project/sampleProject.ts](#src-features-project-sampleproject-ts)
  - [features/project/templates.ts](#src-features-project-templates-ts)
  - [features/project/workspaceStore.ts](#src-features-project-workspacestore-ts)
- **features/spellcheck**
  - [features/spellcheck/engine/nspellCore.ts](#src-features-spellcheck-engine-nspellcore-ts)
  - [features/spellcheck/engine/spell.worker.ts](#src-features-spellcheck-engine-spell-worker-ts)
  - [features/spellcheck/engine/types.ts](#src-features-spellcheck-engine-types-ts)
  - [features/spellcheck/engine/workerChecker.ts](#src-features-spellcheck-engine-workerchecker-ts)
  - [features/spellcheck/menuContributions.ts](#src-features-spellcheck-menucontributions-ts)
  - [features/spellcheck/spellStore.ts](#src-features-spellcheck-spellstore-ts)
  - [features/spellcheck/spellcheckExtension.ts](#src-features-spellcheck-spellcheckextension-ts)
  - [features/spellcheck/tokenize.ts](#src-features-spellcheck-tokenize-ts)
- **lib/platform**
  - [lib/platform/clipboard.ts](#src-lib-platform-clipboard-ts)
  - [lib/platform/env.ts](#src-lib-platform-env-ts)
  - [lib/platform/http.ts](#src-lib-platform-http-ts)
  - [lib/platform/window.ts](#src-lib-platform-window-ts)
- **lib/text**
  - [lib/text/fuzzy.ts](#src-lib-text-fuzzy-ts)
  - [lib/text/words.ts](#src-lib-text-words-ts)
- **ui**
  - [ui/UiLayers.tsx](#src-ui-uilayers-tsx)
- **ui/dialog**
  - [ui/dialog/AskLayer.tsx](#src-ui-dialog-asklayer-tsx)
  - [ui/dialog/Dialog.tsx](#src-ui-dialog-dialog-tsx)
  - [ui/dialog/ask.ts](#src-ui-dialog-ask-ts)
- **ui/menu**
  - [ui/menu/MenuLayer.tsx](#src-ui-menu-menulayer-tsx)
  - [ui/menu/menuStore.ts](#src-ui-menu-menustore-ts)
- **ui/select**
  - [ui/select/Select.tsx](#src-ui-select-select-tsx)
- **ui**
  - [ui/textEditMenu.ts](#src-ui-texteditmenu-ts)
- **ui/theme**
  - [ui/theme/themeStore.ts](#src-ui-theme-themestore-ts)
  - [ui/theme/themes.ts](#src-ui-theme-themes-ts)
- **ui/tooltip**
  - [ui/tooltip/TooltipLayer.tsx](#src-ui-tooltip-tooltiplayer-tsx)

---

## src/app/App.tsx

[Source](../src/app/App.tsx)

### `App` <sub>component</sub>

```ts
function App()
```

One frameless window, three columns: binder | workspace | Lunaris.
The workspace switches between the canvas overview and the writing view.

---

## src/app/TitleBar.tsx

[Source](../src/app/TitleBar.tsx)

### `TitleBar` <sub>component</sub>

```ts
function TitleBar()
```

Frameless window title bar: app menu, project, view switch, status, and our
own window buttons. Empty areas drag the window (double-click maximizes).

---

## src/app/appCommands.ts

[Source](../src/app/appCommands.ts)

### `appCommands` <sub>const</sub>

```ts
const appCommands
```

App-level commands, shared by the title-bar menu and global hotkeys so the
two never drift apart.

### `appMenuEntries` <sub>function</sub>

```ts
function appMenuEntries(): MenuEntry[]
```

Entries for the title-bar app menu (☾ Inkwell ▾). Built on each open so
checked/disabled states reflect the current project and theme.

---

## src/domain/types.ts

[Source](../src/domain/types.ts)

Core domain model. Everything persisted to disk is described here, so the
on-disk format and the UI never drift apart.

### `Id` <sub>type</sub>

```ts
type Id = string
```

Stable identifier for chapters, codex entries, relationships and projects (e.g. `ch_1a2b3c4d`).

### `ChapterStatus` <sub>type</sub>

```ts
type ChapterStatus = 'draft' | 'revising' | 'done'
```

Where a chapter is in the writing process. Drives the binder's status dot.

### `ChapterMood` <sub>type</sub>

```ts
type ChapterMood =
  | 'tense'
  | 'melancholy'
  | 'euphoric'
  | 'mysterious'
  | 'dread'
  | 'wonder'
```

Intended emotional tone of a chapter. Optional; passed to Lunaris as context.

### `Chapter` <sub>interface</sub>

```ts
interface Chapter {
  id: Id
  title: string
  synopsis: string
  status: ChapterStatus
  mood?: ChapterMood
  /** TipTap document. Stored as JSON (not HTML) so it round-trips losslessly. */
  content: JSONContent
  wordCount: number
}
```

One chapter of the manuscript. Its `content` is saved to its own file on disk.

### `CodexKind` <sub>type</sub>

```ts
type CodexKind = 'character' | 'item' | 'location' | 'faction' | 'lore'
```

Anything the AI and the writer can reference: people, things, places, lore.

### `CodexEntry` <sub>interface</sub>

```ts
interface CodexEntry {
  id: Id
  kind: CodexKind
  name: string
  /** Other names the entry is mentioned by in prose (nicknames, titles). */
  aliases: string[]
  summary: string
  /** Free-form details, e.g. "Voice & Tone", "Ruling Power", "Climate". */
  fields: Record<string, string>
  /** Always include in AI context, regardless of mentions. */
  pinned?: boolean
}
```

A codex entry: a character, item, place, faction or piece of lore.
The context engine sends relevant entries to Lunaris (see buildContext).

### `Relationship` <sub>interface</sub>

```ts
interface Relationship {
  id: Id
  from: Id
  to: Id
  label: string
}
```

A labelled link between two codex entries, drawn as an edge on the canvas.

### `CanvasLayout` <sub>interface</sub>

```ts
interface CanvasLayout {
  positions: Record<Id, { x: number; y: number }>
}
```

Where cards sit on the workspace canvas. Missing ids get auto-placed.

### `Project` <sub>interface</sub>

```ts
interface Project {
  formatVersion: 2
  id: Id
  title: string
  author: string
  /** Manuscript order. Chapter bodies live in their own files on disk. */
  chapterOrder: Id[]
  chapters: Record<Id, Chapter>
  codex: Record<Id, CodexEntry>
  relationships: Relationship[]
  canvas: CanvasLayout
  /** Words the spellchecker accepts in this project only (invented names, slang). */
  dictionary?: string[]
}
```

A whole project as held in memory. See repository.ts for how it's split into files on disk.

### `newId` <sub>function</sub>

```ts
function newId(prefix: string): Id
```

Create a short random id.

- `prefix`: Type tag, e.g. `ch` (chapter), `cx` (codex), `prj` (project).
- **Returns:** e.g. `ch_1a2b3c4d`.

---

## src/features/ai/AiPanel.tsx

[Source](../src/features/ai/AiPanel.tsx)

### `AiPanel` <sub>component</sub>

```ts
function AiPanel()
```

Lunaris's panel: chat, one-click actions on the selection, and inserting replies.

---

## src/features/ai/ProviderSettings.tsx

[Source](../src/features/ai/ProviderSettings.tsx)

### `ProviderSettings` <sub>component</sub>

```ts
function ProviderSettings()
```

Model settings form (preset, API style, URL, model, key) shown from Lunaris's ⚙ button.

---

## src/features/ai/actions.ts

[Source](../src/features/ai/actions.ts)

### `AiAction` <sub>interface</sub>

```ts
interface AiAction {
  id: string
  label: string
  /** Needs selected text to make sense. */
  needsSelection: boolean
  /** Reply should be prose only, suitable for inserting into the manuscript. */
  proseOnly: boolean
  prompt: (selection: string) => string
}
```

One-click actions on the editor selection. Each turns into a prompt for Lunaris.

### `AI_ACTIONS` <sub>const</sub>

```ts
const AI_ACTIONS: AiAction[]
```

The actions shown as buttons in the Lunaris panel and in the editor's right-click menu.

---

## src/features/ai/aiStore.ts

[Source](../src/features/ai/aiStore.ts)

### `ConversationTurn` <sub>interface</sub>

```ts
interface ConversationTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  error?: boolean
  /** Names of codex entries that were sent as context with this request. */
  contextUsed?: string[]
}
```

One message in the Lunaris conversation log.

### `useAiStore` <sub>const</sub>

```ts
const useAiStore
```

Lunaris's conversation and the send pipeline:
selection + chapter + relevant codex -> system prompt -> provider -> streamed reply.

---

## src/features/ai/context/buildContext.ts

[Source](../src/features/ai/context/buildContext.ts)

The context engine. Instead of pasting the whole codex into every prompt
(v1's approach, which overflows small local models), it picks the entries
that matter right now and fits them into a token budget:

  1. pinned entries (always)
  2. entries mentioned in the selection
  3. entries mentioned in the surrounding chapter text

Most-relevant entries go first, so if the budget runs out, the least
relevant ones are the ones dropped.

### `ContextInput` <sub>interface</sub>

```ts
interface ContextInput {
  codex: CodexEntry[]
  chapter?: Pick<Chapter, 'title' | 'synopsis' | 'mood'>
  /** Plain text of the active chapter (or the part around the cursor). */
  chapterText: string
  selection: string
  /** Ids the writer explicitly pinned for this conversation. */
  pinnedIds?: string[]
  /** Max tokens for header + notes. Default 1500, sized for small local models. */
  tokenBudget?: number
}
```

What the context engine looks at for one request.

### `BuiltContext` <sub>interface</sub>

```ts
interface BuiltContext {
  /** Ready to append to the system prompt. */
  text: string
  /** Entries that fit, most relevant first (shown as "Used N notes"). */
  included: CodexEntry[]
  /** Relevant entries that didn't fit the budget. */
  dropped: CodexEntry[]
  /** Estimated tokens used. */
  tokens: number
}
```

The engine's result.

### `countMentions` <sub>function</sub>

```ts
function countMentions(entry: CodexEntry, text: string): number
```

How many times any of the entry's names appear in `text` as whole words.

### `formatEntry` <sub>function</sub>

```ts
function formatEntry(entry: CodexEntry): string
```

One compact line per entry, e.g.
`- [character] Mira (aka the thief): A young courier… | Voice: dry, quick`

### `buildContext` <sub>function</sub>

```ts
function buildContext(input: ContextInput): BuiltContext
```

Rank codex entries by relevance and fit them into the token budget.
Score = pinned 1000 + mentions in selection x 50 + mentions in chapter x 1;
entries scoring 0 are left out entirely.

- `input`: Codex, chapter, text and selection to look at.
- **Returns:** The prompt text plus which entries were included or dropped.

---

## src/features/ai/providers/anthropic.ts

[Source](../src/features/ai/providers/anthropic.ts)

### `createAnthropicProvider` <sub>function</sub>

```ts
function createAnthropicProvider(config: ProviderConfig): ChatProvider
```

Native Anthropic Messages API (streaming).

---

## src/features/ai/providers/index.ts

[Source](../src/features/ai/providers/index.ts)

### `createProvider` <sub>function</sub>

```ts
function createProvider(config: ProviderConfig): ChatProvider
```

Build the provider for a config's `kind`.

### `PROVIDER_PRESETS` <sub>const</sub>

```ts
const PROVIDER_PRESETS: { label: string; config: ProviderConfig }[]
```

Presets shown in settings. Local first.

---

## src/features/ai/providers/openaiCompatible.ts

[Source](../src/features/ai/providers/openaiCompatible.ts)

### `createOpenAICompatibleProvider` <sub>function</sub>

```ts
function createOpenAICompatibleProvider(config: ProviderConfig): ChatProvider
```

Covers LM Studio, Ollama, KoboldCpp, llama.cpp server, Groq, OpenRouter,
OpenAI and anything else that speaks /chat/completions.

---

## src/features/ai/providers/sse.ts

[Source](../src/features/ai/providers/sse.ts)

### `readSseData` <sub>function</sub>

```ts
async function* readSseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string>
```

Parse a server-sent-events body into the `data:` payloads it contains.

---

## src/features/ai/providers/types.ts

[Source](../src/features/ai/providers/types.ts)

### `ChatMessage` <sub>interface</sub>

```ts
interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
```

One chat message in the common format; providers translate it as needed.

### `ChatRequest` <sub>interface</sub>

```ts
interface ChatRequest {
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  /** Aborts the HTTP request and ends the stream. */
  signal?: AbortSignal
}
```

A chat completion request.

### `ProviderKind` <sub>type</sub>

```ts
type ProviderKind = 'openai-compatible' | 'anthropic'
```

Wire protocol. `openai-compatible` covers LM Studio, Ollama, KoboldCpp, OpenRouter, Groq and most others.

### `ProviderConfig` <sub>interface</sub>

```ts
interface ProviderConfig {
  kind: ProviderKind
  /** e.g. http://localhost:1234/v1 (LM Studio), http://localhost:11434/v1 (Ollama). */
  baseUrl: string
  model: string
  /** Not persisted yet. TODO: store in the OS keychain via Tauri. */
  apiKey?: string
}
```

Connection settings for one model.

### `ChatProvider` <sub>interface</sub>

```ts
interface ChatProvider {
  /** Yields text chunks as they arrive. */
  streamChat(req: ChatRequest): AsyncGenerator<string, void, unknown>
}
```

A backend that can stream chat completions. Add a new protocol by implementing this.

---

## src/features/binder/Binder.tsx

[Source](../src/features/binder/Binder.tsx)

### `Binder` <sub>component</sub>

```ts
function Binder()
```

Chapter list: click to open, drag to reorder. Always visible.

---

## src/features/canvas/WorkspaceCanvas.tsx

[Source](../src/features/canvas/WorkspaceCanvas.tsx)

### `WorkspaceCanvas` <sub>component</sub>

```ts
function WorkspaceCanvas()
```

The project workspace. Replaces v1's satellite windows: chapters, the
codex and relationships all live on one zoomable board.

---

## src/features/canvas/buildGraph.ts

[Source](../src/features/canvas/buildGraph.ts)

### `ChapterNode` <sub>type</sub>

```ts
type ChapterNode = Node<{ chapter: Chapter; index: number }, 'chapter'>
```

Canvas node for a chapter card; `index` is its position in the manuscript.

### `CodexNode` <sub>type</sub>

```ts
type CodexNode = Node<{ entry: CodexEntry }, 'codex'>
```

Canvas node for a codex card.

### `CanvasNode` <sub>type</sub>

```ts
type CanvasNode = ChapterNode | CodexNode
```

Any card on the workspace canvas.

### `buildGraph` <sub>function</sub>

```ts
function buildGraph(project: Project): { nodes: CanvasNode[]; edges: Edge[] }
```

Turn the project into canvas nodes and edges. Cards without a saved
position get a default layout: chapters along the top in manuscript
order, codex entries in one row per kind underneath.

---

## src/features/canvas/cards.tsx

[Source](../src/features/canvas/cards.tsx)

### `ChapterCard` <sub>component</sub>

```ts
function ChapterCard({ data, selected }: NodeProps<ChapterNode>)
```

Canvas cards are previews only. Writing always happens in the unscaled
WriteView, because typing inside a zoomed canvas breaks caret, selection
and IME behaviour.

### `CodexCard` <sub>component</sub>

```ts
function CodexCard({ data, selected }: NodeProps<CodexNode>)
```

Canvas card for a codex entry, color-striped by kind. Click to inspect.

---

## src/features/codex/CodexInspector.tsx

[Source](../src/features/codex/CodexInspector.tsx)

### `CodexInspector` <sub>component</sub>

```ts
function CodexInspector()
```

Edit panel for the selected codex entry (characters, items, places, lore).

---

## src/features/editor/ChapterEditor.tsx

[Source](../src/features/editor/ChapterEditor.tsx)

### `ChapterEditor` <sub>component</sub>

```ts
function ChapterEditor({ chapter }: { chapter: Chapter })
```

The writing surface. Mount with `key={chapter.id}` so each chapter gets a
fresh editor (and its own undo history).

---

## src/features/editor/WriteView.tsx

[Source](../src/features/editor/WriteView.tsx)

### `WriteView` <sub>component</sub>

```ts
function WriteView()
```

Full-size, unscaled writing view. The canvas is never used for typing.

---

## src/features/editor/editorBridge.ts

[Source](../src/features/editor/editorBridge.ts)

### `editorBridge` <sub>const</sub>

```ts
const editorBridge
```

Lets other features (AI panel, command palette) act on the live editor
without prop-drilling. Only one chapter editor is mounted at a time.

---

## src/features/editor/editorMenu.ts

[Source](../src/features/editor/editorMenu.ts)

### `EDITOR_MENU_SLOT` <sub>const</sub>

```ts
const EDITOR_MENU_SLOT = 'editor'
```

Name of the manuscript's right-click menu slot, for `contributeToMenu`.

### `EditorMenuContext` <sub>interface</sub>

```ts
interface EditorMenuContext {
  /** The live editor. Re-check positions before editing; the doc may have changed. */
  editor: Editor
  /** Selected plain text, or '' if nothing is selected. */
  selection: string
  /** Document position under the pointer, or null if it's outside the text. */
  pos: number | null
}
```

What contributors to the manuscript's right-click menu receive.
Features use it to decide what to offer (e.g. spelling fixes for the word
under the pointer, Lunaris actions for the selection).

---

## src/features/lunaris/LunarisAvatar.tsx

[Source](../src/features/lunaris/LunarisAvatar.tsx)

### `AvatarRendererProps` <sub>interface</sub>

```ts
interface AvatarRendererProps {
  mood: AvatarMood
  size: number
}
```

Renderer contract: anything that takes the current mood and draws Lunaris.
Today: a placeholder sigil. Next: portrait images per mood. Later: a Live2D
renderer (e.g. pixi-live2d-display) implementing the same props.

### `LunarisAvatar` <sub>component</sub>

```ts
function LunarisAvatar({ size = 48 }: { size?: number })
```

Lunaris's portrait, reflecting the current mood. Swap PlaceholderRenderer for
portrait art or Live2D; callers don't change.

---

## src/features/lunaris/avatarStore.ts

[Source](../src/features/lunaris/avatarStore.ts)

### `AvatarMood` <sub>type</sub>

```ts
type AvatarMood = 'idle' | 'listening' | 'thinking' | 'talking' | 'happy' | 'concerned'
```

Lunaris's presentation state. The AI layer only ever sets this state;
renderers (static portrait today, Live2D later) only ever read it.
That separation is what lets Live2D drop in without touching AI code.

### `useAvatarStore` <sub>const</sub>

```ts
const useAvatarStore
```

Current mood. Written by the AI layer, read by avatar renderers.

---

## src/features/lunaris/persona.ts

[Source](../src/features/lunaris/persona.ts)

### `Persona` <sub>interface</sub>

```ts
interface Persona {
  name: string
  /** Who she is and how she talks. */
  identity: string
  /** Behaviour rules that apply to every request. */
  rules: string[]
}
```

Lunaris's persona lives in data, not in the AI code, so it can be edited
(or swapped per project) without touching prompts elsewhere.

### `LUNARIS` <sub>const</sub>

```ts
const LUNARIS: Persona
```

The default persona.

### `personaPrompt` <sub>function</sub>

```ts
function personaPrompt(p: Persona): string
```

Render a persona as the opening of the system prompt.

---

## src/features/navigation/QuickJump.tsx

[Source](../src/features/navigation/QuickJump.tsx)

### `QuickJump` <sub>component</sub>

```ts
function QuickJump()
```

Ctrl+K: fuzzy-jump to any chapter or codex entry.

---

## src/features/navigation/useAdjacentChapters.ts

[Source](../src/features/navigation/useAdjacentChapters.ts)

### `adjacentChapterIds` <sub>function</sub>

```ts
function adjacentChapterIds(order: Id[], id: Id | null): { prev?: Id; next?: Id }
```

Ids before and after `id` in manuscript order (undefined at either end, or if `id` isn't found).

### `useAdjacentChapters` <sub>function</sub>

```ts
function useAdjacentChapters(id: Id | null): { prev?: Chapter; next?: Chapter }
```

React hook: the previous and next chapters around `id`, for the WriteView footer.

---

## src/features/navigation/useGlobalHotkeys.ts

[Source](../src/features/navigation/useGlobalHotkeys.ts)

### `HotkeyCommands` <sub>interface</sub>

```ts
interface HotkeyCommands {
  newProject: () => void
  openProject: () => void
  save: () => void
}
```

App-level actions the shortcuts trigger, supplied by the shell.

### `useGlobalHotkeys` <sub>function</sub>

```ts
function useGlobalHotkeys(commands: HotkeyCommands)
```

Install the app-wide keyboard shortcuts listed above. Mount once, in App.

---

## src/features/project/NewProjectDialog.tsx

[Source](../src/features/project/NewProjectDialog.tsx)

### `NewProjectDialog` <sub>component</sub>

```ts
function NewProjectDialog()
```

Title, author, starting template and folder for a new project.

---

## src/features/project/projectStore.ts

[Source](../src/features/project/projectStore.ts)

### `SaveState` <sub>type</sub>

```ts
type SaveState = 'unsaved' | 'dirty' | 'saving' | 'saved' | 'error'
```

Save indicator states. `unsaved` means the project has no folder yet.

### `useProjectStore` <sub>const</sub>

```ts
const useProjectStore
```

The open project and every change to it. All edits go through `mutate`,
which schedules an autosave 1.5 s after the last change.

---

## src/features/project/repository.ts

[Source](../src/features/project/repository.ts)

On-disk project format (v2):

  MyNovel/
    project.json          title, author, chapter order + metadata, canvas layout
    codex.json            characters, items, locations, factions, lore
    relationships.json
    chapters/<id>.json    one TipTap document per chapter

One file per chapter keeps saves small and diffs readable.

### `ProjectRepository` <sub>interface</sub>

```ts
interface ProjectRepository {
  /** Ask the user for a folder and load it. Resolves null if cancelled. */
  pickAndOpen(): Promise<{ project: Project; location: string } | null>
  /** Ask the user for a folder. Resolves null if cancelled. */
  pickFolder(title: string): Promise<string | null>
  /** Is there already an Inkwell project at this location? */
  projectExists(location: string): Promise<boolean>
  /** Location of a new project folder named `name` inside `parent`. */
  childLocation(parent: string, name: string): string
  save(project: Project, location: string): Promise<void>
}
```

Where projects are read from and written to. Swappable so the browser
preview (localStorage) and the desktop app (real folders) share all other code.

### `safeFolderName` <sub>function</sub>

```ts
function safeFolderName(title: string): string
```

Turn a title into a folder name that's valid on Windows, macOS and Linux.

### `projectRepository` <sub>const</sub>

```ts
const projectRepository: ProjectRepository = isTauri ? tauriRepository : browserRepository
```

The repository for the current platform: real folders in Tauri, localStorage in the browser.

---

## src/features/project/sampleProject.ts

[Source](../src/features/project/sampleProject.ts)

### `createSampleProject` <sub>function</sub>

```ts
function createSampleProject(): Project
```

Starter project shown until the writer opens their own.

---

## src/features/project/templates.ts

[Source](../src/features/project/templates.ts)

### `TemplateId` <sub>type</sub>

```ts
type TemplateId = 'blank' | 'sample'
```

Starting points offered by the New project dialog.

### `TEMPLATES` <sub>const</sub>

```ts
const TEMPLATES: { id: TemplateId; label: string; description: string }[]
```

Template choices with labels for the New project dialog.

### `createProjectFromTemplate` <sub>function</sub>

```ts
function createProjectFromTemplate(template: TemplateId, title: string, author: string): Project
```

Build a new in-memory project. Always gets a fresh id, so the workspace resets.

- `template`: `blank` (one empty chapter) or `sample` (The Ember Lantern).
- `title`: Project title; also used for the folder name.
- `author`: May be empty.

---

## src/features/project/workspaceStore.ts

[Source](../src/features/project/workspaceStore.ts)

### `WorkspaceView` <sub>type</sub>

```ts
type WorkspaceView = 'canvas' | 'write'
```

UI-only state: what the writer is looking at. Never saved into the project.

### `useWorkspaceStore` <sub>const</sub>

```ts
const useWorkspaceStore
```

What the writer is looking at (view, open chapter, inspector, overlays).
Resets itself when a different project is opened; see the subscriptions below.

---

## src/features/spellcheck/engine/nspellCore.ts

[Source](../src/features/spellcheck/engine/nspellCore.ts)

The actual checking logic, on top of nspell (a JavaScript Hunspell
implementation). Kept free of worker plumbing so it can be unit-tested in Node.

### `SpellCore` <sub>interface</sub>

```ts
interface SpellCore {
  /** Is the word spelled correctly (Hunspell casing rules apply: "The" is fine)? */
  correct(word: string): boolean
  /** Replacement suggestions, best first, at most `limit`. */
  suggest(word: string, limit: number): string[]
}
```

A loaded dictionary that can check and suggest synchronously.

### `createSpellCore` <sub>function</sub>

```ts
function createSpellCore(aff: string, dic: string): SpellCore
```

Load a Hunspell dictionary.

- `aff`: Contents of the `.aff` (affix rules) file.
- `dic`: Contents of the `.dic` (word list) file.

---

## src/features/spellcheck/engine/spell.worker.ts

[Source](../src/features/spellcheck/engine/spell.worker.ts)

Web Worker that owns the dictionary. Loading it (~550 KB word list) and computing
suggestions are both too slow for the UI thread.

The page sends SpellRequest messages; the worker answers each with a
SpellResponse carrying the same id. Requests that arrive before the
dictionary has loaded wait for it.

---

## src/features/spellcheck/engine/types.ts

[Source](../src/features/spellcheck/engine/types.ts)

### `SpellChecker` <sub>interface</sub>

```ts
interface SpellChecker {
  /**
   * Which of `words` are misspelled. Words should already be normalized
   * (see `normalizeWord`).
   */
  check(words: string[]): Promise<string[]>
  /** Up to `limit` replacement suggestions for one word, best first. */
  suggest(word: string, limit?: number): Promise<string[]>
}
```

The spellchecking engine contract. The editor and menus only talk to this
interface, so the engine can move (Web Worker today, possibly a Rust command
later) without touching them.

### `SpellRequest` <sub>type</sub>

```ts
type SpellRequest =
  | { id: number; type: 'check'; words: string[] }
  | { id: number; type: 'suggest'; word: string; limit: number }
```

Messages the page sends to the spell worker.

### `SpellResponse` <sub>type</sub>

```ts
type SpellResponse =
  | { id: number; ok: true; result: string[] }
  | { id: number; ok: false; error: string }
```

Messages the spell worker sends back.

---

## src/features/spellcheck/engine/workerChecker.ts

[Source](../src/features/spellcheck/engine/workerChecker.ts)

### `createWorkerChecker` <sub>function</sub>

```ts
function createWorkerChecker(): SpellChecker
```

SpellChecker backed by spell.worker.ts. The worker (and the dictionary
download) starts on the first request, not at app start.

### `spellChecker` <sub>const</sub>

```ts
const spellChecker: SpellChecker = createWorkerChecker()
```

The app's shared checker. One worker serves every chapter.

---

## src/features/spellcheck/menuContributions.ts

[Source](../src/features/spellcheck/menuContributions.ts)

Spelling fixes at the top of the manuscript's right-click menu, shown when
the pointer is on a squiggled word. Imported once by the app shell.

---

## src/features/spellcheck/spellStore.ts

[Source](../src/features/spellcheck/spellStore.ts)

### `useSpellStore` <sub>const</sub>

```ts
const useSpellStore
```

Spellcheck settings, personal dictionary and session ignore list.

### `extraWords` <sub>function</sub>

```ts
function extraWords(project: Project = useProjectStore.getState().project): Set<string>
```

Lower-cased words from the codex, project dictionary, personal dictionary and ignore list.

### `isExtraWord` <sub>function</sub>

```ts
function isExtraWord(word: string): boolean
```

Is `word` accepted by one of the extra lists (regardless of the dictionary)?

---

## src/features/spellcheck/spellcheckExtension.ts

[Source](../src/features/spellcheck/spellcheckExtension.ts)

TipTap extension: spellcheck as you type, drawn as themed squiggles.

How it works:
  1. After a short pause in typing, every paragraph is split into words
     (cheap: a few thousand words take about a millisecond).
  2. Words not yet in the shared result cache are sent to the spell worker
     in one batch. Answers are cached for the whole session, so each
     distinct word is checked once.
  3. Misspelled words that aren't on an extra list (codex, project/personal
     dictionary, ignored) become inline decorations with class `spell-error`.
     Between checks, decorations are mapped through edits so they follow the text.

The word being typed is never flagged until the cursor leaves it.

### `SpellDecorationSpec` <sub>interface</sub>

```ts
interface SpellDecorationSpec {
  word: string
}
```

What a squiggle remembers about its word (read by the right-click menu).

### `spellcheckKey` <sub>const</sub>

```ts
const spellcheckKey = new PluginKey<DecorationSet>('spellcheck')
```

Plugin key, for reading the current squiggles from outside the plugin.

### `Spellcheck` <sub>const</sub>

```ts
const Spellcheck
```

The extension. Add it to the editor's `extensions`.

### `misspellingAt` <sub>function</sub>

```ts
function misspellingAt(state: EditorState, pos: number): { word: string; from: number; to: number } | null
```

The squiggle under document position `pos`, if any.

- **Returns:** The flagged word and its range, for the right-click menu.

---

## src/features/spellcheck/tokenize.ts

[Source](../src/features/spellcheck/tokenize.ts)

### `WordToken` <sub>interface</sub>

```ts
interface WordToken {
  /** The word as written, e.g. `Mira’s`. */
  word: string
  /** Start offset in the source text. */
  from: number
  /** End offset (exclusive). */
  to: number
}
```

A word and where it sits in the text it came from.

### `tokenize` <sub>function</sub>

```ts
function tokenize(text: string): WordToken[]
```

Every word in `text`, in order.

### `shouldCheck` <sub>function</sub>

```ts
function shouldCheck(word: string): boolean
```

Should this word be spellchecked at all? Skips single letters, ALL-CAPS
(acronyms, shouting) and words with capitals inside (iPhone, McAllister-style
coinages, which dictionaries handle badly).

### `normalizeWord` <sub>function</sub>

```ts
function normalizeWord(word: string): string
```

The form used for dictionary lookups and caches: curly apostrophes (from
smart typography) become straight ones, which is what Hunspell dictionaries use.

### `matchCase` <sub>function</sub>

```ts
function matchCase(original: string, suggestion: string): string
```

Adapt a suggestion to the original's capitalization: "Teh" -> "The",
"TEH" -> "THE". Suggestions that already carry capitals (names) are kept.

---

## src/lib/platform/clipboard.ts

[Source](../src/lib/platform/clipboard.ts)

Clipboard access that never shows a permission prompt.

In the desktop app, reads go through Tauri's clipboard-manager plugin, which
reads the OS clipboard from Rust. `navigator.clipboard.readText()` would
instead trigger WebView2's native "allow clipboard access?" bar.
In the browser preview we fall back to the web API (the browser may prompt).

### `readClipboardText` <sub>function</sub>

```ts
async function readClipboardText(): Promise<string>
```

Read plain text from the system clipboard.

- **Returns:** The clipboard text, or `''` if it's empty, not text, or unreadable.

### `writeClipboardText` <sub>function</sub>

```ts
async function writeClipboardText(text: string): Promise<boolean>
```

Write plain text to the system clipboard.

- `text`: Text to place on the clipboard.
- **Returns:** `true` on success.

---

## src/lib/platform/env.ts

[Source](../src/lib/platform/env.ts)

### `isTauri` <sub>const</sub>

```ts
const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
```

True when running inside the Tauri shell rather than a plain browser tab.

---

## src/lib/platform/http.ts

[Source](../src/lib/platform/http.ts)

### `appFetch` <sub>function</sub>

```ts
async function appFetch(input: string, init?: RequestInit): Promise<Response>
```

fetch() that works for local LLM servers. In Tauri the request goes through
the native HTTP plugin, so LM Studio / Ollama / Kobold don't need CORS enabled.

---

## src/lib/platform/window.ts

[Source](../src/lib/platform/window.ts)

### `appWindow` <sub>const</sub>

```ts
const appWindow
```

Window actions for the custom title bar. `available` is false in the browser.

---

## src/lib/text/fuzzy.ts

[Source](../src/lib/text/fuzzy.ts)

### `fuzzyScore` <sub>function</sub>

```ts
function fuzzyScore(query: string, target: string): number | null
```

Small subsequence fuzzy matcher for the quick-jump palette.
Consecutive letters and word starts score extra, so "gm" ranks "Glass Marsh" high.

- **Returns:** null when `query` is not a subsequence of `target`; higher is better.

### `fuzzyFilter` <sub>function</sub>

```ts
function fuzzyFilter<T>(query: string, items: T[], key: (item: T) => string): T[]
```

Keep the items whose `key` fuzzy-matches `query`, best match first.

---

## src/lib/text/words.ts

[Source](../src/lib/text/words.ts)

### `countWords` <sub>function</sub>

```ts
function countWords(text: string): number
```

Count words the way writers expect: contractions and hyphenated words count once.

### `docToText` <sub>function</sub>

```ts
function docToText(doc: JSONContent | undefined): string
```

Flatten a TipTap document to plain text, one paragraph per line.

### `textToDoc` <sub>function</sub>

```ts
function textToDoc(text: string): JSONContent
```

Build a TipTap document from plain text; blank lines separate paragraphs.

### `estimateTokens` <sub>function</sub>

```ts
function estimateTokens(text: string): number
```

Rough token estimate (~4 chars/token for English). Good enough for budgeting.

---

## src/ui/UiLayers.tsx

[Source](../src/ui/UiLayers.tsx)

### `UiLayers` <sub>component</sub>

```ts
function UiLayers()
```

Mounts the themed overlay layers once, and enforces the "no native chrome"
rule for right-clicks: components that want a menu call openContextMenu
(which marks the event handled); anything left over gets the themed text
menu if it's editable or has selected text, and nothing otherwise.

Dev builds: Shift+right-click still opens the native menu (Inspect).

---

## src/ui/dialog/AskLayer.tsx

[Source](../src/ui/dialog/AskLayer.tsx)

### `AskLayer` <sub>component</sub>

```ts
function AskLayer()
```

Renders the pending askText / askConfirm request. Mounted once by UiLayers.

---

## src/ui/dialog/Dialog.tsx

[Source](../src/ui/dialog/Dialog.tsx)

### `Dialog` <sub>component</sub>

```ts
function Dialog({ title, onClose, children, actions, width = 420 }: DialogProps)
```

Themed modal. Escape or a backdrop click closes it; focus moves to the first
field and returns to where it was on close.

---

## src/ui/dialog/ask.ts

[Source](../src/ui/dialog/ask.ts)

### `AskRequest` <sub>type</sub>

```ts
type AskRequest = { id: number } & (
  | { kind: 'text'; title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; resolve: (v: string | null) => void }
  | { kind: 'confirm'; title: string; message: string; confirmLabel?: string; danger?: boolean; resolve: (v: boolean) => void }
)
```

A pending ask, with the promise resolver that answers it.

### `useAskStore` <sub>const</sub>

```ts
const useAskStore = create<{ request: AskRequest | null }>()(() => ({ request: null }))
```

The pending ask request, if any. Rendered by AskLayer.

### `askText` <sub>function</sub>

```ts
function askText(opts: { title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string })
```

Themed `prompt()`. Resolves to the trimmed text, or null if cancelled or empty.

@example const name = await askText({ title: 'Add field', label: 'Field name' })

### `askConfirm` <sub>function</sub>

```ts
function askConfirm(opts: { title: string; message: string; confirmLabel?: string; danger?: boolean })
```

Themed `confirm()`. Resolves true if confirmed. Set `danger` for destructive actions.

---

## src/ui/menu/MenuLayer.tsx

[Source](../src/ui/menu/MenuLayer.tsx)

### `MenuLayer` <sub>component</sub>

```ts
function MenuLayer()
```

Renders whichever menu is open. Mounted once by UiLayers.

---

## src/ui/menu/menuStore.ts

[Source](../src/ui/menu/menuStore.ts)

### `MenuEntry` <sub>type</sub>

```ts
type MenuEntry =
  | {
      kind?: 'item'
      label: string
      /** Shortcut hint shown on the right, e.g. "Ctrl+K". */
      keys?: string
      icon?: string
      /** Shows a check mark (toggles, radio-style choices). */
      checked?: boolean
      disabled?: boolean
      danger?: boolean
      onSelect: () => void
    }
  | { kind: 'separator' }
  | { kind: 'heading'; label: string }
```

One row in a menu: an action, a separator, or a small section heading.

### `MenuItem` <sub>type</sub>

```ts
type MenuItem = Extract<MenuEntry, { onSelect: () => void }>
```

Just the clickable entries of MenuEntry.

### `MenuAnchor` <sub>type</sub>

```ts
type MenuAnchor =
  | { type: 'point'; x: number; y: number }
  /** Drop below (or above) an element, e.g. a button or select. */
  | { type: 'rect'; rect: DOMRect; matchWidth?: boolean }
```

Where a menu opens: at the pointer (context menus) or under an element (buttons, selects).

### `useMenuStore` <sub>const</sub>

```ts
const useMenuStore
```

The open menu, if any. Only one menu is open at a time.

### `openContextMenu` <sub>function</sub>

```ts
function openContextMenu(e: ReactMouseEvent | MouseEvent, entries: MenuEntry[])
```

Open a themed menu at the pointer and suppress the native one.
@example <li onContextMenu={(e) => openContextMenu(e, [{ label: 'Rename', onSelect }])} />

### `openMenuBelow` <sub>function</sub>

```ts
function openMenuBelow(el: Element, entries: MenuEntry[], matchWidth = false)
```

Open a menu under an element (menu buttons, selects). Calling it again for
the same element closes the menu.
- `matchWidth`: Make the menu at least as wide as the element.

### `openMenuAt` <sub>function</sub>

```ts
function openMenuAt(x: number, y: number, entries: MenuEntry[])
```

Open a menu at a screen point. For menus whose entries arrive asynchronously:
call `e.preventDefault()` in the handler, build the entries, then call this.

### `ContributionPlacement` <sub>type</sub>

```ts
type ContributionPlacement = 'top' | 'bottom'
```

Where contributed entries go: above the owner's own entries, or below them (default).

### `contributeToMenu` <sub>function</sub>

```ts
function contributeToMenu<C>(slot: string, fn: Contributor<C>, placement: ContributionPlacement = 'bottom'): () => void
```

Add entries to a named menu slot owned by another feature.

- `slot`: e.g. `'editor'` (manuscript right-click menu).
- `fn`: Builds entries from the slot's context each time the menu opens.
  May be async (e.g. spelling suggestions); return `[]` to add nothing.
- `placement`: `'top'` puts the group above the owner's entries.
- **Returns:** An unregister function.

### `collectMenuContributions` <sub>function</sub>

```ts
async function collectMenuContributions<C>(
  slot: string,
  ctx: C,
  timeoutMs = 800,
): Promise<{ top: MenuEntry[]; bottom: MenuEntry[] }>
```

Collect every contribution for a slot. The menu's owner calls this while
building its menu and places `top` before and `bottom` after its own entries.
Each group is separated; a contributor that throws or takes longer than
`timeoutMs` is left out rather than holding the menu up.

---

## src/ui/select/Select.tsx

[Source](../src/ui/select/Select.tsx)

### `SelectOption` <sub>interface</sub>

```ts
interface SelectOption<T extends string> {
  value: T
  label: string
}
```

One choice in a Select.

### `Select` <sub>component</sub>

```ts
function Select<T extends string>({
  value, options, onChange, placeholder = 'Choose…', ariaLabel, className, disabled,
}: SelectProps<T>)
```

Themed replacement for <select>; its popup is a MenuLayer menu.

---

## src/ui/textEditMenu.ts

[Source](../src/ui/textEditMenu.ts)

### `hasTextSelection` <sub>function</sub>

```ts
function hasTextSelection(target: Element | null): boolean
```

Does the field (or the page, for non-inputs) have selected text?

### `isEditable` <sub>function</sub>

```ts
function isEditable(target: Element | null): boolean
```

Is `target` a text field the user can type in (input, textarea, contenteditable)?

### `textEditEntries` <sub>function</sub>

```ts
function textEditEntries(target: Element | null): MenuEntry[]
```

Cut / Copy / Paste / Select all entries for a text field. Cut and Paste
are omitted for read-only targets; Cut and Copy are disabled with no selection.

---

## src/ui/theme/themeStore.ts

[Source](../src/ui/theme/themeStore.ts)

### `useThemeStore` <sub>const</sub>

```ts
const useThemeStore
```

The active skin. App preference, not project data.

---

## src/ui/theme/themes.ts

[Source](../src/ui/theme/themes.ts)

### `ThemeTokens` <sub>type</sub>

```ts
type ThemeTokens = Record<TokenName, string>
```

A complete set of token values.

### `TokenName` <sub>type</sub>

```ts
type TokenName =
  // surfaces
  | 'bg' | 'surface-1' | 'surface-2' | 'surface-3' | 'border'
  // text
  | 'text' | 'text-muted'
  // accents and states
  | 'accent' | 'accent-soft' | 'accent-contrast' | 'ok' | 'warn' | 'danger'
  // editor marks
  | 'spell-error'
  // codex kinds (card stripes, minimap)
  | 'kind-character' | 'kind-item' | 'kind-location' | 'kind-faction' | 'kind-lore'
  // overlays: tooltips, menus, dialogs
  | 'popover-bg' | 'popover-border' | 'scrim' | 'shadow-card' | 'shadow-pop'
  // title bar
  | 'titlebar-bg' | 'titlebar-close-hover'
  // shape and type
  | 'radius' | 'radius-sm' | 'font-ui' | 'font-serif' | 'font-display'
```

Every design token a theme must define. Adding a token here makes every
theme fail to type-check until it supplies a value.

### `ThemeDefinition` <sub>interface</sub>

```ts
interface ThemeDefinition {
  id: string
  name: string
  /** Drives `color-scheme` and React Flow's color mode. */
  scheme: 'dark' | 'light'
  tokens: ThemeTokens
}
```

A skin: id, display name, light/dark scheme and its token values.

### `THEMES` <sub>const</sub>

```ts
const THEMES: ThemeDefinition[]
```

Built-in skins. Placeholder palettes until the real skins are designed.

### `DEFAULT_THEME_ID` <sub>const</sub>

```ts
const DEFAULT_THEME_ID = 'midnight'
```

Skin used on first launch.

### `findTheme` <sub>function</sub>

```ts
function findTheme(id: string): ThemeDefinition
```

Look up a skin by id, falling back to the first one.

### `applyTheme` <sub>function</sub>

```ts
function applyTheme(theme: ThemeDefinition, root: HTMLElement = document.documentElement)
```

Write a theme's tokens onto an element (normally <html>).

---

## src/ui/tooltip/TooltipLayer.tsx

[Source](../src/ui/tooltip/TooltipLayer.tsx)

### `TooltipLayer` <sub>component</sub>

```ts
function TooltipLayer()
```

Renders the single active tooltip. Mounted once by UiLayers.

