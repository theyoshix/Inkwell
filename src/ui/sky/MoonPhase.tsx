import { limbRotation, moonLitPath } from './moonPath'
import { useSkyStore } from './sky'
import './moon.css'

/**
 * A small moon at the sky's current phase (the title bar's sigil), turned the
 * way the real one is. The dark part is a faint disc, so even a new moon reads
 * as a moon.
 */
export function MoonPhase({ size = 16, phase: override }: { size?: number; phase?: number }) {
  const skyPhase = useSkyStore((s) => s.phase)
  const skyLimb = useSkyStore((s) => s.limb)
  const phase = override ?? skyPhase
  const turn = override === undefined ? limbRotation(phase, skyLimb) : 0
  const r = size / 2 - 1
  const c = size / 2
  return (
    <svg className="moon-phase" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle className="moon-phase-dark" cx={c} cy={c} r={r} />
      <path className="moon-phase-lit" d={moonLitPath(phase, c, c, r)} transform={turn ? `rotate(${turn} ${c} ${c})` : undefined} />
    </svg>
  )
}
