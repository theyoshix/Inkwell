/**
 * Shared, themed UI primitives. Features import from '@/ui', never build their
 * own popups, and never use native tooltips (`title`), <select>, date inputs,
 * prompt() or confirm(). Tooltips: put `data-tip="…"` (and optionally `data-tip-keys`) on
 * any element.
 */
export { UiLayers } from './UiLayers'
export { DatePicker } from './datepicker/DatePicker'
export { Dialog } from './dialog/Dialog'
export { askConfirm, askText, showMessage } from './dialog/ask'
export {
  collectMenuContributions,
  contributeToMenu,
  openContextMenu,
  openMenuAt,
  openMenuBelow,
  type ContributionPlacement,
  type MenuEntry,
  type MenuItem,
} from './menu/menuStore'
export { Select, type SelectOption } from './select/Select'
export { textEditEntries } from './textEditMenu'
export { useThemeStore } from './theme/themeStore'
export { THEMES, type ThemeDefinition } from './theme/themes'
