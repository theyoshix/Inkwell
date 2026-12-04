import { Icon } from '@/ui'
import { useAvatarStore, type AvatarMood } from './avatarStore'
import type { Companion } from './companion'
import { useActiveCompanion } from './companionStore'
import { LunarisHead } from './LunarisHead'
import './lunaris.css'

/**
 * Renderer contract: anything that takes a companion and a mood and draws
 * them. Today: Lunaris's drawing, a writer companion's initial, or (Minimal)
 * a plain mark. Next: portrait images per mood. Later: a Live2D renderer
 * (e.g. pixi-live2d-display) implementing the same props, with a still frame
 * per mood for the stamps beside old messages.
 */
export interface AvatarRendererProps {
  companion: Companion
  mood: AvatarMood
  size: number
  /** Animate (ear twitch) while thinking or answering. Off for stamps. */
  live?: boolean
}

/** A companion's face at a mood, in a round frame. Used live in the header and as a still beside each message. */
export function CompanionPortrait({ companion, mood, size, live = false }: AvatarRendererProps) {
  const frame = { width: size, height: size, '--companion': companion.color } as React.CSSProperties
  if (companion.look === 'lunaris') {
    return (
      <div className={`lunaris-portrait lunaris-portrait--${mood}`} style={frame} aria-hidden>
        <LunarisHead size={Math.round(size * 0.92)} mood={mood} twitch={live && (mood === 'thinking' || mood === 'talking')} />
      </div>
    )
  }
  if (companion.look === 'initial') {
    return (
      <div className={`companion-initial companion-initial--${mood}`} style={{ ...frame, fontSize: size * 0.46 }} aria-hidden>
        {companion.name.trim().charAt(0).toUpperCase() || '?'}
      </div>
    )
  }
  return (
    <div className={`companion-mark companion-mark--${mood}`} style={frame} aria-hidden>
      <Icon name="write" size={Math.round(size * 0.5)} />
    </div>
  )
}

/** The active companion's live portrait, reflecting their current mood. */
export function LunarisAvatar({ size = 48 }: { size?: number }) {
  const mood = useAvatarStore((s) => s.mood)
  const companion = useActiveCompanion()
  return (
    <div className="lunaris-avatar">
      <CompanionPortrait companion={companion} mood={mood} size={size} live />
    </div>
  )
}
