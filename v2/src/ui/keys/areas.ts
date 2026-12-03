/**
 * Areas: the window's big parts (the menus, the rail, the chapter list, the
 * canvas or page, the panels beside it, the companion), each marked with
 * `data-area`. F6 and Shift+F6 move between them, the way desktop apps do,
 * so the keyboard needn't Tab through every button on the way.
 *
 * Entering an area puts the keyboard back where it last was in it; the first
 * time, on its starting point (the page in the writing view, the first card
 * on the canvas), or else its first control. Areas inside another (the entry
 * details beside the canvas) are stops of their own.
 */

/** Marks an area. Its value names it for the code; the landmark's own label is what's read out. */
export const AREA_ATTR = 'data-area'

/** Where the keyboard lands in an area it hasn't been in yet, in order of preference. */
const START = '[data-area-start], .ProseMirror[contenteditable="true"], .react-flow__node'

/** Things Tab can reach. */
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]'

/** Where the keyboard last was in each area. */
const lastIn = new WeakMap<Element, HTMLElement>()

/** The innermost area holding an element. */
function areaOf(el: Element | null): HTMLElement | null {
  return el?.closest<HTMLElement>(`[${AREA_ATTR}]`) ?? null
}

/** Whether an element is shown (not hidden, collapsed or inside something inert). */
function shown(el: HTMLElement): boolean {
  if (el.closest('[inert], [aria-hidden="true"]')) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}

/** Whether an element belongs to this area itself, not an area inside it. */
const own = (area: HTMLElement, el: Element) => areaOf(el) === area

/**
 * The next area from where the keyboard is: `step` 1 for forward, -1 for
 * back, wrapping round. Outside every area, forward is the first.
 * @returns The index to move to, or -1 when there are no areas.
 */
export function stepArea(count: number, current: number, step: 1 | -1): number {
  if (count === 0) return -1
  if (current < 0) return step === 1 ? 0 : count - 1
  return (current + step + count) % count
}

/** Where to put the keyboard on entering an area. */
function entryPoint(area: HTMLElement): HTMLElement | null {
  const last = lastIn.get(area)
  if (last?.isConnected && own(area, last) && shown(last)) return last
  const candidates = (selector: string) => [...area.querySelectorAll<HTMLElement>(selector)].filter((el) => own(area, el) && shown(el))
  const start = candidates(START)[0]
  if (start) return start
  const first = candidates(TABBABLE).find((el) => el.tabIndex >= 0)
  if (first) return first
  // An area that's a single control (Lunaris, tucked away, is one button).
  return area.matches(TABBABLE) && area.tabIndex >= 0 ? area : null
}

/**
 * Move the keyboard to the next (`1`) or previous (`-1`) area that has
 * somewhere to land.
 * @returns false when there's nowhere to go (no areas shown).
 */
export function moveToArea(step: 1 | -1, root: ParentNode = document): boolean {
  const areas = [...root.querySelectorAll<HTMLElement>(`[${AREA_ATTR}]`)].filter(shown)
  let at = areas.indexOf(areaOf(document.activeElement) as HTMLElement)
  for (let tries = 0; tries < areas.length; tries++) {
    at = stepArea(areas.length, at, step)
    const target = entryPoint(areas[at])
    if (target) {
      target.focus()
      return true
    }
  }
  return false
}

/** Start remembering where the keyboard is in each area. Returns a function that stops it. */
export function trackAreaFocus(): () => void {
  const onFocus = (e: FocusEvent) => {
    const el = e.target
    if (!(el instanceof HTMLElement)) return
    const area = areaOf(el)
    if (area) lastIn.set(area, el)
  }
  document.addEventListener('focusin', onFocus)
  return () => document.removeEventListener('focusin', onFocus)
}
