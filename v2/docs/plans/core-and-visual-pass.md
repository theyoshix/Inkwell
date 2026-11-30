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

Chapters already have the writing view; notes and regions edit on the card.
Worth deciding: a slimmer chapter inspector on the canvas (synopsis, status,
target, mood, cast) so chapter details don't need the writing view.

## 2. Holes in the core

Most important first.

1. **Importing a manuscript.** There's export (several formats) but no way
   in: a writer with an existing draft (.docx, .md, .txt) can't bring it. Split
   into chapters on headings, then let name spotting suggest codex entries.
2. **Prose linked to the codex.** Names in the editor know nothing: hovering
   "Voss" in a chapter should show his card (face, summary), and a click open
   it. Underlines off by default, hover on.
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

1. Inspector redesign (with field suggestions and "Where they appear").
2. Prose linked to the codex (hover cards in the editor).
3. Manuscript import.
4. Scale check and fixes.
5. Visual polish on outline / timeline / stats, then comments in the prose.
