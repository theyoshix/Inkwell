import { lazy, Suspense } from 'react'
import { TitleArt } from '@/features/lunaris/TitleArt'
import { liveWanted, useLiveAvatar } from '@/features/lunaris/live/liveAvatar'
import { usePrefsStore } from '@/ui'

/** Her live model, loaded only when the Live Lunaris test is on. */
const LiveStage = lazy(() => import('@/features/lunaris/live/LiveStage'))

/**
 * Lunaris on the welcome screen, beside the page: live and full height (her
 * Vis Anima model, when that test is on) or, otherwise and whenever it can't
 * load, Inkwell's title art of her, writing on her bed.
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
        <TitleArt className="welcome-art" />
      )}
    </div>
  )
}
