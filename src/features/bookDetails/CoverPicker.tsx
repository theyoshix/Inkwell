import { useState } from 'react'
import { imageMime } from '@/features/export/options'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, toJpeg } from '@/lib/images/images'
import { pickFile } from '@/lib/platform/pickFile'
import { setCover } from './bookDetails'

/** A cover bigger than this is made smaller, to keep the project light to save. */
const COVER_MAX_BYTES = 6 * 1024 * 1024
/** The longest side it's then given: what stores ask for. */
const COVER_SIDE = 2560

/** The book's cover: shown, chosen, removed. It's kept with the project. */
export function CoverPicker() {
  const image = useProjectStore((s) => s.project.images?.[s.project.bookDetails?.cover ?? ''])
  const change = useProjectStore((s) => s.change)
  const [note, setNote] = useState('')

  const choose = async () => {
    setNote('')
    try {
      const file = await pickFile({ title: 'Choose a cover image', filterName: 'Images', extensions: ['jpg', 'jpeg', 'png'] })
      if (!file) return
      const mime = imageMime(file.bytes)
      if (!mime) return setNote(`${file.name} isn't a JPEG or PNG image.`)
      const whole = bytesToDataUrl(file.bytes, mime)
      const big = file.bytes.length > COVER_MAX_BYTES
      const data = big ? await toJpeg(whole, COVER_SIDE) : whole
      const id = await imageIdFor(data)
      change((p) => setCover(p, { id, data }), { label: 'choose a cover' })
      if (big) setNote('It was a large file, so the project keeps a lighter copy. Upload the original to stores.')
    } catch (err) {
      setNote(`Couldn't read the image: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return (
    <div className="cover-picker">
      {image ? <img src={image} alt="The cover" /> : <div className="cover-picker-empty">No cover</div>}
      <div className="cover-picker-side">
        <span className="muted" role="status">{note || 'For the e-book. JPEG or PNG; stores recommend about 1600 × 2560 pixels.'}</span>
        <span className="cover-picker-buttons">
          <button onClick={() => void choose()}>{image ? 'Change…' : 'Choose image…'}</button>
          {image && <button onClick={() => change((p) => setCover(p, null), { label: 'remove the cover' })}>Remove</button>}
        </span>
      </div>
    </div>
  )
}
