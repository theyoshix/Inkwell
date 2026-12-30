/** One-click actions on the editor selection. Each turns into a prompt for Lunaris. */
export interface AiAction {
  id: string
  label: string
  /** Needs selected text to make sense. */
  needsSelection: boolean
  /** Reply should be prose only, suitable for inserting into the manuscript. */
  proseOnly: boolean
  prompt: (selection: string) => string
}

/** The actions shown as buttons in the Lunaris panel and in the editor's right-click menu. */
export const AI_ACTIONS: AiAction[] = [
  {
    id: 'rephrase',
    label: 'Rephrase',
    needsSelection: true,
    proseOnly: true,
    prompt: (s) => `Rewrite this passage to read more smoothly, keeping its meaning and my voice. Prose only.\n\n"""${s}"""`,
  },
  {
    id: 'continue',
    label: 'Continue',
    needsSelection: true,
    proseOnly: true,
    prompt: (s) => `Continue the story from this passage: write the next few paragraphs. Prose only.\n\n"""${s}"""`,
  },
  {
    id: 'critique',
    label: 'Critique',
    needsSelection: true,
    proseOnly: false,
    prompt: (s) => `Give me brief, specific feedback on this passage: pacing, clarity, and anything inconsistent with the story notes.\n\n"""${s}"""`,
  },
  {
    id: 'brainstorm',
    label: 'Brainstorm',
    needsSelection: false,
    proseOnly: false,
    prompt: () => 'Brainstorm three directions this chapter could go next, consistent with the story notes.',
  },
]
