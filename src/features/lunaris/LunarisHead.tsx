import type { AvatarMood } from './avatarStore'

/** Ear angles (left, right), in degrees, per mood: perked, tilted or flattened. */
const EARS: Partial<Record<AvatarMood, [number, number]>> = {
  curious: [0, 14],
  concerned: [-28, 28],
  happy: [-4, 4],
  focused: [-6, 6],
}

/**
 * Lunaris's head as a simple drawing: a Miqo'te with long brown hair, cat
 * ears and red eyes. The placeholder for her portrait until the art (and
 * Live2D) arrives; used by her avatar, her mood stamps and the peek tab.
 * Her colors are her character's and don't change with the skin (lunaris.css).
 *
 * `mood` sets her expression: happy closes her eyes into smiles, curious
 * tilts an ear, concerned flattens both, focused narrows her eyes, thinking
 * glances up. `twitch` flicks her left ear now and then (thinking, answering).
 */
export function LunarisHead({ size = 40, mood = 'idle', twitch = false }: { size?: number; mood?: AvatarMood; twitch?: boolean }) {
  const [left, right] = EARS[mood] ?? [0, 0]
  const eyeY = mood === 'thinking' ? 21 : 22
  const eyeRy = mood === 'focused' ? 0.9 : mood === 'concerned' ? 1.5 : 1.9
  return (
    <svg className={twitch ? 'lunaris-head lunaris-head--twitch' : 'lunaris-head'} viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <g className="lunaris-ear lunaris-ear--left" style={left ? { transform: `rotate(${left}deg)` } : undefined}>
        <path d="M5 16 L7 1.5 L14.5 10 Z" className="lunaris-hair" />
        <path d="M7.4 12.6 L8.5 5.4 L12.4 9.8 Z" className="lunaris-ear-inner" />
      </g>
      <g className="lunaris-ear lunaris-ear--right" style={right ? { transform: `rotate(${right}deg)` } : undefined}>
        <path d="M27 16 L25 1.5 L17.5 10 Z" className="lunaris-hair" />
        <path d="M24.6 12.6 L23.5 5.4 L19.6 9.8 Z" className="lunaris-ear-inner" />
      </g>
      {/* hair framing the face, falling long at the sides */}
      <path d="M4 20 C3.5 9 28.5 9 28 20 L29 32 L3 32 Z" className="lunaris-hair" />
      {/* face under straight bangs */}
      <path d="M8.5 19 C10 16.5 12.5 16.5 13.5 18.5 C14.5 16.5 17.5 16.5 18.5 18.5 C19.5 16.5 22 16.5 23.5 19 L23 26 C21 30 11 30 9 26 Z" className="lunaris-skin" />
      {/* clan marks on her cheeks */}
      <path d="M9.8 24.2 l2 .5 M9.8 25.4 l1.6 .4 M22.2 24.2 l-2 .5 M22.2 25.4 l-1.6 .4" className="lunaris-marks" />
      {mood === 'happy' ? (
        <path d="M11 22.6 q1.6 -2 3.2 0 M17.8 22.6 q1.6 -2 3.2 0" className="lunaris-eye-line" />
      ) : (
        <>
          <ellipse cx={mood === 'thinking' ? 13.1 : 12.6} cy={eyeY} rx="1.5" ry={eyeRy} className="lunaris-eye" />
          <ellipse cx={mood === 'thinking' ? 19.9 : 19.4} cy={eyeY} rx="1.5" ry={eyeRy} className="lunaris-eye" />
        </>
      )}
    </svg>
  )
}
