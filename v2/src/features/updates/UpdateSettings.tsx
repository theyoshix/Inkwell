import { Switch, usePrefsStore } from '@/ui'
import { updatesSupported } from '@/lib/platform/updater'
import { checkForUpdates, useUpdateStore } from './updateStore'

/**
 * Settings → Updates: this version, whether to check at startup, and a check
 * now. (The section's heading and note come from the Settings dialog.)
 */
export function UpdateSettings() {
  const check = usePrefsStore((s) => s.checkForUpdates)
  const set = usePrefsStore((s) => s.set)
  const status = useUpdateStore((s) => s.status)
  const busy = status.kind === 'checking' || status.kind === 'installing'
  return (
    <div className="update-settings">
      <p>
        This is Inkwell {__APP_VERSION__}.
        {status.kind === 'available' && ` Inkwell ${status.update.version} is ready to install.`}
      </p>
      <Switch label="Check for updates when Inkwell starts" checked={check} disabled={!updatesSupported} onChange={(checkForUpdates) => set({ checkForUpdates })} />
      <div>
        <button disabled={busy} onClick={() => (status.kind === 'available' ? useUpdateStore.setState({ detailsOpen: true, laterFor: null }) : void checkForUpdates({ quiet: false }))}>
          {status.kind === 'checking' ? 'Checking…' : status.kind === 'available' ? 'See what’s new…' : 'Check now'}
        </button>
      </div>
    </div>
  )
}
