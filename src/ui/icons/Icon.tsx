/**
 * Inkwell's line icons: drawn on a 24px grid with a currentColor stroke, so
 * they take the text color and every skin themes them. Our own drawings, kept
 * few and simple.
 */
const PATHS = {
  // three linked cards
  canvas: 'M5 4.5h6v5H5zM14 13.5h6v5h-6zM8 9.5v6.5h6M11 7h4.5v6.5',
  // rows with bullets
  outline: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  // a line with events along it
  timeline: 'M3 12h18M7 12V7M12 12v5M17 12V8M5.5 7h3M10.5 17h3M15.5 8h3',
  // a table with a header row and a first column
  grid: 'M4 5h16v14H4zM4 9.5h16M9.5 5v14M9.5 14.25H20M15 9.5V19',
  ideas: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
  // a quill
  read: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13',
  // a page with a picture among its lines
  layout: 'M5 3.5h14v17H5zM8 7h8v5.5H8zM8 12l2.7-2.5 2 1.7L14 10l2 1.8M8 15.5h8M8 17.75h5',
  write: 'M19.5 4.5c-6.5.5-11 5-12.5 11.5L6 19.5l3.5-1c6.5-1.5 11-6 10-14zM6 19.5l6-6',
  // a closed book
  chapters: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6',
  // somebody, and lines about them: the codex
  codex: 'M9 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3.5 19c.3-3.5 2.4-5.5 5.5-5.5s5.2 2 5.5 5.5M16 6.5h4.5M16 11h4.5M17.5 15.5h3',
  // books on a shelf, one leaning: the research shelf
  shelf: 'M3.5 20h17M5.5 20V6.5h3V20M9.5 20V4.5h3V20M14.2 19.6l3.2-12.8 2.9.7-3.2 12.8',
  // a magnifier
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.3 15.3 20 20',
  // three sliders
  settings:
    'M4 6h5M13 6h7M11 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 12h11M19 12h1M17 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 18h1M9 18h11M7 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  // a frame around one thing: focus mode
  focus: 'M12 8.75a3.25 3.25 0 1 1 0 6.5 3.25 3.25 0 0 1 0-6.5zM4 8.5V5.5A1.5 1.5 0 0 1 5.5 4h3M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3M20 15.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3',
  // a loudspeaker: read aloud
  listen: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.7 7.7 0 0 1 0 11',
  // a speech bubble: comments
  comment: 'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8a1.5 1.5 0 0 1-1.5 1.5H12l-4.5 4v-4h-2A1.5 1.5 0 0 1 4 14.5v-8A1.5 1.5 0 0 1 5.5 5z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  // corners pulled in: fit to view
  fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  chevronDown: 'M7 10l5 5 5-5',
  chevronRight: 'M10 7l5 5-5 5',
  chevronLeft: 'M14 7l-5 5 5 5',
  chevronUp: 'M7 14l5-5 5 5',
  // an open eye: point of view
  eye: 'M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  // a funnel: show only some things
  filter: 'M4 5h16l-6 7.5V19l-4-2v-4.5z',
  // a horseshoe magnet: snapping
  magnet: 'M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4',
  // faces, rows and tiles: the ways to see an entry's links
  faces: 'M8 5.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM16.5 5.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 16h6M13.5 16h6',
  rows: 'M4 7h16M4 12h16M4 17h16',
  tiles: 'M4 4.5h7v7H4zM13 4.5h7v7h-7zM4 13.5h7v6H4zM13 13.5h7v6h-7z',
  // six dots: a handle to drag a row by
  grip: 'M9 6.5v.01M15 6.5v.01M9 12v.01M15 12v.01M9 17.5v.01M15 17.5v.01',
  // three lines between the same two points: every link of a pair
  fan: 'M3.5 12c4.5-9 12.5-9 17 0M3.5 12h17M3.5 12c4.5 9 12.5 9 17 0',
  // a ribbon bookmark: saved views
  bookmark: 'M7 4h10v16l-5-3.5L7 20z',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  // three dots: more to do with this
  more: 'M5.25 12a.75.75 0 1 0 1.5 0 .75.75 0 1 0-1.5 0zM11.25 12a.75.75 0 1 0 1.5 0 .75.75 0 1 0-1.5 0zM17.25 12a.75.75 0 1 0 1.5 0 .75.75 0 1 0-1.5 0z',
  // a window with an arrow out of it: pop out
  popout: 'M13 4h7v7M20 4l-9 9M18 14v6H4V6h6',
  // the same window with the arrow coming in: back into the panel
  popin: 'M11 6.5V13h6.5M20 4l-9 9M18 14v6H4V6h6',
  folder: 'M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z',
  // a disk drive: the file browser's drives
  drive: 'M3.5 14h17v5.5h-17zM3.5 14l2.5-8.5h12l2.5 8.5M16.5 16.75h.01',
  // a folder with a plus: New folder
  folderPlus: 'M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5zM12 10.5v5M9.5 13h5',
  file: 'M6 3.5h8l4 4v13H6zM14 3.5v4h4',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  // a paper plane
  send: 'M4 11.5 20 4l-6.5 16-2.5-6.5zM11 13.5 20 4',
  stop: 'M7.5 7.5h9v9h-9z',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 6v12M15.5 6v12',
  // an arrowhead against a bar: back, or on, by one
  skipBack: 'M17.5 6v12L9 12zM6.5 6v12',
  skipNext: 'M6.5 6v12L15 12zM17.5 6v12',
  // scissors: passages cut from the book
  scissors: 'M9 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM8.6 8.4 20 17M8.6 15.6 20 7',
  // two sheets
  copy: 'M9 9h10v11H9zM6 15H5V4h10v1',
  // a circling arrow: start over
  refresh: 'M5 12a7 7 0 0 1 12-5l2 2M19 4.5V9h-4.5M19 12a7 7 0 0 1-12 5l-2-2M5 19.5V15h4.5',
} as const

/** The icons on offer. */
export type IconName = keyof typeof PATHS

/** One of Inkwell's line icons, sized by `size` (CSS px) and colored by the text color. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}
