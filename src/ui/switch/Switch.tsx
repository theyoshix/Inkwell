import './switch.css'

/** A themed on/off switch with its label (no native checkbox). */
export function Switch({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button role="switch" aria-checked={checked} disabled={disabled} className="switch-row" onClick={() => onChange(!checked)}>
      <span className={checked ? 'switch switch--on' : 'switch'} aria-hidden>
        <span className="switch-knob" />
      </span>
      <span>{label}</span>
    </button>
  )
}
