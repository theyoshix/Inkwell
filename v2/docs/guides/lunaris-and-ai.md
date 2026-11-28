# Lunaris and the AI layer

Code: [`features/ai/`](../../src/features/ai/), [`features/lunaris/`](../../src/features/lunaris/).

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

API keys are held in memory only. Storing them in the OS keychain is planned.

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

## Lunaris

- **Persona** is data (`LUNARIS` in `persona.ts`): identity and rules. It
  could later be edited per project.
- **Avatar**: the AI layer only calls `setMood`. `LunarisAvatar` reads the
  mood and passes it to a renderer implementing `AvatarRendererProps`. Today
  that's a placeholder ☾. To add portrait art or Live2D, write a new renderer
  and swap it in; nothing in `ai/` changes.
