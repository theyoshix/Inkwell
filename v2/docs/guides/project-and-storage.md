# Projects and storage

Code: [`src/domain/types.ts`](../../src/domain/types.ts),
[`src/features/project/`](../../src/features/project/).

## The model

A `Project` holds everything in memory: `chapterOrder` (manuscript order),
`chapters` and `codex` keyed by id, `relationships`, and canvas positions.
Chapter text is a TipTap JSON document (`Chapter.content`), not HTML, so it
round-trips without loss.

## On disk

```
MyNovel/
  project.json          title, author, chapterOrder, chapterMeta (everything but content), canvas,
                        dictionary, goals, writingLog
  codex.json            { [id]: CodexEntry }
  relationships.json    Relationship[]
  chapters/<id>.json    one TipTap document per chapter
  snapshots/<id>.json   saved versions of that chapter (Snapshot[]), written on change
  images/<id>.webp      card images: entry faces, chapter strips
```

`repository.ts` splits and joins this. `formatVersion: 2` is stored so a
future format change can migrate old projects. Optional project-level fields
(like `dictionary`, `goals`, `writingLog`) are saved in `project.json` automatically.

## Editing and saving

- Every change goes through a `projectStore` action, which calls the internal
  `mutate`. That sets `saveState` to `dirty` and restarts a 1.5 s autosave
  timer. Never `setState({ project })` from outside the store.
- `saveNow` writes everything. Writing only changed chapters is a later
  optimization; `save` already writes one file per chapter, so this is easy to add.
- A project with `location === null` (the starter sample, or a new project
  in the browser) isn't written anywhere until "Save as…".

## Creating and opening

- **New project** ([NewProjectDialog.tsx](../../src/features/project/NewProjectDialog.tsx)):
  pick a parent folder; the project goes in `<parent>/<safe title>/`.
  Creation refuses a folder that already holds `project.json`.
- **Templates** ([templates.ts](../../src/features/project/templates.ts)):
  `blank` and `sample`. Add one by extending `TemplateId`, `TEMPLATES` and
  `createProjectFromTemplate`.
- **Save as…** ([appCommands.ts](../../src/app/appCommands.ts)) asks before
  overwriting an existing project.
- Any change of `project.id` resets the workspace (open chapter, inspector,
  selection) through a subscription in `workspaceStore.ts`. Deleting the open
  chapter or the inspected entry also clears those references.

## Recipes

**Add a field to chapters or codex entries.** Add it to the interface in
`domain/types.ts` (optional, so old projects still load), handle it in the UI,
and you're done: the repository saves whole objects. Only fields on `Project`
itself need a change in `repository.ts`, because the project file is assembled by hand.

## Snapshots

Saved versions of a chapter ([features/snapshots/](../../src/features/snapshots/)).
Take one from the writing view's **Snapshots** button or the binder's right-click menu.

- `snapshotStore` loads a chapter's snapshots on demand and writes the whole
  list to `snapshots/<chapterId>.json` on every change. They're separate
  from the project autosave, so large histories don't slow it down.
- **Restore** always takes a "Before restoring …" snapshot first. If the
  chapter is open, the text is replaced through the editor, so Ctrl+Z also
  undoes it. Otherwise the project store is updated directly.
- A project without a folder keeps snapshots in memory and writes them when
  it gets one ("Save as…").

**Compare** shows what changed between a snapshot and the chapter now
([compare.ts](../../src/features/snapshots/compare.ts), using jsdiff):
paragraphs are matched first, then edited paragraphs are diffed word by word
(added text highlighted, removed text struck through). A paragraph that keeps
less than 40% of its text is shown as removed + added instead of an
interleaved mix. Long unchanged stretches collapse to "… N unchanged
paragraphs …" with one paragraph of context around each change.

## Card images

Entries and chapters can carry a picture (`image` on `CodexEntry` and
`Chapter`: an id). While a project is open, the images themselves are data
URLs in `Project.images`, so unsaved projects (the sample) can have them too.
On disk each is `images/<id>.webp` (PNG where the WebView can't encode WebP).

- Ids come from the content (`imageIdFor`: SHA-256), so the same picture is
  stored once and an existing file is never rewritten.
- `setCardImage` sets or removes a card's picture and drops pictures no card
  uses any more; on save, files in `images/` no card uses are deleted (the
  `fs:allow-remove` capability).
- Images are framed before they're stored ([lib/images](../../src/lib/images/images.ts),
  `cropImage` in ui/crop): a face is 512 px square, a chapter strip 1200 x 300,
  so projects stay small.

