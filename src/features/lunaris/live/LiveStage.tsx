import type { VisAnimaElement } from '@vis-anima/player'
import { VisAnima } from '@vis-anima/react'
import { useEffect, useRef, useState } from 'react'
import type { AvatarMood } from '../avatarStore'
import { canDrawLive, failureReason, LIVE_MODEL_URL, STAGE_VIEW, stageMood, WELCOME_VIEW, useLiveAvatar } from './liveAvatar'
import './live.css'

/**
 * Lunaris, live. In the companion window (`panel`, head to waist) she
 * breathes and blinks, shows the mood the AI layer sets, babbles while a
 * reply streams, and looks at the message box while the writer types to her.
 * On the welcome screen (`welcome`, full body) she shows the mood it gives
 * her and looks where it points (`useLiveAvatar`'s element). Loaded lazily,
 * so the player costs nothing while the test is off.
 */
export default function LiveStage({ mood, variant = 'panel' }: { mood: AvatarMood | string; variant?: 'panel' | 'welcome' }) {
  const ref = useRef<VisAnimaElement>(null)
  const status = useLiveAvatar((s) => s.status)
  const [typing, setTyping] = useState(false)
  const [drawable] = useState(canDrawLive)

  useEffect(() => {
    if (!drawable) {
      useLiveAvatar.setState({ element: null, status: { kind: 'failed', reason: "this window can't draw WebGL2" } })
      return
    }
    const el = ref.current
    useLiveAvatar.setState({ element: el, status: { kind: 'loading' } })
    // Ready once a model is on it. (Its `load` event can come before React listens, so go by the model.)
    const onModel = () => useLiveAvatar.setState({ element: el, status: { kind: 'ready' } })
    el?.addEventListener('modelchange', onModel)
    if (el?.model) onModel()
    return () => {
      el?.removeEventListener('modelchange', onModel)
      useLiveAvatar.setState({ element: null, status: { kind: 'off' } })
    }
  }, [drawable])

  // Eyes on the message box while the writer types to her.
  useEffect(() => {
    if (variant !== 'panel') return
    const box = () => document.querySelector<HTMLTextAreaElement>('.ai-input textarea')
    const onFocus = (e: FocusEvent) => {
      if (e.target !== box()) return
      setTyping(true)
      ref.current?.lookAt(e.target as Element)
    }
    const onBlur = (e: FocusEvent) => {
      if (e.target !== box()) return
      setTyping(false)
      ref.current?.lookAt(null)
    }
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', onBlur)
    return () => {
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
    }
  }, [variant])

  if (!drawable || status.kind === 'failed') {
    if (variant === 'welcome') return null
    return <div className="live-stage live-stage--failed muted">Couldn't show live Lunaris: {status.kind === 'failed' ? status.reason : 'no WebGL2'}. Her drawing is used instead.</div>
  }
  return (
    <div className={['live-stage', `live-stage--${variant}`, status.kind === 'ready' && 'live-stage--ready'].filter(Boolean).join(' ')} aria-hidden>
      <VisAnima
        ref={ref}
        className="live-stage-model"
        src={LIVE_MODEL_URL}
        view={variant === 'panel' ? STAGE_VIEW : WELCOME_VIEW}
        mood={variant === 'panel' ? stageMood(mood as AvatarMood, typing) : mood}
        onError={(e) => useLiveAvatar.setState({ element: null, status: { kind: 'failed', reason: failureReason(e) } })}
      />
    </div>
  )
}
