# UI primitives and theming

Code: [`src/ui/`](../../src/ui/), [`src/app/theme.css`](../../src/app/theme.css).

## The rule: no native chrome

Inkwell's look is maximalist and skinnable, so nothing may fall back to
browser or OS defaults. Use these instead:

| Never | Use |
|---|---|
| `title="…"` | `data-tip="…"` (+ optional `data-tip-keys="Ctrl+K"`) on any element |
| `<select>` | `<Select value options onChange />` |
| `<input type="date">` | `<DatePicker value onChange min? />` (`YYYY-MM-DD` strings) |
| `prompt()` / `confirm()` / `alert()` | `await askText({...})` / `await askConfirm({...})` / `await showMessage({...})` |
| Native context menu | `onContextMenu={(e) => openContextMenu(e, entries)}` |
| Custom modal markup | `<Dialog title onClose actions>`; tall bodies scroll; `initialFocus="action"` for read-mostly dialogs |

All of these are exported from `@/ui`. Inputs, textareas, checkboxes and
scrollbars stay native elements but are fully restyled in `theme.css`.

Still native, on purpose for now: the OS folder picker (see
[plans/file-browser.md](../plans/file-browser.md)) and the webview's spellcheck
squiggles in small inputs; the manuscript uses our own ([spellcheck.md](spellcheck.md)).

## How the layers work

`<UiLayers />` (mounted once in App) renders the open menu, the pending ask
dialog and the active tooltip, and owns the global `contextmenu` listener:

- If a component already handled the right-click (`openContextMenu` calls
  `preventDefault`), it does nothing.
- Otherwise, on a text field or selected text it opens the themed
  Cut/Copy/Paste menu. Anywhere else it just blocks the native menu.
- In dev builds, **Shift+right-click** shows the native menu so Inspect still works.

Tooltips use one delegated listener: hovering or keyboard-focusing anything
with `data-tip` shows it after 450 ms. Moving between tipped elements quickly
skips the delay. There are no wrapper components.

Menus support arrow keys, Home/End, Enter, Escape and type-ahead. Choosing an
item returns focus to where it was *before* running the action, which is what
makes Cut/Paste work in the editor.

## Menus from other features

A feature can add entries to another feature's menu without importing it:

```ts
contributeToMenu<EditorMenuContext>('editor', ({ selection }) => [
  { kind: 'heading', label: 'Lunaris' },
  { label: 'Rephrase', disabled: !selection, onSelect: () => … },
])
```

Builders may be async (spelling suggestions are). Pass `'top'` as the third
argument to place the group above the owner's entries. The owner calls
`await collectMenuContributions(slot, ctx)`, gets `{ top, bottom }`, and opens
the menu with `openMenuAt(x, y, [...top, ...own, ...bottom])`. A contributor that
throws or takes longer than 800 ms is skipped, so it can't hold the menu up.

## Skins and tokens

A skin is a `ThemeDefinition` in [themes.ts](../../src/ui/theme/themes.ts):
an id, a name, `scheme: 'dark' | 'light'`, and a value for every `TokenName`.
`applyTheme` writes them as CSS custom properties (`accent` → `--accent`) on
`<html>`, and also sets `data-theme` and `color-scheme`. `theme.css` repeats the
default skin's values so the first paint is already themed. The chosen skin
is remembered in localStorage (`inkwell:theme`). It's an app preference, not
project data.

**Add a skin**: add an entry to `THEMES`. TypeScript fails until every token
has a value. It appears in the app menu automatically.

**Add a token**: add the name to `TokenName`, give every theme a value, add
the default to `:root` in `theme.css`, and use `var(--your-token)` in CSS.

**Never** write a raw color, shadow or font in component CSS. If a component
needs a new color, it needs a new token.

## Recipes

- **Tooltip on an icon button**: `<button aria-label="Close" data-tip="Close">×</button>`.
  Keep `aria-label` for screen readers; `data-tip` is visual only.
- **Destructive action**: confirm with `askConfirm({ …, danger: true })` and
  mark the menu item `danger: true`.
- **Dropdown inside a dialog**: `Select` works anywhere; its popup is a
  regular menu sized to the button (`matchWidth`).
