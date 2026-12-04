import { useProjectStore } from '@/features/project/projectStore'
import { kindStyles } from './kindCss'

/** The tints of the book's own kinds, as a stylesheet (see kindCss.ts). Mounted once in the app. */
export function KindStyles() {
  const kinds = useProjectStore((s) => s.project.kinds)
  const css = kindStyles(kinds)
  return css ? <style data-kinds="">{css}</style> : null
}
