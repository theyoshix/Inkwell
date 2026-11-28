import { useAvatarStore, type AvatarMood } from './avatarStore'
import './lunaris.css'

/**
 * Renderer contract: anything that takes the current mood and draws Lunaris.
 * Today: a placeholder sigil. Next: portrait images per mood. Later: a Live2D
 * renderer (e.g. pixi-live2d-display) implementing the same props.
 */
export interface AvatarRendererProps {
  mood: AvatarMood
  size: number
}

function PlaceholderRenderer({ mood, size }: AvatarRendererProps) {
  return (
    <div className={`lunaris-sigil lunaris-sigil--${mood}`} style={{ width: size, height: size }} aria-hidden>
      ☾
    </div>
  )
}

/**
 * Lunaris's portrait, reflecting the current mood. Swap PlaceholderRenderer for
 * portrait art or Live2D; callers don't change.
 */
export function LunarisAvatar({ size = 48 }: { size?: number }) {
  const mood = useAvatarStore((s) => s.mood)
  return (
    <div className="lunaris-avatar" data-tip={`Lunaris is ${mood}`}>
      <PlaceholderRenderer mood={mood} size={size} />
    </div>
  )
}
