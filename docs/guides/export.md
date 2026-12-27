# Export

Code: [`src/features/export/`](../../src/features/export/),
[`src/ui/files/saveFile.ts`](../../src/ui/files/saveFile.ts) and [`src/lib/platform/saveFile.ts`](../../src/lib/platform/saveFile.ts).

App menu → **Export…** (Ctrl+Shift+E): choose a format, its options, the
chapters to include and whether chapter titles become headings, then pick
where to save.

## Pipeline

```
Project ──buildManuscript──► Manuscript ──writer──► ExportFile ──saveFile──► disk
           (manuscript.ts)    blocks+inlines  (writers/*)  name, mime, bytes   (dialog + fs, or download)
```

1. **`buildManuscript`** turns the selected chapters' TipTap JSON into a small,
   explicit model: blocks (`paragraph`, `heading`, `quote`, `list`, `code`,
   `sceneBreak`) holding inline runs (`text` with bold, italic, underline,
   strike and code flags, `break`, or `note` with its number). Each chapter
   carries its notes' text (`ManuscriptChapter.notes`), and the manuscript
   where they go (`notes`). Writers never see TipTap node names. Trailing
   empty paragraphs are dropped.
   The first chapter going out of each [part](canvas-and-writing.md#parts)
   carries the part's name (`startsPart`). While titles are shown, Word, PDF
   and EPUB give it a page of its own (the EPUB contents nest its chapters
   under it), Markdown a `#` heading and plain text a line in capitals. In the
   dialog a part's box picks all its chapters at once.
2. **A writer** turns the manuscript into an `ExportFile`:

| Format | Writer | Notes |
|---|---|---|
| Word (.docx) | `writers/docx.ts` (`docx` library) | Title page, each chapter on a new page, 12 pt, 1-inch margins, first-line indents, centered `* * *` scene breaks. Page size, font, spacing, header and word count from `DocxOptions`. |
| PDF (.pdf) | `writers/pdf.ts` (`pdf-lib`) + `writers/pdfLayout.ts` | Same layout and settings as Word. Times or Courier (the PDF standard fonts, not embedded). Page numbers on every page after the title page: in the header, or centered at the bottom without one. |
| Print book (.pdf) | `print/printBook.ts` (sets the pages) + `print/printPdf.ts` (`pdf-lib`, draws them) | The inside of a paperback: see [Print book](#print-book). |
| E-book (.epub) | `writers/epub.ts` (`fflate` zip) | EPUB 3: `mimetype` stored first, `content.opf`, `nav.xhtml` table of contents, optional cover, a title page, one XHTML file per chapter. |
| Markdown (.md) | `writers/text.ts` | `#` book, `##` chapters, `###`+ for headings inside chapters; prose characters like `*` are escaped; scene breaks are `* * *`. |
| Plain text (.txt) | `writers/text.ts` | Titles in capitals, blank lines between paragraphs. |

   Writers are loaded with `import()` when used (see `formats.ts`), so the
   large `docx` and `pdf-lib` libraries aren't in the startup bundle.
3. **`saveFile`** ([ui/files/saveFile.ts](../../src/ui/files/saveFile.ts))
   asks where with Inkwell's own browser (`browseForSave`, see
   [import.md](import.md#choosing-the-file-the-themed-file-browser): a name,
   its type, and a question before replacing a file), then writes the bytes
   with the fs plugin (`fs:allow-write-file`, `writeFileAt`). In the browser
   preview it downloads instead. The crash screen keeps the system save dialog
   (`saveFileWithSystemDialog`), since Inkwell's own windows may be down then.

The last-used format is remembered (localStorage `inkwell:export-format`).

## Options

[options.ts](../../src/features/export/options.ts) defines what writers read
besides the manuscript (`ExportOptions`); the dialog's
[ExportOptions.tsx](../../src/features/export/ExportOptions.tsx) edits them.

**Page layout for Word and PDF** (`DocxOptions`, remembered in localStorage `inkwell:export-docx`):

| Setting | Choices |
|---|---|
| Page | US Letter, A4 (1-inch margins either way) |
| Font | Times New Roman, Courier New, Garamond, Georgia, Cambria |
| Spacing | single, 1.5, double |
| Header | "Surname / SHORT TITLE / page" at the top right of every page except the title page |
| Pictures and new pages | off: a manuscript for an agent is words only. The message says what was left out |
| Word count | "about 74,000 words" at the top right of the title page (`approximateWords`: nearest 100 under 10,000, else nearest 1,000) |

Two presets fill these in: **Standard manuscript** (Times, double spaced,
header and word count, the usual submission format) and **Reading copy** (the
default: 1.5 spacing, no header).

**EPUB cover** (`EpubOptions.cover`): the project's, from
[Book details](#book-details). It's added as the `cover-image` item plus a cover page first in reading
order, with the EPUB 2 `<meta name="cover">` that older readers look for.

## Presets

[presets.ts](../../src/features/export/presets.ts): the Export dialog's
settings under a name (`ExportSettings`: format, page layout, chapter titles,
notes, the codex part and what goes in it). Which chapters to export and the
EPUB cover aren't part of one.

- **Built in** (`BUILTIN_PRESETS`):
  - **Submission**: Word in standard manuscript format.
  - **E-book**: EPUB.
  - **Print proof**: a single-spaced PDF with a header on every page.
  - **Paperback**: the inside of a 5.5 × 8.5 in book.
- **The writer's own**: the dialog's "Save as preset…" (a name new among
  all presets, ignoring case). They're kept on this computer for every book,
  in localStorage `inkwell:export-presets`. `loadOwnPresets` checks each
  field and drops anything it can't read. Built-in presets can't be deleted.
- **Which preset is showing** (`presetOf`): the first whose settings export
  the same way as the dialog's (`sameSettings`). Parts a format doesn't use
  don't count: page layout outside Word and PDF, notes placement where a
  format offers only one (`placementFor`), and titles and notes for a bible
  on its own. Change any setting and the choice reads "Your own settings".
- The Layout box's two buttons (Standard manuscript, Reading copy) are
  presets of the page layout alone, and stay.

## Notes

When the chosen chapters have notes, the dialog asks where they go
(`NotePlacement`, remembered in localStorage `inkwell:export-notes`):

| Placement | Word | PDF | EPUB | Markdown, text |
|---|---|---|---|---|
| At the foot of the page (`foot`, the default) | Word's own footnotes | at the foot of the page, under a short rule | pop-up footnotes (`epub:type="footnote"`) | not offered: after each chapter |
| After each chapter (`chapter`) | "Notes" after the chapter | the same | an endnotes section after the chapter | footnote definitions / "Notes" after the chapter |
| At the end of the book (`book`) | a Notes section, by chapter | the same | `notes.xhtml`, in the contents | "Notes" at the end, by chapter |

Endnotes are numbered per chapter, as in the editor. Footnotes at the foot of
the page are numbered through the book in Word and PDF (Word numbers its own
that way; `notesBefore` gives each chapter's offset), so two notes on one
page never share a number. In EPUB, markers and notes link both ways
(`c2-r1`, `c2-n1`). Markdown footnote labels are `[^chapter-n]`, and
Markdown renderers number them themselves; plain text marks notes `[1]`.
Empty notes are left out, numbers and all.

## Print book

Format **Print book (.pdf)** makes the inside of a paperback to upload to
Amazon KDP or another printer. The cover is a separate file, made elsewhere;
the message after exporting gives the page count its spine depends on.

| Setting ([printOptions.ts](../../src/features/export/print/printOptions.ts), remembered in `inkwell:export-print`) | Choices |
|---|---|
| Size | 5 × 8, 129 × 198 mm, 5.25 × 8, 5.5 × 8.5, A5, 6 × 9, 6.14 × 9.21 |
| Font | EB Garamond, Literata, Atkinson Hyperlegible |
| Type size, spacing | 10 to 16 pt; snug, normal, open |
| Straight right edge | on: justified, breaking after dashes too. There's no hyphenation; a line that would need huge gaps stays ragged |
| Every chapter on a right-hand page | on. The title page, parts and first chapter always are |
| Pictures | in color, or in shades of grey for black ink |
| Author and title at the top | on: author on the left pages, title on the right; not on openings |

- **Margins** mirror, and the inside one depends on the page count: a quarter
  inch over [KDP's least](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6)
  (0.375 in up to 150 pages, then 0.5 to 300, 0.625 to 500, 0.75 to 700 and
  0.875 to 828). A wider margin can add pages, so the book is laid out again
  until it's enough.
- **Pages**: no line of a paragraph is left alone at the foot or top of a
  page; the first paragraph of a chapter or scene isn't indented; blank pages
  carry nothing; the count is always even. Outside KDP's 24 to 828 pages, the
  message says so.
- **Pictures** ([Layout](canvas-and-writing.md#layout)) are drawn by
  [pdfPictures.ts](../../src/features/export/print/pdfPictures.ts). One that would
  print under 300 dots to the inch is named in a warning. A full-page picture
  makes every page of the file a little larger than the book: 0.125 in of
  **bleed** on the outside, top and bottom, with the book's own size as the
  `TrimBox`. The message says to tell the printer.
- **Fonts** are embedded whole
  ([embedFace.ts](../../src/features/export/print/embedFace.ts)) from the
  `.woff` files the app ships, all under the Open Font License.
  [truetype.ts](../../src/features/export/print/truetype.ts) reads them,
  kerning and ligatures included, and
  [bookFonts.ts](../../src/features/export/print/bookFonts.ts) picks the file
  for each character: they're split by alphabet (Latin, Cyrillic, Greek,
  Vietnamese). What a font lacks comes from Literata, else it's a "?" and a
  warning.
- **Not yet**: PDF/X (IngramSpark prefers it).

## Book design

How chapters look, in a print book and an e-book (`BookDesign` in
[bookDesign.ts](../../src/features/export/design/bookDesign.ts), remembered in
`inkwell:export-design` and kept in presets). The dialog shows a sample.

| Style | Titles | Brings |
|---|---|---|
| Plain (the default) | centred | asterisks between scenes |
| Classic | spaced capitals | Roman numerals, drop caps, small capitals for the first words, leaves |
| Modern | bold, everything to the left | large numbers, small capitals, dots |
| Quiet | italic, over a fine line | diamonds |
| Storybook | engraved (Marcellus), over a flourish | Roman numerals, drop caps, a star |

Picking a style sets what it brings; numbers, drop caps and the ornament can
then be changed one by one.

- **Numbers** (`numberOver`) count through the whole book, so chapters
  exported alone keep theirs. Prologues, epilogues, interludes and the like
  aren't counted, and a title that already has its number ("Chapter One",
  "4. Ash", "IV") doesn't get another.
- **First paragraphs** (`openingOf` in
  [opening.ts](../../src/features/export/design/opening.ts)): small capitals
  run to four words or the end of a clause. An opening quote hangs in the
  margin beside a printed drop cap. A paragraph that doesn't begin with a
  letter or number, and the codex, are set as usual.
- **Drop caps in print** (`dropped` in pdfLayout.ts) are sized so the letter
  runs from the top of the first line's capitals to the foot of the third
  line, or the second of a two-line paragraph; a one-line paragraph has none.
  In an e-book, paragraphs under 160 characters have none.
- **Ornaments** ([ornaments.ts](../../src/features/export/design/ornaments.ts))
  are paths, not characters, so no font can lack them. In an e-book they're
  inline SVG in the text's own colour, so they follow night mode.
- **E-books** keep the reader's own font, except that Storybook's titles
  bring theirs along (`displayFonts` in formats.ts). Readers may still
  override any of it.

To add a style, add it to `CHAPTER_STYLES`: both writers and the sample read
it from there.

## Book details

File → **Book details…** (also a button in Export) keeps with the project what
a finished book says besides its chapters: `Project.bookDetails`, in
[features/bookDetails/](../../src/features/bookDetails/). Its title and author
are changed here too.

| Detail | Print book | E-book |
|---|---|---|
| Subtitle, publisher | title page | title page; publisher in the file's details |
| ISBN (one for each) | copyright page | copyright page; a valid one identifies the file |
| Copyright | back of the title page, in small type | after the title page |
| Dedication, epigraph | a right-hand page each | a page each |
| Acknowledgements, About the author, Also by | after everything else, set as chapters | the same, and in the contents |
| Cover | not in it: printers want a separate file | the first page |
| The blurb (Story → Revise → Synopsis…) | – | the description stores and readers show |

- A page is there when it has text (`BOOK_PAGES`). A blank line starts a
  paragraph. "Start with the usual wording" fills in the copyright page of a
  novel. An ISBN whose check digit is wrong is pointed out.
- Export's "Pages before and after the story" box leaves all of it out but
  the cover. Word, PDF, Markdown and text are manuscripts, so they never have
  it.
- **The cover** is one of the project's images (`images/<id>.jpg` or `.png`),
  so it's saved, encrypted and undone like the others; restoring a backup
  keeps the one there now. A file over 6 MB is kept as a JPEG no longer than
  2560 pixels, and the window says so.
- A new book in a series starts with the open one's publisher and About the
  author.

## Pictures and new pages

Placed in [Layout](canvas-and-writing.md#layout), and carried by the manuscript as
blocks (`PictureBlock` and `pageBreak`), with the pictures' data in
`Manuscript.images`. `platesBefore` counts the full-page pictures at a chapter's
start, which go before its title.

| Format | What it does |
|---|---|
| Print book | everything, as Layout shows it |
| E-book | `<figure>` with its caption and alt text, always in color; a full page gets a screen of its own; a missing description is a warning |
| Word, PDF | only with **Pictures and new pages** on |
| Markdown, text | left out, with a warning |
| Markdown folder | `![description](pic_…)` and `<!-- new page -->`, which come back with their size and caption |

## Preview

**Preview…** in the Export dialog (print books and e-books) shows the finished
book page by page, with the dialog's settings, before anything is saved. Code:
[preview/](../../src/features/export/preview/). ← and → (or Page Up and Page
Down) turn pages, Home and End go to the first and last, and the bar goes to a
page number or a chapter.

- **Print book**: two facing pages, as the book lies open, or one large page.
  `setPrintBook` ([printBook.ts](../../src/features/export/print/printBook.ts))
  sets every page (glyphs, lines and ornaments in their places); `toPrintPdf`
  draws that in the PDF and `drawPage` on a canvas. `drawPage` uses the glyphs'
  own shapes (`outline` in truetype.ts), not the browser's text, so the preview
  can't differ from the file. The page count, inside margin and warnings are
  under the pages.
- **E-book**: `readEbook` takes the finished `.epub` apart again, in its own
  reading order, and `ebookDocument` sets it in columns the size of a screen
  (`SCREENS`: an e-reader, a phone), a column to a page. It shows in a
  sandboxed frame with no scripts. Text size can be changed, and the preview
  keeps its place in the chapter (`samePlace`). Real readers bring their own
  font and size, so pages break differently there; the window says so.
- The [Layout](canvas-and-writing.md#layout) view is built from the same parts:
  `PageBar`, `PageCanvas`, `usePageKeys`, `usePictures` and `useEbookPages`.
- The names in "Go to" are `LayoutParagraph.starts` in print and each file's
  title in an e-book.
- Word, the ordinary PDF, Markdown and text have no preview.

## PDF layout

PDF has no word processor to flow text, so Inkwell lays it out itself:

1. `manuscriptParagraphs` (pdfLayout.ts) turns the manuscript into layout
   paragraphs: styled runs plus size, alignment, indents, spacing, page breaks
   and list markers. It mirrors the Word writer: title page, chapters a third
   of the way down a new page, first-line indents, centered `* * *`.
2. `layoutParagraphs` breaks lines (greedy, at spaces; words longer than a line
   are split) and pages (headings are never left alone at the bottom). It only
   needs a `measure(text, style, size)` function, so tests use a fake one.
   A run can carry a footnote: it's set at the foot of the page its line
   lands on, under a 1.5-inch rule (`PlacedRule`), and a line whose notes
   wouldn't fit under it moves to the next page with them. Superscript runs
   (`sup`) are set at 60% size and raised. A word in more than one style
   stays on one line.
   A `Look` says how it's set: `manuscriptLook` for the ordinary PDF, or a
   book's, which adds mirrored margins, justified lines and right-hand starts.
3. `toPdf` measures with the real fonts, draws every placed piece, underlines,
   strikes and rules, and adds page numbers.

The standard fonts only cover Western European text (WinAnsi). Look-alikes
replace a few characters (non-breaking spaces, special hyphens); anything else
becomes "?", and the export finishes with a warning listing what was replaced
(`ExportFile.warnings`, shown in the "Exported" message). Word export keeps
every character. Embedding a full Unicode font is the fix if that's needed.

## The codex: appendix or series bible

The Export dialog's **Codex** choice ([codexBible.ts](../../src/features/export/codexBible.ts))
leaves the codex out (the default), adds it after the chapters, or exports
only the codex as a bible: "<series>: Series Bible", or "<book>: Story Bible"
for a book that isn't in a series. Either way it's ordinary manuscript
chapters, so every format prints it.

- **Shape** (`bibleChapters`): one chapter per kind that has entries, in the
  kinds' order (`kindsOf`), titled by the kind's plural ("Characters"). Entries
  of a kind the book no longer has go last, under "Other". Within a kind,
  entries are sorted by name, and nameless ones are left out. Each entry
  gives its name (a level-2 heading), "Also called …", its summary paragraphs,
  its details ("**Role:** Heroine"), and its connections to other entries in
  the bible ("Captain Voss (Rival: hunts her)"). A bible on its own also
  lists the writer's notes on linked pairs (`pairNotes`); an appendix never does.
  Links that change over the story follow the same choice as details that do.
- **Back matter** (`ManuscriptChapter.backMatter`): these chapters keep their
  titles even when "Chapter titles as headings" is off; every writer checks
  `m.includeTitles || ch.backMatter`.
- **Details that change** (`FactsShown`, see features/codex/facts.ts):
  `start` shows them as they start, and `end` as they stand after the last
  chosen chapter (`endChapter`), or the book's last. `all` shows the
  starting value with each change listed under it ("From Ch 2: Ashfall:
  Hunted"; `chapterLabel` names chapters of other books in a series). The
  dialog asks only when some included entry has changes.
- **Choosing** (`BibleChoice`, `CodexOptions`): kinds, details to leave out
  (by name, any case) and, for an appendix, "Only entries that appear in the
  chosen chapters" (mentions, by `findAppearances`). Links to entries left out
  are dropped too, so an appendix never names them. The defaults
  (`defaultBibleChoice`) differ because the readers differ:
  - an appendix is for readers: details as they start, only the entries in
    the chosen chapters, and Secret and Truth left out (`SPOILER_DETAILS`);
  - a bible on its own is for the writer: everything, with every change.
- Not yet: entries' pictures (the PDF layout has no images).

## Beta readers

File → Beta readers… ([features/betaReaders/](../../src/features/betaReaders/))
sends the book out for comments and brings the comments back as prose comments.

- **The readers' copy** (`saveReadersCopy`): the Word export of the whole book
  with chapter titles and footnotes, plus `DocxExtras.forReaders`. That adds
  comments-only protection (`w:documentProtection w:edit="comments"`), which
  Word and LibreOffice honor and Google Docs ignores. It also bookmarks each
  chapter title as `iw_<chapter id>` (`chapterBookmark`, in manuscript.ts so the
  reader needn't load the docx library).
- **Reading a returned copy** (`readReturnedDocx`, readReturned.ts, pure): it
  unzips `document.xml`, `comments.xml` and `commentsExtended.xml`, and walks
  the body paragraphs (not those in text boxes). Text a reader inserted with
  tracked changes is left out and text they deleted is kept, so each paragraph
  reads as it was sent. The changes themselves are kept beside it, for
  [Your editor](#your-editor). Chapters start at an `iw_` bookmark, or at a Heading 1
  when the bookmarks were lost (Google Docs). Each comment records its
  chapter, paragraph and character offsets, plus the quoted passage. Replies
  (`w15:paraIdParent`) are added to the comment they answer as
  "Name: text", and `w15:done` sets resolved.
- **Placing** (`placeComments`, placeComments.ts, pure): finds the chapter by
  its bookmark, else by a unique title. The paragraph is found by its exact
  words and how many times those words came before it, so a book edited since
  still works. A comment on a point covers the word there. If the paragraph
  changed, it searches for the quoted passage. If that fails too, the comment
  goes on the chapter's first word as "On “passage”: …" (`exact: false`).
  Comments on the title page, or on a chapter no longer in the book, are
  counted as unplaced and left out.
- **Adding** (`addReaderComments`): places the comments again against the book
  as it is now, snapshots each chapter it touches ("Before beta readers'
  comments"), then writes the marks with `withComments` through
  `putChapterText`. That goes through the editor when the chapter is open, so
  Ctrl+Z undoes it. Author is `reader:<name>`. A comment a chapter already has
  (same reader, words and time) isn't added twice.
- The dialog lists the readers and the counts per chapter, plus how many
  comments are inexact or unplaced, before anything is added.

## Your editor

File → Your editor… ([features/editorEdits/](../../src/features/editorEdits/))
sends the book to an editor as a Word file and brings their tracked changes back
to accept or reject one at a time in the text. Nothing in a chapter changes
until a change is accepted.

- **The copy** (`saveEditorCopy`): the Word export with `DocxExtras.forEditor`,
  which bookmarks the chapters as for readers and turns Track Changes on
  (`w:trackRevisions`), with no lock. It uses the page layout last used for Word.
- **Reading changes** (`changesIn`, betaReaders/trackedChanges.ts, pure): the
  same reader as for comments gives each chapter's text in pieces: the same, put
  in (`w:ins`, `w:moveTo`) or taken out (`w:del`, `w:moveFrom`), and whether each
  paragraph's end was put in or taken out. Pieces by one person that touch are
  one change, a change inside a word is the whole word, and text put in and
  taken out again is ignored.
- **What's left out**: changes to formatting and footnotes, to the title page,
  and to a chapter that isn't in the book. The dialog says so before the review
  starts, and lists new chapter titles for the writer to type in.
- **Where changes are kept**: `Project.editorEdits`, each with the paragraphs it
  touches as they were sent, what it takes out and puts in, and what was
  decided. Project undo leaves them alone (`keepLive`), as it does prose.
  Bringing the same file back adds only what the review doesn't have.
- **Finding the place** (`findEdit`, pure): the paragraph with the same words,
  else the most alike (at least half), with its neighbours to tell repeats apart;
  then the two are lined up word by word (`lineUp`). The words a change takes
  out must all still be there together, and one that only puts words in needs a
  word beside it. Otherwise it isn't found: the dialog lists it to do by hand.
- **Making a change** (`applyEdit`): whole paragraphs come and go as paragraphs,
  "* * *" becomes a scene break, and a comment on replaced words stays.
- **In the text** (`EditorEdits`, editsExtension.ts): decorations that follow the
  text as it's edited. `EditsBar`, over the page, shows the change with the words
  round it, and Accept, Reject, Accept all for the chapter and the way to the next
  chapter. An accepted change is a step in the page's own undo, and undoing it
  puts the change back in the review (`followHistory`).
- **Accept all** in the dialog (`acceptWholeBook`) does the whole book, taking a
  snapshot of each chapter first ("Before your editor's changes").

## Recipes

**Add a format**: write `toX(m: Manuscript): ExportFile | Promise<ExportFile>`
in `writers/`, add an entry to `EXPORT_FORMATS`, and add a test to
`export.test.ts` that unpacks or reads the output.

**Support a new editor node** (a table, say): add a block kind in
`manuscript.ts`, map it in `blocksOf`, and handle it in each writer. TypeScript
flags any writer whose `switch` misses it.

## Not yet

- Series metadata for EPUB.
