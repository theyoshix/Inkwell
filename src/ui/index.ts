/**
 * Shared, themed UI primitives. Features import from '@/ui', never build their
 * own popups, and never use native tooltips (`title`), <select>, date inputs,
 * prompt() or confirm(). Tooltips: put `data-tip="…"` (and optionally `data-tip-keys`) on
 * any element.
 */
export { UiLayers } from './UiLayers'
export { MoonPhase } from './sky/MoonPhase'
export { EmptyState, type EmptyAction } from './empty/EmptyState'
export { illumination, lunarPhase, phaseName, useSkyStore } from './sky/sky'
export { useCanvasViewStore, type CanvasView } from './sky/canvasView'
export { SkyLocationPanel } from './sky/SkyLocationPanel'
export { useSettingsStore, type SettingsSection } from './settings/settingsStore'
export { BackgroundLayer } from './background/BackgroundLayer'
export { emitFieldEvent, type FieldEvent, type FieldOrigin } from './background/fieldEvents'
export { DatePicker } from './datepicker/DatePicker'
export { Dialog } from './dialog/Dialog'
export { askConfirm, askDelete, askText, canAsk, showMessage } from './dialog/ask'
export {
  collectMenuContributions,
  contributeToMenu,
  openContextMenu,
  openMenuAt,
  openMenuBelow,
  useMenuStore,
  type ContributionPlacement,
  type MenuEntry,
  type MenuItem,
} from './menu/menuStore'
export { Select, type SelectOption } from './select/Select'
export { SearchPick, type PickGroup, type PickOption } from './pick/SearchPick'
export { textEditEntries } from './textEditMenu'
export { useThemeStore } from './theme/themeStore'
export { FONTS, FONT_ROLE_LABEL, findFont, loadFont, type FontOption, type FontRole } from './fonts/fonts'
export { ENTRY_PANEL, entryPanelWidth, systemReducesMotion, usePrefsStore, type EffectsLevel, type Prefs, type SmallLunarisFeet, type SmallLunarisSpot } from './prefs/prefsStore'
export { FontsPanel } from './fonts/FontsPanel'
export { ComfortPanel } from './comfort/ComfortPanel'
export { InterfaceSize } from './comfort/InterfaceSize'
export { COMFORT_DEFAULTS, COMFORT_STEPS, type ComfortPrefs } from './comfort/comfort'
export { THEMES, type ThemeDefinition, type ThemeTokens, type TokenName } from './theme/themes'
export {
  findSkin,
  newSkinId,
  readCustomSkin,
  resolveSkin,
  safeTokenValue,
  skinFromFile,
  skinToFile,
  type CustomSkin,
} from './theme/customSkins'
export { readability, type ReadabilityCheck } from './theme/readability'
export { ColorField } from './color/ColorField'
export {
  KEY_COMMANDS,
  comboFromEvent,
  commandForCombo,
  effectiveBindings,
  formatCombo,
  type CommandId,
  type KeyCommand,
} from './keys/keymap'
export { bindingFor, keysFor, useKeys } from './keys/useKeys'
export { Icon, type IconName } from './icons/Icon'
export { cropImage } from './crop/cropStore'
export { Switch } from './switch/Switch'
export { SHAPES, type CardShape } from './crop/shapes'
export {
  browseForFile,
  browseForFolder,
  browseForSave,
  type BrowsedFile,
  type BrowseRequest,
  type FolderBrowseRequest,
  type FolderNote,
  type SaveBrowseRequest,
} from './files/fileBrowserStore'
export { saveFile } from './files/saveFile'
