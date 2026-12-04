/**
 * Typography as you type, each kind switchable (Settings → Writing → Typing).
 *
 * The rules are TipTap's own (`@tiptap/extension-typography`), grouped:
 * - `quotes`: "straight" quotes become “curly” and ‘curly’ ones.
 * - `dashes`: two hyphens become an em dash (-- → —).
 * - `ellipses`: three dots become an ellipsis (... → …).
 * - `symbols`: everything else: arrows (-> →), ©, ™, ®, ℠, ½, ¼, ¾, ±, ≠,
 *   « », × and ² ³. Off by default: "(c)" in a list shouldn't become ©.
 *
 * Every rule asks the preference when it fires, so a switch takes effect at
 * once, without rebuilding the editor. Backspace straight after a change
 * puts back what was typed (TipTap's `undoInputRule`).
 */
import { Extension, type InputRule } from '@tiptap/core'
import * as rules from '@tiptap/extension-typography'
import { usePrefsStore } from '@/ui'
import type { TypographyPrefs } from '@/ui/prefs/prefsStore'

/** Which group each rule belongs to. */
export const TYPOGRAPHY_GROUPS: Record<keyof TypographyPrefs, ((override?: string) => InputRule)[]> = {
  quotes: [rules.openDoubleQuote, rules.closeDoubleQuote, rules.openSingleQuote, rules.closeSingleQuote],
  dashes: [rules.emDash],
  ellipses: [rules.ellipsis],
  symbols: [
    rules.leftArrow,
    rules.rightArrow,
    rules.copyright,
    rules.trademark,
    rules.servicemark,
    rules.registeredTrademark,
    rules.oneHalf,
    rules.oneQuarter,
    rules.threeQuarters,
    rules.plusMinus,
    rules.notEqual,
    rules.laquo,
    rules.raquo,
    rules.multiplication,
    rules.superscriptTwo,
    rules.superscriptThree,
  ],
}

/** A rule that only fires while its group is switched on. */
export function gated(rule: InputRule, on: () => boolean): InputRule {
  const run = rule.handler
  rule.handler = (props) => (on() ? run(props) : null)
  return rule
}

/** Typography as you type, following the writer's preferences (see the file comment). */
export const ProseTypography = Extension.create({
  name: 'proseTypography',
  addInputRules() {
    return (Object.keys(TYPOGRAPHY_GROUPS) as (keyof TypographyPrefs)[]).flatMap((group) =>
      TYPOGRAPHY_GROUPS[group].map((make) => gated(make(), () => usePrefsStore.getState().typography[group])),
    )
  },
})
