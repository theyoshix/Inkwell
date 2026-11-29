import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { coverRect, loadImage, renderCrop } from '@/lib/images/images'
import { Dialog } from '../dialog/Dialog'
import { useCropStore, type CropRequest } from './cropStore'
import { SHAPES, shapeAspect } from './shapes'
import './crop.css'

/** The frame on screen, CSS px, and the size the cropped image is saved at. */
const FRAME = { face: { w: 260, h: 260, outW: 512, outH: 512 }, strip: { w: 440, h: 110, outW: 1200, outH: 300 } }
const MAX_ZOOM = 5

/** Frames an image for a card (see `cropImage`). Mounted once by UiLayers. */
export function CropDialog() {
  const request = useCropStore((s) => s.request)
  if (!request) return null
  return <CropBody key={request.id} request={request} />
}

function CropBody({ request }: { request: CropRequest }) {
  const frame = request.shape === 'strip' ? FRAME.strip : FRAME.face
  const aspect = shapeAspect(request.shape)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState({ x: 0.5, y: 0.5 })
  const drag = useRef<{ x: number; y: number; center: { x: number; y: number } } | null>(null)

  useEffect(() => {
    loadImage(request.src).then(setImg, (e: Error) => setError(e.message))
  }, [request.src])

  const finish = (result: string | null) => {
    useCropStore.setState({ request: null })
    request.resolve(result)
  }

  const rect = img ? coverRect(img.naturalWidth, img.naturalHeight, aspect, zoom, center) : null
  const scale = rect ? frame.w / rect.w : 1
  // Keep the center where the clamped rectangle actually is, so dragging past an edge doesn't build up slack.
  const settle = (z: number, c: { x: number; y: number }) => {
    if (!img) return
    const r = coverRect(img.naturalWidth, img.naturalHeight, aspect, z, c)
    setZoom(z)
    setCenter({ x: (r.x + r.w / 2) / img.naturalWidth, y: (r.y + r.h / 2) / img.naturalHeight })
  }
  const zoomBy = (factor: number) => settle(Math.min(MAX_ZOOM, Math.max(1, zoom * factor)), center)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, center }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !img) return
    const start = drag.current
    settle(zoom, {
      x: start.center.x - (e.clientX - start.x) / (img.naturalWidth * scale),
      y: start.center.y - (e.clientY - start.y) / (img.naturalHeight * scale),
    })
  }
  const onWheel = (e: WheelEvent<HTMLDivElement>) => zoomBy(Math.pow(1.0015, -e.deltaY))

  const outline = SHAPES[request.shape].path
  const box = request.shape === 'strip' ? '0 0 100 25' : '0 0 100 100'
  const outer = request.shape === 'strip' ? 'M0 0 H100 V25 H0 Z' : 'M0 0 H100 V100 H0 Z'

  return (
    <Dialog
      title={request.title}
      onClose={() => finish(null)}
      width={frame.w + 80}
      initialFocus="action"
      actions={
        <>
          <button onClick={() => finish(null)}>Cancel</button>
          <button className="primary" disabled={!img || !rect} onClick={() => img && rect && finish(renderCrop(img, rect, frame.outW, frame.outH))}>
            Use image
          </button>
        </>
      }
    >
      {error ? (
        <p className="crop-error">{error}</p>
      ) : (
        <>
          <div
            className="crop-frame"
            style={{ width: frame.w, height: frame.h }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onWheel={onWheel}
            aria-label="Drag to position the image, scroll to zoom"
          >
            {img && rect && (
              <img
                src={request.src}
                alt=""
                draggable={false}
                style={{ width: img.naturalWidth * scale, height: img.naturalHeight * scale, left: -rect.x * scale, top: -rect.y * scale }}
              />
            )}
            {/* The card's shape: what's outside it is dimmed. */}
            <svg className="crop-mask" viewBox={box} preserveAspectRatio="none" aria-hidden>
              <path d={`${outer} ${outline}`} fillRule="evenodd" className="crop-mask-shade" />
              <path d={outline} className="crop-mask-line" />
            </svg>
          </div>
          <div className="crop-tools">
            <button className="icon-btn" aria-label="Zoom out" data-tip="Zoom out" disabled={zoom <= 1} onClick={() => zoomBy(1 / 1.25)}>
              −
            </button>
            <span className="muted crop-hint">Drag to position · scroll to zoom</span>
            <button className="icon-btn" aria-label="Zoom in" data-tip="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(1.25)}>
              +
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
