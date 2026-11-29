# API reference

Generated from the doc comments in `src/` by `npm run docs`. Don't edit by hand:
change the comment in the source and regenerate. For how the pieces fit
together, start with [architecture.md](architecture.md).

- **app**
  - [app/App.tsx](#src-app-app-tsx)
  - [app/TitleBar.tsx](#src-app-titlebar-tsx)
  - [app/appCommands.ts](#src-app-appcommands-ts)
- **domain**
  - [domain/chapterStatus.ts](#src-domain-chapterstatus-ts)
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
  - [features/codex/relationshipActions.ts](#src-features-codex-relationshipactions-ts)
- **features/editor**
  - [features/editor/ChapterEditor.tsx](#src-features-editor-chaptereditor-tsx)
  - [features/editor/WriteView.tsx](#src-features-editor-writeview-tsx)
  - [features/editor/editorBridge.ts](#src-features-editor-editorbridge-ts)
  - [features/editor/editorMenu.ts](#src-features-editor-editormenu-ts)
  - [features/editor/find/FindBar.tsx](#src-features-editor-find-findbar-tsx)
  - [features/editor/find/findBarStore.ts](#src-features-editor-find-findbarstore-ts)
  - [features/editor/find/findExtension.ts](#src-features-editor-find-findextension-ts)
  - [features/editor/schema.ts](#src-features-editor-schema-ts)
  - [features/editor/writingModeExtension.ts](#src-features-editor-writingmodeextension-ts)
  - [features/editor/writingModeStore.ts](#src-features-editor-writingmodestore-ts)
- **features/export**
  - [features/export/ExportDialog.tsx](#src-features-export-exportdialog-tsx)
  - [features/export/ExportOptions.tsx](#src-features-export-exportoptions-tsx)
  - [features/export/exportDialogStore.ts](#src-features-export-exportdialogstore-ts)
  - [features/export/formats.ts](#src-features-export-formats-ts)
  - [features/export/manuscript.ts](#src-features-export-manuscript-ts)
  - [features/export/options.ts](#src-features-export-options-ts)
  - [features/export/writers/docx.ts](#src-features-export-writers-docx-ts)
  - [features/export/writers/epub.ts](#src-features-export-writers-epub-ts)
  - [features/export/writers/pdf.ts](#src-features-export-writers-pdf-ts)
  - [features/export/writers/pdfLayout.ts](#src-features-export-writers-pdflayout-ts)
  - [features/export/writers/text.ts](#src-features-export-writers-text-ts)
- **features/lunaris**
  - [features/lunaris/LunarisAvatar.tsx](#src-features-lunaris-lunarisavatar-tsx)
  - [features/lunaris/avatarStore.ts](#src-features-lunaris-avatarstore-ts)
  - [features/lunaris/persona.ts](#src-features-lunaris-persona-ts)
- **features/navigation**
  - [features/navigation/QuickJump.tsx](#src-features-navigation-quickjump-tsx)
  - [features/navigation/useAdjacentChapters.ts](#src-features-navigation-useadjacentchapters-ts)
  - [features/navigation/useGlobalHotkeys.ts](#src-features-navigation-useglobalhotkeys-ts)
- **features/outline**
  - [features/outline/OutlineView.tsx](#src-features-outline-outlineview-tsx)
- **features/project**
  - [features/project/NewProjectDialog.tsx](#src-features-project-newprojectdialog-tsx)
  - [features/project/projectStore.ts](#src-features-project-projectstore-ts)
  - [features/project/repository.ts](#src-features-project-repository-ts)
  - [features/project/sampleProject.ts](#src-features-project-sampleproject-ts)
  - [features/project/templates.ts](#src-features-project-templates-ts)
  - [features/project/workspaceStore.ts](#src-features-project-workspacestore-ts)
- **features/proofread**
  - [features/proofread/ProofreadPanel.tsx](#src-features-proofread-proofreadpanel-tsx)
  - [features/proofread/menuContributions.ts](#src-features-proofread-menucontributions-ts)
  - [features/proofread/proofread.ts](#src-features-proofread-proofread-ts)
  - [features/proofread/proofreadExtension.ts](#src-features-proofread-proofreadextension-ts)
  - [features/proofread/proofreadStore.ts](#src-features-proofread-proofreadstore-ts)
- **features/search**
  - [features/search/SearchPanel.tsx](#src-features-search-searchpanel-tsx)
  - [features/search/replaceInProject.ts](#src-features-search-replaceinproject-ts)
  - [features/search/searchProject.ts](#src-features-search-searchproject-ts)
  - [features/search/searchStore.ts](#src-features-search-searchstore-ts)
- **features/snapshots**
  - [features/snapshots/SnapshotsDialog.tsx](#src-features-snapshots-snapshotsdialog-tsx)
  - [features/snapshots/compare.ts](#src-features-snapshots-compare-ts)
  - [features/snapshots/snapshotStore.ts](#src-features-snapshots-snapshotstore-ts)
- **features/spellcheck**
  - [features/spellcheck/engine/nspellCore.ts](#src-features-spellcheck-engine-nspellcore-ts)
  - [features/spellcheck/engine/spell.worker.ts](#src-features-spellcheck-engine-spell-worker-ts)
  - [features/spellcheck/engine/types.ts](#src-features-spellcheck-engine-types-ts)
  - [features/spellcheck/engine/workerChecker.ts](#src-features-spellcheck-engine-workerchecker-ts)
  - [features/spellcheck/menuContributions.ts](#src-features-spellcheck-menucontributions-ts)
  - [features/spellcheck/spellStore.ts](#src-features-spellcheck-spellstore-ts)
  - [features/spellcheck/spellcheckExtension.ts](#src-features-spellcheck-spellcheckextension-ts)
  - [features/spellcheck/tokenize.ts](#src-features-spellcheck-tokenize-ts)
- **features/stats**
  - [features/stats/StatsDialog.tsx](#src-features-stats-statsdialog-tsx)
  - [features/stats/stats.ts](#src-features-stats-stats-ts)
  - [features/stats/statsStore.ts](#src-features-stats-statsstore-ts)
- **features/timeline**
  - [features/timeline/TimelineView.tsx](#src-features-timeline-timelineview-tsx)
  - [features/timeline/timeline.ts](#src-features-timeline-timeline-ts)
- **lib/platform**
  - [lib/platform/clipboard.ts](#src-lib-platform-clipboard-ts)
  - [lib/platform/env.ts](#src-lib-platform-env-ts)
  - [lib/platform/http.ts](#src-lib-platform-http-ts)
  - [lib/platform/pickFile.ts](#src-lib-platform-pickfile-ts)
  - [lib/platform/saveFile.ts](#src-lib-platform-savefile-ts)
  - [lib/platform/secrets.ts](#src-lib-platform-secrets-ts)
  - [lib/platform/window.ts](#src-lib-platform-window-ts)
- **lib/text**
  - [lib/text/fuzzy.ts](#src-lib-text-fuzzy-ts)
  - [lib/text/mentions.ts](#src-lib-text-mentions-ts)
  - [lib/text/words.ts](#src-lib-text-words-ts)
- **ui**
  - [ui/UiLayers.tsx](#src-ui-uilayers-tsx)
- **ui/datepicker**
  - [ui/datepicker/DatePicker.tsx](#src-ui-datepicker-datepicker-tsx)
  - [ui/datepicker/calendar.ts](#src-ui-datepicker-calendar-ts)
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

One frameless window, three columns: binder (or project search) | workspace | Lunaris.
The workspace switches between the canvas overview, the outline, the timeline and the writing view.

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

## src/domain/chapterStatus.ts

[Source](../src/domain/chapterStatus.ts)

### `CHAPTER_STATUSES` <sub>const</sub>

```ts
const CHAPTER_STATUSES: { value: ChapterStatus; label: string }[]
```

Chapter statuses in workflow order, with display labels (for selects and menus).

### `CHAPTER_MOODS` <sub>const</sub>

```ts
const CHAPTER_MOODS: { value: ChapterMood; label: string }[]
```

Chapter moods with display labels. Lunaris gets the chosen one as "Intended mood".

### `NO_MOOD` <sub>const</sub>

```ts
const NO_MOOD = 'none'
```

Select value meaning "no mood" (a Select can't hold undefined).

### `MOOD_OPTIONS` <sub>const</sub>

```ts
const MOOD_OPTIONS: { value: ChapterMood | typeof NO_MOOD; label: string }[] = [{ value: NO_MOOD, label: 'No mood' }, ...CHAPTER_MOODS]
```

Options for a mood Select: "No mood" first, then every mood.

### `moodFromOption` <sub>function</sub>

```ts
const moodFromOption = (value: ChapterMood | typeof NO_MOOD): ChapterMood | undefined => …
```

Turn a mood Select value back into a chapter field.

### `moodLabel` <sub>function</sub>

```ts
const moodLabel = (mood: ChapterMood) => …
```

The display label of a mood.

### `parseWordTarget` <sub>function</sub>

```ts
function parseWordTarget(text: string): number | undefined
```

Parse a word target typed by the writer ("3,000", "2.5k", "1 500").
- **Returns:** a positive whole number, or undefined for empty or invalid input (no target).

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
  /** Planned length in words, set in the outline. No target when missing. */
  target?: number
  /**
   * When the chapter happens in the story, as a number on the writer's own
   * scale (usually days: 1, 2.5, -40 for a prologue long before). Orders the
   * timeline; missing means "not placed yet".
   */
  storyDay?: number
  /** Free-text "when", shown with the day, e.g. "Dusk" or "Spring, year 412". */
  storyTime?: string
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

### `Snapshot` <sub>interface</sub>

```ts
interface Snapshot {
  id: Id
  chapterId: Id
  /** ISO timestamp. */
  takenAt: string
  /** Writer's label, or an automatic one like "Before restore". */
  label: string
  /** Chapter title at the time. */
  title: string
  content: JSONContent
  wordCount: number
}
```

A saved version of one chapter's text. Stored outside the project file
(`snapshots/<chapterId>.json`), so they don't slow down normal saves.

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
  /** The writer's targets. Every goal is optional. */
  goals?: WritingGoals
  /**
   * Net words written per local day, keyed `YYYY-MM-DD`. Negative on days of
   * heavy cutting. Kept in the project so it travels with it.
   */
  writingLog?: Record<string, number>
}
```

A whole project as held in memory. See repository.ts for how it's split into files on disk.

### `WritingGoals` <sub>interface</sub>

```ts
interface WritingGoals {
  /** Target length of the finished manuscript, in words. */
  projectWords?: number
  /** Words to write each day. */
  dailyWords?: number
  /** Finish date, `YYYY-MM-DD` (local). With `projectWords`, gives the daily pace needed. */
  deadline?: string
}
```

Writing targets for a project.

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

### `KeyStatus` <sub>type</sub>

```ts
type KeyStatus = 'none' | 'loading' | 'saving' | 'saved' | 'error'
```

Where the current API key stands in the OS keychain.

### `apiKeySecretName` <sub>function</sub>

```ts
function apiKeySecretName(baseUrl: string): string
```

Keychain entry name for a server's API key. Keyed by host, so switching
between LM Studio, OpenRouter and Anthropic brings back each one's own key.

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
  /** Held in memory; persisted in the OS keychain per server host (see aiStore), never in files. */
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
Drag from either dot onto another entry to link them with a relationship.

---

## src/features/codex/CodexInspector.tsx

[Source](../src/features/codex/CodexInspector.tsx)

### `CodexInspector` <sub>component</sub>

```ts
function CodexInspector()
```

Edit panel for the selected codex entry (characters, items, places, lore).

---

## src/features/codex/relationshipActions.ts

[Source](../src/features/codex/relationshipActions.ts)

Relationship actions shared by the canvas (drag between cards, right-click
an edge) and the codex inspector, so both ask and act the same way.

### `createRelationship` <sub>function</sub>

```ts
async function createRelationship(from: Id, to: Id): Promise<void>
```

Ask for a label, then link `from` → `to`. Does nothing if cancelled.

### `renameRelationship` <sub>function</sub>

```ts
async function renameRelationship(rel: Relationship): Promise<void>
```

Ask for a new label for a relationship.

### `relationshipMenu` <sub>function</sub>

```ts
function relationshipMenu(rel: Relationship): MenuEntry[]
```

Menu entries for one relationship: rename, reverse, delete.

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
Focus mode hides the header and footer (and, in App, the side panels);
typewriter mode keeps the current line centered.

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

## src/features/editor/find/FindBar.tsx

[Source](../src/features/editor/find/FindBar.tsx)

### `FindBar` <sub>component</sub>

```ts
function FindBar({ editor, chapterId }: { editor: Editor; chapterId: string })
```

Find & replace bar above the manuscript (Ctrl+F / Ctrl+H).
Enter / Shift+Enter: next / previous. Escape: close and return to the text.

---

## src/features/editor/find/findBarStore.ts

[Source](../src/features/editor/find/findBarStore.ts)

### `useFindBarStore` <sub>const</sub>

```ts
const useFindBarStore
```

Find bar state: open/closed, query, replacement and options.

---

## src/features/editor/find/findExtension.ts

[Source](../src/features/editor/find/findExtension.ts)

Find & replace inside the open chapter, as a TipTap extension.

The plugin keeps the search options, every match (recomputed after each
edit, which is cheap) and which match is current. Matches are drawn as
decorations (`find-match`, `find-match--current`); the FindBar drives it
through the commands below. Matches never span paragraphs.

### `FindOptions` <sub>interface</sub>

```ts
interface FindOptions {
  query: string
  caseSensitive: boolean
  /** Only match whole words ("lantern" won't match "lanterns"). */
  wholeWord: boolean
}
```

What to look for.

### `FindMatch` <sub>interface</sub>

```ts
interface FindMatch {
  from: number
  to: number
}
```

One match, as document positions.

### `FindState` <sub>interface</sub>

```ts
interface FindState {
  options: FindOptions
  matches: FindMatch[]
  /** Index into `matches` of the highlighted match, or -1. */
  current: number
  decorations: DecorationSet
}
```

The plugin's state, readable with `findKey.getState(editor.state)`.

### `findKey` <sub>const</sub>

```ts
const findKey = new PluginKey<FindState>('find')
```

Plugin key, for reading find state from components.

### `findPattern` <sub>function</sub>

```ts
function findPattern(options: FindOptions): RegExp | null
```

The global regular expression for a search, or null for an empty query.
Shared with project-wide search so both agree on what matches.

### `findMatches` <sub>function</sub>

```ts
function findMatches(doc: PMNode, options: FindOptions): FindMatch[]
```

Every match of `options` in `doc`, in document order. Also used by
project-wide search, so match numbers agree with the editor's.

### `Find` <sub>const</sub>

```ts
const Find
```

The extension. Add it to the editor's `extensions`.

---

## src/features/editor/schema.ts

[Source](../src/features/editor/schema.ts)

### `manuscriptSchema` <sub>const</sub>

```ts
const manuscriptSchema: Extensions = [StarterKit]
```

The extensions that define the manuscript's document schema: which nodes
and marks a chapter can contain. Anything that parses or produces chapter
content (the editor, tests, future importers) must use this same list, or
content it doesn't know about is silently dropped.

Behaviour-only extensions (Typography, Spellcheck) are added by the editor
itself; they don't change the schema.

---

## src/features/editor/writingModeExtension.ts

[Source](../src/features/editor/writingModeExtension.ts)

TipTap extension behind focus and typewriter modes.

- Marks the top-level block holding the cursor with `is-current-block`. CSS
  fades the others only in focus mode with dimming on, so the decoration can
  always be present and toggling needs no editor update.
- Typewriter mode: after each change of text or cursor, scrolls the page so
  the cursor's line sits in the middle of the scroll area. Only while the
  editor has focus, so clicking around with the mouse doesn't jump the page.

### `centerCursor` <sub>function</sub>

```ts
function centerCursor(view: EditorView): number
```

Scroll the page so the cursor is vertically centered.
- **Returns:** how far it scrolled, in pixels (0 if nothing to do).

### `WritingMode` <sub>const</sub>

```ts
const WritingMode
```

The extension. Add it to the editor's `extensions`.

---

## src/features/editor/writingModeStore.ts

[Source](../src/features/editor/writingModeStore.ts)

### `useWritingModeStore` <sub>const</sub>

```ts
const useWritingModeStore
```

Focus mode, typewriter scrolling and paragraph dimming.

---

## src/features/export/ExportDialog.tsx

[Source](../src/features/export/ExportDialog.tsx)

### `ExportDialog` <sub>component</sub>

```ts
function ExportDialog()
```

Export the manuscript: pick a format and chapters, then save the file.

---

## src/features/export/ExportOptions.tsx

[Source](../src/features/export/ExportOptions.tsx)

### `DocxLayout` <sub>component</sub>

```ts
function DocxLayout({ value, onChange, pdf = false }: { value: DocxOptions; onChange: (v: DocxOptions) => void; pdf?: boolean })
```

Page layout in the Export dialog (Word and PDF share it): two presets plus
each setting. `pdf` notes that PDF sets every font but Courier in Times.

### `CoverPicker` <sub>component</sub>

```ts
function CoverPicker({ onError }: { onError: (message: string) => void })
```

EPUB cover in the Export dialog: preview, choose, remove. Kept for the session.

---

## src/features/export/exportDialogStore.ts

[Source](../src/features/export/exportDialogStore.ts)

### `useExportDialogStore` <sub>const</sub>

```ts
const useExportDialogStore
```

Export dialog state: open/closed and the session's EPUB cover.

---

## src/features/export/formats.ts

[Source](../src/features/export/formats.ts)

### `ExportFormatId` <sub>type</sub>

```ts
type ExportFormatId = 'docx' | 'pdf' | 'epub' | 'markdown' | 'text'
```

Identifier of an export format.

### `ExportFormat` <sub>interface</sub>

```ts
interface ExportFormat {
  id: ExportFormatId
  label: string
  /** File extension without the dot (for save-dialog filters). */
  extension: string
  description: string
  /** Produce the file. Writers are imported on demand to keep startup light. */
  write: (m: Manuscript, options: ExportOptions) => Promise<ExportFile>
}
```

An export format offered in the Export dialog.

### `EXPORT_FORMATS` <sub>const</sub>

```ts
const EXPORT_FORMATS: ExportFormat[]
```

All export formats, in the order the dialog lists them.

---

## src/features/export/manuscript.ts

[Source](../src/features/export/manuscript.ts)

The format-neutral manuscript every exporter writes from.

TipTap JSON is converted once into a small, explicit block/inline model, so
each writer (Markdown, text, DOCX, EPUB) only handles a handful of cases and
none of them has to know TipTap's node names.

### `Inline` <sub>type</sub>

```ts
type Inline =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; code?: boolean }
  | { kind: 'break' }
```

A run of text with formatting, or a line break inside a paragraph.

### `Block` <sub>type</sub>

```ts
type Block =
  | { kind: 'paragraph'; inlines: Inline[] }
  | { kind: 'heading'; level: number; inlines: Inline[] }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; items: Block[][] }
  | { kind: 'code'; text: string }
  /** Scene break (a horizontal rule in the editor). */
  | { kind: 'sceneBreak' }
```

A block-level element of a chapter.

### `ManuscriptChapter` <sub>interface</sub>

```ts
interface ManuscriptChapter {
  title: string
  blocks: Block[]
}
```

One exported chapter.

### `Manuscript` <sub>interface</sub>

```ts
interface Manuscript {
  title: string
  author: string
  /** Show chapter titles as headings. */
  includeTitles: boolean
  chapters: ManuscriptChapter[]
  /** Words in the included chapters (from the chapters' own counts). */
  wordCount: number
}
```

Everything an exporter needs.

### `ManuscriptOptions` <sub>interface</sub>

```ts
interface ManuscriptOptions {
  /** Chapters to include, in manuscript order. Defaults to all. */
  chapterIds?: Id[]
  includeTitles?: boolean
}
```

Export choices from the dialog.

### `blocksOf` <sub>function</sub>

```ts
function blocksOf(nodes: JSONContent[] = []): Block[]
```

Convert TipTap block nodes. Unknown node types keep their text as a paragraph.

### `buildManuscript` <sub>function</sub>

```ts
function buildManuscript(project: Project, options: ManuscriptOptions = {}): Manuscript
```

Build the manuscript for export from a project.

### `inlineText` <sub>function</sub>

```ts
function inlineText(inlines: Inline[]): string
```

Plain text of inlines (breaks become newlines).

### `ExportFile` <sub>interface</sub>

```ts
interface ExportFile {
  /** Suggested file name, e.g. `The Ember Lantern.docx`. */
  fileName: string
  mime: string
  data: Uint8Array | string
  /** Things the writer should know about the result (e.g. characters a format can't show). */
  warnings?: string[]
}
```

The file an exporter produced.

---

## src/features/export/options.ts

[Source](../src/features/export/options.ts)

### `PageSize` <sub>type</sub>

```ts
type PageSize = 'letter' | 'a4'
```

Page sizes offered for Word export.

### `DOCX_FONTS` <sub>const</sub>

```ts
const DOCX_FONTS = ['Times New Roman', 'Courier New', 'Garamond', 'Georgia', 'Cambria'] as const
```

Fonts offered for Word export. All ship with Windows and macOS.

### `DocxFont` <sub>type</sub>

```ts
type DocxFont = (typeof DOCX_FONTS)[number]
```

A font from {@link DOCX_FONTS}.

### `DocxOptions` <sub>interface</sub>

```ts
interface DocxOptions {
  pageSize: PageSize
  font: DocxFont
  /** Line spacing as a multiple: 1, 1.5 or 2. */
  lineSpacing: 1 | 1.5 | 2
  /** "Surname / TITLE / page" at the top right of every page but the first. */
  header: boolean
  /** "about 74,000 words" on the title page, as agents and editors expect. */
  wordCountOnTitle: boolean
}
```

Word layout settings.

### `CoverImage` <sub>interface</sub>

```ts
interface CoverImage {
  name: string
  mime: 'image/jpeg' | 'image/png'
  bytes: Uint8Array
}
```

An image for the EPUB cover.

### `EpubOptions` <sub>interface</sub>

```ts
interface EpubOptions {
  cover?: CoverImage
}
```

EPUB settings.

### `ExportOptions` <sub>interface</sub>

```ts
interface ExportOptions {
  docx: DocxOptions
  epub: EpubOptions
}
```

Everything a writer may read besides the manuscript.

### `READING_COPY` <sub>const</sub>

```ts
const READING_COPY: DocxOptions
```

A comfortable reading copy: the defaults.

### `STANDARD_MANUSCRIPT` <sub>const</sub>

```ts
const STANDARD_MANUSCRIPT: DocxOptions
```

Standard manuscript format, the usual layout for submissions: 12 pt Times,
double spaced, header on every page, word count on the title page.

### `loadDocxOptions` <sub>function</sub>

```ts
function loadDocxOptions(): DocxOptions
```

The Word settings used last time, or the reading-copy defaults.

### `saveDocxOptions` <sub>function</sub>

```ts
function saveDocxOptions(options: DocxOptions)
```

Remember the Word settings for next time.

### `approximateWords` <sub>function</sub>

```ts
function approximateWords(words: number): number
```

A word count rounded the way manuscripts state it: to the nearest 100
under 10,000 words, otherwise to the nearest 1,000. Never rounds a non-empty
manuscript down to 0; an empty one stays 0 (writers then leave the line out).

### `headerText` <sub>function</sub>

```ts
function headerText(title: string, author: string): string
```

The running header text (Word and PDF) before the page number: "Surname / TITLE / ".
Long titles are cut to their first few words, as manuscript headers usually are.

### `imageMime` <sub>function</sub>

```ts
function imageMime(bytes: Uint8Array): CoverImage['mime'] | null
```

The image type of `bytes`, from its first bytes (not the file name).

---

## src/features/export/writers/docx.ts

[Source](../src/features/export/writers/docx.ts)

Word (.docx) exporter, using the `docx` library. Loaded on demand by the
export dialog because the library is large.

Layout follows common manuscript conventions: a title page, each chapter
starting on a new page, 12 pt text, 1-inch margins, first-line indents, and
centered "* * *" scene breaks. Page size, font, line spacing, the running
header and the title-page word count come from {@link DocxOptions}.

### `toDocx` <sub>function</sub>

```ts
async function toDocx(m: Manuscript, options: DocxOptions = READING_COPY): Promise<ExportFile>
```

Build a .docx file.

---

## src/features/export/writers/epub.ts

[Source](../src/features/export/writers/epub.ts)

EPUB 3 exporter. An EPUB is a zip with a fixed layout:

  mimetype                    "application/epub+zip", first and uncompressed
  META-INF/container.xml      points at the package file
  OEBPS/content.opf           metadata, manifest, reading order
  OEBPS/nav.xhtml             table of contents
  OEBPS/cover.xhtml + cover.* cover page and image (only with a cover)
  OEBPS/title.xhtml           title page
  OEBPS/chapter-N.xhtml       one file per chapter
  OEBPS/style.css

Zipped with fflate (small, synchronous).

### `toEpub` <sub>function</sub>

```ts
function toEpub(m: Manuscript, options: EpubOptions & { now?: Date; id?: string } = {}): ExportFile
```

Build an .epub file. `options.cover` adds a cover image and page.
`now` and `id` are injectable for deterministic tests.

---

## src/features/export/writers/pdf.ts

[Source](../src/features/export/writers/pdf.ts)

PDF exporter, using `pdf-lib`. Loaded on demand by the export dialog.

Layout (line breaks, pages) comes from pdfLayout.ts; this file only measures
text with the real fonts and draws. It uses the PDF standard fonts (Times
and Courier), which every PDF reader has, so nothing is embedded and files
stay small. They cover Western European text (WinAnsi); other characters are
replaced with "?" and reported as a warning rather than failing the export.

### `toPdf` <sub>function</sub>

```ts
async function toPdf(m: Manuscript, options: DocxOptions = READING_COPY): Promise<ExportFile>
```

Build a .pdf file with the same layout settings as Word export.

---

## src/features/export/writers/pdfLayout.ts

[Source](../src/features/export/writers/pdfLayout.ts)

Page layout for PDF export, with no PDF library in sight: paragraphs of
styled runs go in, positioned pieces of text come out. The PDF writer
(pdf.ts) only draws what this returns, so line breaking and pagination are
unit-tested here with a fake text measurer.

Units are PDF points (1/72 inch), measured from the top-left of the page.

### `RunStyle` <sub>interface</sub>

```ts
interface RunStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  /** Monospace (code). */
  mono?: boolean
}
```

Text style of a run.

### `LayoutRun` <sub>interface</sub>

```ts
interface LayoutRun extends RunStyle {
  text: string
}
```

A piece of text in one style. `'\n'` alone is a forced line break.

### `LayoutParagraph` <sub>interface</sub>

```ts
interface LayoutParagraph {
  runs: LayoutRun[]
  size: number
  align: 'left' | 'center' | 'right'
  /** Multiple of the font's normal line height (1, 1.5, 2). */
  lineSpacing: number
  firstIndent?: number
  leftIndent?: number
  rightIndent?: number
  /** Space above, skipped at the top of a page. */
  spaceBefore?: number
  spaceAfter?: number
  pageBreakBefore?: boolean
  /** Don't leave this alone at the bottom of a page (headings). */
  keepWithNext?: boolean
  /** Start no higher than this distance from the top of the page (title page, chapter openings). */
  minTop?: number
  /** List marker drawn in the left indent on the first line ("•", "3."). */
  marker?: string
}
```

A paragraph to lay out.

### `PlacedText` <sub>interface</sub>

```ts
interface PlacedText extends RunStyle {
  /** 0-based page index. */
  page: number
  x: number
  /** Baseline, from the top of the page. */
  baseline: number
  text: string
  size: number
  width: number
}
```

One positioned piece of text, ready to draw.

### `PageGeometry` <sub>interface</sub>

```ts
interface PageGeometry {
  width: number
  height: number
  margin: number
}
```

Page size and margins.

### `Measure` <sub>type</sub>

```ts
type Measure = (text: string, style: RunStyle, size: number) => number
```

Measures text width in points for a style and size (the PDF fonts' metrics in production).

### `LINE_HEIGHT` <sub>const</sub>

```ts
const LINE_HEIGHT = 1.15
```

Normal line height as a multiple of the font size, before line spacing.

### `layoutParagraphs` <sub>function</sub>

```ts
function layoutParagraphs(paragraphs: LayoutParagraph[], page: PageGeometry, measure: Measure): { items: PlacedText[]; pageCount: number }
```

Lay paragraphs out on pages.
- **Returns:** every piece of text with its page and position, and the page count.

### `INCH` <sub>const</sub>

```ts
const INCH = 72
```

Points per inch.

### `PDF_PAGE` <sub>const</sub>

```ts
const PDF_PAGE: Record<DocxOptions['pageSize'], { width: number; height: number }>
```

Page sizes in points.

### `manuscriptParagraphs` <sub>function</sub>

```ts
function manuscriptParagraphs(m: Manuscript, options: DocxOptions): LayoutParagraph[]
```

The manuscript as layout paragraphs: a title page, then each chapter
starting on a new page a third of the way down (or "* * *" between
chapters when titles are off). Mirrors the Word export's layout.

---

## src/features/export/writers/text.ts

[Source](../src/features/export/writers/text.ts)

Markdown and plain-text exporters. Both are synchronous and dependency-free.

### `toMarkdown` <sub>function</sub>

```ts
function toMarkdown(m: Manuscript): ExportFile
```

Markdown: `# Chapter` headings, emphasis kept, `* * *` scene breaks.

### `toPlainText` <sub>function</sub>

```ts
function toPlainText(m: Manuscript): ExportFile
```

Plain text: titles in capitals, blank lines between paragraphs.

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
  exportManuscript: () => void
}
```

App-level actions the shortcuts trigger, supplied by the shell.

### `useGlobalHotkeys` <sub>function</sub>

```ts
function useGlobalHotkeys(commands: HotkeyCommands)
```

Install the app-wide keyboard shortcuts listed above. Mount once, in App.

---

## src/features/outline/OutlineView.tsx

[Source](../src/features/outline/OutlineView.tsx)

### `OutlineView` <sub>component</sub>

```ts
function OutlineView()
```

The outline: every chapter as an editable row (title, synopsis, status,
words against a target). Drag a row's handle to reorder. Edits go straight
to the project, like the binder and the writing view.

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
    snapshots/<id>.json   saved versions of that chapter (Snapshot[])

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
  /** All snapshots of one chapter, oldest first ([] if none). */
  loadSnapshots(location: string, chapterId: string): Promise<Snapshot[]>
  /** Replace the stored snapshots of one chapter. */
  saveSnapshots(location: string, chapterId: string, snapshots: Snapshot[]): Promise<void>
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
type WorkspaceView = 'canvas' | 'outline' | 'timeline' | 'write'
```

UI-only state: what the writer is looking at. Never saved into the project.

### `useWorkspaceStore` <sub>const</sub>

```ts
const useWorkspaceStore
```

What the writer is looking at (view, open chapter, inspector, overlays).
Resets itself when a different project is opened; see the subscriptions below.

---

## src/features/proofread/ProofreadPanel.tsx

[Source](../src/features/proofread/ProofreadPanel.tsx)

### `ProofreadPanel` <sub>component</sub>

```ts
function ProofreadPanel()
```

Proofreading results in the Lunaris panel: progress while a run is going,
then every underlined issue with Accept / Dismiss, plus anything Lunaris
reported that couldn't be placed in the text.

---

## src/features/proofread/menuContributions.ts

[Source](../src/features/proofread/menuContributions.ts)

Proofreading in the manuscript's right-click menu: Accept / Dismiss when the
pointer is on an underlined issue (top), and the Proofread commands next to
the other Lunaris actions (bottom). Imported once by the app shell.

---

## src/features/proofread/proofread.ts

[Source](../src/features/proofread/proofread.ts)

Proofreading by Lunaris: the pure parts. Splitting paragraphs into requests,
the prompt, reading the model's JSON, and finding each quoted passage in its
paragraph. No editor or network code here, so all of it is unit-tested.

The model never returns positions. It returns `{ p, quote, replacement,
message }`, and we find `quote` inside paragraph `p` ourselves. Anything we
can't find exactly is reported as "couldn't place" rather than guessed.

### `ProofKind` <sub>type</sub>

```ts
type ProofKind = 'spelling' | 'grammar' | 'punctuation' | 'style'
```

What kind of problem an issue is. Drives its underline color.

### `RawIssue` <sub>interface</sub>

```ts
interface RawIssue {
  /** 1-based paragraph number within the request. */
  p: number
  /** Exact words from the paragraph. */
  quote: string
  /** Corrected text for `quote`, or null when it's advice only. */
  replacement: string | null
  message: string
  kind: ProofKind
}
```

One issue as the model reported it (validated).

### `ProofParagraph` <sub>interface</sub>

```ts
interface ProofParagraph {
  /** Text with leaf nodes (hard breaks) as U+FFFC, so offsets match document positions. */
  text: string
}
```

A paragraph sent for proofreading.

### `MAX_BATCH_CHARS` <sub>const</sub>

```ts
const MAX_BATCH_CHARS = 2400
```

Most characters of prose per request. Small local models do better with short inputs.

### `batchParagraphs` <sub>function</sub>

```ts
function batchParagraphs(paragraphs: ProofParagraph[], maxChars = MAX_BATCH_CHARS): number[][]
```

Group paragraphs into requests of at most `maxChars` characters each. A
paragraph longer than that gets a request of its own (never split mid-sentence).
- **Returns:** indexes into `paragraphs`, per batch.

### `proofreadMessages` <sub>function</sub>

```ts
function proofreadMessages(paragraphs: string[], knownWords: string[]): ChatMessage[]
```

The chat messages for one batch.
- `paragraphs`: The batch, numbered from 1 in the prompt.
- `knownWords`: Names and invented words that are correct as written.

### `parseIssues` <sub>function</sub>

```ts
function parseIssues(reply: string, paragraphCount: number): RawIssue[]
```

Read the model's reply into issues, dropping malformed or no-op items.
Accepts a bare array or `{ "issues": [...] }`.
@throws if no JSON can be found at all.

### `locateQuote` <sub>function</sub>

```ts
function locateQuote(text: string, quote: string, taken: { from: number; to: number }[] = []): { from: number; to: number } | null
```

Find `quote` in a paragraph. Tries an exact match, then one that ignores
curly vs straight quotes, then one that also ignores case. Skips ranges
already used by other issues, so two issues quoting the same word land on
different occurrences.
- **Returns:** character offsets in `text`, or null if it isn't there.

---

## src/features/proofread/proofreadExtension.ts

[Source](../src/features/proofread/proofreadExtension.ts)

TipTap extension holding Lunaris's proofreading issues as underlines.

Issues are inline decorations, mapped through every edit so they follow the
text. An issue disappears by itself as soon as its text no longer reads
exactly as quoted (the writer fixed it some other way). Hovering one shows
the explanation in the themed tooltip (`data-tip`).

### `ProofIssue` <sub>interface</sub>

```ts
interface ProofIssue {
  id: string
  from: number
  to: number
  /** The text the issue covers, as it was when placed. */
  quote: string
  replacement: string | null
  message: string
  kind: ProofKind
}
```

An issue placed in the document.

### `proofreadKey` <sub>const</sub>

```ts
const proofreadKey = new PluginKey<DecorationSet>('proofread')
```

Plugin key, for reading issues from outside the editor.

### `proofIssues` <sub>function</sub>

```ts
function proofIssues(state: EditorState): ProofIssue[]
```

All issues in the editor, in document order.

### `proofIssueAt` <sub>function</sub>

```ts
function proofIssueAt(state: EditorState, pos: number): ProofIssue | null
```

The issue under document position `pos`, if any.

### `Proofread` <sub>const</sub>

```ts
const Proofread
```

The extension. Add it to the editor's `extensions`.

---

## src/features/proofread/proofreadStore.ts

[Source](../src/features/proofread/proofreadStore.ts)

### `ProofScope` <sub>type</sub>

```ts
type ProofScope = 'chapter' | 'selection'
```

What to proofread.

### `UnplacedIssue` <sub>type</sub>

```ts
type UnplacedIssue = Pick<RawIssue, 'quote' | 'replacement' | 'message'>
```

An issue the model reported whose quote couldn't be found in the text.

### `useProofreadStore` <sub>const</sub>

```ts
const useProofreadStore
```

Lunaris proofreading runs. Sends paragraphs in batches, then underlines each
reported issue where its quote is found. Issues live in the editor (see
proofreadExtension); this store holds progress and the run's summary.

---

## src/features/search/SearchPanel.tsx

[Source](../src/features/search/SearchPanel.tsx)

### `SearchPanel` <sub>component</sub>

```ts
function SearchPanel()
```

Project-wide search (Ctrl+Shift+F), shown in place of the binder.
Searches every chapter and the codex; clicking a chapter match opens it
with the find bar on that match. Replace all changes chapters only.

---

## src/features/search/replaceInProject.ts

[Source](../src/features/search/replaceInProject.ts)

### `ReplaceSummary` <sub>interface</sub>

```ts
interface ReplaceSummary {
  chapters: number
  replaced: number
}
```

What a project-wide replace changed.

### `replaceInProject` <sub>function</sub>

```ts
async function replaceInProject(options: FindOptions, replacement: string): Promise<ReplaceSummary>
```

Replace every match in every chapter. Codex entries are left alone.

Each affected chapter is snapshotted first ("Before replacing …"), so the
change can be undone per chapter from its snapshots. The chapter open in the
editor is changed through the editor, so Ctrl+Z also undoes it there.

---

## src/features/search/searchProject.ts

[Source](../src/features/search/searchProject.ts)

Project-wide search and replace: every chapter's text plus the codex.

Chapters are searched as ProseMirror documents with the editor's own
`findMatches`, so "match 3 in chapter 2" here is exactly match 3 when that
chapter's find bar opens. Parsed documents are cached per content object,
which changes on every edit, so the cache never goes stale.

### `Snippet` <sub>interface</sub>

```ts
interface Snippet {
  before: string
  match: string
  after: string
}
```

A short piece of text around a match, split so the match can be highlighted.

### `ChapterHit` <sub>interface</sub>

```ts
interface ChapterHit extends Snippet {
  index: number
}
```

One match in a chapter. `index` is its number in the chapter (document order).

### `ChapterResult` <sub>interface</sub>

```ts
interface ChapterResult {
  chapterId: Id
  title: string
  hits: ChapterHit[]
}
```

All matches in one chapter.

### `CodexHit` <sub>interface</sub>

```ts
interface CodexHit extends Snippet {
  /** "Name", "Also known as", "Summary", or a custom field's name. */
  field: string
}
```

One match in a codex entry: which part of it, and the text around the match.

### `CodexResult` <sub>interface</sub>

```ts
interface CodexResult {
  entryId: Id
  name: string
  kind: CodexEntry['kind']
  hits: CodexHit[]
}
```

All matches in one codex entry.

### `ProjectSearchResults` <sub>interface</sub>

```ts
interface ProjectSearchResults {
  chapters: ChapterResult[]
  codex: CodexResult[]
  /** Total matches in chapters (the ones replace would change). */
  chapterMatches: number
  /** Total matches in the codex. */
  codexMatches: number
}
```

Everything found, chapters in binder order, then codex entries by name.

### `chapterDoc` <sub>function</sub>

```ts
function chapterDoc(content: JSONContent): PMNode | null
```

The chapter's content as a ProseMirror document, or null if it doesn't fit
the schema (it is then skipped rather than breaking the whole search).

### `snippet` <sub>function</sub>

```ts
function snippet(text: string, start: number, end: number): Snippet
```

Cut a snippet out of `text` around [start, end), trimmed to whole words.

### `searchProject` <sub>function</sub>

```ts
function searchProject(project: Project, options: FindOptions): ProjectSearchResults
```

Search the whole project.
- **Returns:** empty results for an empty query.

### `ReplacedDoc` <sub>interface</sub>

```ts
interface ReplacedDoc {
  content: JSONContent
  wordCount: number
  replaced: number
}
```

The result of replacing in one chapter's document.

### `replaceInDoc` <sub>function</sub>

```ts
function replaceInDoc(doc: PMNode, options: FindOptions, replacement: string): ReplacedDoc | null
```

Replace every match in a chapter document, keeping each match's formatting
(same rules as the editor's Replace all).
- **Returns:** null if there was nothing to replace.

---

## src/features/search/searchStore.ts

[Source](../src/features/search/searchStore.ts)

### `useSearchStore` <sub>const</sub>

```ts
const useSearchStore
```

Project search state: open/closed, query, replacement and options.

---

## src/features/snapshots/SnapshotsDialog.tsx

[Source](../src/features/snapshots/SnapshotsDialog.tsx)

### `SnapshotsDialog` <sub>component</sub>

```ts
function SnapshotsDialog()
```

Lists, takes, previews, restores and deletes snapshots of one chapter.

---

## src/features/snapshots/compare.ts

[Source](../src/features/snapshots/compare.ts)

Compare two versions of a chapter for the snapshot diff view.

Paragraphs are matched first (so a moved or untouched paragraph stays
whole), then each edited paragraph is diffed word by word. Uses jsdiff's
Myers algorithm, which stays fast on chapter-sized text.

### `DiffPart` <sub>interface</sub>

```ts
interface DiffPart {
  kind: 'same' | 'added' | 'removed'
  text: string
}
```

A run of text within a paragraph.

### `DiffParagraph` <sub>interface</sub>

```ts
interface DiffParagraph {
  kind: 'same' | 'added' | 'removed' | 'changed'
  parts: DiffPart[]
}
```

One paragraph of the comparison. `changed` ones hold a word-level diff.

### `Comparison` <sub>interface</sub>

```ts
interface Comparison {
  paragraphs: DiffParagraph[]
  addedWords: number
  removedWords: number
  /** True when nothing differs. */
  identical: boolean
}
```

The whole comparison, plus word totals.

### `paragraphsOf` <sub>function</sub>

```ts
function paragraphsOf(doc: JSONContent): string[]
```

A document's non-empty paragraphs as plain text.

### `compareParagraphs` <sub>function</sub>

```ts
function compareParagraphs(before: string[], after: string[]): Comparison
```

Compare `before` (e.g. a snapshot) with `after` (e.g. the chapter now), paragraph by paragraph.

### `compareDocs` <sub>function</sub>

```ts
function compareDocs(before: JSONContent, after: JSONContent): Comparison
```

Compare two chapter documents.

### `DiffRow` <sub>type</sub>

```ts
type DiffRow = { paragraph: DiffParagraph } | { hidden: number }
```

A stretch of the comparison to show, or a count of unchanged paragraphs hidden between changes.

### `collapseUnchanged` <sub>function</sub>

```ts
function collapseUnchanged(paragraphs: DiffParagraph[], context = 1): DiffRow[]
```

Collapse long runs of unchanged paragraphs, keeping `context` paragraphs
around each change so edits can be read in place.

---

## src/features/snapshots/snapshotStore.ts

[Source](../src/features/snapshots/snapshotStore.ts)

### `useSnapshotStore` <sub>const</sub>

```ts
const useSnapshotStore
```

Saved chapter versions, per chapter.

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

## src/features/stats/StatsDialog.tsx

[Source](../src/features/stats/StatsDialog.tsx)

### `StatsDialog` <sub>component</sub>

```ts
function StatsDialog()
```

Writing stats and goals for the open project.

---

## src/features/stats/stats.ts

[Source](../src/features/stats/stats.ts)

Writing statistics, as pure functions over a project and its writing log.
Dates are local calendar days written `YYYY-MM-DD`, because "today" means
the writer's today, not UTC's.

### `localDay` <sub>function</sub>

```ts
function localDay(date: Date = new Date()): string
```

The local calendar day of `date` as `YYYY-MM-DD`.

### `parseDay` <sub>function</sub>

```ts
function parseDay(day: string): Date | null
```

Parse a `YYYY-MM-DD` day as local midnight, or null if it isn't a real date.

### `addDays` <sub>function</sub>

```ts
function addDays(day: string, n: number): string
```

The day `n` days after `day` (negative for before).

### `daysBetween` <sub>function</sub>

```ts
function daysBetween(from: string, to: string): number
```

Whole days from `from` to `to` (positive when `to` is later).

### `manuscriptWords` <sub>function</sub>

```ts
function manuscriptWords(project: Project): number
```

Total words in the manuscript (every chapter).

### `wordsWritten` <sub>function</sub>

```ts
function wordsWritten(before: Project, after: Project): number
```

Net words written between two versions of a project. Only chapters present
in both count, so deleting a chapter isn't "writing" minus 3,000 words, and a
new chapter starts at zero anyway.

### `DayWords` <sub>interface</sub>

```ts
interface DayWords {
  day: string
  words: number
}
```

One day of the writing log, for charts.

### `recentDays` <sub>function</sub>

```ts
function recentDays(log: Record<string, number> | undefined, today: string, count: number): DayWords[]
```

The last `count` days ending with `today`, oldest first, with 0 for days not in the log.

### `streak` <sub>function</sub>

```ts
function streak(log: Record<string, number> | undefined, today: string, dailyGoal?: number): number
```

Consecutive days with writing, ending today, or yesterday if nothing is
written yet today (the streak isn't broken until the day is over).
A day counts when it reaches the daily goal, or has any words if there's no goal.

### `GoalProgress` <sub>interface</sub>

```ts
interface GoalProgress {
  /** 0..1, capped. */
  fraction: number
  remaining: number
  /** Days left including today, if there's a deadline that hasn't passed. */
  daysLeft?: number
  /** Words per day needed from today to finish on the deadline. */
  pace?: number
  /** The deadline is before today. */
  overdue: boolean
}
```

Progress toward the project goal and the pace needed to meet the deadline.

### `goalProgress` <sub>function</sub>

```ts
function goalProgress(goals: WritingGoals | undefined, total: number, today: string): GoalProgress | null
```

How far the manuscript is toward `goals.projectWords`.
- **Returns:** null when there's no project word goal.

### `byStatus` <sub>function</sub>

```ts
function byStatus(project: Project): { status: ChapterStatus; chapters: number; words: number }[]
```

Chapters and words per status, in workflow order.

---

## src/features/stats/statsStore.ts

[Source](../src/features/stats/statsStore.ts)

### `useStatsStore` <sub>const</sub>

```ts
const useStatsStore
```

Session word count and the stats dialog. The per-day log itself lives in
the project (`Project.writingLog`); the subscription below fills it.

---

## src/features/timeline/TimelineView.tsx

[Source](../src/features/timeline/TimelineView.tsx)

### `TimelineView` <sub>component</sub>

```ts
function TimelineView()
```

Story-order view: chapters sorted by their story day (flashbacks flagged),
with a lane per codex entry showing which chapters mention it. Days and
time labels are edited on the cards.

---

## src/features/timeline/timeline.ts

[Source](../src/features/timeline/timeline.ts)

The timeline model: chapters in story order (by `storyDay`), and for each
codex entry, how often it's mentioned in each chapter. Pure, so the view
stays thin and this stays tested.

### `TimelineColumn` <sub>interface</sub>

```ts
interface TimelineColumn {
  chapterId: Id
  title: string
  /** Position in the manuscript, from 1. */
  number: number
  storyDay?: number
  storyTime?: string
  /** Story time since the previous placed column, when both are placed and it's more than 0. */
  gapBefore?: number
  /**
   * Told out of order: an earlier chapter of the manuscript happens later in
   * the story (a flashback, or a prologue set in the past).
   */
  flashback: boolean
}
```

One chapter as a timeline column.

### `TimelineLane` <sub>interface</sub>

```ts
interface TimelineLane {
  entryId: Id
  name: string
  kind: CodexKind
  /** Mentions per chapter id; chapters with none are absent. */
  mentions: Record<Id, number>
  /** Chapters it appears in. */
  chapterCount: number
}
```

One codex entry as a lane: mentions per chapter.

### `Timeline` <sub>interface</sub>

```ts
interface Timeline {
  /** Chapters with a story day, in story order (ties keep manuscript order). */
  placed: TimelineColumn[]
  /** Chapters without one, in manuscript order. */
  unplaced: TimelineColumn[]
  /** Entries mentioned at least once, most widespread first. */
  lanes: TimelineLane[]
  /** Entries of the chosen kinds that are never mentioned. */
  unmentioned: number
}
```

What the timeline view draws.

### `LaneFilter` <sub>type</sub>

```ts
type LaneFilter = CodexKind | 'all'
```

Which lanes to show.

### `buildTimeline` <sub>function</sub>

```ts
function buildTimeline(project: Project, filter: LaneFilter = 'character'): Timeline
```

Build the timeline for `project`, with lanes for entries of `filter` kind.

### `parseStoryDay` <sub>function</sub>

```ts
function parseStoryDay(text: string): number | undefined
```

Parse a story day typed by the writer: any number, including negative and
decimal ("-40", "2.5"). Empty or invalid means "not placed".

### `dayLabel` <sub>function</sub>

```ts
function dayLabel(day: number): string
```

"Day 3", "Day 2.5", "Day −40", for display.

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

## src/lib/platform/pickFile.ts

[Source](../src/lib/platform/pickFile.ts)

"Let the user choose a file and read it", e.g. an EPUB cover image.

Desktop: the OS open dialog, then the fs plugin reads the bytes (the dialog
adds the chosen path to the fs scope). Browser preview: a file input.
The OS picker is used until Inkwell's own themed file browser exists
(see docs/plans/file-browser.md).

### `PickedFile` <sub>interface</sub>

```ts
interface PickedFile {
  name: string
  bytes: Uint8Array
}
```

A file the user picked.

### `PickFileRequest` <sub>interface</sub>

```ts
interface PickFileRequest {
  title: string
  /** Shown in the dialog's type filter, e.g. "Images". */
  filterName: string
  /** Extensions without the dot, e.g. `['jpg', 'png']`. */
  extensions: string[]
}
```

What the picker should offer.

### `pickFile` <sub>function</sub>

```ts
async function pickFile(req: PickFileRequest): Promise<PickedFile | null>
```

Ask for one file and read it.
- **Returns:** the file, or null if the user cancelled.

---

## src/lib/platform/saveFile.ts

[Source](../src/lib/platform/saveFile.ts)

"Save a file somewhere the user chooses", for exports.

Desktop: the OS save dialog, then the fs plugin writes the bytes. (The
dialog plugin adds the chosen path to the fs scope.) Browser preview: a normal
download.

### `SaveFileRequest` <sub>interface</sub>

```ts
interface SaveFileRequest {
  /** Suggested file name, e.g. `My Novel.docx`. */
  fileName: string
  /** Text or binary content. */
  data: string | Uint8Array
  mime: string
  /** Shown in the dialog's type filter, e.g. "Word document". */
  filterName: string
  /** Extension without the dot, e.g. `docx`. */
  extension: string
}
```

What to save and how to describe it in the save dialog.

### `saveFile` <sub>function</sub>

```ts
async function saveFile(req: SaveFileRequest): Promise<string | null>
```

Ask where to save, then write the file.

- **Returns:** Where it was saved (a path, or the file name for browser
  downloads), or null if the user cancelled.

---

## src/lib/platform/secrets.ts

[Source](../src/lib/platform/secrets.ts)

Secrets such as API keys, kept in the OS credential store (Windows
Credential Manager, macOS Keychain, Linux Secret Service) through the
Rust commands in `src-tauri/src/secrets.rs`.

In the browser preview there's no safe place to put them, so they're
held in memory only and forgotten on reload.

### `secretsArePersistent` <sub>const</sub>

```ts
const secretsArePersistent = isTauri
```

True if secrets survive restarts (desktop app), false in the browser preview.

### `getSecret` <sub>function</sub>

```ts
async function getSecret(name: string): Promise<string | null>
```

Read a secret; null if it was never set.

### `setSecret` <sub>function</sub>

```ts
async function setSecret(name: string, value: string): Promise<void>
```

Store a secret, or remove it when `value` is empty.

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

## src/lib/text/mentions.ts

[Source](../src/lib/text/mentions.ts)

### `mentionCount` <sub>function</sub>

```ts
function mentionCount(names: string[], text: string): number
```

How many times any of `names` appears in `text` as a whole word,
ignoring case ("Voss" matches "voss" but not "Vossberg").
Used by the context engine and the timeline's character lanes.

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

## src/ui/datepicker/DatePicker.tsx

[Source](../src/ui/datepicker/DatePicker.tsx)

### `DatePicker` <sub>component</sub>

```ts
function DatePicker({ value, onChange, placeholder = 'Pick a date', ariaLabel, min, clearable = true, className }: DatePickerProps)
```

Themed replacement for `<input type="date">`: a button showing the date and
a calendar popup. Keyboard: arrows move by day/week, PageUp/PageDown by
month (with Shift, by year), Home/End to the week's ends, Enter picks,
Esc closes. The week starts on the locale's first day.

---

## src/ui/datepicker/calendar.ts

[Source](../src/ui/datepicker/calendar.ts)

### `DayString` <sub>type</sub>

```ts
type DayString = string
```

A local calendar day as `YYYY-MM-DD`.

### `toDay` <sub>function</sub>

```ts
function toDay(date: Date): DayString
```

`date` (local) as `YYYY-MM-DD`.

### `fromDay` <sub>function</sub>

```ts
function fromDay(day: string): Date | null
```

Local midnight of a `YYYY-MM-DD` day, or null if it isn't a real date.

### `shiftDays` <sub>function</sub>

```ts
function shiftDays(day: DayString, n: number): DayString
```

The day `n` days after `day` (negative for before).

### `shiftMonths` <sub>function</sub>

```ts
function shiftMonths(day: DayString, n: number): DayString
```

The same day `n` months later, clamped to the month's last day
(Jan 31 + 1 month = Feb 28 or 29).

### `GridDay` <sub>interface</sub>

```ts
interface GridDay {
  day: DayString
  /** False for the leading/trailing days from neighbouring months. */
  inMonth: boolean
}
```

One cell of a month grid.

### `monthGrid` <sub>function</sub>

```ts
function monthGrid(day: DayString, weekStart: number): GridDay[]
```

Six weeks of days covering the month of `day`, starting on `weekStart`
(0 = Sunday, 1 = Monday). Always 42 cells so the popup never changes height.

### `weekStartFor` <sub>function</sub>

```ts
function weekStartFor(locale: string): number
```

First day of the week for a locale (0 = Sunday, 1 = Monday), Sunday if unknown.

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
function Dialog({ title, onClose, children, actions, width = 420, initialFocus = 'field' }: DialogProps)
```

Themed modal. Escape or a backdrop click closes it; focus moves to the first
field and returns to where it was on close.

---

## src/ui/dialog/ask.ts

[Source](../src/ui/dialog/ask.ts)

### `ConfirmOptions` <sub>interface</sub>

```ts
interface ConfirmOptions {
  title: string
  message: string
  /** Optional bullet list under the message (e.g. warnings). */
  details?: string[]
  confirmLabel?: string
  /** Cancel button text; `null` hides it (message-only dialog). Default "Cancel". */
  cancelLabel?: string | null
  /** Style the confirm button as destructive. */
  danger?: boolean
}
```

Options shared by askConfirm and showMessage.

### `AskRequest` <sub>type</sub>

```ts
type AskRequest = { id: number } & (
  | { kind: 'text'; title: string; label?: string; initial?: string; placeholder?: string; confirmLabel?: string; resolve: (v: string | null) => void }
  | ({ kind: 'confirm'; resolve: (v: boolean) => void } & ConfirmOptions)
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
function askConfirm(opts: ConfirmOptions)
```

Themed `confirm()`. Resolves true if confirmed. Set `danger` for destructive actions.

### `showMessage` <sub>function</sub>

```ts
async function showMessage(opts: { title: string; message: string; details?: string[] }): Promise<void>
```

Themed `alert()`: a message with a single OK button. Resolves when dismissed.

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
  | 'spell-error' | 'proof-issue' | 'proof-style' | 'find-match' | 'find-current'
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

