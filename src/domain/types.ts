/**
 * Core domain model. Everything persisted to disk is described here, so the
 * on-disk format and the UI never drift apart.
 */
import type { JSONContent } from '@tiptap/react'

/** Stable identifier for chapters, codex entries, relationships and projects (e.g. `ch_1a2b3c4d`). */
export type Id = string

/** Where a chapter is in the writing process. Drives the binder's status dot. */
export type ChapterStatus = 'draft' | 'revising' | 'done'

/** Intended emotional tone of a chapter. Optional; passed to Lunaris as context. */
export type ChapterMood =
  | 'tense'
  | 'melancholy'
  | 'euphoric'
  | 'mysterious'
  | 'dread'
  | 'wonder'

/** One chapter of the manuscript. Its `content` is saved to its own file on disk. */
export interface Chapter {
  id: Id
  title: string
  synopsis: string
  status: ChapterStatus
  mood?: ChapterMood
  /** TipTap document. Stored as JSON (not HTML) so it round-trips losslessly. */
  content: JSONContent
  wordCount: number
  /** The part it's in (an id in `Project.parts`). Read through `bookSections` (features/parts), which settles gaps. */
  part?: Id
  /** A wide image across the top of the chapter's card (an id in `Project.images`). */
  image?: Id
  /** Planned length in words, set in the outline. No target when missing. */
  target?: number
  /**
   * When the chapter happens in the story, as a number on the writer's own
   * scale (usually days: 1, 2.5, -40 for a prologue long before). Orders the
   * timeline; missing means "not placed yet".
   */
  storyDay?: number
  /** Free-text "when", shown with the day, e.g. "Dusk" or "Spring, year 412". */
  storyTime?: string
  /**
   * One-line summaries of the chapter's scenes, by scene key: `opening` for
   * the scene before the first break, else the break's id (see features/scenes).
   */
  sceneSummaries?: Record<string, string>
  /** Plot threads the whole chapter carries (ids in `Project.threads`). */
  threads?: Id[]
  /** Plot threads single scenes carry, by scene key (as `sceneSummaries`). */
  sceneThreads?: Record<string, Id[]>
  /** What the writer plans for a plot thread in this chapter, by thread id (the plot grid's cells). */
  plotNotes?: Record<Id, string>
  /** Whose eyes the chapter is seen through: a codex entry's id (see features/pov). */
  pov?: Id
  /** Scenes seen through someone else's eyes, by scene key (as `sceneSummaries`); the rest follow `pov`. */
  scenePov?: Record<string, Id>
  /** Where this chapter is in each revision pass, by pass id (see features/revision). */
  passes?: Record<Id, ChapterPass>
}

/** A part or act of the book: a heading over a stretch of its chapters. */
export interface Part {
  id: Id
  /** What it's called ("Part One", "The Crossing"). */
  title: string
}

/** One chapter's progress in one revision pass. */
export interface ChapterPass {
  /** Checklist items ticked off (ids in the pass's `items`). */
  checked?: Id[]
  /** Marked done as a whole (a pass with no checklist). */
  done?: boolean
}

/** The kinds every project has: people, things, places, groups, lore. */
export type BuiltinKind = 'character' | 'item' | 'location' | 'faction' | 'lore'

/** A kind the writer made for this book ("Spell", "Ship"): `kind_` and a short id. */
export type CustomKindId = `kind_${string}`

/** What a codex entry is: one of the built-in kinds, or one of the project's own (see `Project.kinds`). */
export type CodexKind = BuiltinKind | CustomKindId

/** The shapes an entry's face can be cut to (a chapter's wide strip aside). */
export type FaceShape = 'circle' | 'rounded' | 'diamond' | 'hexagon' | 'octagon'

/**
 * A kind of codex entry the writer made for this book. Behaves like the
 * built-in ones that aren't people (no dialogue, no pronouns): its own name,
 * tint, face shape and the details worth suggesting for it.
 */
export interface CustomKind {
  id: CustomKindId
  /** Its name, singular ("Spell"). */
  label: string
  /** Its tint, from the same set regions use. */
  color: RegionColor
  shape: FaceShape
  /** Details offered as one-click adds on its entries ("Cost", "Range"). */
  fields: string[]
}

/**
 * A codex entry: a character, item, place, faction or piece of lore.
 * The context engine sends relevant entries to Lunaris (see buildContext).
 */
export interface CodexEntry {
  id: Id
  kind: CodexKind
  name: string
  /** Other names the entry is mentioned by in prose (nicknames, titles). */
  aliases: string[]
  summary: string
  /** Free-form details, e.g. "Voice & Tone", "Ruling Power", "Climate": how they are at the start of the book. */
  fields: Record<string, string>
  /** When they were born, in the story's calendar: their age follows (features/calendar). */
  born?: StoryDate
  /** Details that change as the story goes on ("Status: dead", from chapter 9). See features/codex/facts.ts. */
  changes?: FactChange[]
  /** The other cards it's linked with, in the writer's own order; any not in it come after, as they were made. */
  linkOrder?: Id[]
  /** Always include in AI context, regardless of mentions. */
  pinned?: boolean
  /** The entry's picture (an id in `Project.images`): a portrait, a crest, a view. */
  image?: Id
  /** Wide art across the top of its panel (an id in `Project.images`). */
  art?: Id
  /** Which slice of the art shows, 0 (its top) to 100 (its bottom); the middle without it. */
  artAt?: number
}

/** A detail of an entry that reads differently from a chapter on. */
export interface FactChange {
  id: Id
  /** The detail it changes (a key of `fields`). */
  field: string
  /** From this chapter on (in manuscript order), until a later change. */
  chapterId: Id
  value: string
}

/**
 * A saved version of one chapter's text. Stored outside the project file
 * (`snapshots/<chapterId>.json`), so they don't slow down normal saves.
 */
export interface Snapshot {
  id: Id
  chapterId: Id
  /** ISO timestamp. */
  takenAt: string
  /** Writer's label, or an automatic one like "Before restore". */
  label: string
  /** Chapter title at the time. */
  title: string
  content: JSONContent
  wordCount: number
  /**
   * Taken automatically: how the chapter stood when this sitting (session)
   * first changed it. The id is the sitting's; see features/snapshots/sessions.ts.
   */
  session?: string
}

/**
 * A link between two codex entries, or between two chapters, drawn as a line
 * on the canvas. The label is optional (links don't need words). Two cards can
 * have several (sisters, and rivals too): see domain/links.ts.
 */
export interface Relationship {
  id: Id
  from: Id
  to: Id
  label: string
  /** What kind of link it is (family, rival…), drawn in its own line; none is a plain link. See domain/linkKinds.ts. */
  kind?: LinkKind
  /** The writer's note on the two cards, kept on one of their links (`pairNote` and `setPairNote` in domain/links.ts). */
  note?: string
  /** How it changes as the story goes on; its own words, kind and color are how it starts. See domain/linkSteps.ts. */
  steps?: LinkStep[]
  /** This one link's own color; without it, its kind's. */
  color?: LinkColor
  /** The side of `from`'s card the line leaves from, if the writer drew it from one (else the facing side). */
  fromSide?: CardSide
  /** The side of `to`'s card the line arrives at, if the writer drew it to one. */
  toSide?: CardSide
}

/** How a link stands from a chapter on, until a later step. */
export interface LinkStep {
  id: Id
  /** From this chapter on, in story order. */
  chapterId: Id
  label: string
  kind?: LinkKind
  color?: LinkColor
}

/** The kinds of link every book has. */
export type BuiltinLinkKind = 'family' | 'romance' | 'ally' | 'rival'

/** A kind of link the writer made: `link_` and an id safe in CSS class names. */
export type CustomLinkKindId = `link_${string}`

/** A kind of link: built in, or the book's own. */
export type LinkKind = BuiltinLinkKind | CustomLinkKindId

/** A link's color: one of the tints, which follow the skin, or one the writer picked (`#rrggbb`), the same on every skin. */
export type LinkColor = RegionColor | `#${string}`

/** How a kind of link's line is drawn, so kinds differ by more than color. */
export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'dash-dot' | 'bold'

/** A kind of link the book adds ("Debt", "Oath"). */
export interface CustomLinkKind {
  id: CustomLinkKindId
  label: string
  color: LinkColor
  line: LineStyle
}

/** A named canvas view: where to look, and which kinds of card and link to show. */
export interface SavedView {
  id: Id
  name: string
  /** The canvas point at the middle of the view, and the zoom (so a resized window still lands on it). */
  center: { x: number; y: number; zoom: number }
  /** Kinds of card hidden (the canvas filter's card types). */
  hidden: string[]
  /** Kinds of link hidden (link kind ids, or "link" for plain links). */
  hiddenLinks: string[]
  /** Whether it's a view of the Storyline layout rather than the free one. */
  storyline: boolean
}

/** A book of a series, as the series lists it (see domain/series.ts). */
export interface SeriesBook {
  /** The book's project id (its folder under books/ is named after it). */
  id: Id
  title: string
  /** Its chapters in order, with their titles: enough to place facts and research from it while another book is open. */
  chapters: { id: Id; title: string }[]
}

/** The series a book belongs to: kept in memory on the book, saved as series.json (see domain/series.ts). */
export interface SeriesInfo {
  id: Id
  title: string
  /** The books in reading order. */
  books: SeriesBook[]
}

/** A passage cut from a chapter and kept in the drawer. See features/cuttings/cuttings.ts. */
export interface Cutting {
  id: Id
  /** The passage: whole paragraphs, or for part of one (`inline`) the words with their formatting. */
  content: JSONContent[]
  /** Part of a paragraph, put back among the words of another. */
  inline?: true
  /** Its words alone, one paragraph per line: shown, searched, and looked for in the book. */
  text: string
  /** The chapter it came from, and its title then (the chapter may be deleted since). */
  chapterId: Id
  chapterTitle: string
  /** When it was cut (ISO time). */
  cut: string
  /** The chapter it was last put back into from the drawer. */
  putBackIn?: Id
}

/** Some words an editor put in, and how they look. A line break in them is `\n`. */
export interface EditorEditRun {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
}

/**
 * A tracked change from a returned Word file, for the writer to accept or
 * reject. It says where it goes by the words that were sent, not by a
 * position, so it's found again as the chapter changes (features/editorEdits).
 */
export interface EditorEdit {
  id: Id
  chapterId: Id
  /** Who made it, and when (ISO, or '' when the file doesn't say). */
  author: string
  date: string
  /** The paragraphs it touches, as they were sent: usually one. */
  paras: string[]
  /** The paragraphs before and after those, shortened, to tell repeats of a paragraph apart. */
  around: [string, string]
  /** What it takes out: from a character of the first paragraph to one of the last. */
  from: number
  to: number
  /** What it puts there, a paragraph at a time: the first and last join what's around them. */
  insert: EditorEditRun[][]
  /** What the writer decided; missing while it waits. */
  status?: 'accepted' | 'rejected'
}

/** What was noted while reading a chapter for the whole-book read-through (features/bookRead). */
export interface ReadNote {
  /** `open`: a question raised; `close`: one settled; `card`: the text goes against a codex entry. */
  kind: 'fact' | 'event' | 'open' | 'close' | 'card'
  note: string
  /** The words it rests on, as they stand in the chapter; '' when they weren't found. */
  quote: string
  /** For `card`: the entry. */
  entryId?: Id
}

/** What a whole-book read-through can find. */
export type FindingKind = 'contradiction' | 'card' | 'hole' | 'thread'

/** A passage a find points at: a chapter, and the words in it ('' for the chapter as a whole). */
export interface FindingPlace {
  chapterId: Id
  quote: string
}

/** Something a whole-book read-through found, and what the writer did with it. */
export interface BookFinding {
  id: Id
  kind: FindingKind
  note: string
  places: FindingPlace[]
  /** The codex entry the text goes against. */
  entryId?: Id
  /** `dismissed`: set aside, and left out of later reads; `noted`: left in the margin. */
  status?: 'dismissed' | 'noted'
}

/** The whole-book read-through: what was noted in each chapter (with a fingerprint of its text then), and what came of it. */
export interface BookRead {
  notes: Record<Id, { hash: string; notes: ReadNote[] }>
  findings: BookFinding[]
  /** When it last finished (ISO). */
  readAt?: string
}

/** What a piece of research is: words from somewhere, a picture, or a web page. */
export type ResearchKind = 'quote' | 'image' | 'link'

/**
 * A piece of research on the shelf: kept beside the codex, not in it, and
 * attached to the entries and chapters it's for. See domain/research.ts.
 */
export interface ResearchItem {
  id: Id
  kind: ResearchKind
  /** The quote itself; a link's title; an image's caption. May be empty for links and images. */
  text: string
  /** Where a quote is from (a book and page, a person). */
  source?: string
  /** A link's address (http or https). */
  url?: string
  /** An image's id in `Project.images`. */
  image?: Id
  /** The codex entries and chapters it's for, in the order it was attached. */
  attachedTo: Id[]
  /** When it was put on the shelf (ISO time). */
  added: string
}

/** A side of a canvas card, where links attach. */
export type CardSide = 'top' | 'right' | 'bottom' | 'left'

/** Where cards sit on the workspace canvas. Missing ids get auto-placed. */
export interface CanvasLayout {
  /** The writer's free layout. Never changed by organizing. */
  positions: Record<Id, { x: number; y: number }>
  /** Cards not placed yet start close together (canvas/startSpots.ts). Missing in books arranged before that. */
  close?: boolean
  /** Organized by chapter: chapters on a spine in story order, entries under their chapters. */
  organized?: boolean
  /** The writer's adjustments to entries in the organized layout (kept apart from `positions`). */
  organizedPositions?: Record<Id, { x: number; y: number }>
}

/**
 * Something the writer told the companion to remember (features/memory):
 * only ever added with their OK, and seen and deleted in Settings.
 */
export interface CompanionMemory {
  id: Id
  text: string
  /** When it was remembered (ms since 1970). */
  at: number
}

/** A free note on the canvas: a thought, a reminder, a question. Not part of the codex. */
export interface CanvasNote {
  id: Id
  /** What it says (plain text; line breaks kept). */
  text: string
}

/** A region's tint (each borrows a kind's color token, or a neutral one). */
export type RegionColor = 'plain' | 'rose' | 'amber' | 'green' | 'violet' | 'blue'

/**
 * A named area behind cards on the canvas. Its place is in `canvas.positions`
 * like a card's; which cards are in it is decided by where they are, never stored.
 */
export interface CanvasRegion {
  id: Id
  /** Its name (may be empty). */
  label: string
  color: RegionColor
  /** Width and height in canvas units. */
  size: { w: number; h: number }
  /** A map drawn as its background (an id in `Project.images`): cards placed over it. See features/canvas/regionMaps.ts. */
  map?: Id
  /** How strongly the map shows: faded (the default, so cards over it read easily) or at full strength. */
  mapStrength?: 'faded' | 'full'
}

/** What a finished book says about itself beyond its chapters. Each is absent until it's filled in. */
export interface BookDetails {
  subtitle?: string
  publisher?: string
  /** The paperback's ISBN, as typed. */
  isbn?: string
  isbnEbook?: string
  /** The cover's image: an id in `Project.images`. */
  cover?: Id
  /** Pages before the story, as plain text (a blank line starts a paragraph). */
  copyright?: string
  dedication?: string
  epigraph?: string
  /** Pages after it. */
  acknowledgements?: string
  aboutAuthor?: string
  alsoBy?: string
}

/** A whole project as held in memory. See repository.ts for how it's split into files on disk. */
export interface Project {
  formatVersion: 2
  id: Id
  title: string
  author: string
  /**
   * The series this book belongs to, if any: its world (codex, links between
   * entries, kinds, research, dictionary, house style) is shared with the
   * series' other books. See domain/series.ts.
   */
  series?: SeriesInfo
  /** Manuscript order. Chapter bodies live in their own files on disk. */
  chapterOrder: Id[]
  chapters: Record<Id, Chapter>
  /** Parts or acts, in reading order; absent when the book has none. See features/parts/parts.ts. */
  parts?: Part[]
  codex: Record<Id, CodexEntry>
  /** The book's own kinds of entry, in the order menus list them (after the built-in ones). */
  kinds?: CustomKind[]
  /** The book's own kinds of link, in the order menus list them (after the built-in ones). */
  linkKinds?: CustomLinkKind[]
  /** Colors the writer gave the built-in kinds of link (`link` is the plain one) in place of their usual ones. */
  linkKindColors?: Partial<Record<BuiltinLinkKind | 'link', LinkColor>>
  /** Saved canvas views: a named place to look and what to show there. See features/canvas/savedViews.ts. */
  views?: SavedView[]
  /** The research shelf, newest last: quotes, images and links, attached to entries or chapters. See domain/research.ts. */
  research?: ResearchItem[]
  /** Passages cut from the chapters and kept, oldest first. See features/cuttings/cuttings.ts. */
  cuttings?: Cutting[]
  /** Tracked changes brought back from an editor, in reading order, until the review is finished (features/editorEdits). */
  editorEdits?: EditorEdit[]
  /** What the companion noted and found reading the whole book (features/bookRead). */
  bookRead?: BookRead
  relationships: Relationship[]
  /** Notes on the canvas, by id. Links may join them to any card. */
  notes?: Record<Id, CanvasNote>
  /** Regions on the canvas, by id. Shown in the free layout only. */
  regions?: Record<Id, CanvasRegion>
  /** The ideas board: brainstorming kept apart from the story map. */
  ideas?: IdeasBoard
  /** Plot threads by id: storylines tagged on chapters and scenes (features/threads). */
  threads?: Record<Id, PlotThread>
  /** A story structure shown beside the outline, and which chapter hits each beat (features/structure). */
  structure?: StoryStructure
  /** Synopses of the whole book, one per length, as the writer keeps them (features/synopsis). */
  synopses?: Partial<Record<SynopsisKind, string>>
  /** The finished book: its subtitle, cover, ISBNs, and the pages before and after the story (features/bookDetails). */
  bookDetails?: BookDetails
  /** Revision passes, in the order they're worked through (features/revision). */
  passes?: RevisionPass[]
  /** How this book spells and punctuates: followed by spelling, proofreading, word watch and the companion (features/style). */
  houseStyle?: HouseStyle
  /** Words and phrases the writer wants to keep an eye on, lower case (features/wordwatch). */
  watchWords?: string[]
  /**
   * Who says a line of dialogue, where the writer corrected it: line key (see
   * features/dialogue) to a character's id, or '' for nobody.
   */
  dialogueSpeakers?: Record<string, Id>
  /**
   * Keep every chapter mirrored as a Markdown file in the project folder's
   * `markdown/` folder, for other editors or version control (features/markdownSync).
   */
  markdownSync?: boolean
  canvas: CanvasLayout
  /**
   * Card images by id, as data URLs while the project is open. On disk each is
   * `images/<id>.webp` (see repository.ts); ids come from their content.
   */
  images?: Record<Id, string>
  /** The story's own calendar: what its days, months and years are called (features/calendar). */
  calendar?: StoryCalendar
  /** The date story day 1 of this book falls on. Missing: the first day of year 1. */
  dayOne?: StoryDate
  /** Languages of the story's world: their sounds and dictionaries (features/languages). */
  languages?: Language[]
  /** Words the spellchecker accepts in this project only (invented names, slang). */
  dictionary?: string[]
  /** Capitalised words the writer said aren't names, so they're never offered for the codex again. */
  notNames?: string[]
  /** What the companion remembers about this book, when memory is on (features/memory). */
  memories?: CompanionMemory[]
  /** Opt-in: the companion conversation about this book is kept in its folder (`chat.json`) between sessions. */
  keepChat?: boolean
  /** The writer's targets. Every goal is optional. */
  goals?: WritingGoals
  /**
   * Net words written per local day, keyed `YYYY-MM-DD`. Negative on days of
   * heavy cutting. Kept in the project so it travels with it.
   */
  writingLog?: Record<string, number>
}

/** A month of the story's calendar. */
export interface StoryMonth {
  id: Id
  name: string
  days: number
}

/** The story's own calendar. Every year is the same length. */
export interface StoryCalendar {
  months: StoryMonth[]
  /** Names of the weekdays, in order; empty for none. */
  weekdays: string[]
  /** Which weekday the first day of year 0 is, as an index: where the week falls. */
  weekdayShift: number
  /** Written after the year ("AC"). */
  era?: string
}

/** A date in the story's calendar. Only the year when that's all that's known. */
export interface StoryDate {
  year: number
  /** A month's id. */
  month?: Id
  day?: number
}

/** The sounds a language's words are made of. The earlier in a list, the more a sound is used. */
export interface LanguageSounds {
  consonants: string[]
  vowels: string[]
  /** What can close a syllable; empty uses the consonants. */
  endings: string[]
  /** Syllable shapes: `C` a consonant, `V` a vowel, `F` an ending ("CVF"). */
  shapes: string[]
  /** Fewest and most syllables in a word. */
  syllables: [number, number]
}

/** A word of a language, and what it means ("river, stream"). */
export interface LanguageWord {
  id: Id
  word: string
  meaning: string
}

/** A language of the story's world. */
export interface Language {
  id: Id
  name: string
  sounds: LanguageSounds
  words: LanguageWord[]
  /** Grammar and anything else, as the writer's notes. */
  notes: string
}

/** A plot thread: a storyline (a mystery, a romance, a feud) followed through the book. */
export interface PlotThread {
  id: Id
  name: string
  /** Its color in tags and the timeline (the region tints). */
  color: RegionColor
}

/** The story structures Inkwell comes with (see features/structure/builtins.ts). */
export type BuiltinStructureId = 'threeAct' | 'fiveAct' | 'sevenPoint' | 'beatSheet' | 'journey' | 'circle' | 'fourTurns' | 'crises' | 'romance' | 'mystery'

/** A structure of the writer's own. */
export type OwnStructureId = `own:${string}`

/** Any story structure. */
export type StructureId = BuiltinStructureId | OwnStructureId

/** The lengths a book's synopsis comes in: one page, a longer one, and the blurb for its back. */
export type SynopsisKind = 'page' | 'long' | 'blurb'

/** One beat of a story structure. */
export interface StoryBeat {
  /** Unique across every structure. */
  id: string
  name: string
  /** What happens on it, in a line. */
  about: string
  /** Where it usually falls, as a share of the book (0 to 1). */
  at: number
}

/** A story structure of the writer's own, its beats in story order. */
export interface OwnStructure {
  id: OwnStructureId
  name: string
  beats: StoryBeat[]
}

/** A structure shown beside the outline, and the chapters placed on its beats. */
export interface StoryStructure {
  /** The structure shown; absent when it's turned off. */
  template?: StructureId
  /**
   * The chapter on each beat, by beat id. Beat ids are unique across
   * structures, so switching back finds the same placements.
   */
  beats?: Record<string, Id>
  /** The writer's own structures. */
  own?: OwnStructure[]
}

/** A revision pass (structure, characters, a line edit…) with what to check in each chapter. */
export interface RevisionPass {
  id: Id
  name: string
  /** What to check in each chapter; a pass may have none and be marked done whole. */
  items: PassItem[]
}

/** One thing to check in a revision pass. */
export interface PassItem {
  id: Id
  text: string
}

/** A card on the ideas board. */
export interface IdeaCard {
  id: Id
  /** The idea (plain text; line breaks kept). */
  text: string
  /** Who had it: the writer, or a companion (by id). */
  author: 'writer' | (string & {})
  /** A tint for grouping ideas by eye (the region tints). */
  color?: RegionColor
}

/**
 * The ideas board: a second canvas for brainstorming, so loose ideas never
 * clutter the story map. Ideas can be linked, tinted, binned, or promoted to
 * a codex entry or a note on the story map.
 */
export interface IdeasBoard {
  cards: Record<Id, IdeaCard>
  positions: Record<Id, { x: number; y: number }>
  links: { id: Id; from: Id; to: Id }[]
}

/** Writing targets for a project. */
export interface WritingGoals {
  /** Target length of the finished manuscript, in words. */
  projectWords?: number
  /** Words to write each day. */
  dailyWords?: number
  /** Finish date, `YYYY-MM-DD` (local). With `projectWords`, gives the daily pace needed. */
  deadline?: string
}

/**
 * Create a short random id.
 *
 * @param prefix - Type tag, e.g. `ch` (chapter), `cx` (codex), `prj` (project).
 * @returns e.g. `ch_1a2b3c4d`.
 */
export function newId(prefix: string): Id {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
}

/** A spelling the book uses, in place of others. */
export interface PreferredSpelling {
  /** The spelling to use ("grey"). */
  use: string
  /** The ones to avoid ("gray"). */
  not: string[]
}

/** How a book spells and punctuates. Everything is optional; nothing set means no rule. */
export interface HouseStyle {
  /**
   * The book's language when it isn't English: a dictionary that comes with
   * Inkwell (`fr`, `pt-BR`…) or one the writer added (`own:` and its id,
   * e.g. `own:de_DE_frami`). Absent for English.
   */
  language?: string
  /** American (the default) or British spelling, for a book in English. */
  spelling?: 'us' | 'uk'
  /** Use the serial comma (true), leave it out (false), or no rule. */
  oxfordComma?: boolean
  /** Preferred spellings, in the order added. */
  prefer?: PreferredSpelling[]
}
