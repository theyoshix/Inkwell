import { useEffect, useState } from 'react'
import type { AvatarMood } from '../avatarStore'
import { LunarisHead } from '../LunarisHead'
import { useLiveAvatar } from './liveAvatar'

/**
 * A still of live Lunaris's face at a mood, for the header and the stamps
 * beside messages. Stills come from the stage's model (made once per mood and
 * kept); until it's on screen, or when it isn't, her drawing stands in.
 */
export function LivePortrait({ mood, size }: { mood: AvatarMood; size: number }) {
  const element = useLiveAvatar((s) => (s.status.kind === 'ready' ? s.element : null))
  // A still is kept with what it shows, so a stale one (another mood, or a model that's gone) is never drawn.
  const [still, setStill] = useState<{ element: object; mood: AvatarMood; size: number; url: string }>()
  const url = still && element && still.element === element && still.mood === mood && still.size === size ? still.url : undefined

  useEffect(() => {
    if (!element) return
    let current = true
    const ask = () =>
      void element.portrait(mood, { width: Math.round(size * 2), framing: 'face' }).then(
        (u) => current && setStill({ element, mood, size, url: u }),
        () => undefined,
      )
    ask()
    element.addEventListener('modelchange', ask)
    return () => {
      current = false
      element.removeEventListener('modelchange', ask)
    }
  }, [element, mood, size])

  return url ? <img className="live-portrait" src={url} width={size} height={size} alt="" draggable={false} /> : <LunarisHead size={size} mood={mood} />
}
