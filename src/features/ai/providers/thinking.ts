/** Keeping a model's thinking out of its reply, and saying so when thinking was all there was. */

/** Nothing was answered: the model used all the room it had on thinking (its message is meant to be shown as is). */
export class RanOut extends Error {
  constructor() {
    super('The model ran out of room while it was still thinking, before it answered. Give it a larger context window where you load it (in LM Studio, “Context Length”), or turn thinking off in Settings → Model.')
    this.name = 'RanOut'
  }
}

const OPEN = /<think(?:ing)?>/i
const CLOSE = /<\/think(?:ing)?>/i
/** The end of what's come so far may be the start of a tag. */
const PARTIAL = /<\/?(?:t(?:h(?:i(?:n(?:k(?:i(?:n(?:g)?)?)?)?)?)?)?)?$/i

/**
 * Takes the `<think>…</think>` some servers leave in the text out of a reply
 * as it streams.
 * @param onThinking - Called for each piece of thinking.
 */
export function withoutThinking(onThinking?: () => void): { push: (piece: string) => string; end: () => string } {
  let held = ''
  let inside = false
  let started = false
  const out = (text: string) => {
    // The blank lines between the thoughts and the answer belong to neither.
    const said = started ? text : text.trimStart()
    if (said) started = true
    return said
  }
  return {
    push(piece) {
      held += piece
      let said = ''
      for (;;) {
        const tag = (inside ? CLOSE : OPEN).exec(held)
        if (tag) {
          if (!inside) said += held.slice(0, tag.index)
          held = held.slice(tag.index + tag[0].length)
          inside = !inside
          continue
        }
        const tail = PARTIAL.exec(held)?.[0] ?? ''
        if (inside) onThinking?.()
        else said += held.slice(0, held.length - tail.length)
        held = tail
        return out(said)
      }
    },
    end: () => out(inside ? '' : held),
  }
}
