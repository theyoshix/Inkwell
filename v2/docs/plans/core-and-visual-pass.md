# Next pass: core features and visual polish

Planned 2026-11-30 for the session after the usage reset (Wednesday). The
canvas pass, the companion pass, undo/redo and per-skin reds are done and
committed; portrait touches (ear perk, blink, tail flick) are paused.

## 1. Entry editor (the inspector) redesign

The inspector is still a plain form: a big initial, stacked inputs, a lot of
empty glass. On Selene the moon's glow shows through it as grey smudges. It's
the one place a writer goes to *know* a character or place, so it should read
like a dossier, not a settings panel.

Proposal:

- **Header**: the face (its kind's shape, the picture or initial) beside the
  name set in the display face, with the kind as a small chip and aliases as
  quiet tags under the name. Click the name to rename in place. Initials skip
  titles ("Captain Voss" → V).
- **Summary** as the first paragraph, written in the manuscript face (it's
  prose about the story, not a form field).
- **Details**: fields as label/value rows, with suggestions per kind
  (character: role, goal, fear, voice; place: climate, who rules it; item:
  owner, power…) offered as one-click adds, not forced.
- **Where they appear** (new, from `findAppearances`): each chapter they're in,
  with mention counts and the first line they appear in; click to open the
  chapter at that line. Uses data we already compute.
- **Links**: the other card's face and name, the label, and the notes linked
  to them; "Link to…" with search.
- **Footer**: the companion pin switch and Delete, out of the way.
- **Glass**: the inspector gets a more solid page glass so the moon doesn't
  smear behind text (the canvas behind it stays clear).

### Floating cards (pop out and pin)

Built with the redesign: one card component with two layouts, the full
inspector and a compact dossier. Themed panels over the app, not OS windows.

- **Pop out** from the inspector, a canvas card's menu, or a name in the prose
  (below). Drag by the header, resize from the corner, snap to screen edges.
- **Several at once**, cascading (Voss and Mira side by side while writing
  their scene).
- **They follow you**: pinned cards stay open across canvas, writing,
  outline and timeline.
- **Collapse to a tab**: a small face-and-name tab along the bottom edge;
  click to reopen.
- **Remembered per project**: which cards were pinned and where.
- **Compact dossier**: face, name, summary, details, where they appear; still
  editable.
- **Focus mode** hides them, so distraction-free stays distraction-free.
- **Ask about this card**: a button that asks the companion "What do we know
  about Voss?" with the card attached.

Chapters already have the writing view; notes and regions edit on the card.
Worth deciding: a slimmer chapter inspector on the canvas (synopsis, status,
target, mood, cast) so chapter details don't need the writing view.

## 2. Holes in the core

Most important first.

1. **Importing a manuscript.** There's export (several formats) but no way
   in: a writer with an existing draft (.docx, .md, .txt) can't bring it. Split
   into chapters on headings, then let name spotting suggest codex entries.
2. **Prose linked to the codex.** Names in the editor know nothing yet. Mark
   codex names and aliases in the prose (whole words; a capitalised name only
   counts capitalised, as in the companion's chips):
   - **hover** (after a short pause): a small read-only preview by the word
     (face, name, kind, summary), gone when you move away;
   - **Ctrl+click**: pin it as a floating card (a plain click just places the
     cursor, so writing never pops cards open);
   - **a setting** for how visible names are: off, on hover (default), or
     always underlined faintly in their kind's color.
   Alongside it, in the writing view:
   - **Cast strip**: the faces of who appears in this chapter, along its top
     (from `findAppearances`); click a face to pin their card.
   - **Name autocomplete**: type "Vo" and get "Voss"; Tab accepts. Keeps
     invented names consistent. Can be turned off.
   - **Add to codex from a selection**: select a name, right-click, "Add as
     character / place / ...". The manual twin of name spotting.
   - **Codex names never flagged as misspelled**: the spellchecker accepts
     every codex name and alias automatically (check first; may be partly
     there).
3. **Comments in the prose.** Margin notes on a passage ("check this date",
   "too slow?"), separate from the canvas notes; the standard revision tool
   novelists expect. The companion could read them on request.
4. **Scale check.** Appearances, the graph and spotting run over the whole
   manuscript on changes. Test a 100k-word, 40-chapter, 150-entry project and
   fix whatever stutters (likely: cache appearances per chapter).
5. **Data safety.** Autosave and snapshots exist; add a periodic backup copy
   of the project folder (last N) and a clear "couldn't save" recovery path.
6. **Codex field templates per kind** (folded into the inspector work above).
7. **Companion and notes** (small): optionally give the companion the canvas
   notes linked to what you're writing.
8. **Later, model-dependent**: a consistency check run on request, where the
   companion compares a card's details with the prose ("grey eyes here, brown
   in chapter 3").

Parked as agreed: onboarding and the welcome screen (last), more skins, the
animated companion (own runtime with Inochi2D/.moc3 importers; AS Adventurer
source to come), a broader sample story, portrait touches.

## 3. Visual polish

- Inspector redesign (above).
- Moon glow under glass: smudges show through any frosted panel at full
  moon; tune the frost or the glow where text sits.
- Outline, timeline and stats views: a Selene pass like the canvas and
  companion had (tokens first, then Selene's signatures).
- Empty states (no codex yet, no links, no chapters): an invitation and one
  action, in the skin's voice.

## Suggested order for Wednesday

1. Inspector redesign with floating cards (one component, two layouts), field
   suggestions and "Where they appear".
2. Names in the prose: hover preview, Ctrl+click to pin, the visibility
   setting, then the cast strip.
3. Writing-view extras: name autocomplete, add to codex from a selection,
   codex names in the spellchecker, "Ask about this card".
4. Manuscript import.
5. Scale check and fixes.
6. Visual polish on outline / timeline / stats, then comments in the prose.

## After Wednesday's list

Chosen from the second brainstorm (2026-11-30), roughly in order of value.

### The companion edits on request

Prompted only: she never changes the text unless asked, every change is shown
before it lands, and each accepted change is one undo step in the editor.

- **Edits from the chat.** "Fix the spelling in this section", "tighten this
  paragraph", "make Voss's dialogue sharper": she answers with proposed edits
  instead of a pasted rewrite. Built on proofreading's proven pieces: the model
  returns `{ quote, replacement, note }`, `locateQuote` anchors each one in the
  real text (unmatched ones are listed, never guessed), and they show as
  suggestions with Accept / Dismiss, plus Accept all.
- **A diff view** for bigger edits: the passage with deletions struck and
  additions marked, accept or reject per change.
- **Chat that does things.** Requests like "add Wren as a character", "link
  Voss and Mira", "put these ideas on the board", "proofread chapter 2" run as
  actions. Models with tool calling (OpenAI-compatible and Anthropic both
  support it) call a small set of app actions; models without it get the same
  actions as a JSON format in the prompt. Every action is shown as a card
  ("Add character: Wren", Confirm / Cancel) before it happens, and can be
  undone.
- Scope stays narrow at first: edits to the selection or open chapter, codex
  entries, links, notes, board ideas. No multi-chapter rewrites.

### Ideas board (its own canvas page)

A second canvas on the rail, so brainstorming doesn't clutter the story map.

- "Give me five ideas for the Glass Marsh" lands as note cards on the board.
- Keep, link, group into regions, or bin them; nothing here touches the story.
- **Promote** an idea: to a codex entry, or as a note on the main canvas.
- Same canvas tools (filter, Find, tidy, WASD) and the same skin treatment.

### More from the companion

- **Read-through notes**: "read chapter 4 and leave notes" puts her notes as
  comments on passages (needs prose comments, above) instead of one long reply.
- **Session wrap-up** (opt-in, off by default): when you leave a chapter after
  writing, a two-line summary of what changed today that you can keep as a
  note. Only today's writing, never past conversations.

### Story structure

- **Scenes inside chapters**: a scene break makes a scene a real unit with a
  one-line summary; the outline, timeline and cast strip can work per scene.
- **Plot threads**: name a thread and tag scenes or chapters with it; a thread
  view shows each as a line through the book, and an aside can remind you when
  a thread goes quiet ("the lantern thread hasn't come up since chapter 4").
  Especially useful for newer writers.

### Revision

- **Revision passes** beyond draft / revising / done, customizable ("line
  edit", "beta read"), each with a checklist per pass. The companion can
  suggest passes and checklist items on request.
- **What changed since last session**, built on snapshot compare.
- **Word watch** (off by default, per chapter): overused words, adverbs,
  repeated sentence openings. Words to watch are customizable; the companion
  can suggest some from your own prose on request.
- **Reading mode**: the whole manuscript as one continuous read-only page for
  read-throughs, with comments and a jump to the spot to fix it.

### Canvas

- **Relationship kinds** (family, rival, ally, romance, custom) drawn in
  different line styles, with a filter by kind.
- **Saved views**: a named camera position plus filter to jump between.
- **Map mode**: an image as a region's background, for hand-drawn maps.

### Project and output

- **Version tags**: name a project-wide snapshot ("First draft complete").
- **Manuscript formatting presets** for export: standard submission format,
  an e-book layout, a print proof.

### Codex depth (round 3)

- **Renaming that follows through**: rename an entry and get offered the same
  rename across the prose, previewed chapter by chapter (reuses the companion
  rename logic, `renameInText`).
- **Custom kinds** beyond the five: "Spell", "Ship", "Creature", each with a
  color, a face shape and suggested fields.
- **Facts that change over the story**: a detail "as of chapter 5"; the card
  shows what's true at the chapter you're in, so continuity slips show
  without a model.
- **Family trees and org charts**: a layout that arranges family or faction
  links as a tree (builds on relationship kinds).

### Writing tools (round 3)

- **Dialogue by character**: every line one character speaks, across the
  book, to check their voice. Local, no model.
- **Command palette** (Ctrl+Shift+P): every action by name; also a home for
  the companion's actions.
- **Split view**: two chapters side by side, or a chapter beside its notes.
- **Chapter overview bar** (optional, off by default): not a shrunken copy of
  the text, which is unreadable for prose, but a thin bar beside the page that
  marks scene breaks, comments, proofreading issues, search hits and where a
  chosen character appears; click to jump. More useful for prose than a
  code-editor minimap.
- **Dictation**: first check that Windows' own voice typing (Win+H) already
  works in the editor; build our own only if writers ask. (A local speech
  model like Whisper is lighter than a language model, so hardware isn't the
  blocker; demand is.)

### Structure (round 3)

- **Structure templates** (optional, hidden unless turned on): three-act, a
  beat sheet, the hero's journey as a scaffold beside the outline; the
  companion can suggest which chapter hits which beat.
- **Pacing view**: chapter lengths and who appears where, as quiet charts in
  Stats.

### Research (round 3)

- **Research shelf**: clip quotes, images and links; attach them to entries or
  chapters. For writers who research deeply, kept beside the codex rather than
  in it.
- **Name helper**: ask the companion for names that fit a culture or place;
  they land on the ideas board.

### Projects and sharing (round 3)

- **Series support**: several books sharing one codex, each with its own prose.
  Design the data for it early (before the codex grows more features) even if
  it's built later.
- **Beta readers**: export a read-only copy and bring their .docx comments back
  in as prose comments.
- **Series bible export**: the codex as a formatted PDF or e-book appendix.

### Trust and privacy (round 3)

- **What she sees**: before anything goes to a cloud model, show exactly what
  is sent (which chapter, which entries); plus a "local models only" switch
  that blocks cloud calls entirely.
- **Project encryption** (opt-in): a password on the project folder.

### Passed on

Character interviews (the companion keeps the personality the writer set),
the "delight" flourishes (too loud), POV tracker, story calendar, synopsis
builder.
