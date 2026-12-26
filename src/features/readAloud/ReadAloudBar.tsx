import { useProjectStore } from '@/features/project/projectStore'
import { Icon, Select, useKeys, usePrefsStore } from '@/ui'
import { useReadAloudStore } from './readAloudStore'
import { bookLanguage, pickVoice, voiceLabel } from './voices'

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => ({ value: String(r), label: `${r}×` }))

/** The controls at the foot of the page while the chapter is read aloud; nothing the rest of the time. */
export function ReadAloudBar() {
  const { status, voices, toggle, stop, skip, setVoice, setRate } = useReadAloudStore()
  const chosen = usePrefsStore((s) => s.readAloudVoice)
  const rate = usePrefsStore((s) => s.readAloudRate)
  const style = useProjectStore((s) => s.project.houseStyle)
  const keys = useKeys('write.readAloud')
  if (status === 'idle') return null
  const playing = status === 'playing'
  return (
    <div className="read-aloud-bar" role="group" aria-label="Reading aloud">
      <button className="read-aloud-button" onClick={() => skip(-1)} aria-label="Back a sentence" data-tip="Back a sentence"><Icon name="skipBack" size={16} /></button>
      <button className="read-aloud-button" onClick={toggle} aria-label={playing ? 'Pause' : 'Carry on reading'} data-tip={playing ? 'Pause' : 'Carry on'} data-tip-keys={keys}>
        <Icon name={playing ? 'pause' : 'play'} size={18} />
      </button>
      <button className="read-aloud-button" onClick={() => skip(1)} aria-label="On a sentence" data-tip="On a sentence"><Icon name="skipNext" size={16} /></button>
      <Select value={pickVoice(voices, chosen, bookLanguage(style))?.voiceURI ?? ''} options={voices.map((v) => ({ value: v.voiceURI, label: voiceLabel(v, voices) }))} onChange={setVoice} ariaLabel="Voice" className="read-aloud-voice" />
      <Select value={String(rate)} options={RATES} onChange={(r) => setRate(Number(r))} ariaLabel="Speed" className="read-aloud-rate" />
      <button className="read-aloud-button" onClick={stop} aria-label="Stop reading" data-tip="Stop"><Icon name="stop" size={16} /></button>
    </div>
  )
}
