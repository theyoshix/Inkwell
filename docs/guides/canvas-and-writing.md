# Canvas, binder and writing

Code: [`canvas/`](../../src/features/canvas/), [`binder/`](../../src/features/binder/),
[`editor/`](../../src/features/editor/), [`navigation/`](../../src/features/navigation/),
[`codex/`](../../src/features/codex/).

## Two views, one workspace

`workspaceStore.view` starts with `canvas` and `write`; the other views
(outline, timeline, plot grid, ideas, reading, [Layout](#layout)) work the same way. The binder and the
Lunaris panel stay put; only the middle column changes.

- **Canvas** ([WorkspaceCanvas.tsx](../../src/features/canvas/WorkspaceCanvas.tsx)):
  a React Flow board of chapter and codex cards. It replaces v1's satellite windows.
- **Write** ([WriteView.tsx](../../src/features/editor/WriteView.tsx)): the
  open chapter at full size, with previous/next below. Its header is two lines:
  the title with the faces of who's in it and the tools (focus, listen,
  comments, ⋯), then the synopsis with the status and word count. Beside a long
  title the faces drop under the tools, and on a very narrow page they're left out. Point of
  view, mood and plot threads join the second line once they're set; until then
  they're in the ⋯ menu, with snapshots and typewriter mode
  ([chapterHeaderMenu.ts](../../src/features/editor/chapterHeaderMenu.ts)).

## Canvas

- `buildGraph(project, options)` turns the project into nodes and edges. Cards
  with no saved position get a default layout
  ([startSpots.ts](../../src/features/canvas/startSpots.ts)): chapters in rows
  of five (the last just over the codex, so a longer book grows upward), codex
  entries underneath in rows of five, each kind in its own rows and a new row
  begun only when needed, so a new entry never moves another. A book whose
  cards were first placed before this keeps its older, wider layout: the first
  card placed marks a book `canvas.close`. Zooming out goes far enough for Fit everything to show a
  long book in Storyline (`MIN_ZOOM`). Dashed edges link chapters in order; solid
  edges are `Relationship`s.
- **Two kinds of card, different at a glance.** A chapter is a page (its
  number set large, status, title, two lines of synopsis, progress toward its
  target, and the faces of who appears in it). An entry is a token (its
  face, its name, and how many chapters it's in; its summary shows on hover).
- **Faces are shaped by kind** so kinds read apart at a glance (`KIND_SHAPE`
  in [cardImages.ts](../../src/features/canvas/cardImages.ts)): characters
  circle, places rounded square, items diamond, factions hexagon, lore
  octagon, with a thin rim in the kind's color (`CardFace`). A face shows the
  entry's picture, or its initial without one. Shapes are defined once
  (ui/crop/shapes.ts) as CSS clip paths and SVG paths, so the crop dialog's
  mask matches the card exactly.
- **Quick create**: double-click empty canvas (or right-click it, or the
  toolbar's **Add**) and pick a chapter or a kind of entry. The card appears
  there with its name open for typing right on the card. A new chapter joins
  the end of the story; in Storyline it takes its place on the spine.
- **Naming on the card** ([cardEdit.ts](../../src/features/canvas/cardEdit.ts)):
  the canvas holds which card is being named (`CardEditContext`), and the
  card swaps its title for a field. Enter or clicking away keeps the name;
  Escape cancels. Nothing is ever removed for lacking a name (`typedName`):
  a new card can be dragged (by its empty field too) or left for later first,
  and only deleting it removes it. Until it's named, an entry reads "Unnamed character"
  (`entryLabel`); a new chapter becomes "Untitled chapter". **F2** (rebindable, "Rename
  the selected card") or **Rename** in a card's menu renames an existing card.
  The field retries focus briefly: React Flow hides a new card until it has
  measured it, and a hidden field can't take focus.
- **Pictures**: right-click a card (Add / Change / Remove image), click the
  face at the top of the inspector, drop an image file on a card, or paste
  one with a card selected. The writer frames it in the crop dialog (drag to
  position, scroll or ± to zoom). Chapters take an optional wide strip across
  the top of their page instead of a face.
- **Who appears where** comes from the prose, never drawn by hand:
  `findAppearances` ([storyMap.ts](../../src/features/canvas/storyMap.ts))
  counts each entry's name and aliases in each chapter's title, synopsis and
  text. It runs on a deferred copy of the project, off the typing path.
- **Moving with the keyboard** ([cameraKeys.ts](../../src/features/canvas/cameraKeys.ts),
  `useCameraKeys`): hold W A S D or the arrow keys to glide, Q and E to zoom
  around the middle of the view, Shift to do either faster. Keys are read by
  position (`code`), so they sit in the same place on any layout. A tap nudges
  and a hold ramps up to full speed; movement runs per animation frame, so it's
  the same speed at any frame rate. Never while typing, with a menu or dialog
  open, or with Ctrl/Alt held; arrows are left alone when a control has focus.
  On a focused card the arrows still move the camera, never the card: the
  listener runs first (capture) and keeps them from React Flow, whose keyboard
  nudge wasn't saved. Plain keys can't be rebound, so the Shortcuts settings list them with
  a switch (preference `canvasKeys`, on by default).
- **Ctrl+A** with no text field focused selects every card (not regions);
  elsewhere outside a field it does nothing, rather than selecting all the
  text in the window. Inside a field or the editor it selects that text as usual.
- **Rebuilding without blinking** ([nodeSync.ts](../../src/features/canvas/nodeSync.ts)):
  nodes are rebuilt from the project on every change (every keystroke in the
  inspector). A node React Flow hasn't seen arrives without a size and is
  hidden until measured, so cards blinked per keystroke (on Selene the moon
  showed through). `carryOver` hands each card its last size and selection,
  which also keeps its link points; cards whose content changed are measured
  again with `updateNodeInternals`.
- **Storyline** (canvas toolbar; named so it doesn't clash with the Timeline
  view) switches between the writer's free layout and the story view: chapters left to right on a spine in story order, each entry
  under the chapter it appears in most (people, places, things, factions,
  lore), and entries no chapter mentions yet in a column after the last one
  (`organizedPositions`). The two layouts are kept apart in the project
  (`canvas.positions` and `canvas.organizedPositions`, with `canvas.organized`
  as the switch), so switching back restores the free layout exactly.
- **Dragging**: in the free layout it saves the card's position
  (`placeCards`). A group drag (several selected cards, by one of them or by
  the selection box) saves every moved card as one change: saving only the
  card under the pointer let the canvas re-sync the others to their old
  positions mid-move, so the group bounced. In the storyline, chapters are fixed on the spine
  (`draggable: false`; reorder them in the binder, and the spine follows),
  and dragging an entry saves a nudge to the storyline layout only.
- **Notes** (`Project.notes`, `NoteCard`): free notes for thoughts, reminders
  and questions, kept apart from the codex. Make one from the new-card menu
  (double-click, right-click or **Add**), then write: Enter is a new line;
  Escape, Ctrl+Enter or clicking away keeps the text (too much to lose to
  Escape), and a new note left empty stays as "Empty note". Double-click or F2 writes in
  it again. A note is a paper card in the manuscript's face with a folded
  corner; links join it to any card, and focus lights it with the card it's
  linked to. Storyline leaves notes where you put them (dragging there saves
  to the storyline layout, like entries). Deleting a note with words in it asks
  first (there's no undo yet). Notes aren't given to the companion.
- **Regions** (`Project.regions`, `RegionCard`, [regions.ts](../../src/features/canvas/regions.ts)):
  named, tinted areas behind cards ("Act One", "The Capital"). Make one from
  the new-card menu, or right-click a selection (a box selection, or one of
  several selected cards) for **Put n cards in a region**, which draws it
  around them (`regionAround`). Membership is by place, never stored: a card
  is in a region while its centre is inside (`membersOf`), so moving cards in
  and out is just dragging them.
  - Drag a region by its label: the cards inside move with it (worked out when
    the drag starts, moved in `onNodeDrag`, saved together with the region).
  - Only the label and the resize handles (shown while selected) take the
    pointer. The area lets clicks through, so you can still pan, box-select,
    double-click and right-click the canvas inside a region.
  - Right-click the label: Rename (or F2, or double-click it), a tint (plain,
    or one borrowed from a kind's color token), Delete region (its cards stay).
    A region is fine without a name, so an empty name never removes it.
  - Regions sit beneath cards (`zIndex: -1`, `elevateNodesOnSelect` off) and
    belong to the free layout: Storyline hides them and doesn't offer them.
    The filter leaves them alone; they have no link points.
- **Tidy** ([tidy.ts](../../src/features/canvas/tidy.ts)): right-click a
  selection (a box selection, or one of several selected cards) for: in a
  row, column or grid; align left or top edges, or centres on one line; spread
  out evenly across or down (the outermost cards stay put). Cards keep their
  order, so tidying never shuffles an arrangement; a grid goes in reading
  order with cells as big as the biggest card. Each tidy is one change, saved
  to the layout on show; in Storyline chapters stay on the spine and only
  entries and notes move. Sizes are read from the cards on screen
  (`offsetWidth`, which ignores zoom), because nodes rebuilt from the project
  don't carry React Flow's measurements.
- **Snap** (toolbar **Snap**, or View → Show and snap → Snap cards into line; the
  `canvasSnap` preference, off by default): a dragged card catches on the
  cards in view, within 8 screen pixels (`SNAP_REACH`), and an accent line
  shows what it lined up with. Centres win over edges: link points sit halfway
  along each side, so cards whose centres match are joined by a perfectly
  straight line, whatever their sizes. A selection snaps as one box, and a
  region (with its cards) lines up with other regions.
  [snapping.ts](../../src/features/canvas/snapping.ts) is the arithmetic;
  [useSnapping.ts](../../src/features/canvas/useSnapping.ts) nudges React
  Flow's position changes mid-drag. Its drag events still give the place
  without the nudge, so `placeMoved` adds it before saving.
- **Filter** (toolbar **Show**): hide whole kinds of card, chapters included.
  `filterGraph` ([canvasFilter.ts](../../src/features/canvas/canvasFilter.ts))
  drops those nodes and every line to them. It's a view for the session
  (`useCanvasFilterStore`), not saved with the project; the button reads
  "4/6" while anything is hidden.
- **Art on the cards** (toolbar **Show** → **Art**, or the View menu; the
  `canvasArt` preference, off by default): an entry with art shows a slice of
  it at the far end of its card, the same slice as its panel's. The card keeps
  its height, so nothing on the canvas has to move.
- **Find** (Ctrl+F on the canvas, the toolbar magnifier, or Edit → Find
  cards): `findCards` matches every typed word, in any order and any case,
  against names, aliases, titles, synopses, summaries and field values.
  Matches light up and the rest dim (through the same `CardFocusContext` as
  focus, which Find overrides while it has a query). Enter and Shift+Enter
  frame each match in turn; Escape closes. Only shown cards are searched, and
  the count says how many matches the filter is hiding.
- **Clicking a card** selects it and lights up its links, and no more
  ([cardClick.ts](../../src/features/canvas/cardClick.ts)). **Double-click** (or
  Enter) opens it: an entry's details, a chapter's page, a note to write in.
  With the details panel already open, clicking another entry turns the panel
  to it. The [codex](#rail-binder-find-and-hotkeys) opens details in one click.
- **Focus**: click a card (or hover, as a preview) and `focusRings` decides
  what stays lit. An entry: itself, the chapters it's in and what it's linked
  to are bright; the others who share those chapters are softer. A chapter:
  itself and everyone in it are bright; what they're linked to is softer.
  Everything else dims (`is-focus`, `is-primary`, `is-secondary`, `is-dim`),
  and dashed "appears in" lines join the focused card to its chapters or
  entries. Click empty canvas to clear. Hover previews after a brief pause (45 ms) so sweeping across the board doesn't strobe, and never changes focus mid-drag.
- The canvas keeps React Flow's own node state for smooth dragging and
  re-syncs from the project whenever the project changes.
- Right-click: card menus (write, zoom, pin, delete) and a canvas menu (add
  a card here, fit everything). Zoom buttons are ours, not React Flow's
  `<Controls>`, because those show native tooltips.

**Add a new card type** (e.g. scene notes): add a node type in
`buildGraph.ts`, a card component in `cards.tsx`, register it in `nodeTypes`
in `WorkspaceCanvas.tsx`, and give it a minimap class.

## Editor

- [ChapterEditor.tsx](../../src/features/editor/ChapterEditor.tsx) is a
  TipTap editor with StarterKit, typography as you type (`ProseTypography`,
  below) and Spellcheck (see [spellcheck.md](spellcheck.md)).
- It's mounted with `key={chapter.id}`, so each chapter gets a fresh editor
  and its own undo history.
- On every change it writes the JSON document and the word count to the
  project store. On selection change it publishes the selected text to
  `workspaceStore.selection`, which the AI actions read.
- `editorBridge` exposes the live editor to other features (e.g. "Insert").
- The right-click menu is the shared text-edit menu plus contributions for
  the `editor` slot: spelling fixes on top, Lunaris actions below.

### Typography as you type

[typography.ts](../../src/features/editor/typography.ts) groups TipTap's
typography rules into four switches (Settings → Writing → Typing,
preference `typography`):

- **Smart quotes** (on): "straight" quotes become “curly” and ‘curly’ ones,
  apostrophes included.
- **Em dashes** (on): `--` becomes —.
- **Ellipses** (on): `...` becomes ….
- **Other symbols** (off): arrows (`->` →), ©, ™, ®, ℠, ½, ¼, ¾, ±, ≠, « »,
  × and ² ³. Off by default because they fire in ordinary prose: "(a), (b),
  (c)" would end in ©.

Each rule asks the preference as it fires (`gated`), so a switch takes effect
in the open chapter at once. Backspace straight after a change puts back what
was typed. Only typing is changed: text already written, pasted or imported
stays as it is.

### Dictation

There's no dictation of Inkwell's own: Windows' voice typing works in the
editor (and in every text field). Press **Win+H** with the caret in the
page, speak, and say punctuation ("comma", "full stop", "new line") or turn
on automatic punctuation in its settings. It's Windows' feature, so it
runs on the writer's machine as Windows sets it up, and nothing passes
through Inkwell. A dictation of our own (a local Whisper model) only comes if
writers ask for it.

Voice typing writes like an input method: the words being heard are
*composed* (shown underlined) and committed when a phrase ends. Text that
isn't committed yet must not be redrawn under it, or the phrase is cut off,
so:

- **Name completion** suggests nothing while composing (ProseMirror marks
  those changes with a `composition` meta; tested in `composition.test.ts`).
- **Codex names, word watch and spelling** wait to redraw their marks until
  the composition ends (`view.composing`), however long the phrase.
- **Typography** applies when the phrase is committed, so dictated quotes
  come out curly like typed ones.

The same holds for input methods for Chinese, Japanese and the like. To
check by hand: Win+H in a chapter, dictate a few sentences that name a
character and use a misspelling, and see each phrase land whole.

### Read aloud

Hear the chapter, to catch what the eye slides over: **Listen** over the
page, Ctrl+Alt+R, or Story → Read aloud. It reads the selection, or from the
sentence at the cursor to the chapter's end; right-click the page to read
from a spot. The sentence is softly marked and the word being said more
strongly, and the page scrolls along unless you've scrolled away. The bar at
the foot of the page goes back or on a sentence, pauses, and has the voice
and speed (both remembered). It works in focus mode too.

- **Only voices on this computer** ([voices.ts](../../src/features/readAloud/voices.ts)).
  A webview can offer online voices as well, which send the text away;
  `localService` tells them apart, and they're never listed or used. Windows
  has more to add in Settings → Time & language → Speech. A book in another
  language gets a voice that speaks it, if there is one.
- **A sentence at a time**
  ([sentences.ts](../../src/features/readAloud/sentences.ts)): each is found
  just before it's read, so edits ahead of the voice are heard. The place is
  kept in the editor
  ([readAloudExtension.ts](../../src/features/readAloud/readAloudExtension.ts))
  and follows edits. Marks wait while text is being composed. Notes aren't read.
- **Pausing** stops the voice and remembers the word
  ([readAloudStore.ts](../../src/features/readAloud/readAloudStore.ts)), which
  is also how a change of voice or speed takes effect at once.
- A voice that ends without having begun has said nothing: reading stops and
  says so, rather than running silently through the chapter.
- **Linux**: it depends on the system's webview being built with speech.
  Without voices, a message says so. Not tried yet.

### Find & replace

Ctrl+F (find) and Ctrl+H (replace) in the writing view open the
[FindBar](../../src/features/editor/find/FindBar.tsx) above the text.

- [findExtension.ts](../../src/features/editor/find/findExtension.ts) owns
  the search: options, every match (recomputed after each edit) and the
  current one, drawn as decorations using the `--find-match` and
  `--find-current` tokens. The bar drives it with editor commands:
  `setFindOptions`, `findStep`, `findSelect`, `replaceCurrent`, `replaceAll`, `clearFind`.
- Queries are literal text, not regex. There are options for match case and
  whole words. Matches never span paragraphs.
- Replace All is a single transaction, so one Ctrl+Z undoes it. After
  Replace, the search continues after the inserted text, so "cat" → "cats"
  never loops.
- The bar's state lives in `findBarStore`, so the search carries over when
  you switch chapters.

### Project search

Ctrl+Shift+F (search) and Ctrl+Shift+H (search & replace), or the ⌕ button in
the binder, show the [SearchPanel](../../src/features/search/SearchPanel.tsx)
in place of the binder. Esc goes back to the chapter list.

- [searchProject.ts](../../src/features/search/searchProject.ts) searches every
  chapter and every codex entry (name, aliases, summary, fields, and notes on
  linked pairs, each under one of the two). Chapters are
  parsed into ProseMirror documents with `manuscriptSchema` (cached per content
  object) and searched with the editor's own `findMatches`, so match numbers
  are identical in both places. Same options as the find bar.
- Clicking a chapter match opens the chapter and calls
  `findBarStore.showMatch`: the find bar opens with the same search, and once
  the chapter's editor has it, selects that match (`pendingJump` →
  `findSelect`). Clicking a codex match focuses its card and opens the inspector.
- **Replace all** ([replaceInProject.ts](../../src/features/search/replaceInProject.ts))
  changes chapters only, never the codex. It asks first, then snapshots every
  affected chapter ("Before replacing …"). The open chapter is changed through
  its editor, so Ctrl+Z undoes it there; the others are rewritten in the store
  and can be restored from their snapshots.
- At most 400 matches are drawn; the counts stay exact.

### Schema

[schema.ts](../../src/features/editor/schema.ts) exports `manuscriptSchema`,
the extensions that define what a chapter can contain. The editor, its tests and
anything that parses chapter content use it, so they agree on what's allowed.

**Add an editor extension**: add it to `extensions` in ChapterEditor. If it
adds nodes or marks, add it to `manuscriptSchema` instead. Saved
documents keep any new node or mark types automatically, because content is stored as JSON.

### Comments

Notes in the margin about a passage ([features/comments/](../../src/features/comments/)),
separate from the canvas's notes.

- **A comment is a mark** (`CommentMark`, in `manuscriptSchema`) that carries
  its note, author (`'writer'`, a companion's id, or `reader:<name>` for a
  beta reader's, shown as "Name (reader)" with a dashed edge; `readerOf`),
  date and resolved flag.
  So it lives in the chapter's own JSON: it moves as the prose is edited and
  goes along with snapshots and backups. Adding, editing, resolving and
  deleting are each one editor transaction (`comments.ts`), so one Ctrl+Z.
  Exports, search and word counts read only the text, so comments never
  reach a manuscript. Comments may overlap. Pasted text never brings one
  along: the mark has no HTML form to read back.
- **Adding one**: select a passage, then Ctrl+Alt+M (`write.comment`,
  rebindable), Story → At the cursor → Comment on the selection, or the right-click menu
  (`startComment`). Its card opens for the note: Ctrl+Enter saves, Escape
  cancels, and a new comment left empty goes away.
- **The margin** (`CommentMargin`): the page and the margin are centered
  together, with each card level with its passage, or pushed just below the
  card above it (`stackCards`). With the caret in a commented passage, that
  card comes forward and the passage is highlighted. Without room beside the
  page (under 600px), only that card shows, just under its passage. The
  header's **Comments** button hides or shows them all, and **n resolved**
  shows resolved ones, faded. Focus mode hides them.
- `addCommentAt(editor, from, to, { author })` is ready for the companion's
  read-through notes, which will arrive as comments too.

### Scenes

A chapter is split into scenes at its scene breaks
([features/scenes/](../../src/features/scenes/), [sceneBreak.ts](../../src/features/editor/sceneBreak.ts)).

- **The break** (`SceneBreak`) replaces StarterKit's horizontal rule under the
  same node name, so older chapters, import (`***` lines) and export read it
  as before. It carries an `id`; a plugin gives every break one that's
  unique in the chapter (an older break gets `#n`, its place among the
  breaks; a pasted copy gets a fresh one), outside the undo history. Insert
  one with Ctrl+Alt+Enter (`write.sceneBreak`), Story → At the cursor → Insert a scene
  break, or `***` / `---` on an empty line.
- **Summaries** are chapter data, `Chapter.sceneSummaries`, keyed `opening`
  (the scene before the first break) or by the break's id. Editing one is a
  project undo step, like the synopsis. In the editor, the break shows ⁂
  with the next scene's summary under it (`SceneBreakView`, editor only via
  `EditableSceneBreak`), faint until hovered or filled. Enter or Escape goes
  back to the prose.
- **`chapterScenes(chapter)`** gives the scenes with key, number, summary,
  text and words (a chapter without breaks is one scene; one that opens
  with a break has no opening scene). The outline, timeline and cast strip
  all use it.
- **Outline**: a chapter with more than one scene shows "n scenes" under its
  synopsis; open it for each scene's summary (including the opening one),
  words, and → to write it (`openScene` puts the cursor at the scene's start).
- **Timeline**: in a chapter with scenes, a lane's dot gets one tick per
  scene, filled where the entry appears, and the tooltip names the scenes.
- **Cast strip**: in a chapter with scenes, its label switches between "In
  this chapter" and "In scene n", the scene the cursor is in.

### Notes

Footnotes and endnotes ([features/notes/](../../src/features/notes/)). In
the editor they're one thing, a note; where they go in the finished book is
chosen at export (see [Export](export.md#notes)).

- **Adding one**: Ctrl+Alt+F (`write.note`) or Story → At the cursor → **Add a note** puts
  a note after the selection (or at the cursor) and opens it for writing.
  Not inside a code block, which holds plain text only.
- **The marker** is an inline `footnote` node (`Note` in
  [noteNode.ts](../../src/features/notes/noteNode.ts), part of
  `manuscriptSchema`) that holds the note's text in `attrs.text`, so a note
  moves, copies and undoes with its sentence. It shows as a small raised
  number, worked out from its place in the chapter (numbers restart in every
  chapter; a decoration sets `data-n`), and its tooltip shows the note. A
  pasted copy gets its own `id`.
- **Writing in it**: click a note (or select it and press Enter) to open the
  note editor, a small card under it
  ([NoteEditor.tsx](../../src/features/notes/NoteEditor.tsx)). Enter or
  **Done** keeps the text (one line; spaces tidied), Escape or **Cancel**
  leaves it as it was, a click elsewhere keeps it. The right-click menu on a
  note has **Edit note…** and **Delete note**.
- **Undo**: a new note is added outside the undo history and goes back in
  with its text when kept, so one Ctrl+Z takes the whole note away; one
  closed empty simply disappears. Changing a note's text, emptying it
  (which deletes it) or deleting it is one step each.
- **The list**: under the chapter's last line, **Notes** lists them in order
  ([ChapterNotes.tsx](../../src/features/notes/ChapterNotes.tsx)); click one
  to edit it. Reading mode shows the markers with their tooltips and the same
  list, read-only.
- **What counts**: a note's text isn't the prose's. It's left out of word
  counts, word watch, the spellchecker, search and dialogue (`docToText` and
  `getText` skip it).

`notesOf(content)` in [notes.ts](../../src/features/notes/notes.ts) gives a
chapter's notes, numbered, without an editor; tested with the editor helpers
in `notes.test.ts`.

### Plot threads

A plot thread is a storyline (a mystery, a romance, a feud) followed through
the book. Threads are tags: a chapter, or one scene of it, carries the threads
that run there.

- **Data**: `Project.threads` (`PlotThread`: id, name, a region color),
  `Chapter.threads` for the whole chapter, and `Chapter.sceneThreads` keyed
  like scene summaries (`opening` or the break's id). Every change goes
  through `projectStore.change` as one undo step.
- **Tagging** ([ThreadChips](../../src/features/threads/ThreadChips.tsx)):
  colored chips with "+ Thread" (pick one, or make a new one) in the chapter
  header, on each outline row and on each outline scene. The compact chips
  in the header and outline hide "+ Thread" until hovered, so a book without
  threads shows nothing. Right-click a chip to rename, recolor, take it off
  or delete the thread (which removes every tag of it).
- [threads.ts](../../src/features/threads/threads.ts) holds the pure parts:
  `addThread` (least-used color), `toggleThread`, `deleteThread`,
  `threadPresence` (per chapter: whole, or which scenes) and `quietThreads`,
  tested in `threads.test.ts`.
- **Timeline**: the lane filter's "Plot threads" shows one lane per tagged
  thread, in its color, with a line from the first chapter it's in to the
  last, so the gaps show. Clicking a dot opens the chapter (at the first
  tagged scene when only scenes are tagged).
- **Asides**: a thread that ran earlier but hasn't for three chapters, and
  doesn't come back here or later, gets a quiet word from the companion
  (Settings → Companion → Asides can turn it off).

## Links

Any two cards can be linked, drawn as lines on the canvas: entries, chapters,
or one of each. Every card has a link point on each side (shown on hover),
and **every point works both ways**: start a line from any point, end it on
any point of another card. The line keeps the points it was drawn between
(`fromSide` / `toSide` on the `Relationship`). Links made without points (from
the inspector, or dropped on a card's body) attach to the sides the two cards
face each other on (`facingSides`). The first chapter has no left point,
since nothing comes before it. Who appears in which chapter is still drawn
from the prose, as "appears in" lines in focus.

Links are solid curves that bend along their path, like the dotted lines
(chapter order, and "appears in" in focus), and have **no arrowheads**: a link
says two cards belong together, not which way. Lines use the canvas's own
grab cursor, not a pointing hand (switching between the two at a line's edge
showed as two cursors at once in WebView2); a hovered link thickens instead.
An unseen 16 px band around each line catches the pointer, so a thin or dashed
one is as easy to click.

- **Create**: drag from any point onto another card (a point, or anywhere on
  it), or use **+ Link to…** in the entry's panel, which searches every entry
  and chapter and can make the entry too. Links are
  made at once, with no label: links don't need words, and a fixed vocabulary
  would lean every story one way. `onConnectEnd` accepts a drop anywhere on
  the target card, not just on its point.
- **Labels** sit beside the line, never across it
  ([LinkEdge.tsx](../../src/features/canvas/LinkEdge.tsx)): above a level
  line, to the right of an upright one, and moved out until they clear the
  curve at any other angle (`labelSpot`).
- **Around cards** ([linkRoute.ts](../../src/features/canvas/linkRoute.ts)): a
  line that would run behind another card bends clear of it instead. One whose
  points the writer drew arches between them; one without goes over, under or
  beside, from one card's top to the other's, say (`free` in the edge's data).
  `routeAround` weighs a few courses each side and takes the nearest clear one.
  A card being dragged isn't in the way until it's put down.
- **Another link** between cards already linked: draw it again, pick the card
  again under **+ Link to…**, or **Add another link…** in the link's menu. It
  asks what else links them, since words are what tell two links apart; one
  that says the same as one there is refused (`twinLink`). See
  [Several links between two cards](#several-links-between-two-cards).
- **Edit**: click a line (or press Enter on it) for the small list of
  everything that links its two cards, right-click it for its own menu, or
  press Delete with it selected. The entry panel lists an entry's links in both
  directions with the same actions.
- Focusing a card lights up what it's linked to. Dimmed lines don't catch
  the pointer, so the canvas cursor never fights a link's.
- Code: `relationshipActions.ts` (shared actions and menu) in `features/codex/`,
  `addRelationship` / `updateRelationship` / `deleteRelationship` in the project
  store (data type `Relationship`). Self-links, unknown cards and a second
  link between the same pair (either way round) are refused; deleting a chapter or entry removes
  its links. Canvas edges are kept in React Flow state so they can be
  selected; the project stays the source of truth and is re-synced on every
  change.
- **Focus never changes the nodes.** Cards read their focus level from
  `CardFocusContext` (cardFocus.ts) and lines are rebuilt separately:
  replacing nodes on every hover made React Flow measure cards again (they
  flashed).

## Ideas board

A second canvas for brainstorming, so loose ideas never clutter the story
map ([features/ideas/](../../src/features/ideas/)): the lightbulb on the
rail, View → Ideas board, or Ctrl+Shift+D (`view.ideas`).

- **Its own data**: `Project.ideas` (`IdeasBoard`: cards, positions, links),
  changed only through `updateIdeas` with the pure functions in `ideas.ts`
  (`addIdeas`, `editIdea`, `moveIdeas`, `linkIdeas`, `removeIdeas`…), so
  every change is one undo step. A card is `{ text, author, color? }`.
- **On the board**: double-click to add an idea and write in it (one left
  empty stays until it's binned); drag between cards to link them; Delete bins the
  selection. Right-click a card for **Make it** a character, place, item,
  faction or lore (first line becomes the name, the rest the summary; the
  entry's card is pinned) or **a note on the story map**, a **Tint** (the
  region colors) to group by eye, or **Bin**.
- **Her ideas**: the chat's `add_ideas` action (`putIdeas`) lands them in a
  block below what's there, marked with her name, and the board pans to
  show them.

## Writing modes

[writingModeStore.ts](../../src/features/editor/writingModeStore.ts) and
[writingModeExtension.ts](../../src/features/editor/writingModeExtension.ts):

- **Focus** (Ctrl+Shift+Enter, or **Focus** in the writing view): hides the
  binder, Lunaris, the chapter header and footer. A faint bar top-right (solid
  on hover) toggles **Dim** and **Typewriter** and exits; Esc exits too, unless
  something else (find bar, menu, dialog) used the key.
- **Dim** (focus mode only, on by default): every paragraph but the current one
  fades. The extension always marks the current top-level block
  `is-current-block`; CSS does the rest, so toggling needs no editor update.
- **Typewriter** (Ctrl+Shift+T, or the button): after each edit or cursor move
  while the editor has focus, the page scrolls so the cursor's line sits in the
  middle (`centerCursor`). Extra padding lets the first and last lines get there.
- **Dim while typing** (Settings → Writing, or View;
  off by default; [features/hush](../../src/features/hush/hush.ts)): outside
  focus mode, the panels, menus and bars slowly fade back after 2.5 seconds of typing
  and return when the mouse moves, or after 12 seconds without a key. The
  companion comes forward when they have something to say. Splits, the find bar
  and pinned cards stay.
- Typewriter and Dim are remembered (localStorage `inkwell:writing-mode`);
  focus mode lasts for the session.

## Chapter tabs

A strip over the writing page with a tab for every chapter opened this
session ([features/tabs/](../../src/features/tabs/)), so going back to one is
a click. It appears once two chapters have been opened, and hides in focus
mode. Settings → Writing → **Chapter tabs** (or View → Show and snap → **Chapter tabs**)
turns it off (`chapterTabs` preference, on by default).

- **Opening**: any way of opening a chapter (binder, canvas, outline, Ctrl+K,
  Alt+↑/↓, the split pane's **Write this one**) gives it a tab, right after
  the tab it was opened from. Tabs are for this session only, never saved;
  another project starts with none, and a deleted chapter loses its tab.
- **At most eight**: past that, the tab used longest ago goes
  (`MAX_TABS` in [tabs.ts](../../src/features/tabs/tabs.ts)).
- **Moving**: click a tab; Ctrl+PageDown / Ctrl+PageUp (`tabs.next`,
  `tabs.prev`) go round them. On a focused tab, ←/→, Home and End move along
  the strip (the strip is one Tab stop, `role="tablist"`).
- **Closing**: × on a tab, a middle click, Delete on a focused tab or Ctrl+W
  (`tabs.close`, the open chapter's). Closing the open chapter's tab shows the
  tab to its right (else its left). The right-click menu also has **Close
  others** and **Close tabs to the right**. The last tab can't be closed: the
  page always shows a chapter.

The rules (`openTab`, `closeTabs`, `stepTab`) are plain functions, tested in
`tabs.test.ts` with the store (`useTabsStore`), which follows
`workspaceStore.activeChapterId`.

## Chapter overview bar

An opt-in strip down the right of the page with the whole chapter on it
([features/overview/](../../src/features/overview/)): Settings → Writing →
**Overview bar**, or View → Show and snap → **Chapter overview bar** (`overviewBar`
preference, off by default). Hidden in focus mode.

- **What it marks**, each at the height it has on the page:
  - scene breaks, as thin lines across;
  - comments (open ones, plus resolved ones while those are shown) and
    proofreading issues, in the middle lane;
  - search hits from the find bar, in the right lane, the current one
    brighter;
  - where a chosen character is named (name or alias, matched like names in
    the prose), in the left lane. Right-click the bar to pick the character,
    or **No character**; the choice lasts the session (`useOverviewStore`).
- **The part on screen** is shaded, and follows scrolling.
- **Clicking** a mark (within 5px, the lane clicked first: `markAt`) jumps to it: a search hit, issue or name is
  selected, a comment gets the caret inside it (so the margin shows it), a
  scene break puts the caret at the start of the next scene. Clicking
  anywhere else scrolls there. Hover a mark for what it is.
- **Pointer only** (`aria-hidden`): everything on it can be reached from the
  keyboard another way (find, the comment margin, the proofreading panel).

Marks come from the document and the editor's plugin state
(`overviewMarks` in [overview.ts](../../src/features/overview/overview.ts));
the bar places them with `coordsAtPos`, again after every transaction and
resize, and `thinMarks` drops ones of a kind that would overlap. Tested in
`overview.test.ts`.

## Back and forward

Like a browser: Alt+← (`nav.back`) goes back to where you were, Alt+→
(`nav.forward`) forward again; so do the mouse's back and forward buttons
and View → **Back** / **Forward**. History is for this session only
([history.ts](../../src/features/navigation/history.ts),
[historyStore.ts](../../src/features/navigation/historyStore.ts)); another
project starts with none.

- **Places**: a chapter in the writing view (and where the caret was), the
  canvas (where it was looking, and the card open in the inspector or jumped
  to), and the outline, timeline, ideas board and reading mode.
- **What makes a stop**: anything that changes the place, however it
  happens: the binder, tabs, Alt+↑/↓, Ctrl+K, links from the companion, the
  timeline, clicking cards. One action that changes several things (open the
  canvas, pan to a card, open it) is one stop. The same place again just
  updates it, and closing a card on the canvas isn't a new stop. Panning
  around the canvas isn't either: the camera is kept on the place when you
  leave it.
- **Going back** opens the chapter with the caret where it was, scrolled to
  the middle, or the canvas looking where it was (`viewportRequest`, which
  the canvas starts from instead of framing every card) with the card's
  details open again. Chapters deleted since are skipped. Going somewhere new
  after going back clears what was ahead.
- At most 50 places are kept behind.

Tested in `history.test.ts` (the rules, and the store following the
workspace).

## Split view

A pane beside the page ([features/split/](../../src/features/split/)): View →
**Another chapter beside the page** or **This chapter's notes beside the
page**, or Ctrl+Alt+B (`view.split`), which splits as last time (the next
chapter at first) or closes the split. The pane's header picks what it shows
(any other chapter, or the notes) and closes it with ×.

- **Another chapter** is there to read, not to write in: its text as on the
  page, read-only (select and copy freely), with its notes under it
  ([ChapterReader](../../src/features/split/ChapterReader.tsx)). **Write this
  one** swaps the two: it becomes the page, and the chapter you were in goes
  beside it. Opening that chapter any other way (the binder, Alt+↓) swaps them
  too. One editor at a time keeps everything that acts on "the chapter you're
  writing" (find, proofreading, comments, notes, the companion) unambiguous.
- **This chapter's notes** follow the chapter you're writing
  ([ChapterPlan](../../src/features/split/ChapterPlan.tsx)): its synopsis, its
  scenes with their summaries (click one to go to it; shown when it has more
  than one), and the canvas notes linked to it, each editable in place. **Add
  a note** makes a new canvas note linked to the chapter, in one undo step
  (`addChapterNote`); × deletes one (from the canvas too).
- **The divider** resizes the pane, from a quarter to three fifths of the
  width: drag it, or focus it and use ← →. Where the writing view is under
  680px wide (a container query in split.css), the pane goes under the page
  instead, with no divider.
- Focus mode hides the pane; it's back when focus mode ends. The split lasts
  for the session (`useSplitStore`), and closes when its chapter is deleted
  or another project opens.

The helpers (`besideChapter`, `chapterCanvasNotes`, `addChapterNote`) and the
store's swapping are tested in `split.test.ts`.

## Moods

Each chapter can have an intended mood (tense, melancholy, euphoric,
mysterious, dread, wonder), set in the writing view's ⋯ menu, the outline, or
the binder's right-click menu, and shown on its canvas card. Lunaris receives it
as "Intended mood". Options and labels: `CHAPTER_MOODS` / `MOOD_OPTIONS` in
`domain/chapterStatus.ts` ("No mood" maps to no field).

## Point of view

Whose eyes a chapter is seen through, and any scene of it that's seen through
someone else's ([features/pov/](../../src/features/pov/)). Optional, and always
a codex entry: a character, or an entry of one of the book's own kinds.

- **Choosing** (`PovButton`, `povMenu`): **+ Point of view** on a chapter's
  row in the outline (shown on hover), or **Point of view…** in the writing
  view's ⋯ menu and in the right-click menu of a chapter in the binder and on
  the canvas. Whoever already has one in the book is listed first;
  **New character…** adds someone to the codex and picks them in one step.
- **Scenes**: each scene in the outline has its own, and so does a scene
  break on the page (for the scene after it). One without follows its
  chapter.
- **Shown** as an eye and a name: on the chapter's canvas card (everyone its
  scenes are seen through), in the outline, on the page, and as "point of
  view" on the character's chapter strip.
- **An "I" never says a name**, so whoever a chapter is seen through counts
  as in it even when the prose never names them: in the cast on its card and
  header, on the timeline, in the pacing chart and in the companion's notes.
- **The companion** gets it with the chapter, along with their entry (see
  the [context engine](lunaris-and-ai.md#context-engine)), and in a
  read-through.
- **Data**: `Chapter.pov` and `Chapter.scenePov` (by scene key), entry ids.
  An id whose entry was deleted counts as nobody, so undoing the delete
  brings it back.

## Parts

Chapters can be grouped under parts, acts or anything else a book is divided
into ([features/parts/](../../src/features/parts/)). A book has none until you
add one, and nothing changes until then.

- **Adding**: right-click a chapter in the binder → **Start a part here…**, and
  it takes that chapter and the ones after it (up to the next part). Story →
  **New part…**, or **+ Add part** in the outline, adds an empty one at the end.
  The name offered follows the one before ("Act II" after "Act I").
- **Chapters before the first part** (a prologue) are in none.
- **Moving chapters**: a dragged chapter joins the part it's dropped in; dropped
  on a part's heading it goes to its start. Move up and Move down
  (Alt+Shift+↑/↓) cross the edge between two parts as a step of their own.
- **The heading**: click it in the binder (or its arrow in the outline) to fold
  the part, for this session; the chapter being written stays in sight.
  Right-click (or ⋯ in the outline) to add a chapter in it, rename it, move it
  with its chapters, or remove it. Removing a part keeps its chapters, which
  join the part before it. Alt+Shift+↑/↓ on a heading moves the part.
- Chapters are numbered through the whole book, whatever part they're in.
- **Reading mode** shows each part's name over its first chapter, and
  [exports](export.md) give it a page or a heading. Imports find parts too.

`Project.chapterOrder` is still the one reading order. A chapter names its part
(`Chapter.part`) and `bookSections` works out the rest: a chapter that names
none, or one out of order, goes with the chapter before it. So always ask
`bookSections` or `partOf` rather than reading `Chapter.part`. The changes are
pure functions in [parts.ts](../../src/features/parts/parts.ts), tested in
`parts.test.ts` and `partsInOut.test.ts` (exports and imports).

## Outline

Ctrl+Shift+O, or **Outline** on the rail, shows
[OutlineView](../../src/features/outline/OutlineView.tsx): every chapter as a
row with its title and synopsis (edited in place; the synopsis grows with its
text), status, word count and **word target**. Whose eyes, plot threads and mood
sit beside the title: what isn't set shows only while the pointer is on the row.

- **One line each**, over the list, folds every row to its title and synopsis
  side by side, to see far more of the book at once (preference `outlineCompact`).

- Targets are `Chapter.target` (optional). They're typed freely ("3,000",
  "2.5k"; `parseWordTarget` in `domain/chapterStatus.ts`) and saved on Enter or
  when leaving the field; Esc puts back the old value. With a target, a thin bar
  under the word count shows progress, and the writing view shows "1,240 / 3,000 words".
- Drag a row's ⋮⋮ handle to reorder: over a row's upper half the chapter lands
  before it, over the lower half after it, as the drop line shows
  (`useChapterDrag`, shared with the binder).
- [Parts](#parts) are headings with their own totals.
- The footer totals chapters, words and targets.
- The layout responds to the workspace's own width (a CSS container query),
  not the window's: when the binder and Lunaris leave little room, each row
  wraps onto two lines.

### Story structures

Hidden unless turned on: **Story → Revise → Story structures…**
([StructuresDialog](../../src/features/structure/StructuresDialog.tsx)) lists
them with what each is for and its beats. **Use** opens the outline with
[StructurePanel](../../src/features/structure/StructurePanel.tsx) on its
right (above it when the workspace is narrow); its × or **Show none** hides
it, and its Select switches.

- **From Inkwell** ([builtins.ts](../../src/features/structure/builtins.ts)):
  three acts, five acts, seven points, a beat sheet, the hero's journey, the
  story circle, kishōtenketsu, rising crises, romance and mystery.
- **Your own** ([ownStructures.ts](../../src/features/structure/ownStructures.ts)):
  start from nothing, or **Copy** any other (chapters placed on it are placed
  on the copy too). Name the beats, say what happens on them and how far
  through the book each falls; they sort themselves by that. Saved with the
  book (`Project.structure.own`), and every change can be undone.
- **Keep for other books** saves a copy on this computer
  (`inkwell:structures`), offered in every book. A book that uses it gets its
  own copy, so changing one never changes another.
- Each beat shows what happens on it and where it usually falls ("~25%").
  Place a chapter on it from its Select; the panel then says where that
  chapter lands ("Lands at 31%", the middle of the chapter by words, or by
  its place in the order before anything is written), and "later than usual"
  or "earlier than usual" past 15 points off. A chapter may hold several
  beats; its outline row shows them as ◆ tags.
- Data: `Project.structure` (`template`, `own`, and `beats`: beat id → chapter id).
  Beat ids are unique across structures, so switching or hiding keeps every
  placement. Changes are project undo steps through `projectStore.change`.
- **Ask the companion where the beats fall**: sends chapter titles,
  synopses and scene summaries (never the prose) with the beats
  (`beatMessages` in [suggestBeats.ts](../../src/features/structure/suggestBeats.ts)).
  Each suggestion shows under its beat with **Place** and ×, and "Place all"
  places them as one undo step. Nothing is placed without the writer.
- [structures.ts](../../src/features/structure/structures.ts) holds the
  pure parts of placing chapters, tested in `structures.test.ts`.

## Synopsis

**Story → Revise → Synopsis…** ([SynopsisDialog](../../src/features/synopsis/SynopsisDialog.tsx))
keeps three texts about the whole book: **One page** (about 500 words),
**Longer** (about 2,000) and a **Blurb** (about 150). Each is yours to edit,
saved with the book (`Project.synopses`), and undo covers every change.

- **Gather from chapters** needs no model
  ([synopsis.ts](../../src/features/synopsis/synopsis.ts), tested). It uses
  each chapter's synopsis or its scene summaries, whichever says more. The
  longer one takes all of it. The page takes a sentence from every chapter,
  then more in turn while they fit. The blurb only takes from the first
  quarter of the book, so it can't give the ending away: a start, not a blurb.
- Once there's text, gathering again never replaces it: the new version shows
  under it, to use or not.
- **Missing from your chapters** lists chapters with nothing to gather, and
  scenes without a summary if you ask for them. Write them there, or ask the
  companion to draft them; each goes into the outline only when you keep it.
- **Ask the companion to tighten it** brings the text to its length, using
  only what it says. This sends the text, not the book
  ([askSynopsis.ts](../../src/features/synopsis/askSynopsis.ts)). Drafting
  does send those chapters' prose, in parts when they're longer than the model
  can take in.
- **Copy**, or **Save for Word…**: title, your name, then the text, in the
  page size, font and spacing last used to export the book.
- Drafts and offered versions last until another book is opened or the app
  closes. Closing the window stops the companion.

## Revision passes

Beyond a chapter's status (draft, revising, done), the writer can set up
their own **revision passes**: rounds of revision with one focus each
(structure, characters, a line edit) and a short checklist, worked through
chapter by chapter. Nothing shows until a pass exists.

- **Story → Revise → Revision passes…** opens
  [RevisionDialogs](../../src/features/revision/RevisionDialogs.tsx)'s set-up
  dialog. With none yet it offers **Start from a common set**
  (`STARTER_PASSES`), or **Ask the companion to suggest passes**: she gets
  the title, chapter synopses and the passes already there (never the prose;
  `passMessages` in [suggestPasses.ts](../../src/features/revision/suggestPasses.ts)),
  and each suggestion is only added with **Add** (or **Add all**).
- **Progress**: chapters down, passes across. A cell shows ✓ when the
  chapter is done in that pass and "2/3" part-way; clicking marks it all
  done or reopens it. A chapter's name opens its checklist; → opens it to
  write. Each pass's column head says how many chapters are done.
- **Passes and checklists** are edited in place: rename, ↑/↓ to reorder,
  × to delete (with its progress), add or edit items. Typing in one field is
  one undo step (merge keys).
- **In the chapter header**, "Passes 1/4" (done of all) opens that chapter's
  checklist: every pass, each item a tick box; a pass without items has a
  single "Done in this chapter".
- Data: `Project.passes` (`RevisionPass`: name and `items`), and per chapter
  `Chapter.passes[passId]` (`checked` item ids, or `done` for a pass without
  items). A chapter is done in a pass when every item is ticked. Pure parts in
  [passes.ts](../../src/features/revision/passes.ts), tested in `passes.test.ts`.

## Word watch

Off by default. Turned on (Settings → Writing → **Word watch**, or the
switch in **Story → Check → Word watch…**), the chapter being written gets faint
highlights on the words a writer leans on, each with its reason in the
tooltip. Five kinds, each one can be turned off in the dialog:

- **Spellings your house style avoids**: each avoided form of a
  [preferred spelling](#house-style) ("gray" where the book uses "grey").
- **Words on your list**: the book's own watch list (`Project.watchWords`),
  words or short phrases matched as whole words, any case, either
  apostrophe ("just", "began to").
- **Adverbs ending in -ly**, except common -ly adjectives and nouns
  ("lovely", "family").
- **Words a chapter uses a lot**: content words used at least 5 times and
  at least 4 times per 1,000 words, the 6 most frequent per chapter.
  Function words never count; crutch words like "just", "very", "still"
  and "then" do.
- **Sentences in a row that start the same way** (three in a row for
  "the", "a" and "an"), carried across paragraphs.

Codex names and aliases are never flagged as adverbs or overused. Where
marks would overlap, house style wins, then the list, then openings, then
the rest.

The dialog ([WordWatchDialog](../../src/features/wordwatch/WordWatchDialog.tsx))
edits the list (each change one undo step), shows what's marked in the open
chapter, and lists the book's most used words, two-word phrases and
adverbs, each with **+** to watch it. **Ask the companion what to watch**
sends only those counts and the list so far, never the prose (`watchMessages`
in [suggestWatch.ts](../../src/features/wordwatch/suggestWatch.ts)); each
suggestion comes with a reason and is only added with **Add** (or **Add all**).

The analysis is pure ([wordWatch.ts](../../src/features/wordwatch/wordWatch.ts),
tested in `wordWatch.test.ts`); the editor marks come from
[wordWatchExtension.ts](../../src/features/wordwatch/wordWatchExtension.ts)
(`watch-mark watch-mark--<kind>`), found again after a pause in typing or
when the list, the house style, the codex or the preference changes. Preferences:
`wordWatch` and `wordWatchOff` (kinds turned off).

## Sentence lengths

An opt-in strip left of the text with a bar for every sentence, longer
for more words (up to 32), level with where the sentence starts and growing away from
the page ([features/rhythm/](../../src/features/rhythm/)). Turn it on in
View → Show and snap → **Sentence lengths**, **Story → Check → Word watch…** or Settings → Writing
(`sentenceRhythm` preference, off by default). Hidden in focus mode.

- **Runs**: four or more sentences in a row of about the same length are
  drawn in the accent color. "About the same" is within a fifth of the
  longest, at least one word (`sameLength`), so 10 and 12 match, and 5 and 9
  don't. Runs carry across paragraphs and stop at scene breaks and headings.
- **No score**: it shows the pattern and says nothing about whether it's a
  good one. A run can be just what the scene wants.
- **Hover** a bar for its word count and its run; **click** it to select the
  sentence; **right-click** the strip to hide it. Pointer only
  (`aria-hidden`): it's a picture of the text beside it.
- **Dialogue** counts with its tag: “Why?” she asked. is one sentence of
  three words.

Sentences are split as for [reading aloud](#read-aloud), then joined to their
tags. The lengths and runs are pure
([rhythm.ts](../../src/features/rhythm/rhythm.ts), tested in
`rhythm.test.ts`); `RhythmStrip` places the bars again after a pause in typing
and whenever the text reflows. The strip sits in the page's own margin, and
the page moves over only when a narrow window leaves no room.

## House style

**Story → Check → House style…** sets the book's language and how it spells and
punctuates, kept in the project (`Project.houseStyle`, absent until
something is set) so it travels with the book. Every change is one undo step.

- **Language**: English (the default), one of the ten other languages
  that come with Inkwell, or one the writer added (Add a dictionary…). It
  picks the spellchecker's dictionary (`spellLanguage`; see
  [Spellcheck](spellcheck.md#languages)) and tells proofreading and the
  companion what language the book is in.
- **Spelling** (English only): American (the default) or British, so
  "colour" is flagged in an American book and "color" in a British one.
- **Oxford comma** (English only): no rule, use it, or leave it out.
- **Preferred spellings**: for words with more than one accepted spelling,
  the one this book uses and the ones it avoids ("grey" instead of "gray";
  the avoided forms are typed with commas). Adding a spelling already there
  joins the avoided forms.

Proofreading and the companion follow it: `styleRules` in
[houseStyle.ts](../../src/features/style/houseStyle.ts) turns the style into
one instruction a line, given to proofreading as rules where breaking one is
an error, and to the companion for any prose she writes or changes. Nothing
is sent when no style is set. Word watch marks the avoided spellings (the
**house style** kind, switched on from the dialog too). The dialog is
[HouseStyleDialog](../../src/features/style/HouseStyleDialog.tsx); the
helpers are pure and tested in `houseStyle.test.ts`.

## Reading mode

The whole manuscript as one read-only page, chapter after chapter, for
reading the book the way a reader would ([ReadingView](../../src/features/reading/ReadingView.tsx)).
Open it from the rail's book icon, View → Read the manuscript, or
Ctrl+Shift+U (`view.read`).

- The header gives the word count and a reading time at 250 words a minute
  (`readingTime` in [reading.ts](../../src/features/reading/reading.ts)), a
  **Go to a chapter** list, and the **Comments** toggle with the open count
  (and **n resolved** when there are any), shared with the writing view.
- Each chapter is the manuscript's own schema in a read-only editor, so it
  looks exactly as it does when writing, and its comments sit in the same
  margin (`CommentMargin`) beside it. The margin takes room only when the book
  has a comment to show; otherwise the text is centered on the page. Hovering a chapter's heading shows
  **Write →** to open it.
- **Select a passage** and a small bar offers **Comment** (also Ctrl+Alt+M)
  and **Edit in chapter**, which opens the writing view with that passage
  selected in the middle of the page (`openChapterAt` in
  [openEditor.ts](../../src/features/editor/openEditor.ts)). Escape hides
  the bar.
- Comments made, edited, resolved or deleted while reading are saved to the
  chapter at once. As in the writing view they're undone by the chapter's own
  editor, not the project's undo (which never touches chapter content):
  [readingActions.ts](../../src/features/reading/readingActions.ts) keeps the
  order of changes across chapters, so Ctrl+Z (or Edit → Undo comment) undoes
  the latest one, whichever chapter it was in. That undo lasts while reading
  mode is open.
- Coming back to reading picks up where the page was scrolled to.

## Layout

The finished book's own pages, for the work after the words: pictures, new
pages, and how the book is set ([features/layout/](../../src/features/layout/)).
Open it from the rail, View → Layout, or Ctrl+Alt+L (`view.layout`). The
writing page stays a page for words.

- **The pages** are set by the same engine as the [print book](export.md#print-book)
  (`setPrintBook`), so they are the pages that will be printed. Two lie open, or
  one; ← and → turn them. **E-book** shows the book as an e-book instead.
- **Where it opens**: at the chapter you were in, or the page you left if that's in
  the same chapter (`toward` in the store). Clicking a chapter in the list, or
  Alt+↑ and Alt+↓, turns to its first page and stays in Layout (`showChapter`); the list marks
  the chapter that's open. To write in one instead, right-click it and choose **Write**.
- **Room for the pages**: two show where both can be read (300 px each), otherwise
  one. **Fit** can be changed to 100% (a page's real size) up to 200%, and scrolls.
  **Settings** folds the panel away; in a narrow window it starts folded, and the
  button says **Picture…** or **New page…** when one is selected.
- **Adding**: point between two paragraphs and press the **+** in the margin, then
  **Picture…** or **Start a new page**. From the writing page: Story → At the
  cursor. Both go in both books.
- **Resizing**: point at a picture and drag a corner. It stays centered, shows its
  width as it goes, and stops lightly at the quarters (`draggedShare`); the pages are
  set again when you let go, and Escape puts it back. The panel has the same width
  as a number (`share`, 10 to 100% of the text's width), for e-books too, and
  buttons for Small (50%), Text width and Full page.
- **A picture** is clicked to select it. The panel sets its size, caption and description (alt text, for e-books), says whether
  it will print sharp (`dotsPerInch`, 300 is sharp), and has Replace, Earlier, Later
  and Remove. It can also be dragged; a line shows where it will go. Words never
  run round it.
- **Full page** fills a page to the edges, with no margins or page number. At the
  very start of a chapter it goes before the chapter's title: a map before
  chapter 1.
- **No room**: a picture that doesn't fit waits for the top of the next page, and
  the words run on to fill the one it left, as in any printed book.
- **A new page** is a small tab at the top of the page it starts.
- **Nothing selected**: the panel is the book's settings, the same ones the Export
  dialog uses.
- **Undo** is the view's own ([layoutStore.ts](../../src/features/layout/layoutStore.ts)):
  Ctrl+Z takes back what was done here, then goes on to the project's undo.
  Writing in the chapter since then is never touched; the older steps are dropped.

Both are blocks in the chapter (`picture` and `pageBreak`, in
[pictures.ts](../../src/features/editor/pictures.ts), part of `manuscriptSchema`),
so they move with the words around them and not with page numbers. The writing page
shows each as one quiet line; a double-click, or Enter, opens it in Layout, and
typing with one selected goes after it. Reading mode shows the pictures.

[layoutEdits.ts](../../src/features/layout/layoutEdits.ts) works out every change
without stores: `gapsOn` finds the places on a page, `moveMark` and `stepSpot` move
a block. [addPicture.ts](../../src/features/layout/addPicture.ts) reads the chosen
file: JPEG and PNG go in as they are, other kinds, very large files and photos
stored on their side are made into a JPEG first.

## Dialogue by character

Every line one character speaks, together, to check their voice
(**Story → Check → Dialogue by character…**, or **Their dialogue…** in the ⋯ menu of a
character's dossier; [DialogueDialog](../../src/features/dialogue/DialogueDialog.tsx)).

- **A line** is a paragraph's quoted words: “double”, "straight",
  «guillemets» or ‘single’ quotes (a ’ only closes a quote after
  punctuation or before the end, so "the dogs’ bowls" stays a possessive).
  Several quoted parts in one paragraph are one line, joined with " … ".
- **Who says it**, most certain first: the writer's own say (`set`); a
  character named beside a speech verb, "Mira said" or "asked the captain"
  (`tag`); the one character named in the paragraph (`beat`); otherwise a
  guess (`guess`): the first of several named, or, with nobody named, the
  one before last in a back-and-forth between two. A back-and-forth ends at a
  scene break or after two paragraphs without dialogue. Only character
  entries count, by name or alias.
- Characters are listed by how much they say, with **Nobody known** last.
  For the one picked: lines, words, words a line, the share of questions and
  exclamations, the words they use most (function words and names left out),
  then their lines chapter by chapter. Guesses say so.
- **Who?** on a line sets the speaker (a character, or nobody), or, once set,
  lets Inkwell work it out again; each is one project undo step. Corrections
  live in `Project.dialogueSpeakers`, keyed by the chapter and a hash of the
  line's words (`lineKey`), so they survive edits elsewhere in the chapter;
  rewording the line itself drops its correction. **→** opens the line in its
  chapter, selected.
- Pure parts in [dialogue.ts](../../src/features/dialogue/dialogue.ts), tested
  in `dialogue.test.ts`.

## Timeline

Ctrl+Shift+L, or **Timeline** on the rail, shows
[TimelineView](../../src/features/timeline/TimelineView.tsx): chapters as
columns in **story order**, and one lane per codex entry with a dot wherever a
chapter mentions it.

- Story order comes from `Chapter.storyDay`, a number on the writer's own scale
  (usually days; decimals and negatives are fine). `Chapter.storyTime` is an
  optional label ("Dusk", "Spring, year 412"). Both are edited on the column
  cards and saved together when focus leaves the card, so tabbing between them
  doesn't re-sort the columns mid-edit; `parseStoryDay` accepts "2,5" and "1,250" sensibly.
- Chapters without a day sit after a "Not placed" divider, in manuscript order.
- Each card shows its manuscript number, the gap since the previous column
  ("+3"), and **↺ earlier** when it's told out of order: some chapter earlier
  in the manuscript happens later in the story (a flashback).
- Lanes show one codex kind at a time (characters by default). They're sorted
  by how many chapters mention the entry; entries never mentioned are only
  counted. A dot's size grows with the number of mentions. Clicking a dot opens
  the chapter with the find bar on the first mention; clicking a lane's name
  opens the entry on the canvas.
- **Whole book** narrows the columns so every chapter fits side by side, each
  headed by its number and its title running down; the day and time move to
  the tooltip (preference `timelineWhole`).
- "Plot threads" in the lane filter shows threads instead of codex entries
  (see Plot threads, under Editor).
- [timeline.ts](../../src/features/timeline/timeline.ts) builds all of this
  as plain data (`buildTimeline`), tested in `timeline.test.ts`. Mentions use
  `lib/text/mentions.ts`, the same whole-word, alias-aware matching the context
  engine uses. Chapter text is cached per content version.

## Calendar

Story → World → **Calendar…** gives the story its own months, weekdays and a word after
the year ([features/calendar/](../../src/features/calendar/)). Start from twelve
even months, four seasons or our own, then rename and change everything, and
say which date story day 1 is.

- Story days stay the stored number (`Chapter.storyDay`). The timeline shows
  the date under it ("Moonday 12 Frostfall 412"), and a date can be typed in its
  place: "12 Frostfall 412", or "12 frost" for the first one from story day 1 on.
- With a calendar, a character's card has **Born** first among its details: a
  date, a year alone, or "aged 24", which counts back from the chapter the card
  looks at. Their age there is under it, and in the preview when you point at
  their name. A year alone gives "about 24". A chapter with no story day counts
  as story day 1.
- A birth day is kept as a date (`CodexEntry.born`), not a number, so it stays
  put when the calendar changes. If its month is removed, the year still counts.
- The companion is told when the chapter happens and how old everyone in it is,
  unless a card has an "Age" detail of its own. The whole-book read-through and
  the codex bible use the dates too.
- Every year is the same length: no leap rules or moons. Changing the months
  keeps story day 1 on its weekday ([calendar.ts](../../src/features/calendar/calendar.ts)).
- A series shares the calendar (`Project.calendar`); each book has its own story
  day 1 (`Project.dayOne`), and a new book starts from the open one's.

## Plot grid

Ctrl+Shift+G, or **Plot grid** on the rail, shows
[PlotGridView](../../src/features/plotGrid/PlotGridView.tsx): chapters down
(under their parts), plot threads across, and a note in each cell for what
happens to that thread there. The timeline shows what's written, in story
order; the grid is for planning, in reading order.

- **One set of threads.** The columns are the [plot threads](#plot-threads)
  tagged on chapters and scenes. A cell is in its thread's color where the
  thread runs, so the gaps show. Starting a note tags the chapter with the
  thread; a tag made in the outline or header colors the cell here, and a
  thread tagged only on scenes lists them ("Scenes 2, 3").
- **The dot** in a cell's corner (on hover) tags the whole chapter, or takes
  that tag off and leaves the note. Clearing a note leaves the tag.
- **Columns**: click a thread's name to rename, recolor, move or delete it;
  **+ Thread** adds one. Their order (`moveThread`) is the order threads have
  everywhere. Deleting a thread deletes its notes; undo brings them back.
- **Rows**: the synopsis and point of view are edited in place, the title
  opens the chapter, and **+ Add chapter** at the end plans one ahead.
- **Keys**: arrow keys move within a note, and on to the next cell from its
  edge ([moveInGrid.ts](../../src/features/plotGrid/moveInGrid.ts)); Escape
  leaves the field.
- **Elsewhere**: a chapter's notes show in split view's notes beside the
  page, on its thread chips and on the timeline's thread dots when hovered,
  and go to the companion if you share your notes (Settings → Companion).
- **Data**: `Chapter.plotNotes`, by thread id. `setPlotNote` and
  `plotNotesOf` are in [threads.ts](../../src/features/threads/threads.ts).

## Rail, binder, Find and hotkeys

- The **rail** ([Rail.tsx](../../src/app/Rail.tsx)) is in named
  groups. The views come by when in the writing they're for: **Plan** (canvas,
  ideas, outline, timeline, plot grid), **Write** (the chapter last open) and
  **Finish** (layout, reading). Under a line, **Left panel** is what that panel
  shows: chapters, the codex, Find, the research shelf or the cuttings. Names
  show beside the icons (`Prefs.railLabels`: a right-click on the rail,
  Settings → Appearance, or the first setup turns them off), and step aside in
  a window under 1100px wide; the buttons get lower in a short one. Clicking the one already showing collapses the
  panel (`sidePanelOpen`, Ctrl+\) for more room. Settings sits at the bottom.
- The binder is headed by the book's name, with its save state as a dot
  (hover for the words). Chapters are listed in order, under their
  [parts](#parts) if the book has any; drag to reorder.
  Right-click one to rename, set status, move or delete, or the empty space
  for a new chapter or part. From the keyboard: Tab
  to a chapter, Enter or Space opens it, Alt+Shift+↑/↓ moves it, and the
  context menu key shows the rest (see "Screen readers and the keyboard" in
  [ui-and-theming.md](ui-and-theming.md)).
  Each has its number, the one the canvas and "allies from ch. 12" go by.
- The **codex** ([CodexPanel.tsx](../../src/features/codex/CodexPanel.tsx);
  Ctrl+Shift+K, `panel.codex`) lists every entry in the left panel, under its
  kind (click a kind to fold it), with its face and how many chapters it's in.
  Its search looks in names and other names first, then summaries and details
  (`codexGroups`); Enter opens the first one found, ↑/↓ move through the rows.
  Clicking an entry opens it: at its card on the canvas, or as a floating card
  over any other view, so you never leave the page. Whoever is open is marked.
  **+** makes an entry, named on its card on the canvas and in a small box
  elsewhere (`newFromCodex`). So does a right-click: on empty space for any kind,
  on a kind's heading or an entry for another of that kind. An entry's menu has
  the rest.
- **Find** (Ctrl+K, or Ctrl+Shift+F seeded with the selection) is one panel
  for jumping and searching: "Go to" lists chapters and codex entries whose
  names match (`lib/text/fuzzy.ts`), and Enter opens the best match; below,
  every passage that contains the words. There's no separate quick-jump.
- The **menu bar** ([menuBar.ts](../../src/app/menuBar.ts)): File, Edit,
  View, Story, Help, each built when it opens. Opening one keeps focus where it
  was, so Edit acts on the text being edited; Alt+letter opens one. Longer ones
  group what belongs together in submenus: Story has At the cursor, World,
  Revise and Check. "New character" (etc.) goes through `newFromCodex`.
- The **command palette** (Ctrl+Shift+P, or View → Command palette;
  [app/palette/](../../src/app/palette/)) lists every enabled menu entry by
  name, built from `BAR_MENUS` as it opens (`menuCommands`), so a new menu
  entry is a palette command with nothing else to add. Clipboard entries are
  left out. Typing also matches chapters and codex entries (`placeCommands`).
  While nothing is typed it opens on where you were lately (chapters and
  entries, `visitedIds`), then the commands you used last (kept in localStorage
  `inkwell:palette-recent`), so opening it and pressing Enter goes back.
  Focus goes back where it was before a command runs, so Undo still acts on
  the field being edited.
- The canvas has one toolbar at the bottom left: **Add** (a menu of entry
  kinds) and zoom.
- Shortcuts are **rebindable**. [keymap.ts](../../src/ui/keys/keymap.ts)
  lists every command (`KEY_COMMANDS`: id, label, group, default combo); the
  writer's changes are the `keybindings` preference, edited in Settings →
  Shortcuts (click a shortcut, press the keys; a combo another command uses
  moves only after confirming, and one the editor or a menu uses warns first).
  A key with no Ctrl or Alt (except F1 to F12) is refused (`needsModifier`):
  it would fire while the writer types. The handler also ignores such a key
  while focus is in a text field, in case an older saved binding has one.
  `useGlobalHotkeys` turns each press into a combo (`comboFromEvent`), finds
  its command and runs it (`runCommand`), which says whether it applied right
  now (find only in the writing view), so unused presses pass through. While
  a modal dialog is open, only Save gets through.
- **Hints follow the bindings**: components show a command's keys with
  `useKeys(id)` (tooltips: `data-tip-keys={useKeys('nav.quickJump')}`), and
  menus built on open use `keysFor(id)`. Never write a shortcut as a literal
  string.
- **Add a shortcut**: add its id to `CommandId` and an entry to
  `KEY_COMMANDS`, then a case in `runCommand`. The editor's own keys (undo,
  bold, lists…) are listed in `FIXED_KEYS` for the guide.

## Entry dossier and floating cards

An entry is edited as a dossier ([EntryDossier.tsx](../../src/features/codex/EntryDossier.tsx)),
one component with two layouts: `full` in the canvas's entry panel
([CodexInspector.tsx](../../src/features/codex/CodexInspector.tsx)) and
`compact` in a floating card. Everything edits in place and is undoable.
Fields look like the text they hold until the pointer or the cursor is in
them (`field-bare dossier-bare`), and what's done only now and then is in a
menu.

- **A top for each kind** (`topOf` in
  [dossier.ts](../../src/features/codex/dossier.ts)): a character has a tall
  portrait beside the name, an item is on show over its name in its kind's
  shape, and a place has a wide view stamped with the chapter it first comes
  into (click the stamp to open it there). Factions, lore and the writer's own
  kinds have the wide view without a stamp. Each shows its letter until it has
  a picture. Below the top every card is the same.
- **At a glance** (`factsAtAGlance`): while the details are folded, the first
  short ones and an age, beside the portrait or over the summary.
- **Art across the top** ([EntryArt.tsx](../../src/features/codex/EntryArt.tsx),
  [artActions.ts](../../src/features/codex/artActions.ts)): a wide picture that
  fades into the panel, for any kind of entry, beside its small face. **+ Add
  art**, the ⋯ menu, or an image dropped on the header sets it (dropped on the
  face, it becomes the face). It's stored whole, at most 1600 px (`art`), with
  the slice that shows kept beside it (`artAt`, 0 to 100): drag it, or use the
  arrow keys, right after adding it or later with **Move the art**.
- **Header**, which stays put while the rest scrolls: the art goes up behind
  it and leaves a hint of itself. The whole dossier is one scroller and nothing
  changes size on the way, so the page never jumps. A tall portrait scrolls half
  away and a small face takes its place. In it, the picture (click to set
  it; initials skip titles and
  "the", `nameInitial`), the name in the display face, then one quiet line:
  the kind (click to change) and the other names, typed with commas between
  them (`otherNames.ts`). Those count as mentions, so they're kept once the
  line is left or on Enter, not at every letter; Escape puts them back.
- **⋯** ([EntryMenu.tsx](../../src/features/codex/EntryMenu.tsx)): rename
  everywhere, the picture and the art, a character's dialogue, and delete (`askDelete`).
- **Summary** in the manuscript face, larger than the rest.
- **The chapter strip** ([ChapterStrip.tsx](../../src/features/codex/ChapterStrip.tsx),
  worked out in [strip.ts](../../src/features/codex/strip.ts)): a bar for each
  chapter of the book, taller the more it names the entry, with an amber dot
  under chapters where one of its details changes. Click, drag or use the
  arrow keys to look at a chapter (Home and End go to the ends, Page Up and
  Page Down to the next and previous chapter that names the entry).
  Over the bars is that chapter and how often it names the entry; under them,
  on one line, the sentence of the first mention or, when there's none, where
  the entry was last and where it comes back. Clicking the chapter opens it with that mention found
  (the find bar's `showMatch`, as the timeline does). "In 16 of 24 chapters"
  lists them all (`appearancesOf`).
- **Details** and **Research** fold away under their headings
  ([DossierFold.tsx](../../src/features/codex/DossierFold.tsx)). Opened on one
  card they're open on the next (`cardDetails`, `cardResearch`; folded to
  begin with).
- **Details**, as they stand at the chapter picked on the strip (see
  [Facts](#facts-that-change-over-the-story)). Enter goes to the next value,
  and from the last to a new detail; Shift+Enter is a new line. **+ Add a
  detail** offers the kind's usual details, then the ones other entries of
  the kind have (`detailIdeas` in [dossier.ts](../../src/features/codex/dossier.ts)),
  or takes any name typed. A detail's name opens its menu.
- **Links**: one portrait for each person, place or chapter, however many links
  there are: see [Links in the entry panel](#links-in-the-entry-panel).
- **Foot**, always in reach in the panel: **Ask {companion}** (opens the
  companion and asks what the story says; naming them brings their card into
  what the companion sees), and **Always share** (the companion is given the
  entry with everything you ask).

**The panel** is only as tall as what's in it, so a new entry leaves the
canvas showing below. It uses page glass, near opaque in every skin, so the
cards and the overview map under it don't smear behind its text. Drag its free
side, its bottom, the corner between them or (where there's canvas above it)
its top to resize it (the
`entryPanelWidth` and `entryPanelHeight` preferences; arrow keys with an edge
focused). Double-click any but the side and it's as tall as its
contents again.

**It opens beside the card** it was opened from (`besideOf` in
[beside.ts](../../src/features/canvas/beside.ts); the place is kept in
[panelPlace.ts](../../src/features/canvas/panelPlace.ts)): on its right, under
it at the canvas's edge, or on its left, whichever has room. A panel that's
open and not in the card's way stays put, as it does when a link is followed
in it. With no room, it's at the canvas's right side and the canvas slides
just far enough to show the card (`revealShift` in
[reveal.ts](../../src/features/canvas/reveal.ts)). Jumping to a card (search,
the canvas's Find) frames it clear of the panel too (`besidePanel`). Sliding
is an explicit call (`useRevealCard`), not an effect of what's in the panel:
Back restores where the canvas was looking by itself. The card lit on the
canvas does follow the panel, so after a link the two agree.

**Floating cards** ([FloatingCards.tsx](../../src/features/codex/FloatingCards.tsx),
[pinnedCards.ts](../../src/features/codex/pinnedCards.ts)): pin an entry with
the panel's pop-out button or **Pin card** in a canvas card's menu.

- Themed panels over the app (layer 600: above the shell, below dialogs and
  menus), mounted once in the shell, so they stay open across canvas,
  writing, outline and timeline; focus mode leaves them out.
- A new one opens beside what was clicked, over the workspace and never over
  the companion (`placeNew`; [clicked.ts](../../src/features/codex/clicked.ts)
  keeps the last click). Popped out of the panel, it stays right where it was.
- Drag by the header, resize from either side, the bottom or its corners; let go near an edge and the card
  snaps to it, and it's always kept on screen (`settleRect`). Clicking a card brings it forward.
- Fold a card to a face-and-name tab ([CardTabs.tsx](../../src/features/codex/CardTabs.tsx));
  click the tab to open it again. The tabs float along the top of the canvas
  (its controls are at the bottom, and the entry panel and Find open below the
  tabs). In the writing view, the outline and the rest, the page starts below
  them inside its frame, so its title stays clear. Drag a tab, or
  Shift+arrow with it focused, to reorder; a card keeps its tab's place while
  it's open.
- **Pop back in** puts the card back in the canvas's side panel (in place of
  whatever is there). From another view it goes to the canvas, to the entry's
  card; Back returns to where you were.
- Remembered per project in localStorage (`inkwell:pinned:<project id>`:
  which cards, where, and the order of the tabs, never story content), as
  soon as anything changes. In a smaller window cards are drawn where they
  fit, but the place they were given is kept for when there's room. A card whose entry is gone
  isn't shown, and comes back if an undo brings the entry back.

**Names in the prose** ([codexNamesExtension.ts](../../src/features/editor/codexNamesExtension.ts),
[useNamePreview.tsx](../../src/features/editor/useNamePreview.tsx)): every
codex name and alias in the chapter is marked with an inline decoration
(`codex-name`, `data-entry`), found with the companion's matcher
(`createNameMatcher`: whole words, longest first, a capitalised name only
counts capitalised). Marks follow edits as you type and are found again after
a 250 ms pause, or at once when the codex or the setting changes.

- **Hover** a name (after 350 ms) for a read-only preview by the word: face,
  name, kind, other names, summary. Typing or moving away hides it.
- **Ctrl+click** (Cmd+click) pins its floating card. It's heard before the
  editor (capture), so it doesn't move the cursor; a plain click just places
  the cursor.
- **Settings → Writing → Names in the prose** (preference `proseNames`):
  shown when the pointer is on one (default), always faintly underlined in the
  kind's color, or not marked (no decorations at all).
- **Cast strip** ([CastStrip.tsx](../../src/features/editor/CastStrip.tsx)): the
  faces of who and what appears in the chapter, most mentioned first, along
  its header; click a face to pin their card.
- The spellchecker already accepts every word of codex names and aliases.
- **Name autocomplete** ([nameAutocompleteExtension.ts](../../src/features/editor/nameAutocompleteExtension.ts),
  [nameCompletion.ts](../../src/features/editor/nameCompletion.ts)): typing the
  start of a capitalised codex name ("Vo", "Captain V") shows the rest as faint
  text after the cursor; Tab accepts, Escape dismisses, any other key keeps
  writing. Only at the end of a word, after two letters that match the name's
  start exactly (capital included), so lowercase words never trigger it. Tab
  does nothing special without a suggestion. Settings → Writing (preference
  `nameAutocomplete`, on by default).
- **Add to codex from a selection** ([addFromSelection.tsx](../../src/features/codex/addFromSelection.tsx)):
  select a name and right-click for "Add “Wren” to the codex" as a character,
  place, item, faction or lore. The new entry's card is pinned so its details
  can be filled in. Offered only for short single-line selections the codex
  doesn't know yet (`nameFromSelection` trims quotes, punctuation and a
  possessive).

Mentions count once each (`mentionCount` tries the longest name first), so
"Captain Voss" is one mention, not one more for its alias "Voss".

## Links in the entry panel

An entry's links are gathered by who they're with
([DossierLinks.tsx](../../src/features/codex/DossierLinks.tsx); the gathering,
sorting and searching are pure, in [ties.ts](../../src/features/codex/ties.ts)).

- **Portraits, a list or tiles** (the `linksAs` preference; portraits by
  default): a portrait is a face with a name and what links them. Folded,
  each says its top link and how many more there are, "sisters +2", as the
  canvas does, with a sample of each line. A tile also has a slice of that
  entry's art, if it has any, and how many chapters the two share. Several
  rows can be open; portraits and tiles open one at a time, across the grid.
- **Point at a row or tile** (or reach it with the keyboard) and the line
  between the two cards lights up on the canvas while the other links step
  back ([litPairStore.ts](../../src/features/canvas/litPairStore.ts)).
- **Order** (`linksSort`): your own, most chapters together first, or
  under each kind of link (by the first that has one). In **Your order**, drag a
  row or tile where you want it, or Shift+arrow with it focused; Escape puts it
  back ([useTieDrag.ts](../../src/features/codex/useTieDrag.ts)). It's each
  entry's own (`linkOrder`), so Mira's order doesn't change Voss's, and
  somebody newly linked goes last. **Open all** and
  **Fold all** are in the same menu. From eight people on, a field finds
  one by name, by what a link says or by the note on the pair.
- **Open**, it shows the two of them
  ([PairView.tsx](../../src/features/codex/PairView.tsx)): both faces with every
  link fanned out between them, the top one in the middle. Click one for its
  label, kind, color, order and removal. Below: who the other is, and **Together in 7
  of 24 chapters**, a bar for each chapter, tall where both are in it and short
  where only one is. Click a tall one (or use the arrow keys) for the first
  sentence that names them both; clicking that opens the chapter there
  (`meetingIn`). It's all read from the prose, as the chapter strip is.
  **Go to Voss** switches the panel to them, with a way back at its top; a
  floating card pins them.
- **A note on the two of them**
  ([PairNote.tsx](../../src/features/codex/PairNote.tsx)), for what a label
  can't hold: "she never told him about the fire". It's one note for the pair,
  the same from either side, and also in the canvas's small list; folded, it
  shows on hover. It's stored on one of their links (`note`, through `pairNote`
  and `setPairNote`) and passes to another when that one is removed. The last
  link takes it along, so removing that asks first. The find field, project
  search and [Rename everywhere](#rename-everywhere) read it, a story bible
  prints it, and the companion gets it when both entries are sent. A codex
  appendix (for readers) and rehearsals (it may be what one of them hides)
  leave it out.
- **+ Another link** asks right there
  ([LinkAdd.tsx](../../src/features/codex/LinkAdd.tsx)): words, a kind, Enter,
  and it stays for the next one. Escape, or Enter with nothing typed, is done.
  A link that says the same as one there is refused.
- **+ Link to…** finds entries by any of their names and chapters by title or
  number (`linkTargets.ts`), links at once and then asks for words, which are
  optional. A name nobody has can be made there and then, as any kind: the
  entry, its link and its card beside this one are one undo step
  (`linkToNewEntry`).

## Rename everywhere

Renaming an entry on its card (F2) or in its name field changes only the
entry. **Rename everywhere…** ([features/rename/](../../src/features/rename/))
follows the new name into the prose and the codex, after a preview. It's on
the card's right-click menu, in the dossier's ⋯ menu, and in Story (for the
entry open in the panel).

- **What matches** (`renameOptions`): whole words in the exact case, with the
  editor's own find, so "Will" the character leaves "will" the verb alone,
  "Mira's" follows, and "Miranda" doesn't. Only the entry's name is followed;
  its other names stay as they are.
- **The preview** (`previewRename`, read once as the dialog opens) lists each
  chapter that names the entry with its count and first passages, the old
  name struck through beside the new one, then each codex entry whose text
  mentions it (the renamed entry's own summary and fields included). Each can
  be ticked off. Other entries whose *own name* holds the old one ("Mira's
  Rest") start ticked off (`leftOutAtFirst`); renaming them too is seldom
  meant. A second entry already called the new name gets a warning, not a
  refusal.
- **Keep the old name** adds it to the entry's other names, so mentions left
  unchanged (ticked-off chapters, older snapshots) still count as the entry.
- **Applying** (`applyRename`): chapters go through `replaceInChapters`, the
  same path as project-wide replace, so each changed chapter is snapshotted
  first ("Before renaming “Mira” to “Kaya”") and the chapter open in the
  editor changes through the editor (Ctrl+Z there undoes it). The codex then
  changes as one undo step (`renameCodex`). The dialog ends by saying what
  changed.

## Codex kinds

Every book has five kinds of entry (character, location, item, faction,
lore); a book can add its own: a spell, a ship, a creature. **Story → World → Codex
kinds…** ([features/kinds/](../../src/features/kinds/)), or **New kind…** in
an entry's kind menu (the entry then takes the kind made).

- **One registry** ([domain/kinds.ts](../../src/domain/kinds.ts)): every
  kind's name, tint, face shape and suggested details, built-in
  (`BUILTIN_KINDS`) and the book's own (`Project.kinds`, a `CustomKind` each,
  ids `kind_…`). Menus, the canvas filter, the timeline's lanes, faces, card
  names, undo labels and Lunaris's context all read it (`kindsOf`,
  `kindInfo`), so a new kind turns up everywhere at once. Never list the kinds
  by hand.
- **A kind the book no longer has** (removed, or from another file) reads as
  "Other", plain, in the last row; nothing breaks.
- **Tints** come from the same set as regions (each borrows a kind token), so
  every skin colors them. The built-in kinds' classes (`card-face--character`,
  `kind-swatch--…`, `codex-name--…` and the rest) have rules in each
  feature's CSS; the book's own get theirs written from their colors
  (`kindStyles` in [kindCss.ts](../../src/features/kinds/kindCss.ts)), mounted
  once as `<KindStyles />`. A new class keyed to a kind needs a line in its
  `FAMILIES` too.
- **Editing**: names must differ from every other kind's (ignoring case);
  names and suggested details are kept on Enter or leaving the field; tint and
  shape at once. Each is an undo step. **Removing** a kind turns its entries
  into lore, after asking (undo brings both back).
- **What they don't do**: the book's own kinds behave like the built-in ones
  that aren't people: dialogue, asides and "they" are for characters only.
  Lunaris adds entries of the built-in kinds only; she sees the book's own by
  name in her context ("[spell] Fireball").

## Languages

Story → World → **Languages…** gives a people of the story their own words
([features/languages/](../../src/features/languages/)). It works offline and
without a model. A new language starts from one of six sets of sounds, with
words to hear it by.

- **Dictionary**: type a meaning and a word, or leave the word blank to have
  one made up. **Make words** fills in the common meanings it has none for, all
  or by group ([commonMeanings.ts](../../src/features/languages/commonMeanings.ts)).
  Made-up words are never ones the languages have, codex names or real English
  words (the thesaurus's data tells). A word that means nearly the same is
  pointed out ("It has *bramu* for large"). The number on a row is how often the
  prose uses the word; one in use isn't made anew, only typed over.
- **Sounds**: consonants, vowels, endings and syllable shapes (`CV`, `CVF`), the
  first in each list used most (`makeWords` in
  [languages.ts](../../src/features/languages/languages.ts)). Changing them
  leaves the words there are alone.
- **Grammar and notes** are free text.

In the prose, pointing at one of its words shows what it means, and Ctrl+click
opens the dictionary there. How visible they are follows the setting for codex
names, and a codex name wins over a word spelled the same. Words of one or two
letters aren't marked. Right-click a word to find or make one for it (**Add and
put it in** replaces it, in one undo step) or to add an unknown word to the
language. The spellchecker and proofreading accept the words, and the companion
is told what those in the chapter mean.

The **Name helper** can have a language make the names: two of its words put
together, with their meaning ("Oruvelka: black + river"), or its sounds alone.
Languages are shared by the books of a series (`Project.languages`).

## Facts that change over the story

A detail can read differently later in the book: Status "alive", then "dead"
from chapter 9. An entry's `fields` say how things are at the start; its
`changes` (`FactChange`: a field, a chapter, a value) say a detail reads
differently from that chapter on, in manuscript order, until a later change.
The logic is pure, in [facts.ts](../../src/features/codex/facts.ts).

- **Reading** (`entryAt`, `changeAt`, `codexAt`): each detail takes the latest
  change at or before the chapter. With no changes the entry comes back as
  itself. Changes on chapters no longer in the book, or on details the entry
  no longer has, are ignored rather than lost, so an undo brings them back.
- **The dossier** (the entry's panel and floating cards) shows the details
  **as of** the chapter picked on its strip (`useChapterPick`). Until one is,
  it follows the chapter you're in (`activeChapterId`, kept while on the
  canvas), or starts at the first that names the entry; picking the chapter
  you're in goes back to following, and so does deleting the one picked. Once a
  detail changes, the strip has a place before chapter one, for how things
  are at the start. Editing a value edits whatever is in effect there
  (`setFactAt`): the change, or the starting value.
- **Adding a change**: a detail's name menu has "Changes from Ch N" for the
  chapter in view, or a list of chapters when it already changes there
  (`changeFrom`), starting from what it read just before. Typing in a value
  while looking at a chapter you picked shows a tag on it, "change from ch N
  on". It works after typing too ("only from ch N on"): what's there now
  holds from that chapter, and before it the detail goes back to what it was.
- **Where a detail stands**: a value that comes from a change says so under it,
  "since ch 9" (click to look at that chapter) or "changes here". The name's
  menu lists it over the story: how it starts and each change, to go to, and
  "Remove the change from…" for the one in effect. Renaming a detail takes its
  changes along; removing it removes them (`renameField`).
- **Elsewhere**: Lunaris is given the entries as of the chapter being written
  (`codexAt` in `aiStore` and the panel's "Seeing"). Her detail updates land
  at that chapter too: a detail that has changed by then changes there, not
  at the start (`setFactAt` in `runActions`). Project search finds change
  values (field "Status (later)"), the canvas filter matches them, and Rename
  everywhere replaces in them.
- **Only details change.** The name, other names and summary are one per
  entry.
- **In a series** the story runs on through the books in reading order
  (`storyOrder` in [domain/series.ts](../../src/domain/series.ts)): a change
  in book one still holds in book two, and "At the start" means the start of
  the open book (`bookStart`). Changes in other books are named with their
  book ("since Embers, Ch 3: The Wake"); open that book to go there.

## Family trees and org charts

An entry card's right-click menu offers **Family tree from Mira (6 cards)**
and **Org chart from the Guild (9 cards)** when other cards shown are linked
to it that way. Either lays those cards out in rows below it, as one undoable
move saved in the layout being shown (free or Storyline), then frames them.
The layout is pure, in [treeLayout.ts](../../src/features/canvas/treeLayout.ts).

- **Direction**: links have none on the canvas, so the card you start from is
  the top (the eldest, the leader), and each counted link leads a row down
  from whichever card reached it first. Links between equals keep the two
  side by side in one row, and their children share one branch beneath them.
- **Which links count** (`treeRole`), from their labels' words, ignoring case,
  possessives and "step-", "half-", "great-", "-in-law":
  - a family tree: family words ("mother", "son of", "heir"); equals are
    spouses, siblings and cousins ("married", "half-sister"). When the label
    says nothing, the link's kind does: Family leads a row down, Romance
    sits side by side. Other unlabelled links don't count.
  - an org chart: rank and service ("leads", "serves", "member", "captain",
    "apprentice"); equals are colleagues, partners and co-leaders. Unlabelled
    links count when they touch a faction, as its members.
  - Anything else (rivals, friends, places) is left where it was, as are
    cards the filter hides, chapters and notes.
- **The shape** (`treeLayout`): rows as tall as their tallest card,
  `TREE_ROW_GAP` apart; equals `TREE_PEER_GAP` apart, room for their link's
  label; each branch is centred under the cards it comes from,
  branches `TREE_BRANCH_GAP` apart so subtrees never overlap; cards keep
  their left-to-right order within a row. The starting card stays where it
  is. Cards outside the tree aren't moved out of the way, so a tree can land
  on them: undo, or start from somewhere clearer.

## Several links between two cards

Mira and Voss can be sisters, rivals and classmates at once: each is its own
`Relationship`, with its own label, kind and color. The pair's first link in
`Project.relationships` is its **top link**
([domain/links.ts](../../src/domain/links.ts)); **Make this the top link** in
another one's menu moves it there (`moveLink`).

- **Closed** (the default), the canvas draws only the top link, with how many
  more there are after its label: "sisters +2".
- **Links** on the canvas toolbar, or **View → Show and snap → Fan out links**, opens every
  pair at once (the `canvasLinkFans` preference). The others arch out on
  either side of the top link, between the same two points, and all of them
  can be hovered, clicked, right-clicked and removed like any link.
- **How it's laid out** ([linkFan.ts](../../src/features/canvas/linkFan.ts),
  pure): `fanEdges` runs after the Show menu's filter, so a hidden kind
  leaves the fan and the next link becomes the top one. `fanLayout` spaces
  the lines so a label fits between two of them where the cards are far
  enough apart, then places the labels one by one, the top link's first. Each
  weighs the spots along both sides of its line by what it would cover (other
  labels, other lines, the two cards) and takes the cheapest. Labels lean
  toward their line's color and have a halo, for fans too crowded to keep clear.
- **The small list beside a line**
  ([LinkPairList.tsx](../../src/features/canvas/LinkPairList.tsx)): click a line
  for all the pair's links, the top one first. Click one for its menu, drag it
  by its handle (or use the arrow keys on the handle) to reorder them, or add
  another, or write the note on the two of them. Drawing a line between cards
  already linked opens it ready to type.
  Where lines cross or run together, the click goes to the nearest one
  ([linesAt.ts](../../src/features/canvas/linesAt.ts)), not the one painted
  last, and **Also here** offers the others. The line whose list is open is
  the selected one, so Delete removes that one.
  Clicking elsewhere, Escape, or moving the canvas closes it.
- **Opening and closing** is one number, 0 to 1, in
  [linkFanStore.ts](../../src/features/canvas/linkFanStore.ts), moved a frame
  at a time; only lines in a fan read it. Pressing again midway turns it
  round. With reduced motion (and "animate anyway" off) it jumps.
- **Elsewhere**: the entry panel folds a pair's links into one row; the codex
  bible and rehearsal name each card once, with everything that links it. The
  companion can add a second link when it's given words for it.

## Links that change over the story

Rivals until chapter 12, then allies. A link's own words, kind and color are
how it starts; each of its `steps` says how it stands from a chapter on
([linkSteps.ts](../../src/domain/linkSteps.ts), pure). The rules are those of
an entry's changing details: steps follow their chapters when those move, one
whose chapter is gone is ignored rather than lost, and a series runs on from
book to book.

- **Say it changes**: **+ It changes later** under a pair's links, or **It
  changes later…** in any link's menu
  ([LinkChange.tsx](../../src/features/codex/LinkChange.tsx)): from which
  chapter, the words, the kind. A step already in that chapter isn't offered
  again; click it to change it.
- **Which chapter you see**
  ([storyTimeStore.ts](../../src/features/codex/storyTimeStore.ts)): the one
  you're in, until another is picked. The canvas has a small slider above its
  toolbar, **Links at**, once a link changes in this book, with a tick at
  each change; its × goes back to following. Entry panels follow it too, and
  opening a chapter starts following again. The canvas filter goes by the
  kind a link has at that chapter.
- **On the canvas**, a line that changes later says so under its label,
  "allies from ch. 12" (a pair with several links says it in its list).
- **In the pair view** ([LinkSteps.tsx](../../src/features/codex/LinkSteps.tsx)):
  a bar across the chapters in each stage's color, and the stages. Click one
  to look at it. The link's menu then changes that stage's words, kind and
  color, or removes the change.
- **Who hears what** ([linkTime.ts](../../src/features/codex/linkTime.ts)): the
  companion and a rehearsed character get how a link stands in that chapter
  and what it was just before, never what comes later. A story bible lists
  every change; an appendix follows its **details that change** choice, and
  shows only how links start unless you say otherwise.

## Relationship kinds

A link can have a kind: **Family**, **Romance**, **Ally**, **Rival**, or one
of the book's own ("Debt", "Oath"). Without one it's a plain link, drawn as
links always were. The registry is
[domain/linkKinds.ts](../../src/domain/linkKinds.ts), built like the codex
kinds' (`linkKindsOf`, `linkKindInfo`; `Relationship.kind`,
`Project.linkKinds`). A kind the book no longer has reads as a plain link.

- **Drawn apart by more than color**: each kind has a color and a line
  (`LineStyle`: solid, dashed, dotted, dash and dot, bold).
  Family is amber and bold, Romance rose and dotted, Ally green and dashed,
  Rival violet, dash and dot. `linkStyleVars`
  ([linkStyle.ts](../../src/features/canvas/linkStyle.ts)) sets
  `--link-color`, `--link-dash`, `--link-width` and `--link-cap` on the line
  itself; the canvas CSS draws with them (a plain link falls back to the
  accent), and so must any skin that restyles links (Selene's
  constellations do). `LineSwatch` draws a sample of a kind's line for menus
  and lists.
- **Colors** (`LinkColor`): a tint, which follows the skin, or any color
  picked (`#rrggbb`), the same on every skin. **Color…** in a link's menu
  colors that one link (`Relationship.color`, which wins over its kind's); the
  round button on each row of **Link kinds…** colors a whole kind, the
  built-in ones and the plain link too (`Project.linkKindColors`, shared by a
  series). Both open the same dialog
  ([LinkColorDialog.tsx](../../src/features/linkKinds/LinkColorDialog.tsx)):
  the tints, the colors picked in this book before, our own picker, and the
  way back to the usual one.
- **Setting a kind**: a link's menu (right-click the line, or ⋯ in the
  dossier's Links) lists every kind with its line, the current one checked,
  plus "New kind of link…". The dossier shows a kind's line beside the
  link's label.
- **The book's own kinds**: **Story → World → Link kinds…**
  ([features/linkKinds/](../../src/features/linkKinds/)), or "New kind of
  link…" in a link's menu, which gives the link the kind made. Name (new
  among all kinds, ignoring case), color and line; removing a kind makes its
  links plain, after asking. Each change is an undo step.
- **Filtering**: the canvas's **Show** menu lists the kinds of link after the
  kinds of card, each with its line, so it reads as a legend too. Hiding one
  hides those lines (`filterGraph`'s `hiddenLinks`, matched against each
  edge's `data.linkKind`), not the cards. Kept for the session, like the
  card filter; the Show button counts hidden kinds of both.
- **Screen readers** hear the kind in each line's name ("Link from Mira to
  Voss (rival): old wound").
- Family trees read kinds too (see above). Lunaris isn't given links, so
  kinds don't reach her yet; links she makes are plain.

## Saved views

**Views** on the canvas toolbar saves a named view: a place to look and what
to show there. Views are kept in the project (`Project.views`, a
`SavedView` each), so they travel with the book. The list logic is pure, in
[savedViews.ts](../../src/features/canvas/savedViews.ts).

- **What a view holds**: the canvas point in the middle of the canvas and
  the zoom (not the pan in pixels, so a resized window still lands on it),
  the kinds of card and link hidden, and whether it's the Storyline layout.
- **Going to a view** switches the layout if needed (an undo step, as the
  Storyline button is), sets the filter (`setFilter`), then centres on its
  point. A view is a place to start from, not a lock: pan, zoom and filter
  freely afterwards.
- **The menu** lists the book's views; the one last gone to or saved is
  checked while its filter and layout still show (`showsAsView`). Then
  **Save this view…** (a name, new among the book's views, ignoring case),
  and for the last view used: **Update to this view**, **Rename…** and
  **Delete**. Each is an undo step. Which view was last used is kept for the
  session only (`viewId` in the filter store).
- **A narrow canvas** (a small window with both side panels open): the
  toolbar wraps inside the canvas rather than running under the panel beside
  it, and the minimap hides below 640px wide (a container query on
  `.react-flow`), so the two never overlap.

## Map mode

A region can hold a map: an image as its background, with cards placed over
it (a city, a coast, a ship's decks). **Add a map…** in a region's
right-click menu, or drop an image anywhere on the region, or paste one with
the region selected. The logic is in
[regionMaps.ts](../../src/features/canvas/regionMaps.ts).

- **Kept whole**: maps aren't framed like faces. They're made no larger than
  `MAP_MAX_SIDE` (2400 px) on either side (`shrinkImage`), stored as WebP with
  the project's other images (`Project.images`, `CanvasRegion.map`), and
  shared when two regions use the same picture.
- **The region takes the map's proportions** (`mapRegionSize`: its width
  kept, its height from the map, grown rather than going below the smallest
  region), and resizing keeps them (`keepAspectRatio`).
- **Faded by default** so cards over it read easily; **Fade the map** in the
  menu turns full strength on and off (`mapStrength`). The region's name
  sits on glass above the map. **Change map…** and **Remove map** are there
  too; each is an undo step.
- **Dropping**: regions let the pointer through to the canvas except at their
  name, so a drop finds the region under the pointer (topmost first).
- **Images in use** ([domain/images.ts](../../src/domain/images.ts)): faces, art,
  chapter strips, maps and research pictures all count (`imagesInUse`); a picture nothing shows
  is dropped when pictures change or a region is deleted (`usedImagesOnly`),
  so the images folder never keeps one nobody sees. Undo brings it back.
- Screen readers hear "Region: North, with a map".

## Research shelf

Quotes, pictures and links kept for the book, each attached to the entries
and chapters it's for: beside the codex, not in it. Research isn't the story,
so it's never read as story facts and never sent to the companion. The
shelf is a left-panel mode like Find (the books icon on the rail); the model
is in [domain/research.ts](../../src/domain/research.ts), the panel in
[ResearchShelf.tsx](../../src/features/research/ResearchShelf.tsx).

- **Adding**: **+ Quote** (the words and where they're from; Ctrl+Enter
  adds), **+ Link** (an address and an optional title), **+ Picture** (a
  file), or drop or paste pictures onto the shelf. While the shelf shows one
  entry or chapter, what's added is attached to it. Each is an undo step
  ([researchActions.ts](../../src/features/research/researchActions.ts)).
- **Editing in place**: a quote, its source, a link's title and a picture's
  caption are fields that look like text; an edit is kept on leaving the field
  (or Enter), so it's one undo step. A link's address changes from its menu.
- **Attaching**: chips under each item name what it's attached to (click to
  go there, × to detach), and **+ Attach** offers every chapter (in order) and
  entry (by name). An item can be attached to many things, or none.
  Attachments to something since deleted are skipped, not forgotten, so
  undoing the delete brings them back (`attachmentsOf`).
- **What shows**: everything, what's not attached, or one entry's or
  chapter's research, newest first; **Look for…** searches the words, sources
  and addresses (`shelfItems`).
- **In the dossier**: an entry's research shows under its links (quotes,
  pictures and links at a glance), with a way to the shelf filtered to it.
  Nothing shows when it has none.
- **Links** open in the writer's own browser: only http and https addresses
  are accepted (`cleanUrl`: "example.com" gains "https://"; `javascript:`,
  `file:` and the like are refused) and opened
  ([lib/platform/openUrl.ts](../../src/lib/platform/openUrl.ts)). On the
  desktop that's the Tauri opener plugin, whose capability allows only http
  and https URLs; in a browser tab, a new tab with no way back to Inkwell's.
- **Pictures** are made no larger than `RESEARCH_IMAGE_MAX_SIDE` (1600 px)
  and stored with the project's other images (`ResearchItem.image`); they
  count among the images in use, so one is dropped only once no item shows it.
- Saved with the project (`Project.research`, in project.json).

## Cuttings

For passages that have to go but are too good to lose. Select one and
right-click → **Move to cuttings** (Ctrl+Alt+X, or the Story menu); it leaves
the page and is kept with the book. The drawer is a left-panel mode like
Research (the scissors on the rail); the first cutting opens it, to show where
it went. Cuttings aren't exported, counted in the book's words, or sent to
the companion.

- **Each remembers** its words with their formatting, the chapter it came
  from and when ([cuttings.ts](../../src/features/cuttings/cuttings.ts);
  `Project.cuttings`, in project.json).
- **Put back** inserts it at the cursor of the open chapter, whichever that
  is ([passage.ts](../../src/features/cuttings/passage.ts)). Part of a
  paragraph goes in among the words, with spaces as needed; whole paragraphs
  go between paragraphs, never splitting one. Anything selected stays.
- **Never lost** is the rule. The page and the drawer have separate undos, so
  a passage is kept in both rather than risk neither:
  - Ctrl+Z on the page brings the words back; the drawer keeps its copy.
  - Putting one back leaves its cutting, under **Back in the book**, until
    it's cleared. That list goes by the words really being in the chapter
    (`isBack`), so undoing a put-back moves the cutting up among those still
    out, where Clear doesn't touch it.
  - Undoing something else, or restoring a backup, never takes one away
    (`mergeCuttings`). Deleting one asks first and can be undone.

## Thesaurus

Right-click a word → **Other words for “…”** (Shift+F7, or Story →
At the cursor → Thesaurus). It lists the word's meanings, each with words that mean the same,
close ones, more exact ones, broader ones and opposites (and for verbs,
related ones when there's little else). Pick one to see the sentence with it; **Use** puts it on the page. It works offline and without a
model, in English only.

- Words come in the form the sentence needs: "walked" offers "strolled"
  ([wordForms.ts](../../src/features/thesaurus/wordForms.ts)). The words round
  it decide which meanings come first ("the walk", "to walk").
- Replacing keeps the word's capitals and possessive, puts "a" or "an" right,
  and is one undo step ([spot.ts](../../src/features/thesaurus/spot.ts)). If
  the word has changed meanwhile, nothing happens.
- It follows the book's American or British spelling (House style).
- **Ask the companion** (only for a word on the page) sends the sentence,
  who's speaking (from Dialogue by character, with the codex's summary and
  Voice), the house style and the listed words. The companion picks up to
  three and says why, or says to keep yours. Anything not on the list is
  dropped ([askWord.ts](../../src/features/thesaurus/askWord.ts)).

The words are [Open English WordNet](https://github.com/globalwordnet/english-wordnet)
2026 (CC BY 4.0), built on Princeton WordNet, cut down by
[thesaurus.py](../../scripts/thesaurus.py): names, technical compounds and
slurs are left out. To update it, unpack the release's JSON zip and run
`python -I scripts/thesaurus.py <folder>`. The licence
([LICENSE.txt](../../src/assets/thesaurus/LICENSE.txt)) has to stay with the
data, so it's also inside the file. The file is about 3.4 MB, read the first
time it's needed ([data.ts](../../src/features/thesaurus/data.ts)).
