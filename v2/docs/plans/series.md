# Plan: series (several books, one codex)

Status: **design note** (roadmap Phase 1, item 4). Series support itself is
Phase 5; this records the data shape now, so the codex features built before
then (custom kinds, facts that change over the story, family trees, the
research shelf) don't have to be reworked.

## The shape

A series is a folder holding the shared world, with one book folder each:

```
My Series/
  series.json        title, author, book order, preferences shared by the books
  codex.json         every entry (shared by all books)
  relationships.json links between entries (the world's, not a book's)
  images/            pictures of entries
  research/          the research shelf (Phase 4)
  books/
    <book id>/       today's project folder, minus the shared files above:
      project.json   chapter order and metadata, canvas, notes, regions, goals
      chapters/      prose
      snapshots/, backups/
```

A single book (every project today) is a series of one with the shared files
in its own folder, so nothing about existing projects changes on disk.

## Rules to keep from now on

- **Entries belong to the world, not to a book.** Code that reads the codex
  must not assume every entry appears in this book: who-appears-where already
  works per book (an entry with no appearances here is fine).
- **Links between entries are world-level; links to a chapter or a note are
  book-level.** Today both live in `relationships`; when series arrive they
  split by whether either end is a chapter or note. New link features should
  keep that distinction easy (don't store book-only data on entry-to-entry
  links).
- **Anything "as of" a point in the story names the book too.** Facts that
  change over the story (Phase 4) store `asOf: { book?: Id; chapter: Id }`
  from the start, with `book` left out for single books.
- **Ids are already safe to merge**: `newId` is random, so entries from
  several books never collide.
- **Canvas positions stay per book** (each book has its own story map), and
  regions and notes are book-level.
- **Pinned cards, backups and snapshots stay per book.**

## Later questions

- Does the ideas board belong to the series or a book? (Probably the series.)
- Moving a chapter between books.
- Export: one book, or the whole series as one file.
