import { useEffect, useState } from 'react'
import { Dialog } from './Dialog'
import { useAskStore, type AskRequest } from './ask'

type Request = AskRequest

/** Renders the pending askText / askConfirm request. Mounted once by UiLayers. */
export function AskLayer() {
  const request = useAskStore((s) => s.request)
  useEffect(() => {
    useAskStore.setState({ hosted: true })
    return () => useAskStore.setState({ hosted: false })
  }, [])
  if (!request) return null
  return request.kind === 'text' ? <TextAsk key={request.id} request={request} /> : <ConfirmAsk key={request.id} request={request} />
}

function finish() {
  useAskStore.setState({ request: null })
}

function TextAsk({ request }: { request: Extract<Request, { kind: 'text' }> }) {
  const [value, setValue] = useState(request.initial ?? '')
  const cancel = () => { finish(); request.resolve(null) }
  const ok = () => { finish(); request.resolve(value.trim() ? value.trim() : null) }
  return (
    <Dialog
      title={request.title}
      onClose={cancel}
      actions={<>
        <button onClick={cancel}>Cancel</button>
        <button className="primary" disabled={!value.trim()} onClick={ok}>{request.confirmLabel ?? 'OK'}</button>
      </>}
    >
      <label>
        {request.label}
        <input
          value={value}
          placeholder={request.placeholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            // Stop the key's follow-up events: focus returns to the button that opened
            // this prompt, and a stray Enter there would open it again.
            e.preventDefault()
            if (value.trim()) ok()
          }}
        />
      </label>
    </Dialog>
  )
}

function ConfirmAsk({ request }: { request: Extract<Request, { kind: 'confirm' }> }) {
  const cancel = () => { finish(); request.resolve(false) }
  const ok = () => { finish(); request.resolve(true) }
  return (
    <Dialog
      title={request.title}
      onClose={cancel}
      actions={<>
        {request.cancelLabel !== null && <button onClick={cancel}>{request.cancelLabel ?? 'Cancel'}</button>}
        <button className={request.danger ? 'primary danger-fill' : 'primary'} onClick={ok}>{request.confirmLabel ?? 'OK'}</button>
      </>}
    >
      <p>{request.message}</p>
      {request.details && request.details.length > 0 && (
        <ul className="dialog-details">{request.details.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
    </Dialog>
  )
}
