# Plan: themed file browser and project library

Status: **done 2026-12-20.** The project library is built (welcome screen,
Phase 6; see guides/project-and-storage.md), and the file browser serves
import, Open, New project, Save as… and exports (guides/import.md). The OS
dialogs remain only as the browser's fallback ("Use the system dialog…") and
on the crash screen. It reaches every drive; browsing reads only names and
projects' own files, and anything else only once chosen. Cues from Notepad Omega's file
explorer: New folder named in place, saving over a file asked in place, the
name field with its type.

## Why

New project, Open and Save as… use the OS folder picker (Tauri dialog plugin),
which is the last piece of native chrome a writer sees regularly.

## Shape

1. **Project library** (the common case): a themed screen listing recent and
   known projects with title, word count, chapter count and last edited. v1 had
   a "Project Dashboard" satellite window that did this. Opening a project
   from here needs no folder picker at all.
2. **Folder and file browser**: a themed dialog that lists folders (and, when
   importing, files of the right types) using the fs plugin (`readDir`), with
   breadcrumbs, quick locations (Documents, Desktop, the Inkwell projects
   folder), a "new folder" button, project folders marked with their title, and
   a preview of a chosen import file (word count, chapters found).

## What to keep compatible now

- All folder picking goes through `ProjectRepository.pickFolder(title)` and
  `pickAndOpen()`. The themed browser replaces their Tauri implementations, and
  callers don't change.
- Keep a **recent projects list** (path, title, last opened) in app settings
  when we add settings storage; the library reads it.
- Permissions: the browser needs `fs:allow-read-dir` (already granted) and,
  for "new folder", `fs:allow-mkdir` (already granted). Reading folders
  outside the user's chosen scope may need the fs plugin's scope configured.

## Open questions

- Default projects folder (e.g. `Documents/Inkwell`)?
- Keep the OS picker as a "Browse with system dialog…" fallback?
