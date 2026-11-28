# Lunaris and the AI layer

Code: [`features/ai/`](../../src/features/ai/), [`features/lunaris/`](../../src/features/lunaris/),
[`features/proofread/`](../../src/features/proofread/).

## Pieces

| Piece | File | Job |
|---|---|---|
| Providers | `ai/providers/` | Talk to a model and stream text. One interface, two protocols. |
| Context engine | `ai/context/buildContext.ts` | Choose which story notes to send. |
| Conversation | `ai/aiStore.ts` | Build the prompt, call the provider, keep the log, set the mood. |
| Actions | `ai/actions.ts` | Rephrase / Continue / Critique / Brainstorm prompt templates. |
| Panel | `ai/AiPanel.tsx` | Chat UI, action buttons, Insert. |
| Menu contribution | `ai/menuContributions.ts` | Adds Lunaris actions to the editor's right-click menu. |
| Persona | `lunaris/persona.ts` | Who Lunaris is, as data. |
| Avatar | `lunaris/avatarStore.ts`, `LunarisAvatar.tsx` | Mood state and its renderer. |

## Providers: local first

`ChatProvider.streamChat(request)` is an async generator of text chunks.
Two implementations cover nearly everything:

- **OpenAI-compatible**: LM Studio, Ollama, KoboldCpp, OpenRouter, Groq,
  most hosted APIs. POSTs to `<baseUrl>/chat/completions` with `stream: true`.
- **Anthropic**: the Messages API, with the system prompt sent separately.

Requests go through `appFetch`, which uses the Tauri HTTP plugin in the
desktop app, so local servers don't need CORS. `PROVIDER_PRESETS` (in
`providers/index.ts`) fills in the settings form.

**Add a protocol**: implement `ChatProvider` in a new file, add its kind to
`ProviderKind`, register it in `factories`, add a preset and a test in
`providers.test.ts` with a faked streaming response.

### API keys

Keys live in the **OS keychain** (Windows Credential Manager on Windows),
never in project files or localStorage:

- One key per server host: `api-key:api.anthropic.com`, `api-key:openrouter.ai`
  and so on (`apiKeySecretName`). Switching servers or presets loads that
  server's key; a key is never carried over to a different server.
- Typing a key saves it after a short pause; clearing the field deletes it.
  The settings form shows the status (saved / saving / couldn't reach the keychain).
- Reads and writes go through `lib/platform/secrets.ts` to the Rust commands in
  `src-tauri/src/secrets.rs`. In the browser preview, keys stay in memory only.

## Context engine

v1 pasted the whole codex into every prompt, which overflows small local
models. `buildContext` instead scores each entry:

```
score = (pinned ? 1000 : 0) + mentionsInSelection × 50 + mentionsInChapter
```

Mentions match the entry's name and aliases as whole words, case-insensitively.
Entries with score 0 are skipped. The rest go in, best first, until the token
budget (default 1500, estimated at 4 characters per token) runs out. Which
entries were used is shown under each reply ("Used N notes").

Tuning lives in that one function; `buildContext.test.ts` pins the behavior.

## The send pipeline

`aiStore.send(text, { proseOnly })`:

1. Builds the system prompt: persona, project title, chapter header, story notes,
   and "prose only" when asked.
2. Adds the last 6 conversation turns, then the new message.
3. Streams the reply into the log; `stop()` aborts it.
4. Sets the mood: `thinking` → `talking` on the first chunk → `happy`, or
   `concerned` on error → `idle` after 2.5 s.

## Proofreading

F7 (or **Proofread** in the Lunaris panel, or the right-click menu) asks Lunaris
to check the selected paragraphs, or the whole chapter when nothing is selected.
Issues are underlined in the text (double underline: `--proof-issue`, and
`--proof-style` for style notes) and listed in the panel.

| Piece | File | Job |
|---|---|---|
| Core | `proofread/proofread.ts` | Batches, prompt, JSON parsing, finding quotes. Pure and tested. |
| Underlines | `proofread/proofreadExtension.ts` | Issues as decorations; Accept / Dismiss commands. |
| Runs | `proofread/proofreadStore.ts` | Sends batches, places issues, progress and summary. |
| Panel | `proofread/ProofreadPanel.tsx` | Issue list in the Lunaris panel. |
| Menu | `proofread/menuContributions.ts` | Accept / Dismiss on an underline; Proofread commands. |

How a run works:

1. Non-empty paragraphs are grouped into requests of up to 2,400 characters
   (`batchParagraphs`), because small local models do better with short inputs.
   Each request numbers its paragraphs and lists codex names, aliases and the
   project dictionary as correct spellings.
2. The model answers with JSON: `{ p, quote, replacement, message, kind }`,
   never positions. `parseIssues` tolerates `<think>` blocks, code fences, chatter
   and an `{ "issues": [...] }` wrapper, and drops malformed items and "fixes"
   that change nothing. A reply with no JSON counts as unreadable; the run continues.
3. Each issue is placed by finding `quote` in its paragraph (`locateQuote`):
   exact, then ignoring curly vs straight quotes, then ignoring case. Two issues
   never land on the same words. Issues that can't be found are listed as
   "couldn't be matched" instead of being guessed. If the writer edited a
   paragraph while it was being read, its issues are dropped.
4. Underlines follow edits. One whose text no longer reads as quoted disappears.
   **Accept** applies the replacement as one undoable step; advice-only issues
   (`replacement: null`) can only be dismissed. Hovering shows the explanation.

Issues belong to the open chapter's editor. Switching chapters stops a run and
clears them. Lunaris's mood follows the run (thinking, then talking if she
found something).

## Lunaris

- **Persona** is data (`LUNARIS` in `persona.ts`): identity and rules. It
  could later be edited per project.
- **Avatar**: the AI layer only calls `setMood`. `LunarisAvatar` reads the
  mood and passes it to a renderer implementing `AvatarRendererProps`. Today
  that's a placeholder ☾. To add portrait art or Live2D, write a new renderer
  and swap it in; nothing in `ai/` changes.
