import face from '@/assets/brand/lunaris-face.webp'

/**
 * Lunaris's face, from her title art, filling whatever frame it's in: her
 * portrait in the companion window, the stamps beside messages, the peek tab.
 * One picture for every mood; the frame shows the mood (lunaris.css).
 */
export function LunarisHead() {
  return <img className="lunaris-head" src={face} alt="" draggable={false} />
}
