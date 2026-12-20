import { useEffect, type CSSProperties } from 'react'
import { findFont, type ThemeDefinition } from '@/ui'
import { loadFont } from '@/ui/fonts/fonts'
import './skinCard.css'

/** A skin as a small picture of the app, drawn with its own colors and fonts. */
export function SkinCard({ theme, selected, onSelect }: { theme: ThemeDefinition; selected: boolean; onSelect: () => void }) {
  const ui = findFont(theme.fonts.ui)
  const display = findFont(theme.fonts.display)
  useEffect(() => {
    if (ui) void loadFont(ui)
    if (display) void loadFont(display)
  }, [ui, display])
  const vars = Object.fromEntries(Object.entries(theme.tokens).map(([k, v]) => [`--${k}`, v])) as CSSProperties
  const kind = theme.background?.kind
  return (
    <button role="radio" aria-checked={selected} className={selected ? 'skin-card skin-card--on' : 'skin-card'} onClick={onSelect}>
      <div className={`skin-preview skin-preview--${theme.extends ?? theme.id}`} style={{ ...vars, fontFamily: ui?.family }} aria-hidden>
        <div className="sp-titlebar">
          <span className="sp-sigil" />
          <span className="sp-brand" style={{ fontFamily: display?.family }}>Inkwell</span>
        </div>
        <div className="sp-body">
          <div className="sp-panel">
            <i />
            <i />
            <i />
          </div>
          <div className="sp-canvas">
            {kind === 'moonfield' && (
              <>
                <span className="sp-moon" />
                <span className="sp-star" style={{ left: '18%', top: '30%' }} />
                <span className="sp-star" style={{ left: '62%', top: '70%' }} />
                <span className="sp-star" style={{ left: '40%', top: '14%' }} />
              </>
            )}
            {kind === 'hexfield' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <pattern id={`hex-${theme.id}`} width="12" height="20.8" patternUnits="userSpaceOnUse">
                    <path d="M6 0 L12 3.46 L12 10.4 L6 13.86 L0 10.4 L0 3.46 Z M6 13.86 L6 20.8" fill="none" stroke="currentColor" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="60" height="52" fill={`url(#hex-${theme.id})`} />
              </svg>
            )}
            {kind === 'tracefield' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <path d="M2 10 H26 V22 H44 M8 34 H30 M36 4 V16 M40 40 H58 M18 46 V30" fill="none" stroke="currentColor" strokeWidth="0.6" />
                <circle cx="44" cy="22" r="1.2" fill="none" stroke="currentColor" strokeWidth="0.5" />
                <circle cx="30" cy="34" r="1.2" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </svg>
            )}
            {kind === 'inkfield' && <span className="sp-ink" />}
            {kind === 'sunfield' && <span className="sp-sun" />}
            {kind === 'rainfield' && (
              <svg className="sp-rain" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <circle cx="14" cy="38" r="5" fill="var(--field-bright)" opacity="0.4" />
                <circle cx="44" cy="34" r="3.5" fill="var(--field-heat)" opacity="0.35" />
                <circle cx="32" cy="44" r="2.5" fill="var(--field-twilight)" opacity="0.35" />
                <path d="M8 4 L5 14 M22 10 L19 20 M36 2 L33 12 M50 12 L47 22 M28 24 L25 34 M54 30 L51 40" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
              </svg>
            )}
            {kind === 'windowrain' && (
              <svg className="sp-rain" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <circle cx="44" cy="16" r="7" fill="var(--field-bright)" opacity="0.18" />
                <circle cx="14" cy="40" r="5" fill="var(--field-bright)" opacity="0.14" />
                {[[10, 10, 1.2], [22, 18, 0.8], [34, 8, 1], [50, 30, 1.4], [18, 30, 0.9], [40, 42, 1.1], [28, 36, 0.7], [54, 8, 0.8]].map(([x, y, r]) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.6" />
                ))}
                <path d="M30 4 Q32 14 30 22 T31 34" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
              </svg>
            )}
            {kind === 'streetrain' && (
              <svg className="sp-rain" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                <path d="M0 37 V28 H9 V22 H18 V30 H26 V18 H37 V26 H46 V21 H60 V37 Z" fill="var(--field-dim)" opacity="0.9" />
                <circle cx="20" cy="31" r="1.4" fill="var(--field-bright)" />
                <circle cx="20" cy="31" r="5" fill="var(--field-bright)" opacity="0.18" />
                <path d="M20 39 V50" stroke="var(--field-bright)" strokeWidth="1.2" opacity="0.3" />
                <path d="M8 4 L7 12 M22 8 L21 16 M38 2 L37 10 M52 10 L51 18 M30 14 L29 22" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
                <ellipse cx="40" cy="44" rx="5" ry="1.4" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.5" />
              </svg>
            )}
            {kind === 'orrery' && (
              <svg className="sp-hex" viewBox="0 0 60 52" preserveAspectRatio="xMidYMid slice">
                {[10, 18, 27, 37].map((r) => (
                  <circle key={r} cx="30" cy="28" r={r} fill="none" stroke="currentColor" strokeWidth="0.5" />
                ))}
                <circle cx="48" cy="18" r="1.4" fill="currentColor" />
              </svg>
            )}
            <div className="sp-card">
              <b style={{ fontFamily: display?.family }}>Mira</b>
              <i />
            </div>
            <div className="sp-card sp-card--2">
              <b style={{ fontFamily: display?.family }}>Ashfall</b>
              <i />
            </div>
          </div>
          <div className="sp-panel sp-panel--lunaris">
            <i />
            <i />
          </div>
        </div>
      </div>
      <span className="skin-name">{theme.name}</span>
      <span className="skin-tagline muted">{theme.tagline}</span>
    </button>
  )
}
