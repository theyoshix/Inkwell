import { lazy, Suspense } from 'react'
import mascotUrl from '@/assets/brand/mascot-standing.png'
import { liveWanted, useLiveAvatar } from '@/features/lunaris/live/liveAvatar'
import { usePrefsStore } from '@/ui'

/** Her live model, loaded only when the Live Lunaris test is on. */
const LiveStage = lazy(() => import('@/features/lunaris/live/LiveStage'))

/**
 * Lunaris on the welcome screen, full height beside the page: live (her Vis
 * Anima model, when that test is on) or, otherwise and whenever it can't
 * load, her chibi art from Inkwell 1, holding up her book.
 */
export function WelcomeHost({ mood }: { mood: string }) {
  const live = liveWanted(usePrefsStore((s) => s.liveCompanion), 'lunaris')
  const failed = useLiveAvatar((s) => s.status.kind === 'failed')
  return (
    <div className="welcome-host" aria-hidden>
      {live && !failed ? (
        <Suspense fallback={null}>
          <LiveStage mood={mood} variant="welcome" />
        </Suspense>
      ) : (
        <img className="welcome-mascot" src={mascotUrl} alt="" draggable={false} />
      )}
    </div>
  )
}
