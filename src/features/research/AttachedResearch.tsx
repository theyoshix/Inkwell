import { linkSite, researchFor, researchLabel } from '@/domain/research'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon } from '@/ui'
import { openResearchLink } from './researchActions'
import { useResearchStore } from './researchStore'
import './research.css'

/**
 * The research attached to an entry, in its dossier: quotes, pictures and
 * links at a glance, newest first, and a way to the shelf filtered to it.
 * Shows nothing when there's none (attaching is done on the shelf).
 */
export function AttachedResearch({ targetId, name }: { targetId: Id; name: string }) {
  const research = useProjectStore((s) => s.project.research)
  const images = useProjectStore((s) => s.project.images)
  const items = researchFor({ research }, targetId)
  if (items.length === 0) return null
  return (
    <section className="dossier-section" aria-label="Research">
      <h3>Research</h3>
      <ul className="attached-research">
        {items.map((item) => (
          <li key={item.id} className={`attached-research-item attached-research-item--${item.kind}`}>
            {item.kind === 'quote' && (
              <blockquote>
                <p>{item.text}</p>
                {item.source && <cite>{item.source}</cite>}
              </blockquote>
            )}
            {item.kind === 'link' && item.url && (
              <button className="dossier-quiet research-open" onClick={() => void openResearchLink(item.url!)} data-tip={`Open ${item.url} in your browser`}>
                <span className="research-site">{item.text ? researchLabel(item) : linkSite(item.url)}</span>
                <Icon name="popout" size={13} />
              </button>
            )}
            {item.kind === 'image' && item.image && images?.[item.image] && (
              <figure>
                <img src={images[item.image]} alt={item.text || 'Research picture'} />
                {item.text && <figcaption>{item.text}</figcaption>}
              </figure>
            )}
          </li>
        ))}
      </ul>
      <button
        className="dossier-quiet dossier-add"
        onClick={() => useResearchStore.getState().openPanel({ type: 'for', id: targetId })}
        data-tip={`The shelf, showing what's attached to ${name || 'this entry'}`}
      >
        Open on the research shelf
      </button>
    </section>
  )
}
