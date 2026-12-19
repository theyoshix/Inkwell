import type { VisAnimaElement } from '@vis-anima/player'
import { VisAnima } from '@vis-anima/react'
import { useEffect, useRef, useState } from 'react'
import type { AvatarMood } from '../avatarStore'
import { canDrawLive, failureReason, LIVE_MODEL_URL, STAGE_VIEW, stageMood, useLiveAvatar } from './liveAvatar'
import './live.css'

/**
 * Lunaris, live, at the top of the companion window: she breathes and
 * blinks, shows the mood the AI layer sets, babbles while a reply streams,
 * and looks at the message box while the writer types to her. Loaded lazily,
 * so the player costs nothing while the test is off.
 */
export default function LiveStage({ mood }: { mood: AvatarMood }) {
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
  }, [])

  if (!drawable || status.kind === 'failed') {
    return <div className="live-stage live-stage--failed muted">Couldn't show live Lunaris: {status.kind === 'failed' ? status.reason : 'no WebGL2'}. Her drawing is used instead.</div>
  }
  return (
    <div className={status.kind === 'ready' ? 'live-stage live-stage--ready' : 'live-stage'} aria-hidden>
      <VisAnima
        ref={ref}
        className="live-stage-model"
        src={LIVE_MODEL_URL}
        view={STAGE_VIEW}
        mood={stageMood(mood, typing)}
        onError={(e) => useLiveAvatar.setState({ element: null, status: { kind: 'failed', reason: failureReason(e) } })}
      />
    </div>
  )
}
