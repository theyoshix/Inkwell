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
| Window | `ai/AiPanel.tsx` | The companion window: status, what they see, bubbles, draft cards, the composer. |
| Peek | `ai/LunarisPeek.tsx` | The companion peeking in at the right edge while their window is hidden. |
| Menu contribution | `ai/menuContributions.ts` | Adds Lunaris actions to the editor's right-click menu. |
| Companions | `lunaris/companion.ts`, `companionStore.ts` | Who the companion is, as data: Lunaris, Assistant, or the writer's own. |
| Companion settings | `lunaris/CompanionSettings.tsx` | Settings → Companion: pick, copy, write a personality, "Hear them". |
| Avatar | `lunaris/avatarStore.ts`, `LunarisAvatar.tsx`, `LunarisHead.tsx`, `lunaris/live/` | Mood state, the portrait renderers, Lunaris's picture, and her live Vis Anima model (a test). |

## Providers: local first

`ChatProvider.streamChat(request)` is an async generator of text chunks.
Two implementations cover nearly everything:

- **OpenAI-compatible**: LM Studio, Ollama, KoboldCpp, OpenRouter, Groq,
  most hosted APIs. POSTs to `<baseUrl>/chat/completions` with `stream: true`.
- **Anthropic**: the Messages API, with the system prompt sent separately.

Requests go through `appFetch`, which uses the Tauri HTTP plugin in the
desktop app, so local servers don't need CORS. `PROVIDER_PRESETS` (in
`providers/index.ts`) fills in the form in **Settings → Model**.

**What a reply is made of.** Models differ a lot here, so the providers sort it out once for everyone:

- **No limit of ours.** `maxTokens` is left out: many models think before they
  answer, and a limit is spent on the thinking, so the reply stops after a
  paragraph or never comes. A local server stops at the model's window by
  itself. (Anthropic has to be told a number: 8,192.)
- **Thinking** (`reasoning_content`, `reasoning`, or `<think>` in the text;
  [thinking.ts](../../src/features/ai/providers/thinking.ts)) is never part of
  the reply. `onThinking` lets the chat say "Thinking…".
- **`think: false`** asks a local server to answer straight away
  (`reasoning_effort: "none"`). Work that thinking only slows uses it:
  proofreading, summaries, lists. Proofreading with a 12B model went from 44
  seconds to 2, with the same finds. Settings → Model can turn thinking off
  everywhere. If thinking uses up all the room, the same request is asked
  again without it.
- **`onEnd({ cut })`** says when a reply ran out of room; the chat shows it,
  with **Go on**. With no answer at all it's an error that says what to do
  (`RanOut`).
- **Errors after the answer has begun** (a request larger than the window, in
  LM Studio) are errors, not an empty reply.
- **Settings a server refuses** (a temperature, the thinking switch) are left
  out from then on ([post.ts](../../src/features/ai/providers/post.ts)).

**Add a protocol**: implement `ChatProvider` in a new file, add its kind to
`ProviderKind`, register it in `factories`, add a preset and a test in
`providers.test.ts` with a faked streaming response.

### Setup help

Settings → Model helps get a model running
([features/ai/setup/](../../src/features/ai/setup/)):

- **Test connection** (`testConnection`, under the model form) checks step
  by step and says what to do: the address reads as one (and isn't a cloud
  service blocked by "local models only"); the server answers `GET /models`
  (not running → how to start LM Studio, Ollama or KoboldCpp; 401/403 → the
  key; no models → download or load one); the named model is in its list
  (a warning if not, with the server's models offered in a Select); then a
  tiny real request ("reply with OK", through the send gate), whose failure
  is worded by `reachError`.
- **Model servers on this computer** (`probeServer`, `LOCAL_SERVERS`): LM
  Studio, Ollama and KoboldCpp at their usual ports are asked for their
  models; a running one gets a model Select and **Use this**, which fills in
  the settings in one click.
- **Models that should run well here**: `readSystemInfo` (the `system_info`
  command; see desktop-shell.md) gives memory and graphics cards.
  `modelBudget` uses the largest card's own memory if it has at least 3.5 GB,
  otherwise half the main memory (on the processor: slower). `suggestModels`
  picks the three largest of `LOCAL_MODELS` (4-bit sizes) that fit with
  1.5 GB to spare, each with "Copy `ollama pull …`" and what to search for in
  LM Studio. The list is a starting point; update `LOCAL_MODELS` as models
  come out.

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
- **On desktop the page never holds a saved key.** Once saved, the provider's
  `apiKey` becomes `API_KEY_SLOT` (`{{inkwell-api-key}}`), and loading a
  server's settings only asks `hasSecret`. Providers put the slot in their
  headers like a key; `appFetch` sees it and sends the request through
  `keyed_fetch`, which fills in the key saved for that request's own host.
  The field shows "Saved (type to replace it)", and **Remove** deletes the key.

### What's sent (the send gate)

Every request passes through one gate: `createProvider` wraps each provider
with `gated` ([providers/sendGate.ts](../../src/features/ai/providers/sendGate.ts)),
so chat, proofreading, read-throughs, the name helper and the wrap-up are all
covered, along with anything added later.

- **Local or cloud** (`isLocalServer`): localhost, loopback, private network
  addresses (10.x, 172.16–31.x, 192.168.x, link-local, IPv6 unique-local)
  and `.local` / `.localhost` / `.lan` / `.home.arpa` names are local; they
  always go. Anything else, including an address that can't be read, is cloud.
- **The check** for cloud requests is installed by
  [sendReview/sendReviewStore.ts](../../src/features/ai/sendReview/sendReviewStore.ts)
  from two switches in Settings → Model → What's sent (both off by default):
  - **Local models only** throws `SendHeld('local-only')` before anything is
    sent.
  - **Show me each cloud request** queues it in `SendReviewDialog`: every
    message exactly as sent (instructions and context, the conversation),
    the actions offered as tools, and the size. **Send**, **Don't send**
    (`SendHeld('declined')`: in the chat it shows as a quiet "Not sent", not
    an error), or **Send, and stop asking** (sends everything waiting and
    turns the review off). Stopping a request while it waits takes it off
    the queue.
- Outside the chat, errors are worded with `modelErrorText`, so a held
  request shows its own reason rather than "Couldn't reach the model".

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

**Links**: what links two entries at this chapter (and what it was just
before, never what comes later) and the writer's note on the two go in, in a
section of their own, when both entries did and there's room left
([links that change](canvas-and-writing.md#links-that-change-over-the-story)).

**Point of view**: when the chapter has one, the header says whose eyes it's
seen through (and which scenes differ), and asks that prose stay with what
they see, know and feel. Their entries score 45 extra, so they go in even
when a first-person chapter never names them.

**Your notes** (opt-in, Settings → Companion, off by default): what
the [plot grid](canvas-and-writing.md#plot-grid) plans for the open chapter
and the canvas notes you've linked to it (`linkedNotes`, either end of a
link) go in too, in their own section, labeled as your reminders and plans
rather than prose. Each scores 40, so they come after entries pinned or
named in the selection and before entries the chapter only mentions; a note
is cut at `NOTE_CONTEXT_MAX` (600) characters. They show in "Seeing" and
under replies by their first line (`noteLabel`).

Tuning lives in that one function; `buildContext.test.ts` pins the behavior.

### Fitting the model's window

Each model takes in only so many tokens at once
([context/window.ts](../../src/features/ai/context/window.ts)):

- **The window** (`contextWindow` in the AI store): the writer's setting
  (Settings → Model → Context window), else what a local server says
  (`detectWindow`: LM Studio's `/api/v0/models/<id>` as loaded, or whichever
  model is loaded when the name is only the preset's `local-model`; Ollama's
  `/api/show` `num_ctx`, else its 4k default capped by the model), else a
  cautious guess (`guessWindow`: 4k local, 200k Anthropic, 32k other cloud
  services). Worked out again when the model changes, and a local server
  is asked before each message and longer piece of work (`checkContextWindow`),
  as a model can be loaded anew with another size. Cloud services are never
  asked.
- **Sharing it out**: a quarter (512 to 4096 tokens) stays free for the reply
  (`replyReserve`); the story notes get 15% (600 to 4000, `notesBudget`, as
  `buildContext`'s budget), so a 4k model gets about 600 tokens of notes and a
  large one up to 4000.
- **Fitting** (`fitConversation`): if the system prompt, conversation and
  offered tools are over, the oldest messages are left out first, keeping
  the conversation opening with the writer and always keeping the newest.
- **Saying so**: a reply whose request used 70% or more of the window, or
  left messages out, gets a quiet line under it (`UsageNote`).

### A long conversation

The chat goes to the model word for word while it fits
([chatNote.ts](../../src/features/ai/chatNote.ts)):

- **Its share** (`chatRoom`) is half the window at most, never over 32k tokens
  (more is slow, may cost, and small models lose track), and less when the
  rest of the request needs the room.
- **Past that**, before answering, the oldest messages are folded into a note
  of what was decided, what the writer wants and what's open (`toFold`,
  `noteMessages`). What stays takes up half the share, so it's rare. A
  companion's suggestion isn't noted as a decision unless the writer agreed.
- **Only the chat** is folded, never the book: chapters and codex entries are
  read afresh each time, and the note says they win if it disagrees.
- **It can be read and put right**: a line in the chat marks where the note
  takes over (`ChatNoteLine`). The note sits on the last message it covers
  (`ConversationTurn.note`), so a kept conversation keeps it, and starting a
  new one clears it.
- **When there's no note** (the model couldn't write one, or a window too small
  for it to be worth it, about 4k), the oldest messages are left out.
- **One book at a time** (`ConversationTurn.bookId`): talk about another book,
  still in the panel, isn't sent.

## The send pipeline

`aiStore.send(text, { proseOnly, place, passage, wholeChapter })`:

1. Builds the system prompt: the active companion (`companionPrompt`), project
   title, the book's [house style](canvas-and-writing.md#house-style) rules
   (when one is set), chapter header, story notes, and "prose only" when asked.
   A message about "this chapter" takes the chapter's text along.
2. Adds the conversation so far about this book, then the new message (see
   [A long conversation](#a-long-conversation)). A request for prose alone
   takes the last 6 messages.
3. Streams the reply into the log; `stop()` aborts it. When she calls tools,
   what came of them goes back to the model and she carries on, up to 8 times
   (see [Chat that does things](#chat-that-does-things)).
4. Sets the mood: `thinking` → `talking` on the first chunk → the reply's
   mood, or `concerned` on error → `idle` after 2.5 s. The finished reply is
   **stamped** with its mood (`moodOfReply`: mannerisms first, `*grins*` is
   happy; then the kind of reply: a draft is focused, a question curious), so
   the face beside it in the log is the one they had when they sent it.
5. Errors become a message in their voice (`reachError`: "I can't reach your
   model right now. Is it running?") with an **Open model settings** button.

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
   project dictionary as correct spellings, plus the book's
   [house style](canvas-and-writing.md#house-style) as rules, where going
   against one counts as an error.
2. The model answers with JSON: `{ p, quote, replacement, message, kind }`,
   never positions. `parseIssues` tolerates `<think>` blocks, code fences, chatter
   and an `{ "issues": [...] }` wrapper, and drops malformed items and "fixes"
   that change nothing. A reply with no JSON is asked for once more, then counts
   as unreadable; the run continues, and says so at the end.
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
found something). Asked for in the chat, the run ends with a line there saying
how it went, whatever the outcome.

## Edits from the chat

Ask for a change ("tighten this", "make the opening more tense"): she marks it
in the chapter, and nothing changes until you accept it. New prose is offered
the same way, and never replaces anything.

- **In the chapter**: words to go are struck out, new ones stand beside them,
  each change with ✓ and ✕
  ([proofreadExtension.ts](../../src/features/proofread/proofreadExtension.ts)).
  New prose is drawn as a block where it would go.
- **"Continue this chapter"** offers it at the end of the chapter; "continue
  from here", or with text selected, after the paragraph you're in. The card
  says where. **Rephrase** comes back as changes to the selection, paragraph by
  paragraph (`pairParagraphs`). `ProsePlace` in `send` is how a request says so.
- **Add at the cursor**, on other drafts, goes after what's selected.
- **As tool calls** (`edit_text`, `add_prose`): quotes that aren't in the text
  are reported back, so she can try again. A model without tools writes a block:
- **What's sent**: a typed message carries the selection (the quote chip
  above the composer; up to 12,000 characters), with instructions to answer
  change requests with a fenced ```` ```edits ```` block of
  `{ quote, replacement, note }` ([edits.ts](../../src/features/ai/edits.ts),
  `passageInstructions`). The quick actions (Rephrase, Continue…) embed the
  passage in their own prompt. Your bubble shows the
  passage that went with it.
- **Reading the reply**: `splitEdits` takes the block out of what the chat
  shows (while streaming too: "Writing up the edits…"). Edits are read only
  when a passage was sent; malformed and no-op items are dropped.
- **Placing them**: [placeEdits.ts](../../src/features/ai/placeEdits.ts) finds
  each quote inside one paragraph, the selected paragraphs first, with
  proofreading's `locateQuote`, and marks it with proofreading's extension
  (`source: 'chat'`, a soft highlight rather than an error underline). Quotes
  that aren't in the text are listed as such, never guessed.
- **Reviewing**: [EditsCard.tsx](../../src/features/ai/EditsCard.tsx) shows
  each edit as a word diff (`wordDiff`: removed words struck, added ones
  marked) with its note, Accept and Dismiss, and Accept all (one transaction,
  so one Ctrl+Z). Right-clicking a mark in the prose offers the same, and the
  card records it (`recordEditOutcome`). With the chapter closed, the card
  offers to open it; the marks come back when it opens.
- Proofreading's panel lists only proofreading's marks.

## Saved prompts

Requests you make often, each with a name. Write them in Story → Saved
prompts, or right-click something you asked → **Save as a prompt…**. Then the
name is the whole request: type or dictate "punch up" to the companion, pick
it from the list that opens when you type **/**, or find it in the command
palette. Add to it after a colon ("Punch up: only the ending"). They're kept
on this computer, for every book.

- **Works on** the open chapter, the selected passage, or nothing in
  particular. A chapter goes along whole, up to half the model's window
  (`chapterBudget`); when it's cut, your bubble says how much went. Without a
  passage or chapter to work on, nothing is sent: a line over the message box
  says what's needed.
- Changes come back as [edits to review](#edits-from-the-chat). With "Answer
  with prose", the reply is a draft card instead.
- Only the whole name counts (`calledPrompt` in
  [savedPrompts.ts](../../src/features/savedPrompts/savedPrompts.ts)), so
  "should I punch up this scene?" is still just a question. Capitals and the
  full stop dictation adds don't matter. "Help" and "What can you do?" can't
  be names: they're Inkwell's own.

## Plain requests and Help

Say it in so many words, typed or dictated, and Inkwell itself understands:
"summarize this chapter", "open chapter 3", "add Wren as a character". It works
the same with any model, and the ones that only touch your book work with none.
Say **Help** for the whole list.

- **Reading a message** (`plainRequest`,
  [requests.ts](../../src/features/ai/requests.ts), pure): only when the whole
  message is the request. Manners ("Hey Lunaris, could you please…"), capitals
  and dictation's full stop don't matter; chapters go by title, number or "the
  next chapter". Anything looser, or a question about a request ("should I
  summarize this?"), is null and goes to the model as before.
- **What comes of it** (`answerPlainly`,
  [askRequest.ts](../../src/features/ai/askRequest.ts)): an action is done
  at once and shows the same card as below, with Undo; if it couldn't be done
  or was undone, **Just ask** under the card sends the message to the model
  instead (`askInstead`). "Continue",
  "critique" and "brainstorm" change nothing, so they're asked at once, with
  the text they need.
- **Summaries** ([summarize.ts](../../src/features/ai/summarize.ts)): the whole
  chapter is read, in parts when it's longer than the model's window, and the
  summary comes as a reply with a card to keep it as the chapter's synopsis.
  Several chapters take turns. Models can offer this one too (`summarize`).
- **Help** (`isHelp`): "help", "help!", "/help", "?" and "What can you do?" as
  the whole message are always answered by Inkwell
  ([HelpCard.tsx](../../src/features/ai/HelpCard.tsx)), and those turns are
  marked `local`, so they never go to the model later either. A click on a line
  puts it in the message box. Help → What can I ask…? shows the same.
- **In order**: Help, then a saved prompt's name, then a plain request, then a
  message. The message box's hint takes turns through a few examples.
- **Adding one**: a pattern in `plainRequest`, a line in `helpGroups` (a test
  checks that every line there is understood), and cases in `requests.test.ts`.

## Drafting a scene

"Draft this scene" turns a scene's plan into a first draft to rework
([features/sceneDraft/](../../src/features/sceneDraft/)). Also "draft scene 2",
"draft the next scene", "draft scene 2 of Ashfall in 500 words", and "draft
this chapter", which offers a card for each scene that has a summary and no
text yet. Say what happens, or more about it, after a colon: "Draft this scene:
Voss burns the letter".

- **What it's drafted from** (`sceneBrief`, pure): the scene's summary (a
  chapter that's one scene can go by its synopsis) and what was said after the
  colon; whose eyes it's seen through; who the plan names, with their notes as
  they stand at that chapter; the summaries of the scenes either side; the house
  style; and the text just before it, for the voice. With neither a summary nor
  a brief the card says so. The card lists the plan, point of view, cast and
  length before anything is sent.
- **Length**: what was asked for, else the scene's share of the chapter's
  target, else about 600 words.
- **A scene partly written** is carried on from where its text stops.
- **Where it goes** (`placeDraft`): nowhere until **Put it in** on the draft.
  Then it goes in its own scene, whichever chapter is open, in place of blank
  lines or after what's written, as one step to undo.
- Several take turns, each following on from the draft before it. Summaries and
  drafts share that queue ([chatWork.ts](../../src/features/ai/chatWork.ts)):
  Stop, or a failure, ends the ones still waiting.
- Models can offer it too (`draft_scene`).

## Character rehearsals

"Talk to Mira" puts a character in the chat, answering in their own voice, and
"Rehearse Mira and Voss" puts two in a scene with the writer directing
([features/rehearsal/](../../src/features/rehearsal/)). Also "interview Mira as
Voss", "in chapter 2" for who they were then, and what the scene is after a
colon: "Put Mira and Voss in a scene: they meet at the well".

- **A mode of its own.** A bar under the companion's name says who's on, with
  **End** ("End the rehearsal" works too). Until then every message goes to the
  characters, even one that's usually a request; only Help is still Inkwell's.
  Characters have their own face, name and color. The companion keeps
  quiet, and what's said never goes into their own conversation.
- **What a character is told** (`characterNotes`, pure): their card as it stands
  at that chapter, the front of the cards they're linked to, the synopses of the
  chapters they've been in, and their own lines from the book up to there
  ("Dialogue by character", leaving out lines only guessed to be theirs).
- **In a scene of two** each is asked for on their own, so neither knows the
  other's secrets. A message is a direction; whoever it names first speaks
  first. **Go on** lets them speak without one.
- **Afterwards** "Go over the rehearsal" has the companion say what it showed
  and propose changes: details on the cards of those in it, and words inside
  their own lines in that chapter. Anything else the model proposes is dropped
  (`readReview`). They come on the usual cards, and nothing said counts as true
  in the book until the writer accepts it.
- Models can offer to start one (`rehearse`).

## Chat that does things

Ask ("add Wren as a character, link them to Mira") and it's done, with an
Undo. Your own prose is the exception: changes to it wait for you, as above.

- **With tools** ([chatTools.ts](../../src/features/ai/chatTools.ts)): the
  model is offered the actions below (`ACTION_TOOLS`), and `read_chapter`,
  `look_up`, `edit_text` and `add_prose`. `answerCall` works out what a call
  comes to; `send` does it and tells the model, which goes on from there: it
  can read, then change, then say what it did, and hear why something failed.
  A call repeated word for word isn't done twice. Calls a model writes out as
  text (`<tool_call>…`) are understood too (`writtenCalls`).
- **Without**: a server or model that turns tools down (`toolsUnsupported`) is
  asked again with the actions described in the prompt (`actionInstructions`),
  to be written as a fenced ```` ```actions ```` block (`splitActions`), and
  is remembered until the app closes (`toolsRefused`). Settings → Model
  ("Doing things for you") can choose either way.
- **Long work** (`isLong`: a summary, a draft, proofreading, a rehearsal)
  begins when the reply is over. Reading the whole book and remembering are
  only offered when the model calls for them (`isOffer`).
- **The actions**: `add_entry`, `update_entry` (summary, names to add,
  details), `link` (entries or chapters), `add_note`, `open_chapter` (by
  title or number), `add_ideas` (cards on the ideas board), `proofread`
  (chapter or selection), `read_through`
  (a chapter, the open one by default, and what to look for), `summarize` (a
  chapter), `draft_scene`, `rehearse`, `read_book`. Plain requests add a few that models aren't offered. Unknown or empty
  ones are dropped; kind words are mapped ("place" is a location).
- **The card** ([ActionsCard.tsx](../../src/features/ai/ActionsCard.tsx)):
  says exactly what was done ("Add character “Wren”"), or why it couldn't be
  ("There's no “Nobody” in the codex"; `planAction`). What's only offered, such
  as keeping a summary as the synopsis, has Do it / Skip.
- **Undo** ([runActions.ts](../../src/features/ai/runActions.ts)): what's
  done together (`doItems`) runs in one tick, so it's one undo step (Edit →
  Undo works too). The card's Undo stays while that step is still the latest.

## Memory

Off by default (Settings → Companion → Memory, pref `companionMemory`).
Privacy decides the design: people say things to a companion they wouldn't
want greeting them later, so forgetting is the safe failure, and bringing a
past conversation up unasked is the one to avoid
([features/memory/](../../src/features/memory/)).

- **Two places** ([memory.ts](../../src/features/memory/memory.ts)): **this
  book**, in `Project.memories` (project.json, so it moves and is encrypted
  with the book), and **you**, in localStorage `inkwell:memory`
  ([memoryStore.ts](../../src/features/memory/memoryStore.ts)), on this
  computer only. One line each (`MEMORY_MAX_CHARS`, 300), at most
  `MEMORY_LIMIT` (50) per place, the same thing never twice.
- **Only with an OK.** While memory is on, the chat offers a `remember`
  action (`{text, about: 'book' | 'you'}`, the text block or the native tool,
  `chatTools(true)`), told to use it only when asked or for a lasting
  preference. It shows as a card like the other actions; when
  it's the model's idea, nothing is kept until you say so (`isOffer`). "Remember
  that…" as a message of its own is kept at once. With memory off the action isn't offered, and one a
  model sends anyway is dropped (`runActions` checks again). Settings can add
  memories too.
- **Used, not recited.** `memoryContext` adds what's remembered to the chat's
  system prompt only (not asides, read-throughs or wrap-ups), with the
  instruction never to list, quote or raise it unasked.
- **Seen and forgotten** (`MemorySettings`): both lists, each line to change
  or forget, and Forget everything (asks first). With memory off, anything
  still stored stays listed (unused) until it's forgotten. Memory changes
  aren't undo steps, and `keepLive` keeps them out of undo, so a forgotten
  memory never comes back with Ctrl+Z; an action card's Undo leaves a
  remembered line Done. Backups and tagged versions leave memories out
  (`toBackup`), and restoring one keeps today's (`fromBackup`).
- **Keeping a book's conversation** ([keptChat.ts](../../src/features/memory/keptChat.ts)),
  opt-in per book (`Project.keepChat`): the panel's turns go to `chat.json`
  in the book's folder (sealed if it's encrypted; the latest `KEPT_TURNS`,
  200, minus errors, and the one with the note), a second after a reply finishes and on close, and come
  back when the book opens. Leaving the book empties the panel, so one book's
  talk never shows in another; Save as… moves it to the new folder. Turning it off (asks first) deletes the file;
  starting a new conversation empties it.

## Read-through notes

Ask ("read chapter 4 and leave notes", Story → Check → Read-through notes, or the
command palette) and the companion reads the chapter like a first reader,
leaving notes in its margin as comments with her as the author
([features/readThrough/](../../src/features/readThrough/)).

- **In parts**: paragraphs go in requests of up to `READ_BATCH_CHARS`
  (6000), with the chapter's title, synopsis and cast (who appears, with
  their summary's first sentence) and anything the writer asked her to look
  for. `readThroughMessages` opens with her own `companionPrompt`, so the
  notes are in her voice. It asks for at most `NOTES_PER_BATCH` (3) per part,
  fewer rather than filler, and nothing on spelling or grammar.
- **Placing**: like proofreading, she quotes a few words from a numbered
  paragraph (`{p, quote, note}`, `parseNotes`) and `locateQuote` finds them.
  A paragraph edited while she read, or words not found, means that note is
  left out and counted, never guessed. Each part's notes are added in one
  transaction (`addComments`).
- **The summary** (`ReadThroughPanel`, in her panel): reading part n of m
  (Stop), then how many notes she left, and **Remove**, which takes away
  just this read-through's notes in one step (Ctrl+Z brings them back).
  Opening another chapter stops a run.
- The chapter is opened first if it isn't (`editorFor`), so the chat action
  can name any chapter.

## Reading the whole book

"Read the whole book" (or "check my novel for plot holes", "find dropped
threads") looks for contradictions, dropped threads and plot holes across
chapters, and for text that goes against a codex card
([features/bookRead/](../../src/features/bookRead/)). It runs beside the
conversation, with its progress and **Stop** in the companion's panel, and says
in the chat when it's done.

- **Reading** (`noteMessages`): a book is longer than a model can take in, so
  each chapter is read in pieces. Facts, events, and questions raised and
  settled are noted, each with the words it rests on. Words that aren't in the
  text are left off.
- **Against the cards** (`clashMessages`): each piece is then set beside the
  cards that come up in it, as they stand there. It's a request of its own
  because small models taking notes at the same time pass over it.
- **Comparing** (`noteGroups`, `groupPairs`): the notes, not the prose, are put
  in groups that fit the model's window, and every group is set beside every
  other. On a small window a long book keeps only each chapter's main notes, and
  the companion says so. Notes have ids ("3a"), so a reply points at notes
  rather than quoting from memory.
- **Threads**: questions raised before the last chapter (or tenth of the book)
  are followed through every group; the companion then picks the ones a reader
  would miss from those nobody took up.
- **Checking** (`checkMessages`): each contradiction, clash and hole is put to
  the model once more with the passages themselves, and dropped if it doesn't
  hold. An explanation only counts if a passage gives it: asked whether things
  "could have changed", a model excuses every mistake there is.
  Dropped threads aren't checked again: there's no passage to look at.
- **What it found** (`FindingsCard`): each with the passages it's about (a click
  shows them in the chapter). **Note it** leaves it in the margin as a comment,
  **Ask** puts it in the message box, and **Set aside** keeps it out of later
  reads too. "What did you find?" shows them again.
- **Kept in the book** (`Project.bookRead`): the notes, with a fingerprint of
  the text they came from, and the finds. The next read only reads chapters that
  are new or changed; "from scratch" reads them all. A stopped one goes on from
  the chapters it had read. None of it is an undo step.

## Session wrap-up

Opt-in (Settings → Companion → Session wrap-up, off by default): when you
leave a chapter you changed today, the companion sums up the changes in two
lines in her panel, which you can keep as a note on the story map
([features/wrapUp/](../../src/features/wrapUp/)).

- **Today's starting point**: when a chapter opens in the writing view, its
  text is remembered for the day (`wrapUpStore`, in memory only, never
  saved). Leaving it (another chapter, or another view) compares the text
  now with that (`chapterChanges`: unchanged paragraphs drop out, the rest
  are paired in reading order, and a word diff counts what changed).
- **Only when it's worth it**: under `WRAP_UP_MIN_WORDS` (40) changed words,
  nothing is asked. Once summed up, the starting point moves to now, so the
  next wrap-up covers only what changed after it; if the model can't be
  reached, it stays put, so nothing is missed.
- **Asked for**: "Sum up today" in the chat does it for the open chapter at
  once (`sumUpToday`), whether or not the setting is on.
- **What's sent** (`wrapUpMessages`): her `companionPrompt`, the chapter's
  title and the changed paragraphs (new, cut, was/now), up to
  `WRAP_UP_MAX_CHARS` (6000). Never past conversations, never the rest of the
  chapter.
- **The reply** (`parseWrapUp`): two lines, with list markers, quotes and
  headings stripped. **Keep as a note** adds "Title, date" and the two lines
  as a note (`wrapUpNote`); × puts it away.

## Name helper

Names that fit a culture or place ([features/names/](../../src/features/names/)):
Story → World → Name helper, the palette, or "Names that fit here…" on a place's or
faction's card (which fills in what they should fit).

- **The request** (`nameMessages`): what the name is for (person, place,
  thing, group), what it should fit, how it should sound, plus up to 40 of
  the story's own names for style. If "fits" names a codex entry, its
  summary goes too (`entryFor`). It asks for 8 at a time.
- **The reply** (`parseNames`): `[{name, note}]`, or plain strings. Repeats
  are dropped, and so are names already in the story or already shown;
  **More** asks again, telling the model what not to repeat.
- **Keeping them**: tick names and **Put them on the ideas board** (as her
  ideas: the name, then its note), or **+ Codex** to make one an entry
  straight away (a character for a person, a location for a place, and so
  on; its card is pinned).

## Companions

Lunaris is the flagship and the default, but the window holds a **companion**,
which is data (`Companion` in `companion.ts`): name, tagline, greeting,
personality, sample lines, look (`lunaris` picture, `initial`, or `none`) and
color. Two ship with Inkwell: **Lunaris** and **Assistant** (Minimal: plain,
no character, no portrait). Writers can copy one or start fresh and write their
own in Settings → Companion; "Hear them" asks the model for a greeting in that
voice (`previewVoice`). Companions are saved per machine (`inkwell:companions`).

- **Personality shapes tone, never facts.** `companionPrompt` puts the
  writer's text first and the fixed `CRAFT_RULES` last, so they win: stay
  consistent with the story notes, match the writer's voice, prose only when
  asked. Personality and sample lines are capped at 1,500 characters
  (`PERSONALITY_MAX`) to leave small local models room for the story.
- Stock companions can't be edited; "Make your own" copies one. A renamed copy
  whose text still says "Lunaris" gets a one-click fix (`staleStockName`,
  `renameInText`).
- Saved companions are read defensively (`readCompanions`): lengths capped,
  colors limited to hex or `var(--token)`, stock ids can't be overridden.

**Lunaris's look** is her character's: a Miqo'te with long brown hair, cat
ears, red eyes, tan skin and clan marks. `LunarisHead` is her face from the title art
(`src/assets/brand/lunaris-face.webp`, 256px with a clear background), the
same in every skin. It's one picture for every mood; the frame around it shows
the mood instead (`lunaris.css`: it pulses while she thinks, glows while she
talks, turns the warning color when she's concerned).

**Avatar**: the AI layer only calls `setMood`. `CompanionPortrait` takes a
companion and a mood and draws them (live in the header, as a still beside each
message). To add a picture per mood, or Live2D, add a renderer behind the same props;
nothing in `ai/` changes, and old conversations pick up the new faces because
messages store moods, not pictures.

### Small Lunaris

**Settings → Companion → Small Lunaris** (off by default, only for companions
who look like her) has her sitting somewhere in the window in her pajamas, in
pixels, with her feet dangling (`features/smallLunaris`).

- **What she does** is worked out in `look.ts` from the time and what's
  happened, apart from drawing it: she sways, blinks and kicks now and then,
  is pleased at the end of a paragraph, hums while the companion thinks, dozes
  after two minutes of nothing and wakes when the writer's back. Reaching the
  day's word goal gets starry eyes. Clicks in a row go from happy to a pout.
- **Where**: on the line above the word count, which gets as tall as her legs,
  until she's dragged somewhere (`place.ts`: kept from the nearer side and the
  bottom). Put back down on that line, she's home again. Right-click her for
  paw socks, bare feet, or either by the day. Only her body takes clicks, and
  petting her leaves the cursor in the chapter. Focus mode hides her.
- **Size**: each of her dots is a whole number of screen pixels (`dotOf`), 1.34
  px or as near as that gets, or she'd be blurry with Windows scaling.
- **Quiet**: a new picture is drawn only when something changed, and nothing
  runs while she's asleep or the window's hidden. When the system asks for less
  motion, only her face changes (unless "animate anyway" is on).
- **Her pictures**: `python scripts/lunaris/pajamas.py` cuts the drawings in
  `art/Lunaris Pixel` (not in the repo) into `lunaris-socks.webp`,
  `lunaris-bare.webp` and `lunaris-faces.webp`. Tail, legs, body and heads are
  below each other in one picture. The method and two of the scripts are
  Nocturne's.

### Live Lunaris (Vis Anima, a test)

Vis Anima is our own 2D puppet runtime (a separate project; see its
`docs/embedding.md`). Turning on **Settings → Companion → Live Lunaris (test)**
(the `liveCompanion` pref, off by default) draws Lunaris with her rigged model
instead of her picture, when the active companion wears her look:

- **The stage** (`lunaris/live/LiveStage.tsx`) sits under the companion
  window's header and holds the one `<vis-anima>` element. It's loaded with
  `React.lazy`, so the player costs nothing while the test is off. It passes
  the avatarStore mood straight through as the element's `mood` (Vis Anima
  understands all eight; `talking` with no audio makes her mouth babble at a
  speaking pace), and adds one thing of its own: while the writer types in
  the message box and she's idle, she's `listening`, with her eyes on the box
  (`lookAt`).
- **Stills** (`LivePortrait.tsx`): the header and the stamps beside messages
  ask the stage's element for `portrait(mood)` (made once per mood and cached
  by the player). Until the model is on screen, or when it isn't (the window
  hidden, the model failed), her picture stands in.
- **Failure**: no WebGL2, or a model that won't load, shows one muted line on
  the stage and keeps her picture everywhere.
- **WebGL contexts are scarce**: a page gets only so many, and past that the
  browser drops the oldest. The player draws stills with one shared offscreen
  context that doesn't come back once lost, so anything that opens a context
  just to test for support (`canDrawLive`, the system-info check) asks once
  and releases it at once.
- **Files**: the player and its React wrapper are installed from
  `vendor/vis-anima/*.tgz` (made in Vis Anima with `npm run pack:private`; to
  update, copy new ones in and `npm install` them). Her model is
  `public/companion/lunaris.anima`, saved from Vis Anima Studio.

Not done yet: cues in her replies (`avatar.reply()` and `cueInstructions()`,
for faces mid-sentence), a size or hide control for the stage, and the peek
tab (it keeps her picture).

## The companion window

- **Header**: portrait with a presence ring in the companion's color (it
  breathes while thinking, lights while answering), name, and a status line in
  plain words ("Reading “Ashfall”", "Thinking…", "Can't reach your
  model"). Right-click the portrait for Companion or Model settings. There is
  no gear: settings live in Settings, and problems surface as messages.
- **Seeing**: one quiet line, "Seeing Ashfall + 2 more" (hover for the list),
  built with the same context engine as a real request. It glints when a reply
  used story notes.
- **New names**: while writing, a row under Seeing lists names in the chapter
  that aren't in the codex yet ([SpottedNames.tsx](../../src/features/ai/SpottedNames.tsx)).
  Click one to add it as a character, place and so on (the likely kind first)
  or mark it **Not a name** (kept in `Project.notNames`, so it never comes up
  again). The first three show; "+n more" shows the rest. No model call: it's
  a local heuristic, `findNewNames` ([lib/text/names.ts](../../src/lib/text/names.ts)):
  - runs of capitalised words, joined by "of" / "the" ("Order of the Ash"),
    with possessives and a leading "The" dropped;
  - a word capitalised only because it opens a sentence (or a line, or a
    quotation) must recur; common openers, pronouns, days, months and
    contractions never count;
  - a name the codex covers whole or in part is skipped ("Voss" for
    "Captain Voss", "Mira Ashby" when "Mira" exists);
  - a title ("Captain") or a speech verb after it says person, a word like
    "to" or "in" before it says place.
- **Asides** ([asides.ts](../../src/features/ai/asides.ts), `AsideLine` in
  AiPanel): while you write, after 20 seconds without typing, the companion may
  say one short line under "Seeing", with a × to dismiss it. `noticeAsides`
  works out what's worth saying, locally and with no model call, only from the
  writing (never from earlier conversations or memories; see [Memory](#memory)):
  - a chapter reaching its word target, or today's word goal being met (only
    when crossed during this visit, so opening a finished chapter says nothing);
  - every 500 words written in a sitting (since the project was opened:
    `sessionWords` from the stats store), which needs no goals set up;
  - a recurring character (in two chapters or more) who hasn't come up for
    three chapters before this one (and isn't written into a later one).
  - a plot thread that ran earlier but hasn't for three chapters, and isn't
    tagged on this chapter or a later one (`quietThreads`).
  Each kind speaks once per visit to a chapter (the line is keyed by chapter),
  at most three times while the app is open, and never while the companion is
  answering. Settings → Companion → Asides turns them all off, or one kind at
  a time (prefs `asides`, `asidesOff`).
  The sample story has chapter targets (the first just past what's written)
  and a daily goal, so a sentence or two shows an aside off.
  - **Reply** moves the aside into the conversation as the companion's own
    message (`addAside`: an `aside` turn with `suggestions`), shows follow-ups
    fitted to it as chips ("Where could Voss come back in?"), and puts the
    cursor in the message box. Follow-ups show while it's the latest turn.
  - Many chat templates (local models especially) need a conversation to open
    with the writer and alternate turns, and an aside can open one or follow a
    reply. `alternate` ([history.ts](../../src/features/ai/history.ts)) joins
    turns in a row from the same side and puts a `*keeps writing*` stage
    direction before a conversation the companion opened.
- **Codex names in replies** ([references.ts](../../src/features/ai/references.ts)):
  entries (by name or alias) and chapter titles that a reply mentions get a
  quiet underline in their kind's color; hover for the summary or synopsis,
  click to show the card on the canvas (and open an entry in the inspector).
  Longest names win ("Captain Voss" over "Voss"), matching is whole words,
  a capitalised name only counts capitalised (an entry called "Rain" isn't
  "the rain stopped"; an alias written in lower case matches either way), and
  names under three letters are left alone. Draft cards stay
  plain: that text is meant for the chapter. Asides use the same rendering.
- **Bubbles**: yours on the right, theirs on the left with their name tag
  (the sender chip: each skin styles `.ai-sender`, Selene engraves it,
  Hexshield gives it an LED) and their face once per run. `*Mannerisms*`
  read as italic stage directions. While a reply streams, a soft light runs
  along its edge.
- **Drafts**: prose replies (Rephrase, Continue) are cards set in the
  manuscript face with **Use in chapter** (replaces the selection, or goes in
  at the cursor) and **Copy**.
- **Composer**: with text selected, a chip quotes it and offers Rephrase,
  Continue, Critique and Proofread. Empty conversations open with the
  companion's greeting and a few starters.
- **No model yet** ([modelReady.ts](../../src/features/ai/setup/modelReady.ts),
  [ConnectOffer.tsx](../../src/features/ai/setup/ConnectOffer.tsx)): starters
  show only once there's a model to answer them. Without one the companion
  says what's missing (never connected, its server is off, no models there,
  a cloud key) with one step to fix it, and Help, which needs no model. If
  another server on this computer has exactly one chat model, **Use it**
  connects it. An empty chat looks again every 8 seconds and when you come
  back to the window. Only local servers are asked: a cloud service is never
  contacted for this, and counts as ready once it has a key.
