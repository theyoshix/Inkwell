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
  project.json          title, author, chapterOrder, chapterMeta (everything but content), canvas
  codex.json            { [id]: CodexEntry }
  relationships.json    Relationship[]
  chapters/<id>.json    one TipTap document per chapter
```

`repository.ts` splits and joins this. `formatVersion: 2` is stored so a
future format change can migrate old projects. v1 projects (`.json` + HTML
chapters) need an importer, which hasn't been written yet.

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
