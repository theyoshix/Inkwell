import type { CSSProperties } from 'react'
import wordmarkUrl from '@/assets/brand/wordmark.png'
import { TitleArt } from '@/features/lunaris/TitleArt'
import { openUrl } from '@/lib/platform/openUrl'
import { Dialog } from '@/ui'
import { useAboutStore } from './aboutStore'
import './about.css'

const HOME = 'https://github.com/theyoshix/Inkwell'

/** Help → About Inkwell: the title art, the version, and where Inkwell lives. */
export function AboutDialog() {
  const open = useAboutStore((s) => s.open)
  if (!open) return null
  const close = () => useAboutStore.setState({ open: false })
  return (
    <Dialog
      title="About Inkwell"
      onClose={close}
      width={560}
      initialFocus="action"
      actions={
        <>
          <button onClick={() => void openUrl(HOME)}>Inkwell on GitHub</button>
          <button className="primary" onClick={close}>
            Close
          </button>
        </>
      }
    >
      <TitleArt className="about-art" />
      <div className="about-wordmark" style={{ '--wordmark': `url(${wordmarkUrl})` } as CSSProperties} aria-hidden />
      <p className="muted about-version">Version {__APP_VERSION__}</p>
      <p className="about-text">A writing studio with a story canvas, and Lunaris to keep you company. Your work stays on your computer.</p>
    </Dialog>
  )
}
