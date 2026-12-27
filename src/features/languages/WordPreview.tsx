import { useProjectStore } from '@/features/project/projectStore'
import { lookUpWord } from './languages'

/** What a word of the story's own languages means, by the word in the prose. */
export function WordPreview({ word, anchor }: { word: string; anchor: DOMRect }) {
  const languages = useProjectStore((s) => s.project.languages)
  const found = lookUpWord(languages, word)
  if (!found.length) return null
  const width = 240
  const left = Math.min(Math.max(8, anchor.left), window.innerWidth - width - 8)
  const below = anchor.bottom + 8
  const style = below + 120 < window.innerHeight ? { left, top: below } : { left, bottom: window.innerHeight - anchor.top + 8 }
  return (
    <div className="name-preview" style={{ ...style, width }} role="tooltip">
      {found.map((f) => (
        <div key={f.word.id} className="word-preview">
          <div className="name-preview-name">{f.word.word}</div>
          <div className="name-preview-kind">{f.language.name}</div>
          <p className="name-preview-summary">{f.word.meaning || 'No meaning yet.'}</p>
        </div>
      ))}
      <div className="name-preview-hint">Ctrl+click to see it in the dictionary</div>
    </div>
  )
}
