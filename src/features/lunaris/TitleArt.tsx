import { useState } from 'react'
import bareUrl from '@/assets/brand/title-art-bare.webp'
import artUrl from '@/assets/brand/title-art.webp'
import './titleArt.css'

/**
 * Inkwell's title art: Lunaris on her bed, writing. It fills the box it's put
 * in from the bottom, cropped at the sides around her when that's narrow, and
 * its edges fade into whatever is behind. A picture only, hidden from screen
 * readers. Each time she appears there's an even chance she has kicked her
 * socks off (they're on the bed by her arm); a click changes it.
 */
export function TitleArt({ className }: { className?: string }) {
  const [bare, setBare] = useState(() => Math.random() < 0.5)
  // The other picture is fetched when it may be wanted, then stays, so the two can fade into each other.
  const [wanted, setWanted] = useState(false)
  return (
    <div
      className={['title-art', bare && 'title-art--bare', className].filter(Boolean).join(' ')}
      aria-hidden
      onPointerEnter={() => setWanted(true)}
      onClick={() => {
        setWanted(true)
        setBare(!bare)
      }}
    >
      {(!bare || wanted) && <img src={artUrl} alt="" draggable={false} />}
      {(bare || wanted) && <img className="title-art-bare" src={bareUrl} alt="" draggable={false} />}
    </div>
  )
}
