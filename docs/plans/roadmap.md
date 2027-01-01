# Inkwell roadmap

Drawn up 2026-11-30 from four rounds of brainstorming. Done so far: the canvas
pass (images, quick create, filter and Find, notes, regions, tidy, WASD), the
companion pass (name spotting, asides and replies, codex chips, skin tokens,
per-skin reds), undo and redo, and a code review.

Phases run roughly in order; within a phase, the list is the suggested order.
Each phase ends usable: nothing half-built waits on a later phase.

## How we build

- **Quiet and opt-in.** New behavior that talks or decorates is off by
  default or subtle; nothing loud.
- **The writer stays in charge.** The companion acts only when asked; every
  change she proposes is shown first, confirmed, and undoable. She keeps the
  personality the writer set (she speaks as a character only in a rehearsal,
  Phase 7).
- **Ask her, don't hunt for a button.** What the companion can do is asked for
  in the chat, typed or dictated. Buttons are for features of the app itself
  (the thesaurus, the plot grid, languages).
- **Local first.** Features that work without a model come first; model
  features say what they send.
- **No native chrome; tokens for every look**, so every skin and a future skin
  editor get each feature for free.

---

## Priority #1 · First impressions (added 2026-12-03)

The welcome screen and the update notice are the first things a writer sees,
and both look bland next to the rest of the app. Both already work (see
Phase 6); this is a redesign of their look, bringing back the mascot from
Inkwell 1.

**Welcome screen: first pass done 2026-12-19** (see
guides/project-and-storage.md): Lunaris hosts it (her Vis Anima model with
the Live Lunaris test on, her chibi art otherwise), greets in a bubble, offers
updates there, and walks a first-time writer through a look, a model and a
first story. **Update notice: done 2026-12-20** (see guides/desktop-shell.md):
inside a project she brings it up in her voice with the version and the
notes' highlights; a livelier download; the What's new dialog with her chibi
and formatted notes. Recoloring, settled: the wordmark is drawn in each
skin's text color and the cards are tokens only, while Lunaris's art keeps
her own colors on every skin (Selene adds a halo behind text over the moon).
Still to do: her expressions once her rig has them.

- **The mascot**: the chibi Lunaris holding a book over her head (Inkwell 1's
  splash art), the script "Inkwell" wordmark, and the portrait icon (Inkwell
  1's favicon). Saved in `src/assets/brand/`. Use them on the welcome
  screen, in the update notice and its What's new dialog, and consider the
  portrait for the app and installer icons.
- **Welcome screen**: a real first impression in every skin. The mascot and
  wordmark as the hero, the project library as cards (title, word and chapter
  counts, last opened), clear New / Open / Import actions, and the skin's
  background behind it. Tokens only, so it fits every skin.
- **Update notice**: from a plain card to something with character: the
  mascot (Lunaris holding up the new version), the version and a short "what's
  new" right in the card, a progress state that feels alive while it
  downloads, and a matching What's new dialog. Still quiet: it offers, never
  installs on its own, and Later stays one click.
- **Details to settle when we start**: how the mascot sits on light skins
  (Parchment, Solaris) versus dark ones, whether the wordmark gets recolored
  per skin, and reduced-motion behavior for any entrance animation.

---

## Phase 1 · Know your story at a glance (Wednesday)

### 1. The entry dossier, and floating cards

**Done 2026-12-02.**

The inspector is still a plain form: a big initial, stacked inputs, a lot of
empty glass (and on Selene the moon smears through it). Rebuild it as a
dossier, as one card component with two layouts: the full inspector and a
compact floating card.

- **Header**: the face (kind's shape, picture or initial; initials skip titles,
  "Captain Voss" → V) beside the name in the display face, the kind as a chip,
  aliases as quiet tags. Click the name to rename in place.
- **Summary** first, in the manuscript face.
- **Details** as label/value rows, with one-click suggestions per kind
  (character: role, goal, fear, voice; place: climate, who rules it…).
- **Where they appear**: each chapter, mention counts, the first line they
  appear in; click to open the chapter at that line (from `findAppearances`).
- **Links**: the other card's face and name, the label, linked notes; "Link
  to…" with search.
- **Footer**: the companion pin and Delete. **Glass**: a more solid page glass
  so the moon doesn't smear behind text.
- **Floating cards**: pop out from the inspector, a canvas card's menu, or a
  name in the prose. Drag, resize, snap to edges; several at once; they stay
  open across canvas, writing, outline and timeline; collapse to a
  face-and-name tab; remembered per project; hidden in focus mode.
- **Ask about this card**: asks the companion "What do we know about Voss?"
  with the card attached.
- Decide: a slim chapter inspector on the canvas (synopsis, status, target,
  mood, cast).

### 2. Names in the prose

**Done 2026-12-02** (codex names in the spellchecker were already there).

- Codex names and aliases marked in the editor (whole words; a capitalised
  name only counts capitalised).
- **Hover** (short pause): a read-only preview by the word. **Ctrl+click**:
  pin it as a floating card (a plain click only places the cursor).
- **Visibility setting**: off, on hover (default), or always faintly
  underlined in the kind's color.
- **Cast strip**: faces of who appears in this chapter along its top; click to
  pin their card.
- **Name autocomplete** ("Vo" → "Voss", Tab accepts; can be turned off).
- **Add to codex from a selection** (right-click, "Add as character…").
- **Codex names never flagged as misspelled** (check first; may be partly
  there).

### 3. Bringing a book in, with a themed file browser

**Done 2026-12-02** (see guides/import.md). **2026-12-20**: the browser now serves New project, Open, Save as… and exports too (folders with projects marked, New folder, saving with a question before replacing); the OS dialog is only its fallback.

- **Manuscript import**: .docx, .md, .txt, split into chapters on headings;
  name spotting then suggests codex entries.
- **Themed file browser** (design in [file-browser.md](file-browser.md)): the
  first place it's needed is choosing a file to import, so it's built here and
  then replaces New project, Open and Save as… too. Breadcrumbs, quick places
  (Documents, Desktop, the Inkwell folder), files filtered by type, project
  folders shown by title, a preview of the chosen file (word count, chapters
  found). It should feel premium: the skin's glass, fonts and motion, no OS
  dialog in sight. Keep "Browse with system dialog…" as a fallback.

### 4. Holding up

**Done 2026-12-02**: the scale check (dev/scale.test.ts) and caching, rolling backups with File → Restore a backup…, and the series data note (plans/series.md).

- **Scale check**: a 100k-word, 40-chapter, 150-entry project; fix whatever
  stutters (likely: cache appearances per chapter).
- **Backups**: a rolling copy of the project folder (last N), and a clear
  recovery path when saving fails.
- **Series-ready data**: before the codex grows more, shape the data so
  several books can share one codex later (see Phase 5); a design note, not a
  feature yet.

### 5. Polish

**Done 2026-12-02**: the moon veil under frosted glass; Selene's outline,
timeline and stats (moon-phase status dots, moonlit progress threads, stars on
timeline lanes, moonlight pillars in the chart); `EmptyState` on the canvas,
binder, outline, timeline, writing view and stats chart.

- Moon glow under frosted panels (tune the frost or the glow under text).
- A Selene pass on outline, timeline and stats (tokens, then signatures).
- Empty states: an invitation and one action, in the skin's voice.

---

## Phase 2 · A companion who can help with the work

### Doing things, on request

**Chat that does things: done 2026-12-02**: native tool calling for cloud
services, a fenced text block for local models, one card for both (see the
AI guide, setting in Settings → Model). Its action list
(`chatActions.ts`) is what the command palette should share.

**Name helper: done 2026-12-02** (see the AI guide): names land on the
ideas board, or straight in the codex.

**Ideas board: done 2026-12-02** (see guides/canvas-and-writing.md): its
own canvas and data, her ideas arrive through the chat's `add_ideas`.
Grouping is by tint for now; regions on the board can come later if wanted.

**Read-through notes: done 2026-12-02** (see the AI guide): her notes are
margin comments, from the Story menu, the palette or the chat.

**Prose comments: done 2026-12-02**, as marks in the chapter itself (see
guides/canvas-and-writing.md, "Comments"). The companion's read-through notes
can use `addCommentAt` with her id as the author.

**Command palette: done 2026-12-02**, built from the menus rather than from
the companion's actions: those take names and arguments ("link Voss and
Mira") that suit the chat better than a list. Both reach the same stores.

**Edits from the chat and their diff: done 2026-12-02** (see
guides/lunaris-and-ai.md, "Edits from the chat"). Edits spanning paragraphs
aren't proposed yet; a whole-passage rewrite with a side-by-side diff can
come with the command palette work if it's wanted.

- **Edits from the chat** ("fix the spelling in this section", "tighten this
  paragraph"): proposed edits, never a pasted rewrite. Built on proofreading's
  pieces (`{ quote, replacement, note }`, `locateQuote` anchoring, Accept /
  Dismiss / Accept all; unmatched edits listed, never guessed).
- **A diff view** for bigger edits: deletions struck, additions marked,
  accept or reject each.
- **Chat that does things** ("add Wren as a character", "link Voss and Mira",
  "proofread chapter 2"): tool calling where the model supports it (OpenAI-
  compatible and Anthropic), the same actions as a JSON format otherwise.
  Every action shows as a card (Confirm / Cancel) and can be undone. Narrow at
  first: the selection or open chapter, codex entries, links, notes, ideas.
- **Command palette** (Ctrl+Shift+P): every action by name. Shares one action
  list with the companion's actions, so both grow together.

### Thinking together

- **Prose comments**: margin notes on a passage, separate from canvas notes.
- **Read-through notes**: "read chapter 4 and leave notes" puts her notes on
  passages as comments.
- **Ideas board**: a second canvas page on the rail, so brainstorming never
  clutters the story map. Her ideas land as note cards; keep, link, group or
  bin them; **promote** one to a codex entry or a note on the main canvas.
- **Name helper**: names that fit a culture or place, onto the ideas board.
- **Session wrap-up** (opt-in): leaving a chapter after writing gives a
  two-line summary of today's changes, kept as a note if you like. Only
  today's writing, never past conversations.
- **Companion and notes**: optionally give her the canvas notes linked to what
  you're writing.
- **Memory** (opt-in, done 2026-12-20): she remembers what you ask her to,
  about the book (in its folder) or about you (this computer), each confirmed
  as a card; used quietly, never recited or raised unasked; every memory
  listed in Settings to change or forget. A book's conversation can be kept
  between sessions, per book.

### Trust and setup

- **What she sees**: before anything goes to a cloud model, exactly what is
  sent; plus a "local models only" switch that blocks cloud calls.
- **Model setup help**: detect memory and graphics card and suggest models that
  will run well; one-click LM Studio / Ollama connection; "Test connection"
  that explains problems plainly.
- **Context awareness**: how much of the model's window a request uses;
  trim gracefully on small models.

---

## Phase 3 · Writing and revising

### Structure

- **Scenes inside chapters**: a scene break makes a scene a unit with a
  one-line summary; outline, timeline and cast strip work per scene.
- **Plot threads**: tag scenes or chapters with a thread; a thread view shows
  each as a line through the book; an aside notices when one goes quiet.
- **Structure templates** (hidden unless turned on): three-act, a beat sheet,
  the hero's journey beside the outline; the companion can suggest which
  chapter hits which beat.
- **Pacing view**: chapter lengths and who appears where, in Stats.

### Revision

- **Revision passes** beyond draft / revising / done, customizable, each with a
  checklist; the companion can suggest passes and items.
- **What changed since last session** (snapshot compare).
- **Word watch** (off by default): overused words, adverbs, repeated openings;
  a customizable list the companion can help build from your prose.
- **Reading mode**: the whole manuscript as one read-only page, with comments
  and a jump to fix.
- **Dialogue by character**: every line one character speaks, to check their
  voice.

### The page

- **Typography**: smart quotes, em dashes from `--`, ellipses, all switchable.
- **House style per project**: UK / US spelling, Oxford comma, preferred
  spellings; proofreading and word watch follow it.
- **Footnotes and endnotes.**
- **Split view**: two chapters side by side, or a chapter and its notes.
- **Chapter tabs** in the writing view.
- **Chapter overview bar** (optional): scene breaks, comments, issues, search
  hits and a chosen character's appearances beside the page; click to jump.
- **Back and forward** (Alt+←/→) through chapters, cards and canvas spots.
- **Dictation**: check Windows' voice typing (Win+H) works in the editor;
  build our own (local Whisper) only if writers ask.

### Comfort and access

- **Reading comfort**: interface and page text size and spacing, a
  dyslexia-friendly font option, a high-contrast skin.
- **Screen readers and keyboard-only use**: labels and focus order across the
  canvas and panels.

---

## Phase 4 · Deeper codex, richer canvas

### Codex

- **Renaming that follows through** into the prose, previewed chapter by
  chapter (reuses `renameInText`).
- **Custom kinds** ("Spell", "Ship", "Creature") with color, face shape and
  suggested fields.
- **Facts that change over the story** ("as of chapter 5"); the card shows
  what's true at the chapter you're in.
- **Family trees and org charts** as a layout of family or faction links.

### Canvas

- **Relationship kinds** (family, rival, ally, romance, custom) in different
  line styles, filterable.
- **Saved views**: a named camera position plus filter.
- **Map mode**: an image as a region's background.

### Research

- **Research shelf**: quotes, images and links, attached to entries or
  chapters; beside the codex, not in it.

---

## Phase 5 · Projects, sharing and making it yours

- **Series support**: several books sharing one codex (data shaped for it in
  Phase 1).
- **Import from Scrivener**: binder, notes and keywords (through the same
  importer and file browser as Phase 1).
- **Markdown folder sync** (optional): chapters mirrored as files for other
  editors or version control.
- **Beta readers**: a read-only export; their .docx comments come back as prose
  comments.
- **Series bible export**: the codex as a PDF or e-book appendix.
- **Version tags**: named project-wide snapshots ("First draft complete").
- **Export presets**: standard submission format, e-book, print proof.
- **Other languages**: spellcheck dictionaries beyond English; translated
  menus later.
- **Project encryption** (opt-in).
- **Skin editor**: tweak a skin's colors, fonts and companion bubbles and save
  your own, previewed live (cheap thanks to tokens).

---

## Phase 6 · Shipping and first run (last)

**Done so far (2026-12-03)**: crash reports (see guides/desktop-shell.md),
the welcome screen with the project library (see guides/project-and-storage.md),
and five more skins: Hardlight, Ink & Void, Astrolabe, Solaris (Selene's
daytime counterpart) and Neon Rain (a city at night in the rain); see
guides/ui-and-theming.md. Installers and updates: a per-user NSIS installer,
update checks against GitHub Releases (offered, installed on request) and a
release workflow; installers are unsigned until there's a certificate (see
guides/desktop-shell.md).

- **Installers and updates**: signed Windows installers, an in-app update
  check; macOS and Linux later.
- **Crash reports** (opt-in, local first): saved to a file you choose to send.
- **Welcome screen and project library** (design in
  [file-browser.md](file-browser.md)): recent projects with word and chapter
  counts, reopen the last one where you left off (needs Tauri's
  persisted-scope plugin): built; its look is being redone under
  Priority #1.
- **Plugins**: moved to the end of Phase 7.
- **More skins** (Hardlight, Ink & Void, Astrolabe, Solaris, Neon Rain): done.

## Phase 7 · What other writing apps have (added 2026-12-26)

From a comparison with eleven writing apps (Scrivener, Atticus, Vellum,
Dabble, LivingWriter, Novelcrafter, Sudowrite, Plottr, Campfire,
ProWritingAid, Ulysses), and what we chose to take from it. Groups run in
suggested order; each can be a release.

### While you write (small, first)

- **Read aloud** (done): hear the chapter or a selection, the words marked as they're
  spoken. Only voices that run on the computer, so no prose leaves it; check
  what WebView2 and Linux's webview offer first.
- **Cuttings** (done): a drawer for passages you cut but can't bear to lose. Send a
  selection there; each remembers its chapter; put it back anywhere.
- **Offline thesaurus** (done): right-click a word for synonyms grouped by meaning.
  Data: Open English WordNet (CC BY 4.0, so it needs a credit; about 10 MB
  zipped before trimming). It works without a model. **Ask the companion**
  picks from that list for the sentence, the character speaking and the house
  style, and says why.
- **Saved prompts** (done): the writer's own requests, with a name and what they work
  on (selection, chapter). Called by name in the chat or from the palette; no
  new buttons.
- **Sentence rhythm** (done): sentence lengths beside the page, so a run of
  same-length sentences shows. A kind of word watch, off by default. It shows
  a pattern and never gives a score.

### Shape of the book

- **Parts** (done): chapters grouped under parts or acts, in the binder, outline and
  exports. Do this before the plot grid and print, which both show them.
- **Point of view** (done): whose eyes a chapter or scene is seen through (the cards
  only show who appears). One optional field; shown on cards, the outline and
  the plot grid, and given to the companion.
- **Plot grid** (done): a companion to the timeline. The timeline shows what is
  written, found from the prose, in story order; the grid is where you plan:
  chapters down, threads across, and a note in each cell. It shares the plot
  threads, so a tag made in one shows in the other.
- **Story structures** (done): more to choose from, and your own.
- **Synopsis builder** (done): chapter synopses and scene summaries gathered into a
  one-page synopsis, a longer one and a blurb. It gathers without a model;
  the companion can draft missing summaries and tighten the result, each
  shown before it's kept.

### Finished books

- **Print-ready PDF** (done): trim sizes, inside and outside margins, embedded fonts
  (Amazon KDP requires them; ours aren't), chapters starting on the right.
- **Book design** (done): a few well-made chapter styles with drop caps and
  scene-break ornaments, for print and e-book.
- **Front and back matter** (done): title, copyright, dedication, about the author;
  the cover and book details kept with the project.
- **A preview** (done), page by page: a print book as it lies open, an e-book on
  an e-reader or a phone.
- **Tracked changes from an editor** (done): a returned Word file's insertions
  and deletions as proposed edits, accepted or rejected like the companion's.

### The companion, further

- **Plain requests** (done; the rest of this group are asked for this way):
  "summarize this chapter", "draft this scene", "check the book for plot
  holes". Extends the chat actions there are, which end in a card to confirm.
  - A short list of clear phrases is recognised in Inkwell itself, only when
    the whole message is the request, so they work the same with any model.
    Anything looser is left to the model, as now.
  - A misread costs one Skip: nothing runs until the card is confirmed. A
    question about a feature ("should I summarize this?") is just chat.
  - Findable without buttons: "Help" or "What can you do?" lists everything
    with an example, and a few examples rotate through the message box's hint.
  - Help is always Inkwell's own answer: "help", "help!", "/help" or "?" as the
    whole message never goes to the model, so it's instant and works with no
    model set up. "Help me with this scene" is still a message to her.
- **Draft a scene from its summary** (done): a scene's summary, point of view and
  cast become a first draft to review, never put in unasked. Today she
  continues a passage by a paragraph or two.
- **Character rehearsals** (done; character interviews, brought back): talk with a
  character, or put two in a scene, voiced from their card and their own lines
  in the book (dialogue by character). Clearly a separate mode: the companion
  keeps her own personality. Afterwards she proposes changes to the card's
  voice and details, and edits to their dialogue, on the usual cards. Nothing
  said there counts as true in the book until the writer keeps it.
- **Whole-book read-through** (done): contradictions, dropped threads and plot holes
  across chapters, checked against the codex. Depends on the model; needs a
  summary per chapter first (shared with the synopsis builder).

### Worldbuilding

- **Languages** (done): sounds and syllable shapes make words that belong together; a
  dictionary fills from a list of common meanings (the thesaurus's data) and
  grows as you write; words in the prose show their meaning on hover. The name
  helper can draw on it. Grammar stays as notes.
- **Calendar, kept light** (done): name the months, their lengths and the weekdays,
  and story day 47 reads "12 Frostfall". With a birth day on a card, ages
  follow. Story days stay the stored number. No leap rules or moons.

### Later, each its own decision

- **Working across computers**: first make a project safe in a folder the
  writer already syncs (Google Drive, Dropbox, OneDrive, Syncthing): notice a
  newer copy on disk before saving, warn when it's open elsewhere, never
  overwrite silently. No accounts or servers of ours. Only then consider
  signing in to a writer's own Drive or Dropbox from Inkwell, which a phone
  would need.
- **Chromebooks and Android**: ChromeOS can install .deb files in its Linux
  environment, so try ours on an Intel or AMD Chromebook first (an ARM build
  if it works). An Android app is possible from the same code but needs a
  small-screen layout, touch and a new way to reach files, and follows cross-computer
  safety. Outside the Play Store, Google is bringing in developer
  verification (worldwide from 2027): free for up to 50 devices, $25 beyond.
- **More voices for reading aloud**: cloud or other third-party voices beside
  the computer's own, opt-in, behind the same send checks as cloud models since
  the prose leaves the computer; or better offline ones. Not a priority.
- **Sprint timer**: parked. Sprints are a real habit, but we found no figures
  on how many writers use them; if asked for, a plain timer in focus mode.
- **Several links between two cards** (done): sisters, rivals and classmates at once.
  The canvas shows the top one, "sisters +2", and **Links** on the toolbar fans
  the rest out around it. Any link or kind of link can have its own color.
- **A richer entry panel** (done): wide art across the top with a slice you
  choose, links folded by person as a list or tiles, and each opening into the
  two of them: every link fanned out, the chapters they share and the line
  where they meet. Rows and tiles can be dragged into your own order. Links are added in place, and a canvas line opens the same list.
  Each pair can have a note of its own. Pointing at a row lights its line on
  the canvas, lines that run together can each be picked, and cards can show
  their art.
- **Links that change over the story** (done): rivals until chapter 12, then
  allies. The canvas shows them at the chapter you're in, or any other.
- **The codex, back in reach** (done): v1 had a character vault and world
  notes; v2 had left the codex to the cards on the canvas. Now a panel lists
  everyone and everything, from any view. With it, from a pass over the whole
  app with a long book: chapter numbers in the list, a two-line chapter header,
  links that go around cards, shorter menus, a palette that opens on where you
  were, a one-line-each outline and a whole-book timeline. A click on a canvas
  card now only selects it; a double-click opens its details.
- **A companion that holds up** (done): replies are no longer cut off by a limit
  spent on thinking, and say so if the model does run out of room. She uses
  real tool calls with local models too, sees what came of them and goes on.
  What you ask for is done, with Undo; changes to your prose show in the
  chapter as a diff to accept, and "continue" only ever adds.
- **Four themes first** (done): setup shows Selene and Solaris, each beside
  its plain one (Midnight, Parchment), and an arrow slides out the rest.
- **Mistakes to find in the sample story** (done): ten, on purpose, to try a
  model on, with the answers on request. The read of the whole book now checks
  the cards by themselves and no longer excuses real contradictions.
- **A sample story worth exploring** (done): eight chapters instead of three,
  so the timeline, plot grid, outline, pacing and codex all have something to
  show, and one name for it everywhere.
- **A model first, then questions** (done): with no model to talk through, the
  empty chat says what's missing and helps connect one, instead of suggesting
  questions it can't answer.
- **Nothing too small to read** (done): no interface text below 11px, and
  Interface size at the top of Appearance and in the first setup.
- **Selene's sky without bands** (done): the faint glow of day, dusk and the
  moon fades smoothly instead of in wide flat steps, in the open sky and behind
  the side panels.
- **Codex cards with a face of their own** (done): a portrait for a character,
  a stamped view for a place, a framed object for an item, and below that the
  same calm card for everything, with details and research folded away. They
  open beside what you clicked, never over the companion, and resize from the
  sides too.
- **The rail in named groups** (done): Plan, Write and Finish for the views, and
  the left panel's own buttons apart from them, with names beside the icons
  unless you'd rather not.
- **Small Lunaris** (done): in her pajamas, on a little shelf, in paw socks or
  bare feet. She watches while you write, dozes when you're away, and is
  delighted at your word goal. Off by default.
- **More for small Lunaris to do** (done): she hugs her knees when clicked,
  kneels to keep her feet off what you're pointing at or typing in, takes her
  socks off and puts them on, lies down to sleep and stretches when she wakes.
- **Dim while typing** (done): everything but the page fades back: off by default. Focus
  mode without switching it on and off.
- **Text in the middle of the page** (done): it sat a little to the left, by the
  scrollbar's width, and out of line with the chapter's title.
- **A closer first canvas** (done): a new book's cards start in rows of five,
  not one long ribbon, so the map opens about twice as large. Books already
  arranged keep their places.
- **A longer memory for the chat** (done): she used to see the last six
  messages. Now the whole conversation goes along while it fits the model, and
  after that a note of what was decided, which you can read and correct.
- **Layout, easier to use** (done): it opens at the chapter you're in and stays
  open when you click another; readable on a laptop (one page when two are too
  small, zoom, settings that fold away). Also: a card's face and name stay
  visible while the slice of its art is chosen.
- **Layout** (done): a view of the finished book's own pages, for after the
  drafting. Pictures (any width up to the text's, or a full page, with a caption and a
  description) and new pages are added, dragged and changed there, for print and
  e-book, with the book's settings beside them. A map can go before chapter 1.
  In Write each is one quiet line.
- **A better sun for Solaris** (done): a turning ball with sunspots, a livelier edge
  and corona, and a fuller eclipse while the companion thinks. Drawn in code,
  calm behind the page, compared side by side with today's before it goes in.
- **The story's sky in reading mode**: Selene and Solaris show the sky of the
  chapter being read, from its date and time of day (the story calendar). Off
  by default, and only when reading: while writing, the sky always follows the
  real sun and moon where the writer is.
- **Plugins** (last of all): a way for separate add-ons to plug in: exporters,
  codex kinds, companion actions. Needs its own design first, above all what
  a plugin may read, change and send.
- **Pictures** (parked; a plugin, not part of Inkwell): portraits, places and
  covers into the image slots cards already have, from ComfyUI on the writer's
  own computer or a cloud service such as OpenRouter's image API. It would be
  a good first plugin to prove the design with.

Still passed on: live co-writing (it needs servers of ours).

---

## Separate track · The animated companion

Built as a separate project and brought into Inkwell when it's done; not
scheduled on this roadmap.

Our own runtime (rig model + WebGL renderer, moods driving its parameters),
then importers: Inochi2D first (open format, free Inochi Creator), then a
clean-room `.moc3` reader as a compatibility path (no Cubism code, SDK or
editor; untrusted-input parsing). Leaflit's AS Adventurer Creator source will
be added for cues. Until then: portrait touches (ear perk, blink, tail flick)
on the current portrait, and a drawn bust with expressions.

Also waiting: the companion's consistency check
(model-dependent: card details against the prose).

## Passed on

"Delight" flourishes (too loud). Character interviews, point of view, a story
calendar and a synopsis builder were on this list until 2026-12-26; they're
back, in Phase 7.
